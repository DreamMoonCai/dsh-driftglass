/**
 * Hold a hover-opened submenu open when it is clicked.
 *
 * The host opens submenus on hover. Its own click handler is a toggle, so the
 * click that a reader makes *inside* an already-open submenu's parent row closes
 * the very panel they were aiming at. Nothing is broken in the host — hover and
 * click are simply two different intentions that both land on `aria-expanded`.
 *
 * This module reconciles them without touching any handler: a click that arrives
 * while the row is still marked collapsed *and* was armed by a hover is swallowed,
 * so the panel stays open and the next click toggles as usual.
 *
 * The contract is ARIA, not a class: `[aria-haspopup][aria-expanded]` is what the
 * host's menus, the settings rows and the third-party ones all carry. A class name
 * here would break on every release; the attribute has to be right for the menu to
 * be accessible at all.
 *
 * Why "still marked collapsed" is the signal: React has not re-rendered yet when
 * the first click arrives in the same tick as the hover, so `aria-expanded` still
 * reads `false`. That is exactly the state "this panel was opened by my pointer,
 * not by my click" — and it is the state the reader's click would otherwise
 * destroy.
 */

/** The rows this module may hold open. */
const HOVER_ROW = '[aria-haspopup][aria-expanded]'

/** True while a row was hovered and has not been clicked since. */
const armed = new WeakSet<Element>()

/**
 * Whether an element is a submenu parent that is currently open.
 * @param row - candidate row.
 * @returns true while its menu is showing.
 */
function isOpen(row: Element): boolean {
  return row.getAttribute('aria-expanded') === 'true'
}

/**
 * Mount the hold.
 *
 * Capture phase on `document`, once: the listeners must run before React's own
 * delegated handlers, otherwise the toggle has already fired by the time we look.
 * @returns a disposer removing all three listeners.
 */
export function startSubmenuHold(): () => void {
  const onOver = (event: Event): void => {
    const target = event.target
    if (!(target instanceof Element)) return
    const row = target.closest(HOVER_ROW)
    if (row === null) return
    // Only a row that is NOT open yet can have been opened by this hover; one
    // that is already open was opened by a click and keeps its normal toggle.
    if (!isOpen(row)) armed.add(row)
  }

  const onOut = (event: Event): void => {
    const target = event.target
    if (!(target instanceof Element)) return
    const row = target.closest(HOVER_ROW)
    if (row === null) return
    const next = (event as MouseEvent).relatedTarget
    // Leaving for a child of the row is not leaving: the pointer moves into the
    // panel the row owns, and disarming there would let the next click close it.
    if (next instanceof Node && row.contains(next)) return
    armed.delete(row)
  }

  const onClick = (event: Event): void => {
    const target = event.target
    if (!(target instanceof Element)) return
    const row = target.closest(HOVER_ROW)
    if (row === null || !armed.has(row)) return
    armed.delete(row)
    // Expanded already: this click was aimed at the panel the hover opened.
    if (!isOpen(row)) return
    event.stopPropagation()
    event.preventDefault()
  }

  document.addEventListener('mouseover', onOver, true)
  document.addEventListener('mouseout', onOut, true)
  document.addEventListener('click', onClick, true)
  return () => {
    document.removeEventListener('mouseover', onOver, true)
    document.removeEventListener('mouseout', onOut, true)
    document.removeEventListener('click', onClick, true)
  }
}
