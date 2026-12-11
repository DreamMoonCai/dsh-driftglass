/**
 * One picture or film, drawn from whatever marker the settings hold.
 *
 * Every surface that shows a chosen backdrop — the card's preview, a library tile —
 * faces the same problem: a marker is not a URL. A preset resolves synchronously
 * (`preset:` → a data URL this repo generates), a library entry is a blob in
 * IndexedDB (`lib:` → an async read), and the two era-one forms (`idb:`, `fsa:`) and
 * a pasted `data:` URL are all still legal.
 *
 * So the resolution lives here once. The alternative was what the card did before:
 * resolve only the synchronous cases and draw a placeholder plate for the rest,
 * which meant the preview of a picture the reader had just picked was an empty box
 * with a square in it — the single case where a preview matters most.
 */
import { useEffect, useState } from 'react'
import type { ReactElement } from 'react'
import {
  LIB_MARKER,
  PRESET_MARKER,
  isLibraryMarker,
  libraryIdOf,
  presetWallpaperUrl,
} from './media-library.ts'
import { loadMediaBlob } from './wallpaper-store.ts'
import css from './page.module.css'

/** Which element a marker needs. */
export type MediaKindLike = 'image' | 'video'

/** What the caller draws it as. */
export interface MediaThumbProps {
  /** The stored marker: a preset, a library entry, a data URL, or ''. */
  marker: string
  /** Picture or film, decided by the caller from the marker's own prefix. */
  kind: MediaKindLike
  /** Class for the drawn element. */
  className: string
  /** Class for the stand-in plate, drawn until the bytes resolve. */
  plateClassName: string
  /** Alt text; the cards pass '' because the name is printed beside them. */
  alt?: string
  /** Muted playback for films. */
  muted?: boolean
}

/**
 * Resolve one marker to a URL.
 *
 * A preset needs no read; a library entry does. `''` means "nothing to draw", and
 * the caller gets a plate instead — never a blank box, because an empty box reads as
 * a failed load.
 * @param marker - the stored marker.
 * @returns the URL, or '' while unknown.
 */
export function useMediaUrl(marker: string): string {
  const [url, setUrl] = useState('')
  useEffect(() => {
    // A preset is a generated data URL, so it lands on the first render rather than
    // through an effect: the preview is what the reader is judging, and one frame of
    // empty box is one frame too many.
    const preset = marker.startsWith(PRESET_MARKER) ? presetWallpaperUrl(marker.slice(PRESET_MARKER.length)) : ''
    if (preset !== '') {
      setUrl(preset)
      return
    }
    if (marker.startsWith('data:')) {
      setUrl(marker)
      return
    }
    if (!isLibraryMarker(marker)) {
      // `idb:` and `fsa:` name an era-one video whose bytes a separate store owns;
      // this component only draws what it can resolve itself.
      setUrl('')
      return
    }
    let alive = true
    let made = ''
    void loadMediaBlob(libraryIdOf(marker)).then((blob) => {
      if (blob === null || !alive) return
      made = URL.createObjectURL(blob)
      setUrl(made)
    })
    return () => {
      alive = false
      if (made !== '') URL.revokeObjectURL(made)
    }
  }, [marker])
  return url
}

/**
 * Draw one marker.
 * @param props - the marker, its kind and the two class names.
 * @returns the element, or the stand-in plate while it is unresolved.
 */
export function MediaThumb({
  marker, kind, className, plateClassName, alt = '', muted = true,
}: MediaThumbProps): ReactElement {
  const url = useMediaUrl(marker)
  if (url === '') return <span className={plateClassName} data-kind={kind} />
  if (kind === 'video') {
    // `playsInline` and no controls: this is a picture of the film, not a player.
    return <video className={className} src={url} muted={muted} playsInline loop autoPlay />
  }
  return <img className={className} src={url} alt={alt} />
}

/** Whether a marker names a film that this component can draw. */
export function drawableKind(marker: string): MediaKindLike {
  if (marker.startsWith(`${LIB_MARKER}v`)) return 'video'
  return 'image'
}

// `css` is imported for the callers' convenience: a page module class passed in from
// another file would otherwise force every caller to import the sheet as well.
export { css as mediaCss }
