/**
 * One layer's text settings, opened from the text page's map.
 *
 * The four layers share one body: three roles, each with a source. What differs is
 * only the copy and which layer it reads, so there is one component rather than four
 * that drift. The window layer has its own file because it is the one with no parent,
 * and its head text says so.
 */
import type { ReactElement } from 'react';
import type { AquaPageComponentProps } from './page-props.ts';
import { type InkLayer } from './ink-tree.ts';
/** What the pane needs beyond the page's own props. */
export interface LayerPaneProps extends AquaPageComponentProps {
    /** Which layer. */
    layer: InkLayer;
    /** Whether it is showing. */
    open: boolean;
    /** Close it. */
    onClose: () => void;
    /** One line under the title. */
    hint: string;
}
/**
 * Render one layer's text settings.
 * @param props - the page's injected face, the layer and its copy.
 * @returns the pane.
 */
export declare function LayerPane(props: LayerPaneProps): ReactElement;
