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
import { REGION_WEIGHT_STOPS, TEXT_DEFAULTS } from './text-tuning.ts'
import type { InkRegion, RegionWeight } from './text-tuning.ts'
import type { InkLayer } from './ink-tree.ts'
import { LayerRoles } from './layer-ink.tsx'
import { channelOn } from './theme-preset.ts'
import { SideSheet } from './side-sheet.tsx'
import { ColourRow } from './AquaControls.tsx'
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
 * The layer whose roles a pane also edits, when it has one.
 *
 * Only the two rails get this: a rail is a LAYER of the window (`sidebar`,
 * `rightbar`), so its pane shows both what the rail does as a whole and what one pane
 * inside it does. The header, the composer and the environment card are panes of the
 * conversation layer, and that layer's own editor is the session pane — repeating it
 * here would be three copies of one control set.
 */
const PANE_LAYER: Partial<Record<InkRegion, InkLayer>> = {
  sidebar: 'sidebar',
  rightbar: 'rightbar',
}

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
  // Same fallback as the press pane: a region this build added has no stored record.
  const record = useStore(s => s.text.regions[id]) ?? TEXT_DEFAULTS.regions[id]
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
          <div className={css.sectionHint}>
            {theme.preset === ''
              ? t('aqua.followNeedsTheme')
              : inkChannel
                ? t(following ? 'aqua.inkRegionThemed' : 'aqua.followFreeHint')
                : t('aqua.followChannelOff')}
          </div>

          {/* One colour, one switch. The switch is this pane's own opt-out under the
              theme page's text master, which is exactly the row that page lists by
              pane — the two are one flag, so neither view can disagree. */}
          <ColourRow
            label={t('aqua.inkRegionInkOwn')}
            value={record.ink[scheme] === '' ? '#808080' : record.ink[scheme]}
            following={following}
            onChange={(value) => { setRegionInk(id, value, scheme) }}
            onToggleFollow={() => { setThemeRegion(id, !following) }}
            followable={theme.preset !== '' && inkChannel}
            followingLabel={t('aqua.unfollowTheme')}
            followingOffLabel={t('aqua.followTheme')}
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
        </section>
        {/* A rail is also a LAYER, so its pane carries the layer's three roles under
            the pane's own ink. Two depths in one sheet, in the order they apply: the
            layer paints first, the pane's own colour out-ranks it. */}
        {PANE_LAYER[id] !== undefined && <LayerRoles {...props} layer={PANE_LAYER[id] as InkLayer} />}
      </div>
    </SideSheet>
  )
}
