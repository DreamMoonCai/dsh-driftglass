import type { ReactElement } from 'react';
import type { AquaPageComponentProps } from './page-props.ts';
/**
 * Render the font import section.
 *
 * It keeps only the import button and the imported list; the code and terminal face
 * pickers live in their scope panes on the text page.
 * @param props - the page's injected setters and store.
 * @returns the section.
 */
export declare function FontSections(props: AquaPageComponentProps): ReactElement;
