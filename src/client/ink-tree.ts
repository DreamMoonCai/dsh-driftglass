/**
 * The ink tree: which layer owns the colour of the text inside it.
 *
 * A colour set for "the window" and a colour set for "the left rail" are the same
 * question asked at two depths, and before this module the two were answered by two
 * unrelated mechanisms: a document-wide token for the global pair, and a per-pane
 * custom property for a rail. So a reader could give the rail a colour, then give
 * the window a colour, and watch the rail keep the first one with no way to say
 * "this rail follows the window again".
 *
 * The fix is to make the depth explicit. Four layers stack over the window:
 *
 *   window                    the whole window, outermost, has no parent
 *   ├── session               the conversation: title row, transcript, composer
 *   ├── sidebar               the left rail
 *   └── rightbar              the workbench card
 *
 * Each layer answers three text roles — body, hint, caption — and each role has a
 * source: `inherit` (follow the parent layer), `preset` (take the theme's ink for
 * that role) or `custom` (a colour of its own). `inherit` is what makes the tree
 * worth having: the outermost layer IS the global setting, so a child that follows
 * it moves when the window moves without being touched.
 *
 * The panes inside a layer (the header, the composer, the environment card) keep
 * their own per-pane ink on the text page. Two controls on two different depths is
 * not a duplication: one says what the layer's text looks like, the other says what
 * one pane does differently from its layer.
 *
 * The outermost layer is called `window` and not `viewer` on purpose: `viewer` is
 * already the image viewer's press region, and two meanings for one word is how a
 * reader ends up tuning the picture viewer when they meant the whole app.
 */
import type { EffectScheme } from './effect-tuning.ts'

/**
 * The text roles a layer can recolour.
 *
 * Four, not three, because a heading is not a bold body: it is a different size at a
 * different weight, and the page already offered a separate 「标题粗细」 knob that had no
 * role to attach to. Listing it here is what makes that knob belong to something.
 */
export type InkRole = 'heading' | 'body' | 'hint' | 'caption'

/** Every role, in the order the editors list them: largest first. */
export const INK_ROLE_IDS: readonly InkRole[] = ['heading', 'body', 'hint', 'caption']

/** The layers, outermost first. */
export type InkLayer = 'window' | 'session' | 'sidebar' | 'rightbar'

/** Every layer, in the order the editors list them. */
export const INK_LAYER_IDS: readonly InkLayer[] = ['window', 'session', 'sidebar', 'rightbar']

/**
 * What each layer sits inside.
 *
 * `window` is `null` on purpose: it is the outermost layer, so it has nothing to
 * follow and its own settings ARE the global ones. That is also why its editor
 * hides the 跟随上层 option rather than offering a control that cannot apply.
 */
export const INK_LAYER_PARENT: Readonly<Record<InkLayer, InkLayer | null>> = {
  window: null,
  session: 'window',
  sidebar: 'window',
  rightbar: 'window',
}

/**
 * Where a role's colour comes from.
 *
 * `inherit` — the parent layer's colour for the same role, all the way out to the
 * window layer and then to the palette.
 * `preset`  — the theme's ink for that role, ignoring the layer above.
 * `custom`  — this layer's own colour for that role.
 */
export type InkMode = 'inherit' | 'preset' | 'custom'

/**
 * One role of one layer.
 *
 * A role is more than a colour, which is why `custom` owns a face and a weight as well:
 * "the caption is smaller and greyer than the body" is one decision with three parts, and
 * splitting them across three pages was what let a reader set a colour that the size
 * beside it contradicted. `inherit` and `preset` carry none of it — following a layer
 * means taking that layer's face and weight too, and taking the preset means the theme's.
 */
