/**
 * Live tunables for the three canvas decorations.
 *
 * The mesh, the whale and the critters were written with their geometry as
 * module constants (`SPACING = 90`, `REPEL_RADIUS = 140`, …). That was fine while
 * nothing could change them, and wrong the moment the theme page grows a slider
 * for them: a constant can only be changed by editing a build.
 *
 * So every tunable is a CSS custom property read off the ambient scene, with the
 * old value as its fallback. The page writes the property (the way it already
 * writes `--dsh-aqua-blur`), the renderer re-reads it on the next frame or
 * rebuild, and the effect follows live — one mechanism for both the real scene
 * and the samples on the page.
 *
 * A read is cheap but not free; each renderer caches the last values and only
 * reacts when one of them moves.
 */

/** One tunable: the property it reads, its fallback, and its sane range. */
export interface EffectParam {
  /** CSS custom property name, including the `--`. */
  name: string
  /** Value used when the property is unset or unparseable. */
  fallback: number
  /** Smallest accepted value; anything below is clamped up. */
  min: number
  /** Largest accepted value; anything above is clamped down. */
  max: number
}

/** Tunables of the interactive dot grid. */
export const MESH_PARAMS = {
  /** Distance between grid nodes, px. */
  spacing: { name: '--dsh-aqua-mesh-spacing', fallback: 90, min: 24, max: 260 },
  /** Pointer influence radius, px. */
  repelRadius: { name: '--dsh-aqua-mesh-repel-radius', fallback: 140, min: 20, max: 480 },
  /** How hard the pointer pushes a node. */
  repelForce: { name: '--dsh-aqua-mesh-repel-force', fallback: 30, min: 0, max: 120 },
  /** Gap left around each node where the connecting line stops, px. */
  lineGap: { name: '--dsh-aqua-mesh-line-gap', fallback: 10, min: 0, max: 40 },
  /** Base node radius, px. */
  dotRadius: { name: '--dsh-aqua-mesh-dot-radius', fallback: 2, min: 0.5, max: 6 },
  /** Overall ink multiplier (the wallpaper gain rides this too). */
  ink: { name: '--dsh-aqua-mesh-ink', fallback: 1, min: 0, max: 3 },
  /** Stroke width of the connecting lines, px. The size knob drives it. */
  lineWidth: { name: '--dsh-aqua-mesh-line-width', fallback: 0.7, min: 0.2, max: 3 },
} as const satisfies Record<string, EffectParam>

/** Tunables of the particle whale. */
export const WHALE_PARAMS = {
  /** Wrapper edge as a share of the conversation column, 0-1. */
  size: { name: '--dsh-aqua-whale-size', fallback: 0.76, min: 0.2, max: 1 },
  /** Overall opacity of the particle field, 0-1. */
  opacity: { name: '--dsh-aqua-whale-opacity', fallback: 0.92, min: 0, max: 1 },
} as const satisfies Record<string, EffectParam>

/** Tunables of the drifting critters (applied by the stylesheet, read here for the scene). */
export const CRITTER_PARAMS = {
  /** Size multiplier applied to every critter in the scene. */
  scale: { name: '--dsh-aqua-critter-scale', fallback: 1, min: 0.3, max: 3 },
} as const

/** Clamp one raw value into its declared range. */
function clampParam(spec: EffectParam, raw: number): number {
  return Number.isFinite(raw) ? Math.min(spec.max, Math.max(spec.min, raw)) : spec.fallback
}

/**
 * Read one tunable off an element's own computed style.
 *
 * The element, not `:root`, because the ambient scene and a sample inside a card
 * can be tuned apart: the sample sets its own values so a 60px preview does not
 * inherit the 90px grid the full-page decoration uses.
 * @param el - element to read from (its inherited custom properties included).
 * @param spec - the tunable to read.
 * @returns the clamped value, or the fallback when the property is unset.
 */
export function readParam(el: Element, spec: EffectParam): number {
  const raw = getComputedStyle(el).getPropertyValue(spec.name).trim()
  if (raw === '') return spec.fallback
  // Accept a bare number or a px length; the page writes bare numbers, a user
  // overriding in their own sheet might write `120px`.
  const parsed = Number.parseFloat(raw)
  return clampParam(spec, parsed)
}

/**
 * Read a whole table off one element.
 * @param el - element to read from.
 * @param table - the tunables to read.
 * @returns one value per key.
 */
export function readParams<T extends Record<string, EffectParam>>(
  el: Element,
  table: T,
): { [K in keyof T]: number } {
  const out = {} as { [K in keyof T]: number }
  for (const key of Object.keys(table) as Array<keyof T>) out[key] = readParam(el, table[key])
  return out
}

/**
 * True when two parameter snapshots differ in any key.
 * @param a - previous snapshot.
 * @param b - current snapshot.
 * @returns whether anything moved.
 */
export function paramsChanged(a: Record<string, number>, b: Record<string, number>): boolean {
  for (const key of Object.keys(b)) if (a[key] !== b[key]) return true
  return false
}
