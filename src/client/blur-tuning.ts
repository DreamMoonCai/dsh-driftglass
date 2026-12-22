/**
 * Per-region and per-layer glass blur and frost.
 *
 * The material page tunes one blur and one frost for the whole window. The panes
 * are not the same size though: a wide composer slab and a narrow rail read
 * differently at the same radius, and a popup over dense text wants less blur than
 * the transcript behind it. So every pane on the window map can carry its own pair,
 * follow the layer it sits in, or follow the global knob; and a layer can likewise
 * carry its own pair or follow the global knob.
 *
 * The tree mirrors `ink-tree.ts`: `window` is the global knob, the three
 * conversation panes (header, composer, env) sit in `session`, the two rails are
 * children of `window`, and the sheets belong to `window`.
 */
import type { EffectScheme } from './effect-tuning.ts'
import type { PressRegion } from './region-tuning.ts'

/** The panes the blur map can tune, reusing the press regions' ids. */
export type BlurRegion = PressRegion

/** Every region id, in the order the map lists them. */
export const BLUR_REGION_IDS: readonly BlurRegion[] = [
  'sidebar', 'rightbar', 'composer', 'header', 'env', 'dialog', 'viewer',
]

/** The layers that can carry their own blur and frost. */
export type BlurLayer = 'session' | 'sidebar' | 'rightbar'

/** Every layer id, in the order the editors list them. */
export const BLUR_LAYER_IDS: readonly BlurLayer[] = ['session', 'sidebar', 'rightbar']

/** Which layer each pane sits in; `null` means it reads the global knob directly. */
export const BLUR_REGION_LAYER: Readonly<Record<BlurRegion, BlurLayer | null>> = {
  sidebar: 'sidebar',
  rightbar: 'rightbar',
  composer: 'session',
  header: 'session',
  env: 'session',
  dialog: null,
  viewer: null,
}

/** Every region id, in the order the map lists them. */
export const REGION_IDS_FOR_BLUR = BLUR_REGION_IDS

/**
 * Where a region's blur and frost come from.
 *
 * `inherit` — the layer it sits in (`BLUR_REGION_LAYER`), which itself either
 * carries its own pair or follows the global knob.
 * `global`  — the pair on the material page, ignoring the layer.
 * `custom`  — this region's own pair.
 */
export type BlurMode = 'inherit' | 'global' | 'custom'

/** Where a layer's blur and frost come from. */
export type BlurLayerMode = 'inherit' | 'custom'

/** One region's blur and frost. */
export interface BlurTuning {
  mode: BlurMode
  /** Blur radius in px, per scheme. */
  blur: Record<EffectScheme, number>
  /** Frost percent (the same 0-100 scale the global frost knob uses), per scheme. */
  frost: Record<EffectScheme, number>
}

/** One layer's blur and frost. */
export interface BlurLayerTuning {
  mode: BlurLayerMode
  blur: Record<EffectScheme, number>
  frost: Record<EffectScheme, number>
}

/** The shipped per-region values: every region follows its layer and the global pair. */
function regionDefaults(): Record<BlurRegion, BlurTuning> {
  const one = (): BlurTuning => ({
    mode: 'inherit',
    blur: { light: 20, dark: 20 },
    frost: { light: 7, dark: 7 },
  })
  return {
    sidebar: one(),
    rightbar: one(),
    composer: one(),
    header: one(),
    env: one(),
    dialog: one(),
    viewer: one(),
  }
}

/** The shipped per-layer values: every layer follows the global pair. */
export const BLUR_LAYER_DEFAULTS: Readonly<Record<BlurLayer, BlurLayerTuning>> = {
  session: { mode: 'inherit', blur: { light: 20, dark: 20 }, frost: { light: 7, dark: 7 } },
  sidebar: { mode: 'inherit', blur: { light: 20, dark: 20 }, frost: { light: 7, dark: 7 } },
  rightbar: { mode: 'inherit', blur: { light: 20, dark: 20 }, frost: { light: 7, dark: 7 } },
}

