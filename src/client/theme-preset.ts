/**
 * Theme presets: named bundles of every colour this skin owns.
 *
 * A preset is not a palette. A palette is the ink of the text; a THEME also owns
 * the glass tint, the fluid board, the glow, the fish and the mesh, because "a red
 * theme" that left the water blue would be a red heading on a blue app.
 *
 * The ink pairs below are the ones the old 字色方案 list carried: they were chosen
 * against this skin's glass for contrast, and a theme is now the only place they
 * live. Adding a theme means adding a row to {@link THEME_SEEDS}, which is why the
 * seeds are a flat table with one line per theme rather than five nested objects.
 *
 * The switches are the other half of the design, and they use the same idea as the
 * per-region press. Turning a channel OFF hands it back to whatever was set by hand
 * — preserved, not cleared. Turning it back ON writes the preset's value again.
 */
import type { EffectScheme } from './effect-tuning.ts'
import { INK_REGIONS, type InkRegion } from './text-tuning.ts'

/** A channel a preset can drive. */
export type ThemeChannel =
  | 'ink'
  | 'inkSecondary'
  | 'inkTertiary'
  | 'inkCaption'
  | 'inkLink'
  | 'accent'
  | 'glass'
  | 'fluid'
  | 'glow'
  | 'critters'
  | 'whale'
  | 'mesh'
  | 'scrollbar'

/**
 * The ink channels that the master switch governs.
 *
 * `ink` is the master: the body colour. Everything else in the app that is "text"
 * is a step away from it, and a master that also owned all four steps at once is
 * exactly what made one switch recolour five tokens. The master stays a switch of
 * its own — the body ink — and each step gets its own, so a reader who wants the
 * theme's headings but their own grey captions can say so.
 */
export const INK_CHILD_CHANNELS = ['inkSecondary', 'inkTertiary', 'inkCaption', 'inkLink'] as const

/** One switch on the theme page, with the children its master governs. */
export interface ThemeChannelGroup {
  /** The switch itself. */
  id: ThemeChannel
  /** Children, each its own switch, shown indented under the master. */
  children: readonly ThemeChannel[]
}

/**
 * Every channel, grouped, in the order the theme page lists them.
 *
 * This is the SUMMARY of every follow decision in the app: each child is one
 * control that also exists beside the colour it paints, and both write the same
 * flag. A channel missing here is a follow button with nowhere to be seen.
 */
export const THEME_CHANNEL_GROUPS: readonly ThemeChannelGroup[] = [
  {
    id: 'ink',
    children: ['inkSecondary', 'inkTertiary', 'inkCaption', 'inkLink'],
  },
  { id: 'accent', children: [] },
  { id: 'glass', children: [] },
  { id: 'fluid', children: [] },
  { id: 'glow', children: [] },
  { id: 'critters', children: [] },
  { id: 'whale', children: [] },
  { id: 'mesh', children: [] },
  { id: 'scrollbar', children: [] },
]

/** Every channel id, master first then its children, in page order. */
export const THEME_CHANNELS: readonly ThemeChannel[] = THEME_CHANNEL_GROUPS.flatMap(
  group => [group.id, ...group.children],
)

/**
 * Whether a channel is a child of another.
 * @param channel - which channel.
 * @returns its master, or null when it is one.
 */
export function masterOf(channel: ThemeChannel): ThemeChannel | null {
  for (const group of THEME_CHANNEL_GROUPS) {
    if (group.children.includes(channel)) return group.id
  }
  return null
}


/** A colour in both schemes. */
export type Pair = Record<EffectScheme, string>

/** What one channel holds. */
export interface ChannelValue {
  /** The main colour of this channel. */
  primary: Pair
  /** Its companion, where the channel has one. */
  accent?: Pair
}

/**
 * One theme's source row.
 *
 * Twelve colours, one line: the ink and its accent are stated because they carry
 * contrast and must be judged by eye; the rest are derived from them so a theme
 * cannot end up with a crimson heading over a teal board by a typo.
 */
