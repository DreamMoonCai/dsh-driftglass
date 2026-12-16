import type { ReactElement } from 'react';
import type { AquaPageComponentProps } from './page-props.ts';
import { type MediaKind } from './media-library.ts';
/** What the drawer needs beyond the page's own props. */
export interface MediaLibraryPaneProps extends AquaPageComponentProps {
    /** Whether it is showing. */
    open: boolean;
    /** Close it. */
    onClose: () => void;
    /** Which scheme's slot is being edited. */
    scheme: 'light' | 'dark';
    /** Which kind the slot wants: a picture mode lists pictures, a film mode films. */
    mode: MediaKind;
}
/**
 * Render the drawer.
 *
 * `busy` is one flag for the whole pane rather than one per row: the writes go to
 * the same IndexedDB and two in flight at once would race the list they both rewrite.
 * @param props - the page's injected face plus the drawer's own state.
 * @returns the pane.
 */
export declare function MediaLibraryPane(props: MediaLibraryPaneProps): ReactElement;
