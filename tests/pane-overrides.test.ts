/**
 * Every pane answer has to reach the page.
 *
 * The text page offers five answers per role — colour, face, weight, size and strength —
 * on seven panes. Each answer has to end up ON THE ELEMENT THAT DRAWS THE TEXT, because
 * that is the only place it can win: the host declares its own `color` in 1959 rules and
 * its own `font-size` in 1261, and every one of them sits closer to the text than the pane
 * container. A value written on the container is inherited into a shadow.
 *
 * That is how all five failed at once. They used to be custom properties on the pane, read
 * by stylesheet rules keyed off a selector, and the selectors were wrong in three ways:
 * one role's answers were split across three different selector sets, `strong`/`b` were
 * counted as headings, and hint and caption shared one selector so they overwrote each
 * other.
 *
 * So the answers are inline declarations now, and these tests check the two halves that
 * have to agree: the writer produces a value for every pane and role, and the stamper
 * writes all of it onto the element. Both are read from the source rather than from
 * literal property names, so a future role is covered without editing the test.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { INK_ROLE_IDS, PANE_LAYER, paneScaleProperty } from '../src/client/ink-tree.ts'
import { ROLE_ATTRIBUTE, isStampableInk, roleOf } from '../src/client/role-stamper.ts'

const css = readFileSync(resolve(__dirname, '../src/client/aqua.module.css'), 'utf8')
const flat = css.replace(/\/\*[\s\S]*?\*\//g, '')
const layer = readFileSync(resolve(__dirname, '../src/client/theme-layer.ts'), 'utf8')
const stamper = readFileSync(resolve(__dirname, '../src/client/role-stamper.ts'), 'utf8')

/** The panes the text page draws a card for. */
const panes = Object.keys(PANE_LAYER)

describe('the writer resolves every pane and role', () => {
  it('builds one table entry per pane and per role', () => {
    // The window layer is the eighth key, written as '' — it is what an element that sits
    // in no pane at all reads, and leaving it out would strand the settings sheet.
    expect(layer).toContain("const paneIds = ['', 'transcript', ...INK_REGIONS]")
    expect(layer).toContain('for (const role of INK_ROLE_IDS)')
    expect(layer).toContain('roleTable[id] = own')
    expect(layer).toContain('setRoleTable(roleTable)')
  })

  it('resolves follow by walking the pane to its layer, not by a CSS fallback', () => {
    // The old chain expressed "follow" by omitting a property and letting `var()` fall
    // through. That works one level deep and stops at two — which is why a rail following
    // a window setting showed nothing.
    expect(layer).toContain('resolvePaneRole(text, id, role, scheme, themed)')
    expect(layer).toContain("resolveLayerRole(text.layers, 'window', role, scheme, themed)")
  })

  it('folds the strength into the colour rather than writing a second number', () => {
    // `opacity` on the pane would fade the glass and the children with the text, and a
    // second number would need every rule to branch on its sign.
    expect(layer).toContain('const strength = Math.max(0, Math.min(100, 100 + resolved.opacity))')
    expect(layer).toContain('tinted(resolved.ink, strength)')
  })
})

