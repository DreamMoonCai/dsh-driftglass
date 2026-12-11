// @vitest-environment jsdom
/**
 * The submenu hold.
 *
 * The host opens submenus on hover and toggles them on click, so a click inside an
 * already-open submenu's parent row closes the panel the reader was aiming at.
 * The hold swallows exactly one click in that state.
 *
 * These assertions run the real event flow: arm by hovering a closed row, then
 * click it. A version of this file that only checked the source text would pass on
 * a module whose capture-phase listeners were never registered.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { startSubmenuHold } from '../src/client/submenu-hold.ts'

/** A submenu parent row, closed, as the host renders it. */
function row(expanded = false): HTMLElement {
  const el = document.createElement('button')
  el.setAttribute('aria-haspopup', 'menu')
  el.setAttribute('aria-expanded', String(expanded))
  document.body.appendChild(el)
  return el
}

/** Hover and then click, the way a pointer does. */
function hoverThenClick(el: HTMLElement): { hover: () => void, click: () => MouseEvent } {
  return {
    hover: () => { el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })) },
    click: () => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true })
      el.dispatchEvent(event)
      return event
    },
  }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('a hover-opened submenu', () => {
  it('stays open when the row is clicked', () => {
    const dispose = startSubmenuHold()
    const el = row(false)
    const { hover, click } = hoverThenClick(el)
    hover()
    // React has not re-rendered yet, so the row still reads collapsed; that is the
    // state the real page is in when the first click lands.
    el.setAttribute('aria-expanded', 'true')
    const event = click()
    expect(event.defaultPrevented).toBe(true)
    dispose()
  })

  it('toggles normally on the SECOND click', () => {
    const dispose = startSubmenuHold()
    const el = row(false)
    const { hover, click } = hoverThenClick(el)
    hover()
    el.setAttribute('aria-expanded', 'true')
    click()
    // The hold disarmed itself; the next click belongs to the host again.
    const second = click()
    expect(second.defaultPrevented).toBe(false)
    dispose()
  })

  it('is not armed by a click-opened row', () => {
    const dispose = startSubmenuHold()
    // Already open when the pointer arrives: this panel was opened by a click and
    // keeps its plain toggle.
    const el = row(true)
    const { hover, click } = hoverThenClick(el)
    hover()
    const event = click()
    expect(event.defaultPrevented).toBe(false)
    dispose()
  })

  it('disarms when the pointer leaves the row for something else', () => {
    const dispose = startSubmenuHold()
    const el = row(false)
    const other = document.createElement('div')
    document.body.appendChild(other)
    const { hover, click } = hoverThenClick(el)
    hover()
    el.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: other }))
    el.setAttribute('aria-expanded', 'true')
    const event = click()
    expect(event.defaultPrevented).toBe(false)
    dispose()
  })

  it('stays armed when the pointer moves into the panel the row owns', () => {
    const dispose = startSubmenuHold()
    const el = row(false)
    const panel = document.createElement('div')
    el.appendChild(panel)
    const { hover, click } = hoverThenClick(el)
    hover()
    // Moving onto a row inside the panel is not leaving.
    el.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: panel }))
    el.setAttribute('aria-expanded', 'true')
    const event = click()
    expect(event.defaultPrevented).toBe(true)
    dispose()
  })

  it('does nothing once disposed', () => {
    const dispose = startSubmenuHold()
    const el = row(false)
    const { hover, click } = hoverThenClick(el)
    hover()
    el.setAttribute('aria-expanded', 'true')
    dispose()
    const event = click()
    expect(event.defaultPrevented).toBe(false)
  })

  it('ignores elements that are not submenu parents', () => {
    const dispose = startSubmenuHold()
    const plain = document.createElement('button')
    document.body.appendChild(plain)
    const spy = vi.fn()
    plain.addEventListener('click', spy)
    plain.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    plain.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    expect(spy).toHaveBeenCalled()
    dispose()
  })
})
