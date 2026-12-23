/**
 * Per-layer and per-region glass tuning: blur, frost and brightness.
 *
 * The material page tunes one global glass (blur, frost, brightness). The panes
 * are not the same size though: a wide composer slab and a narrow rail read
 * differently at the same radius, and a popup over dense text wants less blur than
 * the transcript behind it. So the glass map mirrors the text / ink tree:
 *
 *   window                    the whole window, outermost, has no parent
 *   ├── session               the conversation: header, composer, environment
 *   ├── sidebar               the left rail
 *   └── rightbar              the right workbench card
 *
 * Each layer and each region answers `preset` (the shipped numbers), `global`
 * (the material page's knobs), `custom` (its own numbers) or `inherit` (follow
 * the layer above). The window layer has no layer above it, so it offers
 * preset / global / custom — one more source than a child layer.
 */
import type { EffectScheme } from './effect-tuning.ts'
import type { PressRegion } from './region-tuning.ts'

/** The panes the glass map can tune, reusing the press regions' ids. */
export type BlurRegion = PressRegion

/** Every region id, in the order the map lists them. */
export const BLUR_REGION_IDS: readonly BlurRegion[] = [
  'sidebar', 'rightbar', 'composer', 'header', 'env', 'dialog', 'viewer',
]

/** The layers that can carry their own glass, outermost first. */
export type BlurLayer = 'window' | 'session' | 'sidebar' | 'rightbar'

/** Every layer id, in the order the editors list them. */
export const BLUR_LAYER_IDS: readonly BlurLayer[] = ['window', 'session', 'sidebar', 'rightbar']

/** Which layer each region sits in. */
export const BLUR_REGION_LAYER: Readonly<Record<BlurRegion, BlurLayer>> = {
  sidebar: 'sidebar',
  rightbar: 'rightbar',
  composer: 'session',
  header: 'session',
  env: 'session',
  dialog: 'window',
  viewer: 'window',
}

/** Every region id, in the order the map lists them. */
export const REGION_IDS_FOR_BLUR = BLUR_REGION_IDS

/**
 * Where a region's (or a layer's) glass numbers come from.
 *
 * `inherit` — the layer above (the layer it sits in, or the parent layer).
 * `preset`  — the shipped glass numbers, ignoring every layer.
 * `global`  — the material page's global knobs, ignoring every layer.
 * `custom`  — its own numbers.
 */
export type BlurMode = 'inherit' | 'preset' | 'global' | 'custom'

/** Where a layer's glass numbers come from. Same union as a region's. */
export type BlurLayerMode = BlurMode

/** One layer's glass numbers and where they come from. */
export interface BlurLayerTuning {
  mode: BlurLayerMode
  /** Blur radius in px, per scheme. */
  blur: Record<EffectScheme, number>
  /** Frost percent (the same 0-100 scale the global frost knob uses), per scheme. */
  frost: Record<EffectScheme, number>
  /** Glass brightness, -100..100, per scheme. */
  brightness: Record<EffectScheme, number>
}

/** One region's glass numbers and where they come from. */
export interface BlurTuning {
  mode: BlurMode
  /** Blur radius in px, per scheme. */
  blur: Record<EffectScheme, number>
  /** Frost percent (the same 0-100 scale the global frost knob uses), per scheme. */
  frost: Record<EffectScheme, number>
  /** Glass brightness, -100..100, per scheme. */
  brightness: Record<EffectScheme, number>
}

/** The shipped glass numbers: the `preset` source. */
export const BLUR_PRESET_PAIR: BlurPair = { blur: 20, frost: 7, brightness: 0 }

