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
  /** The colour, when the mode is `custom`; '' means the palette's own. */
  light: string
  /** The same, for the dark board. */
  dark: string
  /** The face, when the mode is `custom`; '' means the palette's own. */
  family: string
  /** The weight, when the mode is `custom`; 0 means the palette's own. */
  weight: number
  /**
   * The size in px, when the mode is `custom`; 0 means the palette's own.
   *
   * A size is what makes a heading a heading, and it is the one part of the type that
   * used to live on a page of its own: a single 字号 knob for the whole document, which
   * could not make a heading larger than the prose it led. It belongs here, with the
   * face and the weight, on the role that actually uses it.
   */
  size: number
  /**
   * The ink's own strength, percent, when the mode is `custom`; 0 means the palette's.
   *
   * This is the knob the font page called 说明文字浓度. It dims a role without changing
   * its colour, which is how a hint stays the same hue as the prose while reading
   * quieter than it — and it belongs to the role, because how quiet a hint reads is a
   * property of being a hint, not of the page it is on.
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
    mode, light: '', dark: '', family: '', weight: 0, size: 0, opacity: 0,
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
 * 0 in a stored record means "the palette's own", and a slider cannot park its grip
 * on a value that is not on its scale. So the row shows and starts at these numbers
 * while it follows, and the first move away from them is what stops following. They
 * are the values the host's own tokens already paint, so a followed row is showing
 * what the reader actually sees.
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
 * The sizes a role may be set to, in px, with the shipped step.
 *
 * The range is the union of what the host allows its own text (10–22), its code (10–16)
 * and its terminal (10–20), plus the two steps a heading needs above the body. A single
 * role-sized knob has to cover all of them, so the range is the union rather than one
 * host spec.
 */
export const SIZE_RANGE: readonly number[] = Array.from({ length: 13 }, (_, index) => 10 + index)

/**
 * The strengths a role may be dimmed to, in percent, with the shipped step.
 *
 * 100 is "the palette's own", and it is stored as 0 rather than as 100 so the stylesheet
 * can tell "kept at full ink" from "set to full ink": the first writes no property at all.
 * The floor is 40% — below that a hint stops reading as quieter ink and starts reading as
 * a disabled control.
 */
export const OPACITY_RANGE: readonly number[] = Array.from({ length: 13 }, (_, index) => 40 + index * 5)

/** One axis a part row walks: its ends and the step the browser snaps to. */
export interface AxisSpec {
  min: number
  max: number
  step: number
}

/** The weight axis: the six stops a face actually has, one step each. */
export const WEIGHT_AXIS: AxisSpec = { min: 300, max: 800, step: 100 }

/** The size axis, in px. */
export const SIZE_AXIS: AxisSpec = { min: 10, max: 22, step: 1 }

/** The strength axis, in percent. */
export const STRENGTH_AXIS: AxisSpec = { min: 40, max: 100, step: 5 }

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
    return {
      mode,
      light: colour(raw.light),
      dark: colour(raw.dark),
      family: typeof raw.family === 'string' ? raw.family : '',
      weight: WEIGHTS.includes(Number(raw.weight)) ? Number(raw.weight) : 0,
      size: SIZE_RANGE.includes(Number(raw.size)) ? Number(raw.size) : 0,
      opacity: OPACITY_RANGE.includes(Number(raw.opacity)) ? Number(raw.opacity) : 0,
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
    if (ink.mode === 'custom') return scheme === 'dark' ? ink.dark : ink.light
    if (ink.mode === 'preset') return themed
    current = INK_LAYER_PARENT[current]
  }
  return ''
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

/**
 * Which custom property carries one role of one layer.
 *
 * Two properties, one per scheme, and the layer writes only the active half. That is
 * the same shape the conversation's single ink already used, and for the same
 * reason: a property resolved for the light board is the wrong ink on the dark one,
 * and rewriting all of them on every scheme change is a repaint nobody asked for.
 * @param layer - which layer.
 * @param role - which role.
 * @returns the property name, without the scheme suffix.
 */
export function layerInkProperty(layer: InkLayer, role: InkRole): string {
  return `--dsh-aqua-ink-${layer}-${role}`
}

/**
 * Which custom property carries one role's face.
 * @param layer - which layer.
 * @param role - which role.
 * @returns the property name.
 */
export function layerFaceProperty(layer: InkLayer, role: InkRole): string {
  return `--dsh-aqua-face-${layer}-${role}`
}

/**
 * Which custom property carries one role's weight.
 * @param layer - which layer.
 * @param role - which role.
 * @returns the property name.
 */
export function layerWeightProperty(layer: InkLayer, role: InkRole): string {
  return `--dsh-aqua-font-weight-${layer}-${role}`
}

/**
 * Which custom property carries one role's size.
 * @param layer - which layer.
 * @param role - which role.
 * @returns the property name.
 */
export function layerSizeProperty(layer: InkLayer, role: InkRole): string {
  return `--dsh-aqua-font-size-${layer}-${role}`
}

/**
 * Which custom property carries one role's ink strength.
 * @param layer - which layer.
 * @param role - which role.
 * @returns the property name.
 */
export function layerOpacityProperty(layer: InkLayer, role: InkRole): string {
  return `--dsh-aqua-ink-strength-${layer}-${role}`
}

/*
 * The same four answers for a PANE, which sits one depth inside its layer.
 *
 * A pane's card carries the same rows a layer's does, so a pane that stores a face has
 * to paint it or the row does nothing. The names are kept apart from the layer's because
 * `sidebar` and `rightbar` are both a layer and the pane that fills it: one name would
 * carry two meanings and the last writer would win on both.
 */

/*
 * The `pane-` infix is load-bearing, not decoration.
 *
 * `sidebar` and `rightbar` are BOTH a layer of the tree and the pane that fills that
 * layer. Without the infix the pane loop and the layer loop emit the same three names
 * for those two, and the layer loop runs last — so a rail's own face, weight and size
 * were deleted by the layer's answer a few lines after being written, and the rail
 * could only ever show what its layer said. The infix gives the pane its own slot and
 * leaves the layer's name to be the fallback the stylesheet already reads.
 */

/** Which custom property carries one role's face inside a pane. */
export function paneFaceProperty(id: string, role: InkRole): string {
  return `--dsh-aqua-pane-face-${id}-${role}`
}

/** Which custom property carries one role's weight inside a pane. */
export function paneWeightProperty(id: string, role: InkRole): string {
  return `--dsh-aqua-pane-weight-${id}-${role}`
}

/** Which custom property carries one role's size inside a pane. */
export function paneSizeProperty(id: string, role: InkRole): string {
  return `--dsh-aqua-pane-size-${id}-${role}`
}

/** Which custom property carries one role's ink strength inside a pane. */
export function paneOpacityProperty(id: string, role: InkRole): string {
  return `--dsh-aqua-pane-ink-strength-${id}-${role}`
}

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
