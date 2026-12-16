import type { ReactElement, ReactNode } from 'react';
/**
 * Whether the pane currently opening is replacing another one that is already
 * open, rather than arriving from a closed page.
 *
 * A switch keeps the lane at its open width: the outgoing sheet unmounts and the
 * incoming one appears at full width in the same commit. Animating either end
 * would pass the lane through zero for a frame and throw the content column back
 * to the centre before it slid left again — the jump this context exists to stop.
 */
export declare const SheetHandoverContext: import("react").Context<boolean>;
/** What the pane is showing: closed, or opening / open / closing. */
export type PanePhase = 'closed' | 'opening' | 'open' | 'closing';
/**
 * Whether the viewport is too narrow to show the content column beside the pane.
 * @returns true when the middle column should be hidden.
 */
export declare function useColumnCollapse(): boolean;
/**
 * Drive the pane's entrance and exit.
 *
 * React cannot animate an unmount, so the pane stays mounted for the exit
 * animation and leaves after it. The phase is what the stylesheet reads, which
 * keeps the transition in CSS where it belongs and the timing in one place.
 * @param open - whether the pane should be showing.
 * @returns the phase to render, and a way to read whether it exists at all.
 */
export declare function usePanePhase(open: boolean, handover?: boolean): {
    phase: PanePhase;
    mounted: boolean;
};
/** Props of the pane shell. */
interface SideSheetProps {
    /** Whether it is open. */
    open: boolean;
    /** Called when the user dismisses it (the close button, or Escape). */
    onClose: () => void;
    /** Accessible name. */
    label: string;
    /** The pane body. */
    children: ReactNode;
}
/**
 * A right-hand pane: a glass card that slides in from the edge, over the page.
 *
 * Rendered in place rather than portalled, because the page is already a scroll
 * container and a portal would make the pane scroll with `body` instead.
 * `position: sticky` keeps it pinned to the top of the viewport while the content
 * scrolls under it.
 * @param props - open state, the dismiss callback, the name and the body.
 * @returns the pane.
 */
export declare function SideSheet({ open, onClose, label, children }: SideSheetProps): ReactElement | null;
/** A trailing arrow button on a card title, for "open the pane for this card". */
export declare function OpenPaneButton({ label, onClick }: {
    label: string;
    onClick: () => void;
}): ReactElement;
export {};
