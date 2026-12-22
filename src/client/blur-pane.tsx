/**
 * One region's or one layer's glass blur and frost.
 *
 * Opened from the material page's blur map. A region can follow its layer, take
 * the global pair from the material page, or carry its own pair; a layer can
 * follow the global pair or carry its own pair for everything that follows it.
 */
import type { ReactElement } from 'react'
import type { EffectScheme } from './effect-tuning.ts'
import type { AquaPageComponentProps } from './page-props.ts'
import type { AquaLocaleKey } from './locales.ts'
import {
  BLUR_DEFAULTS,
  BLUR_LAYER_DEFAULTS,
  BLUR_RANGE,
  FROST_RANGE,
  type BlurLayer,
  type BlurLayerMode,
  type BlurMode,
  type BlurRegion,
} from './blur-tuning.ts'
import { SideSheet } from './side-sheet.tsx'
import { Knob } from './AquaControls.tsx'
import css from './page.module.css'

/** A closing cross. */
function CloseIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none">
      <path d="M4.4 4.4l7.2 7.2M11.6 4.4l-7.2 7.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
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

/** What a blur region pane needs beyond the page's own props. */
export interface BlurRegionPaneProps extends AquaPageComponentProps {
  id: BlurRegion
  open: boolean
  onClose: () => void
  title: string
  hint: string
}

/**
 * Render one pane's glass blur and frost settings.
 * @param props - the page's injected face, the region id and its copy.
 * @returns the pane.
 */
export function BlurRegionPane(props: BlurRegionPaneProps): ReactElement {
  const {
    t, useStore, open, onClose, id, title, hint,
    setBlurRegionMode, setBlurRegionBlur, setBlurRegionFrost,
  } = props
  const dark = useStore(s => s.dark)
  const region = useStore(s => s.blurRegions?.[id]) ?? BLUR_DEFAULTS[id]
  const scheme: EffectScheme = dark ? 'dark' : 'light'
  const choices: ReadonlyArray<{ mode: BlurMode; title: string; desc: string }> = [
    { mode: 'inherit', title: t('aqua.blurRegionInherit'), desc: t('aqua.blurRegionInheritDesc') },
    { mode: 'global', title: t('aqua.blurRegionGlobal'), desc: t('aqua.blurRegionGlobalDesc') },
    { mode: 'custom', title: t('aqua.blurRegionCustom'), desc: t('aqua.blurRegionCustomDesc') },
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
        <div className={css.choices}>
          {choices.map(choice => (
            <button
              key={choice.mode}
              type="button"
              className={region.mode === choice.mode ? css.choiceActive : css.choice}
              aria-pressed={region.mode === choice.mode}
              onClick={() => { setBlurRegionMode(id, choice.mode) }}
            >
              <span className={css.choiceText}>
                <span className={css.choiceTitle}>{choice.title}</span>
                <span className={css.choiceDesc}>{choice.desc}</span>
              </span>
              {region.mode === choice.mode && <span className={css.choiceMark}><TickIcon /></span>}
            </button>
          ))}
        </div>

        {region.mode === 'custom' && (
          <section className={css.paneCard} data-dsh-theme-card aria-label={title}>
            <Knob
              label={t('aqua.blur')}
              value={region.blur[scheme]}
              min={BLUR_RANGE.min}
              max={BLUR_RANGE.max}
              step={BLUR_RANGE.step}
              unit={BLUR_RANGE.unit}
              onChange={(value) => { setBlurRegionBlur(id, value, scheme) }}
            />
            <Knob
              label={t('aqua.frost')}
              value={region.frost[scheme]}
              min={FROST_RANGE.min}
              max={FROST_RANGE.max}
              step={FROST_RANGE.step}
              unit={FROST_RANGE.unit}
              onChange={(value) => { setBlurRegionFrost(id, value, scheme) }}
            />
            <div className={css.sectionHint}>{t('aqua.effectPerScheme')}</div>
          </section>
        )}
      </div>
    </SideSheet>
  )
}

