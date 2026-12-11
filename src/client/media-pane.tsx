/**
 * The backdrop library, in the page's own right sidebar.
 *
 * Two decisions shape this pane.
 *
 * It is a DRAWER rather than a grid inside the card. The card already carries the
 * preview and the knobs; a grid of thumbnails under them pushed the knobs below the
 * fold on a laptop, and the reader had to scroll past every picture they owned to
 * reach blur. The rail's left edge is the page's own side sheet, which already
 * exists for the effect panes.
 *
 * Deletion is PER ENTRY, not a mode. The reference implementation switches the grid
 * into a multi-select and asks `window.confirm` before deleting. That is the right
 * shape when the grid is the whole page; here the list is a short column with one
 * × on each row, which is unambiguous and needs no confirmation for a single item
 * the reader can see.
 */
import { useRef, useState } from 'react'
import type { ReactElement } from 'react'
import type { AquaPageComponentProps } from './page-props.ts'
import type { AquaLocaleKey } from './locales.ts'
import {
  PRESET_MARKER,
  WALLPAPER_PRESETS,
  presetWallpaperUrl,
  type MediaEntry,
  type MediaKind,
} from './media-library.ts'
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
 * the same IndexedDB and two in flight at once would race the list they both
 * rewrite.
 * @param props - the page's injected face plus the drawer's own state.
 * @returns the pane.
 */
export function MediaLibraryPane(props: MediaLibraryPaneProps): ReactElement {
  const { t, useStore, open, onClose, scheme, addMedia, removeMedia, setWallpaper, setBackground } = props
  const library = useStore(s => s.library)
  const wallpapers = useStore(s => s.wallpapers)
  const current = wallpapers[scheme].image
  const [busy, setBusy] = useState(false)
  const imageInput = useRef<HTMLInputElement | null>(null)
  const videoInput = useRef<HTMLInputElement | null>(null)

  /** Import one file, then select it: adding and not seeing it reads as a failure. */
  const onFile = async (file: File, kind: MediaKind): Promise<void> => {
    setBusy(true)
    try {
      const entry = await addMedia(file, kind)
      if (entry !== null) {
        setWallpaper(`lib:${entry.id}`, scheme)
        setBackground('wallpaper')
      }
    } finally {
      setBusy(false)
    }
  }

  /** Render one entry's thumbnail. Videos get a film glyph: decoding a first
   *  frame per row would cost a video element each and this list is not a player. */
  const thumb = (entry: MediaEntry): ReactElement => (
    <span className={css.libThumb} data-kind={entry.kind}>
      {entry.kind === 'video' ? <span className={css.libFilm} /> : null}
    </span>
  )

  return (
    <SideSheet open={open} onClose={onClose} label={t('aqua.libTitle')}>
      <div className={css.paneHead}>
        <div className={css.cardHeadText}>
          <div className={css.sectionTitle}>{t('aqua.libTitle')}</div>
          <div className={css.sectionHint}>{t('aqua.libHint')}</div>
        </div>
        <button type="button" className={css.paneClose} aria-label={t('aqua.paneClose')} onClick={onClose}>
          <CloseIcon />
        </button>
      </div>

      <div className={css.paneSection}>
        <div className={css.libGroupTitle}>{t('aqua.libPresets')}</div>
        <div className={css.libGrid}>
          {WALLPAPER_PRESETS.map(preset => {
            const marker = `${PRESET_MARKER}${preset.id}`
            const active = current === marker
            return (
              <button
                key={preset.id}
                type="button"
                className={active ? css.libCellOn : css.libCell}
                aria-pressed={active}
                title={t(preset.label as AquaLocaleKey)}
                onClick={() => {
                  setWallpaper(marker, scheme)
                  setBackground('wallpaper')
                }}
              >
                <img className={css.libImg} src={presetWallpaperUrl(preset.id)} alt="" />
                <span className={css.libName}>{t(preset.label as AquaLocaleKey)}</span>
              </button>
            )
          })}
        </div>

        <div className={css.libGroupTitle}>{t('aqua.libImages')}</div>
        <div className={css.libGrid}>
          {library.images.map(entry => {
            const active = current === `lib:${entry.id}`
            return (
              <div key={entry.id} className={active ? css.libCellOn : css.libCell}>
                <button
                  type="button"
                  className={css.libPick}
                  aria-pressed={active}
                  title={entry.name}
                  onClick={() => {
                    setWallpaper(`lib:${entry.id}`, scheme)
                    setBackground('wallpaper')
                  }}
                >
                  {thumb(entry)}
                  <span className={css.libName}>{entry.name}</span>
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
            onClick={() => { imageInput.current?.click() }}
          >
            <span className={css.libPlus} />
            <span className={css.libName}>{t('aqua.libAddImage')}</span>
          </button>
        </div>

        <div className={css.libGroupTitle}>{t('aqua.libVideos')}</div>
        <div className={css.libGrid}>
          {library.videos.map(entry => {
            const active = current === `lib:${entry.id}`
            return (
              <div key={entry.id} className={active ? css.libCellOn : css.libCell}>
                <button
                  type="button"
                  className={css.libPick}
                  aria-pressed={active}
                  title={entry.name}
                  onClick={() => {
                    setWallpaper(`lib:${entry.id}`, scheme)
                    setBackground('wallpaper')
                  }}
                >
                  {thumb(entry)}
                  <span className={css.libName}>{entry.name}</span>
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
            onClick={() => { videoInput.current?.click() }}
          >
            <span className={css.libPlus} />
            <span className={css.libName}>{t('aqua.libAddVideo')}</span>
          </button>
        </div>

        <input
          ref={imageInput}
          type="file"
          accept="image/*"
          className={css.fileInput}
          onChange={(event) => {
            const file = event.target.files?.[0]
            // Clearing the input is what lets the same file be re-picked after a
            // rejection; without it the change event never fires twice.
            event.target.value = ''
            if (file !== undefined) void onFile(file, 'image')
          }}
        />
        <input
          ref={videoInput}
          type="file"
          accept="video/mp4,video/webm,video/ogg,video/quicktime"
          className={css.fileInput}
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file !== undefined) void onFile(file, 'video')
          }}
        />
      </div>
    </SideSheet>
  )
}
