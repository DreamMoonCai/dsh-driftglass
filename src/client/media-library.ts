/**
 * The backdrop library: every picture and film the reader has brought in, plus a
 * few presets that are generated rather than shipped.
 *
 * Four things shape this module.
 *
 * 1. BYTES DO NOT GO IN localStorage. Its quota is about 5 MB and a single photo
 *    is most of that, so only a marker is stored there and the bytes live in
 *    IndexedDB. The marker is `lib:<id>`.
 *
 * 2. THE LIBRARY IS PER SCHEME. A picture that reads on the light board is usually
 *    wrong on the dark one, and the app already keeps its backdrops per scheme
 *    everywhere else. So an entry records the scheme it was added under, and each
 *    board lists only its own. Same for the presets: they are a light set and a
 *    dark set, not one set tinted twice.
 *
 * 3. PRESETS ARE DRAWN, NOT BUNDLED. A gradient is a hundred bytes of SVG and needs
 *    no build step, so the presets here are generated gradients rather than six
 *    base64 WebP files.
 *
 * 4. A DELETED ENTRY MUST NOT LEAK. Every record is deleted from IndexedDB AND from
 *    the list; an entry whose marker no longer resolves silently falls back to the
 *    fluid board, which reads as "my wallpaper disappeared" rather than as an
 *    error. Keeping the two in step is this module's whole job.
 */

/** Which kind of media one library entry is. */
export type MediaKind = 'image' | 'video'

/** Which board an entry belongs to. */
export type MediaScheme = 'light' | 'dark'

/** One entry in the library. */
export interface MediaEntry {
  /** Stable id; the marker is `lib:<id>`. */
  id: string
  /** What the reader called it (the file name, trimmed). */
  name: string
  /** Picture or film. */
  kind: MediaKind
  /** Which board it was added under. */
  scheme: MediaScheme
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
/**
 * The keys the single-slot era used, read once so an upgrade keeps its picture.
 *
 * Both schemes wrote the same two keys at different times, so the migration reads
 * them together: whichever is non-empty becomes the entry for its own board.
 */
const LEGACY_KEYS: ReadonlyArray<{ key: string; scheme: MediaScheme }> = [
  { key: 'dsh.ui-aqua.wallpaperLight', scheme: 'light' },
  { key: 'dsh.ui-aqua.wallpaper', scheme: 'dark' },
]

/** The two stops of a generated gradient. */
export interface PresetStops {
  /** Upper-left stop. */
  from: string
  /** An optional middle stop, so the board has a direction. */
  mid?: string
  /** Lower-right stop. */
  to: string
}

/**
 * A generated preset.
 *
 * `scheme` rather than a pair of stop sets: a wash built to glow under light text
 * is not the same picture darkened, and offering a dark preset on the light board
 * was exactly the mismatch this split removes.
 */
export interface WallpaperPreset extends PresetStops {
  id: string
  label: string
  scheme: MediaScheme
}

/**
 * The shipped gradients.
 *
 * Light presets are pale and open, because the glass on that board is a white
 * frost and a dark picture would show through it as a grey smear. Dark presets are
 * deep and saturated for the same reason in reverse.
 */
export const WALLPAPER_PRESETS: readonly WallpaperPreset[] = [
  { id: 'dawn', label: 'aqua.presetDawn', scheme: 'light', from: '#F6D9C4', mid: '#E8B9A8', to: '#B79AD8' },
  { id: 'lagoon', label: 'aqua.presetLagoon', scheme: 'light', from: '#BFE6E2', mid: '#82C4C8', to: '#3D7FA8' },
  { id: 'ember', label: 'aqua.presetEmber', scheme: 'light', from: '#F3C9A0', mid: '#DE8E63', to: '#8E3B2E' },
  { id: 'moss', label: 'aqua.presetMoss', scheme: 'light', from: '#D6E6C4', mid: '#9DC08B', to: '#4A7250' },
  { id: 'silk', label: 'aqua.presetSilk', scheme: 'light', from: '#EEF1F8', mid: '#D3DCEC', to: '#A8BBD8' },
  { id: 'bloom', label: 'aqua.presetBloom', scheme: 'light', from: '#F7E4EE', mid: '#E3BBD4', to: '#9E7BB5' },
  { id: 'dusk', label: 'aqua.presetDusk', scheme: 'dark', from: '#2A3A5C', mid: '#3F5A80', to: '#16233A' },
  { id: 'abyss', label: 'aqua.presetAbyss', scheme: 'dark', from: '#0E2A46', mid: '#123B5C', to: '#07131F' },
  { id: 'midnight', label: 'aqua.presetMidnight', scheme: 'dark', from: '#1B2233', mid: '#232D45', to: '#0B0F18' },
  { id: 'cove', label: 'aqua.presetCove', scheme: 'dark', from: '#123634', mid: '#174A45', to: '#07191A' },
  { id: 'wine', label: 'aqua.presetWine', scheme: 'dark', from: '#3A1626', mid: '#4E1C31', to: '#180910' },
  { id: 'steel', label: 'aqua.presetSteel', scheme: 'dark', from: '#24282E', mid: '#333940', to: '#101317' },
]

/**
 * The presets that belong to one board.
 * @param scheme - which board.
 * @returns that board's presets, in table order.
 */
export function presetsFor(scheme: MediaScheme): readonly WallpaperPreset[] {
  return WALLPAPER_PRESETS.filter(preset => preset.scheme === scheme)
}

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
  // The highlight is a light splash on a pale board and a dim one on a dark board:
  // the same 42% white over `#0B0F18` read as a fog patch.
  const highlight = preset.scheme === 'light' ? 0.42 : 0.14
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" preserveAspectRatio="xMidYMid slice">`
    + `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">`
    + `<stop offset="0" stop-color="${preset.from}"/>`
    + `<stop offset="0.55" stop-color="${mid}"/>`
    + `<stop offset="1" stop-color="${preset.to}"/>`
    + `</linearGradient>`
    + `<radialGradient id="r" cx="0.28" cy="0.18" r="0.7">`
    + `<stop offset="0" stop-color="#ffffff" stop-opacity="${highlight}"/>`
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
  // A test environment without `btoa`: a marker that is obviously not a URL is
  // better than a crash on import.
  return ''
}

