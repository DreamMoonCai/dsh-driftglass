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
import type { ReactElement } from 'react';
import type { EffectScheme } from './effect-tuning.ts';
import { type BlurLayer, type BlurLayerTuning, type BlurRegion, type BlurTuning } from './blur-tuning.ts';
import { hueOf } from './theme-preset.ts';
/** The sample-stage picture, rotated to the theme's anchor hue. */
export declare function sampleStage(hue: number | null): string;
/** Props of the glass sample. */
export interface GlassSampleProps {
    /** Which scheme's slot to resolve. */
    scheme: EffectScheme;
    /** The stored layer records and the region records (for inherit). */
    layers: Readonly<Record<BlurLayer, BlurLayerTuning>>;
    regions: Readonly<Record<BlurRegion, BlurTuning>>;
    /** Show the region's resolved triple, or a layer's own. */
    target: {
        kind: 'region';
        id: BlurRegion;
    } | {
        kind: 'layer';
        layer: BlurLayer;
    };
    /** Theme settings, so the stage follows the theme hue. */
    theme: Parameters<typeof hueOf>[0];
    /** Localised title and body shown inside the pane. */
    title: string;
    body: string;
}
/**
 * The live glass sample used at the top of every region and layer pane.
 * @param props - the resolved glass source, scheme and copy.
 * @returns the stage with the sample pane.
 */
export declare function GlassSample({ scheme, layers, regions, target, theme, title, body }: GlassSampleProps): ReactElement;
