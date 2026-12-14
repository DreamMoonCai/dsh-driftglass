/**
 * One pane's text settings, opened by clicking that pane on the window map.
 *
 * This is the shape the press page already uses: a map of the real panes, and a
 * side sheet per pane. It replaced a column of five blocks with two selects and a
 * colour each, which asked the reader to translate "left rail" into a location
 * themselves.
 *
 * The four role cards are the SAME cards a layer's editor draws — same icons, same
 * source buttons, same four value rows — because a pane and its layer ask one question
 * one depth apart. They used to be two renderings, which is why a rail's sheet showed
 * its roles twice: once without icons (the pane's) and once with them (the layer's).
 * The layer's own editor is still one click away on the map, so nothing was lost by
 * keeping this sheet to the pane.
 *
 * The follow control is the theme page's ink channel, plus this pane's own switch
 * inside it: the channel says "the theme owns text ink", and the per-pane switch
 * says which panes take it. Both are the same flags the theme page shows, so the
 * summary and the pane can never disagree.
 */
import type { ReactElement } from 'react'
import type { EffectScheme } from './effect-tuning.ts'
import type { AquaPageComponentProps } from './page-props.ts'
import { TEXT_DEFAULTS } from './text-tuning.ts'
import type { InkRegion } from './text-tuning.ts'
import { INK_MODE_IDS, INK_ROLE_IDS } from './ink-tree.ts'
import { RoleCard } from './layer-ink.tsx'
import { SideSheet } from './side-sheet.tsx'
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

/**
 * Render one pane's text settings.
 * @param props - the page's injected face, the pane id and its copy.
 * @returns the pane.
 */
export function InkPane(props: InkPaneProps): ReactElement {
  const {
    t, useStore, open, onClose, id, title, hint,
    setRegionInkMode, setRegionInkColour, setRegionInkFace,
  } = props
  const dark = useStore(s => s.dark)
  // Same fallback as the press pane: a region this build added has no stored record.
  const record = useStore(s => s.text.regions[id]) ?? TEXT_DEFAULTS.regions[id]
  const scheme: EffectScheme = dark ? 'dark' : 'light'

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
        <div className={css.sectionHint}>{t('aqua.inkPaneLayerHint')}</div>

        {/* One card per text role, the same card a layer's editor draws. A pane's
            跟随上层 means "whatever my layer paints", which is why a pane and a layer
            can both hold a colour without one silently winning. */}
        {INK_ROLE_IDS.map(role => {
          const own = record.roles[role]
          const current = scheme === 'dark' ? own.dark : own.light
          return (
            <RoleCard
              key={role}
              t={t}
              role={role}
              record={own}
              modes={INK_MODE_IDS}
              colour={current}
              scheme={scheme}
              onMode={(mode) => { setRegionInkMode(id, role, mode) }}
              onColour={(value) => { setRegionInkColour(id, role, value, scheme) }}
              onFace={(family, weight, size, opacity, leading) => {
                setRegionInkFace(id, role, family, weight, size, opacity, leading)
              }}
            />
          )
        })}
      </div>
    </SideSheet>
  )
}
