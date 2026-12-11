// @vitest-environment jsdom
/**
 * The wallpaper slot on the backdrop page.
 *
 * Only ONE slot renders — the scheme that is painting the page. Two side-by-side
 * blocks meant editing a slot whose effect the user could not see, and the page
 * already knows which scheme is on screen. Every write therefore names the
 * active scheme, and switching Appearance swaps which slot the block edits.
 *
 * The pickers, the delete path and the two media branches (image vs video) are
 * what these assert.
 */
import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AquaPanelPage } from '../src/client/panel-page.tsx'
import { zh } from '../src/client/locales.ts'
import { loadVideoHandle } from '../src/client/wallpaper-store.ts'

vi.mock('../src/client/AquaControls.tsx', async importOriginal => ({
  ...await importOriginal<typeof import('../src/client/AquaControls.tsx')>(),
  // A video must never be passed through the image-only converter.
  fileToDataUrl: vi.fn(async () => 'data:image/jpeg;base64,converted'),
}))
vi.mock('../src/client/wallpaper-store.ts', () => ({
  loadVideoHandle: vi.fn(async () => null),
  saveVideoBlob: vi.fn(async () => ''),
  saveVideoHandle: vi.fn(async () => false),
}))

/** A wallpaper slot with the given image and default knobs. */
function slot(image = '') {
  return { image, blur: 0, frost: 0, videoBlur: 6, videoBrightness: 45 }
}

function renderBackdrop(wallpaper = '', scheme: 'light' | 'dark' = 'light') {
  const setWallpaper = vi.fn()
  const setBackground = vi.fn()
  const store = {
    enabled: true, blur: 20, frost: 7, fluidHue: 320, fluidDepth: 25,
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
      hintOpacity: { light: 80, dark: 80 },
    },
    text: {
      palette: 'theme',
      chatInk: 'follow',
      chatInkLight: '#13243E',
      chatInkDark: '#EAF2FC',
      hintInk: { light: '', dark: '' },
      hintFamily: '',
      regions: {
        sidebar: { body: 0, heading: 0 },
        header: { body: 0, heading: 0 },
        chat: { body: 0, heading: 0 },
        composer: { body: 0, heading: 0 },
      },
      lineHeight: 1.5,
    },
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
    setWallpaper, setBackground, setEnabled: noop, setBlur: noop, setFrost: noop, setFluidHue: noop,
    setFluidDepth: noop, setBgBrightness: noop, setPreference: noop, setWhale: noop,
    setCritters: noop, setMesh: noop, setSpotlight: noop, setPress: noop, setEdgeFade: noop,
    setWallpaperBlur: noop, setWallpaperFrost: noop, setVideoBlur: noop, setVideoBrightness: noop,
    setEffectMode: noop, setEffectColour: noop, setEffectScale: noop, setEffectDensity: noop,
  } as unknown as React.ComponentProps<typeof AquaPanelPage>)} />)
  fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
  return { ...result, setWallpaper, setBackground }
}

/** The one scheme block on the page. */
function group(name: string) {
  return screen.getByRole('group', { name })
}

beforeEach(() => { vi.restoreAllMocks() })
afterEach(() => {
  cleanup()
  Reflect.deleteProperty(window, 'showOpenFilePicker')
})

it('returns to the fluid background when the wallpaper is deleted', () => {
  const { setWallpaper, setBackground } = renderBackdrop('data:image/png;base64,dGVzdA==')
  fireEvent.click(within(group(zh['aqua.wallpaperLight'])).getByRole('button', { name: zh['aqua.deleteWallpaper'] }))
  expect(setWallpaper).toHaveBeenCalledWith('', 'light')
  expect(setBackground).toHaveBeenCalledWith('fluid')
})

