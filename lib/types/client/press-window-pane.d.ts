/**
 * The window layer's own press pair.
 *
 * The press page's map tunes each pane of the window one at a time; a pane that
 * follows 全局 inherits THIS pair, the same numbers the press pane's two knobs
 * used to move. It lives in its own pane rather than inside that one because the
 * map made the pane page-shaped: the whole-window gesture is the layer's setting,
 * the way the window blur layer has its own editor beside the blur map.
 */
import type { ReactElement } from 'react';
import type { AquaPageComponentProps } from './page-props.ts';
/** What the window press pane needs beyond the page's own props. */
export interface PressWindowPaneProps extends AquaPageComponentProps {
    /** Whether the pane is showing. */
    open: boolean;
    /** Close it. */
    onClose: () => void;
}
/**
 * Render the window layer's press pair.
 * @param props - the page's injected face and the open flag.
 * @returns the pane.
 */
export declare function PressWindowPane(props: PressWindowPaneProps): ReactElement;
