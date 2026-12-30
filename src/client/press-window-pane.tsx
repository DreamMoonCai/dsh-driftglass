/**
 * The window layer's own press pair.
 *
 * The press page's map tunes each pane of the window one at a time; a pane that
 * follows 全局 inherits THIS pair, the same numbers the press pane's two knobs
 * used to move. It lives in its own pane rather than inside that one because the
 * map made the pane page-shaped: the whole-window gesture is the layer's setting,
 * the way the window blur layer has its own editor beside the blur map.
 */
import type { ReactElement } from 'react'
import type { EffectScheme } from './effect-tuning.ts'
import type { AquaPageComponentProps } from './page-props.ts'
import { SideSheet } from './side-sheet.tsx'
import { Knob } from './AquaControls.tsx'
import { PressSample } from './live-samples.tsx'
import css from './page.module.css'

/** What the window press pane needs beyond the page's own props. */
export interface PressWindowPaneProps extends AquaPageComponentProps {
  /** Whether the pane is showing. */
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
 * Render the window layer's press pair.
 * @param props - the page's injected face and the open flag.
 * @returns the pane.
 */
export function PressWindowPane(props: PressWindowPaneProps): ReactElement {
  const { t, useStore, open, onClose, setEffectScale, setEffectDensity } = props
  const dark = useStore(s => s.dark)
  // The press effect's own pair: the same record the controller reads to paint
  // `--dsh-aqua-press-angle` / `--dsh-aqua-press-strength`, which is what every
  // region in 全局 mode follows.
  const tuning = useStore(s => s.tuning.press)
  const scheme: EffectScheme = dark ? 'dark' : 'light'
  const custom = tuning.mode === 'custom'
  // What the sample draws: the live values, so a knob moves the picture on the
  // same frame it moves the page — the same rule the other panes follow.
  const shown = custom
    ? { scale: tuning.scale[scheme], density: tuning.density[scheme], colour: null }
    : { scale: 1, density: 1, colour: null }

  return (
    <SideSheet open={open} onClose={onClose} label={t('aqua.pressWindow')}>
      <div className={css.paneHead}>
        <div className={css.cardHeadText}>
          <div className={css.sectionTitle}>{t('aqua.pressWindow')}</div>
          <div className={css.sectionHint}>{t('aqua.pressWindowHint')}</div>
        </div>
        <button type="button" className={css.paneClose} aria-label={t('aqua.paneClose')} onClick={onClose}>
          <CloseIcon />
        </button>
      </div>

      <div className={css.sampleFrame} aria-hidden="true">
        <PressSample tuning={shown} />
      </div>

      <div className={css.paneSection} aria-label={t('aqua.pressWindow')}>
        <div className={css.choices}>
          <button
            type="button"
            className={!custom ? css.choiceActive : css.choice}
            aria-pressed={!custom}
            onClick={() => { props.setEffectMode('press', 'scheme') }}
          >
            <span className={css.choiceText}>
              <span className={css.choiceTitle}>{t('aqua.pressWindowPreset')}</span>
              <span className={css.choiceDesc}>{t('aqua.pressWindowPresetDesc')}</span>
            </span>
          </button>
          <button
            type="button"
            className={custom ? css.choiceActive : css.choice}
            aria-pressed={custom}
            onClick={() => { props.setEffectMode('press', 'custom') }}
          >
            <span className={css.choiceText}>
              <span className={css.choiceTitle}>{t('aqua.pressWindowCustom')}</span>
              <span className={css.choiceDesc}>{t('aqua.pressWindowCustomDesc')}</span>
            </span>
          </button>
        </div>

        {custom && (
          <section className={css.paneCard} data-dsh-theme-card aria-label={t('aqua.pressWindow')}>
            <Knob
              label={t('aqua.pressScale')}
              value={tuning.scale[scheme]}
              min={0.2}
              max={3}
              step={0.1}
              unit="x"
              onChange={(value) => { setEffectScale('press', value, scheme) }}
            />
            <Knob
              label={t('aqua.pressDensity')}
              value={tuning.density[scheme]}
              min={0}
              max={1.5}
              step={0.1}
              unit="x"
              onChange={(value) => { setEffectDensity('press', value, scheme) }}
            />
            <div className={css.sectionHint}>{t('aqua.effectPerScheme')}</div>
          </section>
        )}
      </div>
    </SideSheet>
  )
}
