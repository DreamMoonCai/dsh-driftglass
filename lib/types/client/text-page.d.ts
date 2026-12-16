/**
 * The text-effects page: the window map, and the face the prose is set in.
 *
 * The page used to be three cards of knobs plus a map. Two of those cards were the
 * conversation's OWN settings — its ink, its explanatory copy, its line rhythm — and
 * they answered a question about a layer rather than about a pane, which is why
 * they sat next to a map that could not point at them. They live in the conversation
 * pane now, opened by clicking that layer on the map.
 *
 * What is left here is what belongs to no single pane: the map itself, and the face,
 * the size and the weight the whole document is set in.
 */
import type { ReactElement } from 'react';
import type { AquaPageComponentProps } from './page-props.ts';
import type { AquaPageActions } from './panel-page.tsx';
/**
 * Render the text page.
 * @param props - the page's injected setters and store.
 * @returns the page.
 */
export declare function TextPage(props: AquaPageComponentProps & {
    pageActions: AquaPageActions;
}): ReactElement;
