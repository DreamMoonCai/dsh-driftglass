// @vitest-environment jsdom
/**
 * Theme presets.
 *
 * Three rules are load-bearing and all three are easy to break in a refactor:
 *
 * - A channel's switch PRESERVES the manual value. Off hands the channel back to
 *   whatever was set by hand; it does not clear it. Otherwise turning a theme off
 *   silently resets every colour the reader had tuned.
 * - A channel the theme drives OWNS its property, so the effect panes must not
 *   write it. Whichever wrote last would win, and a switch that loses a race reads
 *   as broken — that was the reported bug where the glow colour stopped working.
 * - A per-pane ink only follows the theme for the panes that opted in, and the
 *   hand-picked colour is kept underneath so switching the theme off restores it.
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
  accentTokens,
  inkTokens,
  masterOf,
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
const inkTree = readFileSync(resolve(process.cwd(), 'src/client/ink-tree.ts'), 'utf8')
const css = readFileSync(resolve(process.cwd(), 'src/client/aqua.module.css'), 'utf8')

/** Everything on, for one preset. */
function allOn(id: string): Record<string, boolean> {
  return Object.fromEntries(THEME_CHANNELS.map(channel => [channel, true])) as Record<string, boolean>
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

  it('derives the whole look from one seed line', () => {
    // A flat seed table is what lets a new theme be one line; the derived colours
    // are what keep a crimson ink from sitting over a teal board.
    const source = readFileSync(resolve(process.cwd(), 'src/client/theme-preset.ts'), 'utf8')
    expect(source).toContain('interface ThemeSeed')
    expect(source).toMatch(/const THEME_SEEDS: readonly ThemeSeed\[\] = \[/)
    // Fourteen themes, and no nested objects per row.
    expect(THEME_PRESETS).toHaveLength(14)
  })

  it('gives the link and the accent a colour and the glass none', () => {
    // Only the two ink-end families have a second colour with a job (links and the
    // accent fill); everything else states one colour and nothing more.
    for (const preset of THEME_PRESETS) {
      expect(preset.channels.inkLink.primary.light).toMatch(/^#[0-9A-Fa-f]{6}$/)
      expect(preset.channels.accent.primary.light).toMatch(/^#[0-9A-Fa-f]{6}$/)
      expect(preset.channels.glass.accent).toBeUndefined()
    }
  })

  it('lists one channel per colour, and the text steps under the master', () => {
    // One switch over five tokens is what made a single click recolour the whole
    // page. The master decides whether text is themed at all; each step decides its
    // own colour, so the four children exist and hang off `ink`.
    expect(THEME_CHANNELS).toEqual([
      'ink', 'inkSecondary', 'inkTertiary', 'inkCaption', 'inkLink',
      'accent', 'glass', 'fluid', 'glow', 'critters', 'whale', 'mesh', 'scrollbar',
    ])
    expect(masterOf('inkSecondary')).toBe('ink')
    expect(masterOf('inkLink')).toBe('ink')
    expect(masterOf('accent')).toBeNull()
    // The press has no colour of its own, so a channel for it would be a switch
    // that changes nothing.
    expect(THEME_CHANNELS).not.toContain('press')
  })

  it('gives the whale a colour in every preset', () => {
    // The whale is a canvas ink rather than a CSS property, so it needs a channel of
    // its own to follow a theme at all. Without one it kept the shipped blue and the
    // theme page had no switch to offer.
    for (const preset of THEME_PRESETS) {
      for (const scheme of ['light', 'dark'] as const) {
        expect(preset.channels.whale.primary[scheme]).toMatch(/^#[0-9A-Fa-f]{6}$/)
      }
    }
  })

  it('reuses the old ink-palette ids, so a remembered name still means the same ink', () => {
    for (const id of ['ink', 'navy', 'forest', 'sepia', 'violet', 'rose', 'celadon', 'graphite']) {
      expect(presetOf(id)?.id).toBe(id)
    }
    expect(presetOf('nope')).toBeNull()
  })

  it('gives every theme a distinct swatch', () => {
    const seen = new Set<string>()
    for (const preset of THEME_PRESETS) {
      expect(seen.has(preset.swatch.light)).toBe(false)
      seen.add(preset.swatch.light)
    }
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
    const settings = normaliseTheme({ preset: 'navy', channels: { ...allOn('navy'), fluid: false } })
    expect(channelColour(settings, 'ink', 'light')).toBe(presetOf('navy')!.channels.ink.primary.light)
    expect(channelColour(settings, 'fluid', 'light')).toBe('')
    expect(channelOn(settings, 'fluid')).toBe(false)
  })

  it('reads a stored false as false, not as absent', () => {
    // A stored false is meaningful; truthiness would hand back the shipped value.
    const settings = normaliseTheme({ preset: 'navy', channels: { mesh: false } })
    expect(settings.channels.mesh).toBe(false)
    // A channel the record never mentions comes back on: choosing a theme and
    // finding half of it missing reads as a broken theme.
    expect(settings.channels.ink).toBe(true)
  })

  it('drops an unknown preset id to none', () => {
    const settings = normaliseTheme({ preset: 'gone' })
    expect(settings.preset).toBe('')
    expect(channelOn(settings, 'ink')).toBe(false)
  })
})

describe('per-pane ink', () => {
  it('follows the preset everywhere the ink channel is on', () => {
    // The channel is the master switch over text colour, and it is not gated by any
    // pane: a per-pane flag here was a second place to switch off a colour the pane
    // still showed as taking. What a pane does differently is its own role record.
    const settings = normaliseTheme({ preset: 'amber', channels: { ink: true } })
    expect(regionInkOf(settings, 'sidebar', 'light'))
      .toBe(presetOf('amber')!.channels.ink.primary.light)
    expect(regionInkOf(settings, 'composer', 'light'))
      .toBe(presetOf('amber')!.channels.ink.primary.light)
  })

  it('gives nothing while the ink channel is off', () => {
    const settings = normaliseTheme({ preset: 'amber', channels: { ink: false } })
    expect(regionInkOf(settings, 'composer', 'light')).toBe('')
  })

  it('resolves a pane role through its source, and keeps the hand-picked colour underneath', () => {
    // Three sources, one order: a colour of its own, then the theme, then the layer the
    // pane sits in. The hand-picked colour stays stored under the other two, so turning
    // the theme off or following the layer restores it rather than losing it.
    // The order lives in the resolver now, not in the writer: the writer asks for one
    // resolved answer per pane and role, and the resolver is the only place that knows
    // which of the three sources wins.
    expect(inkTree).toContain("own.mode === 'custom'")
    expect(inkTree).toContain("own.mode === 'preset'")
    expect(inkTree).toContain('resolveLayerRole(text.layers, layer, role, scheme, themed)')
    expect(layer).toContain('resolvePaneRole(text, id, role, scheme, themed)')
  })
})

describe('the ink tokens', () => {
  it('gives the body ink its own switch, and leaves the steps alone', () => {
    // One switch, one colour. The master used to gate its children, so pressing
    // 取消跟随 on the body ink switched the two small sizes off with it — three rows
    // from one click, which is exactly what the split was meant to prevent.
    const noBody = inkTokens({
      preset: 'navy', channels: { ...allOn('navy'), ink: false }, regions: THEME_DEFAULTS.regions,
    })
    expect(noBody['--dsw-alias-label-primary']).toBeUndefined()
    expect(noBody['--dsw-alias-label-tertiary']).toBeDefined()
    // And no theme at all still writes nothing: there is no colour to write.
    expect(inkTokens(THEME_DEFAULTS)).toEqual({})
  })

  it('writes one token per step, each from its own channel', () => {
    const tokens = inkTokens(normaliseTheme({ preset: 'navy', channels: { ink: true, inkTertiary: false } }))
    const preset = presetOf('navy')!
    expect(tokens['--dsw-alias-label-primary'].light).toBe(preset.channels.ink.primary.light)
    expect(tokens['--dsw-alias-label-secondary'].light).toBe(preset.channels.inkSecondary.primary.light)
    expect(tokens['--dsw-alias-link'].light).toBe(preset.channels.inkLink.primary.light)
    // A step left off is not written, so the skin's own value survives and a reader
    // can take the theme's prose while keeping their own hint ink.
    expect(tokens['--dsw-alias-label-tertiary']).toBeUndefined()
  })

  it('leaves the brand token to the accent channel', () => {
    // Text ink must not carry a button fill: that would recolour every primary
    // action from a switch about prose.
    const tokens = inkTokens(normaliseTheme({ preset: 'crimson', channels: { ink: true } }))
    expect(Object.keys(tokens)).not.toContain('--dsw-alias-brand-primary')
    expect(Object.keys(tokens)).not.toContain('--dsw-alias-button-primary-fill')
  })

  it('gives the accent family its own switch', () => {
    const on = accentTokens(normaliseTheme({ preset: 'crimson', channels: { accent: true } }))
    const accent = presetOf('crimson')!.channels.accent.primary
    expect(on['--dsw-alias-button-primary-fill']).toEqual(accent)
    // Off means off: the shipped blue stays, which is what a reader who wants a
    // crimson page with the app's own button colour is asking for.
    const off = accentTokens(normaliseTheme({ preset: 'crimson', channels: { accent: false } }))
    expect(off).toEqual({})
  })

  it('covers every alias the host builds from its one static blue', () => {
    // The reported bug: a theme changed the buttons and left the running-status
    // line blue. The host derives seventeen tokens from `--dsw-static-deepseek-500`
    // and its neighbours, and the skin had overridden four.
    const on = accentTokens(normaliseTheme({ preset: 'crimson', channels: { accent: true } }))
    for (const token of [
      '--dsw-alias-label-deep-diving',
      '--dsw-alias-label-deep-diving-shimmer',
      '--dsw-alias-state-business-tertiary',
      '--dsw-specific-sidebar-nav-item-active-accent',
      '--dsw-alias-trajectory-accent',
      '--dsw-alias-toast-action',
      '--dsh-file-type-default-color',
      '--dsw-alias-bg-document-selection',
      '--dsw-alias-chart-messages',
    ]) {
      expect(on[token], token).toBeDefined()
    }
    // The status line is the accent itself, not a washed version: it is text.
    expect(on['--dsw-alias-label-deep-diving']).toEqual(presetOf('crimson')!.channels.accent.primary)
  })

  it('reaches the rows the pointer crosses, not just the buttons', () => {
    // The reported bug: every hover in the app laid the same blue rectangle over
    // the glass, and switching the theme recoloured the rows but not the hover on
    // them. These five are the wash a row, a cell and the settings nav answer the
    // pointer with; they have to be the accent at the skin's own densities.
    const on = accentTokens(normaliseTheme({ preset: 'crimson', channels: { accent: true } }))
    for (const token of [
      '--dsw-alias-interactive-bg-hover',
      '--dsw-alias-interactive-bg-hover-accent',
      '--dsw-alias-interactive-bg-active',
      '--dsw-specific-sidebar-nav-item-active',
      '--dsw-specific-sidebar-nav-item-hover',
    ]) {
      expect(on[token], token).toBeDefined()
      expect(on[token].light, token).toContain('color-mix(')
      expect(on[token].light, token).toContain('transparent')
    }
    // Danger and "solid" stay put: the first is the error colour, the second is a
    // surface rather than a tint.
    expect(on['--dsw-alias-interactive-bg-hover-danger']).toBeUndefined()
    expect(on['--dsw-alias-interactive-bg-hover-solid']).toBeUndefined()
  })

  it('is registered as a token layer, above the skin and below the hand-picked palette', () => {
    // One layer, applied after the skin's own table so a preset can override it. The
    // hand-picked layer-scoped colours come later still, on their own properties.
    expect(layer).toContain('const ink = inkTokens(theme)')
    expect(layer).toContain('const layers: ThemeTokenOverrides[] = [AQUA_TOKEN_OVERRIDES]')
  })
})

describe('what a theme drives', () => {
  it('does not compete with the effect panes for the same property', () => {
    // The reported bug: the glow colour stopped working once a theme was chosen,
    // because both wrote `--dsh-aqua-glow-color` and the effect pane's removeProperty
    // ran after the theme's setProperty.
    expect(layer).toContain("if (themed('critters')) {")
    expect(layer).toContain("} else if (custom('critters')) {")
    expect(layer).toContain("if (themed('glow')) {")
    expect(layer).toContain("} else if (custom('spotlight')) {")
    // And the theme's own writer must not touch them at all.
    const themeColours = layer.slice(
      layer.indexOf('private applyThemeColours()'),
      layer.indexOf('private applyThemeColours()') + 1800,
    )
    expect(themeColours).not.toContain("setProperty('--dsh-aqua-glow-color'")
    expect(themeColours).not.toContain("setProperty('--dsh-aqua-critter-color'")
    expect(themeColours).not.toContain("setProperty('--dsh-aqua-mesh-color'")
  })

  it('re-runs the effect writer, so a theme change reaches the controllers', () => {
    expect(layer).toContain('this.applyEffectTuning()')
  })

  it('tints the glass through one property, keeping the frost arithmetic', () => {
    expect(css).toContain('var(--dsh-aqua-theme-glass, rgb(255 255 255))')
    // The layer writes the glass property as a colour (the preset's tint, or a
    // tint mixed with the glass-brightness knob).
    expect(layer).toMatch(/style\.setProperty\('--dsh-aqua-theme-glass',/)
  })

  it('states the fluid stops outright while the channel is on', () => {
    expect(layer).toContain("const one = channelColour(this.settings.theme, 'fluid', scheme)")
    // And hands the hue/depth knobs back the moment it is off: nothing is
    // overwritten, only outranked.
    expect(layer).toContain("if (one === '') return base")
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
    // A library entry is a blob in IndexedDB, so it needs an async read.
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
    // An era-one `idb:` blob belongs to the slot; a library entry belongs to the
    // list, and the other scheme may still be showing it.
    expect(layer).toContain("if (previous.startsWith('idb:')) void deleteVideoBlob(previous.slice(4))")
  })

  it('reads a film marker as media without reading its bytes', () => {
    // `lib:v<id>` is a film and `lib:i<id>` a picture, so the prefix says which.
    expect(layer).toContain('image.startsWith(`${LIB_MARKER}v`)')
  })
})

describe('the sources', () => {
  it('has three, and reads the era-one value as a picture', () => {
    // 'wallpaper' from an older install still means "a picture is on".
    expect(layer).toContain("raw === 'wallpaper' ? 'image' : 'fluid'")
  })

  it('falls back to the fluid board when the slot is empty', () => {
    expect(layer).toMatch(/private backdrop\(\): BackdropSource \{[\s\S]{0,400}return 'fluid'/)
  })
})
