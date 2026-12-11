/**
 * One pane's text settings, opened by clicking that pane on the window map.
 *
 * This is the shape the press page already uses: a map of the real panes, and a
 * side sheet per pane. It replaced a column of five blocks with two selects and a
 * colour each, which asked the reader to translate "left rail" into a location
 * themselves.
 *
 * The follow control is the theme page's ink channel, plus this pane's own switch
 * inside it: the channel says "the theme owns text ink", and the per-pane switch
 * says which panes take it. Both are the same flags the theme page shows, so the
 * summary and the pane can never disagree.
 */
import type { ReactElement } from 'react'
import type { EffectScheme } from './effect-tuning.ts'
import type { AquaPageComponentProps } from './page-props.ts'
import { REGION_WEIGHT_STOPS } from './text-tuning.ts'
import type { InkRegion, RegionWeight } from './text-tuning.ts'
import { channelOn } from './theme-preset.ts'
import { SideSheet } from './side-sheet.tsx'
import { FollowButton } from './AquaControls.tsx'
import css from './page.module.css'

/** What the pane needs beyond the page's own props. */
export interface InkPaneProps extends AquaPageComponentProps {
  /** Which pane of the window this is. */
  id: InkRegion
  /** Whether the pane is showing. */
  open: boolean
  /** Close it. */
  onClose: () => void
  /** The pane's name, translated. */
  title: string
  /** One line under the title. */
  hint: string
}

/** A closing cross. */
function CloseIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none">
      <path d="M4.4 4.4l7.2 7.2M11.6 4.4l-7.2 7.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

/** The two weight columns. `ink` is not one of them. */
type WeightColumn = keyof Omit<RegionWeight, 'ink'>

/**
 * Render one pane's text settings.
 * @param props - the page's injected face, the pane id and its copy.
 * @returns the pane.
 */
export function InkPane(props: InkPaneProps): ReactElement {
  const {
    t, useStore, open, onClose, id, title, hint,
    setRegionWeight, setRegionInk, setThemeChannel, setThemeRegion,
  } = props
  const dark = useStore(s => s.dark)
  const record = useStore(s => s.text.regions[id])
  const theme = useStore(s => s.theme)
  const scheme: EffectScheme = dark ? 'dark' : 'light'
  // Two flags, and both are the theme page's own: the ink channel decides whether any
  // pane takes the preset's ink, and this pane's switch decides whether THIS one
  // does. The button below writes the second so a single pane can opt out without
  // turning the channel off for the whole app — which is what the theme page's
  // per-pane row lists.
  const inkChannel = channelOn(theme, 'ink')
  const following = inkChannel && theme.regions[id] !== false
  const columns: ReadonlyArray<{ id: WeightColumn; label: string }> = [
    { id: 'body', label: t('aqua.inkColumnBody') },
    { id: 'heading', label: t('aqua.inkColumnHeading') },
  ]

  return (
    <SideSheet open={open} onClose={onClose} label={title}>
      <div className={css.paneHead}>
        <div className={css.cardHeadText}>
          <div className={css.sectionTitle}>{title}</div>
          <div className={css.sectionHint}>{hint}</div>
        </div>
        <button type="button" className={css.paneClose} aria-label={t('aqua.paneClose')} onClick={onClose}>
          <CloseIcon />
        </button>
      </div>

      <div className={css.paneSection} aria-label={title}>
        <section className={css.paneCard} data-dsh-theme-card>
          {columns.map(column => (
            <label key={column.id} className={css.inkRow}>
              <span className={css.inkLabel}>{column.label}</span>
              <select
                className={css.fontSelect}
                aria-label={`${title} ${column.label}`}
                value={record[column.id]}
                onChange={(event) => { setRegionWeight(id, column.id, Number(event.target.value)) }}
              >
                {/* 0 is a real value: it means "follow the global pair", and the
                    stylesheet reads it by the absence of the property. */}
                <option value={0}>{t('aqua.inkFollowGlobal')}</option>
                {REGION_WEIGHT_STOPS.map(stop => (
                  <option key={stop} value={stop}>{stop}</option>
                ))}
              </select>
            </label>
          ))}
          <div className={css.rowHead}>
            <span className={css.sectionTitle}>{t('aqua.inkRegionInk')}</span>
            <FollowButton
              following={following}
              followingLabel={t('aqua.unfollowTheme')}
              followingOffLabel={t('aqua.followTheme')}
              // Following means "this pane takes the theme's ink", so cancelling is
              // this pane opting out — the channel stays on for the others, which is
              // exactly the row the theme page draws per pane.
              onToggle={() => { setThemeRegion(id, !following) }}
              // With no preset there is no colour to take, so the button says so
              // rather than pretending the pane is following nothing.
              available={theme.preset !== '' && inkChannel}
            />
          </div>
          <div className={css.sectionHint}>
            {theme.preset === ''
              ? t('aqua.followNeedsTheme')
              : inkChannel
                ? t(following ? 'aqua.inkRegionThemed' : 'aqua.followFreeHint')
                : t('aqua.followChannelOff')}
          </div>

          <label className={css.inkRow}>
            <span className={css.inkLabel}>{t('aqua.inkRegionInkOwn')}</span>
            <input
              type="color"
              className={css.inkSwatch}
              aria-label={`${title} ${t('aqua.inkRegionInkOwn')}`}
              value={record.ink[scheme] === '' ? '#808080' : record.ink[scheme]}
              disabled={following}
              onChange={(event) => { setRegionInk(id, event.target.value, scheme) }}
            />
            {record.ink[scheme] !== '' && !following && (
              <button
                type="button"
                className={css.footToggle}
                onClick={() => { setRegionInk(id, '', scheme) }}
              >
                {t('aqua.resetToPalette')}
              </button>
            )}
          </label>
        </section>
      </div>
    </SideSheet>
  )
}