interface ThemeSeed {
  /** Stable id; also the stored value. */
  id: string
  /** Locale key for its name. */
  label: string
  /** Body ink on the light board, and on the dark one. */
  inkLight: string
  inkDark: string
  /** Link and emphasis ink. */
  accentLight: string
  accentDark: string
  /** The saturation anchor every derived colour is built around. */
  hue: number
}

/**
 * The shipped themes.
 *
 * The first eight ids and names are the old 字色方案 list, because a reader who had
 * picked 青瓷 there expects 青瓷 to still mean the same ink. The rest are new, and
 * each one moves the water, the glow and the fish with it.
 */
const THEME_SEEDS: readonly ThemeSeed[] = [
  { id: 'ink', label: 'aqua.themeInk', inkLight: '#1B1B1F', inkDark: '#F2F2F5', accentLight: '#C2410C', accentDark: '#FB923C', hue: 22 },
  { id: 'navy', label: 'aqua.themeNavy', inkLight: '#13243E', inkDark: '#EAF2FC', accentLight: '#1D4ED8', accentDark: '#93C5FD', hue: 214 },
  { id: 'forest', label: 'aqua.themeForest', inkLight: '#16302A', inkDark: '#E4F5EE', accentLight: '#15803D', accentDark: '#4ADE80', hue: 152 },
  { id: 'sepia', label: 'aqua.themeSepia', inkLight: '#33261A', inkDark: '#F5EBDD', accentLight: '#9A3412', accentDark: '#FDBA74', hue: 30 },
  { id: 'violet', label: 'aqua.themeViolet', inkLight: '#2A2140', inkDark: '#EFE9FB', accentLight: '#6D28D9', accentDark: '#C4B5FD', hue: 265 },
  { id: 'rose', label: 'aqua.themeRose', inkLight: '#3A1F2B', inkDark: '#FCE8EF', accentLight: '#BE123C', accentDark: '#FDA4AF', hue: 342 },
  { id: 'celadon', label: 'aqua.themeCeladon', inkLight: '#1D3330', inkDark: '#E3F2EF', accentLight: '#0F766E', accentDark: '#5EEAD4', hue: 176 },
  { id: 'graphite', label: 'aqua.themeGraphite', inkLight: '#26282B', inkDark: '#E8EAED', accentLight: '#475569', accentDark: '#94A3B8', hue: 220 },
  { id: 'crimson', label: 'aqua.themeCrimson', inkLight: '#3A1518', inkDark: '#FBE9E7', accentLight: '#B3261E', accentDark: '#FF9E8F', hue: 6 },
  { id: 'amber', label: 'aqua.themeAmber', inkLight: '#33230C', inkDark: '#FBF1DE', accentLight: '#B45309', accentDark: '#FBBF24', hue: 38 },
  { id: 'ocean', label: 'aqua.themeOcean', inkLight: '#0F2C3F', inkDark: '#E4F1FA', accentLight: '#0369A1', accentDark: '#7DD3FC', hue: 196 },
  { id: 'plum', label: 'aqua.themePlum', inkLight: '#33182F', inkDark: '#FAE8F4', accentLight: '#9D174D', accentDark: '#F9A8D4', hue: 318 },
  { id: 'moss', label: 'aqua.themeMoss', inkLight: '#262E18', inkDark: '#EEF3E2', accentLight: '#4D7C0F', accentDark: '#BEF264', hue: 92 },
  { id: 'slate', label: 'aqua.themeSlate', inkLight: '#1C2430', inkDark: '#E6EDF5', accentLight: '#3F76D8', accentDark: '#93B8F0', hue: 210 },
]

/** One named theme, fully resolved. */
export interface ThemePreset {
  id: string
  label: string
  /** The colour its card is drawn with, per scheme. */
  swatch: Pair
  /**
   * The theme's anchor hue, in degrees.
   *
   * Exposed because a few surfaces carry the theme as a HUE rather than as one of
   * the eight channels: the hairline and the shadow every card draws under itself
   * are the same navy on every theme unless something states otherwise, and the
   * sample picture on the material page is drawn as an SVG whose stops have to be
   * computed rather than read from a property.
   */
  hue: number
  channels: Record<ThemeChannel, ChannelValue>
}

