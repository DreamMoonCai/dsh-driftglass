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
  resolveScopeInk,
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
    expect(layer).toContain("layers.window[role] = { mode: 'custom', light, dark, family: '', weight: 0, size: 0, opacity: 0, leading: 0 }")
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
    const role = { mode: 'inherit', light: '', dark: '', family: '', weight: 0, size: 0, opacity: 0, leading: 0 }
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
      mode: 'custom', light: '#112233', dark: '#445566', family: '', weight: 0, size: 0, opacity: 0, leading: 0,
    })
    expect(carried.roles.hint.mode).toBe('inherit')
  })

  it('falls back to the global pair', () => {
    expect(effectiveWeight(0, 400)).toBe(400)
    expect(effectiveWeight(600, 400)).toBe(600)
    expect(REGION_WEIGHT_STOPS).toEqual([300, 400, 500, 600, 700, 800])
  })

  it('expresses follow by writing nothing for that role', () => {
    // A written 0 would be an absolute size, and the centred row has to mean "leave the
    // host's own value alone". The stamper expresses that by REMOVING the declaration,
    // which is what lets the host's own rule answer again.
    expect(layer).toContain('if (bodyResolved.size !== 0)')
    expect(layer).toContain('else style.removeProperty(deltaName)')
    // The colour and the strength are one write: `color-mix` says "this ink at this
    // strength", so a role with neither writes nothing and a role with a strength but no
    // colour dims the palette's own token.
    expect(layer).toContain('tinted(resolved.ink, strength)')
    expect(layer).toContain("? (resolved.opacity === 0 ? '' : tinted(PALETTE_INK[role], strength))")
    // The rail's rows keep the one multiplier, because their sizes are literals.
    expect(css).toContain('var(--dsh-aqua-pane-scale-sidebar, 1)')
  })

  it('covers every region the window has', () => {
    // The same panes the press map draws, in the same order, including the two sheets,
    // which are panes of the window too even though they open over it.
    expect(INK_REGIONS).toEqual(['sidebar', 'rightbar', 'composer', 'header', 'env', 'dialog', 'viewer'])
    for (const id of INK_REGIONS) {
      expect(css).toContain(`[data-dsh-aqua-region='${id}']`)
      // Each pane hands the text the stamper cannot reach a size delta. That is the only
      // per-pane text property left: everything else is written on the element, where it
      // can outrank the host's own colour and font-size declarations.
      expect(css).toContain(`var(--dsh-aqua-content-delta-${id}, 0px)`)
    }
  })

  it('resolves follow instead of expressing it as a var() fallback', () => {
    // The four panes that belong to a layer: the two rails to their own, the title row
    // and the composer to the conversation's. A fallback chain expresses "follow" one
    // level deep and stops at two, which is why a rail following a window setting showed
    // nothing; the resolver walks the whole tree instead.
    expect(layer).toContain('resolvePaneRole(text, id, role, scheme, themed)')
    expect(layer).toContain("resolveLayerRole(text.layers, 'window', role, scheme, themed)")
    expect(css).not.toContain('var(--dsh-aqua-pane-ink-')
  })
})

describe('the code and terminal scopes', () => {
  it('writes one root property per scope and folds strength into the ink', () => {
    // The two scopes sit outside the window's layer tree, so their answers cannot live
    // on a pane element: they arrive as two root properties the sheet reads.
    expect(layer).toContain('resolveScopeInk(')
    expect(layer).toContain('`--dsh-aqua-scope-${id}-ink`')
    expect(layer).toContain('`--dsh-aqua-scope-${id}-weight`')
    // A scope that follows writes nothing, so the host keeps painting its own colour.
    expect(resolveScopeInk({ weight: 0, light: '', dark: '', opacity: 0 }, 'light')).toEqual({ ink: '', weight: 0 })
    // Strength dims the ink without making a second channel.
    const dimmed = resolveScopeInk({ weight: 200, light: '#112233', dark: '', opacity: -20 }, 'light')
    expect(dimmed.ink).toBe('color-mix(in srgb, #112233 80%, transparent)')
    expect(dimmed.weight).toBe(200)
  })

  it('is drawn on the text page as its own map and opens a pane per block', () => {
    expect(page).toContain('<ScopeMap')
    expect(page).toContain('pageActions.openScopePane')
    expect(panel).toContain('openScopePane')
    expect(panel).toContain('scope:')
    expect(state).toContain('scope:')
    const pane = readFileSync(resolve(process.cwd(), 'src/client/scope-pane.tsx'), 'utf8')
    for (const setter of ['setScopeInk', 'setFontPick', 'setFontSize']) {
      expect(pane).toContain(setter)
    }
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
    // The layer-wide line rhythm and small-copy family are gone: both are answers
    // each role's own card carries (layer-ink.tsx), and the scope panes carry the
    // code and terminal scopes' controls.
    expect(session).toContain('<LayerRoles')
    const scope = readFileSync(resolve(process.cwd(), 'src/client/scope-pane.tsx'), 'utf8')
    for (const setter of ['setScopeInk', 'setFontPick', 'setFontSize']) {
      expect(scope).toContain(setter)
    }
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
    // The face control lives inside each role's card now; '' is still the option that
    // means "follow the palette's face", which is why the picker starts with it.
    const roles = readFileSync(resolve(process.cwd(), 'src/client/layer-ink.tsx'), 'utf8')
    expect(roles).toContain('<option value="">')
    const pageCss = readFileSync(resolve(process.cwd(), 'src/client/page.module.css'), 'utf8')
    expect(pageCss).toContain('font-family: var(--dsh-aqua-hint-family, inherit)')
  })

  it('keeps the font sections under the ink', () => {
    // They were a tab of their own, which meant the page asked "what colour" in one
    // place and "what face" in another.
    expect(page).toContain('<FontSections {...props} />')
  })

  it('keeps the window label clear of the chrome dots on the map', () => {
    // The window layer's label sits at the frame's top-left corner, where the
    // window chrome also draws its three dots; the strip's left padding has to
    // leave room for the label so the two do not overlap.
    const pageCss = readFileSync(resolve(process.cwd(), 'src/client/page.module.css'), 'utf8')
    const chrome = /\.uiMapChrome \{([^}]*)\}/.exec(pageCss)
    expect(chrome).not.toBeNull()
    expect(chrome![1]).toMatch(/padding:\s*0 6px 0 36px/)
  })
})
