/**
 * The theme page's own right sidebar.
 *
 * The host has a right sidebar (`[data-rightbar-col]`, which this skin already
 * paints as a glass card), but it belongs to the workbench: a plugin page cannot
 * put its own panel there, and the rail it answers to is the workbench's tab
 * strip. This is the page's own equivalent — a pane the page opens from a card,
 * with the same behaviour the host's has: it slides in, it takes the right edge,
 * and when the window is too narrow for both columns the middle gives way first.
 *
 * The narrow-window rule is the point of `useColumnCollapse`: the host collapses
 * its left sidebar on a viewport test, then its columns in order, and a page that
 * ignored that would either overflow or squeeze the content into a sliver.
 */
import { useEffect, useRef, useState } from 'react'
import type { ReactElement, ReactNode } from 'react'
import css from './page.module.css'

/**
 * The width at which the page's middle column gives way to its right sidebar.
 *
 * The host uses 1024px for its own left sidebar and orders its columns by
 * minimum widths (400 + 264). The page has one column to protect, so it keeps
 * both until the content column would fall below a readable 520px.
 */
const COLLAPSE_BELOW = 900

/** How long the pane's entrance / exit animation runs, ms. */
const SLIDE_MS = 240

/** What the pane is showing: closed, or opening / open / closing. */
export type PanePhase = 'closed' | 'opening' | 'open' | 'closing'

/**
 * Whether the viewport is too narrow to show the content column beside the pane.
 * @returns true when the middle column should be hidden.
 */
export function useColumnCollapse(): boolean {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth < COLLAPSE_BELOW)
  useEffect(() => {
    const onResize = (): void => { setNarrow(window.innerWidth < COLLAPSE_BELOW) }
    window.addEventListener('resize', onResize)
    return () => { window.removeEventListener('resize', onResize) }
  }, [])
  return narrow
}

/**
 * Drive the pane's entrance and exit.
 *
 * React cannot animate an unmount, so the pane stays mounted for the exit
 * animation and leaves after it. The phase is what the stylesheet reads, which
 * keeps the transition in CSS where it belongs and the timing in one place.
 * @param open - whether the pane should be showing.
 * @returns the phase to render, and a way to read whether it exists at all.
 */
export function usePanePhase(open: boolean): { phase: PanePhase; mounted: boolean } {
  const [phase, setPhase] = useState<PanePhase>(open ? 'open' : 'closed')
  const timer = useRef<number>(0)

  useEffect(() => {
    window.clearTimeout(timer.current)
    let raf = 0
    if (open) {
      setPhase(current => (current === 'open' ? current : 'opening'))
      // Two frames, not one: the first lets the browser commit the `opening`
      // width, the second is where the change to `open` becomes a transition.
      // A single frame (or a 16ms timer) can land inside the same style
      // recalculation and produce no animation at all.
      raf = window.requestAnimationFrame(() => {
        raf = window.requestAnimationFrame(() => {
          setPhase(current => (current === 'closed' ? current : 'open'))
        })
      })
    } else {
      setPhase(current => (current === 'closed' ? current : 'closing'))
      timer.current = window.setTimeout(() => { setPhase('closed') }, SLIDE_MS + 40)
    }
    return () => {
      window.clearTimeout(timer.current)
      window.cancelAnimationFrame(raf)
    }
  }, [open])

  return { phase, mounted: phase !== 'closed' }
}

/** Props of the pane shell. */
interface SideSheetProps {
  /** Whether it is open. */
  open: boolean
  /** Called when the user dismisses it (the close button, or Escape). */
  onClose: () => void
  /** Accessible name. */
  label: string
  /** The pane body. */
  children: ReactNode
}

/**
 * A right-hand pane: a glass card that slides in from the edge, over the page.
 *
 * Rendered in place rather than portalled, because the page is already a
 * scroll container and a portal would make the pane scroll with `body` instead.
 * `position: sticky` inside the page's column keeps it pinned to the top of the
 * viewport while the content scrolls under it — the same relationship the host's
 * workbench card has with the transcript.
 * @param props - open state, the dismiss callback, the name and the body.
 * @returns the pane.
 */
export function SideSheet({ open, onClose, label, children }: SideSheetProps): ReactElement | null {
  const { phase, mounted } = usePanePhase(open)

  // Escape closes, matching every other dismissable surface in the app.
  useEffect(() => {
    if (!mounted) return
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey) }
  }, [mounted, onClose])

  if (!mounted) return null

  return (
    <aside
      className={css.sideSheet}
      data-phase={phase}
      role="complementary"
      aria-label={label}
    >
      {/* The pane is a glass card, so it answers the pointer like the cards do.
          The lane around it is the animation, not the surface — the stamp goes
          here, on the inner block. */}
      <div className={css.sideSheetInner} data-dsh-side-sheet>
        {children}
      </div>
    </aside>
  )
}

/** A trailing arrow button on a card title, for "open the pane for this card". */
export function OpenPaneButton({ label, onClick }: { label: string; onClick: () => void }): ReactElement {
  return (
    <button type="button" className={css.openPane} aria-label={label} title={label} onClick={onClick}>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none">
        <path d="M3.2 8h9.2M9 4.6L12.4 8 9 11.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}
