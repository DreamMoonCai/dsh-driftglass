// @vitest-environment jsdom
/**
 * Scrollbars: a shared colour, two materials.
 *
 * The host ships one scrollbar sheet for the whole app — a lane reading
 * `--dsh-scrollbar-width`, a transparent track carrying `-track-margin`, and a pill
 * thumb inset by `-thumb-border`. The skin puts its own effect on top of that bar
 * (a specular sweep down the thumb, a groove only under the pointer), and that
 * effect is the app's.
 *
 * Two rules are load-bearing:
 *
 * - The GEOMETRY stays the host's. Lane width and thumb inset are left alone,
 *   because several surfaces derive their padding from those numbers.
 * - The COLOUR is the theme's. The four aliases the host's sheet reads are written
 *   by the scrollbar channel, so one switch moves the window bar, the transcript bar
 *   and the plugin's own pages together.
 *
 * The settings page is the exception, and deliberately: it sits beside the
 * conversation, so it takes the host's bar verbatim rather than the shared effect.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  THEME_DEFAULTS,
  channelColour,
  normaliseTheme,
  presetOf,
  scrollbarTokens,
} from '../src/client/theme-preset.ts'

const aquaCss = readFileSync(resolve(process.cwd(), 'src/client/aqua.module.css'), 'utf8')
const pageCss = readFileSync(resolve(process.cwd(), 'src/client/page.module.css'), 'utf8')
const themeLayer = readFileSync(resolve(process.cwd(), 'src/client/theme-layer.ts'), 'utf8')

const flat = aquaCss.replace(/\s+/g, ' ')

/** The declarations of the first rule whose selector starts at `needle`. */
function blockOf(needle: string): string | null {
  const at = flat.indexOf(needle)
  if (at < 0) return null
  const open = flat.indexOf('{', at)
  const close = flat.indexOf('}', open)
  return flat.slice(open + 1, close)
}

describe('the scrollbar tokens carry ink, never a hue', () => {
  const tokens = [
    '--dsw-alias-scrollbar-bg-l1',
    '--dsw-alias-scrollbar-bg-l2',
    '--dsw-alias-scrollbar-hover-l1',
    '--dsw-alias-scrollbar-hover-l2',
  ]

  it('drops the brand blue', () => {
    // `rgba(63, 118, 216, …)` is the business blue. On a bar it reads as a
    // control floating over the glass.
    for (const token of tokens) {
      const line = themeLayer.split('\n').find(text => text.includes(`'${token}'`))!
      expect(line).toBeDefined()
      expect(line).not.toMatch(/63, 118, 216/)
      expect(line).not.toMatch(/126, 164, 223/)
    }
  })

  it('keeps the four steps ordered', () => {
    // base < hover, and l1 < l2 within each pair, or the elevation stops reading
    // and a nested surface looks flatter than its parent.
    const alpha = (token: string): number => {
      const line = themeLayer.split('\n').find(text => text.includes(`'${token}'`))!
      return Number(/0\.(\d+)\)/.exec(line)![1]) / Math.pow(10, String(/0\.(\d+)\)/.exec(line)![1]).length)
    }
    expect(alpha('--dsw-alias-scrollbar-hover-l1')).toBeGreaterThan(alpha('--dsw-alias-scrollbar-bg-l1'))
    expect(alpha('--dsw-alias-scrollbar-bg-l2')).toBeGreaterThan(alpha('--dsw-alias-scrollbar-bg-l1'))
    expect(alpha('--dsw-alias-scrollbar-hover-l2')).toBeGreaterThan(alpha('--dsw-alias-scrollbar-hover-l1'))
  })
})

describe('the theme owns the bar colour', () => {
  it('writes all four aliases from one channel', () => {
    // One colour states the hue; the four tokens are that colour at two opacities.
    const settings = normaliseTheme({ preset: 'crimson' })
    const ink = channelColour(settings, 'scrollbar', 'light')
    expect(ink).toBe(presetOf('crimson')!.channels.scrollbar.primary.light)
    const tokens = scrollbarTokens(settings)
    expect(Object.keys(tokens.light).sort()).toEqual([
      '--dsw-alias-scrollbar-bg-l1',
      '--dsw-alias-scrollbar-bg-l2',
      '--dsw-alias-scrollbar-hover-l1',
      '--dsw-alias-scrollbar-hover-l2',
    ])
    for (const value of Object.values(tokens.light)) expect(value).toContain(ink)
  })

  it('writes both boards, not just the one on screen', () => {
    // The host swaps its whole palette on the body attribute, so a single resolved
    // colour is the wrong ink on the other board — and the layer used to resolve it
    // for whichever scheme was active and never rewrite it.
    const tokens = scrollbarTokens(normaliseTheme({ preset: 'crimson' }))
    const darkInk = channelColour(normaliseTheme({ preset: 'crimson' }), 'scrollbar', 'dark')
    expect(Object.keys(tokens.dark).length).toBe(4)
    for (const value of Object.values(tokens.dark)) expect(value).toContain(darkInk)
    expect(tokens.dark['--dsw-alias-scrollbar-bg-l1']).not.toBe(tokens.light['--dsw-alias-scrollbar-bg-l1'])
  })

  it('writes nothing with no theme, so the skin keeps its neutral ink', () => {
    expect(scrollbarTokens(THEME_DEFAULTS)).toEqual({ light: {}, dark: {} })
  })

  it('is registered as a layer, not as inline properties', () => {
    expect(themeLayer).toContain('scrollbarTokens(this.settings.theme)')
    expect(themeLayer).toContain('this.scrollbarTokenPairs()')
  })
})

