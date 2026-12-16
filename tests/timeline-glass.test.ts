import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * `@deepseek-ai/dsh-timeline` renders one `<div class="dsh-timeline">` into the
 * centre column and paints its board from `--dsw-alias-bg-base` — the canvas
 * colour, which this theme resolves to an opaque `#F4F8FD`. So the fourth main
 * panel stayed a paper sheet while the other three were glass.
 *
 * Its stylesheet is a package stylesheet, not a CSS module, so its selectors keep
 * the plain class names and are reachable with `:global()`.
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

const TIMELINE = all.filter(rule => rule.selector.includes('dsh-timeline'))

describe('the history timeline joins the glass', () => {
  it('wraps the class in :global() so the loader cannot rename it', () => {
    // lightningcss rewrites every bare class selector in this file. A plain
    // `.dsh-timeline` would compile to `<hash>_dsh-timeline` and match nothing —
    // the same trap that left the terminal rules inert.
    for (const rule of TIMELINE) {
      expect(rule.selector, rule.selector).toContain(':global(.dsh-timeline)')
    }
  })

  it('makes the root the floating card', () => {
    const bodies = TIMELINE.map(rule => rule.body).join(' ')
    expect(bodies).toMatch(/var\(--dsh-aqua-glass-card-light\)/)
    expect(bodies).toMatch(/backdrop-filter:\s*blur\(/)
    expect(bodies).toMatch(/border-radius:\s*20px/)
  })

  it('has a dark counterpart', () => {
    const bodies = all
      .filter(rule => rule.selector.includes('dsh-timeline') && rule.selector.includes('data-ds-dark-theme'))
      .map(rule => rule.body)
      .join(' ')
    expect(bodies).toMatch(/var\(--dsh-aqua-glass-card-dark\)/)
  })

  it('re-points the canvas colour instead of clearing it globally', () => {
    // The board's blocks are drawn as `color-mix(... 8%, bg-base)`; clearing the
    // base alone would erase them. The scope re-points it, so only this board
    // changes and the page canvas keeps its fill.
    const clears = all.filter(rule => /--dsw-alias-bg-base:\s*transparent/.test(rule.body) && rule.selector.includes('dsh-timeline'))
    expect(clears.length).toBeGreaterThan(0)
    const bodies = TIMELINE.map(rule => rule.body).join(' ')
    expect(bodies).toMatch(/--dsw-alias-bg-layer-1:/)
    expect(bodies).toMatch(/--dsw-alias-bg-layer-2:/)
    expect(bodies).toMatch(/--dsw-specific-sidebar-fill:/)
  })

  it('keeps a fill on the blocks that must stay readable', () => {
    const blocks = all
      .filter(rule => rule.selector.includes('timeline-block'))
      .map(rule => rule.body)
      .join(' ')
    expect(blocks).toMatch(/background:/)
    expect(blocks).not.toMatch(/background:\s*transparent/)
  })

  it('leaves the board scrollable', () => {
    // The timeline is taller than the column by design. Hiding the root would
    // clip everything below the fold, which is the plugin-page mistake again.
    const root = all.find(rule => /:global\(\.dsh-timeline\)\s*(,|$)/.test(rule.selector) && /background:/.test(rule.body))
    expect(root).toBeDefined()
    expect(root!.body).not.toMatch(/overflow:\s*hidden/)
  })
})

describe('the trajectory and statistics boards inside their card', () => {
  const BOARD = all.filter(rule => rule.selector.includes('[data-dsh-trajectory]'))

  it('re-points the surface family to translucent washes', () => {
    // The search box, the timeline track, the table header, the tool pills and
    // the time-bar trays all read bg-layer-1/2/3, which stay opaque pastel
    // blues in the token layer. The board scope turns them into washes of the
    // theme's glass tint.
    const light = BOARD.filter(rule => !rule.selector.includes('data-ds-dark-theme'))
    const bodies = light.map(rule => rule.body).join(' ')
    for (const token of ['bg-base', 'bg-layer-1', 'bg-layer-2', 'bg-layer-3', 'bg-module-platform']) {
      expect(bodies, token).toContain('--dsw-alias-' + token + ':')
    }
    expect(bodies).toMatch(/--dsw-alias-bg-layer-1: color-mix\(in srgb, var\(--dsh-aqua-theme-glass/)
  })

  it('has a dark counterpart with the pale-ink glass', () => {
    const dark = BOARD.filter(rule => rule.selector.includes('data-ds-dark-theme'))
    const bodies = dark.map(rule => rule.body).join(' ')
    expect(dark.length).toBeGreaterThan(0)
    expect(bodies).toMatch(/--dsw-alias-bg-layer-1: color-mix\(in srgb, var\(--dsh-aqua-theme-glass, rgb\(226 236 250\)\)/)
    expect(bodies).toContain('--dsw-alias-bg-layer-3:')
  })

  it('keeps the statistics header opaque enough to hide rows sliding under it', () => {
    const header = all.find(rule => rule.selector.includes('[data-dsh-trajectory] thead th') && !rule.selector.includes('data-ds-dark-theme'))
    expect(header).toBeDefined()
    expect(header!.body).toMatch(/background:\s*var\(--dsh-aqua-glass-sticky-light\)/)
    const dark = all.find(rule => rule.selector.includes('[data-dsh-trajectory] thead th') && rule.selector.includes('data-ds-dark-theme'))
    expect(dark).toBeDefined()
    expect(dark!.body).toMatch(/--dsh-aqua-glass-sticky-dark/)
  })

  it('clears the thumbnail tray behind the prompt image preview', () => {
    // The hover card portals to <body>, so the board's token scope never
    // reaches it and the fixed-height thumbnail box stayed pale blue around
    // the contained picture.
    const thumb = all.find(rule => rule.selector.includes("[data-single] > button") && rule.selector.includes('--dsh-hover-preview-fade'))
    expect(thumb).toBeDefined()
    expect(thumb!.body).toMatch(/background:\s*transparent/)
  })

  it('keeps the failure badge legible after the canvas clears', () => {
    const pill = all.find(rule => rule.selector.includes('failPill'))
    expect(pill).toBeDefined()
    expect(pill!.body).toMatch(/color:\s*var\(--dsw-alias-label-primary-foreground\)/)
  })
})

describe('the timeline dock above the composer', () => {
  const DOCK = all.filter(rule => rule.selector.includes('timeline-dock-bar'))

  it('gives the bar the card ring, corners and shadow', () => {
    const bar = all.find(rule => rule.selector === '[data-dsh-float] :global(.timeline-dock-bar)')
    expect(bar).toBeDefined()
    const body = bar!.body
    expect(body).toMatch(/border:\s*1px solid/)
    expect(body).toMatch(/border-radius:\s*24px/)
    expect(body).toMatch(/box-shadow:/)
  })

  it('re-points the fill to the card glass', () => {
    const body = DOCK.filter(rule => rule.selector.includes('::before')).map(rule => rule.body).join(' ')
    expect(body).toMatch(/var\(--dsh-aqua-glass-card-light\)/)
    expect(body).toMatch(/backdrop-filter:\s*blur\(/)
  })

  it('has a dark counterpart', () => {
    const body = DOCK.filter(rule => rule.selector.includes('data-ds-dark-theme')).map(rule => rule.body).join(' ')
    expect(body).toMatch(/var\(--dsh-aqua-glass-card-dark\)/)
    expect(body).toMatch(/border-color:/)
  })
})
