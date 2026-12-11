// @vitest-environment jsdom
/**
 * Theme presets and the backdrop library.
 *
 * Two rules are what these protect, and both are easy to break in a refactor:
 *
 * - A channel's switch must PRESERVE the manual value. Off hands the channel back
 *   to whatever the reader set by hand; it does not clear it. If it cleared, turning
 *   a theme off would silently reset every colour the reader had tuned.
 * - A library entry's delete must also clear the slots pointing at it, or the
 *   backdrop stays on a marker that resolves to nothing and the page reads as
 *   broken rather than as "no wallpaper".
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  THEME_CHANNELS,
  THEME_DEFAULTS,
  THEME_PRESETS,
  channelColour,
  channelOn,
  normaliseTheme,
  presetOf,
  regionInkOf,
} from '../src/client/theme-preset.ts'
import {
  LIB_MARKER,
  PRESET_MARKER,
  WALLPAPER_PRESETS,
  isLibraryMarker,
  libraryIdOf,
  presetWallpaperUrl,
  syncWallpaperUrl,
} from '../src/client/media-library.ts'

const layer = readFileSync(resolve(process.cwd(), 'src/client/theme-layer.ts'), 'utf8')
const css = readFileSync(resolve(process.cwd(), 'src/client/aqua.module.css'), 'utf8')

/** A settings record with one preset chosen and every channel on. */
function on(id = 'crimson', channels: Record<string, boolean> = {}) {
  return normaliseTheme({
    preset: id,
    channels: { ...Object.fromEntries(THEME_CHANNELS.map(c => [c, true])), ...channels },
  })
}

