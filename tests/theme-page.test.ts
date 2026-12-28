// @vitest-environment jsdom
/**
 * The theme's own page, and the edge-fade switch.
 *
 * The knobs used to live only in Settings → General, which meant the theme had no
 * surface of its own in the app. They now sit on a page reached from the left
 * rail's panel list, split into four pages behind a head card.
 *
 * The mechanics are the host's: `sidebar.panellist` is a root-scoped LIST (one
 * icon row per entry, carrying `id` / `order` / `label`), and `main` is a
 * root-scoped KEYED slot whose key is the panel id the rail selects. Two
 * registrations under ONE key are what makes the icon open the page, and neither
 * half navigates on its own — there is no `selectPanel` call in this plugin.
 *
 * The edge bands are two 13px frosted strips pinned to the viewport. They are DOM
 * nodes, not CSS, so the switch has to mount and drop them at runtime rather than
 * rely on a selector.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const entry = readFileSync(resolve(process.cwd(), 'src/client/index.ts'), 'utf8')
const layer = readFileSync(resolve(process.cwd(), 'src/client/theme-layer.ts'), 'utf8')
const store = readFileSync(resolve(process.cwd(), 'src/client/settings-store.ts'), 'utf8')
const page = readFileSync(resolve(process.cwd(), 'src/client/panel-page.tsx'), 'utf8')
const sections = readFileSync(resolve(process.cwd(), 'src/client/sections.tsx'), 'utf8')
const contract = readFileSync(resolve(process.cwd(), 'src/slot-contract.d.ts'), 'utf8')
const locales = readFileSync(resolve(process.cwd(), 'src/client/locales.ts'), 'utf8')

/** Strip comments: they quote selectors and API shapes and trip naive scans. */
function bare(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
}

