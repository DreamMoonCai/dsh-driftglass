/**
 * Zoom-drawn press: the pane is laid out at twice its size while it is pressed, so
 * its text is rasterised with twice the pixels before the 3D tilt resamples it.
 *
 * A 3D tilt has to rasterise its contents to a texture and resample it, which is what
 * softens glyphs. Drawing the pane at twice the resolution first makes that texture
 * two times denser, so the resample keeps glyph edges close to their resting state,
 * while the pane still tilts as one piece — same shape and position as the plain
 * whole-pane tilt, no split layers, no re-parented content.
 *
 * While pinned, the pane is taken out of its resting footprint with an explicit width
 * and height (so nothing inside reflows) and negative margins that reclaim the space
 * the zoom adds (so nothing beside it moves), then its transform scales it back down.
 * The translation that puts the scaled pane exactly where it was is measured, not
 * assumed, because zoom changes what a CSS pixel means for transforms.
 */
import { replacedElement } from './spot-core.ts'

/** Zoom factor while pressed. */
export const ZOOM_FACTOR = 2

/** Perspective distance at 1x, px; matches the controller's TILT_PERSPECTIVE. */
const PERSPECTIVE = 800

/** Screens the pixels a pane may occupy before the zoomed draw costs more than it is worth. */
const MAX_AREA = 2400 * 1400

/** One pinned pane: what it looked like before, and the calibrated translation. */
interface Pin {
  /** The inline style attribute as it was before pinning (null when absent). */
  saved: string | null
  w: number
  h: number
  /** Translation, in CSS px at the pinned zoom, that lands the scaled box on the resting box. */
  dx: number
  dy: number
  /** Screen px moved per CSS px of translateX / translateY (the zoom, measured). */
  unitX: number
  unitY: number
  /** The rotation last written, so a re-pin after content growth restores the pose. */
  rx: number
  ry: number
  observer: MutationObserver
  onResize: () => void
  raf: number
}

const pins = new WeakMap<HTMLElement, Pin>()
/** Pinned panes, for teardown. */
const pinned = new Set<HTMLElement>()

/** Whether a pane may be zoom-drawn: it renders children and is not enormous or replaced. */
export function canZoom(spot: HTMLElement): boolean {
  if (replacedElement(spot)) return false
  const w = spot.offsetWidth
  const h = spot.offsetHeight
  if (w < 2 || h < 2) return false
  if (w * h > MAX_AREA) return false
  return true
}

/** Whether the pane is being zoom-drawn right now. */
export function isZoomPinned(spot: HTMLElement): boolean {
  return pins.has(spot)
}

function px(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : 0
}

/**
 * Pin a pane at the zoom, landed on the box it occupies right now.
 * @returns the pin, or null when the pane cannot be pinned.
 */
function pinOne(spot: HTMLElement, rest: DOMRect): Pin | null {
  const style = getComputedStyle(spot)
  const w = spot.offsetWidth
  const h = spot.offsetHeight
  if (w < 2 || h < 2) return null
  const saved = spot.getAttribute('style')
  spot.style.zoom = String(ZOOM_FACTOR)
  spot.style.boxSizing = 'border-box'
  // Percentage min/max constraints resolve against the zoomed containing block, so a
  // panel styled `max-width: min(712px, calc(100% - 24px))` shrinks to a fraction of
  // its resting width once zoomed. The inline size replaces every constraint.
  spot.style.minWidth = '0'
  spot.style.maxWidth = 'none'
  spot.style.minHeight = '0'
  spot.style.maxHeight = 'none'
  spot.style.width = w + 'px'
  spot.style.height = h + 'px'
  spot.style.flex = 'none'
  spot.style.marginLeft = px(style.marginLeft) / ZOOM_FACTOR + 'px'
  spot.style.marginTop = px(style.marginTop) / ZOOM_FACTOR + 'px'
  spot.style.marginRight = (px(style.marginRight) - w) / ZOOM_FACTOR + 'px'
  spot.style.marginBottom = (px(style.marginBottom) - h) / ZOOM_FACTOR + 'px'
  // The pivot sits at the resting centre, written in the zoomed card's physical pixels
  // so the perspective vanishing point matches the plain tilt's.
  spot.style.transformOrigin = (w * ZOOM_FACTOR) / 2 + 'px ' + (h * ZOOM_FACTOR) / 2 + 'px'
  spot.style.transform = 'scale(' + 1 / ZOOM_FACTOR + ')'
  const r0 = spot.getBoundingClientRect()
  spot.style.transform = 'translate(10px, 10px) scale(' + 1 / ZOOM_FACTOR + ')'
  const r10 = spot.getBoundingClientRect()
  const unitX = (r10.left - r0.left) / 10 || ZOOM_FACTOR
  const unitY = (r10.top - r0.top) / 10 || unitX
  // Land the scaled box on whole screen pixels: a half-pixel offset makes the 2x
  // texture resample once more and shows as jagged strokes. The snap costs at most
  // half a pixel of position, well inside the tilt's own subpixel travel.
  return {
    saved,
    w,
    h,
    dx: Math.round(rest.left - r0.left) / unitX,
    dy: Math.round(rest.top - r0.top) / unitY,
    unitX,
    unitY,
    rx: 0,
    ry: 0,
    observer: null as unknown as MutationObserver,
    onResize: () => {},
    raf: 0,
  }
}