/** The shipped per-region values. */
export const BLUR_DEFAULTS: Readonly<Record<BlurRegion, BlurTuning>> = regionDefaults()

/** Range of the blur knob, px. */
export const BLUR_RANGE = { min: 0, max: 40, step: 0.5, unit: 'px' } as const

/** Range of the frost knob, percent. */
export const FROST_RANGE = { min: 0, max: 100, step: 1, unit: '%' } as const

/** Clamp one per-scheme pair. */
function pair(value: unknown, fallback: Record<EffectScheme, number>, min: number, max: number): Record<EffectScheme, number> {
  const slot = (value ?? {}) as Partial<Record<EffectScheme, number>>
  const one = (raw: unknown, fallbackValue: number): number => {
    const parsed = Number(raw)
    if (!Number.isFinite(parsed)) return fallbackValue
    return Math.min(max, Math.max(min, Math.round(parsed * 100) / 100))
  }
  return { light: one(slot.light, fallback.light), dark: one(slot.dark, fallback.dark) }
}

/**
 * Read a stored region record, clamped and defaulted.
 * @param id - which region.
 * @param stored - whatever was found in storage, possibly nothing.
 * @returns a complete record.
 */
export function normaliseBlurRegion(id: BlurRegion, stored: unknown): BlurTuning {
  const base = BLUR_DEFAULTS[id]
  const record = (stored ?? {}) as Partial<BlurTuning>
  const mode: BlurMode = record.mode === 'global' || record.mode === 'custom' ? record.mode : 'inherit'
  return {
    mode,
    blur: pair(record.blur, base.blur, BLUR_RANGE.min, BLUR_RANGE.max),
    frost: pair(record.frost, base.frost, FROST_RANGE.min, FROST_RANGE.max),
  }
}

/**
 * Read a stored layer record, clamped and defaulted.
 * @param layer - which layer.
 * @param stored - whatever was found in storage, possibly nothing.
 * @returns a complete record.
 */
export function normaliseBlurLayer(layer: BlurLayer, stored: unknown): BlurLayerTuning {
  const base = BLUR_LAYER_DEFAULTS[layer]
  const record = (stored ?? {}) as Partial<BlurLayerTuning>
  return {
    mode: record.mode === 'custom' ? 'custom' : 'inherit',
    blur: pair(record.blur, base.blur, BLUR_RANGE.min, BLUR_RANGE.max),
    frost: pair(record.frost, base.frost, FROST_RANGE.min, FROST_RANGE.max),
  }
}

/** One resolved pair: blur px and frost percent. */
export interface BlurPair {
  blur: number
  frost: number
}

/**
 * Resolve every region's effective blur and frost for one scheme.
 *
 * The global pair is the material page's knob. A layer with `custom` uses its own
 * numbers; a layer following the global uses the global pair. A region with
 * `custom` uses its own; `global` ignores the layer; `inherit` takes its layer's
 * resolution, or the global pair when it sits in no layer.
 * @param global - the material page's global pair.
 * @param layers - the stored layer records.
 * @param regions - the stored region records.
 * @param scheme - which scheme's slot to resolve.
 * @returns the effective pair per region.
 */
export function resolveBlur(
  global: BlurPair,
  layers: Record<BlurLayer, BlurLayerTuning>,
  regions: Record<BlurRegion, BlurTuning>,
  scheme: EffectScheme,
): Record<BlurRegion, BlurPair> {
  const layerPair = (layer: BlurLayer): BlurPair => {
    const record = layers[layer]
    if (record.mode === 'custom') {
      return { blur: record.blur[scheme], frost: record.frost[scheme] }
    }
    return global
  }
  const out = {} as Record<BlurRegion, BlurPair>
  for (const id of BLUR_REGION_IDS) {
    const record = regions[id]
    if (record.mode === 'custom') {
      out[id] = { blur: record.blur[scheme], frost: record.frost[scheme] }
    } else if (record.mode === 'global') {
      out[id] = global
    } else {
      const layer = BLUR_REGION_LAYER[id]
      out[id] = layer === null ? global : layerPair(layer)
    }
  }
  return out
}