describe('the thumb keeps the skin effect', () => {
  it('sweeps a specular gradient down its length', () => {
    const thumb = blockOf('[data-dsh-aqua] ::-webkit-scrollbar-thumb')
    expect(thumb).not.toBeNull()
    expect(thumb).toMatch(/background-image:\s*linear-gradient\(\s*to bottom/)
    expect(thumb).toMatch(/rgba\(255, 255, 255/)
    // And it reads the theme's own alias, so the effect carries the theme's colour.
    expect(thumb).toMatch(/var\(--dsh-scrollbar-thumb\)/)
  })

  it('keeps the pill shape and the content-box clip', () => {
    const thumb = blockOf('[data-dsh-aqua] ::-webkit-scrollbar-thumb')
    expect(thumb).toMatch(/border-radius:\s*999px/)
    expect(thumb).toMatch(/background-clip:\s*content-box/)
  })

  it('deepens the ink on hover instead of changing hue', () => {
    const hover = blockOf('[data-dsh-aqua] ::-webkit-scrollbar-thumb:hover')
    expect(hover).not.toBeNull()
    expect(hover).toMatch(/var\(--dsh-scrollbar-thumb-hover\)/)
  })
})

describe('the track only appears under the pointer', () => {
  it('stays a lone pill at rest', () => {
    // No unconditional track rule: at rest the bar is one pill, which is what
    // makes it read as the glass being thicker there.
    expect(flat).not.toMatch(/\[data-dsh-aqua\] ::-webkit-scrollbar-track \{/)
  })

  it('reveals a groove on the hovered surface', () => {
    const track = blockOf('[data-dsh-aqua] *:hover::-webkit-scrollbar-track')
    expect(track).not.toBeNull()
    expect(track).toMatch(/color-mix\(in srgb/)
  })

  it('carries a dark groove', () => {
    expect(flat).toContain('[data-dsh-aqua] body[data-ds-dark-theme] *:hover::-webkit-scrollbar-track')
  })
})

describe('the settings page takes the host bar, not the shared effect', () => {
  it('puts the sweep and the pill back to the host recipe', () => {
    // Two bars on one screen must not read as two materials: the page beside the
    // conversation restores the host's plain thumb and its transparent track.
    expect(pageCss).toMatch(/\.pageScroll::-webkit-scrollbar-thumb/)
    expect(pageCss).toMatch(/\.sideSheetBody::-webkit-scrollbar-thumb/)
    expect(pageCss).toContain('background-image: none')
    // And it has to outrank the skin's own thumb rule, which is one attribute plus
    // the pseudo-element — the two sheets are emitted at different points, so a tie
    // would be decided by module order.
    const body = pageCss.replace(/\s+/g, ' ')
    const at = body.indexOf('.pageScroll::-webkit-scrollbar-thumb')
    const selector = body.slice(body.lastIndexOf('}', at), at)
    expect(selector).toContain('[data-dsh-aqua]')
  })

  it('does not redefine the lane or the inset', () => {
    // Both are the host's numbers, and surfaces derive their padding from them.
    expect(pageCss).not.toMatch(/::-webkit-scrollbar\s*\{/)
    expect(pageCss).not.toMatch(/scrollbar-width:/)
    expect(aquaCss).not.toMatch(/--dsh-scrollbar-width\s*:/)
  })
})

describe('the lane width is left alone', () => {
  it('does not restyle ::-webkit-scrollbar itself', () => {
    // Setting a width here would silently re-lay-out every scroller.
    expect(flat).not.toMatch(/\[data-dsh-aqua\] ::-webkit-scrollbar \{/)
  })

  it('keeps the arrow buttons suppressed', () => {
    // Styling any `::-webkit-scrollbar-*` part switches Chromium to a custom bar,
    // which is drawn WITH the up/down buttons the native bar never shows.
    expect(flat).toMatch(/\[data-dsh-aqua\] ::-webkit-scrollbar-button/)
  })
})