describe('one slot, the one on screen', () => {
  it('renders the light slot only while light mode paints the page', () => {
    renderBackdrop('data:image/png;base64,dGVzdA==', 'light')
    expect(screen.getByRole('group', { name: zh['aqua.wallpaperLight'] })).toBeTruthy()
    expect(screen.queryByRole('group', { name: zh['aqua.wallpaperDark'] })).toBeNull()
  })

  it('renders the dark slot once dark mode paints the page', () => {
    renderBackdrop('data:image/png;base64,dGVzdA==', 'dark')
    expect(screen.getByRole('group', { name: zh['aqua.wallpaperDark'] })).toBeTruthy()
    expect(screen.queryByRole('group', { name: zh['aqua.wallpaperLight'] })).toBeNull()
  })

  it('marks the slot in use and offers delete on a filled one', () => {
    renderBackdrop('data:image/png;base64,dGVzdA==', 'light')
    const light = group(zh['aqua.wallpaperLight'])
    expect(within(light).getByText(zh['aqua.wallpaperActive'])).toBeTruthy()
    expect(within(light).getByRole('button', { name: zh['aqua.deleteWallpaper'] })).toBeTruthy()
  })

  it('hides delete and says what an empty slot does', () => {
    renderBackdrop('', 'light')
    const light = group(zh['aqua.wallpaperLight'])
    expect(within(light).queryByRole('button', { name: zh['aqua.deleteWallpaper'] })).toBeNull()
    expect(within(light).getByText(zh['aqua.wallpaperEmpty'])).toBeTruthy()
  })

  it('writes an image pick to the slot on screen', async () => {
    const { setWallpaper } = renderBackdrop('', 'dark')
    const input = group(zh['aqua.wallpaperDark']).querySelector<HTMLInputElement>('input[accept="image/*"]')!
    fireEvent.change(input, { target: { files: [new File(['image'], 'x.png', { type: 'image/png' })] } })
    await waitFor(() => expect(setWallpaper).toHaveBeenCalledWith('data:image/jpeg;base64,converted', 'dark'))
  })

  it('previews the chosen media so blur and frost have something to show', () => {
    renderBackdrop('data:image/png;base64,dGVzdA==', 'light')
    const img = group(zh['aqua.wallpaperLight']).querySelector('img')
    expect(img?.getAttribute('src')).toBe('data:image/png;base64,dGVzdA==')
  })
})

describe('video selection when IndexedDB is unavailable', () => {
  it('uses a video data URL from the file input', async () => {
    const { setWallpaper } = renderBackdrop()
    const input = group(zh['aqua.wallpaperLight']).querySelector<HTMLInputElement>('input[accept^="video/"]')!
    fireEvent.change(input, { target: { files: [new File(['test video'], 'test.mp4', { type: 'video/mp4' })] } })
    await waitFor(() => expect(setWallpaper).toHaveBeenCalledWith('data:video/mp4;base64,dGVzdCB2aWRlbw==', 'light'))
  })

  it('uses a video data URL when a picked file handle cannot be stored', async () => {
    const file = new File(['test video'], 'test.mp4', { type: 'video/mp4' })
    Object.defineProperty(window, 'showOpenFilePicker', { configurable: true, value: vi.fn(async () => [{ name: file.name, getFile: async () => file }]) })
    const { setWallpaper } = renderBackdrop()
    fireEvent.click(within(group(zh['aqua.wallpaperLight'])).getByRole('button', { name: zh['aqua.chooseVideo'] }))
    await waitFor(() => expect(setWallpaper).toHaveBeenCalledWith('data:video/mp4;base64,dGVzdCB2aWRlbw==', 'light'))
  })
})

describe('video picker availability', () => {
  it('can choose a different video when the saved file is already authorized', async () => {
    vi.mocked(loadVideoHandle).mockResolvedValueOnce({ queryPermission: async () => 'granted' } as unknown as FileSystemFileHandle)
    const picker = vi.fn(async () => [])
    Object.defineProperty(window, 'showOpenFilePicker', { configurable: true, value: picker })
    renderBackdrop('fsa:old-video.mp4')
    fireEvent.click(within(group(zh['aqua.wallpaperLight'])).getByRole('button', { name: zh['aqua.chooseVideo'] }))
    await waitFor(() => expect(picker).toHaveBeenCalledOnce())
  })

  it('opens the file input when the native picker is unavailable for this origin', async () => {
    Object.defineProperty(window, 'showOpenFilePicker', {
      configurable: true, value: vi.fn(async () => { throw new DOMException('Unavailable', 'SecurityError') }),
    })
    renderBackdrop()
    const input = group(zh['aqua.wallpaperLight']).querySelector<HTMLInputElement>('input[accept^="video/"]')!
    const openInput = vi.spyOn(input, 'click').mockImplementation(() => {})
    fireEvent.click(within(group(zh['aqua.wallpaperLight'])).getByRole('button', { name: zh['aqua.chooseVideo'] }))
    await waitFor(() => expect(openInput).toHaveBeenCalledOnce())
  })

  it('does not reopen the file picker when the user cancels', async () => {
    const picker = vi.fn(async () => { throw new DOMException('Cancelled', 'AbortError') })
    Object.defineProperty(window, 'showOpenFilePicker', { configurable: true, value: picker })
    renderBackdrop()
    const input = group(zh['aqua.wallpaperLight']).querySelector<HTMLInputElement>('input[accept^="video/"]')!
    const openInput = vi.spyOn(input, 'click').mockImplementation(() => {})
    fireEvent.click(within(group(zh['aqua.wallpaperLight'])).getByRole('button', { name: zh['aqua.chooseVideo'] }))
    await waitFor(() => expect(picker).toHaveBeenCalledOnce())
    await Promise.resolve()
    expect(openInput).not.toHaveBeenCalled()
  })
})
