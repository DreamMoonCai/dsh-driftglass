/**
 * One pane's text settings, opened by clicking that pane on the window map.
 *
 * This is the shape the press page already uses: a map of the real panes, and a
 * side sheet per pane. It replaced a column of five blocks with two selects and a
 * colour each, which asked the reader to translate "left rail" into a location
 * themselves.
 *
 * The four role cards are the SAME cards a layer's editor draws — same icons, same
 * source buttons, same four value rows — because a pane and its layer ask one question
 * one depth apart. They used to be two renderings, which is why a rail's sheet showed
 * its roles twice: once without icons (the pane's) and once with them (the layer's).
 * The layer's own editor is still one click away on the map, so nothing was lost by
 * keeping this sheet to the pane.
 *
 * The follow control is the theme page's ink channel, plus this pane's own switch
 * inside it: the channel says "the theme owns text ink", and the per-pane switch
 * says which panes take it. Both are the same flags the theme page shows, so the
 * summary and the pane can never disagree.
 */
import type { ReactElement } from 'react';
import type { AquaPageComponentProps } from './page-props.ts';
import type { InkRegion } from './text-tuning.ts';
/** What the pane needs beyond the page's own props. */
export interface InkPaneProps extends AquaPageComponentProps {
    /** Which pane of the window this is. */
    id: InkRegion;
    /** Whether the pane is showing. */
    open: boolean;
    /** Close it. */
    onClose: () => void;
    /** The pane's name, translated. */
    title: string;
    /** One line under the title. */
    hint: string;
}
/**
 * Render one pane's text settings.
 * @param props - the page's injected face, the pane id and its copy.
 * @returns the pane.
 */
export declare function InkPane(props: InkPaneProps): ReactElement;
