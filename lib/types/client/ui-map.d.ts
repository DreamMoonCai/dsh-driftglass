import type { ReactElement } from 'react';
import type { PressRegion } from './region-tuning.ts';
import type { InkLayer } from './ink-tree.ts';
/** Props of the map. */
export interface UiMapProps {
    /** Resolve a region's label. */
    label: (id: PressRegion) => string;
    /**
     * Regions whose press is switched off.
     *
     * Shown, not hidden: the pane is still there in the window, and a map that
     * omitted it would stop matching the window it claims to draw.
     */
    off?: readonly PressRegion[];
    /** The region whose settings are open, if any. */
    selected?: PressRegion | null;
    /** Called when a block is chosen. */
    onPick: (id: PressRegion) => void;
    /**
     * Called when the conversation layer is chosen.
     *
     * Optional, and omitted on the press page: that layer has no tilt of its own, so a
     * block that opened an empty page there would be a control that does nothing.
     */
    onPickSession?: () => void;
    /** The label of that layer. */
    sessionLabel?: string;
    /**
     * Called when a layer is chosen.
     *
     * Three layers have a region on the map already (the two rails and, through the
     * session block, the conversation), so this is the way in for the window band and
     * for the session block — and for the rails when the caller wants the LAYER's
     * settings rather than the pane's.
     */
    onPickLayer?: (id: InkLayer) => void;
    /** Resolve a layer's label. */
    layerLabel?: (id: InkLayer) => string;
    /**
     * Called when the window band is chosen — the press page's way into the
     * window layer's own press pair. Omitted by callers whose window layer has
     * nothing of its own to tune, which leaves the band painted and inert.
     */
    onPickWindow?: () => void;
    /** The window band's label. */
    windowLabel?: string;
}
/**
 * Draw the window with its glass panes.
 *
 * Every block is a button: this component is only mounted while the map is open,
 * so there is no inert mode to carry.
 * @param props - the label resolver, the current region and the picker.
 * @returns the map.
 */
export declare function UiMap({ label, off, selected, onPick, onPickSession, sessionLabel, onPickLayer, layerLabel, onPickWindow, windowLabel, }: UiMapProps): ReactElement;
/** Props of the expandable map block on the press card. */
export interface UiMapSectionProps {
    /** Resolve a region's label. */
    label: (id: PressRegion) => string;
    /** Regions whose press is switched off. */
    off: readonly PressRegion[];
    /** Called when a block is chosen. */
    onPick: (id: PressRegion) => void;
    /** One line above the map, so the picture has a caption. */
    hint?: string;
    /** Called when the conversation layer is chosen; see {@link UiMapProps}. */
    onPickSession?: () => void;
    /** The layer's label. */
    sessionLabel?: string;
    /** Called when a layer is chosen; see {@link UiMapProps}. */
    onPickLayer?: (id: InkLayer) => void;
    /** Resolve a layer's label. */
    layerLabel?: (id: InkLayer) => string;
    /** Called when the window band is chosen; see {@link UiMapProps}. */
    onPickWindow?: () => void;
    /** The window band's label. */
    windowLabel?: string;
}
/**
 * The map and its caption, shown only while the card's foot toggle says so.
 *
 * The toggle itself lives in the card's foot row, next to the switch — that is
 * where the reader already is after reading the sample, so the map opens under
 * their eyes instead of from a corner of a card they may not have noticed.
 * @param props - the labels, the picker and the caption.
 * @returns the section.
 */
export declare function UiMapSection({ label, off, onPick, hint, onPickSession, sessionLabel, onPickLayer, layerLabel, onPickWindow, windowLabel }: UiMapSectionProps): ReactElement;
/** Label of a region in the current language. */
export declare function regionLabelKey(id: PressRegion): string;
/** Hint of a region in the current language. */
export declare function regionHintKey(id: PressRegion): string;
/** A chevron: the map opens downward. */
export declare function MapToggleIcon({ open }: {
    open: boolean;
}): ReactElement;
/** Whether the map is open, kept with the component that draws it. */
export declare function useMapOpen(): [boolean, () => void];
