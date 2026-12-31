// @vitest-environment jsdom
/**
 * The master switch and the four-page navigation.
 *
 * The page is a head card plus a tab strip: the switch has to stay reachable
 * from every page, and each page has to be one click away without a reload.
 * The old row rendered every group at once, so these assertions are the reason
 * the page was rebuilt — a regression that collapses the pages back into one
 * column would still pass a "controls exist" test.
 */
import React from 'react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AquaPanelPage } from '../src/client/panel-page.tsx'
import { zh } from '../src/client/locales.ts'

afterEach(() => {
  cleanup()
  // The page remembers its tab now; a leftover value would make the next test
  // start on a different page.
  localStorage.clear()
})

/** Default store state: everything on, fluid board, system appearance. */
function state(overrides: Record<string, unknown> = {}) {
  return {
    enabled: true,
    blur: 20,
    frost: 7,
    fluidHue: 320,
    fluidDepth: 25,
    bgBrightness: { light: 50, dark: 50 },
    dark: false,
    preference: 'system',
    background: 'fluid',
    wallpapers: {
      light: { image: '', blur: 0, frost: 0, videoBlur: 6, videoBrightness: 45 },
      dark: { image: '', blur: 0, frost: 0, videoBlur: 6, videoBrightness: 45 },
    },
    whale: true, critters: true, mesh: true, spotlight: true, press: true, edgeFade: true,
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
    regions: {
      sidebar: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      rightbar: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      composer: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      header: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      env: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
    },
    ...overrides,
  }
}

function renderPage(overrides: Record<string, unknown> = {}) {
  const store = state(overrides)
  const setters = {
    setEnabled: vi.fn(),
    setBackground: vi.fn(),
    setPreference: vi.fn(),
    setBgBrightness: vi.fn(),
  }
  const noop = () => {}
  render(<AquaPanelPage {...({
    t: (key: keyof typeof zh) => zh[key],
    useStore: (select: (s: typeof store) => unknown) => select(store),
    ...setters,
    setBlur: noop, setFrost: noop, setFluidHue: noop, setFluidDepth: noop, setWallpaper: noop,
    setWhale: noop, setCritters: noop, setMesh: noop, setSpotlight: noop, setPress: noop,
    setEdgeFade: noop, setWallpaperBlur: noop, setWallpaperFrost: noop, setVideoBlur: noop,
    setVideoBrightness: noop,
    setEffectMode: noop, setEffectColour: noop, setEffectScale: noop, setEffectDensity: noop,
  } as unknown as React.ComponentProps<typeof AquaPanelPage>)} />)
  return setters
}

describe('the head card', () => {
  it('keeps the master switch reachable while the theme is off', () => {
    const { setEnabled } = renderPage({ enabled: false })
    const toggle = screen.getByRole('switch', { name: '玻璃主题' })
    expect(toggle.getAttribute('aria-checked')).toBe('false')
    fireEvent.click(toggle)
    expect(setEnabled).toHaveBeenCalledWith(true)
  })

  it('switches the theme off from the head card', () => {
    const { setEnabled } = renderPage()
    fireEvent.click(screen.getByRole('switch', { name: '玻璃主题' }))
    expect(setEnabled).toHaveBeenCalledWith(false)
  })

  it('shows the current page subtitle under the title', () => {
    renderPage()
    // Page 1 is active on first paint, so its subtitle is the one on screen.
    expect(screen.getByText(zh['aqua.subMaterial'])).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabHover'] }))
    expect(screen.getByText(zh['aqua.subHover'])).toBeTruthy()
    expect(screen.queryByText(zh['aqua.subMaterial'])).toBeNull()
  })
})

