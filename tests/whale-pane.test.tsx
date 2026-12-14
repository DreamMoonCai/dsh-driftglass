// @vitest-environment jsdom
/**
 * The whale's own pane.
 *
 * The host has a right sidebar, but it belongs to the workbench: a plugin page
 * cannot put its own panel there. This is the page's equivalent — a pane a card
 * opens, which slides in from the right edge, closes on Escape, and gives way to
 * the content column on a narrow window the way the host's columns do.
 *
 * The interesting part is that the pane is a COLUMN OF THE PAGE, not a child of
 * the card that opens it. That is what makes the narrow-window rule possible:
 * hide the content column, keep the pane.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AquaPanelPage } from '../src/client/panel-page.tsx'
import { zh } from '../src/client/locales.ts'

const css = readFileSync(resolve(process.cwd(), 'src/client/page.module.css'), 'utf8')
const page = readFileSync(resolve(process.cwd(), 'src/client/panel-page.tsx'), 'utf8')
const sheet = readFileSync(resolve(process.cwd(), 'src/client/side-sheet.tsx'), 'utf8')

/** One rule body, comments stripped, parsed as a rule list. */
function bodyOf(selector: string): string {
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, '')
  let depth = 0
  let start = -1
  const rules: Array<{ selector: string; body: string }> = []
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
        rules.push({ selector: head.slice(open + 1).trim(), body: flat.slice(start + 1, index) })
        start = -1
      }
    }
  }
  const match = rules.find(rule => rule.selector === selector)
  if (match === undefined) throw new Error(`no rule for ${selector}`)
  return match.body
}

/** jsdom has no canvas 2D context, so the samples' engines bail out safely. */
beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1400 })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  // The page restores its tab, its pane and its width from storage.
  localStorage.clear()
})

function state() {
  return {
    enabled: true,
    blur: 20,
    frost: 7,
    fluidHue: { light: 320, dark: 320 },
    fluidDepth: { light: 25, dark: 25 },
    bgBrightness: { light: 50, dark: 50 },
    dark: false,
    preference: 'system',
    background: 'fluid',
    wallpapers: {
      light: { image: '', blur: 0, frost: 0, videoBlur: 6, videoBrightness: 45 },
      dark: { image: '', blur: 0, frost: 0, videoBlur: 6, videoBrightness: 45 },
    },
    whale: true,
    whaleInk: 'scheme',
    whaleInkLight: '#3f5a7d',
    whaleInkDark: '#dceeff',
    critters: true, mesh: true, spotlight: true, press: true, edgeFade: true,
    tuning: {
      critters: { mode: 'scheme', colour: { light: '#5b86c4', dark: '#96c4ff' }, scale: { light: 1, dark: 1 }, density: { light: 1, dark: 1 } },
      mesh: { mode: 'scheme', colour: { light: '#3c64a0', dark: '#96c4ff' }, scale: { light: 1, dark: 1 }, density: { light: 1, dark: 1 } },
      spotlight: { mode: 'scheme', colour: { light: '#ffffff', dark: '#ffffff' }, scale: { light: 1, dark: 1 }, density: { light: 1, dark: 1 } },
    press: { mode: 'scheme', colour: { light: '#ffffff', dark: '#ffffff' }, scale: { light: 1, dark: 1 }, density: { light: 1, dark: 1 } },
    },
    fonts: { text: 'theme', code: 'theme', terminal: 'theme' },
    fontSizes: { text: 14, code: 11, terminal: 13 },
    typography: {
      weight: {
        body: { light: 400, dark: 400 },
        heading: { light: 600, dark: 600 },
        hint: { light: 400, dark: 400 },
      },
      hintOpacity: { light: 80, dark: 80 },
    },
    text: {
      hintFamily: '',
      scopes: { code: { weight: 0, light: '', dark: '', opacity: 0 }, terminal: { weight: 0, light: '', dark: '', opacity: 0 } },
      regions: {
        sidebar: { body: 0, heading: 0, roles: {
            heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
            hint: { mode: 'inherit', light: '', dark: '' },
            caption: { mode: 'inherit', light: '', dark: '' },
          } },
        rightbar: { body: 0, heading: 0, roles: {
            heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
            hint: { mode: 'inherit', light: '', dark: '' },
            caption: { mode: 'inherit', light: '', dark: '' },
          } },
        composer: { body: 0, heading: 0, roles: {
            heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
            hint: { mode: 'inherit', light: '', dark: '' },
            caption: { mode: 'inherit', light: '', dark: '' },
          } },
        header: { body: 0, heading: 0, roles: {
            heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
            hint: { mode: 'inherit', light: '', dark: '' },
            caption: { mode: 'inherit', light: '', dark: '' },
          } },
        env: { body: 0, heading: 0, roles: {
            heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
            hint: { mode: 'inherit', light: '', dark: '' },
            caption: { mode: 'inherit', light: '', dark: '' },
          } },
      },
      lineHeight: 1.5,
      layers: {
        window: {
          heading: { mode: 'preset', light: '', dark: '' },
          body: { mode: 'preset', light: '', dark: '' },
          hint: { mode: 'preset', light: '', dark: '' },
          caption: { mode: 'preset', light: '', dark: '' },
        },
        session: {
          heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
          hint: { mode: 'inherit', light: '', dark: '' },
          caption: { mode: 'inherit', light: '', dark: '' },
        },
        sidebar: {
          heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
          hint: { mode: 'inherit', light: '', dark: '' },
          caption: { mode: 'inherit', light: '', dark: '' },
        },
        rightbar: {
          heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
          hint: { mode: 'inherit', light: '', dark: '' },
          caption: { mode: 'inherit', light: '', dark: '' },
        },
      },
    },
    theme: { preset: '', channels: { ink: false, glass: false, fluid: false, glow: false, critters: false, mesh: false }, regions: { sidebar: true, rightbar: true, composer: true, header: true, env: true } },
    library: { images: [], videos: [] },
    submenuHold: true,
    regions: {
      sidebar: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      rightbar: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      composer: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      header: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      env: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
    },
  }
}

