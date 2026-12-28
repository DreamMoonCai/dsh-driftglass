/**
 * One region's or one layer's glass settings: blur, frost and brightness.
 *
 * Opened from the material page's glass map. The shape mirrors the text map's
 * role card: the sources come first with their icons, and only 自定义 shows the
 * knobs, because a knob under a followed source would edit a number nothing reads.
 *
 * The window layer has no parent layer, so its sources are 跟随预设 (the shipped
 * numbers) and 自定义 (its own three numbers). Every layer inside it and every
 * region adds 跟随上层, which follows the layer it sits in — and that layer, by
 * default, follows the window.
 */
import type { ReactElement } from 'react'
import type { EffectScheme } from './effect-tuning.ts'
import type { AquaPageComponentProps } from './page-props.ts'
import {
  BLUR_DEFAULTS,
  BLUR_LAYER_DEFAULTS,
  BLUR_RANGE,
  BRIGHTNESS_RANGE,
  FROST_RANGE,
  type BlurLayer,
  type BlurLayerMode,
  type BlurMode,
  type BlurRegion,
} from './blur-tuning.ts'
import { hueOf } from './theme-preset.ts'
import { GlassSample } from './sample.tsx'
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

/** A globe: the layer above, which everything inside it shares. */
function InheritIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
      <circle cx="9" cy="9" r="6.2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 2.8a6.2 6.2 0 0 1 0 12.4z" fill="currentColor" opacity="0.85" />
    </svg>
  )
}

/** A plate: the shipped glass numbers. */
function PresetIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
      <rect x="2.6" y="4.2" width="12.8" height="9.6" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2.6 11.4h12.8" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

/** A droplet: a value of your own. */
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

/** The glyph for each source. */
const MODE_ICON: Readonly<Record<BlurMode, () => ReactElement>> = {
  inherit: InheritIcon,
  preset: PresetIcon,
  custom: CustomIcon,
}

/** What a blur region pane needs beyond the page's own props. */
export interface BlurRegionPaneProps extends AquaPageComponentProps {
  id: BlurRegion
  open: boolean
  onClose: () => void
  title: string
  hint: string
}

/** The sources a region offers: it always has a layer above it. */
const REGION_MODES: readonly BlurMode[] = ['inherit', 'preset', 'custom']

/** The sources a layer offers: the window has no layer above it, so it picks preset or custom. */
function layerModes(layer: BlurLayer): readonly BlurMode[] {
  return layer === 'window' ? ['preset', 'custom'] : ['inherit', 'preset', 'custom']
}

/** The three knobs a record carries under 自定义. */
function TuningKnobs(props: {
  t: AquaPageComponentProps['t']
  record: { blur: Record<EffectScheme, number>; frost: Record<EffectScheme, number>; brightness: Record<EffectScheme, number> }
  scheme: EffectScheme
  onBlur: (value: number) => void
  onFrost: (value: number) => void
  onBrightness: (value: number) => void
}): ReactElement {
  const { t, record, scheme, onBlur, onFrost, onBrightness } = props
  return (
    <section className={css.paneCard} data-dsh-theme-card>
      <Knob
        label={t('aqua.blur')}
        value={record.blur[scheme]}
        min={BLUR_RANGE.min}
        max={BLUR_RANGE.max}
        step={BLUR_RANGE.step}
        unit={BLUR_RANGE.unit}
        onChange={onBlur}
      />
      <Knob
        label={t('aqua.frost')}
        value={record.frost[scheme]}
        min={FROST_RANGE.min}
        max={FROST_RANGE.max}
        step={FROST_RANGE.step}
        unit={FROST_RANGE.unit}
        onChange={onFrost}
      />
      <Knob
        label={t('aqua.glassBrightness')}
        value={record.brightness[scheme]}
        min={BRIGHTNESS_RANGE.min}
        max={BRIGHTNESS_RANGE.max}
        step={BRIGHTNESS_RANGE.step}
        unit={BRIGHTNESS_RANGE.unit}
        onChange={onBrightness}
      />
    </section>
  )
}

/** The source buttons shared by the region and layer panes. */
function ModeChoices(props: {
  t: AquaPageComponentProps['t']
  chosen: BlurMode
  modes: readonly BlurMode[]
  onPick: (mode: BlurMode) => void
}): ReactElement {
  const { t, chosen, modes, onPick } = props
  const label = (mode: BlurMode): string => {
    switch (mode) {
      case 'inherit': return t('aqua.blurRegionInherit')
      case 'preset': return t('aqua.blurRegionPreset')
      default: return t('aqua.blurRegionCustom')
    }
  }
  const desc = (mode: BlurMode): string => {
    switch (mode) {
      case 'inherit': return t('aqua.blurRegionInheritDesc')
      case 'preset': return t('aqua.blurRegionPresetDesc')
      default: return t('aqua.blurRegionCustomDesc')
    }
  }
  return (
    <div className={css.choices}>
      {modes.map(mode => (
        <button
          key={mode}
          type="button"
          className={chosen === mode ? css.choiceActive : css.choice}
          aria-pressed={chosen === mode}
          onClick={() => { onPick(mode) }}
        >
          <span className={css.choiceIcon}>{MODE_ICON[mode]()}</span>
          <span className={css.choiceText}>
            <span className={css.choiceTitle}>{label(mode)}</span>
            <span className={css.choiceDesc}>{desc(mode)}</span>
          </span>
          {chosen === mode && <span className={css.choiceMark}><TickIcon /></span>}
        </button>
      ))}
    </div>
  )
}