describe('the presets', () => {
  it('carries a value for every channel', () => {
    for (const preset of THEME_PRESETS) {
      for (const channel of THEME_CHANNELS) {
        const value = preset.channels[channel]
        expect(value).toBeTruthy()
        for (const scheme of ['light', 'dark'] as const) {
          expect(value.primary[scheme]).toMatch(/^#[0-9A-Fa-f]{6}$/)
        }
      }
    }
  })

  it('gives the ink channel a companion colour and the others none', () => {
    // Only the ink has a second colour with a job (links, emphasis). An accent on
    // the fluid board would be a fourth stop nobody paints.
    for (const preset of THEME_PRESETS) {
      expect(preset.channels.ink.accent).toBeTruthy()
      expect(preset.channels.glass.accent).toBeUndefined()
    }
  })

  it('has no press channel', () => {
    // The press has no colour of its own, so a channel for it would be a switch
    // that changes nothing.
    expect(THEME_CHANNELS).toEqual(['ink', 'glass', 'fluid', 'glow', 'critters', 'mesh'])
  })

  it('looks an id up and rejects an unknown one', () => {
    expect(presetOf('crimson')?.id).toBe('crimson')
    expect(presetOf('nope')).toBeNull()
  })
})

describe('the switches', () => {
  it('leaves every channel off with no preset', () => {
    // A channel on with no preset has no value to write, so it would silently do
    // nothing while claiming to be on.
    for (const channel of THEME_CHANNELS) {
      expect(channelOn(THEME_DEFAULTS, channel)).toBe(false)
      expect(channelColour(THEME_DEFAULTS, channel, 'light')).toBe('')
    }
  })

  it('paints a channel that is on and nothing for one that is off', () => {
    const settings = on('crimson', { fluid: false })
    expect(channelColour(settings, 'ink', 'light')).toBe(presetOf('crimson')!.channels.ink.primary.light)
    expect(channelColour(settings, 'fluid', 'light')).toBe('')
    expect(channelOn(settings, 'fluid')).toBe(false)
  })

  it('reads a stored false as false, not as absent', () => {
    // A stored false is meaningful; truthiness would hand back the shipped value.
    const settings = normaliseTheme({ preset: 'jade', channels: { mesh: false } })
    expect(settings.channels.mesh).toBe(false)
    // A channel the record never mentions comes back on, because choosing a theme
    // and finding half of it missing reads as a broken theme.
    expect(settings.channels.ink).toBe(true)
  })

  it('drops an unknown preset id to none', () => {
    const settings = normaliseTheme({ preset: 'gone' })
    expect(settings.preset).toBe('')
    expect(channelOn(settings, 'ink')).toBe(false)
  })
})

describe('per-pane ink', () => {
  it('follows the preset only where the pane opted in', () => {
    const settings = normaliseTheme({
      preset: 'amber',
      channels: { ink: true },
      regions: { sidebar: false },
    })
    expect(regionInkOf(settings, 'sidebar', 'light')).toBe('')
    expect(regionInkOf(settings, 'composer', 'light'))
      .toBe(presetOf('amber')!.channels.ink.primary.light)
  })

  it('gives nothing while the ink channel is off', () => {
    const settings = normaliseTheme({ preset: 'amber', channels: { ink: false } })
    expect(regionInkOf(settings, 'composer', 'light')).toBe('')
  })

  it('preserves the manual colour: the layer prefers the preset and keeps both', () => {
    // The pane's own colour is stored next to the preset's, so switching the theme
    // off restores it instead of the shipped value.
    expect(layer).toContain("const themed = regionInkOf(this.settings.theme, id, scheme)")
    expect(layer).toContain("const ink = themed !== '' ? themed : record.ink[scheme]")
    expect(css).toContain('var(--dsh-aqua-ink-sidebar, inherit)')
  })
})

describe('what a theme drives', () => {
  it('does not compete with the effect panes for the same property', () => {
    // Whichever was set last would win, and a switch that loses a race reads as a
    // broken switch. The effect pane writes only while the channel is idle.
    expect(layer).toContain("if (themed('critters')) {")
    expect(layer).toContain("} else if (custom('critters')) {")
    expect(layer).toContain("if (themed('glow')) {")
    expect(layer).toContain("} else if (custom('spotlight')) {")
  })

  it('tints the glass through one property, keeping the frost arithmetic', () => {
    expect(css).toContain('var(--dsh-aqua-theme-glass, rgb(255 255 255))')
    expect(layer).toContain("style.setProperty('--dsh-aqua-theme-glass', glass)")
  })

  it('states the fluid stops outright while the channel is on', () => {
    expect(layer).toContain("const one = channelColour(this.settings.theme, 'fluid', scheme)")
    // And hands the hue/depth knobs back the moment it is off: nothing is
    // overwritten, only outranked.
    expect(layer).toContain('if (one === \'\') return base')
  })
})

describe('the library', () => {
  it('generates its presets instead of shipping files', () => {
    for (const preset of WALLPAPER_PRESETS) {
      const url = presetWallpaperUrl(preset.id)
      expect(url.startsWith('data:image/svg+xml;base64,')).toBe(true)
      // A hundred bytes of SVG, not a photograph: six bundled WebP files would be
      // hundreds of kilobytes of base64 in the bundle.
      expect(url.length).toBeLessThan(1200)
    }
  })

  it('resolves a preset marker synchronously and a library marker not at all', () => {
    expect(syncWallpaperUrl(`${PRESET_MARKER}dawn`)).toContain('data:image/svg+xml')
    // A library entry is a blob in IndexedDB, so it needs an async read; answering
    // synchronously here would paint an empty `src`.
    expect(syncWallpaperUrl(`${LIB_MARKER}i1`)).toBe('')
  })

  it('reads the id out of a marker', () => {
    expect(isLibraryMarker(`${LIB_MARKER}i1`)).toBe(true)
    expect(isLibraryMarker('data:image/png;base64,x')).toBe(false)
    expect(libraryIdOf(`${LIB_MARKER}v7`)).toBe('v7')
    expect(libraryIdOf('paste')).toBe('')
  })

  it('clears the slots that pointed at a deleted entry', () => {
    // A marker left behind resolves to nothing, so the page falls back to the fluid
    // board with no way to tell why.
    expect(layer).toContain('if (this.settings.wallpapers[scheme].image !== marker) continue')
    expect(layer).toContain("this.patchWallpaper(scheme, { image: '' })")
    expect(layer).toContain("this.settings.background = 'fluid'")
  })

  it('does not delete library bytes when a slot is merely swapped', () => {
    // Oneshot `idb:` blobs belong to the slot; a library entry belongs to the list,
    // and another scheme may still be showing it.
    expect(layer).toContain("if (previous.startsWith('idb:')) void deleteVideoBlob(previous.slice(4))")
    expect(layer).toContain("// belongs to the list, not to the slot, so replacing the slot must NOT delete")
  })

  it('reads a film marker as media without reading its bytes', () => {
    // `lib:v<id>` is a film and `lib:i<id>` a picture, so the prefix says which
    // before anything is loaded.
    expect(layer).toContain('image.startsWith(`${LIB_MARKER}v`)')
  })
})
