/**
 * One pane body, shared by the four effects that have one.
 *
 * All four answer the same two questions — which colour, and how big/how many —
 * and every one of them is tuned against a different board per scheme. So the
 * pane is written once and given the effect's id, copy and ranges; the whale
 * started it, and the critters, the grid and the glow are the same shape.
 *
 * The colour row is deliberately single: the two colours are stored apart because
 * one colour cannot read on both boards, but showing both at once means one row
 * whose effect the user cannot see. The row edits the scheme on screen.
 */
import type { ReactElement } from 'react'
import { glowInk } from './effect-tuning.ts'
import type { EffectId, EffectScheme } from './effect-tuning.ts'
import { channelColour, channelOn } from './theme-preset.ts'
import type { ThemeChannel } from './theme-preset.ts'
import type { AquaPageComponentProps } from './page-props.ts'
import { SideSheet } from './side-sheet.tsx'
import { ColourRow, Knob } from './AquaControls.tsx'
import type { SampleTuning } from './live-samples.tsx'
import css from './page.module.css'

/** What one effect's pane needs beyond the page's own props. */
export interface EffectPaneProps extends AquaPageComponentProps {
  /** Which effect this pane tunes. */
  id: EffectId
  /** Whether the pane is showing. */
  open: boolean
  /** Close it. */
  onClose: () => void
  /** Title of the effect, and the pane's accessible name. */
  title: string
  /** One line under the title. */
  hint: string
  /** Whether this effect has an ink of its own; false hides the colour row. */
  showColour?: boolean
  /** Label of the size knob. */
  scaleLabel: string
  /** Range of the size knob. */
  scaleRange: { min: number; max: number; step: number; unit: string }
  /** Label of the density knob. */
  densityLabel: string
  /** Range of the density knob. */
  densityRange: { min: number; max: number; step: number; unit: string }
  /**
   * The live sample for this effect, given the values the knobs are on.
   *
   * The scheme is passed rather than read inside: this is a render prop, so a hook
   * called in it would run outside the component that owns it.
   */
  sample: (tuning: SampleTuning, dark: boolean) => ReactElement
  /**
   * A control that belongs to the effect but not to 自定义.
   *
   * The press has one: the still-cancel switch and its rest-time knob. It applies
   * whichever source the pane's angle comes from, so it has to be reachable
   * without first choosing 自定义 here.
   */
  extra?: ReactElement
  /**
   * A control that belongs to 自定义 only.
   *
   * The critters' fish rim glow is one: it is a custom-only option, hidden while
   * the effect follows the preset, so it lives inside the custom card instead of
   * under the card like the press's still-cancel switch.
   */
  customExtra?: ReactElement
}

/** The two half-filled halves: the scheme's own pair of inks. */
function SchemeIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
      <circle cx="9" cy="9" r="6.2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 2.8a6.2 6.2 0 0 1 0 12.4z" fill="currentColor" opacity="0.85" />
    </svg>
  )
}