/**
 * HSL to `#rrggbb`.
 * @param h - hue, degrees.
 * @param s - saturation, 0-1.
 * @param l - lightness, 0-1.
 * @returns the hex colour.
 */
function hsl(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h % 360) / 60) % 2 - 1))
  const m = l - c / 2
  let r = 0
  let g = 0
  let b = 0
  if (h < 60) { r = c; g = x } else if (h < 120) { r = x; g = c }
  else if (h < 180) { g = c; b = x } else if (h < 240) { g = x; b = c }
  else if (h < 300) { r = x; b = c } else { r = c; b = x }
  const hex = (v: number): string => Math.round((v + m) * 255).toString(16).padStart(2, '0')
  return `#${hex(r)}${hex(g)}${hex(b)}`
}

/**
 * Resolve one seed into a complete theme.
 *
 * Every derived colour is a function of the seed's hue and its two ink colours, so
 * the board, the glow and the fish always agree with the text instead of having
 * been picked separately and slowly drifting apart.
 * @param seed - the one-line source row.
 * @returns the resolved theme.
 */
function build(seed: ThemeSeed): ThemePreset {
  const h = ((seed.hue % 360) + 360) % 360
  // The water: a mid-bright wash on light, a deep one on dark. Two stops so the
  // board has a direction rather than being one flat colour.
  const waterLight = hsl(h, 0.55, 0.78)
  const waterLight2 = hsl(h, 0.42, 0.9)
  const waterDark = hsl(h, 0.55, 0.22)
  const waterDark2 = hsl(h, 0.5, 0.33)
  // The glass: the board's own hue pushed almost to neutral, so a theme tints the
  // material without turning the card into a coloured slab.
  // Saturation stays low so a card is never a coloured slab, but the shipped
  // 0.18 / 0.975 was indistinguishable from white: every preset's glass looked
  // identical, which read as "the settings sheet does not follow the theme".
  //
  // The dark plate was the opposite failure: 13% lightness over a dark board is
  // black, so the settings sheet read as a solid black slab no matter which preset
  // was on. 20% leaves room for the hue to show while the plate still reads darker
  // than every card laid on it.
  const glassLight = hsl(h, 0.45, 0.9)
  const glassDark = hsl(h, 0.34, 0.2)
  // The glow is a specular highlight, so it is a pale version of the accent rather
  // than the accent: a fully saturated glow reads as a lamp, not as light. It was
  // white on the light board for every theme, which is why the light half of the
  // glow looked identical across all fourteen — a white light has no hue to follow.
  // The tint is shallow on purpose: light, but the theme's light.
  //
  // The dark half is much dimmer than a light-mode highlight. A pale wash on a
  // near-black pane is the brightest thing on screen, and the gloss then reads as a
  // lamp rather than as the pointer's own reflection.
  const glowLight = hsl(h, 0.32, 0.88)
  const glowDark = hsl(h, 0.4, 0.55)
  const fishLight = hsl(h, 0.42, 0.55)
  const fishDark = hsl(h, 0.72, 0.76)
  // The whale is a pale wash of the same hue, one step darker than the fish on the
  // light board so a large silhouette still reads as a shape and not as a stain.
  const whaleLight = hsl(h, 0.34, 0.46)
  const whaleDark = hsl(h, 0.6, 0.86)
  const fishAccentLight = hsl(h, 0.4, 0.88)
  const fishAccentDark = hsl(h, 0.45, 0.5)
  const meshLight = hsl(h, 0.45, 0.4)
  const meshDark = hsl(h, 0.72, 0.76)
  // The four text steps are mixed off the body ink towards the accent, which is
  // what keeps an explanatory line in the same family as the prose instead of
  // turning it grey. Each is a channel of its own so a reader can take the theme's
  // headings and keep their own captions.
  const step = (share: number): Pair => ({
    light: hsl(h, 0.16 + (1 - share) * 0.2, 0.2 + (1 - share) * 0.34),
    dark: hsl(h, 0.2 + (1 - share) * 0.22, 0.95 - (1 - share) * 0.3),
  })
  const secondary = step(0.82)
  const tertiary = step(0.66)
  const caption = step(0.58)
  // The scrollbar is surface, not ink: a low-alpha version of the accent reads as
  // the glass being thicker there rather than as a control laid on top.
  const barLight = hsl(h, 0.34, 0.32)
  const barDark = hsl(h, 0.5, 0.78)
  // The edge is the ink every card draws its hairline and its drop shadow with. It
  // was a fixed navy (`rgb(19 45 83)`) on the light board and a fixed pale blue
  // (`rgb(148 180 220)`) on the dark one, which is why a magenta theme still had
  // blue borders: 295 declarations across the two sheets said the same two colours.
  // The edge is the ink at low alpha, so it moves with the ink channel and stays a
  // neutral outline instead of becoming a second accent.
  return {
    id: seed.id,
    label: seed.label,
    swatch: { light: seed.accentLight, dark: seed.accentDark },
    hue: h,
    channels: {
      ink: { primary: { light: seed.inkLight, dark: seed.inkDark } },
      inkSecondary: { primary: secondary },
      inkTertiary: { primary: tertiary },
      inkCaption: { primary: caption },
      inkLink: { primary: { light: seed.accentLight, dark: seed.accentDark } },
      accent: { primary: { light: seed.accentLight, dark: seed.accentDark } },
      glass: { primary: { light: glassLight, dark: glassDark } },
      fluid: {
        primary: { light: waterLight, dark: waterDark },
        accent: { light: waterLight2, dark: waterDark2 },
      },
      glow: { primary: { light: glowLight, dark: glowDark } },
      critters: {
        primary: { light: fishLight, dark: fishDark },
        accent: { light: fishAccentLight, dark: fishAccentDark },
      },
      whale: { primary: { light: whaleLight, dark: whaleDark } },
      mesh: { primary: { light: meshLight, dark: meshDark } },
      scrollbar: { primary: { light: barLight, dark: barDark } },
    },
  }
}