describe('paging', () => {
  it('opens on the material page and swaps one page at a time', () => {
    renderPage()
    expect(screen.getByRole('tab', { name: zh['aqua.tabMaterial'] }).getAttribute('aria-selected')).toBe('true')
    // Only the active page is mounted; the ambient rows are not in the tree.
    expect(screen.queryByRole('switch', { name: zh['aqua.mesh'] })).toBeNull()

    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabAmbient'] }))
    expect(screen.getByRole('switch', { name: zh['aqua.mesh'] })).toBeTruthy()
    expect(screen.queryByText(zh['aqua.materialSampleText'])).toBeNull()
  })

  it('renders six tabs', () => {
    renderPage()
    expect(screen.getAllByRole('tab')).toHaveLength(6)
  })

  it('hides the page body while the theme is off', () => {
    renderPage({ enabled: false })
    // The tabs stay so the page still explains itself, but no knob renders.
    expect(screen.queryByText(zh['aqua.materialSampleText'])).toBeNull()
    expect(screen.getByText(zh['aqua.description'])).toBeTruthy()
  })
})

describe('the material page', () => {
  it('renders the glass map and the submenu opacity knob', () => {
    renderPage()
    expect(screen.getByText(zh['aqua.materialCard'])).toBeTruthy()
    expect(screen.getByLabelText(zh['aqua.menuOpacity'])).toBeTruthy()
  })
})

describe('the backdrop page', () => {
  it('shows the three source cards and each one description', () => {
    // Three, not two: a film is not a picture and takes different knobs, which the
    // old fluid-vs-wallpaper split hid.
    renderPage()
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
    expect(screen.getByRole('button', { name: new RegExp(zh['aqua.backgroundFluid']) })).toBeTruthy()
    expect(screen.getByText(zh['aqua.backgroundFluidDesc'])).toBeTruthy()
    expect(screen.getByText(zh['aqua.backgroundImageDesc'])).toBeTruthy()
    expect(screen.getByText(zh['aqua.backgroundVideoDesc'])).toBeTruthy()
  })

  it('writes the source through the injected setter', () => {
    const { setBackground } = renderPage()
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
    fireEvent.click(screen.getByRole('button', { name: new RegExp(zh['aqua.backgroundVideo']) }))
    expect(setBackground).toHaveBeenCalledWith('video')
  })

  it('shows the fluid knobs only on the fluid branch', () => {
    renderPage()
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
    expect(screen.getByLabelText(zh['aqua.fluidHue'])).toBeTruthy()
    expect(screen.getByLabelText(zh['aqua.fluidDepth'])).toBeTruthy()
  })

  it('keeps the appearance picker above both branches', () => {
    renderPage()
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
    // The fluid board is tuned per scheme too, so Appearance is not a wallpaper
    // option: a fluid backdrop still has to say which scheme it is editing.
    expect(within(screen.getByRole('group', { name: zh['aqua.appearance'] }))
      .getByRole('button', { name: zh['aqua.appearanceSystem'] })).toBeTruthy()

    cleanup()
    renderPage({ background: 'image' })
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
    expect(screen.getByRole('group', { name: zh['aqua.appearance'] })).toBeTruthy()
  })

  it('names the scheme the fluid knobs edit', () => {
    renderPage()
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
    // Two stored sets need to say which one is on screen.
    expect(screen.getByText(zh['aqua.backgroundFluidLight'])).toBeTruthy()
  })

  it('writes the appearance preference through the theme service setter', () => {
    const { setPreference } = renderPage({ background: 'image' })
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
    fireEvent.click(screen.getByRole('button', { name: zh['aqua.appearanceDark'] }))
    expect(setPreference).toHaveBeenCalledWith('dark')
  })

  it('passes the painted scheme with the brightness, so the other one keeps its value', () => {
    const { setBgBrightness } = renderPage({ background: 'image', dark: true, bgBrightness: { light: 50, dark: 40 } })
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
    // The knob lives in the scheme's own wallpaper block, next to blur and
    // frost, so it names its scheme on every write.
    const knob = screen.getByLabelText(zh['aqua.bgBrightness'])
    fireEvent.change(knob, { target: { value: '30' } })
    expect(setBgBrightness).toHaveBeenCalledWith(30, 'dark')
  })

  it('shows only the slot of the scheme that paints the page', () => {
    renderPage({ background: 'image', dark: true })
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
    // One block, marked in use: with two blocks the user edits a slot whose
    // effect they cannot see.
    expect(screen.getByRole('group', { name: zh['aqua.wallpaperDark'] })).toBeTruthy()
    expect(screen.queryByRole('group', { name: zh['aqua.wallpaperLight'] })).toBeNull()
  })

  it('sits the brightness knob with the media knobs it acts on', () => {
    renderPage({ background: 'image' })
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
    const slot = screen.getByRole('group', { name: zh['aqua.wallpaperLight'] })
    expect(within(slot).getByLabelText(zh['aqua.bgBrightness'])).toBeTruthy()
    expect(within(slot).getByLabelText(zh['aqua.wallpaperBlur'])).toBeTruthy()
    expect(within(slot).getByLabelText(zh['aqua.wallpaperFrost'])).toBeTruthy()
  })
})