/** What a blur layer pane needs beyond the page's own props. */
export interface BlurLayerPaneProps extends AquaPageComponentProps {
  layer: BlurLayer
  open: boolean
  onClose: () => void
  title: string
}

/**
 * Render one layer's glass blur and frost settings.
 * @param props - the page's injected face, the layer and its copy.
 * @returns the pane.
 */
export function BlurLayerPane(props: BlurLayerPaneProps): ReactElement {
  const {
    t, useStore, open, onClose, layer, title,
    setBlurLayerMode, setBlurLayerBlur, setBlurLayerFrost,
  } = props
  const dark = useStore(s => s.dark)
  const record = useStore(s => s.blurLayers?.[layer]) ?? BLUR_LAYER_DEFAULTS[layer]
  const scheme: EffectScheme = dark ? 'dark' : 'light'
  const choices: ReadonlyArray<{ mode: BlurLayerMode; title: string; desc: string }> = [
    { mode: 'inherit', title: t('aqua.blurLayerFollow'), desc: t('aqua.blurRegionGlobalDesc') },
    { mode: 'custom', title: t('aqua.blurLayerCustom'), desc: t('aqua.blurLayerCustomDesc') },
  ]

  return (
    <SideSheet open={open} onClose={onClose} label={title}>
      <div className={css.paneHead}>
        <div className={css.cardHeadText}>
          <div className={css.sectionTitle}>{title}</div>
          <div className={css.sectionHint}>{t('aqua.blurLayerHint')}</div>
        </div>
        <button type="button" className={css.paneClose} aria-label={t('aqua.paneClose')} onClick={onClose}>
          <CloseIcon />
        </button>
      </div>

      <div className={css.paneSection} aria-label={title}>
        <div className={css.choices}>
          {choices.map(choice => (
            <button
              key={choice.mode}
              type="button"
              className={record.mode === choice.mode ? css.choiceActive : css.choice}
              aria-pressed={record.mode === choice.mode}
              onClick={() => { setBlurLayerMode(layer, choice.mode) }}
            >
              <span className={css.choiceText}>
                <span className={css.choiceTitle}>{choice.title}</span>
                <span className={css.choiceDesc}>{choice.desc}</span>
              </span>
              {record.mode === choice.mode && <span className={css.choiceMark}><TickIcon /></span>}
            </button>
          ))}
        </div>

        {record.mode === 'custom' && (
          <section className={css.paneCard} data-dsh-theme-card aria-label={title}>
            <Knob
              label={t('aqua.blur')}
              value={record.blur[scheme]}
              min={BLUR_RANGE.min}
              max={BLUR_RANGE.max}
              step={BLUR_RANGE.step}
              unit={BLUR_RANGE.unit}
              onChange={(value) => { setBlurLayerBlur(layer, value, scheme) }}
            />
            <Knob
              label={t('aqua.frost')}
              value={record.frost[scheme]}
              min={FROST_RANGE.min}
              max={FROST_RANGE.max}
              step={FROST_RANGE.step}
              unit={FROST_RANGE.unit}
              onChange={(value) => { setBlurLayerFrost(layer, value, scheme) }}
            />
            <div className={css.sectionHint}>{t('aqua.effectPerScheme')}</div>
          </section>
        )}
      </div>
    </SideSheet>
  )
}

/** Label of a layer in the current language. */
export function blurLayerLabelKey(layer: BlurLayer): string {
  return layer === 'session'
    ? 'aqua.blurLayerSession'
    : layer === 'sidebar'
      ? 'aqua.blurLayerSidebar'
      : 'aqua.blurLayerRightbar'
}

/** Hint of a region's blur in the current language. */
export function blurRegionHint(id: BlurRegion): AquaLocaleKey {
  return 'aqua.blurRegionInheritDesc'
}
