/**
 * The conversation layer's own text settings.
 *
 * The conversation is one of the four ink layers, and this pane shows that layer's
 * three roles. The small copy's family and the layer-wide line rhythm used to live
 * here too; both are per-role answers now, so they sit inside each role's card and
 * this pane is only the three role cards.
 *
 * The single 会话字色 row that used to live here is gone, folded into the body role.
 * It had the wrong reach: its switch was the theme's document-wide ink channel, so
 * pressing 取消跟随 recoloured the rails and every sheet as well, while the row said
 * 会话. The body role writes a property scoped to the conversation, so the control now
 * does what its name says — and it gained the two small roles on the way, which the
 * old row could not express at all.
 */
import type { ReactElement } from 'react';
import type { AquaPageComponentProps } from './page-props.ts';
/** What the pane needs beyond the page's own props. */
export interface SessionPaneProps extends AquaPageComponentProps {
    /** Whether it is showing. */
    open: boolean;
    /** Close it. */
    onClose: () => void;
}
/**
 * Render the conversation's text settings.
 * @param props - the page's injected setters and store.
 * @returns the pane.
 */
export declare function SessionPane(props: SessionPaneProps): ReactElement;
