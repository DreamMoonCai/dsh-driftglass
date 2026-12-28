/**
 * The live glass sample: a pane drawn over a dense high-frequency test picture.
 *
 * It reads the resolved glass tokens for the active scheme directly as CSS
 * custom properties, so the sample in a region or layer pane always shows
 * exactly what that region or layer resolves to — inherit, preset or custom.
 * The stage is the same picture the material page always shipped: a theme-hued
 * gradient with a low-alpha diagonal lattice underneath, built inline as an
 * SVG data URL so no asset ships.
 */
import type { CSSProperties, ReactElement } from 'react'
import type { EffectScheme } from './effect-tuning.ts'
import {
  resolveLayerBlur,
  resolveRegionBlur,
  glassTokens,
  type BlurLayer,
  type BlurLayerTuning,
  type BlurRegion,
  type BlurTuning,
} from './blur-tuning.ts'
import { hueOf, rotateHue } from './theme-preset.ts'
import css from './page.module.css'

/** The sample-stage picture, rotated to the theme's anchor hue. */
export function sampleStage(hue: number | null): string {
  // The shipped gradient's own anchor: its deep blue. Rotating from here puts a
  // crimson theme's stage where its crimson belongs.
  const BASE_HUE = 213
  const at = (colour: string): string => (hue === null ? colour : rotateHue(colour, BASE_HUE, hue))
  // Diagonal hairlines, drawn low-contrast and far apart so they read as texture
  // rather than as a grid. Both directions cross the gradient, which is what
  // gives any blur radius an edge to soften in every direction.
  const lattice: string[] = []
  for (let offset = -300; offset < 1100; offset += 24) {
    lattice.push(`<line x1="${offset}" y1="0" x2="${offset + 300}" y2="300" stroke="#ffffff" stroke-width="1" opacity="0.12"/>`)
    lattice.push(`<line x1="${offset}" y1="300" x2="${offset + 300}" y2="0" stroke="${at('#061426')}" stroke-width="1" opacity="0.1"/>`)
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="300" viewBox="0 0 800 300">
    <defs>
      <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${at('#0a1a30')}"/>
        <stop offset="14%" stop-color="${at('#123a6b')}"/>
        <stop offset="30%" stop-color="${at('#2f7bd8')}"/>
        <stop offset="44%" stop-color="${at('#7fc4f2')}"/>
        <stop offset="56%" stop-color="${at('#e8c37a')}"/>
        <stop offset="66%" stop-color="${at('#f2a06b')}"/>
        <stop offset="78%" stop-color="${at('#8f6ff0')}"/>
        <stop offset="90%" stop-color="${at('#4bc39a')}"/>
        <stop offset="100%" stop-color="${at('#0a2033')}"/>
      </linearGradient>
      <radialGradient id="lamp" cx="0.18" cy="0.12" r="0.7">
        <stop offset="0%" stop-color="${at('#dcefff')}" stop-opacity="0.42"/>
        <stop offset="100%" stop-color="${at('#dcefff')}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="glow" cx="0.84" cy="0.9" r="0.55">
        <stop offset="0%" stop-color="${at('#61e0d8')}" stop-opacity="0.3"/>
        <stop offset="100%" stop-color="${at('#61e0d8')}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="800" height="300" fill="url(#sea)"/>
    ${lattice.join('')}
    <rect width="800" height="300" fill="url(#lamp)"/>
    <rect width="800" height="300" fill="url(#glow)"/>
  </svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

/** Props of the glass sample. */
export interface GlassSampleProps {
  /** Which scheme's slot to resolve. */
  scheme: EffectScheme
  /** The stored layer records and the region records (for inherit). */
  layers: Readonly<Record<BlurLayer, BlurLayerTuning>>
  regions: Readonly<Record<BlurRegion, BlurTuning>>
  /** Show the region's resolved triple, or a layer's own. */
  target: { kind: 'region'; id: BlurRegion } | { kind: 'layer'; layer: BlurLayer }
  /** Theme settings, so the stage follows the theme hue. */
  theme: Parameters<typeof hueOf>[0]
  /** Localised title and body shown inside the pane. */
  title: string
  body: string
}

/**
 * The live glass sample used at the top of every region and layer pane.
 * @param props - the resolved glass source, scheme and copy.
 * @returns the stage with the sample pane.
 */
export function GlassSample({ scheme, layers, regions, target, theme, title, body }: GlassSampleProps): ReactElement {
  const pair = target.kind === 'region'
    ? resolveRegionBlur(target.id, layers, regions, scheme)
    : resolveLayerBlur(layers, target.layer, scheme)
  const tokens = glassTokens(pair)
  const style = {
    '--dsh-aqua-blur': tokens.blur,
    '--dsh-aqua-frost': tokens.frost,
    '--dsh-aqua-glass-dim': tokens.dim,
    '--dsh-aqua-glass-lift': tokens.lift,
  } as CSSProperties
  return (
    <div className={css.sampleStage} style={{ ...style, backgroundImage: sampleStage(hueOf(theme)) }}>
      <div className={css.samplePane}>
        <div className={css.sampleTitle}>{title}</div>
        <div className={css.sampleBody}>{body}</div>
      </div>
    </div>
  )
}
