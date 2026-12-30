/**
 * Per-layer and per-region glass tuning: blur, frost and brightness.
 *
 * The material page tunes one global glass (blur, frost, brightness). The panes
 * are not the same size though: a wide composer slab and a narrow rail read
 * differently at the same radius, and a popup over dense text wants less blur than
 * the transcript behind it. So the glass map mirrors the text / ink tree:
 *
 *   window                    the whole window, outermost, has no parent
 *   ├── session               the conversation: header, composer, environment
 *   ├── sidebar               the left rail
 *   └── rightbar              the right workbench card
 *
 * Each layer and each region answers `preset` (the shipped numbers), `global`
 * (the material page's knobs), `custom` (its own numbers) or `inherit` (follow
 * the layer above). The window layer has no layer above it, so it offers
 * preset / global / custom — one more source than a child layer.
 */
import type { EffectScheme } from './effect-tuning.ts';
import type { PressRegion } from './region-tuning.ts';
/** The panes the glass map can tune, reusing the press regions' ids. */
export type BlurRegion = PressRegion;
/** Every region id, in the order the map lists them. */
export declare const BLUR_REGION_IDS: readonly BlurRegion[];
/** The layers that can carry their own glass, outermost first. */
export type BlurLayer = 'window' | 'session' | 'sidebar' | 'rightbar';
/** Every layer id, in the order the editors list them. */
export declare const BLUR_LAYER_IDS: readonly BlurLayer[];
/** Which layer each region sits in. */
export declare const BLUR_REGION_LAYER: Readonly<Record<BlurRegion, BlurLayer>>;
/** Every region id, in the order the map lists them. */
export declare const REGION_IDS_FOR_BLUR: readonly PressRegion[];
/**
 * Where a region's (or a layer's) glass numbers come from.
 *
 * `inherit` — the layer above (the layer it sits in, or the parent layer).
 * `preset`  — the shipped glass numbers, ignoring every layer.
 * `custom`  — its own numbers. The window's custom triple is the three knobs
 *             that used to sit on the material page (blur, frost, brightness).
 */
export type BlurMode = 'inherit' | 'preset' | 'custom';
/** Where a layer's glass numbers come from. Same union as a region's. */
export type BlurLayerMode = BlurMode;
/** One layer's glass numbers and where they come from. */
export interface BlurLayerTuning {
    mode: BlurLayerMode;
    /** Blur radius in px, per scheme. */
    blur: Record<EffectScheme, number>;
    /** Frost percent (the same 0-100 scale the global frost knob uses), per scheme. */
    frost: Record<EffectScheme, number>;
    /** Glass brightness, -100..100, per scheme. */
    brightness: Record<EffectScheme, number>;
}
/** One region's glass numbers and where they come from. */
export interface BlurTuning {
    mode: BlurMode;
    /** Blur radius in px, per scheme. */
    blur: Record<EffectScheme, number>;
    /** Frost percent (the same 0-100 scale the global frost knob uses), per scheme. */
    frost: Record<EffectScheme, number>;
    /** Glass brightness, -100..100, per scheme. */
    brightness: Record<EffectScheme, number>;
}
/** The shipped glass numbers: the `preset` source. */
export declare const BLUR_PRESET_PAIR: BlurPair;
/** The shipped per-layer values: every child layer follows the window. */
export declare const BLUR_LAYER_DEFAULTS: Readonly<Record<BlurLayer, BlurLayerTuning>>;
/** The shipped per-region values. */
export declare const BLUR_DEFAULTS: Readonly<Record<BlurRegion, BlurTuning>>;
/** Range of the blur knob, px. */
export declare const BLUR_RANGE: {
    readonly min: 0;
    readonly max: 40;
    readonly step: 0.5;
    readonly unit: "px";
};
/** Range of the frost knob, percent. */
export declare const FROST_RANGE: {
    readonly min: 0;
    readonly max: 100;
    readonly step: 1;
    readonly unit: "%";
};
/** Range of the glass-brightness knob, -100..100. */
export declare const BRIGHTNESS_RANGE: {
    readonly min: -100;
    readonly max: 100;
    readonly step: 1;
    readonly unit: "%";
};
/**
 * Read a stored region record, clamped and defaulted.
 * @param id - which region.
 * @param stored - whatever was found in storage, possibly nothing.
 * @returns a complete record.
 */
export declare function normaliseBlurRegion(id: BlurRegion, stored: unknown): BlurTuning;
/**
 * Read a stored layer record, clamped and defaulted.
 * @param layer - which layer.
 * @param stored - whatever was found in storage, possibly nothing.
 * @returns a complete record.
 */
export declare function normaliseBlurLayer(layer: BlurLayer, stored: unknown): BlurLayerTuning;
/** One resolved triple: blur px, frost percent and glass brightness. */
export interface BlurPair {
    blur: number;
    frost: number;
    brightness: number;
}
/** The four CSS values a resolved triple becomes. */
export interface GlassTokens {
    /** `--dsh-aqua-blur-*` value, with the px unit. */
    blur: string;
    /** `--dsh-aqua-frost-*` value, the 0-1.4 alpha multiplier. */
    frost: string;
    /** `--dsh-aqua-dim-*` value, the mix share toward ink. */
    dim: string;
    /** `--dsh-aqua-lift-*` value, the added fill share. */
    lift: string;
}
/** The glass-brightness multiplier for one signed value; 1 at 0. */
export declare function brightFactor(brightness: number): number;
/**
 * Turn one resolved triple into the four custom-property values every pane and
 * the live glass sample read.
 * @param pair - the resolved triple.
 * @returns the CSS values.
 */
export declare function glassTokens(pair: BlurPair): GlassTokens;
/**
 * Resolve one layer's effective triple on its own.
 *
 * The window layer has no parent: its `inherit` (old records) falls back to
 * `fallback`. A child layer walks up to the window, which is what makes a
 * region following its layer answer the window's knobs.
 * @param layers - the stored layer records.
 * @param layer - which layer.
 * @param scheme - which scheme's slot to resolve.
 * @param fallback - the triple an old `inherit` on the window resolves to.
 * @returns the effective triple.
 */
export declare function resolveLayerBlur(layers: Readonly<Record<BlurLayer, BlurLayerTuning>>, layer: BlurLayer, scheme: EffectScheme, fallback?: BlurPair): BlurPair;
/**
 * Resolve one region's effective triple.
 * @param id - which region.
 * @param layers - the stored layer records.
 * @param regions - the stored region records.
 * @param scheme - which scheme's slot to resolve.
 * @returns the effective triple.
 */
export declare function resolveRegionBlur(id: BlurRegion, layers: Readonly<Record<BlurLayer, BlurLayerTuning>>, regions: Readonly<Record<BlurRegion, BlurTuning>>, scheme: EffectScheme): BlurPair;
/**
 * Resolve every region's effective glass for one scheme.
 *
 * The window layer carries the three glass numbers (blur, frost, brightness)
 * as its `custom` triple; `preset` is the shipped triple, and `inherit` walks
 * to the layer above (a region's layer, or a layer's parent layer, all the
 * way out to the window).
 * @param global - fallback triple for records that predate the window layer.
 * @param layers - the stored layer records.
 * @param regions - the stored region records.
 * @param scheme - which scheme's slot to resolve.
 * @returns the effective triple per region.
 */
export declare function resolveBlur(global: BlurPair, layers: Record<BlurLayer, BlurLayerTuning>, regions: Record<BlurRegion, BlurTuning>, scheme: EffectScheme): Record<BlurRegion, BlurPair>;
