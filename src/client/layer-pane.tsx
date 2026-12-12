/**
 * One layer's text settings, opened from the text page's map.
 *
 * The four layers share one body: three roles, each with a source. What differs is
 * only the copy and which layer it reads, so there is one component rather than four
 * that drift. The window layer has its own file because it is the one with no parent,
 * and its head text says so.
 */
import type { ReactElement } from 'react'
import type { AquaPageComponentProps } from './page-props.ts'
import type { AquaLocaleKey } from './locales.ts'
import { INK_LAYER_LABEL, type InkLayer } from './ink-tree.ts'
import { LayerRoles } from './layer-ink.tsx'
import { SideSheet } from './side-sheet.tsx'
import css from './page.module.css'

/** What the pane needs beyond the page's own props. */
export interface LayerPaneProps extends AquaPageComponentProps {
  /** Which layer. */
  layer: InkLayer
  /** Whether it is showing. */
  open: boolean
  /** Close it. */
  onClose: () => void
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
 * Render one layer's text settings.
 * @param props - the page's injected face, the layer and its copy.
 * @returns the pane.
 */
export function LayerPane(props: LayerPaneProps): ReactElement {
  const { t, open, onClose, layer, hint } = props
  const title = t(INK_LAYER_LABEL[layer] as AquaLocaleKey)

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
        <LayerRoles {...props} layer={layer} />
      </div>
    </SideSheet>
  )
}