/** Every theme, in the order the page lists them. */
export const THEME_PRESETS: readonly ThemePreset[] = THEME_SEEDS.map(build)

/** Every channel on by default: choosing a theme and finding half of it missing
 *  reads as a broken theme. */
export const THEME_CHANNEL_DEFAULTS: Record<ThemeChannel, boolean> = {
  ink: true,
  inkSecondary: true,
  inkTertiary: true,
  inkCaption: true,
  inkLink: true,
  accent: true,
  glass: true,
  fluid: true,
  glow: true,
  critters: true,
  whale: true,
  mesh: true,
  scrollbar: true,
}

/** Which channels the preset drives, and which panes take its ink. */
export interface ThemeSettings {
  /** The chosen preset, or '' for none (every channel is then off). */
  preset: string
  /** Which channels the preset drives. */
  channels: Record<ThemeChannel, boolean>
  /**
   * Which panes take the preset's ink.
   *
   * A pane that is off keeps whatever colour was set by hand on the text page —
   * preserved, not cleared — so switching a theme off gives back the previous
   * colours instead of the shipped ones.
   */
}

/** Nothing applied, nothing switched on. */
export const THEME_DEFAULTS: ThemeSettings = {
  preset: '',
  channels: { ...THEME_CHANNEL_DEFAULTS },
}

/**
 * Look one preset up.
 * @param id - the stored id.
 * @returns the preset, or null when the id no longer exists.
 */
export function presetOf(id: string): ThemePreset | null {
  return THEME_PRESETS.find(entry => entry.id === id) ?? null
}

/**
 * Normalise a stored record.
 *
 * A stored `false` is meaningful and must survive, so the booleans are read with
 * `!== false` rather than with truthiness — the same trap the region records have.
 * @param stored - whatever came out of storage.
 * @returns a record whose preset exists and whose switches are booleans.
 */