function renderPage(overrides: Record<string, unknown> = {}) {
  const store = { ...state(), ...overrides }
  const setters = {
    setWhaleInk: vi.fn(),
    setWhaleInkColour: vi.fn(),
    setWhale: vi.fn(),
  }
  const noop = () => {}
  render(<AquaPanelPage {...({
    t: (key: keyof typeof zh) => zh[key],
    useStore: (select: (s: typeof store) => unknown) => select(store),
    ...setters,
    setEnabled: noop, setBlur: noop, setFrost: noop, setFluidHue: noop, setFluidDepth: noop,
    setBgBrightness: noop, setPreference: noop, setBackground: noop, setWallpaper: noop,
    setCritters: noop, setMesh: noop, setSpotlight: noop, setPress: noop, setEdgeFade: noop,
    setWallpaperBlur: noop, setWallpaperFrost: noop, setVideoBlur: noop, setVideoBrightness: noop,
    setEffectMode: noop, setEffectColour: noop, setEffectScale: noop, setEffectDensity: noop,
  } as unknown as React.ComponentProps<typeof AquaPanelPage>)} />)
  fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabAmbient'] }))
  return setters
}

/** Open the pane from the whale card's arrow. */
function openPane() {
  fireEvent.click(screen.getByRole('button', { name: zh['aqua.whalePaneOpen'] }))
}

