/**
 * The conversation layer's own text settings.
 *
 * The conversation is not a pane of the window the way a rail or the composer is: the
 * title row, the transcript and the composer all sit inside it. So it is one of the
 * four ink layers, and this pane shows that layer's three roles plus the two knobs
 * only a layer with prose can use — the small copy's family and the line rhythm.
 *
 * The single 会话字色 row that used to live here is gone, folded into the body role.
 * It had the wrong reach: its switch was the theme's document-wide ink channel, so
 * pressing 取消跟随 recoloured the rails and every sheet as well, while the row said
 * 会话. The body role writes a property scoped to the conversation, so the control now
 * does what its name says — and it gained the two small roles on the way, which the
 * old row could not express at all.
 */
import type { ReactElement } from 'react'
import type { AquaPageComponentProps } from './page-props.ts'
import type { AquaLocaleKey } from './locales.ts'
import { LINE_HEIGHT, clampLineHeight } from './text-tuning.ts'
import { TEXT_FONT_PRESETS } from './typography.ts'
import { LayerRoles } from './layer-ink.tsx'
import { Knob } from './AquaControls.tsx'
import { SideSheet } from './side-sheet.tsx'
import css from './page.module.css'

/** What the pane needs beyond the page's own props. */
export interface SessionPaneProps extends AquaPageComponentProps {
  /** Whether it is showing. */
  open: boolean
  /** Close it. */
  onClose: () => void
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
 * Render the conversation's text settings.
 * @param props - the page's injected setters and store.
 * @returns the pane.
 */
export function SessionPane(props: SessionPaneProps): ReactElement {
  const { t, useStore, open, onClose, setLineHeight, setHintFamily } = props
  const text = useStore(s => s.text)

  return (
    <SideSheet open={open} onClose={onClose} label={t('aqua.inkLayerSession')}>
      <div className={css.paneHead}>
        <div className={css.cardHeadText}>
          <div className={css.sectionTitle}>{t('aqua.inkLayerSession')}</div>
          <div className={css.sectionHint}>{t('aqua.sessionPaneHint')}</div>
        </div>
        <button type="button" className={css.paneClose} aria-label={t('aqua.paneClose')} onClick={onClose}>
          <CloseIcon />
        </button>
      </div>

      <div className={css.paneSection} aria-label={t('aqua.inkLayerSession')}>
        <LayerRoles {...props} layer="session" />

        <section className={css.paneCard} data-dsh-theme-card>
          <div className={css.sectionTitle}>{t('aqua.inkHintFont')}</div>
          <label className={css.inkRow}>
            <span className={css.inkLabel}>{t('aqua.inkHintFont')}</span>
            <select
              className={css.fontSelect}
              aria-label={t('aqua.inkHintFont')}
              value={text.hintFamily}
              onChange={(event) => { setHintFamily(event.target.value) }}
            >
              {/* '' is "follow the body", and it is the reason this list starts with a
                  value no preset can carry: a family named "follow" would be a face. */}
              <option value="">{t('aqua.inkHintFontFollow')}</option>
              {TEXT_FONT_PRESETS.filter(preset => preset.stack !== '').map(preset => (
                <option key={preset.id} value={preset.stack}>{preset.label as AquaLocaleKey}</option>
              ))}
            </select>
          </label>
          <div className={css.sectionHint}>{t('aqua.inkHintFontHint')}</div>
        </section>

        <section className={css.paneCard} data-dsh-theme-card>
          <div className={css.sectionTitle}>{t('aqua.inkLineHeight')}</div>
          <div className={css.sectionHint}>{t('aqua.inkLineHeightHint')}</div>
          <Knob
            label={t('aqua.inkLineHeight')}
            value={text.lineHeight}
            min={LINE_HEIGHT.min}
            max={LINE_HEIGHT.max}
            step={LINE_HEIGHT.step}
            unit="x"
            onChange={(value) => { setLineHeight(clampLineHeight(value)) }}
          />
        </section>
      </div>
    </SideSheet>
  )
}
