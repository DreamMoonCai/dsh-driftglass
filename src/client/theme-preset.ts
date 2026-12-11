/**
 * Theme presets: named bundles of every colour this skin owns.
 *
 * A preset is not a palette. A palette here is the ink of the text; a THEME also
 * owns the glass tint, the fluid board, the glow, the fish, the mesh and the press,
 * because "a red theme" that left the water blue would be a red heading on a blue
 * app. So a preset carries one value per channel, and each channel has its own
 * switch: a reader who only wants the water can turn everything else off and keep
 * their own ink.
 *
 * The switches are the interesting part, and they are the same idea the per-region
 * press already uses. Turning a channel OFF hands it back to whatever the reader
 * set by hand — which is preserved, not overwritten. Turning it back ON writes the
 * preset's value again. That is why every channel here is a pair: the preset value
 * and the manual value can coexist, and the switch is which one paints.
 */
import type { EffectScheme } from './effect-tuning.ts'
import { INK_REGIONS, type InkRegion } from './text-tuning.ts'

/**
 * A channel a preset can drive.
 *
 * `ink` is the text palette; the rest are the appearances the skin paints itself.
 * They are separate because they are separate decisions: the water can be crimson
 * while the text stays ink-black, and the map exists to say which one a reader
 * means.
 */
export type ThemeChannel =
  | 'ink'
  | 'glass'
  | 'fluid'
  | 'glow'
  | 'critters'
  | 'mesh'

/** Every channel, in the order the page lists them. */
export const THEME_CHANNELS: readonly ThemeChannel[] = [
  'ink', 'glass', 'fluid', 'glow', 'critters', 'mesh',
]

/**
 * What one channel holds.
 *
 * Two colours per scheme rather than one: every surface in this app has a light and
 * a dark half, and a single colour forced into both is how a theme ends up
 * illegible on one board. `accent` is optional because only the ink channel and the
 * glow have a second colour with a job.
 */
export interface ChannelValue {
  /** The main colour of this channel. */
  primary: Record<EffectScheme, string>
  /** Its companion, where the channel has one. */
  accent?: Record<EffectScheme, string>
}

/** One named preset: every channel's value plus the two colours it is drawn with. */
export interface ThemePreset {
  /** Stable id; also the stored value. */
  id: string
  /** Locale key for its name. */
  label: string
  /** The one colour the swatch behind its name uses, per scheme. */
  swatch: Record<EffectScheme, string>
  /** One value per channel. */
  channels: Record<ThemeChannel, ChannelValue>
}

/**
 * The shipped presets.
 *
 * Each one is a complete look rather than a tint: the water, the glass, the glow,
 * the fish and the ink all move together, which is the only way a "crimson theme"
 * reads as a theme instead of as a recoloured heading.
 */