export function normaliseTheme(stored: unknown): ThemeSettings {
  const record = (stored ?? {}) as Partial<ThemeSettings>
  const preset = typeof record.preset === 'string' && presetOf(record.preset) !== null ? record.preset : ''
  const channels = (record.channels ?? {}) as Partial<Record<ThemeChannel, boolean>>
  const out = {} as Record<ThemeChannel, boolean>
  for (const id of THEME_CHANNELS) {
    // No preset selected means nothing may be on: a channel left on with no preset
    // would have no value to write and would silently do nothing.
    out[id] = preset === '' ? false : channels[id] !== false
  }

  return { preset, channels: out }
}

/**
 * Whether a channel is currently painted by the preset.
 *
 * One switch, one colour — including the text steps. The master used to gate its
 * children, which read as a convenience and behaved as a trap: pressing 取消跟随 on
 * the body ink switched the two small sizes off with it, and the pane showed three
 * unfollowed rows from one click. The indentation says where the steps belong; the
 * flag says what each one does, and it does only its own.
 * @param settings - the stored theme settings.
 * @param channel - which channel.
 * @returns true when the preset drives it.
 */
export function channelOn(settings: ThemeSettings, channel: ThemeChannel): boolean {
  if (settings.preset === '') return false
  return settings.channels[channel] !== false
}

/**
 * The colour a channel paints, or '' when the preset does not drive it.
 * @param settings - the stored theme settings.
 * @param channel - which channel.
 * @param scheme - which scheme is painting.
 * @param accent - true for the channel's companion colour.
 * @returns a #rrggbb colour, or ''.
 */
export function channelColour(
  settings: ThemeSettings,
  channel: ThemeChannel,
  scheme: EffectScheme,
  accent = false,
): string {
  if (!channelOn(settings, channel)) return ''
  const preset = presetOf(settings.preset)
  if (preset === null) return ''
  const value = preset.channels[channel]
  const pair = accent ? value.accent : value.primary
  return pair === undefined ? '' : pair[scheme]
}

/**
 * The ink the preset gives one pane, or '' when that pane keeps its own.
 * @param settings - the stored theme settings.
 * @param id - which pane.
 * @param scheme - which scheme is painting.
 * @param accent - true for the companion colour.
 * @returns a #rrggbb colour, or ''.
 */
export function regionInkOf(
  settings: ThemeSettings,
  id: InkRegion,
  scheme: EffectScheme,
  accent = false,
): string {
  if (settings.preset === '' || settings.channels.ink === false) return ''
  // No per-pane flag any more: the ink channel is the master switch, and what this pane
  // does differently is its OWN role record. Reading a second flag here is what made the
  // theme page's list able to switch off a colour the pane still showed as on.
  return channelColour(settings, 'ink', scheme, accent)
}

/**
 * The token overrides one theme's ink produces.
 *
 * One token per channel, and each is its own switch: primary takes the body ink,
 * secondary / tertiary / caption take their own step, and the link takes the
 * accent. That is the whole reason the steps are channels — a single "ink" switch
 * that wrote all five tokens is what made one control recolour the entire page.
 * The brand token is deliberately absent: a brand fill that went orange would
 * recolour every primary button.
 * @param settings - the stored theme settings.
 * @returns the override table, empty when no ink channel is on.
 */
export function inkTokens(settings: ThemeSettings): Record<string, Pair> {
  const out: Record<string, Pair> = {}
  const preset = presetOf(settings.preset)
  if (preset === null) return out
  /** Add the tokens one channel paints, when that channel is on. */
  const put = (channel: ThemeChannel, tokens: readonly string[]): void => {
    if (!channelOn(settings, channel)) return
    const pair = preset.channels[channel].primary
    for (const token of tokens) out[token] = pair
  }
  put('ink', ['--dsw-alias-label-primary', '--dsw-alias-label-primary-bluish', '--dsw-alias-label-primary-dimmed'])
  put('inkSecondary', ['--dsw-alias-label-secondary'])
  put('inkTertiary', ['--dsw-alias-label-tertiary'])
  put('inkCaption', ['--dsw-alias-label-caption'])
  // The link token has its own switch so a reader can keep the theme's prose and
  // their own link blue.
  put('inkLink', ['--dsw-alias-link'])
  return out
}

