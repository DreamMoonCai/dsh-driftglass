// @vitest-environment jsdom
/**
 * The backdrop slot and the library drawer.
 *
 * Only ONE slot renders — the scheme that is painting the page. Two side-by-side
 * blocks meant editing a slot whose effect the reader could not see.
 *
 * What moved: picking and deleting used to live in the card (a file input and a
 * delete button). Both are the drawer's job now, because the library is a list and
 * a list with one visible entry can only manage that entry. So these assertions
 * cover the two halves separately — the card shows and tunes, the drawer lists and
 * chooses — and the boundary between them is the library button.
 */
import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AquaPanelPage } from '../src/client/panel-page.tsx'
import { zh } from '../src/client/locales.ts'
import { WALLPAPER_PRESETS, PRESET_MARKER, presetWallpaperUrl } from '../src/client/media-library.ts'

vi.mock('../src/client/wallpaper-store.ts', () => ({
  loadVideoHandle: vi.fn(async () => null),
  saveVideoBlob: vi.fn(async () => ''),
  saveVideoHandle: vi.fn(async () => false),
  putMediaBlob: vi.fn(async () => true),
  loadMediaBlob: vi.fn(async () => null),
  deleteMediaBlob: vi.fn(async () => {}),
}))

/** A wallpaper slot with the given image and default knobs. */
function slot(image = '') {
  return { image, blur: 0, frost: 0, videoBlur: 6, videoBrightness: 45 }
}

/** One library entry. */
function entry(id: string, name: string, kind: 'image' | 'video') {
  return { id, name, kind, addedAt: 1 }
}

function renderBackdrop(
  wallpaper = '',
  scheme: 'light' | 'dark' = 'light',
  library: { images: ReturnType<typeof entry>[], videos: ReturnType<typeof entry>[] } = { images: [], videos: [] },
) {
  const setWallpaper = vi.fn()
  const setBackground = vi.fn()
  const addMedia = vi.fn(async () => null)
  const removeMedia = vi.fn(async () => {})
  const store = {
    enabled: true, blur: 20, frost: 7, fluidHue: { light: 320, dark: 320 }, fluidDepth: { light: 25, dark: 25 },
    bgBrightness: { light: 50, dark: 50 }, dark: scheme === 'dark', preference: 'system',
    background: 'wallpaper',
    wallpapers: {
      light: slot(scheme === 'light' ? wallpaper : ''),
      dark: slot(scheme === 'dark' ? wallpaper : ''),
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
      hintOpacity: { light: 100, dark: 100 },
    },
    text: {
      palette: 'theme',
      chatInk: 'follow',
      chatInkLight: '#13243E',
      chatInkDark: '#EAF2FC',
      hintInk: { light: '', dark: '' },
      hintFamily: '',
      regions: {
        sidebar: { body: 0, heading: 0, ink: { light: '', dark: '' } },
        rightbar: { body: 0, heading: 0, ink: { light: '', dark: '' } },
        composer: { body: 0, heading: 0, ink: { light: '', dark: '' } },
        header: { body: 0, heading: 0, ink: { light: '', dark: '' } },
        env: { body: 0, heading: 0, ink: { light: '', dark: '' } },
      },
      lineHeight: 1.5,
    },
    theme: { preset: '', channels: { ink: false, glass: false, fluid: false, glow: false, critters: false, mesh: false }, regions: { sidebar: true, rightbar: true, composer: true, header: true, env: true } },
    library,
    submenuHold: true,
    regions: {
      sidebar: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      rightbar: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      composer: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      header: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      env: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
    },
  }
  const noop = () => {}
  const result = render(<AquaPanelPage {...({
    t: (key: keyof typeof zh) => zh[key], useStore: (select: (s: typeof store) => unknown) => select(store),
    setWallpaper, setBackground, addMedia, removeMedia,
    setEnabled: noop, setBlur: noop, setFrost: noop, setFluidHue: noop,
    setFluidDepth: noop, setBgBrightness: noop, setPreference: noop, setWhale: noop,
    setCritters: noop, setMesh: noop, setSpotlight: noop, setPress: noop, setEdgeFade: noop,
    setWallpaperBlur: noop, setWallpaperFrost: noop, setVideoBlur: noop, setVideoBrightness: noop,
    setEffectMode: noop, setEffectColour: noop, setEffectScale: noop, setEffectDensity: noop,
  } as unknown as React.ComponentProps<typeof AquaPanelPage>)} />)
  fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
  return { ...result, setWallpaper, setBackground, addMedia, removeMedia }
}

/** The one scheme block on the page. */
function group(name: string) {
  return screen.getByRole('group', { name })
}

/** Open the drawer from the card's library button. */
function openDrawer(name: string): void {
  fireEvent.click(within(group(name)).getByRole('button', { name: zh['aqua.libOpen'] }))
}

beforeEach(() => { vi.restoreAllMocks() })
afterEach(() => {
  cleanup()
  Reflect.deleteProperty(window, 'showOpenFilePicker')
})

