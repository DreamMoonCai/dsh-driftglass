/**
 * The whale's own pane — the first card on this page to have one.
 *
 * It reuses the card from 环境装饰 verbatim at the top (title, description, the
 * live sample and the switch), then adds the customizations that only make sense
 * for the whale and would have crowded a card that sits in a page column.
 *
 * The pane is a `SideSheet`, so it slides in from the right edge, closes on
 * Escape, and gives way to the page's content on a narrow window the same way the
 * host's workbench does.
 */
import type { ReactElement } from 'react'
import { Knob } from './AquaControls.tsx'
import { WhaleSample } from './live-samples.tsx'
import { SideSheet } from './side-sheet.tsx'
import type { AquaPageComponentProps } from './page-props.ts'
import css from './page.module.css'

/** Props: the page's injected face plus the sheet's open state. */
export interface WhalePaneProps extends AquaPageComponentProps {
  /** Whether the pane is showing. */
  open: boolean
  /** Close it. */
  onClose: () => void
}

/**
 * Render the whale pane.
 * @param props - the page's injected setters and store, plus open state.
 * @returns the pane.
 */
export function WhalePane(props: WhalePaneProps): ReactElement {
  const {
    t, open, onClose, setWhale, setWhaleInk, setWhaleInkColour, useStore,
  } = props
  const whale = useStore(s => s.whale)
  const dark = useStore(s => s.dark)
  const whaleInk = useStore(s => s.whaleInk)
  const inkLight = useStore(s => s.whaleInkLight)
  const inkDark = useStore(s => s.whaleInkDark)

  return (
    <SideSheet open={open} onClose={onClose} label={t('aqua.whalePane')}>
      {/* The card, copied from the ambient page so the pane opens with the thing
          it is about rather than with a list of settings about a thing. */}
      <section className={css.paneCard} data-dsh-theme-card aria-label={t('aqua.whale')}>
        <div className={css.cardHead}>
          <div className={css.cardHeadText}>
            <div className={css.sectionTitle}>{t('aqua.whale')}</div>
            <div className={css.sectionHint}>{t('aqua.whaleDesc')}</div>
          </div>
          <button
            type="button"
            className={css.paneClose}
            aria-label={t('aqua.paneClose')}
            onClick={onClose}
          >
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M4.4 4.4l7.2 7.2M11.6 4.4l-7.2 7.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className={css.sampleFrame} aria-hidden="true">
          <WhaleSample dark={dark} />
        </div>
        <div className={css.featureFoot}>
          <button
            type="button"
            role="switch"
            aria-checked={whale}
            aria-label={t('aqua.whale')}
            className={whale ? `${css.switch} ${css.switchOn}` : css.switch}
            onClick={() => { setWhale(!whale) }}
          >
            <span className={css.switchKnob} />
          </button>
        </div>
      </section>

      <section className={css.paneCard} data-dsh-theme-card aria-label={t('aqua.whaleInk')}>
        <div className={css.sectionTitle}>{t('aqua.whaleInk')}</div>
        <div className={css.sectionHint}>{t('aqua.whaleInkHint')}</div>
        <div className={css.appearanceChoices} role="group" aria-label={t('aqua.whaleInk')}>
          <button
            type="button"
            className={whaleInk === 'scheme' ? css.appearanceActive : css.appearance}
            aria-pressed={whaleInk === 'scheme'}
            onClick={() => { setWhaleInk('scheme') }}
          >
            {t('aqua.whaleInkScheme')}
          </button>
          <button
            type="button"
            className={whaleInk === 'custom' ? css.appearanceActive : css.appearance}
            aria-pressed={whaleInk === 'custom'}
            onClick={() => { setWhaleInk('custom') }}
          >
            {t('aqua.whaleInkCustom')}
          </button>
        </div>
        {/* The two colour pickers are only meaningful in custom mode, and they
            stay visible while it is off so the pane does not reflow when the
            mode is switched — they are simply disabled. */}
        <div className={css.inkRow}>
          <span className={css.inkLabel}>{t('aqua.whaleInkLight')}</span>
          <input
            type="color"
            className={css.inkSwatch}
            aria-label={t('aqua.whaleInkLight')}
            value={inkLight}
            disabled={whaleInk !== 'custom'}
            onChange={(e) => { setWhaleInkColour(e.target.value, 'light') }}
          />
        </div>
        <div className={css.inkRow}>
          <span className={css.inkLabel}>{t('aqua.whaleInkDark')}</span>
          <input
            type="color"
            className={css.inkSwatch}
            aria-label={t('aqua.whaleInkDark')}
            value={inkDark}
            disabled={whaleInk !== 'custom'}
            onChange={(e) => { setWhaleInkColour(e.target.value, 'dark') }}
          />
        </div>
      </section>
    </SideSheet>
  )
}

/** Exported for the pane's own copy in tests and the page's titles. */
export const WHALE_PANE_KEYS = ['aqua.whalePane', 'aqua.whaleInk'] as const
