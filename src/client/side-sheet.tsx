/**
 * The theme page's own right sidebar.
 *
 * The host has a right sidebar (`[data-rightbar-col]`, which this skin already
 * paints as a glass card), but it belongs to the workbench: a plugin page cannot
 * put its own panel there, and the rail it answers to is the workbench's tab
 * strip. This is the page's own equivalent, and it copies the host's behaviour:
 *
 *   - it slides in, and its width is what pushes the content column;
 *   - a column at its LEFT edge drags the width, the way the host's workbench
 *     handle does — which also puts that handle between the page's own scrollbar
 *     and the pane, exactly where the host puts it;
 *   - a first visit opens at a share of the window, a dragged width is kept;
 *   - when the window is too narrow for both columns the middle gives way first.
 *
 * The width, the open state and the tab all survive leaving the page, because the
 * host's sidebar does and a settings page that resets itself reads as broken.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { clampPaneWidth, loadPaneWidth, savePaneWidth } from './page-state.ts'
import css from './page.module.css'

/**
 * Whether the pane currently opening is replacing another one that is already
 * open, rather than arriving from a closed page.
 *
 * A switch keeps the lane at its open width: the outgoing sheet unmounts and the
 * incoming one appears at full width in the same commit. Animating either end
 * would pass the lane through zero for a frame and throw the content column back
 * to the centre before it slid left again — the jump this context exists to stop.
 */
export const SheetHandoverContext = createContext(false)

/**
 * The width at which the page's middle column gives way to its right sidebar.
 *
 * The host uses 1024px for its own left sidebar and orders its columns by minimum
 * widths (400 + 264). The page has one column to protect, so it keeps both until
 * the content column would fall below a readable 520px.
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
export function usePanePhase(open: boolean, handover = false): { phase: PanePhase; mounted: boolean } {
  const [phase, setPhase] = useState<PanePhase>(open ? 'open' : 'closed')
  const timer = useRef<number>(0)

  useEffect(() => {
    window.clearTimeout(timer.current)
    let raf = 0
    if (handover) {
      // A switch keeps the lane reserved: the outgoing pane leaves at once (the
      // render below already reports it closed), and the incoming one is already
      // at full width. Neither end travels, so the content column stays put.
      setPhase(open ? 'open' : 'closed')
      return
    }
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
      timer.current = window.setTimeout(() => { setPhase('closed') }, SLIDE_MS + 60)
    }
    return () => {
      window.clearTimeout(timer.current)
      window.cancelAnimationFrame(raf)
    }
  }, [open, handover])

  // During a handover the answer is known on the first render, before any effect
  // runs. Waiting for the effect would leave the outgoing lane open beside the
  // incoming one for one commit, reserving twice the width for a frame.
  const shown: PanePhase = handover ? (open ? 'open' : 'closed') : phase
  return { phase: shown, mounted: shown !== 'closed' }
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
 * Rendered in place rather than portalled, because the page is already a scroll
 * container and a portal would make the pane scroll with `body` instead.
 * `position: sticky` keeps it pinned to the top of the viewport while the content
 * scrolls under it.
 * @param props - open state, the dismiss callback, the name and the body.
 * @returns the pane.
 */
export function SideSheet({ open, onClose, label, children }: SideSheetProps): ReactElement | null {
  const handover = useContext(SheetHandoverContext)
  const { phase, mounted } = usePanePhase(open, handover)
  const [width, setWidth] = useState(() => loadPaneWidth(window.innerWidth))
  // The width while dragging. Kept apart from the committed one so a pointermove
  // does not write storage sixty times a second.
  const dragging = useRef<{ startX: number; startWidth: number } | null>(null)

  // A resized window clamps the stored width, the way the host's does.
  useEffect(() => {
    const onResize = (): void => {
      setWidth(current => clampPaneWidth(current, window.innerWidth))
    }
    window.addEventListener('resize', onResize)
    return () => { window.removeEventListener('resize', onResize) }
  }, [])

  // Escape closes, matching every other dismissable surface in the app.
  useEffect(() => {
    if (!mounted) return
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey) }
  }, [mounted, onClose])

  /** Start a drag on the handle: capture the pointer so it survives the edge. */
  const onHandleDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragging.current = { startX: event.clientX, startWidth: width }
  }, [width])

  /** Drag: the pane is right-anchored, so pulling the handle left widens it. */
  const onHandleMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragging.current
    if (drag === null) return
    const next = clampPaneWidth(drag.startWidth + (drag.startX - event.clientX), window.innerWidth)
    setWidth(next)
  }, [])

  /** Release: persist once, not per frame. */
  const onHandleUp = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (dragging.current === null) return
    dragging.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    savePaneWidth(width)
  }, [width])

  if (!mounted) return null

  return (
    <aside
      className={css.sideSheet}
      data-phase={phase}
      role="complementary"
      aria-label={label}
      style={{ ['--sheet-width' as string]: `${width}px` }}
    >
      {/* The resize column. It sits on the pane's left edge, which also puts it
          between the page's own scrollbar and the pane — the same order the
          host's workbench has. */}
      <div
        className={css.sideHandle}
        role="separator"
        aria-orientation="vertical"
        aria-label={label}
        aria-valuenow={width}
        aria-valuemin={360}
        onPointerDown={onHandleDown}
        onPointerMove={onHandleMove}
        onPointerUp={onHandleUp}
        onPointerCancel={onHandleUp}
        onDoubleClick={() => { savePaneWidth(clampPaneWidth(window.innerWidth / 3, window.innerWidth)) }}
      />
      {/* The pane is a glass card, so it answers the pointer like the cards do.
          The lane around it is the animation, not the surface — the stamp goes
          here, on the inner block. */}
      <div className={css.sideSheetInner} data-dsh-side-sheet>
        <div className={css.sideSheetBody}>{children}</div>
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
