/**
 * The backdrop library: every picture and film the reader has brought in, plus a
 * few presets that are generated rather than shipped.
 *
 * Three things shape this module.
 *
 * 1. BYTES DO NOT GO IN localStorage. Its quota is about 5 MB and a single photo
 *    is most of that, so only a marker is stored there and the bytes live in
 *    IndexedDB. The marker is `lib:<id>`; a video is a blob either way, an image is
 *    a blob here rather than the data URL the old single-slot code used.
 *
 * 2. PRESETS ARE DRAWN, NOT BUNDLED. The reference implementation ships six WebP
 *    files and carries 418 KB of base64 for them. A gradient is a hundred bytes of
 *    SVG and needs no build step, so the presets here are four generated gradients
 *    in this skin's own palette. They are recognisable as themes and cost nothing.
 *
 * 3. A DELETED ENTRY MUST NOT LEAK. Every record is deleted from IndexedDB AND from
 *    the list; an entry whose marker no longer resolves silently falls back to the
 *    fluid board, which reads as "my wallpaper disappeared" rather than as an
 *    error. Keeping the two in step is this module's whole job.
 */

/** Which kind of media one library entry is. */
export type MediaKind = 'image' | 'video'

/** One entry in the library. */
export interface MediaEntry {
  /** Stable id; the marker is `lib:<id>`. */
  id: string
  /** What the reader called it (the file name, trimmed). */
  name: string
  /** Picture or film. */
  kind: MediaKind
  /** ms since epoch, for the order they are listed in. */
  addedAt: number
}

/** The library as stored. */
export interface MediaLibrary {
  images: MediaEntry[]
  videos: MediaEntry[]
}

/** Nothing imported yet. */
export const LIBRARY_EMPTY: MediaLibrary = { images: [], videos: [] }

/** Marker prefix of a library entry. */
export const LIB_MARKER = 'lib:'

/** Marker prefix of a generated preset. */
export const PRESET_MARKER = 'preset:'

const LIBRARY_KEY = 'dsh.ui-aqua.library'
/** The keys the single-slot era used, read once so an upgrade keeps its picture. */
const LEGACY_IMAGE_KEYS = ['dsh.ui-aqua.wallpaperLight', 'dsh.ui-aqua.wallpaper']

/**
 * The generated presets.
 *
 * Two stops each, in the skin's own palette, so a preset never looks like it came
 * from another app. `steps` is what makes them read as a board rather than as a
 * flat swatch: a plain two-stop gradient is indistinguishable from a solid colour
 * once the glass has frosted it.
 */
export interface WallpaperPreset {
  id: string
  label: string
  /** Upper-left stop. */
  from: string
  /** Lower-right stop. */
  to: string
  /** An optional third stop between them. */
  mid?: string
}

/** The shipped gradients, light and dark pairs. */
export const WALLPAPER_PRESETS: readonly WallpaperPreset[] = [
  { id: 'dawn', label: 'aqua.presetDawn', from: '#F6D9C4', mid: '#E8B9A8', to: '#B79AD8' },
  { id: 'dusk', label: 'aqua.presetDusk', from: '#2A3A5C', mid: '#3F5A80', to: '#16233A' },
  { id: 'lagoon', label: 'aqua.presetLagoon', from: '#BFE6E2', mid: '#82C4C8', to: '#3D7FA8' },
  { id: 'abyss', label: 'aqua.presetAbyss', from: '#0E2A46', mid: '#123B5C', to: '#07131F' },
  { id: 'ember', label: 'aqua.presetEmber', from: '#F3C9A0', mid: '#DE8E63', to: '#8E3B2E' },
  { id: 'moss', label: 'aqua.presetMoss', from: '#D6E6C4', mid: '#9DC08B', to: '#4A7250' },
]

/**
 * An SVG data URL for one preset.
 *
 * Authored at 1600x900 with `preserveAspectRatio="xMidYMid slice"` so it fills any
 * window the way a photograph would, and with a soft radial on top for the same
 * reason: a flat linear ramp reads as a CSS bug.
 * @param id - the preset id.
 * @returns the data URL, or '' when the id is unknown.
 */