/** Write the zoomed transform for a rotation, in the units the pin measured. */
function writePose(spot: HTMLElement, pin: Pin, rx: number, ry: number): void {
  pin.rx = rx
  pin.ry = ry
  spot.style.transform =
    'translate(' + pin.dx + 'px, ' + pin.dy + 'px)'
    + ' perspective(' + PERSPECTIVE / pin.unitX + 'px) rotateX(' + rx + 'rad) rotateY(' + ry + 'rad)'
    + ' scale(' + 1 / ZOOM_FACTOR + ')'
}

/**
 * Start zoom-drawing a pane at rest, before the first tilted frame.
 *
 * Content changes and window resizes while pinned re-pin the pane at its new natural
 * size and re-apply the last pose, so streaming text does not clip at a stale height.
 */
export function pinZoom(spot: HTMLElement): boolean {
  if (pins.has(spot)) return true
  const rest = spot.getBoundingClientRect()
  const pin = pinOne(spot, rest)
  if (pin === null) return false
  pins.set(spot, pin)
  pinned.add(spot)

  const repin = (): void => {
    pin.raf = 0
    const current = pins.get(spot)
    if (current === undefined) return
    const keepRx = current.rx
    const keepRy = current.ry
    // Restore the resting style, measure, then pin again: the new natural size may
    // differ (streaming text, a resized window).
    if (current.saved === null) spot.removeAttribute('style')
    else spot.setAttribute('style', current.saved)
    const box = spot.getBoundingClientRect()
    const next = pinOne(spot, box)
    if (next === null) {
      unpinRaw(spot)
      return
    }
    next.saved = current.saved
    next.observer = current.observer
    next.onResize = current.onResize
    pins.set(spot, next)
    writePose(spot, next, keepRx, keepRy)
  }
  const schedule = (): void => {
    if (pin.raf !== 0) return
    pin.raf = window.requestAnimationFrame(repin)
  }
  pin.observer = new MutationObserver(schedule)
  pin.observer.observe(spot, { childList: true, subtree: true, characterData: true })
  pin.onResize = schedule
  window.addEventListener('resize', pin.onResize, { passive: true })
  return true
}

/** Write one tilted frame through the zoomed transform. */
export function writeZoom(spot: HTMLElement, rx: number, ry: number): boolean {
  const pin = pins.get(spot)
  if (pin === undefined) return false
  writePose(spot, pin, rx, ry)
  return true
}

/** Write the neutral pose: scaled back down, landed on the resting box, no rotation. */
export function writeZoomNeutral(spot: HTMLElement): boolean {
  const pin = pins.get(spot)
  if (pin === undefined) return false
  pin.rx = 0
  pin.ry = 0
  spot.style.transform = 'translate(' + pin.dx + 'px, ' + pin.dy + 'px) scale(' + 1 / ZOOM_FACTOR + ')'
  return true
}

function unpinRaw(spot: HTMLElement): void {
  const pin = pins.get(spot)
  if (pin === undefined) return
  pins.delete(spot)
  pinned.delete(spot)
  if (pin.raf !== 0) window.cancelAnimationFrame(pin.raf)
  pin.observer.disconnect()
  window.removeEventListener('resize', pin.onResize)
  if (pin.saved === null) spot.removeAttribute('style')
  else spot.setAttribute('style', pin.saved)
}

/** Restore the pane: drop the zoom, the pinned box and every inline style it added. */
export function unpinZoom(spot: HTMLElement): void {
  unpinRaw(spot)
}

/** Restore every pinned pane (teardown). */
export function unpinAll(): void {
  for (const spot of Array.from(pinned)) unpinRaw(spot)
}