describe('the stamper writes the answers where they win', () => {
  it('declares each answer on the element itself', () => {
    // Inline declarations outrank every host rule. The four answers are removed rather
    // than set to `inherit` when the reader keeps what the host drew: `color: inherit`
    // would take the card's ink, which is not this element's.
    expect(stamper).toContain("el.style.setProperty(prop, value)")
    expect(stamper).toContain("el.style.removeProperty(prop)")
    expect(stamper).toContain("keep('font-family', values.family)")
    expect(stamper).toContain("keep('font-size',")
    expect(stamper).toContain("keep('font-weight',")
  })

  it('stamps one role per element, so two roles cannot both own it', () => {
    // A role is an attribute, not a selector: the four selector sets used to overlap, so
    // one knob moved text that belonged to another role.
    expect(ROLE_ATTRIBUTE).toBe('data-aqua-role')
    expect(stamper).toContain('if (el.getAttribute(ROLE_ATTRIBUTE) !== role) el.setAttribute(ROLE_ATTRIBUTE, role)')
    // `strong` is emphasis inside prose, not a heading — that was the overlap.
    expect(roleOf('STRONG', [])).toBe('body')
    expect(roleOf('H2', [])).toBe('heading')
    // A module class is `hash_name`, and the stem is what carries the meaning.
    expect(roleOf('SPAN', ['wnFoaW_title'])).toBe('heading')
    expect(roleOf('SPAN', ['wnFoaW_subtitle'])).toBe('body')
  })

  it('keeps hint and caption apart, because they used to share one selector', () => {
    expect(roleOf('SPAN', ['x_panelHint'])).toBe('hint')
    expect(roleOf('SPAN', ['x_meta'])).toBe('caption')
    // The skin's own help copy under a choice button or a card head: the class
    // carries the role at the end, not at the start, so the broad `desc`/`hint`
    // stems alone leave it classified as body.
    expect(roleOf('SPAN', ['XhN7Kq_choiceDesc'])).toBe('hint')
    expect(roleOf('DIV', ['XhN7Kq_sectionHint'])).toBe('hint')
    expect(roleOf('SPAN', ['x_channelHint'])).toBe('hint')
    // The green wash came from matching any class with the `tertiary` stem. A role is
    // now decided per element, so a class name cannot paint another role's text.
    expect(roleOf('SPAN', ['x_tertiaryNote'])).not.toBe('heading')
  })

  it('leaves semantic host colours alone (success green, error red, warning amber)', () => {
    const family = new Set(['234,242,252', '175,195,220'])
    expect(isStampableInk('rgb(234, 242, 252)', family)).toBe(true)
    expect(isStampableInk('rgba(234, 242, 252, 0.5)', family)).toBe(true)
    expect(isStampableInk('rgb(34, 150, 80)', family)).toBe(false)
    expect(isStampableInk('rgb(220, 60, 60)', family)).toBe(false)
    expect(stamper).toContain("keep('color', semantic.has(el) ? '' : values.ink)")
    expect(stamper).toContain('semantic.add(el)')
    expect(stamper).toContain('--dsw-alias-label-primary')
    expect(stamper).toContain('--dsw-alias-label-secondary')
  })

  it('reads the pane an element sits in, so a nested card cannot borrow its host', () => {
    expect(stamper).toContain("el.closest('[data-dsh-aqua-region]')")
    expect(stamper).toContain("region.getAttribute('data-dsh-aqua-region') ?? ''")
    // The transcript has no region hook of its own — it is the session layer's body and
    // the header/composer/env card are its siblings — so it gets its own key.
    expect(stamper).toContain("el.closest('[data-conversation-scroll]') !== null ? 'transcript' : ''")
    expect(layer).toContain("id === 'transcript'")
  })
})

describe('a size is relative, so the ladder survives', () => {
  it('adds the answer to what the host drew rather than replacing it', () => {
    // The host draws text from 8px to 26px. One absolute value per role flattens that,
    // which is what made the environment card grow when a role was turned on.
    expect(stamper).toContain('baseSize + values.size')
    expect(stamper).toContain('baseWeight + values.weight')
    expect(stamper).toContain('--dsh-aqua-own-size')
    expect(stamper).toContain('--dsh-aqua-own-weight')
  })

  it('measures the host value once, before writing anything', () => {
    // Re-measuring would read back an already-adjusted size and the delta would compound.
    expect(stamper).toContain("const first = el.style.getPropertyValue(OWN_SIZE) === ''")
    expect(stamper).toContain('if (first) {')
  })

  it('touches only the text the host draws itself', () => {
    // A wrapper is not a carrier (its children inherit), and a code block or an input
    // keeps its own face — neither carries a role.
    expect(stamper).toContain('return el.children.length === 0')
    expect(stamper).toContain("tag === 'CODE'")
    expect(stamper).toContain("tag === 'INPUT'")
  })

  it('leaves tooltip chips alone so their white label stays white', () => {
    // Both tooltip families carry `role='tooltip'`; the platform-title chip also
    // carries `data-dsh-tip`. Stamping a role ink onto the label overwrote the
    // host's white label with the body ink on a light board and hid the text.
    expect(stamper).toContain('el.closest(\'[role="tooltip"]:not([style*="--turn-preview-center"]), [data-dsh-tip]\')')
    // The turn navigator's preview card keeps its role: it is a normal label on a
    // card, not a dark chip.
    expect(stamper).toContain('--turn-preview-center')
  })

  it('leaves inverted carriers alone so their label ink stays opposite the fill', () => {
    // The solid tag, the broken badges and the save button paint their label on
    // an ink fill. Inline role ink is the board's text colour, so it matched the
    // fill and the label (e.g. 新任务默认) vanished.
    expect(stamper).toContain("el.closest('[data-tone=\"solid\"], [class*=\"brokenBadge\"], [class*=\"brokenTip\"], button[class*=\"_save\"]')")
  })
})