export const THEME_PRESETS: readonly ThemePreset[] = [
  {
    id: 'deepsea',
    label: 'aqua.themeDeepsea',
    swatch: { light: '#3F76D8', dark: '#7EA4DF' },
    channels: {
      ink: {
        primary: { light: '#13243E', dark: '#EAF2FC' },
        accent: { light: '#2E5EB8', dark: '#BFD6F6' },
      },
      glass: { primary: { light: '#F4F8FD', dark: '#0C121B' } },
      fluid: {
        primary: { light: '#8FC4F0', dark: '#123A66' },
        accent: { light: '#D6E9FB', dark: '#1E568C' },
      },
      glow: { primary: { light: '#FFFFFF', dark: '#FFFFFF' } },
      critters: {
        primary: { light: '#5B86C4', dark: '#96C4FF' },
        accent: { light: '#C8E2FF', dark: '#4E7FB8' },
      },
      mesh: { primary: { light: '#3C64A0', dark: '#96C4FF' } },
    },
  },
  {
    id: 'crimson',
    label: 'aqua.themeCrimson',
    swatch: { light: '#C0392B', dark: '#F07A6A' },
    channels: {
      ink: {
        primary: { light: '#3A1518', dark: '#FBE9E7' },
        accent: { light: '#B3261E', dark: '#FF9E8F' },
      },
      glass: { primary: { light: '#FDF5F4', dark: '#180B0B' } },
      fluid: {
        primary: { light: '#F2A99E', dark: '#5C1512' },
        accent: { light: '#FBDCD6', dark: '#8A2420' },
      },
      glow: { primary: { light: '#FFFFFF', dark: '#FFE6E0' } },
      critters: {
        primary: { light: '#C0504A', dark: '#FFA79B' },
        accent: { light: '#FFD5CC', dark: '#8E3530' },
      },
      mesh: { primary: { light: '#A33A31', dark: '#FF9E8F' } },
    },
  },
  {
    id: 'jade',
    label: 'aqua.themeJade',
    swatch: { light: '#0F766E', dark: '#5EEAD4' },
    channels: {
      ink: {
        primary: { light: '#0E2A27', dark: '#E2F6F2' },
        accent: { light: '#0F766E', dark: '#5EEAD4' },
      },
      glass: { primary: { light: '#F2FBF8', dark: '#08120F' } },
      fluid: {
        primary: { light: '#9BDCC9', dark: '#0B3B33' },
        accent: { light: '#D8F5EC', dark: '#125C50' },
      },
      glow: { primary: { light: '#FFFFFF', dark: '#E6FFF8' } },
      critters: {
        primary: { light: '#3E9A88', dark: '#7FE8D2' },
        accent: { light: '#CFF3E9', dark: '#2C6E60' },
      },
      mesh: { primary: { light: '#24786A', dark: '#7FE8D2' } },
    },
  },
  {
    id: 'amber',
    label: 'aqua.themeAmber',
    swatch: { light: '#B45309', dark: '#FBBF24' },
    channels: {
      ink: {
        primary: { light: '#33230C', dark: '#FBF1DE' },
        accent: { light: '#B45309', dark: '#FBBF24' },
      },
      glass: { primary: { light: '#FDF9F1', dark: '#150F05' } },
      fluid: {
        primary: { light: '#F0CE95', dark: '#4B3410' },
        accent: { light: '#FCEDD3', dark: '#77531A' },
      },
      glow: { primary: { light: '#FFFFFF', dark: '#FFF3DA' } },
      critters: {
        primary: { light: '#C08A2E', dark: '#FFD480' },
        accent: { light: '#FBE9C8', dark: '#8A6520' },
      },
      mesh: { primary: { light: '#8A5B14', dark: '#FFD480' } },
    },
  },
  {
    id: 'violet',
    label: 'aqua.themeViolet',
    swatch: { light: '#6D28D9', dark: '#C4B5FD' },
    channels: {
      ink: {
        primary: { light: '#251A3D', dark: '#F2ECFD' },
        accent: { light: '#6D28D9', dark: '#C4B5FD' },
      },
      glass: { primary: { light: '#F8F5FE', dark: '#100A1C' } },
      fluid: {
        primary: { light: '#C3AEF2', dark: '#39205E' },
        accent: { light: '#EBE1FC', dark: '#553188' },
      },
      glow: { primary: { light: '#FFFFFF', dark: '#F1E9FF' } },
      critters: {
        primary: { light: '#7C5CC4', dark: '#C4B5FD' },
        accent: { light: '#E4DBFB', dark: '#5A4192' },
      },
      mesh: { primary: { light: '#5B3FA0', dark: '#C4B5FD' } },
    },
  },
  {
    id: 'mono',
    label: 'aqua.themeMono',
    swatch: { light: '#3F3F46', dark: '#D4D4D8' },
    channels: {
      ink: {
        primary: { light: '#1C1C20', dark: '#F0F0F2' },
        accent: { light: '#52525B', dark: '#A1A1AA' },
      },
      glass: { primary: { light: '#F7F7F8', dark: '#111113' } },
      fluid: {
        primary: { light: '#C6C6CB', dark: '#2E2E33' },
        accent: { light: '#EAEAEC', dark: '#4A4A51' },
      },
      glow: { primary: { light: '#FFFFFF', dark: '#FFFFFF' } },
      critters: {
        primary: { light: '#707078', dark: '#C4C4CB' },
        accent: { light: '#E2E2E6', dark: '#565660' },
      },
      mesh: { primary: { light: '#4A4A51', dark: '#C4C4CB' } },
    },
  },
]

/**
 * The channels a preset drives by default.
 *
 * All of them: choosing a theme and then finding half of it missing reads as a
 * broken theme. Every one is switchable, so a reader who wants the water only turns
 * the rest off and keeps their own ink.
 */
export const THEME_CHANNEL_DEFAULTS: Record<ThemeChannel, boolean> = {
  ink: true,
  glass: true,
  fluid: true,
  glow: true,
  critters: true,
  mesh: true,
}

/** One channel's switch state, per scheme. */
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
   * colours instead of the shipped ones. That is the whole reason the manual value
   * and the preset value are stored separately.
   */
  regions: Record<InkRegion, boolean>
}

/** Nothing applied, nothing switched on. */
export const THEME_DEFAULTS: ThemeSettings = {
  preset: '',
  channels: { ...THEME_CHANNEL_DEFAULTS },
  regions: {
    sidebar: true,
    rightbar: true,
    composer: true,
    header: true,
    env: true,
  },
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
  const regions = (record.regions ?? {}) as Partial<Record<InkRegion, boolean>>
  const panes = {} as Record<InkRegion, boolean>
  for (const id of INK_REGIONS) panes[id] = regions[id] !== false
  return { preset, channels: out, regions: panes }
}

/**
 * Whether a channel is currently painted by the preset.
 * @param settings - the stored theme settings.
 * @param channel - which channel.
 * @returns true when the preset drives it.
 */
export function channelOn(settings: ThemeSettings, channel: ThemeChannel): boolean {
  return settings.preset !== '' && settings.channels[channel] !== false
}

/**
 * The colour a channel paints, or '' when the preset does not drive it.
 *
 * One function rather than a property lookup at each call site: every consumer has
 * to make the same two checks (is there a preset, is this channel on), and getting
 * one of them wrong paints a colour the reader switched off.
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
  if (settings.regions[id] === false) return ''
  return channelColour(settings, 'ink', scheme, accent)
}
