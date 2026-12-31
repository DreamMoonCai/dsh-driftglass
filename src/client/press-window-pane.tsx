/**
 * The window layer's own press pair.
 *
 * The press page's map tunes each pane of the window one at a time; a pane that
 * follows 全局 inherits THIS pair. It lives in its own pane because the map made
 * the pane page-shaped: the whole-window gesture is the layer's setting, the way
 * the window blur layer has its own editor beside the blur map. The shape follows
 * the region panes: a live sample, source choices with icons, knobs under 自定义,
 * and the still-cancel card outside the 自定义 gate.
 */
import type { ReactElement } from 'react'
import type { EffectScheme } from './effect-tuning.ts'
import type { AquaPageComponentProps } from './page-props.ts'
import { SideSheet } from './side-sheet.tsx'
import { Knob } from './AquaControls.tsx'
import { PressSample } from './live-samples.tsx'
import { PRESS_STILL_RANGE } from './press-still.ts'
import css from './page.module.css'

/** What the window press pane needs beyond the page's own props. */
export interface PressWindowPaneProps extends AquaPageComponentProps {
  /** Whether the pane is showing. */
  open: boolean
  /** Close it. */
  onClose: () => void
}

/** A half-filled circle: the scheme's own pair — the same icon the region panes use. */
function GlobalIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
      <circle cx="9" cy="9" r="6.2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 2.8a6.2 6.2 0 0 1 0 12.4z" fill="currentColor" opacity="0.85" />
    </svg>
  )
}

/** A landscape: the shipped preset. */
function PresetIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
      <rect x="2.6" y="4.2" width="12.8" height="9.6" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2.6 11.4h12.8" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

/** A droplet: the layer's own numbers. */
function CustomIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path
        d="M9 2.4c2.6 3.1 4.2 5.3 4.2 7.2A4.2 4.2 0 0 1 9 13.8a4.2 4.2 0 0 1-4.2-4.2c0-1.9 1.6-4.1 4.2-7.2z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** The tick a selected choice carries. */
function TickIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none">
      <path d="M3.5 8.4l3 3 5.8-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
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

/**
 * The still-cancel card: the switch and its rest-time knob, moved here from the
 * old press pane so the gesture's whole-window settings sit together.
 */
function PressStillCard(props: Pick<AquaPageComponentProps, 't' | 'useStore' | 'setPressStill' | 'setPressStillMs'>): ReactElement {
  const { t, useStore, setPressStill, setPressStillMs } = props
  const on = useStore(s => s.pressStill)
  const ms = useStore(s => s.pressStillMs)
  return (
    <section className={css.paneCard} data-dsh-theme-card aria-label={t('aqua.pressStill')}>
      <div className={css.rowHead}>
        <span className={css.rowText}>
          <span className={css.sectionTitle}>{t('aqua.pressStill')}</span>
          <span className={css.sectionHint}>{t('aqua.pressStillHint')}</span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={t('aqua.pressStill')}
          className={on ? `${css.switch} ${css.switchOn}` : css.switch}
          onClick={() => { setPressStill(!on) }}
        >
          <span className={css.switchKnob} />
        </button>
      </div>
      <Knob
        label={t('aqua.pressStillMs')}
        value={ms}
        min={PRESS_STILL_RANGE.min}
        max={PRESS_STILL_RANGE.max}
        step={PRESS_STILL_RANGE.step}
        unit={PRESS_STILL_RANGE.unit}
        disabled={!on}
        onChange={setPressStillMs}
      />
    </section>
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
  const choices: ReadonlyArray<{ custom: boolean; title: string; desc: string; icon: ReactElement }> = [
    {
      custom: false,
      title: t('aqua.pressWindowPreset'),
      desc: t('aqua.pressWindowPresetDesc'),
      icon: tuning.mode === 'scheme' ? <GlobalIcon /> : <PresetIcon />,
    },
    {
      custom: true,
      title: t('aqua.pressWindowCustom'),
      desc: t('aqua.pressWindowCustomDesc'),
      icon: <CustomIcon />,
    },
  ]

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
          {choices.map(choice => (
            <button
              key={choice.title}
              type="button"
              className={tuning.mode === (choice.custom ? 'custom' : 'scheme') ? css.choiceActive : css.choice}
              aria-pressed={tuning.mode === (choice.custom ? 'custom' : 'scheme')}
              onClick={() => { props.setEffectMode('press', choice.custom ? 'custom' : 'scheme') }}
            >
              <span className={css.choiceIcon}>{choice.icon}</span>
              <span className={css.choiceText}>
                <span className={css.choiceTitle}>{choice.title}</span>
                <span className={css.choiceDesc}>{choice.desc}</span>
              </span>
              {tuning.mode === (choice.custom ? 'custom' : 'scheme') && <span className={css.choiceMark}><TickIcon /></span>}
            </button>
          ))}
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

        {/* The still-cancel card sits outside the 自定义 gate: it is a switch of its
            own, not one of the layer's numbers. */}
        <PressStillCard
          t={t}
          useStore={props.useStore}
          setPressStill={props.setPressStill}
          setPressStillMs={props.setPressStillMs}
        />
      </div>
    </SideSheet>
  )
}