describe('the theme has its own page', () => {
  const code = bare(entry)

  it('puts an icon in the rail panel list', () => {
    expect(code).toContain("ctx.slots.inject('sidebar.panellist'")
    expect(code).toContain("name: 'sidebar.panellist'")
  })

  it('registers the page under the same key, so the icon opens it', () => {
    // Two registrations, one key. Different keys would give an icon that swaps in
    // a page that was never registered.
    expect(code).toContain("name: 'main'")
    expect(code).toMatch(/const PANEL_ID = 'aqua'/)
    const ids = [...code.matchAll(/id: PANEL_ID|key: PANEL_ID/g)].map(m => m[0])
    expect(ids.length).toBeGreaterThanOrEqual(2)
  })

  it('never navigates itself', () => {
    // The host owns panel selection; a `selectPanel` call here would fight the
    // rail's own state and could not be undone by pressing Back.
    expect(code).not.toContain('selectPanel')
  })

  it('keeps the four pages in the page module, not in the shell', () => {
    // The shell owns the head card and the tab strip; each page renders one
    // group of knobs. A regression that puts the knobs back in the shell would
    // make the tab strip meaningless.
    const shell = bare(page)
    expect(shell).toContain('MaterialPage')
    expect(shell).toContain('BackgroundPage')
    expect(shell).toContain('AmbientPage')
    expect(shell).toContain('HoverPage')
    expect(shell).not.toMatch(/setBlur|setFrost|setFluidHue\(/)
    // …and the pages do carry the setters.
    const body = bare(sections)
    expect(body).toContain('setMenuOpacity')
    expect(body).toContain('setBgBrightness')
  })

  it('takes the rail label from the dictionary', () => {
    // A pinned literal would stay Chinese in English.
    expect(code).toContain("panelLabel('aqua.title')")
    expect(code).toContain('ctx.locale.bind(NS)')
  })

  it('draws its own glyph instead of importing the host primitives', () => {
    // `@deepseek-ai/dsh-client-ui-primitives` is the host's package and is not a
    // dependency here, so importing it resolves in the monorepo and breaks in a
    // bare `npm i` of the tarball.
    const body = bare(page)
    expect(body).toContain('<svg')
    expect(body).not.toContain('dsh-client-ui-primitives')
  })

  it('declares the host slots the published bundle does not type', () => {
    // `dsh-client-ui-layout` ships runtime JS only, so `SlotMap` knows `root`
    // alone and a `main` registration would not type-check.
    expect(contract).toContain("'sidebar.panellist'")
    expect(contract).toMatch(/main: \{ kind: 'keyed'; scope: 'root' \}/)
  })

  it('augments the slots module rather than shadowing it', () => {
    // A shadowing re-declaration drops the whole real module surface; the bare
    // `import type` is the only thing that makes this merge.
    expect(contract).toContain("import type {} from '@deepseek-ai/dsh-client-ui-slots'")
    expect(contract).toContain('export {}')
  })

  it('replaces only the host font-size row in the General section', () => {
    // The knobs moved to the page; keeping both would give two live copies of the
    // same state. The one thing that still has to reach General is its own 字号大小
    // row: it is shadowed with the host's id and a lower priority so the reader
    // sees the takeover notice where the host control used to be.
    expect(code).toContain("name: 'settings.general.item'")
    expect(code).toContain("id: 'font-size'")
    expect(code).toContain('priority: -10')
  })
})

describe('the head card', () => {
  const shell = bare(page)

  it('carries the title, the current page subtitle and the master switch', () => {
    expect(shell).toContain("t('aqua.title')")
    expect(shell).toContain('t(page.subtitle)')
    expect(shell).toContain('setEnabled(!enabled)')
    expect(shell).toContain('role="switch"')
  })

  it('declares one subtitle per page', () => {
    // The subtitle is the reason the tab strip exists: it says what the page
    // below it does, so a page without one would read as a bare column of knobs.
    for (const key of ['aqua.subMaterial', 'aqua.subBackground', 'aqua.subAmbient', 'aqua.subHover']) {
      expect(shell).toContain(key)
      expect(locales).toContain(`'${key}'`)
    }
  })
})

describe('the appearance picker owns no state of its own', () => {
  it('writes through the theme service, not a private flag', () => {
    // The brief is explicit: this row is the same switch as Settings →
    // Appearance. A private copy would drift the moment either surface moved.
    expect(bare(sections)).toContain('setPreference(option.id)')
    expect(bare(layer)).toContain('this.ctx.theme.setTheme(value)')
    expect(bare(layer)).toContain('this.ctx.theme.getTheme().preference')
  })

  it('surfaces the preference in the store so the page can mark the active cell', () => {
    expect(bare(store)).toContain('preference: \'light\' | \'dark\' | \'system\'')
    expect(bare(entry)).toContain('preference: layer.getPreference()')
  })
})

describe('background brightness is kept per scheme and per source', () => {
  it('stores one value per scheme and migrates the old shared key', () => {
    // The knob used to share one number and flip its half-range with the
    // resolved scheme, so tuning light also moved dark.
    expect(bare(layer)).toContain('bgBrightness: Record<BackdropSource, Record<AquaScheme, number>>')
    expect(bare(layer)).toContain('dsh.ui-aqua.bgBrightnessLight')
    expect(bare(layer)).toContain('dsh.ui-aqua.bgBrightnessDark')
    expect(bare(layer)).toContain('LEGACY_BG_BRIGHTNESS_KEY')
  })

  it('keeps a pair of its own for each of the three backdrops', () => {
    // Three different pictures: a dim that reads well over the fluid board flattens
    // a photograph, and a bright wash that helps a pale image blows the water out.
    expect(bare(layer)).toContain('dsh.ui-aqua.bgBrightnessImageLight')
    expect(bare(layer)).toContain('dsh.ui-aqua.bgBrightnessVideoDark')
    // The one-pair era's slots seed the source that has none of its own.
    expect(bare(layer)).toContain("if (source !== 'fluid')")
  })

  it('reads the resolved scheme and source slot when painting', () => {
    expect(bare(layer)).toMatch(/this\.settings\.bgBrightness\[this\.backdrop\(\)\]\[dark \? 'dark' : 'light'\]/)
  })

  it('writes the scheme the knob belongs to', () => {
    // The knob lives inside the scheme's own wallpaper block, so the write
    // names the scheme that block is about.
    expect(bare(sections)).toContain('setBgBrightness(next, scheme)')
  })
})

describe('the edge-fade switch', () => {
  const code = bare(layer)

  it('defaults to on, so an upgrade keeps the shipped look', () => {
    expect(code).toContain('edgeFade: true')
  })

  it('persists under its own key', () => {
    expect(code).toContain("const EDGE_FADE_KEY = 'dsh.ui-aqua.edgeFade'")
    expect(code).toContain('function readEdgeFade')
    expect(code).toContain('function writeEdgeFade')
  })

  it('mounts and drops the bands from one helper', () => {
    // DOM nodes rather than CSS: a flip has to add or remove them, and both the
    // mount path and a live flip go through the same call.
    expect(code).toMatch(/private syncEdgeFade\(\): void \{[\s\S]{0,200}ensurePageFades\(\)[\s\S]{0,120}removePageFades\(\)/)
  })

  it('is reachable from a live flip, not only from a remount', () => {
    const apply = code.slice(code.indexOf('private applySettings'))
    expect(apply.slice(0, 4000)).toContain('this.syncEdgeFade()')
  })

  it('follows the master switch and the storage event', () => {
    expect(code).toContain('key === EDGE_FADE_KEY')
    // Both flags gate the mount: an off master must not leave the bands behind.
    expect(code).toMatch(/this\.enabled && this\.settings\.edgeFade/)
  })

  it('is mirrored into the page store and written back through the layer', () => {
    expect(bare(store)).toContain('edgeFade: boolean')
    expect(bare(entry)).toContain('edgeFade: s.edgeFade')
    expect(bare(entry)).toContain('layer.setEdgeFade(edgeFade)')
  })

  it('has a toggle on the hover page and copy for it', () => {
    expect(bare(sections)).toContain("setEdgeFade")
    expect(locales).toContain("'aqua.edgeFade'")
  })
})

describe('the removed mode switch', () => {
  it('leaves no compatibility mode behind', () => {
    // The mode picker and everything behind it (the compat token layer, the
    // data-dsh-compat rules) were removed rather than hidden: two code paths
    // that both claim to render the skin is how they drift.
    for (const source of [bare(layer), bare(store), bare(entry), bare(sections), bare(page)]) {
      expect(source).not.toContain("'compat'")
      expect(source).not.toContain('COMPAT_')
      expect(source).not.toContain('setMode')
    }
    expect(locales).not.toContain('modeCompat')
  })

  it('always sets the floating-layout attribute it replaced', () => {
    // `data-dsh-float` used to be the mica half of the pair; every layout rule in
    // the sheet is gated on it, so it is now unconditional.
    expect(bare(layer)).toContain("document.documentElement.setAttribute('data-dsh-float', '')")
    expect(bare(layer)).not.toContain('data-dsh-compat')
  })
})