describe('the whale card opens a pane', () => {
  it('gives each decoration that has tunables its own arrow', () => {
    renderPage()
    expect(screen.getByRole('button', { name: zh['aqua.whalePaneOpen'] })).toBeTruthy()
    expect(screen.getByRole('button', { name: zh['aqua.crittersPaneOpen'] })).toBeTruthy()
    expect(screen.getByRole('button', { name: zh['aqua.meshPaneOpen'] })).toBeTruthy()
    // Three on the ambient page; the press card has nothing to tune.
    expect(screen.getAllByRole('button', { name: /打开/ })).toHaveLength(3)
  })

  it('shows nothing until the arrow is pressed', () => {
    renderPage()
    expect(screen.queryByRole('complementary')).toBeNull()
  })

  it('slides in on the press, with the whale flat on the pane', () => {
    renderPage()
    openPane()
    const pane = screen.getByRole('complementary')
    expect(pane.getAttribute('data-phase')).toBe('opening')
    // The card comes with it, so the pane opens on the thing it is about — but
    // flat on the pane surface, not wrapped in a second card: the pane IS the
    // card, and a box inside it drew an outline inside an outline.
    expect(pane.textContent).toContain(zh['aqua.whale'])
    // No nested card: the separator carries the same label text, so name the
    // element, not just the label.
    expect(pane.querySelector('section[data-dsh-theme-card][aria-label="' + zh['aqua.whale'] + '"]')).toBeNull()
    // …and no second switch: the card the pane came from already has one.
    expect(pane.querySelector('[role="switch"]')).toBeNull()
    // The resize column is part of the shell, on the pane's left edge.
    expect(pane.querySelector('[role="separator"]')).toBeTruthy()
  })

  it('settles into the open phase on a later frame', async () => {
    renderPage()
    openPane()
    // Two rAFs: the first commits the opening width, the second animates away from
    // it. A single frame can land inside the same style recalculation and produce
    // no animation at all.
    await act(async () => {
      await new Promise(resolve => { requestAnimationFrame(() => { requestAnimationFrame(resolve) }) })
    })
    expect(screen.getByRole('complementary').getAttribute('data-phase')).toBe('open')
  })

  it('swaps to another pane without folding the lane closed first', async () => {
    renderPage()
    openPane()
    await act(async () => {
      await new Promise(resolve => { requestAnimationFrame(() => { requestAnimationFrame(resolve) }) })
    })
    expect(screen.getByRole('complementary').getAttribute('data-phase')).toBe('open')
    // Opening a second pane from the same open state replaces the body while
    // the lane stays at its open width. Letting the old lane close and the new
    // one open again would bounce the content column back to the centre.
    fireEvent.click(screen.getByRole('button', { name: zh['aqua.crittersPaneOpen'] }))
    const panes = screen.getAllByRole('complementary')
    expect(panes).toHaveLength(1)
    expect(panes[0].getAttribute('data-phase')).toBe('open')
    expect(panes[0].textContent).toContain(zh['aqua.critters'])
  })

  it('closes on Escape', async () => {
    renderPage()
    openPane()
    // Two frames for the entrance, then the pane is settled.
    await act(async () => {
      await new Promise(resolve => { requestAnimationFrame(() => { requestAnimationFrame(resolve) }) })
    })
    fireEvent.keyDown(window, { key: 'Escape' })
    // The exit animation keeps it mounted for its own duration.
    expect(screen.getByRole('complementary').getAttribute('data-phase')).toBe('closing')
    // The exit timer is the transition plus one frame of slack, so wait past it.
    await act(async () => { await new Promise(resolve => { setTimeout(resolve, 340) }) })
    expect(screen.queryByRole('complementary')).toBeNull()
  })
})

describe('the pane holds the whale customizations', () => {
  it('offers the ink mode as two cards with descriptions', () => {
    // The same two-card picker the backdrop source uses: a mode is a choice
    // between two things, and a pair of bare labels cannot say what either does.
    const { setWhaleInk } = renderPage()
    openPane()
    const card = screen.getByRole('complementary')
    expect(card.textContent).toContain(zh['aqua.whaleInkSchemeDesc'])
    expect(card.textContent).toContain(zh['aqua.whaleInkCustomDesc'])
    fireEvent.click(screen.getByRole('button', { name: new RegExp(zh['aqua.whaleInkCustom']) }))
    expect(setWhaleInk).toHaveBeenCalledWith('custom')
  })

  it('keeps the colour row on screen, because every colour has a follow button', () => {
    // The row used to appear only in custom mode, which left the one thing a theme
    // overrides with no switch beside it. It stays put now: the button sits next to
    // the colour it decides, and the picker locks while the theme owns the ink.
    renderPage()
    openPane()
    expect(screen.queryByLabelText(zh['aqua.whaleInkLight'])).not.toBeNull()
  })

  it('edits the colour of the scheme on screen, one row only', () => {
    // Two stored colours, one visible at a time: the light row in light mode, the
    // dark row in dark mode, whichever is actually painting the page.
    const { setWhaleInkColour } = renderPage({ whaleInk: 'custom', dark: true })
    openPane()
    // Both labels are '颜色' now: the light/dark prefix was dropped so the row says
    // what it sets rather than which scheme is on. One row is still all that renders.
    expect(screen.queryAllByLabelText(zh['aqua.whaleInkDark'])).toHaveLength(1)
    fireEvent.change(screen.getByLabelText(zh['aqua.whaleInkDark']), { target: { value: '#112233' } })
    expect(setWhaleInkColour).toHaveBeenCalledWith('#112233', 'dark')
  })
})