export interface RoleInk {
  /** Where the colour comes from. */
  mode: InkMode
  /** The colour, when the mode is `custom`; '' means the colour row is following, so it resolves through the layer tree like 跟随上层. */
  light: string
  /** The same, for the dark board. */
  dark: string
  /** The face, when the mode is `custom`; '' means the palette's own. */
  family: string
  /**
   * The weight as a DELTA from what the element itself carries, in stops; 0 means "leave
   * it alone".
   *
   * A relative value is the only honest one here. The host draws 377 rules with their own
   * literal `font-weight` — a card name at 600, a stat at 500, a badge at 600 — so an
   * absolute weight flattened a card name and a badge to the same number. A delta moves
   * every element of the role away from ITS OWN weight, which keeps the differences the
   * design drew while making one knob mean one thing.
   */
  weight: number
  /**
   * The size as a DELTA from what the element itself carries, in px; 0 means "leave it
   * alone".
   *
   * Same reason as the weight, and a stronger case: the host has 1261 rules with their
   * own literal `font-size`, from an 8px badge to a 26px panel headline. Setting one
   * absolute size for a role collapsed that whole ladder into one number, which is why a
   * followed environment card came out larger than the panel it sits in.
   */
  size: number
  /**
   * The leading as a DELTA from the element's own line height, in percent; 0 means
   * "leave it alone".
   *
   * A percentage rather than an absolute multiple because the host already draws four
   * different rhythms, and one absolute multiple would flatten them the way an absolute
   * size flattened the scale. Every element of the role grows by the same proportion from
   * ITS own leading.
   */
  leading: number
  /**
   * The strength as a DELTA from the element's own ink, in percent; 0 means "leave it
   * alone".
   *
   * Negative fades the role toward transparent; positive mixes it toward the primary
   * label ink, which is what makes a hint read louder without changing its hue. Both
   * directions are relative, so a caption that the design drew quieter stays quieter.
   */
  opacity: number
}

/** One layer: three roles, each with its own source. */
export type LayerInk = Record<InkRole, RoleInk>

/** Nothing overridden anywhere: every layer follows the one above it. */
export function layerInkDefaults(layer: InkLayer): LayerInk {
  // The window layer has no parent, so its default is the theme rather than an
  // inheritance that would resolve to nothing.
  const mode: InkMode = INK_LAYER_PARENT[layer] === null ? 'preset' : 'inherit'
  const role = (): RoleInk => ({
    mode, light: '', dark: '', family: '', weight: 0, size: 0, opacity: 0, leading: 0,
  })
  return { heading: role(), body: role(), hint: role(), caption: role() }
}

/** Every layer at its shipped setting. */
export const INK_LAYERS_DEFAULTS: Readonly<Record<InkLayer, LayerInk>> = {
  window: layerInkDefaults('window'),
  session: layerInkDefaults('session'),
  sidebar: layerInkDefaults('sidebar'),
  rightbar: layerInkDefaults('rightbar'),
}

/** The colour input's format, and the only one a stored value may take. */
const COLOUR = /^#[0-9a-fA-F]{6}$/

/** The weights a role may be set to. 0 is not one of them: it means "follow". */
export const WEIGHTS: readonly number[] = [300, 400, 500, 600, 700, 800]

/**
 * The shipped look's own value for each role, per part.
 *
 * These are the numbers the row SHOWS while it follows, and they are the zero point of
 * every relative control: a stored 0 means "leave the element alone", so following is
 * the absence of a delta rather than a particular delta. The numbers are what the host's
 * own tokens paint at the default, which is what a followed row is displaying.
 */
export const ROLE_PALETTE: Readonly<Record<InkRole, { weight: number; size: number; opacity: number }>> = {
  heading: { weight: 600, size: 21, opacity: 100 },
  body: { weight: 400, size: 14, opacity: 100 },
  hint: { weight: 400, size: 13, opacity: 100 },
  caption: { weight: 500, size: 12, opacity: 100 },
}

/**
 * The seed a colour row starts from when the reader stops following.
 *
 * The palette's ink is a host token, so a colour input cannot show it and a record
 * cannot store it: `''` means "follow" and there is no hex to fall back to. Pressing
 * 取消跟随 therefore has to write something, and these are the palette's own values
 * for each role on each board — the closest a hex can get to the colour the reader was
 * already looking at, so the row does not jump when it becomes theirs. They are only
 * ever a starting point: one move of the picker replaces them.
 */
export const ROLE_PALETTE_HEX: Readonly<Record<InkRole, Record<'light' | 'dark', string>>> = {
  heading: { light: '#1f2328', dark: '#e8edf5' },
  body: { light: '#1f2328', dark: '#e8edf5' },
  hint: { light: '#6b7280', dark: '#9aa6b8' },
  caption: { light: '#8b939f', dark: '#7d8798' },
}

/**
 * The size DELTAS a role may be set to, in px.
 *
 * A delta, not a size: the host draws its own text from 8px (a badge) to 26px (a panel
 * headline), so one absolute size for a role cannot be right for any two of them. −6…+6
 * covers a full step up or down on every rung of that ladder without letting a row push
 * text past the layout it was designed for.
 */