/**
 * Render one pane's glass blur, frost and brightness settings.
 * @param props - the page's injected face, the region id and its copy.
 * @returns the pane.
 */
export function BlurRegionPane(props: BlurRegionPaneProps): ReactElement {
  const {
    t, useStore, open, onClose, id, title, hint,
    setBlurRegionMode, setBlurRegionBlur, setBlurRegionFrost, setBlurRegionBrightness,
  } = props
  const dark = useStore(s => s.dark)
  const blurLayers = useStore(s => s.blurLayers)
  const blurRegions = useStore(s => s.blurRegions)
  const theme = useStore(s => s.theme)
  const region = useStore(s => s.blurRegions?.[id]) ?? BLUR_DEFAULTS[id]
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

      <GlassSample
        scheme={scheme}
        layers={blurLayers ?? BLUR_LAYER_DEFAULTS}
        regions={blurRegions ?? BLUR_DEFAULTS}
        target={{ kind: 'region', id }}
        theme={theme}
        title={t('aqua.materialSample')}
        body={t('aqua.materialSampleText')}
      />

      <div className={css.paneSection} aria-label={title}>
        <ModeChoices t={t} chosen={region.mode} modes={REGION_MODES} onPick={(mode) => { setBlurRegionMode(id, mode) }} />
        {region.mode === 'custom' && (
          <TuningKnobs
            t={t}
            record={region}
            scheme={scheme}
            onBlur={(value) => { setBlurRegionBlur(id, value, scheme) }}
            onFrost={(value) => { setBlurRegionFrost(id, value, scheme) }}
            onBrightness={(value) => { setBlurRegionBrightness(id, value, scheme) }}
          />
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
  hint?: string
}

/**
 * Render one layer's glass blur, frost and brightness settings.
 * @param props - the page's injected face, the layer and its copy.
 * @returns the pane.
 */
export function BlurLayerPane(props: BlurLayerPaneProps): ReactElement {
  const {
    t, useStore, open, onClose, layer, title, hint,
    setBlurLayerMode, setBlurLayerBlur, setBlurLayerFrost, setBlurLayerBrightness,
  } = props
  const dark = useStore(s => s.dark)
  const blurLayers = useStore(s => s.blurLayers)
  const blurRegions = useStore(s => s.blurRegions)
  const theme = useStore(s => s.theme)
  const record = useStore(s => s.blurLayers?.[layer]) ?? BLUR_LAYER_DEFAULTS[layer]
  const scheme: EffectScheme = dark ? 'dark' : 'light'
  const modes = layerModes(layer)

  return (
    <SideSheet open={open} onClose={onClose} label={title}>
      <div className={css.paneHead}>
        <div className={css.cardHeadText}>
          <div className={css.sectionTitle}>{title}</div>
          <div className={css.sectionHint}>{hint ?? t('aqua.blurLayerHint')}</div>
        </div>
        <button type="button" className={css.paneClose} aria-label={t('aqua.paneClose')} onClick={onClose}>
          <CloseIcon />
        </button>
      </div>

      <GlassSample
        scheme={scheme}
        layers={blurLayers ?? BLUR_LAYER_DEFAULTS}
        regions={blurRegions ?? BLUR_DEFAULTS}
        target={{ kind: 'layer', layer }}
        theme={theme}
        title={t('aqua.materialSample')}
        body={t('aqua.materialSampleText')}
      />

      <div className={css.paneSection} aria-label={title}>
        <ModeChoices
          t={t}
          chosen={record.mode as BlurLayerMode}
          modes={modes}
          onPick={(mode) => { setBlurLayerMode(layer, mode) }}
        />
        {record.mode === 'custom' && (
          <TuningKnobs
            t={t}
            record={record}
            scheme={scheme}
            onBlur={(value) => { setBlurLayerBlur(layer, value, scheme) }}
            onFrost={(value) => { setBlurLayerFrost(layer, value, scheme) }}
            onBrightness={(value) => { setBlurLayerBrightness(layer, value, scheme) }}
          />
        )}
      </div>
    </SideSheet>
  )
}

/** Label of a layer in the current language. */
export function blurLayerLabelKey(layer: BlurLayer): string {
  return layer === 'window'
    ? 'aqua.blurLayerWindow'
    : layer === 'session'
      ? 'aqua.blurLayerSession'
      : layer === 'sidebar'
        ? 'aqua.blurLayerSidebar'
        : 'aqua.blurLayerRightbar'
}

/** Hint of a region's blur in the current language. */
export function blurRegionHint(id: BlurRegion): import('./locales.ts').AquaLocaleKey {
  return 'aqua.blurRegionInheritDesc'
}