describe('one slot, the one on screen', () => {
  it('renders the light slot only while light mode paints the page', () => {
    renderBackdrop('', 'light')
    expect(screen.getByRole('group', { name: zh['aqua.wallpaperLight'] })).toBeTruthy()
    expect(screen.queryByRole('group', { name: zh['aqua.wallpaperDark'] })).toBeNull()
  })

  it('renders the dark slot once dark mode paints the page', () => {
    renderBackdrop('', 'dark')
    expect(screen.getByRole('group', { name: zh['aqua.wallpaperDark'] })).toBeTruthy()
    expect(screen.queryByRole('group', { name: zh['aqua.wallpaperLight'] })).toBeNull()
  })

  it('marks the slot in use and says what an empty slot does', () => {
    renderBackdrop('data:image/png;base64,dGVzdA==', 'light')
    const light = group(zh['aqua.wallpaperLight'])
    expect(within(light).getByText(zh['aqua.wallpaperActive'])).toBeTruthy()
    expect(within(light).queryByText(zh['aqua.wallpaperEmpty'])).toBeNull()

    cleanup()
    renderBackdrop('', 'light')
    expect(within(group(zh['aqua.wallpaperLight'])).getByText(zh['aqua.wallpaperEmpty'])).toBeTruthy()
  })

  it('previews the chosen media so blur and frost have something to show', () => {
    renderBackdrop('data:image/png;base64,dGVzdA==', 'light')
    const img = group(zh['aqua.wallpaperLight']).querySelector('img')
    expect(img?.getAttribute('src')).toBe('data:image/png;base64,dGVzdA==')
  })

  it('has no file inputs and no delete button: both are the drawer job', () => {
    // A second copy of the library in the card would be two places to do one
    // thing, and the delete button could only ever remove the visible entry.
    renderBackdrop('data:image/png;base64,dGVzdA==', 'light')
    const light = group(zh['aqua.wallpaperLight'])
    expect(light.querySelector('input[type="file"]')).toBeNull()
    expect(within(light).queryByRole('button', { name: zh['aqua.deleteWallpaper'] })).toBeNull()
  })
})

describe('the library drawer', () => {
  it('opens from the card and lists every preset', async () => {
    renderBackdrop('', 'light')
    openDrawer(zh['aqua.wallpaperLight'])
    await waitFor(() => expect(screen.getByText(zh['aqua.libTitle'])).toBeTruthy())
    for (const preset of WALLPAPER_PRESETS) {
      expect(screen.getAllByRole('button', { name: zh[preset.label as keyof typeof zh] }).length)
        .toBeGreaterThan(0)
    }
  })

  it('writes a preset marker to the slot on screen and switches the backdrop on', async () => {
    const { setWallpaper, setBackground } = renderBackdrop('', 'dark')
    openDrawer(zh['aqua.wallpaperDark'])
    await waitFor(() => expect(screen.getByText(zh['aqua.libTitle'])).toBeTruthy())
    fireEvent.click(screen.getAllByRole('button', { name: zh['aqua.presetDawn'] })[0])
    // The marker, not a URL: a data URL here would sit in localStorage and be
    // several kilobytes of SVG per switch.
    expect(setWallpaper).toHaveBeenCalledWith(`${PRESET_MARKER}dawn`, 'dark')
    expect(setBackground).toHaveBeenCalledWith('wallpaper')
  })

  it('offers a per-entry delete on every imported row', async () => {
    const { removeMedia } = renderBackdrop('', 'light', {
      images: [entry('i1', 'sea', 'image')],
      videos: [entry('v1', 'rain', 'video')],
    })
    openDrawer(zh['aqua.wallpaperLight'])
    await waitFor(() => expect(screen.getByText(zh['aqua.libTitle'])).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: `${zh['aqua.libRemove']} sea` }))
    await waitFor(() => expect(removeMedia).toHaveBeenCalledWith('i1'))
    fireEvent.click(screen.getByRole('button', { name: `${zh['aqua.libRemove']} rain` }))
    await waitFor(() => expect(removeMedia).toHaveBeenCalledWith('v1'))
  })

  it('adds a picture through the drawer, then selects it', async () => {
    const { addMedia, setWallpaper } = renderBackdrop('', 'light')
    vi.mocked(addMedia).mockResolvedValueOnce(entry('i9', 'new', 'image'))
    openDrawer(zh['aqua.wallpaperLight'])
    await waitFor(() => expect(screen.getByText(zh['aqua.libTitle'])).toBeTruthy())
    const input = document.querySelector<HTMLInputElement>('input[accept="image/*"]')!
    fireEvent.change(input, { target: { files: [new File(['x'], 'new.png', { type: 'image/png' })] } })
    await waitFor(() => expect(addMedia).toHaveBeenCalled())
    // Adding and not applying reads as a failure, so the new entry is selected.
    await waitFor(() => expect(setWallpaper).toHaveBeenCalledWith('lib:i9', 'light'))
  })

  it('renders no thumbnail for a video, and a film glyph instead', async () => {
    // Decoding a first frame per row would cost a video element each, and this
    // list is not a player.
    renderBackdrop('', 'light', { images: [], videos: [entry('v1', 'rain', 'video')] })
    openDrawer(zh['aqua.wallpaperLight'])
    await waitFor(() => expect(screen.getByText(zh['aqua.libTitle'])).toBeTruthy())
    expect(screen.getByRole('button', { name: 'rain' }).querySelector('img')).toBeNull()
  })
})

describe('preset images', () => {
  it('are generated SVG data URLs, not bundled files', () => {
    const url = presetWallpaperUrl('dawn')
    expect(url.startsWith('data:image/svg+xml;base64,')).toBe(true)
    // A hundred bytes, not a photograph: the reference implementation carries
    // 418 KB of base64 for six pictures.
    expect(url.length).toBeLessThan(1200)
  })

  it('returns nothing for an unknown id', () => {
    expect(presetWallpaperUrl('nope')).toBe('')
  })
})
