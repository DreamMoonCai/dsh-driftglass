/**
 * The backdrop library, in the page's own right sidebar.
 *
 * Four decisions shape this pane.
 *
 * It is a DRAWER rather than a grid inside the card: the card already carries the
 * preview and the knobs, and a grid of thumbnails under them pushed the knobs below
 * the fold.
 *
 * It lists ONE KIND at a time. A picture mode shows the presets and the imported
 * pictures; a film mode shows the imported films. A mixed list made the reader scan
 * past rows that could not apply to the slot they were editing.
 *
 * Deletion is PER ENTRY, not a mode: the list is a short column with one × on each
 * row, which is unambiguous and needs no confirmation dialog for a single item the
 * reader can see.
 *
 * The previews are big. A 34px band cannot be judged, and the point of the drawer is
 * to choose by looking.
 */
import { useEffect, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import type { AquaPageComponentProps } from './page-props.ts'
import type { AquaLocaleKey } from './locales.ts'
import {
  PRESET_MARKER,
  entriesFor,
  presetWallpaperUrl,
  presetsFor,
  type MediaKind,
} from './media-library.ts'
import { loadMediaBlob } from './wallpaper-store.ts'
import { SideSheet } from './side-sheet.tsx'
import css from './page.module.css'

/** What the drawer needs beyond the page's own props. */
export interface MediaLibraryPaneProps extends AquaPageComponentProps {
  /** Whether it is showing. */
  open: boolean
  /** Close it. */
  onClose: () => void
  /** Which scheme's slot is being edited. */
  scheme: 'light' | 'dark'
  /** Which kind the slot wants: a picture mode lists pictures, a film mode films. */
  mode: MediaKind
}

/**
 * One imported picture's own thumbnail.
 *
 * The bytes are in IndexedDB, so a row has to read them before it can draw: a
 * gradient plate with a glyph in it tells the reader nothing about which picture
 * this is, which is the one question a chooser has to answer. The object URL is
 * revoked on unmount and on every re-read, or a long session of imports leaks one
 * blob per row.
 * @param props - the entry id.
 * @returns the thumbnail, or a plate until the read lands.
 */
function LibraryThumb({ id }: { id: string }): ReactElement {
  const [url, setUrl] = useState('')
  useEffect(() => {
    let alive = true
    let made = ''
    void loadMediaBlob(id).then((blob) => {
      if (blob === null || !alive) return
      made = URL.createObjectURL(blob)
      setUrl(made)
    })
    return () => {
      alive = false
      if (made !== '') URL.revokeObjectURL(made)
    }
  }, [id])
  return url === ''
    ? <span className={css.libTileMedia} data-kind="image" />
    : <img className={css.libTileImg} src={url} alt="" />
}

/** A closing cross. */
function CloseIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none">
      <path d="M4.4 4.4l7.2 7.2M11.6 4.4l-7.2 7.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Render the drawer.
 *
 * `busy` is one flag for the whole pane rather than one per row: the writes go to
 * the same IndexedDB and two in flight at once would race the list they both rewrite.
 * @param props - the page's injected face plus the drawer's own state.
 * @returns the pane.
 */
export function MediaLibraryPane(props: MediaLibraryPaneProps): ReactElement {
  const { t, useStore, open, onClose, scheme, mode, addMedia, removeMedia, setWallpaper, setBackground } = props
  const library = useStore(s => s.library)
  const wallpapers = useStore(s => s.wallpapers)
  const current = wallpapers[scheme].image
  const [busy, setBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement | null>(null)
  const images = mode === 'image'
  // The list is the board's own: a picture imported under the light board does not
  // appear while the dark one is on, and the presets are split the same way. A
  // shared list offered rows whose effect on this board is the reason to avoid them.
  const rows = entriesFor(library, mode, scheme)
  const presets = presetsFor(scheme)

  /** Import one file, then select it: adding and not seeing it reads as a failure. */
  const onFile = async (file: File): Promise<void> => {
    setBusy(true)
    try {
      const entry = await addMedia(file, mode)
      if (entry !== null) {
        setWallpaper(`lib:${entry.id}`, scheme)
        setBackground(mode)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <SideSheet open={open} onClose={onClose} label={t(images ? 'aqua.libTitle' : 'aqua.libVideoTitle')}>
      <div className={css.paneHead}>
        <div className={css.cardHeadText}>
          <div className={css.sectionTitle}>{t(images ? 'aqua.libImages' : 'aqua.libVideos')}</div>
          <div className={css.sectionHint}>{t(images ? 'aqua.libHint' : 'aqua.libVideoHint')}</div>
        </div>
        <button type="button" className={css.paneClose} aria-label={t('aqua.paneClose')} onClick={onClose}>
          <CloseIcon />
        </button>
      </div>

      <div className={css.paneSection}>
        {/* The presets are pictures, so they belong to the picture mode only. A film
            slot listing them would offer rows that cannot apply to it. */}
        {images && (
          <>
            <div className={css.libGroupTitle}>{t('aqua.libPresets')}</div>
            <div className={css.libGridWide}>
              {presets.map(preset => {
                const marker = `${PRESET_MARKER}${preset.id}`
                const active = current === marker
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={active ? css.libTileOn : css.libTile}
                    aria-pressed={active}
                    onClick={() => {
                      setWallpaper(marker, scheme)
                      setBackground('image')
                    }}
                  >
                    <img className={css.libTileImg} src={presetWallpaperUrl(preset.id)} alt="" />
                    <span className={css.libTileName}>{t(preset.label as AquaLocaleKey)}</span>
                  </button>
                )
              })}
            </div>
          </>
        )}

        <div className={css.libGroupTitle}>{t(images ? 'aqua.libMineImages' : 'aqua.libMineVideos')}</div>
        <div className={css.libGridWide}>
          {rows.map(entry => {
            const active = current === `lib:${entry.id}`
            return (
              <div key={entry.id} className={active ? css.libTileOn : css.libTile}>
                <button
                  type="button"
                  className={css.libTilePick}
                  aria-pressed={active}
                  title={entry.name}
                  onClick={() => {
                    setWallpaper(`lib:${entry.id}`, scheme)
                    setBackground(mode)
                  }}
                >
                  {entry.kind === 'image'
                    // A picture reads its own bytes: the row has to show the picture.
                    ? <LibraryThumb id={entry.id} />
                    // A film keeps a glyph: a video element per row would decode one
                    // each, and the chooser is a list, not a player.
                    : <span className={css.libTileMedia} data-kind="video"><span className={css.libFilm} /></span>}
                  <span className={css.libTileName}>{entry.name}</span>
                </button>
                <button
                  type="button"
                  className={css.libRemove}
                  aria-label={`${t('aqua.libRemove')} ${entry.name}`}
                  disabled={busy}
                  onClick={() => { void (async () => { setBusy(true); await removeMedia(entry.id); setBusy(false) })() }}
                >
                  ×
                </button>
              </div>
            )
          })}
          <button
            type="button"
            className={css.libAdd}
            disabled={busy}
            onClick={() => { fileInput.current?.click() }}
          >
            <span className={css.libPlus} />
            <span className={css.libAddName}>{t(images ? 'aqua.libAddImage' : 'aqua.libAddVideo')}</span>
          </button>
        </div>

        <input
          ref={fileInput}
          type="file"
          accept={images ? 'image/*' : 'video/mp4,video/webm,video/ogg,video/quicktime'}
          className={css.fileInput}
          onChange={(event) => {
            const file = event.target.files?.[0]
            // Clearing the input is what lets the same file be re-picked after a
            // rejection; without it the change event never fires twice.
            event.target.value = ''
            if (file !== undefined) void onFile(file)
          }}
        />
      </div>
    </SideSheet>
  )
}
