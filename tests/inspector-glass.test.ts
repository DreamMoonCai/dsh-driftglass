// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { INSPECTOR_FRAME, inspectorFrameRules, inspectorSheet, startInspectorGlass } from '../src/client/inspector-glass.ts'

const css = readFileSync(resolve(process.cwd(), 'src/client/aqua.module.css'), 'utf8')
const layer = readFileSync(resolve(process.cwd(), 'src/client/theme-layer.ts'), 'utf8')

function ruleBody(selector: string): string {
  const at = css.indexOf(selector)
  expect(at, `missing rule: ${selector}`).toBeGreaterThan(-1)
  return css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at))
}

const disposers: Array<() => void> = []
afterEach(() => { for (const dispose of disposers.splice(0)) dispose(); document.body.innerHTML = '' })

function mountFrame(): HTMLIFrameElement {
  const frame = document.createElement('iframe')
  frame.setAttribute('data-inspector-devtools', '')
  document.body.appendChild(frame)
  return frame
}

function useDoc(frame: HTMLIFrameElement): Document {
  const doc = frame.contentDocument!
  doc.open()
  doc.write('<!DOCTYPE html><html><head></head><body></body></html>')
  doc.close()
  return doc
}

describe('the DevTools iframe inside the inspector panel', () => {
  it('paints no surface in the frame, so only the card behind shows', () => {
    for (const dark of [false, true]) {
      const sheet = inspectorSheet(dark)
      for (const token of [
        '--sys-color-cdt-base-container', '--sys-color-cdt-base', '--sys-color-base',
        '--sys-color-surface', '--color-background', '--app-color-toolbar-background',
      ]) {
        expect(sheet).toContain(token + ': transparent !important;')
      }
      // The board root is the panel's own glass and must not paint a wash over it.
      expect(sheet).toContain('.root-view { background-color: transparent !important; }')
    }
  })

  it('makes the frame document transparent and follows the app scheme', () => {
    let scheme: 'light' | 'dark' = 'dark'
    const handle = startInspectorGlass(() => scheme)
    disposers.push(handle.dispose)
    const frame = mountFrame()
    const doc = useDoc(frame)
    // A late scan picks the frame up and paints it dark.
    window.dispatchEvent(new Event('resize'))
    handle.refresh()
    expect(doc.documentElement.getAttribute('data-dsh-aqua-inspector')).toBe('dark')
    expect(doc.documentElement.classList.contains('theme-with-dark-background')).toBe(true)
    const style = doc.querySelector('style[data-dsh-aqua-inspector-style]')
    expect(style?.textContent).toContain('background: transparent')
    scheme = 'light'
    handle.refresh()
    expect(doc.documentElement.getAttribute('data-dsh-aqua-inspector')).toBe('light')
    expect(doc.documentElement.classList.contains('theme-with-dark-background')).toBe(false)
  })

  it('keeps the main tab strip inside the single card', () => {
    // The tab strip and the panel below are ONE card: the strip is transparent
    // and separated only by a hairline, not an outlined second card.
    for (const dark of [false, true]) {
      const rules = inspectorFrameRules(dark)
      expect(rules).toContain(':host(.main-tabbed-pane) .tabbed-pane-header')
      const strip = /:host\(\.main-tabbed-pane\) \.tabbed-pane-header \{([^}]*)\}/.exec(rules)
      expect(strip).not.toBeNull()
      expect(strip![1]).toContain('background: transparent')
      expect(strip![1]).toMatch(/border-bottom: 1px solid color-mix\(/)
      expect(strip![1]).not.toContain('border-radius: 12px')
      expect(rules).toContain('.tabbed-pane-header-tab')
    }
  })

  it('styles shadow roots opened inside the frame', () => {
    let scheme: 'light' | 'dark' = 'dark'
    const handle = startInspectorGlass(() => scheme)
    disposers.push(handle.dispose)
    const frame = mountFrame()
    const doc = useDoc(frame)
    handle.refresh()
    const host = doc.createElement('div')
    host.className = 'main-tabbed-pane'
    doc.body.appendChild(host)
    const shadow = host.attachShadow({ mode: 'open' })
    const header = doc.createElement('div')
    header.className = 'tabbed-pane-header'
    shadow.appendChild(header)
    expect(
      shadow.querySelector('style') === null &&
      (shadow.adoptedStyleSheets === undefined || shadow.adoptedStyleSheets.length === 0),
    ).toBe(true)
    // The patched attachShadow sweeps on the next tick.
    return new Promise<void>((done) => {
      setTimeout(() => {
        const adopted = shadow.adoptedStyleSheets ?? []
        const text = adopted.length > 0 ? 'adopted' : (shadow.querySelector('style')?.textContent ?? '')
        expect(text).not.toBe('')
        done()
      }, 20)
    })
  })

  it('is mounted and disposed by the layer', () => {
    expect(layer).toContain('startInspectorGlass()')
    expect(layer).toContain('this.inspectorGlass?.dispose()')
    expect(layer).toContain('this.inspectorGlass?.refresh()')
  })
})