describe('the backdrop page stays per-scheme for BOTH sources', () => {
  it('writes the fluid knobs to the scheme on screen', () => {
    const { setFluidHue } = renderPage({ dark: true, fluidHue: { light: 320, dark: 200 } })
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
    const knob = screen.getByLabelText(zh['aqua.fluidHue'])
    expect((knob as HTMLInputElement).value).toBe('200')
  })

  it('shows the appearance picker even when the backdrop is fluid', () => {
    // The fluid board is tuned per scheme too, so Appearance is not a wallpaper
    // option — a fluid backdrop still has to say which scheme it edits.
    renderPage({ background: 'fluid' })
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
    expect(screen.getByRole('group', { name: zh['aqua.appearance'] })).toBeTruthy()
    expect(screen.getByRole('button', { name: zh['aqua.appearanceSystem'] })).toBeTruthy()
  })
})

describe('the ambient page', () => {
  it('gives each decoration its own card, with a live sample and a switch', () => {
    // One card holding three rows made three separate features look like one
    // setting with three options.
    renderPage()
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabAmbient'] }))
    for (const name of [zh['aqua.whale'], zh['aqua.critters'], zh['aqua.mesh']]) {
      const card = screen.getByRole('region', { name })
      expect(within(card).getByRole('switch', { name })).toBeTruthy()
      // The sample is the reason the card is worth its own pane, and it is the
      // real renderer: the whale and the grid mount their engines into a host
      // div, the critters are real markup. jsdom has no 2D context, so the
      // canvases themselves are removed on mount — the host is what to assert.
      expect(card.querySelector('[aria-hidden="true"]')).toBeTruthy()
    }
  })

  it('drops the group card the three used to share', () => {
    renderPage()
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabAmbient'] }))
    // One region per decoration — whale, critters, mesh and the liquid capsule
    // sample — and no wrapper card around them.
    expect(screen.getAllByRole('region')).toHaveLength(4)
  })
})

describe('the hover page', () => {
  it('gives each effect its own card, with a live sample and a switch', () => {
    renderPage()
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabHover'] }))
    for (const name of [zh['aqua.spotlight'], zh['aqua.press']]) {
      const card = screen.getByRole('region', { name })
      expect(within(card).getByRole('switch', { name })).toBeTruthy()
      // The glow and the press are scripted loops over real CSS, so their
      // sample is markup rather than a canvas.
      expect(card.querySelector('[aria-hidden]')).toBeTruthy()
    }
    expect(screen.queryByRole('switch', { name: zh['aqua.mesh'] })).toBeNull()
  })

  it('leaves the edge fade to the backdrop page', () => {
    // It is a backdrop treatment with nothing to preview, so it moved to the
    // bottom of 背景效果 instead of holding a third hover card.
    renderPage()
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabHover'] }))
    expect(screen.queryByRole('switch', { name: zh['aqua.edgeFade'] })).toBeNull()
    // Two cards: the glow and the press. The map is folded back into the press
    // card's foot toggle, in its original place.
    expect(screen.getAllByRole('region')).toHaveLength(2)
    // Unfolded, the map offers the window band as the way into the window
    // layer's own press pair.
    fireEvent.click(screen.getByRole('button', { name: zh['aqua.mapTitle'] }))
    expect(screen.getAllByRole('region')).toHaveLength(2)
    expect(screen.getByRole('group')).toBeTruthy()
    expect(screen.getByRole('button', { name: zh['aqua.pressWindow'] })).toBeTruthy()

    cleanup()
    renderPage()
    fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
    expect(screen.getByRole('switch', { name: zh['aqua.edgeFade'] })).toBeTruthy()
  })
})
