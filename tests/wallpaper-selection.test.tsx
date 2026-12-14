// @vitest-environment jsdom
/**
 * The backdrop page and the library drawer.
 *
 * The page has THREE sources now — fluid, picture, film — and the two media ones
 * share a slot card. What these protect:
 *
 * - The source cards exist and each says what it will let you tune. The old page
 *   offered "fluid" vs "wallpaper", which hid the fact that a film is not a picture
 *   and takes different knobs.
 * - The card carries NO file input and NO delete button. Picking and deleting are
 *   the drawer's job, because the library is a list and a list with one visible
 *   entry can only manage that entry.
 * - The drawer lists ONE KIND at a time. A film slot must not offer picture
 *   presets: those rows could not apply to it.
 * - The card's preview resolves a generated preset, since a preset IS a data URL.
 */
import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AquaPanelPage } from '../src/client/panel-page.tsx'
import { zh } from '../src/client/locales.ts'
import { PRESET_MARKER, presetsFor, presetWallpaperUrl } from '../src/client/media-library.ts'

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

/**
 * One library entry.
 *
 * The scheme is part of the record: the library is split by board, so an entry with
 * no scheme belongs to a board whose list it never appears in.
 */
function entry(id: string, name: string, kind: 'image' | 'video', scheme: 'light' | 'dark' = 'light') {
  return { id, name, kind, scheme, addedAt: 1 }
}

type Source = 'fluid' | 'image' | 'video'

function renderBackdrop(
  wallpaper = '',
  scheme: 'light' | 'dark' = 'light',
  library: { images: ReturnType<typeof entry>[], videos: ReturnType<typeof entry>[] } = { images: [], videos: [] },
  source: Source = 'image',
) {
  const setWallpaper = vi.fn()
  const setBackground = vi.fn()
  const addMedia = vi.fn(async () => null)
  const removeMedia = vi.fn(async () => {})
  const store = {
    enabled: true, blur: 20, frost: 7,
    fluidHue: { light: 320, dark: 320 }, fluidDepth: { light: 25, dark: 25 },
    bgBrightness: { light: 50, dark: 50 }, dark: scheme === 'dark', preference: 'system',
    background: source,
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
    theme: {
      preset: '',
      channels: { ink: false, glass: false, fluid: false, glow: false, critters: false, mesh: false },
      regions: { sidebar: true, rightbar: true, composer: true, header: true, env: true },
    },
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
    setThemePreset: noop, setThemeChannel: noop, setThemeRegion: noop,
  } as unknown as React.ComponentProps<typeof AquaPanelPage>)} />)
  fireEvent.click(screen.getByRole('tab', { name: zh['aqua.tabBackground'] }))
  return { ...result, setWallpaper, setBackground, addMedia, removeMedia }
}

/** The one scheme block on the page. */
function group(name: string) {
  return screen.getByRole('group', { name })
}

/** The slot card's accessible name: a film slot names a film. */
function slotName(source: Source, scheme: 'light' | 'dark' = 'light'): string {
  if (source === 'video') return zh[scheme === 'light' ? 'aqua.videoLight' : 'aqua.videoDark']
  return zh[scheme === 'light' ? 'aqua.wallpaperLight' : 'aqua.wallpaperDark']
}

/** The opener's own name: the film slot opens a film library. */
function openLabel(source: Source): string {
  return source === 'video' ? zh['aqua.videoOpen'] : zh['aqua.libOpen']
}

/** Open the drawer from the card's library button. */
function openDrawer(source: Source = 'image', scheme: 'light' | 'dark' = 'light'): void {
  fireEvent.click(within(group(slotName(source, scheme))).getByRole('button', { name: openLabel(source) }))
}

/** The add tile, which only exists inside the drawer and names its own kind. */
function addTile(source: Source): string {
  return source === 'video' ? zh['aqua.libAddVideo'] : zh['aqua.libAddImage']
}

