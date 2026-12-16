/**
 * Spot geometry + overlay maintenance, shared by the spotlight/tilt
 * controller (spotlight.ts).
 *
 * A "spot" is a floating-glass pane stamped with `data-dsh-aqua-spot` by the
 * seam-stamper. One injected overlay lives inside a spot:
 * `data-dsh-aqua-glow` — the cursor glow surface (geometry set by the hover
 * controller; the radial fill lives in the stylesheet). It is re-attached
 * after React re-renders wipe it (one shared MutationObserver).
 */
/** Seam attribute marking a floating-glass pane as a spotlight target. */
export declare const SPOT_ATTR = "data-dsh-aqua-spot";
/** Attribute on the injected glow overlay div. */
export declare const GLOW_ATTR = "data-dsh-aqua-glow";
/** Marker set on a pane while the pointer is inside it. */
export declare const ON_ATTR = "data-spot-on";
/**
 * A floating popup that takes the press but NOT the glow.
 *
 * A `role='menu'` list, a `role='listbox'` picker and a small anchored dialog
 * are `position: fixed` boxes that are already their own glass, so the
 * cursor-driven press measures them exactly like a card. They cannot take the
 * glow overlay, for two reasons: the overlay is an absolutely positioned child
 * and these boxes scroll (`overflow-y: auto`), so appending one grows a scrollbar
 * out of nowhere — the trap recorded for the session panel; and the pane rule
 * that `SPOT_ATTR` triggers sets `position: relative`, which would tear a fixed
 * popup out of its anchor.
 *
 * So they carry this separate marker: the controller tracks the pointer over
 * them and writes the same transform, and never injects an overlay.
 */
export declare const PRESSABLE_ATTR = "data-dsh-aqua-pressable";
/** Selector matching every stamped popup. */
export declare const PRESSABLE_SELECTOR = "[data-dsh-aqua-pressable]";
/** Selector matching every stamped pane. */
export declare const SPOT_SELECTOR = "[data-dsh-aqua-spot]";
/** Nearest stamped pane from an event target (null when outside all panes). */
export declare function closestSpot(target: EventTarget | null): HTMLElement | null;
/** Nearest stamped popup from an event target (null when outside all of them). */
export declare function closestPressable(target: EventTarget | null): HTMLElement | null;
/** Every stamped pane in document order. */
export declare function spotElements(): HTMLElement[];
/**
 * The element a pane's glow overlay belongs to.
 *
 * Almost always the pane itself: the glow is a `z-index: -1` child sized by
 * `inset: 0`, so it follows the pane through every reflow. The fullscreen
 * workbench page is the exception. Its panel hangs far to the LEFT of the card
 * that hosts it — the host sizes it `calc(100vw + 1px)` inside a column a few
 * hundred pixels wide — so a glow positioned against the card was handed a
 * negative `left` (DevTools read `left: -434.382px`) and painted its disc out in
 * the transcript, past the card the pointer was over.
 *
 * Putting the overlay INSIDE the panel fixes both halves at once: `inset: 0`
 * makes it the page's own box, and the panel's `overflow: hidden` clips the fill
 * to its rounded corners, so the highlight cannot spill past the plate either.
 * @param spot - the stamped pane.
 * @returns the element the glow should be appended to.
 */
export declare function glowHost(spot: HTMLElement): HTMLElement;
/**
 * Does the pane's own padding box equal its visible glass?
 *
 * True for every plain pane — the sidebar column, a main panel page, a card in
 * the transcript. False for the two panes whose glass is NOT their own box: the
 * fused composer+stats spot (an invisible wrapper around both) and a workbench
 * card hosting a fullscreen panel.
 *
 * The controller needs this because it sizes the glow overlay inline. For a
 * plain pane that inline box is a second, independent copy of a measurement the
 * browser already has — and when it is taken at the wrong moment the overlay is
 * left too small, so the radial fill ends on a straight edge partway across the
 * pane. Those panes let the stylesheet's `inset: 0` own the box instead, which
 * follows every layout change for free.
 */
export declare function glassIsOwnBox(spot: HTMLElement): boolean;
/**
 * The visible glass region of a pane (viewport rect). The fused
 * composer+stats spot is the wider invisible inputbar wrapper — its glass is
 * the union of the composer card and the docked stats band, so the wrapper's
 * side gutters stay outside every effect.
 *
 * A workbench card hosting a fullscreen panel is the page, not the card: the
 * host widens the panel to `calc(100vw + 1px)` and lets it hang leftward out of
 * the column track, while the card itself keeps the track's width. Measuring the
 * card there bounded the glow and the press to the right-hand strip. The panel
 * is measured instead.
 */
export declare function visualRect(spot: HTMLElement): DOMRect;
/** Is the pointer over the visible glass of the pane? */
export declare function inside(visual: DOMRect, clientX: number, clientY: number): boolean;
/** Offset-chain position of `el` within `ancestor` (both boxes), in the
 *  UNTRANSFORMED layout space — offsetLeft/offsetTop ignore transforms, so
 *  this stays exact while the pane is tilted. */
export declare function localTopLeft(el: HTMLElement, ancestor: HTMLElement): {
    x: number;
    y: number;
};
/**
 * The padding box of a pane — the box an absolutely positioned `inset: 0`
 * child resolves against, which is what the glow overlay needs to fill.
 *
 * `clientWidth`/`clientHeight` are wrong here for two separate reasons:
 * they exclude the border (so the overlay stopped at the border's inner edge)
 * and they exclude a `scrollbar-gutter: stable` lane (so it stopped 6px short
 * down the right side of a pane that reserves one for the same reason). The
 * border box minus the border widths is exactly the padding box, lane and all.
 */
export declare function paddingBox(el: HTMLElement): {
    width: number;
    height: number;
};
/**
 * The visible glass region of a pane in the pane's own local space
 * (untransformed — safe to measure while tilted). For the fused
 * composer+stats spot this is the union of the composer card and the docked
 * stats band; for the other panes it is the pane's own box.
 */
export declare function glassLocalRect(spot: HTMLElement): {
    left: number;
    top: number;
    width: number;
    height: number;
};
/**
 * The pane's current glow overlay — the direct child of whichever host
 * `glowHost` picks right now.
 *
 * The host moves when the workbench card enters or leaves fullscreen, so this
 * is the only correct lookup: a `spot > [data-dsh-aqua-glow]` query finds the
 * card's old overlay after the move (lit forever at the click point) while the
 * panel's new one follows the pointer.
 */
export declare function findGlow(spot: HTMLElement): HTMLElement | null;
/** Ensure the pane carries exactly one glow overlay div. */
export declare function ensureGlow(spot: HTMLElement): HTMLElement;
/**
 * A replaced element (`<img>`, `<video>`, …) renders no children, so a glow
 * div appended inside it never paints. The image viewer's picture is stamped
 * for its press alone.
 */
export declare function replacedElement(spot: HTMLElement): boolean;
/**
 * One shared observer + resize feed: keeps the glow divs glued to the panes
 * through React re-renders and notifies the caller of DOM/layout changes
 * (the caller coalesces the callbacks).
 * @returns a disposer that removes every injected glow div.
 */
export declare function startOverlayKeeper(onChange: () => void): () => void;