/**
 * Read the library, filling anything missing.
 *
 * Records written before the split have no `scheme`. They were added on whichever
 * board was active at the time and there is no way to tell now, so they default to
 * light — the board the era-one page opened on.
 * @returns the stored list, cleaned.
 */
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
        .map((entry): MediaEntry => ({
          ...entry,
          scheme: entry.scheme === 'dark' ? 'dark' : 'light',
        }))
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
 * One board's entries of one kind.
 * @param library - the whole list.
 * @param kind - pictures or films.
 * @param scheme - which board.
 * @returns that board's rows, oldest first.
 */
export function entriesFor(library: MediaLibrary, kind: MediaKind, scheme: MediaScheme): MediaEntry[] {
  const list = kind === 'video' ? library.videos : library.images
  return list.filter(entry => entry.scheme === scheme)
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
 * Collect the old single-slot pictures into the library on first run.
 *
 * The picture was a data URL in localStorage with no name and no id. Wrapping each
 * one in an entry is what lets the library manage it — otherwise the first
 * wallpaper a reader ever chose would be the one entry they could not delete. Both
 * legacy keys are read, because the two eras wrote different ones.
 * @param existing - the library already read, so a second run adds nothing.
 * @returns the entries to import, newest last.
 */
export function legacyImageEntries(existing: MediaLibrary): Array<{ entry: MediaEntry; dataUrl: string }> {
  const out: Array<{ entry: MediaEntry; dataUrl: string }> = []
  for (const { key, scheme } of LEGACY_KEYS) {
    try {
      const raw = localStorage.getItem(key)
      if (raw === null) continue
      const value = JSON.parse(raw) as { image?: unknown }
      if (typeof value.image !== 'string' || !value.image.startsWith('data:image/')) continue
      const id = `i${Date.now().toString(36)}legacy${scheme}`
      if (existing.images.some(entry => entry.id === id)) continue
      out.push({
        entry: { id, name: '导入的图片', kind: 'image', scheme, addedAt: Date.now() },
        dataUrl: value.image,
      })
    } catch {
      /* a corrupt slot is skipped */
    }
  }
  return out
}