describe('the DevTools palette', () => {
  it('maps text, accent and state colours onto the passed theme palette', () => {
    const palette = {
      primary: '#3A1518', secondary: '#5a3a3a', tertiary: '#806060',
      accent: '#FF9E8F', edge: '#B3261E', scrollbar: '#aa4444', scrollbarHover: '#cc6666', glass: '#22262F',
    }
    const sheet = inspectorSheet(true, palette)
    expect(sheet).toContain('--sys-color-on-surface: #3A1518 !important;')
    expect(sheet).toContain('--sys-color-primary: #FF9E8F !important;')
    expect(sheet).toContain('--sys-color-primary-bright: #FF9E8F !important;')
    expect(sheet).toContain('--sys-color-tonal-container: color-mix(in srgb, #FF9E8F 28%, transparent) !important;')
    expect(sheet).toContain('--dsh-aqua-inspector-edge: #B3261E !important;')
    expect(sheet).toContain('--dsh-aqua-inspector-thumb: #aa4444 !important;')
  })

  it('keeps a neutral fallback when the page tokens are unavailable', () => {
    const sheet = inspectorSheet(false)
    expect(sheet).toContain('--sys-color-primary: #3F76D8 !important;')
  })

  it('gives floating dialogs and the settings window a filled glass plate', () => {
    const sheet = inspectorSheet(true, {
      primary: '#3A1518', secondary: '#5a3a3a', tertiary: '#806060',
      accent: '#FF9E8F', edge: '#B3261E', scrollbar: '#aa4444', scrollbarHover: '#cc6666', glass: '#22262F',
    })
    expect(sheet).toContain('--dsh-aqua-inspector-plate: color-mix(in srgb, #22262F 84%, transparent) !important;')
    expect(sheet).toContain('--dsh-aqua-inspector-raised: color-mix(in srgb, #22262F 90%, transparent) !important;')
    expect(sheet).toContain('.settings-window-main')
    expect(sheet).toContain('devtools-dialog #content')
    expect(sheet).toContain('backdrop-filter: blur(var(--dsh-aqua-inspector-blur, 16px))')
    expect(sheet).toMatch(/--color-background-elevation-1: color-mix/)
    // Not a black slab: the plate is the theme's glass, not a fixed dark gray.
    expect(sheet).not.toMatch(/--dsh-aqua-inspector-plate: color-mix\(in srgb, #FF9E8F/)
  })

  it('themes the settings sidebar and keeps its selected label readable', () => {
    const sheet = inspectorSheet(true, {
      primary: '#EAF2FC', secondary: '#afc3dc', tertiary: '#8399b5',
      accent: '#FF9E8F', edge: '#955', scrollbar: '#aaa', scrollbarHover: '#bbb', glass: '#22262F',
    })
    expect(sheet).toContain('--app-color-navigation-drawer-background-selected: color-mix(in srgb, #FF9E8F 28%, transparent) !important;')
    expect(sheet).toContain('--app-color-navigation-drawer-label-selected: #EAF2FC !important;')
    expect(sheet).toContain('--icon-gap-toolbar: color-mix(in srgb, #EAF2FC 16%, transparent) !important;')
    expect(sheet).toContain('.suggestions > li.selected')
  })

  it('keeps native select popups on the dark plate with readable ink', () => {
    const rules = inspectorFrameRules(true)
    expect(rules).toContain('select {')
    expect(rules).toContain('color-scheme: dark;')
    expect(rules).toContain('select option')
    expect(rules).toContain('background-color: var(--dsh-aqua-inspector-raised')
    expect(rules).toContain('color: var(--sys-color-on-surface) !important;')
  })

  it('gives the DevTools drop-down list its own plate so console text cannot show through it', () => {
    // The Console context picker is a shadow-root `.item-list` of `div.item`
    // rows. Its fill reads `--sys-color-cdt-base-container`, which the surface
    // table turns transparent; the list then floats over the console and the
    // log text shows through it, overlapping the rows.
    for (const dark of [false, true]) {
      const rules = inspectorFrameRules(dark)
      expect(rules).toContain('.item-list {')
      expect(rules).toContain('background-color: var(--dsh-aqua-inspector-raised, rgb(34 38 47)) !important;')
      expect(rules).toContain('backdrop-filter: blur(var(--dsh-aqua-inspector-blur, 16px));')
      expect(rules).toContain('.item-list .item {')
      expect(rules).toContain('color: var(--sys-color-on-surface) !important;')
      expect(rules).toContain('.item-list .item.highlighted {')
      expect(rules).toContain('background-color: var(--sys-color-state-hover-on-subtle) !important;')
      expect(rules).toContain('.item-list .item.disabled {')
    }
  })

  it('paints the frame scrollbar from the theme thumb colour', () => {
    const rules = inspectorFrameRules(true)
    expect(rules).toContain('::-webkit-scrollbar-thumb')
    expect(rules).toContain('var(--dsh-aqua-inspector-thumb,')
    expect(rules).toContain('::-webkit-scrollbar-thumb:hover')
    expect(rules).toContain('::-webkit-scrollbar-track, ::-webkit-scrollbar-corner { background: transparent; }')
  })
})

describe('the inspector bottom panel', () => {
  it('clears the panel box so its two cards sit on the glass', () => {
    const body = ruleBody('[data-dsh-float] section[data-inspector-panel] {')
    expect(body).toContain('background: transparent')
    expect(body).toContain('box-shadow: none')
    expect(body).toContain('--dsw-alias-bg-base: transparent')
    expect(body).toMatch(/backdrop-filter:\s*none/)
  })

  it('gives the plugin tab row its own card', () => {
    const body = ruleBody('[data-dsh-float] section[data-inspector-panel] > header {')
    expect(body).toMatch(/background:\s*var\(--dsh-aqua-glass-card-light\)/)
    expect(body).toContain('border-radius: 16px')
    expect(body).toMatch(/backdrop-filter:\s*blur\(/)
    expect(css).toContain('body[data-ds-dark-theme] section[data-inspector-panel] > header {')
  })

  it('makes the DevTools tab strip and its content one card', () => {
    const body = ruleBody("[data-dsh-float] section[data-inspector-panel] [role='tabpanel']:has(> iframe[data-inspector-devtools]) {")
    expect(body).toMatch(/background:\s*var\(--dsh-aqua-glass-card-light\)/)
    expect(body).toContain('border-radius: 20px')
    expect(body).toContain('overflow: hidden')
    expect(css).toContain("body[data-ds-dark-theme] section[data-inspector-panel] [role='tabpanel']:has(> iframe[data-inspector-devtools]) {")
  })

  it('clears the shell bottom row behind the panel', () => {
    const at = css.indexOf('[data-shell-bottom]:has([data-inspector-panel])')
    expect(at).toBeGreaterThan(-1)
    const body = css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at))
    expect(body).toContain('background: transparent')
  })
})
