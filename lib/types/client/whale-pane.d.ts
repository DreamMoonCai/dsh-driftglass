/**
 * The whale's own pane — the first card on this page to have one.
 *
 * It opens with the card from 环境装饰 flat on the pane surface, not inside a
 * second card: the pane IS the card, so wrapping the title, description, sample
 * and controls in their own box drew an outline 14px inside another outline. The
 * only nested block is the ink section, which is a group of its own controls and
 * reads as one.
 *
 * The switch is deliberately absent: the pane is opened FROM a card that already
 * has it, so repeating it here would be a second control for the same flag with
 * no visible connection to the first.
 *
 * The pane is a `SideSheet`, so it slides in from the right edge, closes on
 * Escape, and gives way to the page's content on a narrow window the same way the
 * host's workbench does.
 */
import type { ReactElement } from 'react';
import type { AquaPageComponentProps } from './page-props.ts';
/** Props: the page's injected face plus the sheet's open state. */
export interface WhalePaneProps extends AquaPageComponentProps {
    /** Whether the pane is showing. */
    open: boolean;
    /** Close it. */
    onClose: () => void;
}
/**
 * Render the whale pane.
 * @param props - the page's injected setters and store, plus open state.
 * @returns the pane.
 */
export declare function WhalePane(props: WhalePaneProps): ReactElement;
