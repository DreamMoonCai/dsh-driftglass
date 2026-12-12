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
import type { AquaLocaleKey } from './locales.ts'
import { REGION_WEIGHT_STOPS, TEXT_DEFAULTS } from './text-tuning.ts'
import type { InkRegion, RegionWeight } from './text-tuning.ts'
import {
  INK_MODE_HINT,
  INK_MODE_IDS,
  INK_MODE_LABEL,
  INK_ROLE_HINT,
  INK_ROLE_IDS,
  INK_ROLE_LABEL,
  PANE_LAYER,
  type InkLayer,
  type InkMode,
  type RoleInk,
} from './ink-tree.ts'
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

/** A tick for the chosen source. */
function TickIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 16 16" fill="none">
      <path d="M3.5 8.4l3 3 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** A closing cross. */
function CloseIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none">
      <path d="M4.4 4.4l7.2 7.2M11.6 4.4l-7.2 7.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

/** The two weight columns. The three inks are not among them. */
type WeightColumn = 'body' | 'heading'

/**
 * Whether this pane is also a LAYER of the window.
 *
 * The two rails are: a rail is both a depth the tree has and the pane that fills it, so
 * its sheet carries the layer's roles as well as its own. The other five are panes
 * inside a layer — the title row, the composer and the environment card sit in the
 * conversation, the sheets over the window — and repeating their layer's editor here
 * would be one control set printed in five places.
 */
function layerOf(id: InkRegion): InkLayer | undefined {
  return id === 'sidebar' || id === 'rightbar' ? id : undefined
}

/**
 * Render one pane's text settings.
 * @param props - the page's injected face, the pane id and its copy.
 * @returns the pane.
 */
export function InkPane(props: InkPaneProps): ReactElement {
  const {
    t, useStore, open, onClose, id, title, hint,
    setRegionWeight, setRegionInkMode, setRegionInkColour,
  } = props
  const dark = useStore(s => s.dark)
  // Same fallback as the press pane: a region this build added has no stored record.
  const record = useStore(s => s.text.regions[id]) ?? TEXT_DEFAULTS.regions[id]
  const scheme: EffectScheme = dark ? 'dark' : 'light'
  const parent = PANE_LAYER[id]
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
            {parent === undefined ? t('aqua.inkPaneNoLayer') : t('aqua.inkPaneLayerHint')}
          </div>

          {/* One row per text role, the same shape as the layer's editor. A pane's
              跟随上层 means "whatever my layer paints", which is why a pane and a layer
              can both hold a colour without one silently winning. */}
          {INK_ROLE_IDS.map(role => {
            const own: RoleInk = record.roles[role]
            const chosen = own.mode as InkMode
            const current = scheme === 'dark' ? own.dark : own.light
            return (
              <div key={role} className={css.colourBlock}>
                <div className={css.inkRow}>
                  <span className={css.inkLabel}>{t(INK_ROLE_LABEL[role] as AquaLocaleKey)}</span>
                  <input
                    type="color"
                    className={css.inkSwatch}
                    aria-label={t(INK_ROLE_LABEL[role] as AquaLocaleKey)}
                    value={current === '' ? '#808080' : current}
                    disabled={chosen !== 'custom'}
                    onChange={(event) => { setRegionInkColour(id, role, event.target.value, scheme) }}
                  />
                </div>
                <div className={css.choices}>
                  {INK_MODE_IDS.map(mode => (
                    <button
                      key={mode}
                      type="button"
                      className={chosen === mode ? css.choiceActive : css.choice}
                      aria-pressed={chosen === mode}
                      title={t(INK_MODE_HINT[mode] as AquaLocaleKey)}
                      onClick={() => { setRegionInkMode(id, role, mode) }}
                    >
                      <span className={css.choiceText}>
                        <span className={css.choiceTitle}>{t(INK_MODE_LABEL[mode] as AquaLocaleKey)}</span>
                      </span>
                      {chosen === mode && <span className={css.choiceMark}><TickIcon /></span>}
                    </button>
                  ))}
                </div>
                <div className={css.sectionHint}>{t(INK_ROLE_HINT[role] as AquaLocaleKey)}</div>
              </div>
            )
          })}
        </section>
        {/* A rail is also a LAYER, so its sheet carries the layer's three roles after
            the pane's. Two depths in one place, in the order they apply: the layer
            paints first, the pane's own colour out-ranks it. */}
        {layerOf(id) !== undefined && <LayerRoles {...props} layer={layerOf(id) as InkLayer} />}
      </div>
    </SideSheet>
  )
}
