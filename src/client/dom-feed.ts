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
export type DomMutationCallback = () => void

/** Which mutations wake a subscriber. */
export interface DomWatchOptions {
  /**
   * Attribute names to watch, in addition to childList. The feed owns one
   * attribute observer whose filter is the union of every subscriber's names.
   */
  attributes?: readonly string[]
}

/** Live childList subscribers. A Set keeps registration order and de-dupes. */
const childSubscribers = new Set<DomMutationCallback>()

/** Live attribute subscribers and the attribute names each asked for. */
const attributeSubscribers = new Map<DomMutationCallback, readonly string[]>()

/** The shared childList observer, undefined while nobody is subscribed. */
let childObserver: MutationObserver | undefined

/** The shared attribute observer, recreated when the filter set changes. */
let attributeObserver: MutationObserver | undefined
let attributeFilter = ''

/** Pending frame id (0 = nothing scheduled). */
let frame = 0

/** Run every subscriber once for the mutations collected so far. */
function flush(): void {
  frame = 0
  const callbacks = [...childSubscribers, ...attributeSubscribers.keys()]
  for (const callback of callbacks) {
    try {
      callback()
    } catch (error) {
      // One feature failing (a layout it cannot measure, a node removed
      // mid-pass) must not starve the others of their frame.
      console.error('[aqua] DOM feed subscriber failed:', error)
    }
  }
}

/** Coalesce the current mutation burst into one upcoming frame. */
function schedule(): void {
  if (frame !== 0) return
  frame = window.requestAnimationFrame(flush)
}

function syncAttributeObserver(): void {
  const names = new Set<string>()
  for (const list of attributeSubscribers.values()) {
    for (const name of list) names.add(name)
  }
  const filter = [...names].sort().join(',')
  if (attributeSubscribers.size === 0) {
    attributeObserver?.disconnect()
    attributeObserver = undefined
    attributeFilter = ''
    return
  }
  if (attributeObserver !== undefined && filter === attributeFilter) return
  attributeObserver?.disconnect()
  attributeObserver = new MutationObserver(schedule)
  attributeObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: [...names],
  })
  attributeFilter = filter
}

function releaseObserver(): void {
  if (childSubscribers.size === 0) {
    childObserver?.disconnect()
    childObserver = undefined
  }
  syncAttributeObserver()
  if (childSubscribers.size > 0 || attributeSubscribers.size > 0) return
  if (frame !== 0) {
    window.cancelAnimationFrame(frame)
    frame = 0
  }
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
export function subscribeDomMutations(
  callback: DomMutationCallback,
  options?: DomWatchOptions,
): () => void {
  childSubscribers.add(callback)
  if (options?.attributes !== undefined && options.attributes.length > 0) {
    attributeSubscribers.set(callback, options.attributes)
  }
  if (childObserver === undefined) {
    childObserver = new MutationObserver(schedule)
    childObserver.observe(document.documentElement, { childList: true, subtree: true })
  }
  syncAttributeObserver()
  return () => {
    childSubscribers.delete(callback)
    attributeSubscribers.delete(callback)
    releaseObserver()
  }
}