describe('the pane behaves like the host right sidebar', () => {
  it('scrolls the content column, with the gap at its end', () => {
    // The page itself must not scroll: its scrollbar would land outside the pane
    // lane and its handle. The column is the scroller, which also means it has to
    // be BOUNDED by the row — a column sized to its content never overflows, so
    // nothing scrolls and the page just clips it.
    expect(bodyOf('.page')).toMatch(/overflow: hidden/)
    const body = bodyOf('.pageBody')
    expect(bodyOf('.pageScroll')).toMatch(/align-self: stretch/)
    expect(bodyOf('.pageScroll')).toMatch(/overflow-y: auto/)
    // The bottom gap matches the side gap: 56px left a band of empty glass under
    // the last card that read as the page having run out of content.
    expect(body).toMatch(/padding: 4px 24px 24px/)
    // …and it is not on the page box, which would lift the sheet lane with it.
    expect(bodyOf('.page')).not.toMatch(/padding-bottom/)
  })

  it('is a column of the page, not a child of the card', () => {
    // The shell owns it: a page body renders inside column one and cannot put a
    // sibling beside itself, and the narrow-window rule needs that sibling.
    expect(page).toContain('<WhalePane')
    expect(page).toContain('useColumnCollapse')
    expect(page).not.toContain('createPortal')
  })

  it('animates the lane instead of jumping to its open width', () => {
    // The LANE animates its width; the pane inside is a fixed block revealed by
    // it. A transform on the pane alone moved the pane and nothing else, so the
    // content column teleported once the animation finished.
    const lane = bodyOf('.sideSheet')
    expect(lane).toMatch(/width: 0/)
    expect(lane).toMatch(/transition: width 240ms/)
    // 24 gap + 336 pane + 12 right inset.
    expect(bodyOf(".sideSheet[data-phase='open']")).toMatch(/width: calc\(var\(--sheet-width, 336px\)/)
    // BOTH ends of the travel stay at the closed width, or the element mounts
    // already at its destination and there is nothing to animate from.
    expect(bodyOf(".sideSheet[data-phase='opening'],\n.sideSheet[data-phase='closing']")).toMatch(/width: 0/)
    // …and the pane fades rather than travelling on top of the lane.
    expect(bodyOf('.sideSheetInner')).toMatch(/opacity: 0/)
    expect(bodyOf(".sideSheet[data-phase='open'] .sideSheetInner")).toMatch(/opacity: 1/)
  })

  it('stays opaque while it slides out', () => {
    // Fading on the same clock as the travel made the exit read as a flash.
    expect(bodyOf(".sideSheet[data-phase='closing'] .sideSheetInner")).toMatch(/opacity: 1/)
  })

  it('lays its blocks out with a gap and a width from the component', () => {
    // Without a column layout the title row and the cards butted together;
    // without a width the pane squeezed to nothing in place instead of
    // travelling. The width is a custom property so a drag costs no CSS.
    const body = bodyOf('.sideSheetBody')
    expect(body).toMatch(/display: flex/)
    expect(body).toMatch(/flex-direction: column/)
    expect(body).toMatch(/gap: 12px/)
    // Four-direction inset, so the close button is inside a gutter.
    expect(body).toMatch(/padding: 16px/)
    const pane = bodyOf('.sideSheetInner')
    expect(pane).toMatch(/width: var\(--sheet-width, 336px\)/)
    // …glued to the RIGHT edge, which is what makes a dragged width grow inward:
    // the right edge never moves, the left one does. Anchored on the left it sat
    // off-screen while the lane was narrow, so the width appeared to grow outward.
    expect(pane).toMatch(/right: 12px/)
    expect(pane).not.toMatch(/left: calc/)
  })

  it('pushes the content column instead of moving on its own', () => {
    // The lane animates its WIDTH, so the column beside it is pushed by layout.
    // A transform on the pane (the first attempt) moved the pane and left the
    // column to jump when the animation ended.
    const lane = bodyOf('.sideSheet')
    expect(lane).toMatch(/transition: width /)
    // The pane inside must not translate: that would be a slide on a slide.
    expect(bodyOf('.sideSheetInner')).not.toMatch(/transform: translateX\(/)
  })

  it('is one solid block, pinned to its lane', () => {
    // The host right sidebar is a full-height card. A pane sized to its own
    // contents looked like a floating panel with the page showing behind it.
    const pane = bodyOf('.sideSheetInner')
    expect(pane).toMatch(/position: absolute/)
    expect(pane).toMatch(/top: 4px/)
    expect(pane).toMatch(/bottom: 12px/)
  })

  it('hides the content column when the window is too narrow for both', () => {
    // Same ordering as the host: the middle gives way, the pane keeps the room.
    expect(bodyOf('.page[data-narrow] .pageScroll')).toMatch(/display: none/)
    expect(sheet).toContain('const COLLAPSE_BELOW = 900')
  })

  it('is a second column while it is open', () => {
    expect(bodyOf('.page')).toMatch(/flex-direction: row/)
    // The pane is pinned to all four sides of its lane, which is what makes it a
    // solid full-height block rather than a box hugging its own contents.
    const pane = bodyOf('.sideSheetInner')
    expect(pane).toMatch(/top: 4px/)
    expect(pane).toMatch(/bottom: 12px/)
    expect(pane).toMatch(/right: 12px/)
    expect(bodyOf('.sideSheet')).toMatch(/align-self: stretch/)
  })
})