export const SIZE_DELTAS: readonly number[] = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6]

/**
 * The weight DELTAS a role may be set to, in stops.
 *
 * One stop is one of the six weights a face actually has. A delta keeps a card name at
 * 600 − 1 = 500 while a badge at 600 − 1 = 500 as well, which is the point: both moved,
 * and neither was flattened onto a shared absolute number.
 */
export const WEIGHT_DELTAS: readonly number[] = [-300, -200, -100, 0, 100, 200, 300]

/**
 * The strength DELTAS a role may be set to, in percent.
 *
 * Negative fades the role, positive adds ink. The floor of −60 keeps a hint reading as
 * quieter ink rather than as a disabled control; the ceiling of +60 is where a caption
 * stops reading as metadata and starts competing with the prose it annotates.
 */
export const OPACITY_DELTAS: readonly number[] = [-60, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 60]

/**
 * The leading DELTAS a role may be set to, in percent.
 *
 * The host draws its own line height per role, so a multiple cannot be right for two
 * roles at once. A percentage moves every element of the role away from ITS own leading.
 */
export const LEADING_DELTAS: readonly number[] = [-30, -25, -20, -15, -10, -5, 0, 5, 10, 15, 20, 25, 30]

/** One axis a part row walks: its ends and the step the browser snaps to. */
export interface AxisSpec {
  min: number
  max: number
  step: number
}

/**
 * The weight axis: a delta in stops, centred so 0 is the middle of the travel.
 *
 * Centred on purpose. Every control that carries a relative value starts at 0 and the
 * reader moves it left or right, so the grip has to begin in the middle of the track —
 * a grip parked at the far left reads as "set to nothing" and was the reason the old
 * follow-style rows looked broken.
 */
export const WEIGHT_AXIS: AxisSpec = { min: -300, max: 300, step: 100 }

/** The size axis, a delta in px, centred the same way. */
export const SIZE_AXIS: AxisSpec = { min: -6, max: 6, step: 1 }

/** The strength axis, a delta in percent, centred the same way. */
export const STRENGTH_AXIS: AxisSpec = { min: -60, max: 60, step: 5 }

/** The leading axis, a delta in percent of the element's own line height. */
export const LEADING_AXIS: AxisSpec = { min: -30, max: 30, step: 5 }

/**
 * Read one stored layer, clamped and defaulted.
 *
 * A role stored before this module existed has no record at all, which has to come
 * back as the layer's default rather than as `undefined`: the editor reads all three
 * roles unconditionally.
 * @param layer - which layer the record belongs to.
 * @param stored - whatever came out of storage.
 * @returns a complete layer.
 */
/**
 * Read one stored part as a delta, migrating the absolute values older builds stored.
 *
 * Two shapes have to be understood, because a record written before the controls became
 * relative still holds an absolute: a weight of 600, a size of 21, a strength of 100. The
 * migration is `absolute − the palette's own`, which lands every stored value on the same
 * meaning the row now shows — a reader who had pinned a heading to 21px gets a delta of 0
 * against the palette's 21, i.e. "unchanged", rather than 21px applied on top of 21px.
 *
 * 0 means "leave the element alone" in both shapes, so it needs no special case.
 * @param stored - whatever came out of storage.
 * @param palette - the shipped value for this role and part.
 * @param deltas - the legal deltas.
 * @returns a legal delta.
 */
function normaliseDelta(stored: unknown, palette: number, deltas: readonly number[]): number {
  const value = Number(stored)
  if (!Number.isFinite(value) || value === 0) return 0
  if (deltas.includes(value)) return value
  // Not a delta: it is a value an older build stored as an absolute. Shift it.
  const shifted = value - palette
  if (deltas.includes(shifted)) return shifted
  // A legacy absolute that does not land on a stop: keep the nearest legal delta so a
  // stored record never silently reverts to "leave it alone".
  const nearest = deltas.reduce(
    (best, next) => (Math.abs(next - shifted) < Math.abs(best - shifted) ? next : best),
    deltas[0],
  )
  return Math.abs(nearest - shifted) <= Math.max(...deltas.map(Math.abs)) ? nearest : 0
}

