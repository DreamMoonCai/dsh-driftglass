/**
 * Shared DOM-mutation feed.
 *
 * Several features (seam stamping, glow overlay upkeep, role stamping, title
 * tips, context-menu roots, the DevTools glass scan) each used to own a
 * `MutationObserver` on `document.documentElement`. The chat surface mutates
 * constantly — every streamed token batch, every React commit — so one message
 * fired every callback many times per frame, and each callback ran its own
 * full-document query.
 *
 * This module keeps the observers shared and one pending frame per document:
 * a burst of mutations collapses into a single pass before the next paint,
 * however chatty the page is. Subscribers are reference-counted; an observer
 * detaches with the last subscriber that asked for its kind, so disabling the
 * layer leaves no listener behind.
 */
/** A pass to run after a mutation batch, before the next paint. */
export type DomMutationCallback = () => void;
/** Which mutations wake a subscriber. */
export interface DomWatchOptions {
    /**
     * Attribute names to watch, in addition to childList. The feed owns one
     * attribute observer whose filter is the union of every subscriber's names.
     */
    attributes?: readonly string[];
}
/**
 * Subscribe a pass to DOM mutations anywhere in the document.
 *
 * The callback runs at most once per frame and is not called on subscribe —
 * callers needing an initial pass run it themselves.
 * @param callback - the pass to run.
 * @param options - extra mutation kinds to wake on (attribute names).
 * @returns an unsubscribe function.
 */
export declare function subscribeDomMutations(callback: DomMutationCallback, options?: DomWatchOptions): () => void;
