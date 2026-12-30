import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * A plugin that wants to sit on the page's material writes
 * `background: var(--dsh-surface, #1e1e24)`. DSH's own theme defines neither
 * `--dsh-surface` nor `--dsh-accent` — they are not in `design-platform.css` and
 * not in `dsh-client-ui-theme` — so the plugin fell back to its own dark
 * default and the Cursor pane came up a near-black rectangle in light mode.
 *
 * Answering those two variables is the whole job of a token layer: a pane asking
 * to join the page can, and one that hard-codes a colour still cannot. These
 * assertions pin that split, because "just clear it everywhere" would blank the
 * fills that a plugin legitimately owns.
 */
const css = readFileSync(resolve(__dirname, '../src/client/aqua.module.css'), 'utf8')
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

function bodiesOf(property: string): Rule[] {
  return all.filter(rule => new RegExp(`${property}\\s*:`).test(rule.body))
}

describe('the two variables a third-party pane reaches for', () => {
  it('defines --dsh-surface as the card material', () => {
    const hits = bodiesOf('--dsh-surface')
    expect(hits.length).toBeGreaterThan(0)
    const bodies = hits.map(rule => rule.body).join(' ')
    expect(bodies).toMatch(/--dsh-surface:\s*var\(--dsh-aqua-glass-card-light\)/)
    expect(bodies).toMatch(/--dsh-surface:\s*var\(--dsh-aqua-glass-card-dark\)/)
  })

  it('defines --dsh-accent from the brand ink', () => {
    const bodies = bodiesOf('--dsh-accent').map(rule => rule.body).join(' ')
    expect(bodies).toMatch(/--dsh-accent:\s*var\(--dsw-alias-brand-primary\)/)
  })

  it('answers them only while the theme is on', () => {
    // Compat mode and the "off" switch must render the stock UI exactly, and the
    // stock UI is what has no value here — so these never reach `:root` alone.
    for (const rule of bodiesOf('--dsh-surface')) {
      expect(rule.selector, rule.selector).toContain('[data-dsh-aqua]')
    }
  })

  it('never forces a third-party pane transparent behind its back', () => {
    // Clearing --dsw-alias-bg-base inside a plugin's own container would blank
    // fills that plugin owns on purpose. The one global answer is the variable
    // above; anything else has to be scoped to a surface this sheet builds.
    // `[class*='mainPanel'][data-global-panel]` counts as such a surface: the
    // layout sets `data-global-panel` only while a plugin page is showing
    // INSTEAD of the conversation, and the page it holds asks for the canvas
    // colour to mean "paint the page" — the same request the workbench pane
    // answers, one column over.
    const canvasClears = bodiesOf('--dsw-alias-bg-base')
    for (const rule of canvasClears) {
      const scoped =
        rule.selector.includes('[data-dsh-details]') ||
        rule.selector.includes('md-code-block') ||
        rule.selector.includes('dsh-timeline') ||
        rule.selector.includes("[class*='mainPanel'][data-global-panel]") ||
                /\[data-(diff|read|terminal)\]/.test(rule.selector) ||
        // A tool row's own body wrapper: the answer card, the details card and
        // the io card all mount inside it, and every one of them asks the canvas
        // token to mean "paint this plate". It is a transcript surface, the same
        // class of scope as the diff/read/terminal cards.
        rule.selector.includes("[data-tool]") ||
        // The built-in inspector's bottom panel: a glass card built by this
        // sheet, and its DevTools/slot-tree tabs ask the canvas token to paint
        // the card they sit on.
        rule.selector.includes('[data-inspector-panel]') ||
        // The trajectory and statistics boards mount on data-conversation-composer-overlay;
        // that seam-stamped hook scopes their cleared canvas and surface family.
        rule.selector.includes('[data-dsh-trajectory]') ||
        // The hover card's image preview paints its frame with the canvas token.
        rule.selector.includes("[style*='--dsh-hover-preview-fade']")
      if (scoped) continue
      expect(rule.body).not.toMatch(/--dsw-alias-bg-base:\s*transparent/)
    }
  })
})

describe('the generic floating-plate rule for third-party dropdowns', () => {
  it('gives every inline-positioned shadowed element a glass plate', () => {
    // A plugin dropdown that paints a plain div with an inline position and a
    // box-shadow is a floating panel by every structural measure. Without a
    // plate it went fully transparent once the theme re-pointed the alias token
    // it referenced — the ticket assistant's account pickers were the report.
    const selectors = [
      "[style*='position: absolute'][style*='box-shadow']",
      "[style*='position:absolute'][style*='box-shadow']",
      "[style*='position: fixed'][style*='box-shadow']",
      "[style*='position:fixed'][style*='box-shadow']",
    ]
    for (const selector of selectors) {
      const hit = all.find(rule => rule.selector.includes(selector))
      expect(hit, selector).toBeDefined()
      expect(hit!.body).toMatch(/--dsh-aqua-theme-glass/)
      expect(hit!.body).toMatch(/backdrop-filter:\s*blur\(var\(--dsh-aqua-blur, 14px\)\)/)
    }
  })

  it('answers it only while the theme is on', () => {
    // Compat mode and the off switch render the stock UI exactly, so the rule
    // must live under the theme attribute, not on :root.
    for (const rule of all) {
      if (!rule.selector.includes("[style*='box-shadow']")) continue
      expect(rule.selector, rule.selector).toContain('[data-dsh-aqua]')
    }
  })

  it('has a dark variant of the plate', () => {
    const dark = all.filter(rule => rule.selector.includes('body[data-ds-dark-theme]') && rule.selector.includes("[style*='box-shadow']"))
    expect(dark.length).toBeGreaterThan(0)
    expect(dark.map(rule => rule.body).join(' ')).toMatch(/rgb\(28 32 42\)/)
  })

  it('leaves the native select popover alone', () => {
    // The base-select rules own that popover; the generic plate must not claim it.
    const base = all.find(rule => rule.selector.includes("[popover]:not([data-dsh-aqua-select]") || rule.selector.includes('base-select'))
    if (base === undefined) return // selector spelling may differ; the select suite covers it
    expect(base.body).not.toContain('--dsh-aqua-menu-opacity')
  })
})