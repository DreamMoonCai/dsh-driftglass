// @vitest-environment jsdom
/**
 * The plugin manager is the third main panel. It uses the same floating card
 * recipe as the scheduled tasks page: the page root is the card. Its module
 * class is build-hashed, so the only stable hook is `data-plugin-panel` on
 * the root section — pin that seam and the card geometry here.
 *
 * The card clips, it does not scroll: the host's own page body already owns
 * `overflow-y: auto` and reserves its gutter through
 * `--plugin-page-scrollbar-width`, and a second scrollport on the card sits
 * BETWEEN that body and the sticky title bar.
 *
 * The title row is measured by the host and its parts are then pinned as
 * absolutely positioned boxes from those numbers, so this sheet may only
 * change how the row PAINTS — never its box model.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const aquaCss = readFileSync(resolve(process.cwd(), 'src/client/aqua.module.css'), 'utf8')

/** Declarations of the first rule whose selector starts with `selector`. */
function declarationsOf(selector: string): string {
  const start = aquaCss.indexOf(selector)
  if (start < 0) throw new Error(`missing rule: ${selector}`)
  const open = aquaCss.indexOf('{', start)
  const close = aquaCss.indexOf('}', open)
  return aquaCss.slice(open + 1, close)
}

function mount(): HTMLElement {
  document.documentElement.setAttribute('data-dsh-aqua', '')
  document.documentElement.setAttribute('data-dsh-float', '')
  document.head.innerHTML = `
    <style>section[data-plugin-panel] { border: 0; border-radius: 0; margin: 0; }</style>
    <style>${aquaCss}</style>`
  // The real markup: the title row lives inside the scrollable page body's
  // sticky bar (pageBody > pageBar > header), NOT directly under the section.
  // Pinning the real nesting is the point of this test — an earlier fixture
  // had the header as a direct child, so the flatten rule passed here while
  // the app still painted a detached header card.
  document.body.innerHTML = `
    <div data-dsh-frame>
      <div class="host_centerCol">
        <section data-plugin-panel>
          <div class="host_pageBody" data-plugin-body>
            <div class="host_pageBar" data-plugin-bar>
              <header class="host_pageHead" data-window-drag>
                <div class="host_pageHeading"><h1>Plugins</h1></div>
              </header>
            </div>
          </div>
        </section>
      </div>
    </div>`
  return document.querySelector('section[data-plugin-panel]')!
}

/** The "more" list is the one view whose header IS a direct child. */
function mountMore(): HTMLElement {
  mount()
  const section = document.querySelector('section[data-plugin-panel]')!
  section.innerHTML = `
    <header class="host_moreHead" data-window-drag><h1>More plugins</h1></header>`
  return section
}

afterEach(() => {
  document.head.innerHTML = ''
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('data-dsh-aqua')
  document.documentElement.removeAttribute('data-dsh-float')
  document.body.removeAttribute('data-ds-dark-theme')
})

