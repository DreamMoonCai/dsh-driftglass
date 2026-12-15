/**
 * One region's press settings.
 *
 * The press pane tunes the gesture as a whole. This pane tunes it on one pane of
 * the window at a time, which is what the differences between the panes demand:
 * the side rail is a narrow column, the composer is a wide shallow slab, and one
 * tip angle that reads well on a card throws a wide slab much further.
 *
 * Three sources, the same three the ink panes offer: inherit the global pair,
 * take the shipped preset, or carry this region's own numbers.
 */
import type { ReactElement } from 'react'
import type { EffectScheme } from './effect-tuning.ts'
import type { AquaPageComponentProps } from './page-props.ts'
import type { AquaLocaleKey } from './locales.ts'
import {
  REGION_ANGLE_RANGE,
  REGION_DEFAULTS,
  REGION_STRENGTH_RANGE,
  type PressRegion,
  type RegionMode,
} from './region-tuning.ts'
import { SideSheet } from './side-sheet.tsx'
import { Knob } from './AquaControls.tsx'
import css from './page.module.css'

/** What the region pane needs beyond the page's own props. */
export interface RegionPaneProps extends AquaPageComponentProps {
  /** Which pane of the window this is. */
  id: PressRegion
  /** Whether the pane is showing. */
  open: boolean
  /** Close it. */
  onClose: () => void
  /** The region's name, translated. */
  title: string
  /** One line under the title. */
  hint: string
}

/** A half-filled circle: the scheme's own pair. */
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

/** A droplet: this region's own numbers. */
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

/**
 * The "keep the text crisp while pressed" answer for one region.
 *
 * It rides the same three sources as the angle and the strength, because it is the same
 * question asked a third time: 跟随全局 takes the press pane's switch, 跟随预设 takes the
 * shipped answer, and 自定义 takes this pane's own. The rows below appear only under
 * 自定义, exactly like the two number rows next to them.
 *
 * Only the press pane's copy of the switch is the global one. This card always edits
 * THIS region's answer, which is what makes a rail that reads well sharp and a shallow
 * slab that reads well soft possible at all.
 */
export interface RegionSharpRowProps {
  t: (key: AquaLocaleKey) => string
  on: boolean
  onChange: (value: boolean) => void
  /** Whether the text-tilt row is shown beneath this one. */
  showShear?: boolean
  /** Whether the text-tilt answer is on (shear off). */
  shearOff?: boolean
  onShear?: (value: boolean) => void
}