/** A droplet: an ink of one's own. */
function InkIcon(): ReactElement {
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

/** The tick a selected choice card carries. */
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
 * Render one effect's pane.
 * @param props - the page's injected face, the effect id and its copy.
 * @returns the pane.
 */
export function EffectPane(props: EffectPaneProps): ReactElement {
  const {
    t, useStore, open, onClose, id, title, hint, sample, showColour = true, extra, customExtra,
    scaleLabel, scaleRange, densityLabel, densityRange,
    setEffectMode, setEffectColour, setEffectScale, setEffectDensity,
    setThemeChannel,
  } = props
  const dark = useStore(s => s.dark)
  const tuning = useStore(s => s.tuning[id])
  const theme = useStore(s => s.theme)
  // The colour channel this pane's ink feeds, where the theme has one. The press has
  // no ink at all, and the glow's channel is separate from its zoom, so the mapping
  // is explicit rather than derived from the id.
  const channel: ThemeChannel | null = id === 'critters' ? 'critters' : id === 'mesh' ? 'mesh' : id === 'spotlight' ? 'glow' : null
  const themed = channel !== null && channelOn(theme, channel)
  // The switch only exists once a theme is chosen: without one there is no channel
  // for it to be connected to, and a control that does nothing is a control that lies.
  const showThemeSwitch = channel !== null && theme.preset !== ''
  // The scheme on screen: the colour row and the two knobs edit THIS one, because
  // a row for the other board is a row whose effect cannot be seen.
  const scheme: EffectScheme = dark ? 'dark' : 'light'
  const colour = tuning.colour[scheme]
  // What the theme paints for this channel, or '' when it does not drive it. The
  // swatch needs it: a locked picker showing the stored hand-picked colour said the
  // theme's colour was that, and the two were different.
  const themedColour = channel === null ? '' : channelColour(theme, channel, scheme)
  // What the sample draws with: the live values, not the stored ones, so a knob
  // moves the picture on the same frame it moves the page.
  //
  // The theme comes first, and it is the reported bug's other half: a themed channel
  // paints the preset's colour whatever mode the effect is in, so a sample built from
  // the mode alone showed a colour the page was not painting — the pane's preview and
  // the pane's own swatch disagreed with each other and with the app.
  const raw: SampleTuning = themed && themedColour !== ''
    ? { scale: tuning.scale[scheme], density: tuning.density[scheme], colour: themedColour }
    : tuning.mode === 'custom'
      ? { scale: tuning.scale[scheme], density: tuning.density[scheme], colour }
      : { scale: 1, density: 1, colour: null }
  // The glow sample paints the same softened colour the page does.
  const shown: SampleTuning = raw.colour === null || id !== 'spotlight'
    ? raw
    : { ...raw, colour: glowInk(raw.colour, scheme) }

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

      <div className={css.sampleFrame} aria-hidden="true">
        {sample(shown, dark)}
      </div>

      <div className={css.paneSection} aria-label={title}>
        <div className={css.choices}>
          <button
            type="button"
            className={tuning.mode === 'scheme' ? css.choiceActive : css.choice}
            aria-pressed={tuning.mode === 'scheme'}
            onClick={() => { setEffectMode(id, 'scheme') }}
          >
            <span className={css.choiceIcon}><SchemeIcon /></span>
            <span className={css.choiceText}>
              <span className={css.choiceTitle}>{t('aqua.whaleInkScheme')}</span>
              <span className={css.choiceDesc}>{t('aqua.effectSchemeDesc')}</span>
            </span>
            {tuning.mode === 'scheme' && <span className={css.choiceMark}><TickIcon /></span>}
          </button>
          <button
            type="button"
            className={tuning.mode === 'custom' ? css.choiceActive : css.choice}
            aria-pressed={tuning.mode === 'custom'}
            onClick={() => { setEffectMode(id, 'custom') }}
          >
            <span className={css.choiceIcon}><InkIcon /></span>
            <span className={css.choiceText}>
              <span className={css.choiceTitle}>{t('aqua.whaleInkCustom')}</span>
              <span className={css.choiceDesc}>{t('aqua.effectCustomDesc')}</span>
            </span>
            {tuning.mode === 'custom' && <span className={css.choiceMark}><TickIcon /></span>}
          </button>
        </div>

        {/* 跟随样式 IS the built-in look, so it has nothing to tune: every knob —
            colour, size, density — belongs to 自定义, and showing them in both modes
            made the built-in look editable when it is not. */}
        {tuning.mode === 'custom' && (
          <section className={css.paneCard} data-dsh-theme-card aria-label={title}>
            {showColour && (
              <ColourRow
                label={t(scheme === 'dark' ? 'aqua.effectColourDark' : 'aqua.effectColourLight')}
                // While the theme owns the colour the picker shows what the theme is
                // painting, not what the reader picked by hand years ago. Showing the
                // stored colour next to a locked picker read as "the theme colour is
                // that", which it was not — the two swatches in the reported bug were
                // supposed to differ and did not.
                value={themed ? themedColour || colour : colour}
                following={themed}
                onChange={(value) => { setEffectColour(id, value, scheme) }}
                onToggleFollow={() => { if (channel !== null) setThemeChannel(channel, !themed) }}
                followable={channel !== null && theme.preset !== ''}
                followingLabel={t('aqua.unfollowTheme')}
                followingOffLabel={t('aqua.followTheme')}
                hint={showThemeSwitch ? t('aqua.effectFromThemeHint') : undefined}
              />
            )}
            <Knob
              label={scaleLabel}
              value={tuning.scale[scheme]}
              min={scaleRange.min}
              max={scaleRange.max}
              step={scaleRange.step}
              unit={scaleRange.unit}
              onChange={(value) => { setEffectScale(id, value, scheme) }}
            />
            <Knob
              label={densityLabel}
              value={tuning.density[scheme]}
              min={densityRange.min}
              max={densityRange.max}
              step={densityRange.step}
              unit={densityRange.unit}
              onChange={(value) => { setEffectDensity(id, value, scheme) }}
            />
            <div className={css.sectionHint}>{t('aqua.effectPerScheme')}</div>
            {customExtra}
          </section>
        )}
        {extra}
      </div>
    </SideSheet>
  )
}