describe('the text the stamper cannot reach still scales', () => {
  it('re-points the host content-size variable inside the pane', () => {
    // An input draws the caret and a code block is monospaced, so neither carries a role.
    // The host sizes both from `--dsh-content-font-size`; a pane adds its body answer to
    // that instead of replacing it, so the reader's own font setting survives.
    for (const pane of panes) {
      const rule = new RegExp(
        `\\[data-dsh-aqua-region='${pane}'\\] \\{[^}]*--dsh-content-font-size: calc\\(var\\(--dsh-aqua-content-base\\) \\+ var\\(--dsh-aqua-content-delta-${pane}, 0px\\)\\)`,
      )
      expect(flat).toMatch(rule)
    }
  })

  it('does not self-reference the property it re-points', () => {
    // `--dsh-content-font-size: calc(var(--dsh-content-font-size) + …)` is a cycle and
    // the whole declaration is dropped, which was a real failure mode here.
    expect(flat).toContain('--dsh-aqua-content-base: var(--dsh-content-font-size, 14px)')
    for (const block of flat.split('{').slice(1)) {
      if (!block.includes('--dsh-content-font-size:')) continue
      const declaration = block.slice(block.indexOf('--dsh-content-font-size:'))
      expect(declaration.slice(0, declaration.indexOf(';'))).not.toContain(
        'calc(var(--dsh-content-font-size',
      )
    }
  })

  it('scales the rail rows the host sizes with literal px', () => {
    // A session row is three spans at 14px / 12px / 10px — literals inside the spans, so
    // no inherited size reaches them. One multiplier moves all three and keeps the ratio.
    for (const stem of ['_title', '_meta', '_time']) {
      expect(flat).toContain(`[class*='sidebarCol'] [class*='${stem}']`)
    }
    expect(flat).toContain('var(--dsh-aqua-pane-scale-sidebar, 1)')
    expect(layer).toContain('const SHIPPED_BODY_PX = 14')
    expect(layer).toContain('(SHIPPED_BODY_PX + bodyResolved.size) / SHIPPED_BODY_PX')
    expect(paneScaleProperty('sidebar')).toBe('--dsh-aqua-pane-scale-sidebar')
  })
})

describe('the stylesheet no longer tries to reach the text itself', () => {
  it('has no per-role rule left, because a rule cannot win that fight', () => {
    // A selector on the pane loses to the host's own declaration on the element. Any rule
    // that still names a role's face, size or ink here is dead weight that will silently
    // stop working the next time the host adds a `color` to another class.
    expect(flat).not.toContain('--dsh-aqua-pane-ink-')
    expect(flat).not.toContain('--dsh-aqua-pane-face-')
    expect(flat).not.toContain('--dsh-aqua-pane-weight-')
    expect(flat).not.toContain('--dsh-aqua-pane-size-')
  })

  it('keeps the one property it does need, the rail scale', () => {
    // The multiplier is read by a rule that targets the row spans the host sizes in px.
    // It is the only text property the sheet still reads, and it must stay.
    expect(flat).toContain('--dsh-aqua-pane-scale-sidebar')
    expect(flat).toContain('--dsh-aqua-content-base')
  })
})