/** The shipped per-region values: every region follows its layer. */
function regionDefaults(): Record<BlurRegion, BlurTuning> {
  const one = (): BlurTuning => ({
    mode: 'inherit',
    blur: { light: 20, dark: 20 },
    frost: { light: 7, dark: 7 },
    brightness: { light: 0, dark: 0 },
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

/** The shipped per-layer values: the window follows the global knobs, children follow the window. */
export const BLUR_LAYER_DEFAULTS: Readonly<Record<BlurLayer, BlurLayerTuning>> = {
  window: { mode: 'global', blur: { light: 20, dark: 20 }, frost: { light: 7, dark: 7 }, brightness: { light: 0, dark: 0 } },
  session: { mode: 'inherit', blur: { light: 20, dark: 20 }, frost: { light: 7, dark: 7 }, brightness: { light: 0, dark: 0 } },
  sidebar: { mode: 'inherit', blur: { light: 20, dark: 20 }, frost: { light: 7, dark: 7 }, brightness: { light: 0, dark: 0 } },
  rightbar: { mode: 'inherit', blur: { light: 20, dark: 20 }, frost: { light: 7, dark: 7 }, brightness: { light: 0, dark: 0 } },
}

/** The shipped per-region values. */
export const BLUR_DEFAULTS: Readonly<Record<BlurRegion, BlurTuning>> = regionDefaults()

/** Range of the blur knob, px. */
export const BLUR_RANGE = { min: 0, max: 40, step: 0.5, unit: 'px' } as const

/** Range of the frost knob, percent. */
export const FROST_RANGE = { min: 0, max: 100, step: 1, unit: '%' } as const

/** Range of the glass-brightness knob, -100..100. */
export const BRIGHTNESS_RANGE = { min: -100, max: 100, step: 1, unit: '%' } as const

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
  const mode: BlurMode = record.mode === 'global' || record.mode === 'custom' || record.mode === 'preset'
    ? record.mode
    : 'inherit'
  return {
    mode,
    blur: pair(record.blur, base.blur, BLUR_RANGE.min, BLUR_RANGE.max),
    frost: pair(record.frost, base.frost, FROST_RANGE.min, FROST_RANGE.max),
    brightness: pair(record.brightness, base.brightness, BRIGHTNESS_RANGE.min, BRIGHTNESS_RANGE.max),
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
  // Stored layers from before the window layer existed wrote `inherit` for
  // "use the global knobs"; the window has no parent, so that maps to `global`.
  const mode: BlurLayerMode = record.mode === 'preset' || record.mode === 'custom' || record.mode === 'global'
    ? record.mode
    : layer === 'window'
      ? 'global'
      : 'inherit'
  return {
    mode,
    blur: pair(record.blur, base.blur, BLUR_RANGE.min, BLUR_RANGE.max),
    frost: pair(record.frost, base.frost, FROST_RANGE.min, FROST_RANGE.max),
    brightness: pair(record.brightness, base.brightness, BRIGHTNESS_RANGE.min, BRIGHTNESS_RANGE.max),
  }
}

/** One resolved triple: blur px, frost percent and glass brightness. */
export interface BlurPair {
  blur: number
  frost: number
  brightness: number
}

/**
 * Resolve every region's effective glass for one scheme.
 *
 * The global triple is the material page's knobs. `preset` is the shipped
 * triple, `global` the material page's knobs, `custom` the layer's / region's
 * own numbers, and `inherit` walks to the layer above (a region's layer, or a
 * layer's parent layer, all the way out to the window).
 * @param global - the material page's global triple.
 * @param layers - the stored layer records.
 * @param regions - the stored region records.
 * @param scheme - which scheme's slot to resolve.
 * @returns the effective triple per region.
 */
export function resolveBlur(
  global: BlurPair,
  layers: Record<BlurLayer, BlurLayerTuning>,
  regions: Record<BlurRegion, BlurTuning>,
  scheme: EffectScheme,
): Record<BlurRegion, BlurPair> {
  const preset: BlurPair = BLUR_PRESET_PAIR
  const layerCache = new Map<BlurLayer, BlurPair>()
  const layerPair = (layer: BlurLayer): BlurPair => {
    const cached = layerCache.get(layer)
    if (cached !== undefined) return cached
    const record = layers[layer] ?? BLUR_LAYER_DEFAULTS[layer]
    const own = (): BlurPair => ({
      blur: record.blur[scheme],
      frost: record.frost[scheme],
      brightness: record.brightness[scheme],
    })
    let resolved: BlurPair
    if (record.mode === 'custom') resolved = own()
    else if (record.mode === 'preset') resolved = preset
    else if (record.mode === 'global' || layer === 'window') resolved = global
    else {
      const parent = layer === 'session' || layer === 'sidebar' || layer === 'rightbar' ? 'window' : null
      resolved = parent === null ? global : layerPair(parent)
    }
    layerCache.set(layer, resolved)
    return resolved
  }
  const out = {} as Record<BlurRegion, BlurPair>
  for (const id of BLUR_REGION_IDS) {
    const record = regions[id] ?? BLUR_DEFAULTS[id]
    if (record.mode === 'custom') {
      out[id] = { blur: record.blur[scheme], frost: record.frost[scheme], brightness: record.brightness[scheme] }
    } else if (record.mode === 'preset') {
      out[id] = preset
    } else if (record.mode === 'global') {
      out[id] = global
    } else {
      out[id] = layerPair(BLUR_REGION_LAYER[id])
    }
  }
  return out
}