export function normaliseLayerInk(layer: InkLayer, stored: unknown): LayerInk {
  const base = layerInkDefaults(layer)
  const record = (stored ?? {}) as Partial<Record<InkRole, Partial<RoleInk>>>
  const colour = (value: unknown): string => (typeof value === 'string' && COLOUR.test(value) ? value : '')
  const role = (id: InkRole): RoleInk => {
    const raw = record[id] ?? {}
    // The window layer cannot inherit, so a stored `inherit` there is read as the
    // theme: leaving it would offer a source the editor never shows.
    const fallback = base[id].mode
    const mode: InkMode = raw.mode === 'preset' || raw.mode === 'custom'
      ? raw.mode
      : raw.mode === 'inherit' && INK_LAYER_PARENT[layer] !== null
        ? 'inherit'
        : fallback
    const palette = ROLE_PALETTE[id]
    return {
      mode,
      light: colour(raw.light),
      dark: colour(raw.dark),
      family: typeof raw.family === 'string' ? raw.family : '',
      weight: normaliseDelta(raw.weight, palette.weight, WEIGHT_DELTAS),
      size: normaliseDelta(raw.size, palette.size, SIZE_DELTAS),
      // The strength's own absolute was 100 for "full ink", so its zero point is 100
      // rather than the role's palette entry (which is 100 for every role anyway).
      opacity: normaliseDelta(raw.opacity, 100, OPACITY_DELTAS),
      leading: normaliseDelta(raw.leading, 0, LEADING_DELTAS),
    }
  }
  return {
    heading: role('heading'),
    body: role('body'),
    hint: role('hint'),
    caption: role('caption'),
  }
}

/** Every layer, read from storage in one pass. */
export function normaliseLayers(stored: unknown): Record<InkLayer, LayerInk> {
  const record = (stored ?? {}) as Partial<Record<InkLayer, unknown>>
  const out = {} as Record<InkLayer, LayerInk>
  for (const id of INK_LAYER_IDS) out[id] = normaliseLayerInk(id, record[id])
  return out
}

/**
 * The colour a layer paints one role in, resolved through the tree.
 *
 * Returns '' when nothing should be written, which is the common case and has to
 * stay cheap: every layer at `inherit` resolves through its parent, and a window
 * layer left at `preset` with the theme's ink channel off resolves to '' as well, so
 * a reader who never opened this page gets exactly the palette the skin shipped with.
 * @param layers - every layer's stored setting.
 * @param layer - the layer being resolved.
 * @param role - which text role.
 * @param scheme - the board on screen.
 * @param themed - the theme's colour for that role, or '' when its channel is off.
 * @returns a colour, or '' to leave the palette alone.
 */
/** One role's resolved answers, in the form the stylesheet consumes. */
export interface ResolvedRole {
  /** The colour, or '' to leave the palette alone. */
  ink: string
  /** The face, or '' to keep the palette's. */
  family: string
  /** The leading delta in percent; 0 means "leave the element alone". */
  leading: number
  /** The size delta in px; 0 means "leave the element alone". */
  size: number
  /** The weight delta in stops; 0 means "leave the element alone". */
  weight: number
  /** The strength delta in percent; 0 means "leave the element alone". */
  opacity: number
}

/** Nothing set: every answer is "leave the palette / the element alone". */
const NO_ROLE: ResolvedRole = { ink: '', family: '', size: 0, weight: 0, opacity: 0, leading: 0 }

/**
 * Resolve one PANE's role all the way to a single answer.
 *
 * The CSS chain that used to do this (`pane property → layer property → inherit`) had a
 * failure mode nobody could see: a property left unwritten means "follow", and following
 * was expressed by letting the browser fall through `var()` fallbacks. That works for one
 * level and silently stops working for two, which is why a window-layer setting never
 * reached the rail's hints even though the rail was following. Following is now resolved
 * HERE, by walking the same tree the editor draws, so "follow" is a computed value rather
 * than a hope about cascade order.
 *
 * The walk is pane → its layer → that layer's parent → … → window. The first `custom`
 * along the way wins, because a depth that says "mine" has answered the question; a
 * `preset` means "the theme's own", which is also an answer (nothing to write); and
 * `inherit` keeps walking.
 * @param text - the stored text settings.
 * @param pane - the pane being painted.
 * @param role - which text role.
 * @param scheme - the board on screen.
 * @param themed - the theme's ink for this role, or '' when its channel is off.
 * @returns the resolved answers.
 */
