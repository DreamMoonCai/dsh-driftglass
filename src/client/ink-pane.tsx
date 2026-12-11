/**
 * One pane's text settings, opened by clicking that pane on the window map.
 *
 * This is the shape the press page already uses: a map of the real panes, and a
 * side sheet per pane. It replaced a column of five blocks with two selects and a
 * colour each, which asked the reader to translate "left rail" into a location
 * themselves.
 */
import type { ReactElement } from 'react'
import type { EffectScheme } from './effect-tuning.ts'
import type { AquaPageComponentProps } from './page-props.ts'
import { REGION_WEIGHT_STOPS } from './text-tuning.ts'
import type { InkRegion, RegionWeight } from './text-tuning.ts'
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
  const { t, useStore, open, onClose, id, title, hint, setRegionWeight, setRegionInk } = props
  const dark = useStore(s => s.dark)
  const record = useStore(s => s.text.regions[id])
  const theme = useStore(s => s.theme)
  const scheme: EffectScheme = dark ? 'dark' : 'light'
  // The theme's ink beats a hand-picked one, and the switch that governs it lives on
  // the theme page. Saying so here is what keeps a dead colour picker from reading as
  // a bug.
  const themed = theme.preset !== '' && theme.channels.ink !== false && theme.regions[id] !== false
  // Whether this pane has an ink of its own to hand back. A pane following the
  // palette has nothing to cancel, so the button offers the other direction.
  const own = record.ink[scheme] !== ''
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
          <label className={css.inkRow}>
            <span className={css.inkLabel}>{t('aqua.inkRegionInk')}</span>
            <input
              type="color"
              className={css.inkSwatch}
              aria-label={`${title} ${t('aqua.inkRegionInk')}`}
              value={record.ink[scheme] === '' ? '#808080' : record.ink[scheme]}
              disabled={themed}
              onChange={(event) => { setRegionInk(id, event.target.value, scheme) }}
            />
            {/* Same control as the other colour rows: 取消跟随 while this pane has an ink
                of its own, 跟随主题 while it takes the palette's. A pane the theme drives
                has nothing to hand back, so the button is dead until the theme's switch
                for this pane is off — which the hint below says. */}
            <FollowButton
              following={!own}
              followingLabel={t('aqua.unfollowTheme')}
              followingOffLabel={t('aqua.followTheme')}
              onToggle={() => { setRegionInk(id, '', scheme) }}
              available={!themed}
            />
          </label>
          {themed && <div className={css.sectionHint}>{t('aqua.inkRegionThemed')}</div>}
        </section>
      </div>
    </SideSheet>
  )
}