/** Render the per-region glyph switch. */
function RegionSharpRow(props: RegionSharpRowProps): ReactElement {
  const { t, on, onChange, showShear = false, shearOff = false, onShear } = props
  return (
    <>
      <div className={css.rowHead}>
        <span className={css.rowText}>
          <span className={css.sectionTitle}>{t('aqua.pressSharp')}</span>
          <span className={css.sectionHint}>{t('aqua.pressSharpRegionHint')}</span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={t('aqua.pressSharp')}
          className={on ? `${css.switch} ${css.switchOn}` : css.switch}
          onClick={() => { onChange(!on) }}
        >
          <span className={css.switchKnob} />
        </button>
      </div>
      {showShear && (
        <div className={css.rowHead}>
          <span className={css.rowText}>
            <span className={css.sectionTitle}>{t('aqua.pressShear')}</span>
            <span className={css.sectionHint}>{t('aqua.pressShearRegionHint')}</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={shearOff}
            aria-label={t('aqua.pressShear')}
            className={shearOff ? `${css.switch} ${css.switchOn}` : css.switch}
            onClick={() => { onShear?.(!shearOff) }}
          >
            <span className={css.switchKnob} />
          </button>
        </div>
      )}
    </>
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
 * The press pane's own copy of the "keep the text crisp" switch.
 *
 * It is the single answer: the document-level switch every pane obeys. There used to be
 * a second card on each region's sheet offering three sources (this pane's own, the
 * global one, or off), which asked the same question seven times and put a tri-state on
 * top of a switch that already had two. The panes read one value now.
 *
 * The card is rendered by the pane it belongs to, not by the effect pane's own body,
 * because the effect pane is shared with three other effects that have no such switch.
 */
export function PressSharpCard(props: AquaPageComponentProps): ReactElement {
  const { t, useStore, setPressSharp, setPressShear } = props
  const on = useStore(s => s.pressSharp)
  const shearOff = useStore(s => s.pressShear === false)
  return (
    <section className={css.paneCard} data-dsh-theme-card aria-label={t('aqua.pressSharp')}>
      <div className={css.rowHead}>
        <span className={css.rowText}>
          <span className={css.sectionTitle}>{t('aqua.pressSharp')}</span>
          <span className={css.sectionHint}>{t('aqua.pressSharpGlobalHint')}</span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={on !== false}
          aria-label={t('aqua.pressSharp')}
          className={on === false ? css.switch : `${css.switch} ${css.switchOn}`}
          onClick={() => { setPressSharp(on === false) }}
        >
          <span className={css.switchKnob} />
        </button>
      </div>
      {on !== false && (
        <div className={css.rowHead}>
          <span className={css.rowText}>
            <span className={css.sectionTitle}>{t('aqua.pressShear')}</span>
            <span className={css.sectionHint}>{t('aqua.pressShearGlobalHint')}</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={shearOff}
            aria-label={t('aqua.pressShear')}
            className={shearOff ? `${css.switch} ${css.switchOn}` : css.switch}
            onClick={() => { setPressShear(shearOff) }}
          >
            <span className={css.switchKnob} />
          </button>
        </div>
      )}
    </section>
  )
}

/**
 * Render one region's pane.
 * @param props - the page's injected face, the region id and its copy.
 * @returns the pane.
 */
export function RegionPane(props: RegionPaneProps): ReactElement {
  const {
    t, useStore, open, onClose, id, title, hint,
    setRegionEnabled, setRegionMode, setRegionAngle, setRegionStrength, setRegionSharp,
    setRegionShear,
  } = props
  const dark = useStore(s => s.dark)
  // A region added after the reader's settings were stored has no record yet, so
  // the pane falls back to the shipped values instead of reading through undefined.
  const region = useStore(s => s.regions[id]) ?? REGION_DEFAULTS[id]
  const scheme: EffectScheme = dark ? 'dark' : 'light'
  // The three choices are the three sources, and the only one that shows knobs is
  // the one that has numbers of its own.
  const choices: ReadonlyArray<{ mode: RegionMode; title: string; desc: string; icon: ReactElement }> = [
    {
      mode: 'global',
      title: t('aqua.regionGlobal'),
      desc: t('aqua.regionGlobalDesc'),
      icon: <GlobalIcon />,
    },
    {
      mode: 'preset',
      title: t('aqua.regionPreset'),
      desc: t('aqua.regionPresetDesc'),
      icon: <PresetIcon />,
    },
    {
      mode: 'custom',
      title: t('aqua.regionCustom'),
      desc: t('aqua.regionCustomDesc'),
      icon: <CustomIcon />,
    },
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
        {/* The pane's own switch, above the sources: with it off there is nothing
            below worth reading. Its glow keeps working — the glow has its own
            switch on the hover page. */}
        <div className={css.regionSwitchRow}>
          <span className={css.regionSwitchLabel}>{t('aqua.regionEnabled')}</span>
          <button
            type="button"
            role="switch"
            aria-checked={region.enabled !== false}
            aria-label={t('aqua.regionEnabled')}
            className={region.enabled === false ? css.switch : `${css.switch} ${css.switchOn}`}
            onClick={() => { setRegionEnabled(id, region.enabled === false) }}
          >
            <span className={css.switchKnob} />
          </button>
        </div>

        <div className={css.choices} data-region-off={region.enabled === false ? '' : undefined}>
          {choices.map(choice => (
            <button
              key={choice.mode}
              type="button"
              className={region.mode === choice.mode ? css.choiceActive : css.choice}
              aria-pressed={region.mode === choice.mode}
              onClick={() => { setRegionMode(id, choice.mode) }}
            >
              <span className={css.choiceIcon}>{choice.icon}</span>
              <span className={css.choiceText}>
                <span className={css.choiceTitle}>{choice.title}</span>
                <span className={css.choiceDesc}>{choice.desc}</span>
              </span>
              {region.mode === choice.mode && <span className={css.choiceMark}><TickIcon /></span>}
            </button>
          ))}
        </div>

        {/* Only 自定义 has numbers to move: 跟随全局 reads the press pane's pair and
            跟随预设 uses the shipped one, so a knob under either would edit a value
            that is not in force. */}
        {/* Knobs need both: a source with numbers of its own, and a pane that is on.
            Under a switched-off pane they would edit a value nothing reads. */}
        {region.mode === 'custom' && region.enabled !== false && (
          <section className={css.paneCard} data-dsh-theme-card aria-label={title}>
            <Knob
              label={t('aqua.regionAngle')}
              value={region.angle[scheme]}
              min={REGION_ANGLE_RANGE.min}
              max={REGION_ANGLE_RANGE.max}
              step={REGION_ANGLE_RANGE.step}
              unit={REGION_ANGLE_RANGE.unit}
              onChange={(value) => { setRegionAngle(id, value, scheme) }}
            />
            <Knob
              label={t('aqua.regionStrength')}
              value={region.strength[scheme]}
              min={REGION_STRENGTH_RANGE.min}
              max={REGION_STRENGTH_RANGE.max}
              step={REGION_STRENGTH_RANGE.step}
              unit={REGION_STRENGTH_RANGE.unit}
              onChange={(value) => { setRegionStrength(id, value, scheme) }}
            />
            <div className={css.sectionHint}>{t('aqua.effectPerScheme')}</div>
          </section>
        )}
        {/* The third answer 自定义 owns, on its own card under the same rule:
            outside 自定义 this pane reads the press pane's switch or the preset,
            so a switch here would edit a value nothing reads. */}
        {region.mode === 'custom' && region.enabled !== false && (
          <section className={css.paneCard} data-dsh-theme-card aria-label={t('aqua.pressSharp')}>
            <RegionSharpRow
              t={t}
              on={region.sharp !== false}
              onChange={(value) => { setRegionSharp(id, value) }}
              showShear={region.sharp !== false}
              shearOff={region.shear === false}
              onShear={(value) => { setRegionShear(id, value) }}
            />
          </section>
        )}
      </div>
    </SideSheet>
  )
}