export function resolvePaneRole(
  text: { layers: Record<InkLayer, LayerInk>; regions: Record<string, { roles: Record<InkRole, RoleInk> }> },
  pane: string,
  role: InkRole,
  scheme: EffectScheme,
  themed: string,
): ResolvedRole {
  const own = text.regions[pane]?.roles[role]
  if (own !== undefined && own.mode === 'custom') {
    const ownInk = scheme === 'dark' ? own.dark : own.light
    // An empty colour is the row's "跟随" state. It has to resolve the same way
    // as the source "跟随上层": walk the pane's layer up to the theme. Keeping
    // the other custom answers (face, size, weight, leading) untouched.
    let ink = ownInk
    if (ink === '') {
      const layer = PANE_LAYER[pane]
      ink = layer === undefined ? themed : resolveLayerInk(text.layers, layer, role, scheme, themed)
    }
    return {
      ink,
      family: own.family,
      size: own.size,
      weight: own.weight,
      opacity: own.opacity,
      leading: own.leading,
    }
  }
  if (own !== undefined && own.mode === 'preset') {
    return { ...NO_ROLE, ink: themed }
  }
  // Follow: the pane's layer, and then that layer's own chain.
  const layer = PANE_LAYER[pane]
  if (layer === undefined) return NO_ROLE
  const resolved = resolveLayerRole(text.layers, layer, role, scheme, themed)
  return resolved
}

/**
 * Resolve one LAYER's role through the layer tree.
 * @param layers - every layer's stored setting.
 * @param layer - the layer being resolved.
 * @param role - which text role.
 * @param scheme - the board on screen.
 * @param themed - the theme's ink for this role.
 * @returns the resolved answers.
 */
export function resolveLayerRole(
  layers: Record<InkLayer, LayerInk>,
  layer: InkLayer,
  role: InkRole,
  scheme: EffectScheme,
  themed: string,
): ResolvedRole {
  let current: InkLayer | null = layer
  for (let depth = 0; depth < INK_LAYER_IDS.length && current !== null; depth += 1) {
    const ink = layers[current]?.[role]
    if (ink === undefined) return NO_ROLE
    if (ink.mode === 'custom') {
      const own = scheme === 'dark' ? ink.dark : ink.light
      // An empty colour is the row's "跟随" state: take the colour from the
      // layer tree above, while this layer still owns its face and metrics.
      const inkValue = own === ''
        ? (INK_LAYER_PARENT[current] === null
            ? themed
            : resolveLayerInk(layers, INK_LAYER_PARENT[current]!, role, scheme, themed))
        : own
      return {
        ink: inkValue,
        family: ink.family,
        size: ink.size,
        weight: ink.weight,
        opacity: ink.opacity,
        leading: ink.leading,
      }
    }
    if (ink.mode === 'preset') return { ...NO_ROLE, ink: themed }
    current = INK_LAYER_PARENT[current]
  }
  return NO_ROLE
}

/**
 * The face and weight a layer paints one role in, resolved through the tree.
 *
 * Kept beside the colour resolver rather than folded into it: a caller often wants one
 * and not the other, and returning a tuple would make every colour read a face it does
 * not use.
 * @param layers - every layer's stored setting.
 * @param layer - the layer being resolved.
 * @param role - which role.
 * @returns the face ('' to keep the palette's) and the weight (0 to keep it).
 */
export function resolveLayerFace(
  layers: Record<InkLayer, LayerInk>,
  layer: InkLayer,
  role: InkRole,
): { family: string; weight: number; size: number; opacity: number } {
  const none = { family: '', weight: 0, size: 0, opacity: 0 }
  let current: InkLayer | null = layer
  for (let depth = 0; depth < INK_LAYER_IDS.length && current !== null; depth += 1) {
    const ink = layers[current]?.[role]
    if (ink === undefined) return none
    if (ink.mode === 'custom') {
      return { family: ink.family, weight: ink.weight, size: ink.size, opacity: ink.opacity }
    }
    // `preset` means the theme's own type, which is the palette's: nothing to write.
    if (ink.mode === 'preset') return none
    current = INK_LAYER_PARENT[current]
  }
  return none
}

export function resolveLayerInk(
  layers: Record<InkLayer, LayerInk>,
  layer: InkLayer,
  role: InkRole,
  scheme: EffectScheme,
  themed: string,
): string {
  // Walked rather than recursed on purpose: a stored record is user data, and a
  // cycle written by hand (or by a future migration) would hang the paint.
  let current: InkLayer | null = layer
  for (let depth = 0; depth < INK_LAYER_IDS.length && current !== null; depth += 1) {
    const ink = layers[current]?.[role]
    if (ink === undefined) return ''
    if (ink.mode === 'custom') {
      const own = scheme === 'dark' ? ink.dark : ink.light
      // Empty means the colour row is following: keep walking to the layer above.
      if (own !== '') return own
    }
    if (ink.mode === 'preset') return themed
    current = INK_LAYER_PARENT[current]
  }
  return themed
}