beforeEach(() => { vi.restoreAllMocks() })
afterEach(() => {
  cleanup()
  Reflect.deleteProperty(window, 'showOpenFilePicker')
})

describe('the three sources', () => {
  it('offers all three, each with its own description', () => {
    renderBackdrop('', 'light', { images: [], videos: [] }, 'fluid')
    // The old page offered fluid vs wallpaper, which hid that a film takes
    // different knobs from a picture.
    for (const key of ['aqua.backgroundFluid', 'aqua.backgroundImage', 'aqua.backgroundVideo'] as const) {
      expect(screen.getByText(zh[key])).toBeTruthy()
    }
    expect(screen.getByText(zh['aqua.backgroundImageDesc'])).toBeTruthy()
    expect(screen.getByText(zh['aqua.backgroundVideoDesc'])).toBeTruthy()
  })

  it('writes the chosen source through the injected setter', () => {
    const { setBackground } = renderBackdrop('', 'light', { images: [], videos: [] }, 'fluid')
    fireEvent.click(screen.getByRole('button', { name: new RegExp(zh['aqua.backgroundVideo']) }))
    expect(setBackground).toHaveBeenCalledWith('video')
  })

  it('shows the slot card on both media sources and not on the fluid one', () => {
    renderBackdrop('', 'light', { images: [], videos: [] }, 'fluid')
    expect(screen.queryByRole('group', { name: zh['aqua.wallpaperLight'] })).toBeNull()

    cleanup()
    renderBackdrop('', 'light', { images: [], videos: [] }, 'image')
    expect(screen.getByRole('group', { name: zh['aqua.wallpaperLight'] })).toBeTruthy()

    cleanup()
    // A film slot names a film: the card's words follow the source, not the slot's
    // stored media, so an empty film slot still reads as a film.
    renderBackdrop('', 'dark', { images: [], videos: [] }, 'video')
    expect(screen.getByRole('group', { name: zh['aqua.videoDark'] })).toBeTruthy()
  })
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

  it('previews a plain data URL as itself', () => {
    renderBackdrop('data:image/png;base64,dGVzdA==', 'light')
    const img = group(zh['aqua.wallpaperLight']).querySelector('img')
    expect(img?.getAttribute('src')).toBe('data:image/png;base64,dGVzdA==')
  })

  it('previews a generated preset by resolving its marker', () => {
    // A preset IS a data URL, so the card can resolve it without touching
    // IndexedDB. Before this it rendered a broken image and the reader saw nothing.
    renderBackdrop(`${PRESET_MARKER}dawn`, 'light')
    const img = group(zh['aqua.wallpaperLight']).querySelector('img')
    expect(img?.getAttribute('src')).toBe(presetWallpaperUrl('dawn'))
  })

  it('has no file inputs and no delete button: both are the drawer job', () => {
    renderBackdrop('data:image/png;base64,dGVzdA==', 'light')
    const light = group(zh['aqua.wallpaperLight'])
    expect(light.querySelector('input[type="file"]')).toBeNull()
    expect(within(light).queryByRole('button', { name: zh['aqua.deleteWallpaper'] })).toBeNull()
  })

  it('puts the library button beside the preview, on the right', () => {
    renderBackdrop('', 'light')
    const light = group(zh['aqua.wallpaperLight'])
    const opener = within(light).getByRole('button', { name: zh['aqua.libOpen'] })
    // It sits in the actions column, which is the last child of the row: a button
    // under the preview pushed the knobs below the fold on a laptop.
    expect(opener.parentElement?.className).toContain('slotActions')
  })
})