/**
 * The anchor hue of the chosen theme, or null when no theme is on.
 * @param settings - the stored theme settings.
 * @returns the hue in degrees.
 */
export function hueOf(settings: ThemeSettings): number | null {
  const preset = presetOf(settings.preset)
  return preset === null ? null : preset.hue
}

/**
 * Rotate one colour's hue, keeping its saturation and lightness.
 *
 * The sample picture on the material page is an SVG: its stops are literals in a
 * data URL, so no custom property can reach them. Rather than pick nine new stops
 * per theme — nine chances to land on a combination nobody looked at — the shipped
 * picture keeps its own lightness and saturation and only slides around the wheel
 * to the theme's hue. The result has the same contrast and the same amount of
 * detail for the blur to eat.
 * @param colour - a `#rrggbb` colour.
 * @param from - the hue it was drawn at, in degrees.
 * @param to - the hue it should sit at, in degrees.
 * @returns the rotated `#rrggbb`, or the input when it is not a hex colour.
 */
export function rotateHue(colour: string, from: number, to: number): string {
  const match = /^#([0-9a-f]{6})$/i.exec(colour)
  if (match === null) return colour
  const value = match[1]
  const channel = (index: number): number => parseInt(value.slice(index, index + 2), 16) / 255
  const r = channel(0)
  const g = channel(2)
  const b = channel(4)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  let hue = 0
  if (delta !== 0) {
    if (max === r) hue = ((g - b) / delta) % 6
    else if (max === g) hue = (b - r) / delta + 2
    else hue = (r - g) / delta + 4
    hue *= 60
    if (hue < 0) hue += 360
  }
  const lightness = (max + min) / 2
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1))
  const shifted = (((hue - from + to) % 360) + 360) % 360
  return hsl(shifted, saturation, lightness)
}

/**
 * The accent family: every fill the eye reads as "the app's colour".
 *
 * This is the group the reader sees first and the one a theme most needs to own.
 * The host builds all of it from one static blue — `--dsw-static-deepseek-500` and
 * its `-blue-*` neighbours — and this skin had overridden only four of the
 * seventeen tokens that read it, so a crimson theme still had blue file icons, a
 * blue running-status line, a blue selection underlay, a blue toast action and a
 * blue trajectory accent. Listing the whole family here is what makes the switch
 * mean what it says.
 *
 * It is one switch, not seventeen, because these ARE one colour: a send button in a
 * different blue from the primary action beside it would be a bug, not a
 * preference. The tints are the same colour at a low alpha, which is how the host
 * derives them too.
 * @param settings - the stored theme settings.
 * @returns the override table, empty when the accent channel is off.
 */
