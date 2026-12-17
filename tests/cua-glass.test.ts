import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The built-in Computer Use plugin and its animation layer.
 *
 * Its surfaces were left as opaque host plates: the first-use notice fills
 * --dsw-specific-input-major and the app-cast preview paints --dsw-alias-bg-layer-2.
 * The controlled pointer, its ripple, the drag trace and the keyboard focus ring
 * were pinned to the host brand blue. Every selector here keys off a stable
 * attribute or a CSS-module class stem, because the hash prefix moves between
 * releases.
 */
const css = readFileSync(resolve(__dirname, '../src/client/aqua.module.css'), 'utf8')
const flat = css.replace(/\/\*[\s\S]*?\*\//g, '')

function ruleBody(selector: string): string {
  const at = flat.indexOf(selector)
  expect(at, `missing rule: ${selector}`).toBeGreaterThan(-1)
  return flat.slice(flat.indexOf('{', at) + 1, flat.indexOf('}', at))
}

describe('the Computer Use plugin surfaces', () => {
  it('dresses the first-use notice as a glass card in both schemes', () => {
    const light = ruleBody("[data-dsh-float] [data-cua-first-use] > section {")
    expect(light).toContain('var(--dsh-aqua-glass-card-light)')
    expect(light).toMatch(/border:\s*1px solid rgba/)
    expect(light).toMatch(/backdrop-filter:\s*blur\(/)
    const dark = ruleBody('body[data-ds-dark-theme] [data-cua-first-use] > section {')
    expect(dark).toContain('var(--dsh-aqua-glass-card-dark)')
  })

  it('washes the permission caution plates off the opaque amber token', () => {
    const body = ruleBody("[data-dsh-float] [data-cua-settings] [class$='_caution'] {")
    expect(body).toContain('color-mix(')
    expect(body).toMatch(/--dsw-alias-state-warn-primary/)
  })

  it('frames the app-cast preview panel with the glass recipe and keeps the hash guard', () => {
    const panelSelector = "[data-dsh-float] [class$='_layer'] > [class$='_panel']:has(> [class$='_corner']) {"
    const panel = ruleBody(panelSelector)
    expect(panel).toMatch(/border:\s*1px solid rgba/)
    expect(panel).toContain('--dsw-radius-panel')
    const surface = ruleBody("[data-dsh-float] [class$='_layer'] > [class$='_panel']:has(> [class$='_corner']) > [class$='_surface'] {")
    expect(surface).toContain('var(--dsh-aqua-glass-card-light)')
    const surfaceDark = ruleBody("body[data-ds-dark-theme] [class$='_layer'] > [class$='_panel']:has(> [class$='_corner']) > [class$='_surface'] {")
    expect(surfaceDark).toContain('var(--dsh-aqua-glass-card-dark)')
  })

  it('gives the caption strip and the close button the floating recipe', () => {
    const caption = ruleBody("[data-dsh-float] [class$='_layer'] > [class$='_panel']:has(> [class$='_corner']) [class$='_caption'] {")
    expect(caption).toContain('var(--dsh-aqua-glass-sticky-light)')
    const close = ruleBody("[data-dsh-float] [class$='_layer'] > [class$='_panel']:has(> [class$='_corner']) > [class$='_close'] {")
    expect(close).toMatch(/backdrop-filter:/)
    expect(close).toMatch(/border:\s*1px solid rgba/)
  })
})

describe('the Computer Use accents follow the theme', () => {
  it('repoints the pointer silhouette with a mask instead of the fixed blue SVG', () => {
    const tip = ruleBody("[data-dsh-float] [class$='_motion'] > [class$='_travel'] > div > [class$='_tip'] {")
    expect(tip).toContain('mask-image')
    expect(tip).toContain('--dsh-aqua-choice-accent')
    expect(tip).not.toContain('pointer.svg')
  })

  it('maps the trajectory ink and the focus ring onto the theme accent', () => {
    const body = ruleBody('[data-dsh-aqua] body,')
    expect(body).toMatch(/--dsw-alias-trajectory-accent:\s*var\(--dsh-aqua-choice-accent/)
    expect(body).toMatch(/--dsw-focus-ring-color:\s*var\(--dsh-aqua-choice-accent/)
  })
})
