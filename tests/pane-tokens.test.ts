import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(resolve(__dirname, '../src/client/aqua.module.css'), 'utf8')

/** Strip comments so quoted selectors inside prose never reach an assertion. */
const flat = css.replace(/\/\*[\s\S]*?\*\//g, '')

interface Rule {
  selector: string
  body: string
}

function rules(): Rule[] {
  const found: Rule[] = []
  let depth = 0
  let start = -1
  for (let index = 0; index < flat.length; index += 1) {
    const char = flat[index]
    if (char === '{') {
      if (depth === 0) start = index
      depth += 1
    } else if (char === '}') {
      depth -= 1
      if (depth === 0 && start >= 0) {
        const head = flat.slice(0, start)
        const open = head.lastIndexOf('}')
        found.push({
          selector: head.slice(open + 1).trim(),
          body: flat.slice(start + 1, index),
        })
        start = -1
      }
    }
  }
  return found
}

const all = rules()

function bodiesFor(predicate: (selector: string) => boolean): string[] {
  return all.filter(rule => predicate(rule.selector)).map(rule => rule.body)
}

const PANE = (selector: string) =>
  selector.includes('[data-dsh-details]') &&
  selector.includes('[data-dockkit-pane-body]') &&
  !selector.includes('[data-ds-dark-theme]')

const PANE_DARK = (selector: string) =>
  selector.includes('[data-dsh-details]') &&
  selector.includes('[data-dockkit-pane-body]') &&
  selector.includes('[data-ds-dark-theme]')

describe('a third-party pane inside the workbench card', () => {
  it('clears the canvas colour in the pane scope', () => {
    // dsh-github-flow paints its root with `var(--dsw-alias-bg-base)`, the
    // canvas colour, which this skin resolves to opaque #F4F8FD — the whole tab
    // became one plate filling the glass card. The token has to be cleared
    // where the pane lives.
    const bodies = bodiesFor(PANE).join(' ')
    expect(bodies).toMatch(/--dsw-alias-bg-base:\s*transparent/)
  })

  it('covers the docked host and the pane body, not just one of them', () => {
    // A plugin may mount its root on either box: the docked <section> is the
    // tab host, `[data-dockkit-pane-body]` is the div the pane renders into.
    const selectors = all.filter(rule => PANE(rule.selector)).map(rule => rule.selector).join(' ')
    expect(selectors).toContain('[data-dockkit-pane-body]')
    expect(selectors).toContain("[data-dockkit-host='dock']")
  })

  it('turns the layer tokens translucent in the same scope', () => {
    // The GitHub pane draws its own cards with bg-layer-1 and bg-layer-2; left
    // opaque they are white plates stacked on the glass.
    const bodies = bodiesFor(PANE).join(' ')
    for (const token of ['bg-layer-1', 'bg-layer-2', 'bg-layer-3', 'bg-module-platform']) {
      expect(bodies).toContain(`--dsw-alias-${token}: color-mix(`)
    }
    expect(bodies).toContain('--dsh-aqua-frost')
  })

  it('lands the layers in that order — a card still reads above the pane', () => {
    const bodies = bodiesFor(PANE).join(' ')
    const pct = (token: string) => {
      // The value nests parens (`rgb(255 255 255)` inside `color-mix`), so slice
      // from the token to its terminating semicolon and read the calc there.
      const at = bodies.indexOf(`--dsw-alias-${token}:`)
      if (at < 0) return null
      const decl = bodies.slice(at, bodies.indexOf(';', at))
      const match = /calc\((\d+)%/.exec(decl)
      return match === null ? null : Number(match[1])
    }
    const l1 = pct('bg-layer-1')
    const l2 = pct('bg-layer-2')
    const l3 = pct('bg-layer-3')
    expect(l1).not.toBeNull()
    expect(l2).not.toBeNull()
    expect(l3).not.toBeNull()
    expect(l1!).toBeGreaterThan(l2!)
    expect(l2!).toBeGreaterThan(l3!)
  })

  it('has a dark scheme on the same shape', () => {
    const bodies = bodiesFor(PANE_DARK).join(' ')
    expect(bodies).toMatch(/rgb\(226 236 250\)/)
    expect(bodies).toContain('--dsw-alias-bg-layer-1: color-mix(')
  })

  it('never clears the canvas colour globally', () => {
    // The real canvas must keep its fill. Every rule that clears the token has
    // to be a glass surface's own scope — the workbench pane, a block card in
    // the transcript, a plugin page standing in for the conversation — and float
    // mode only, so compat mode is untouched.
    const selectors = all
      .filter(rule => /--dsw-alias-bg-base:\s*transparent/.test(rule.body))
      .map(rule => rule.selector)
    expect(selectors.length).toBeGreaterThan(0)
    for (const selector of selectors) {
      const scoped =
        selector.includes('[data-dsh-details]') ||
        selector.includes('md-code-block') ||
        selector.includes('dsh-timeline') ||
        // `[class*='mainPanel'][data-global-panel]` is the host's own marker on
        // the column that holds a plugin page INSTEAD of the conversation: the
        // layout sets `data-global-panel` only while `activePanelId !== null`.
        // It is a page scope, not the canvas.
        selector.includes("[class*='mainPanel'][data-global-panel]") ||
                /\[data-(diff|read|terminal)\]/.test(selector) ||
        // A tool row's own body wrapper: the answer card, the details card and
        // the io card all mount inside it, and every one of them asks the canvas
        // token to mean "paint this plate". It is a transcript surface, the same
        // class of scope as the diff/read/terminal cards.
        selector.includes("[data-tool]") ||
        selector.includes('[data-inspector-panel]') ||
        // The trajectory and statistics boards mount on data-conversation-composer-overlay;
        // the same seam-stamped hook scopes their cleared canvas and surface family.
        selector.includes('[data-dsh-trajectory]') ||
        // The hover card's image preview paints its frame with the canvas token.
        selector.includes("[style*='--dsh-hover-preview-fade']")
      expect(scoped, `unscoped canvas clear: ${selector}`).toBe(true)
      expect(selector).toContain('[data-dsh-float]')
      expect(selector).not.toContain('[data-dsh-compat]')
      expect(selector).not.toMatch(/^\s*(html|body|:root)\b/)
    }
  })

  it('keeps the ink and the hairlines on their own tokens', () => {
    // Only the surface family is re-pointed; label and border tokens are what
    // keep the text readable once the fill is gone.
    const bodies = bodiesFor(PANE).join(' ')
    expect(bodies).not.toContain('--dsw-alias-label-')
    expect(bodies).not.toContain('--dsw-alias-border-')
  })
})

describe('the pane text sizes reach the rows the host sizes in px', () => {
  it('scales the rail\'s three row spans', () => {
    // A session row is three spans with literal sizes in the host module: 14px for
    // the title, 12px for the meta line, 10px for the timestamp. A font-size on the
    // column reaches none of them, which is why the body size knob changed nothing
    // on the rail. The scale property is what moves all three at once.
    const rail = all.filter(rule => rule.selector.includes("[class*='sidebarCol']"))
      .map(rule => rule.selector + ' ' + rule.body).join(' ')
    for (const stem of ['_title', '_meta', '_time']) {
      expect(rail).toContain(`[class*='${stem}']`)
    }
    expect(rail).toContain('var(--dsh-aqua-pane-scale-sidebar, 1)')
  })

  it('re-points the host content size on every pane, not only on three roles', () => {
    // The body role had a face and a weight but no size, so the property the page wrote
    // for it was read by nothing. An input and a code block are the text the stamper does
    // not touch — it has no element of its own to declare on — so each pane hands them a
    // delta added to the reader's own size.
    for (const pane of ['sidebar', 'rightbar', 'header', 'composer', 'env', 'dialog', 'viewer']) {
      const matched = all
        .filter(rule => rule.selector === `[data-dsh-aqua] [data-dsh-aqua-region='${pane}']`)
        .map(rule => rule.body)
        .join(' ')
      expect(matched).toContain(`var(--dsh-aqua-content-delta-${pane}, 0px)`)
    }
  })

  it('divides the knob by the size the palette draws', () => {
    // The scale has to be 1 at the shipped size or the first visit would move every
    // rail. The layer is where the ratio is computed.
    const layer = readFileSync(resolve(__dirname, '../src/client/theme-layer.ts'), 'utf8')
    expect(layer).toContain('const SHIPPED_BODY_PX = 14')
    expect(layer).toContain('(SHIPPED_BODY_PX + bodyResolved.size) / SHIPPED_BODY_PX')
    expect(layer).toContain('paneScaleProperty(id)')
  })
})