export function presetWallpaperUrl(id: string): string {
  const preset = WALLPAPER_PRESETS.find(entry => entry.id === id)
  if (preset === undefined) return ''
  const mid = preset.mid ?? preset.to
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" preserveAspectRatio="xMidYMid slice">`
    + `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">`
    + `<stop offset="0" stop-color="${preset.from}"/>`
    + `<stop offset="0.55" stop-color="${mid}"/>`
    + `<stop offset="1" stop-color="${preset.to}"/>`
    + `</linearGradient>`
    + `<radialGradient id="r" cx="0.28" cy="0.18" r="0.7">`
    + `<stop offset="0" stop-color="#ffffff" stop-opacity="0.42"/>`
    + `<stop offset="1" stop-color="#ffffff" stop-opacity="0"/>`
    + `</radialGradient></defs>`
    + `<rect width="1600" height="900" fill="url(#g)"/>`
    + `<rect width="1600" height="900" fill="url(#r)"/>`
    + `</svg>`
  // Base64 rather than percent-encoding: the payload is ASCII and short, and a
  // data URL with `#` or `%` in it is a classic way to break `img.src`.
  return `data:image/svg+xml;base64,${base64(svg)}`
}

/**
 * Base64-encode an ASCII string.
 *
 * `btoa` needs a byte string; the SVG above is pure ASCII, so this is exact. A
 * non-ASCII glyph would throw, which is why the author strings stay Latin.
 * @param text - the payload.
 * @returns its base64 form.
 */
function base64(text: string): string {
  if (typeof btoa === 'function') return btoa(text)
  // Tests run in a jsdom without `btoa` in some configurations; a marker that is
  // obviously not a URL is better than a crash on import.
  return ''
}

/** Read the library, filling anything missing. */
export function readLibrary(): MediaLibrary {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY)
    if (raw === null) return { images: [], videos: [] }
    const stored = JSON.parse(raw) as Partial<MediaLibrary>
    const clean = (list: unknown): MediaEntry[] => {
      if (!Array.isArray(list)) return []
      return list
        .filter((entry): entry is MediaEntry => {
          if (typeof entry !== 'object' || entry === null) return false
          const record = entry as Partial<MediaEntry>
          return typeof record.id === 'string' && record.id !== ''
            && typeof record.name === 'string'
            && (record.kind === 'image' || record.kind === 'video')
            && typeof record.addedAt === 'number'
        })
        .sort((a, b) => a.addedAt - b.addedAt)
    }
    return { images: clean(stored.images), videos: clean(stored.videos) }
  } catch {
    return { images: [], videos: [] }
  }
}

/** Store the library list (the bytes are elsewhere). */
export function writeLibrary(value: MediaLibrary): void {
  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(value))
  } catch {
    /* in-memory state still applies */
  }
}

/**
 * Whether a marker names a library entry.
 * @param marker - a stored wallpaper marker.
 * @returns true for `lib:<id>`.
 */
export function isLibraryMarker(marker: string): boolean {
  return marker.startsWith(LIB_MARKER)
}

/**
 * The library entry id inside a marker.
 * @param marker - a stored wallpaper marker.
 * @returns the id, or '' when it is not a library marker.
 */
export function libraryIdOf(marker: string): string {
  return isLibraryMarker(marker) ? marker.slice(LIB_MARKER.length) : ''
}

/**
 * Resolve a marker to a URL that needs no asynchronous work.
 *
 * Only the presets: everything else is a blob and has to be read first, which is
 * the layer's job. Kept separate so the layer can decide before it awaits.
 * @param marker - a stored wallpaper marker.
 * @returns a data URL, or ''.
 */
export function syncWallpaperUrl(marker: string): string {
  return marker.startsWith(PRESET_MARKER) ? presetWallpaperUrl(marker.slice(PRESET_MARKER.length)) : ''
}

/**
 * Collect the old single-slot picture into the library on first run.
 *
 * The picture was a data URL in localStorage with no name and no id. Wrapping it in
 * an entry is what lets the library manage it — otherwise the first wallpaper a
 * reader ever chose would be the one entry they could not delete.
 * @returns the imported entry, or null when there was nothing to import.
 */
export function legacyImageEntry(): { entry: MediaEntry; dataUrl: string } | null {
  for (const key of LEGACY_IMAGE_KEYS) {
    try {
      const raw = localStorage.getItem(key)
      if (raw === null) continue
      const value = JSON.parse(raw) as { image?: unknown }
      if (typeof value.image !== 'string' || !value.image.startsWith('data:image/')) continue
      return {
        entry: {
          id: `i${Date.now().toString(36)}legacy`,
          name: '导入的图片',
          kind: 'image',
          addedAt: Date.now(),
        },
        dataUrl: value.image,
      }
    } catch {
      /* a corrupt slot is skipped */
    }
  }
  return null
}