describe('plugin manager page card', () => {
  it('targets the stable data-plugin-panel seam, not a hashed class', () => {
    const rule = declarationsOf('[data-dsh-float] section[data-plugin-panel] {')
    expect(rule).toMatch(/border-radius:\s*20px/)
    expect(rule).toMatch(/background:\s*var\(--dsh-aqua-glass-card-light\)/)
    expect(rule).toMatch(/backdrop-filter:\s*blur\(/)
  })

  it('floats with the scheduled tasks geometry', () => {
    const style = getComputedStyle(mount())
    expect(style.marginTop).toBe('8px')
    expect(style.marginRight).toBe('16px')
    expect(style.marginBottom).toBe('12px')
    expect(style.borderTopWidth).toBe('1px')
    expect(style.borderTopColor).toBe('rgba(19, 45, 83, 0.26)')
    expect(style.borderRadius).toBe('20px')
    expect(style.boxShadow).toContain('0 10px 34px')
  })

  it('clips instead of scrolling, so the page body stays the only scrollport', () => {
    const style = getComputedStyle(mount())
    expect(style.overflow).toBe('clip')
    // The host's page body is the scroller; it reserves the gutter itself.
    const rule = declarationsOf('[data-dsh-float] section[data-plugin-panel] {')
    expect(rule).not.toMatch(/overflow:\s*(auto|hidden)/)
    expect(rule).not.toMatch(/scrollbar-gutter/)
  })

  it('flattens the page title header onto the card', () => {
    const page = mount()
    const header = page.querySelector('header')!
    expect(header.className).toBe('host_pageHead')
    const style = getComputedStyle(header)
    expect(style.borderRadius).not.toBe('20px')
    expect(style.boxShadow).toBe('none')

    const rule = declarationsOf('[data-dsh-float] section[data-plugin-panel] header {')
    expect(rule).toMatch(/background:\s*transparent/)
    expect(rule).toMatch(/backdrop-filter:\s*none/)
  })

  it('clears the header border in dark mode too', () => {
    // The shared dark header rule would repaint the border on the flattened
    // title row unless the plugin-panel rule also answers the dark scheme.
    const rule = declarationsOf('[data-dsh-float] body[data-ds-dark-theme] section[data-plugin-panel] header {')
    expect(rule).toMatch(/border-color:\s*transparent/)
    mount()
    document.body.setAttribute('data-ds-dark-theme', '')
    const header = document.querySelector('section[data-plugin-panel] header')!
    expect(getComputedStyle(header).borderTopColor).toBe('rgba(0, 0, 0, 0)')
  })

  it('never touches the measured head box, because the host pins its parts from it', () => {
    const rule = declarationsOf('[data-dsh-float] section[data-plugin-panel] header {')
    // The host measures a clone of this row (appended to <body>, carrying only
    // the shared header recipe) and then pins the title, the intro and the
    // toolbar with absolute left/top/width from those numbers. Any box-model
    // declaration here moves the real row away from the one that was measured:
    // the intro is laid into a narrower box and breaks mid-phrase, and the
    // toolbar no longer fits on the row so the buttons wrap. Paints only.
    expect(rule).not.toMatch(/(^|[^-])margin/)
    expect(rule).not.toMatch(/(^|[^-])padding/)
    expect(rule).not.toMatch(/position\s*:/)
    expect(rule).not.toMatch(/\bwidth\s*:/)
    expect(rule).not.toMatch(/\bheight\s*:/)
  })

  it('flattens the "more" list header that sits directly under the section', () => {
    const header = mountMore().querySelector('header')!
    expect(header.className).toBe('host_moreHead')
    const style = getComputedStyle(header)
    expect(style.background).toBe('rgba(0, 0, 0, 0)')
    expect(style.boxShadow).toBe('none')
  })

  it('restores the top inset on the "more" head, the one head nobody measures', () => {
    // That head is a direct child of the section, so the host never pins its
    // parts and its box model is free — the shared header recipe's 10px top
    // would put the breadcrumb against the card's rim.
    const rule = declarationsOf('[data-dsh-float] section[data-plugin-panel] > header {')
    expect(rule).toMatch(/padding-top:\s*calc\(28px \+ var\(--dsh-frame-top-clearance/)
    // And the measured row must NOT pick this up: no descendant `header`.
    expect(aquaCss).not.toMatch(/section\[data-plugin-panel\]\s+header\s*\{[^}]*padding:/)
  })

  it('keeps the sticky title band clear while the list is at its top', () => {
    const rest = declarationsOf('[data-dsh-float] section[data-plugin-panel] [data-plugin-bar]::before {')
    expect(rest).toMatch(/background:\s*transparent/)
    expect(rest).toMatch(/backdrop-filter:\s*none/)
  })

  it('paints the scrolled band as the head card, inset to the page column', () => {
    const scrolled = declarationsOf(
      '[data-dsh-float] section[data-plugin-panel] [data-plugin-bar][data-scrolled]::before {'
    )
    // The host band is `inset: 0 0 auto` — the bar's FULL width, which is
    // wider than the column (the bar is stretched so its scrollbar reaches the
    // page edge). Left/right at the page inset plus a 960px cap and `margin:
    // auto` turn that slab into the same card the head has.
    expect(scrolled).toMatch(/left:\s*var\(--plugin-page-inset/)
    expect(scrolled).toMatch(/right:\s*var\(--plugin-page-inset/)
    expect(scrolled).toMatch(/max-width:\s*960px/)
    expect(scrolled).toMatch(/margin-inline:\s*auto/)
    expect(scrolled).toMatch(/border-radius:\s*20px/)
    expect(scrolled).toMatch(/box-sizing:\s*border-box/)
    expect(scrolled).toMatch(/background:\s*var\(--dsh-aqua-glass-sticky-light\)/)
    expect(scrolled).toMatch(/backdrop-filter:\s*blur\(calc\(var\(--dsh-aqua-blur, 14px\) \* 2\)\)/)

    const dark = declarationsOf(
      '[data-dsh-float] body[data-ds-dark-theme] section[data-plugin-panel] [data-plugin-bar][data-scrolled]::before {'
    )
    expect(dark).toMatch(/background:\s*var\(--dsh-aqua-glass-sticky-dark\)/)

    const tokens = declarationsOf('[data-dsh-aqua] {')
    expect(tokens).toMatch(/--dsh-aqua-glass-sticky-light:/)
    expect(tokens).toMatch(/--dsh-aqua-glass-sticky-dark:/)
  })

  it('drops the bar hairline the card edge already draws', () => {
    const rule = declarationsOf(
      '[data-dsh-float] section[data-plugin-panel] [data-plugin-bar][data-natural]::after {'
    )
    // Ties the host's `.pageBar[data-natural][data-compact]::after` on
    // specificity, and the component sheet loads after this one.
    expect(rule).toMatch(/content:\s*none\s*!important/)
    expect(rule).toMatch(/border-bottom-width:\s*0\s*!important/)
  })

  it('stops the pinned head parts re-wrapping inside their measured boxes', () => {
    // The host pins title/intro/toolbar absolutely and rewrites their width
    // inline from what a <body>-level clone measured. That width is a sub-pixel
    // short of the line on a real profile, so the intro dropped its last glyph
    // onto a second line (39.8px box instead of 20px) and the orphan hung over
    // the tab strip once the bar scrolled. Absolute boxes size nothing, so the
    // content may simply stay on one line.
    const parts = declarationsOf(
      '[data-dsh-float] section[data-plugin-panel] [data-plugin-bar][data-natural] [data-plugin-header-part] {'
    )
    expect(parts).toMatch(/white-space:\s*nowrap/)

    const toolbar = declarationsOf(
      '[data-dsh-float] section[data-plugin-panel] [data-plugin-bar][data-natural] [data-plugin-header-part=\'toolbar\'] {'
    )
    expect(toolbar).toMatch(/flex-wrap:\s*nowrap/)

    // A shrunk flex child breaks its own label instead — the buttons keep size.
    const kids = declarationsOf(
      '[data-dsh-float] section[data-plugin-panel] [data-plugin-bar][data-natural] [data-plugin-header-part=\'toolbar\'] > * {'
    )
    expect(kids).toMatch(/flex:\s*none/)
  })

  it('leaves the measuring clone alone so the host measures the stock layout', () => {
    // The clone carries `data-measuring` and NO `data-natural`; the first paint
    // has neither. Gating the nowrap on `[data-natural]` keeps both.
    const at = aquaCss.indexOf('[data-plugin-header-part]')
    const rule = aquaCss.slice(aquaCss.lastIndexOf('/*', at), at)
    expect(rule).not.toContain('data-measuring')
  })

  it('switches the card to the dark glass fill', () => {
    const page = mount()
    document.body.setAttribute('data-ds-dark-theme', '')
    const style = getComputedStyle(page)
    expect(style.borderTopColor).toBe('rgba(148, 180, 220, 0.32)')
    expect(declarationsOf('[data-dsh-float] body[data-ds-dark-theme] section[data-plugin-panel] {'))
      .toMatch(/background:\s*var\(--dsh-aqua-glass-card-dark\)/)
  })

  it('leaves the stock page alone when the theme is off', () => {
    const page = mount()
    document.documentElement.removeAttribute('data-dsh-aqua')
    document.documentElement.removeAttribute('data-dsh-float')
    const style = getComputedStyle(page)
    expect(style.borderTopWidth).toBe('0px')
    expect(style.borderRadius).not.toBe('20px')
    expect(style.marginTop).toBe('0px')
  })
})