/** How a layer is named in the editor, as a locale key. */
export const INK_LAYER_LABEL: Readonly<Record<InkLayer, string>> = {
  window: 'aqua.inkLayerWindow',
  session: 'aqua.inkLayerSession',
  sidebar: 'aqua.inkLayerSidebar',
  rightbar: 'aqua.inkLayerRightbar',
}

/**
 * Which layer a pane belongs to.
 *
 * A pane is the next depth in after a layer, so its 跟随上层 means "whatever my layer
 * paints": the title row and the composer are panes OF the conversation, the rails are
 * both a layer and the pane that fills it, and the sheets open over the whole window so
 * they follow it. A pane's own colour out-ranks its layer's, which is the only reason
 * this map exists at all.
 */
export const PANE_LAYER: Readonly<Record<string, InkLayer>> = {
  sidebar: 'sidebar',
  rightbar: 'rightbar',
  header: 'session',
  composer: 'session',
  env: 'session',
  dialog: 'window',
  viewer: 'window',
}

/** One line under each layer's name, as a locale key. */
export const INK_LAYER_HINT: Readonly<Record<InkLayer, string>> = {
  window: 'aqua.inkWindowHint',
  session: 'aqua.sessionPaneHint',
  sidebar: 'aqua.inkLayerSidebarHint',
  rightbar: 'aqua.inkLayerRightbarHint',
}

/** The role names, as locale keys. */
export const INK_ROLE_LABEL: Readonly<Record<InkRole, string>> = {
  heading: 'aqua.inkRoleHeading',
  body: 'aqua.inkRoleBody',
  hint: 'aqua.inkRoleHint',
  caption: 'aqua.inkRoleCaption',
}

/** One line under each role, as locale keys. */
export const INK_ROLE_HINT: Readonly<Record<InkRole, string>> = {
  heading: 'aqua.inkRoleHeadingHint',
  body: 'aqua.inkRoleBodyHint',
  hint: 'aqua.inkRoleHintHint',
  caption: 'aqua.inkRoleCaptionHint',
}

/**
 * The three sources, as locale keys.
 *
 * The order is the order of the buttons: the nearest source first, because that is
 * the one most readers keep.
 */
export const INK_MODE_IDS: readonly InkMode[] = ['inherit', 'preset', 'custom']

/** One source's name, as a locale key. */
export const INK_MODE_LABEL: Readonly<Record<InkMode, string>> = {
  inherit: 'aqua.inkModeInherit',
  preset: 'aqua.inkModePreset',
  custom: 'aqua.inkModeCustom',
}

/** One source's one-line explanation, as a locale key. */
export const INK_MODE_HINT: Readonly<Record<InkMode, string>> = {
  inherit: 'aqua.inkModeInheritHint',
  preset: 'aqua.inkModePresetHint',
  custom: 'aqua.inkModeCustomHint',
}

/* The property-name builders are gone with the properties.
 *
 * A role's five answers used to be custom properties on the pane, read by stylesheet
 * rules keyed off a selector. That cannot work: the host declares its own `color` in
 * 1959 rules and its own `font-size` in 1261, and every one of those sits closer to the
 * text than the pane, so a value inherited from a container lost. The five answers are
 * inline declarations now, written by `role-stamper.ts` onto the element that owns the
 * text, and this module only resolves what those answers are.
 */

/**
 * Which custom property carries a pane's body-size SCALE.
 *
 * A pane's rows are drawn by the host with literal pixel sizes (`14px` for a
 * session title, `12px` for its meta line, `10px` for its timestamp), so a
 * `font-size` inherited from the column reaches none of them. The scale is the one
 * number that can move all three while keeping the ratio between them: each rule
 * multiplies its own shipped literal by it.
 *
 * It is separate from the size property because a size in px cannot be converted
 * into a multiplier by CSS; the layer divides by the shipped body size instead.
 * @param id - which pane.
 * @returns the property name.
 */
export function paneScaleProperty(id: string): string {
  return `--dsh-aqua-pane-scale-${id}`
}
