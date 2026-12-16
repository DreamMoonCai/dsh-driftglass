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
import type { ReactElement } from 'react';
import type { AquaPageComponentProps } from './page-props.ts';
import { type PressRegion } from './region-tuning.ts';
/** What the region pane needs beyond the page's own props. */
export interface RegionPaneProps extends AquaPageComponentProps {
    /** Which pane of the window this is. */
    id: PressRegion;
    /** Whether the pane is showing. */
    open: boolean;
    /** Close it. */
    onClose: () => void;
    /** The region's name, translated. */
    title: string;
    /** One line under the title. */
    hint: string;
}
/**
 * Render one region's pane.
 * @param props - the page's injected face, the region id and its copy.
 * @returns the pane.
 */
export declare function RegionPane(props: RegionPaneProps): ReactElement;