describe('the library drawer', () => {
  it('lists every preset in picture mode', async () => {
    renderBackdrop('', 'light')
    openDrawer()
    await waitFor(() => expect(screen.getByRole('button', { name: addTile('image') })).toBeTruthy())
    // Only the light board's presets: a pale wash is wrong on the dark board, which
    // is why the list is split rather than tinted twice.
    for (const preset of presetsFor('light')) {
      expect(screen.getByRole('button', { name: zh[preset.label as keyof typeof zh] })).toBeTruthy()
    }
  })

  it('hides the presets in film mode: they cannot apply to a film slot', async () => {
    renderBackdrop('', 'light', { images: [], videos: [entry('v1', 'rain', 'video')] }, 'video')
    openDrawer('video')
    await waitFor(() => expect(screen.getByRole('button', { name: addTile('video') })).toBeTruthy())
    for (const preset of presetsFor('light')) {
      expect(screen.queryByRole('button', { name: zh[preset.label as keyof typeof zh] })).toBeNull()
    }
    expect(screen.getByRole('button', { name: 'rain' })).toBeTruthy()
  })

  it('writes a preset marker and switches the source to picture', async () => {
    const { setWallpaper, setBackground } = renderBackdrop('', 'dark')
    openDrawer('image', 'dark')
    await waitFor(() => expect(screen.getByRole('button', { name: addTile('image') })).toBeTruthy())
    // A dark preset: 晨 is a light-board wash and is not offered while the dark one paints.
    fireEvent.click(screen.getByRole('button', { name: zh['aqua.presetDusk'] }))
    // The marker, not the URL: a data URL here would sit in localStorage.
    expect(setWallpaper).toHaveBeenCalledWith(`${PRESET_MARKER}dusk`, 'dark')
    expect(setBackground).toHaveBeenCalledWith('image')
  })

  it('offers a per-entry delete on every imported row', async () => {
    const { removeMedia } = renderBackdrop('', 'light', {
      images: [entry('i1', 'sea', 'image')],
      videos: [entry('v1', 'rain', 'video')],
    })
    openDrawer()
    await waitFor(() => expect(screen.getByRole('button', { name: addTile('image') })).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: `${zh['aqua.libRemove']} sea` }))
    await waitFor(() => expect(removeMedia).toHaveBeenCalledWith('i1'))
  })

  it('adds a picture through the drawer, then selects it', async () => {
    const { addMedia, setWallpaper } = renderBackdrop('', 'light')
    vi.mocked(addMedia).mockResolvedValueOnce(entry('i9', 'new', 'image'))
    openDrawer()
    await waitFor(() => expect(screen.getByRole('button', { name: addTile('image') })).toBeTruthy())
    const input = document.querySelector<HTMLInputElement>('input[accept="image/*"]')!
    fireEvent.change(input, { target: { files: [new File(['x'], 'new.png', { type: 'image/png' })] } })
    await waitFor(() => expect(addMedia).toHaveBeenCalled())
    // Adding and not applying reads as a failure, so the new entry is selected.
    await waitFor(() => expect(setWallpaper).toHaveBeenCalledWith('lib:i9', 'light'))
  })

  it('imports through the mode the slot is in', async () => {
    const { addMedia } = renderBackdrop('', 'light', { images: [], videos: [] }, 'video')
    openDrawer('video')
    await waitFor(() => expect(screen.getByRole('button', { name: addTile('video') })).toBeTruthy())
    const input = document.querySelector<HTMLInputElement>('input[accept^="video/"]')!
    fireEvent.change(input, { target: { files: [new File(['x'], 'clip.mp4', { type: 'video/mp4' })] } })
    // The kind follows the slot, not a guess from the file.
    await waitFor(() => expect(addMedia).toHaveBeenCalledWith(expect.anything(), 'video'))
  })
})

describe('preset images', () => {
  it('are generated SVG data URLs, not bundled files', () => {
    const url = presetWallpaperUrl('dawn')
    expect(url.startsWith('data:image/svg+xml;base64,')).toBe(true)
    expect(url.length).toBeLessThan(1200)
  })

  it('returns nothing for an unknown id', () => {
    expect(presetWallpaperUrl('nope')).toBe('')
  })
})
