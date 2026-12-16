/**
 * The theme preset page.
 *
 * A preset is a whole look — ink, glass, water, glow, fish, mesh — and every
 * channel has its own switch. That is the design: a reader who wants crimson
 * water turns the ink off and keeps their own text colour, and turning the
 * channel back on restores the preset's without having lost anything.
 *
 * The pane on the right is where one pane of the window opts in or out of the
 * preset's ink, chosen on the same map the press page draws.
 */
import type { ReactElement } from 'react';
import type { AquaPageComponentProps } from './page-props.ts';
/**
 * Render the theme page.
 * @param props - the page's injected setters and store.
 * @returns the page.
 */
export declare function ThemePage(props: AquaPageComponentProps): ReactElement;