export function accentTokens(settings: ThemeSettings): Record<string, Pair> {
  const preset = presetOf(settings.preset)
  if (preset === null || !channelOn(settings, 'accent')) return {}
  const accent = preset.channels.accent.primary
  /** The same colour one step lighter — the skin's own hover relationship. */
  const lift = (hex: string): string => `color-mix(in srgb, ${hex} 82%, rgb(255 255 255))`
  /** The same colour as a wash, for a fill that carries something else on top. */
  const wash = (hex: string, share: number): string => `color-mix(in srgb, ${hex} ${share}%, transparent)`
  const pair = (make: (value: string) => string): Pair => ({ light: make(accent.light), dark: make(accent.dark) })
  const both = (value: Pair): Pair => ({ light: value.light, dark: value.dark })
  return {
    '--dsw-alias-state-business-primary': both(accent),
    '--dsw-alias-brand-primary-new-colorprimary-new-color': both(accent),
    '--dsw-alias-button-primary-fill': both(accent),
    '--dsw-alias-button-info-fill': both(accent),
    '--dsw-alias-button-primary-hover': pair(lift),
    '--dsw-alias-button-info-hover': pair(lift),
    // The running-status ink. The host paints 「深度求索中」 with the deep-diving
    // alias and its shimmer with the 30% variant of the same mix, so both were the
    // one blue in the app a theme could not reach. The status line is the app
    // speaking in its own colour, so it has to be the theme's.
    '--dsw-alias-label-deep-diving': both(accent),
    '--dsw-alias-label-deep-diving-shimmer': pair(lift),
    // The accent's other placements: the selected chip's tick, the trajectory bar,
    // the toast action, the file-type glyph, the text-selection underlay and the
    // message-count bar on a chart. Each was pinned to the static blue directly, so
    // a theme that recoloured the buttons left all six behind.
    '--dsw-alias-state-business-tertiary': pair(value => wash(value, 14)),
    '--dsw-specific-sidebar-nav-item-active-accent': pair(value => wash(value, 16)),
    '--dsw-alias-trajectory-accent': both(accent),
    '--dsw-alias-toast-action': pair(lift),
    '--dsh-file-type-default-color': both(accent),
    '--dsw-alias-bg-document-selection': pair(value => wash(value, 40)),
    '--dsw-alias-chart-messages': pair(value => wash(value, 62)),
    // The rows and cells the pointer crosses. These are washes of the accent at the
    // densities the skin's own table states in ink, so a hover follows the theme
    // instead of laying the same blue rectangle over every preset. Four of them: the
    // ordinary wash, the stronger one a pressed or current cell takes, the settings
    // sheet's selected row and its hover. `-hover-solid` and `-hover-danger` are left
    // alone — the first is a surface (glass, not a tint) and the second is the error
    // colour, which is not the theme's to paint.
    '--dsw-alias-interactive-bg-hover': pair(value => wash(value, 8)),
    '--dsw-alias-interactive-bg-hover-accent': pair(value => wash(value, 12)),
    '--dsw-alias-interactive-bg-active': pair(value => wash(value, 16)),
    '--dsw-specific-sidebar-nav-item-active': pair(value => wash(value, 12)),
    '--dsw-specific-sidebar-nav-item-hover': pair(value => wash(value, 7)),
  }
}

/**
 * The scrollbar's ink.
 *
 * The host renders its own bar from `--dsh-scrollbar-thumb` and
 * `--dsh-scrollbar-thumb-hover`, which the host derives from the `-l1`/`-l2`
 * aliases. Writing all four keeps the window bar, the pane bars and the plugin's
 * own bars in one colour — the alternative was the window following the theme while
 * the plugin's pages kept the shipped ink.
 *
 * One table per scheme, because the host swaps its whole palette on the `body`
 * attribute and a bar written for one board is invisible on the other: the dark
 * theme's ink is pale, so the same colour at 26% reads as a light smear on a dark
 * bar. The caller that wants the current board takes one of the two.
 * @param settings - the stored theme settings.
 * @returns the four values for each scheme, empty when the channel is off.
 */
export function scrollbarTokens(settings: ThemeSettings): Record<EffectScheme, Record<string, string>> {
  const out = { light: {}, dark: {} } as Record<EffectScheme, Record<string, string>>
  for (const scheme of ['light', 'dark'] as const) {
    const ink = channelColour(settings, 'scrollbar', scheme)
    if (ink === '') continue
    // A theme states one colour; the four tokens are that colour at two opacities,
    // which is what keeps the thumb reading as thickness rather than as a chip.
    out[scheme] = {
      '--dsw-alias-scrollbar-bg-l1': `color-mix(in srgb, ${ink} 26%, transparent)`,
      '--dsw-alias-scrollbar-hover-l1': `color-mix(in srgb, ${ink} 46%, transparent)`,
      '--dsw-alias-scrollbar-bg-l2': `color-mix(in srgb, ${ink} 32%, transparent)`,
      '--dsw-alias-scrollbar-hover-l2': `color-mix(in srgb, ${ink} 54%, transparent)`,
    }
  }
  return out
}
