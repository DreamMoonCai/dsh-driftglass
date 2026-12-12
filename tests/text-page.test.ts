// @vitest-environment jsdom
/**
 * The text page.
 *
 * Three assertions matter more than the rest:
 *
 * - The line rhythm and the weights reach the host through the markdown
 *   SHORTHANDS. The per-part tokens (`…-font-weight`, `…-line-height`) are defined
 *   by the host and never read, so a fix that writes them looks right in a diff and
 *   changes nothing on screen.
 * - A region's "follow" is the ABSENCE of a custom property, not a zero.
 * - The colour palettes are gone: they live inside the themes now, so this page has
 *   no palette list — a theme IS the palette.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  INK_REGIONS,
  LINE_HEIGHT,
  REGION_WEIGHT_STOPS,
  TEXT_DEFAULTS,
  clampLineHeight,
  effectiveWeight,
  markdownShorthands,
  normaliseRegionWeight,
} from '../src/client/text-tuning.ts'

const page = readFileSync(resolve(process.cwd(), 'src/client/text-page.tsx'), 'utf8')
// The conversation's own controls live in this pane, opened by clicking the layer
// behind the three session panes on the map.
const session = readFileSync(resolve(process.cwd(), 'src/client/session-pane.tsx'), 'utf8')
const layer = readFileSync(resolve(process.cwd(), 'src/client/theme-layer.ts'), 'utf8')
const css = readFileSync(resolve(process.cwd(), 'src/client/aqua.module.css'), 'utf8')
const panel = readFileSync(resolve(process.cwd(), 'src/client/panel-page.tsx'), 'utf8')
const state = readFileSync(resolve(process.cwd(), 'src/client/page-state.ts'), 'utf8')
const theme = readFileSync(resolve(process.cwd(), 'src/client/theme-preset.ts'), 'utf8')

describe('the ink', () => {
  it('no longer carries a palette list: a theme is the palette', () => {
    // The sixteen named palettes are rows in the theme seed table now, so a second
    // list here would be a second thing to keep in step.
    expect(page).not.toContain('TEXT_PALETTES')
    expect(theme).toContain('const THEME_SEEDS')
  })

  it('keeps the three colours on the layers, not on one document-wide token', () => {
    // The hint, the caption and the conversation's own ink used to be three
    // document-wide overrides, so picking one recoloured the whole window. They are
    // roles of the ink tree now; the store has one field for them, not three.
    expect(TEXT_DEFAULTS.layers).toBeDefined()
    expect('chatInk' in TEXT_DEFAULTS).toBe(false)
    expect('hintInk' in TEXT_DEFAULTS).toBe(false)
    expect('captionInk' in TEXT_DEFAULTS).toBe(false)
  })

  it('carries the old colours into the tree exactly once', () => {
    // A reader who had set a conversation colour before this existed has to keep it,
    // and the legacy fields must stop painting afterwards: one colour, one source.
    expect(layer).toContain('if (stored.layers === undefined)')
    expect(layer).toContain("if (legacy.chatInk === 'custom')")
    expect(layer).toContain("layers.session.body = {")
    expect(layer).toContain("layers.window[role] = { mode: 'custom', light, dark, family: '', weight: 0, size: 0, opacity: 0 }")
    expect(layer).toContain("document.documentElement.removeAttribute('data-dsh-aqua-chat-ink')")
  })
})

describe('the line rhythm', () => {
  it('snaps into its range', () => {
    expect(clampLineHeight(1.53)).toBe(1.55)
    expect(clampLineHeight(0.2)).toBe(LINE_HEIGHT.min)
    expect(clampLineHeight(9)).toBe(LINE_HEIGHT.max)
    expect(clampLineHeight(Number.NaN)).toBe(LINE_HEIGHT.default)
  })

  it('reproduces the host shorthand at its default', () => {
    const at = markdownShorthands({ body: 400, heading: 700, lineHeight: LINE_HEIGHT.default })
    // Byte-for-byte the host's own value, which is what makes the default free.
    expect(at['--dsw-font-markdown-base']).toContain('* 1)')
    expect(at['--dsw-font-markdown-base']).toContain('24px + var(--dsh-content-font-delta)')
    expect(at['--dsw-font-markdown-base'].startsWith('400 var(--dsh-content-font-size,14px)')).toBe(true)
    expect(at['--dsw-font-markdown-h1'].startsWith('700 calc(21px')).toBe(true)
  })

  it('multiplies the leading instead of setting a px value', () => {
    const wide = markdownShorthands({ body: 400, heading: 700, lineHeight: 1.8 })
    // A fixed px would break the moment the size knob moved; the host's leading is
    // `24px + font delta`, so the knob has to be a factor.
    expect(wide['--dsw-font-markdown-base']).toContain('* 1.2)')
    expect(wide['--dsw-font-markdown-base']).toContain('--dsh-content-font-delta')
  })

  it('writes the shorthands on the body, where the host defined them', () => {
    // The host declares them on `body`; writing them on <html> is shadowed.
    expect(layer).toContain('document.body.style.setProperty(name, value)')
  })
})

describe('the region weights', () => {
  it('reads 0 as follow rather than as falsy', () => {
    const role = { mode: 'inherit', light: '', dark: '', family: '', weight: 0, size: 0, opacity: 0 }
    const roles = { heading: role, body: role, hint: role, caption: role }
    const none = { body: 0, heading: 0, roles }
    expect(normaliseRegionWeight(undefined)).toEqual(none)
    // A stored value that is not a legal stop collapses to follow instead of
    // reaching the stylesheet as a weight the face cannot show.
    expect(normaliseRegionWeight({ body: 437, heading: 900 })).toEqual(none)
    expect(normaliseRegionWeight({ body: 500, heading: 700 })).toEqual({
      body: 500, heading: 700, roles,
    })
  })

  it('reads a pane coloured before this shape as its prose role', () => {
    // One colour used to be the whole pane. It was the prose, so that is where it
    // goes; dropping it would send the rail back to the palette for no reason.
    const carried = normaliseRegionWeight({ ink: { light: '#112233', dark: '#445566' } })
    expect(carried.roles.body).toEqual({
      mode: 'custom', light: '#112233', dark: '#445566', family: '', weight: 0, size: 0, opacity: 0,
    })
    expect(carried.roles.hint.mode).toBe('inherit')
  })

  it('falls back to the global pair', () => {
    expect(effectiveWeight(0, 400)).toBe(400)
    expect(effectiveWeight(600, 400)).toBe(600)
    expect(REGION_WEIGHT_STOPS).toEqual([300, 400, 500, 600, 700, 800])
  })

  it('expresses follow by removing the property', () => {
    // A written 0 would be an invalid weight, and the browser would drop the
    // declaration instead of falling back to the global value. The same is true of
    // an empty colour, so the ink is removed too.
    expect(layer).toMatch(/if \(value > 0\) style\.setProperty\(name, String\(value\)\)\s*\n\s*else style\.removeProperty\(name\)/)
    // The colour and the strength are one write: `color-mix` says "this ink at this
    // strength", so a role with neither writes nothing and a role with a strength but no
    // colour dims the palette's own token.
    expect(layer).toContain('if (ink === \'\' && strength === 100) style.removeProperty(name)')
    expect(layer).toContain('const base = ink === \'\' ? PALETTE_INK[role] : ink')
    expect(css).toContain('var(--dsh-aqua-wb-sidebar, var(--dsh-aqua-weight-body, 400))')
  })

  it('covers every region the window has', () => {
    // The same panes the press map draws, in the same order — including the two
    // sheets, which are panes of the window too even though they open over it.
    expect(INK_REGIONS).toEqual(['sidebar', 'rightbar', 'composer', 'header', 'env', 'dialog', 'viewer'])
    for (const id of INK_REGIONS) {
      expect(css).toContain(`[data-dsh-aqua-region='${id}']`)
      // The pane's own prose colour, then its layer's. A pane inside a layer reads the
      // layer's colour as the fallback, which is how "the whole conversation is blue"
      // reaches the composer without the composer having a colour of its own.
      expect(css).toContain(`var(--dsh-aqua-pane-ink-${id}-body,`)
    }
  })

  it('lets a pane fall back to the layer it sits in', () => {
    // The four panes that belong to a layer: the two rails to their own, the title row
    // and the composer to the conversation's. The other three are layers of their own
    // or open outside the tree (the sheets, the picture viewer), so they fall straight
    // through to the palette.
    expect(css).toContain('var(--dsh-aqua-pane-ink-sidebar-body, var(--dsh-aqua-ink-sidebar, inherit))')
    expect(css).toContain('var(--dsh-aqua-pane-ink-rightbar-body, var(--dsh-aqua-ink-rightbar, inherit))')
    expect(css).toContain('var(--dsh-aqua-pane-ink-composer-body, var(--dsh-aqua-ink-session, inherit))')
    expect(css).toContain('var(--dsh-aqua-pane-ink-header-body, var(--dsh-aqua-ink-session, inherit))')
  })
})

describe('the page', () => {
  it('is the sixth tab and is remembered', () => {
    expect(panel).toContain("id: 'text'")
    expect(panel).toContain('aqua.tabText')
    expect(state).toContain("'material', 'background', 'ambient', 'hover', 'theme', 'text'")
  })

  it('opens a pane per region from the map, not a column of blocks', () => {
    // A list of five region names asked the reader to translate them into
    // locations; the map is the same picture the press page draws.
    expect(page).toContain('<UiMapSection')
    expect(page).toContain('pageActions.openInkPane')
    expect(panel).toContain('openInkPane')
    // And the pane itself carries the controls.
    const ink = readFileSync(resolve(process.cwd(), 'src/client/ink-pane.tsx'), 'utf8')
    expect(ink).toContain('setRegionInk')
    // The 正文粗细 / 标题粗细 pair is gone: each role card owns its own weight, so a
    // second pair of columns editing a second pair of properties was two answers to one
    // question.
    expect(ink).not.toContain('setRegionWeight')
    // The role card is shared with the layer's editor, so the two depths cannot drift
    // apart again — that is what made a rail's sheet show its roles twice.
    const shared = readFileSync(resolve(process.cwd(), 'src/client/layer-ink.tsx'), 'utf8')
    expect(ink).toContain('RoleCard')
    expect(shared).toContain('export function RoleCard')
    expect(shared).toContain('export function RoleRows')
    // And a rail's sheet keeps to the PANE: the layer's own editor is on the map.
    expect(ink).not.toContain('<LayerRoles')
  })

  it('sends every control through its injected setter', () => {
    // The conversation's controls are in ITS pane, not on this page: they answer a
    // question about the layer, and a card here answered it without being able to
    // point at what it described. Its three roles go through the shared ink editor
    // (`layer-ink.tsx`), which every layer's pane renders; the two knobs only a layer
    // with prose can use are the conversation pane's own.
    const layers = readFileSync(resolve(process.cwd(), 'src/client/layer-ink.tsx'), 'utf8')
    for (const setter of ['setLayerInkMode', 'setLayerInkColour']) {
      expect(layers).toContain(setter)
    }
    for (const setter of ['setLineHeight', 'setHintFamily']) {
      expect(session).toContain(setter)
    }
    expect(session).toContain('<LayerRoles')
  })

  it('opens the conversation pane from the map, not from a card', () => {
    // The layer is the block under the title, the composer and the environment card,
    // so it is the one thing on the map that is not a press region.
    expect(page).toContain('onPickSession={pageActions.openSessionPane}')
    expect(panel).toContain('openSessionPane')
    expect(panel).toContain('pane === \'session\'')
  })

  it('lets the small copy follow the body', () => {
    // An empty value, not a preset id: the follow state has to be expressible and a
    // family literally named "follow" would be a face nobody has.
    expect(TEXT_DEFAULTS.hintFamily).toBe('')
    expect(session).toContain('value=""')
    const pageCss = readFileSync(resolve(process.cwd(), 'src/client/page.module.css'), 'utf8')
    expect(pageCss).toContain('font-family: var(--dsh-aqua-hint-family, inherit)')
  })

  it('keeps the font sections under the ink', () => {
    // They were a tab of their own, which meant the page asked "what colour" in one
    // place and "what face" in another.
    expect(page).toContain('<FontSections {...props} />')
  })
})
