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
import type { ReactElement } from 'react';
import type { AquaPageComponentProps } from './page-props.ts';
import { type BlurLayer, type BlurRegion } from './blur-tuning.ts';
/** What a blur region pane needs beyond the page's own props. */
export interface BlurRegionPaneProps extends AquaPageComponentProps {
    id: BlurRegion;
    open: boolean;
    onClose: () => void;
    title: string;
    hint: string;
}
/**
 * Render one pane's glass blur, frost and brightness settings.
 * @param props - the page's injected face, the region id and its copy.
 * @returns the pane.
 */
export declare function BlurRegionPane(props: BlurRegionPaneProps): ReactElement;
/** What a blur layer pane needs beyond the page's own props. */
export interface BlurLayerPaneProps extends AquaPageComponentProps {
    layer: BlurLayer;
    open: boolean;
    onClose: () => void;
    title: string;
    hint?: string;
}
/**
 * Render one layer's glass blur, frost and brightness settings.
 * @param props - the page's injected face, the layer and its copy.
 * @returns the pane.
 */
export declare function BlurLayerPane(props: BlurLayerPaneProps): ReactElement;
/** Label of a layer in the current language. */
export declare function blurLayerLabelKey(layer: BlurLayer): string;
/** Hint of a region's blur in the current language. */
export declare function blurRegionHint(id: BlurRegion): import('./locales.ts').AquaLocaleKey;
