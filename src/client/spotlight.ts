/**
 * Cursor spotlight glow + geometric tilt: the deepseek.com/harness
 * feature-card hover interactions, ported onto the floating glass panes.
 *
 * Two effects ride the same hover marker (`data-spot-on`):
 * - a blue radial glow that follows the cursor — a `data-dsh-aqua-glow`
 *   overlay inside each pane whose inline background a JS pointermove
 *   writes (`radial-gradient(180px at Xpx Ypx, rgba(120,170,255,.15),
 *   transparent 70%)`, official values). The glow sits BEHIND the glass
 *   (z-index -1) so it diffuses through the translucent surface and never
 *   covers content;
 * - a cursor-driven rigid tilt written inline per pointermove, the official
 *   card's exact recipe (sign-verified from its inline transform):
 *   `perspective(800px) rotateX(θx) rotateY(θy) scale(1.01)` with
 *   θx = −k·Δy, θy = +k·Δx — the edge under the cursor sinks, the far edge
 *   lifts (cursor right ⇒ right sinks; cursor top ⇒ top sinks), ≈1° at the
 *   pane edge, 0.1s ease-out transition;
 *
 * Port notes:
 * - the sidebar NEVER tilts (its settings overlay renders inside the column
 *   and a running transform would re-anchor it — the panel traps at the
 *   column width); it keeps the glow;
 * - the fused composer+stats spot is the wider invisible inputbar wrapper:
 *   the hover region, glow geometry and tilt pivot are computed against the
 *   VISIBLE glass (see visualRect / glassLocalRect in spot-core.ts), so the
 *   wrapper's side gutters never respond;
 * - the tilt rides a short CSS transition and reduced motion skips it;
 * - geometry is measured ONCE per hover session in untransformed local space
 *   (offset-based — immune to the pane's own rotation) and refreshed on
 *   DOM/layout changes, so the per-frame path does zero layout reads.
 *
 * Two html-attribute gates from the layer's settings: `data-dsh-aqua-spotlight`
 * (glow) and `data-dsh-aqua-press` (tilt). Hover tracking runs when EITHER is
 * on. The glow divs are maintained by spot-core's overlay keeper, independent
 * of the toggles.
 */
import {
  closestPressable, closestSpot, ensureGlow, glassIsOwnBox, glassLocalRect, GLOW_ATTR, inside, localTopLeft, ON_ATTR, paddingBox,
  replacedElement, spotElements, startOverlayKeeper, visualRect,
} from './spot-core.ts'

/** html attribute the layer uses to switch the glow effect (its toggle). */
export const SPOTLIGHT_ATTRIBUTE = 'data-dsh-aqua-spotlight'

/** html attribute the layer uses to switch the tilt effect (its toggle). */
export const PRESS_ATTRIBUTE = 'data-dsh-aqua-press'

/** Glow radius, px — matches the official card. */
/**
 * The glow's radius when the page has written none, px.
 *
 * The size knob and the colour knob both land as CSS custom properties on
 * `<html>` (see the layer's `applyEffectTuning`), so the default has to stay
 * here as the fallback rather than being the only value.
 */
const GLOW_RADIUS = 180

/**
 * Read the page's glow radius.
 * @returns the radius in px, clamped to a range that still reads as a glow.
 */
function glowRadius(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--dsh-aqua-glow-radius').trim()
  if (raw === '') return GLOW_RADIUS
  const parsed = Number.parseFloat(raw)
  return Number.isFinite(parsed) ? Math.min(520, Math.max(40, parsed)) : GLOW_RADIUS
}

/** Fallback glow color (the CSS var is normally provided by the stylesheet). */
const GLOW_FALLBACK = 'rgba(255, 255, 255, 0.16)'

/**
 * The press gesture as the page has tuned it.
 *
 * Two custom properties on `<html>`, written by the layer from the press tuning.
 * Absolute values rather than a multiplier so the knob can be stated in the units
 * it is labelled in — degrees of tip, and how much of the gesture survives.
 */
interface PressTuning {
  /** Tilt at the pane edge, radians. */
  angle: number
  /** 0..1.5; 0 turns the press into a glow-only hover. */
  strength: number
  /** Whether the pane drops its glyph halo while it is pressed. */
  sharp: boolean
  /** Whether the text of a layered press shears with the plate. */
  shear: boolean
}

/** Which region a pane is, stamped next to the spotlight hook. */
const REGION_ATTR = 'data-dsh-aqua-region'

/**
 * Set on `<html>` for the length of a press whose pane asked for sharp glyphs.
 *
 * The halo lives on the transcript's scroll body, and the scroll body is not inside the
 * panes that get pressed — the composer and the title row are its siblings. So a property
 * written on the pressed pane has no path down to the glyphs, which is why the switch did
 * nothing even after it was wired. The reach has to be the document; what stays per pane
 * is the ANSWER, because each pane's card owns the `sharp` flag and the controller reads
 * that flag when the press starts.
 */
const SHARP_ATTR = 'data-dsh-aqua-sharp'

/**
 * Write, or drop, the document-level sharp flag.
 *
 * The halo is read through a custom property, and custom properties inherit — so one write
 * on `<html>` reaches the scroller's own `text-shadow` declaration even though the scroller
 * is not a descendant of the pressed pane. That inheritance is the only mechanism that
 * works here, which is why the flag is document-wide while the DECISION stays per pane.
 * @param on - whether the pressed pane keeps its glyphs sharp.
 */
function applySharp(on: boolean): void {
  document.documentElement.toggleAttribute(SHARP_ATTR, on)
}

/** Drop the flag unconditionally — the release paths do not know which pane set it. */
function clearSharp(): void {
  document.documentElement.removeAttribute(SHARP_ATTR)
}

/**
 * Read the press tuning for one pane.
 *
 * Every glass pane carries a region id and the layer writes one pair of properties
 * per region, so the same knob can mean a different number of degrees on a narrow
 * rail and on a wide slab. A pane with no region — a dialog, a menu, the image
 * viewer — reads the global pair, which is what it used before regions existed.
 * @param spot - the pane being pressed.
 * @returns the tilt and the strength, clamped to ranges that still read as a press.
 */
function pressTuning(spot: HTMLElement): PressTuning {
  const style = getComputedStyle(document.documentElement)
  const region = spot.getAttribute(REGION_ATTR)
  const suffix = region === null || region === '' ? '' : `-${region}`
  const angle = Number.parseFloat(style.getPropertyValue(`--dsh-aqua-press-angle${suffix}`).trim())
  const strength = Number.parseFloat(style.getPropertyValue(`--dsh-aqua-press-strength${suffix}`).trim())
  const sharp = style.getPropertyValue(`--dsh-aqua-press-sharp${suffix}`).trim()
  const shear = style.getPropertyValue(`--dsh-aqua-press-shear${suffix}`).trim()
  return {
    angle: Number.isFinite(angle) ? Math.min(4, Math.max(0, angle)) * (Math.PI / 180) : TILT_MAX,
    strength: Number.isFinite(strength) ? Math.min(1.5, Math.max(0, strength)) : 1,
    // Absent means on: an install that never opened this pane keeps the sharp press.
    sharp: sharp !== '0',
    // Absent means on: text follows the plate's shear until told otherwise.
    shear: shear !== '0',
  }
}

/** Attribute marking a pane whose press is split into a plate and a text layer. */
const LAYERED_ATTR = 'data-dsh-aqua-layered'

/** A pane whose glass is painted on its own `::before` (the plate moves in 3D there). */
const PLATE_SPOTS = [
  '[class*="sidebarCol"]',
  '[data-dsh-details]',
  '[data-dsh-inputbar]:has([data-dsh-stats])',
  '[role="dialog"]:not([class*="backdrop"])',
].join(', ')

/**
 * Whether this pane can split its press into a 3D plate and a 2D text layer.
 *
 * Only a pane whose glass lives on `::before` can: the pseudo-element takes the 3D
 * tilt, while the element itself takes a 2D affine so its text never enters the 3D
 * rasterisation path. The workbench card hosting an open fullscreen page paints
 * that page instead of the card's own plate, so it keeps the whole-element tilt.
 */
function hasPlate(spot: HTMLElement): boolean {
  if (!spot.matches(PLATE_SPOTS)) return false
  if (spot.matches(RIGHTBAR_COLUMN) && spot.querySelector('[data-sidebar-right-panel="fullscreen"][data-sidebar-right-open]') !== null) return false
  return true
}

/** Build the projection the plate's 3D transform produces, in px relative to the box centre. */
function pressProjector(width: number, height: number, rx: number, ry: number, sink: number): (x: number, y: number) => [number, number] {
  const persp = new DOMMatrix()
  persp.m34 = -1 / TILT_PERSPECTIVE
  const m = persp
    .multiply(new DOMMatrix().translate(0, 0, -sink))
    .multiply(new DOMMatrix().rotateAxisAngle(1, 0, 0, (rx * 180) / Math.PI))
    .multiply(new DOMMatrix().rotateAxisAngle(0, 1, 0, (ry * 180) / Math.PI))
  const ox = width / 2
  const oy = height / 2
  return (x: number, y: number) => {
    const q = m.transformPoint(new DOMPoint(x - ox, y - oy, 0, 1))
    return [q.x / q.w + ox, q.y / q.w + oy]
  }
}

/** Least-squares 2D affine of the projected plate over one box. */
function fitAffine(box: { x: number, y: number, w: number, h: number }, map: (x: number, y: number) => [number, number], withShear: boolean): [number, number, number, number, number, number] {
  const cx = box.x + box.w / 2
  const cy = box.y + box.h / 2
  let e = 0
  let f = 0
  let xu = 0
  let xv = 0
  let yu = 0
  let yv = 0
  let uu = 0
  let vv = 0
  let n = 0
  for (const s of [-1, -0.5, 0, 0.5, 1]) {
    for (const t of [-1, 0, 1]) {
      const u = (s * box.w) / 2
      const v = (t * box.h) / 2
      const [X, Y] = map(cx + u, cy + v)
      const px = X - cx
      const py = Y - cy
      e += px
      f += py
      xu += px * u
      xv += px * v
      yu += py * u
      yv += py * v
      uu += u * u
      vv += v * v
      n += 1
    }
  }
  return [
    xu / uu,
    withShear ? yu / uu : 0,
    withShear ? xv / vv : 0,
    yv / vv,
    e / n,
    f / n,
  ]
}

/** The direct children of a plate pane that carry its content. */
function layerChildren(spot: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = []
  for (const node of Array.from(spot.children)) {
    if (!(node instanceof HTMLElement)) continue
    if (node.hasAttribute(GLOW_ATTR)) continue
    const tag = node.tagName
    if (tag === 'STYLE' || tag === 'SCRIPT' || tag === 'LINK') continue
    out.push(node)
  }
  return out
}

/** Drop the layered press's variables, attribute and child transforms. */
function dropLayers(spot: HTMLElement): void {
  spot.style.removeProperty('--dsh-aqua-press-rx')
  spot.style.removeProperty('--dsh-aqua-press-ry')
  spot.style.removeProperty('--dsh-aqua-press-sink')
  spot.style.removeProperty('--dsh-aqua-press-ms')
  if (!spot.hasAttribute(LAYERED_ATTR)) return
  spot.removeAttribute(LAYERED_ATTR)
  for (const child of layerChildren(spot)) {
    child.style.removeProperty('transform')
    child.style.removeProperty('transform-origin')
  }
}

/**
 * The angle quantum a press is snapped to, in degrees.
 *
 * Dropping the halo is only half of "keep the text sharp": the other half is how often the
 * layer has to be re-rasterised. A pointer that moves a pixel at a time rewrites the matrix
 * on every frame, and each rewrite re-draws every glyph at a slightly different subpixel
 * offset — which is the shimmer a reader calls soft. Snapping the angle to a tenth of a
 * degree makes the matrix repeat across many frames, so the rasterised glyphs are reused
 * instead of redrawn.
 */
const TILT_QUANTUM_DEG = 0.1

/**
 * Snap a tilt to the quantum, in radians.
 *
 * The snap only runs while the pane asked for sharp glyphs. A pane that did not is
 * the case the quantum exists FOR: it wants the soft look, and the soft look is what
 * a fresh matrix on every frame produces. Snapping there would hand it the sharp
 * gesture it declined.
 * @param radians - the raw tilt.
 * @param sharp - whether the pane keeps its glyphs sharp.
 * @returns the tilt, snapped to TILT_QUANTUM_DEG when sharp.
 */
function quantiseTilt(radians: number, sharp: boolean): number {
  if (!sharp) return radians
  const step = TILT_QUANTUM_DEG * (Math.PI / 180)
  return Math.round(radians / step) * step
}

/** Tilt magnitude at the pane edge, radians (≈1° — perceptible but gentle). */
const TILT_MAX = 0.0175

/** Tilt perspective distance, px (official value). */
const TILT_PERSPECTIVE = 800

/**
 * The press's own uniform scale.
 *
 * The official card grows by 1%. That is the only term that expands a pane in all
 * four directions at once — it does not depend on where the pointer is and it
 * cannot be clamped by the room the pane has, because every edge moves outward
 * simultaneously. Rotation is different: one edge goes out while the opposite one
 * comes in, so `TILT_LIFT_BUDGET` can hold it inside the frame.
 *
 * Growing past its own box is also what makes an `overflow: auto` ancestor grow a
 * scrollbar beside the pane, which is the bar that appeared whenever a card was
 * pressed hard enough. The gesture keeps the rotation and drops the growth.
 */
const SCALE_GROWTH = 0

/**
 * How far an edge may travel outward during a press, px.
 *
 * The press grows a pane from its centre: `rotate ±1°` pushes the far half out by
 * roughly `halfWidth * sin(angle)`, and `scale(1.01)` adds another
 * `halfWidth * 0.01`. Both terms scale with the pane's own size, so a card moves
 * a few pixels while a pane as wide as the window throws its edge tens of pixels
 * outward — past its own margin, into the neighbouring column, where the frame
 * clips it as a straight edge.
 *
 * The gap between a pane and the frame is a fixed 16px, so the travel is capped
 * just inside it. A card never reaches the cap and keeps the full angle; a wide
 * pane gets the same gesture at the magnitude its own margin can hold, and no
 * edge ever crosses a clip boundary.
 */
const TILT_LIFT_BUDGET = 12

/** Ease-back settle time (ms) — must outlast the CSS transform transition.
 *  The stylesheet runs the press at 300ms, so the inline transform survives a
 *  further 60ms before it is dropped; removing it earlier would cut the
 *  glide home short and snap the pane back. */
const SETTLE_MS = 360

/**
 * The sidebar column (lightningcss keeps the class substring). It tilts like the
 * other cards, but it owns two `position: fixed` guests — the desktop titlebar
 * chrome — so those are re-anchored into the card for the duration of a press.
 * See `liftFixedGuests` / `restoreFixedGuests`.
 */
const SIDEBAR_COLUMN = '[class*="sidebarCol"]'

/**
 * A `position: fixed` guest inside a pane. A live transform is a containing block
 * for these, so they are converted to `position: absolute` with their on-screen
 * box preserved, which keeps them exactly where they were while the pane rotates.
 */
const FIXED_GUEST = '[data-sidebar-toggle], [class*="railIn"] [class*="newSession"]'

/**
 * The right workbench card's seam. It can host the dockkit floating pane,
 * which the kit draws with `position: fixed` and positions from its own drag
 * math — the same trap as the sidebar, so a pane carrying one takes the glow
 * alone. See `tiltable`.
 */
const RIGHTBAR_COLUMN = '[data-dsh-details]'

/** A floated dockkit pane, fixed-positioned inside whichever card hosts it. */
const FLOATING_PANE = '[data-dockkit-host="float"]'

/**
 * The session panel (the floating "环境" card over the transcript). It is
 * `position: absolute` inside the transcript and owns `overflow-y: auto`, so
 * its press needs two guards — see `tiltable` and the panel's CSS.
 */
const SESSION_PANEL = 'aside[data-session-panel]'


/** A dialog sheet (settings, confirms, the image viewer's mask). */
const DIALOG = '[role="dialog"]'

/** A dialog that covers the viewport (the image viewer's mask). */
function fullViewport(dialog: HTMLElement): boolean {
  const rect = dialog.getBoundingClientRect()
  return rect.width >= window.innerWidth - 2 && rect.height >= window.innerHeight - 2
}

/**
 * A menu the panel opens from a row; the kit draws it `position: fixed`.
 *
 * `role='listbox'` is here for the same reason. Third-party settings pages
 * render their pickers by hand — the proxy plugin writes
 * `<div role='listbox' class='dshp-menu' style='position:fixed; left:…'>`
 * straight into its own React tree and places it from
 * `getBoundingClientRect` — so the list is a `fixed` guest of the sheet exactly
 * like a kit menu. Guarding only on `role='menu'` let the sheet keep its
 * transform while such a list was open, and the list resolved `fixed` against
 * the sheet: it landed offset from its trigger and got clipped by the scroller.
 * That is the "pushed the layout, then showed outside the window" report.
 */
const PANEL_MENU = '[role="menu"], [role="listbox"]'

/**
 * A main-area panel page (the plugin manager, scheduled tasks). Its class is
 * build-hashed, so the seam is the stable `data-plugin-panel` the host stamps on
 * the page's root `<section>`.
 */
const PLUGIN_PANEL = 'section[data-plugin-panel]'

/** The plugin manager's "add plugin" dropdown; `position: fixed` from its trigger. */
const PLUGIN_MENU = '[data-plugin-bar] [role="menu"], [data-plugin-panel] [role="menu"], [data-plugin-panel] [role="listbox"]'

/** The glow is live only while its gate attribute is on <html>. */
function glowGated(): boolean {
  return document.documentElement.hasAttribute(SPOTLIGHT_ATTRIBUTE)
}

/** The tilt is live only while its gate attribute is on <html>. */
function tiltGated(): boolean {
  return document.documentElement.hasAttribute(PRESS_ATTRIBUTE)
}

/** Hover tracking runs when EITHER effect is enabled. */
function hoverGated(): boolean {
  return glowGated() || tiltGated()
}

/** Whether the tilt may run on this pane right now. */
function tiltable(spot: HTMLElement): boolean {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  // The sidebar tilts like the other cards. Its two `position: fixed` titlebar
  // guests are re-anchored into the card for the duration of a press instead of
  // banning the tilt — see `liftFixedGuests`. One shape still stands still: while
  // the settings overlay is open it renders INSIDE this column, and a live
  // transform would trap that sheet at the column width.
  if (spot.matches(SIDEBAR_COLUMN) && spot.querySelector(DIALOG) !== null) return false
  // The workbench card tilts like the other glass, with one exception: a
  // floated dockkit pane is `position: fixed` and lives inside it, so a live
  // transform would re-anchor that pane into the card. It only mounts while
  // the operator tears a tab out, so the card stands still exactly then.
  if (spot.matches(RIGHTBAR_COLUMN) && spot.querySelector(FLOATING_PANE) !== null) return false
  // The session panel takes the same press as the other panes, with one
  // exception: while a row menu is open, a live transform would re-anchor that
  // `position: fixed` menu into the card. The menu only exists while it is
  // open, so the card stands still exactly then.
  if (spot.matches(SESSION_PANEL) && spot.querySelector(PANEL_MENU) !== null) return false
  // A dialog sheet tilts like the other glass. Two exceptions. The image
  // viewer's mask IS the whole viewport, so a transform there would swing the
  // window edges (and its `position: fixed` picture buttons along with it).
  // And a dialog carrying its own `position: fixed` guest — a menu or a
  // hand-rolled listbox opened from a row inside it — re-anchors that guest, the
  // same trap as the sidebar. Either only exists while it is open, so the sheet
  // stands still exactly then.
  if (spot.matches(DIALOG)) {
    if (fullViewport(spot)) return false
    if (spot.querySelector(PANEL_MENU) !== null) return false
  }
  // A main-area panel page takes the same press as the other glass cards, with
  // one exception: its toolbar opens a `position: fixed` menu from a trigger
  // inside the page, and a live transform would re-anchor that menu into the
  // card — the same trap as the sidebar. The menu only exists while it is open,
  // so the card stands still exactly then.
  if (spot.matches(PLUGIN_PANEL) && spot.querySelector(PLUGIN_MENU) !== null) return false
  return true
}

/** One hover session: geometry captured at entry, kept fresh by the feed. */
interface SpotSession {
  spot: HTMLElement
  /** The visible glass region in viewport space (cursor math). */
  visual: DOMRect
  /** The visible glass region in spot-local, UNtransformed space (glow
   *  geometry + tilt pivot). */
  local: { left: number; top: number; width: number; height: number }
  /** Glow overlay (null while the glow toggle is off). */
  glow: HTMLElement | null
}

/**
 * Attach the delegated pointer feeds. Everything is document-level: no
 * per-pane listeners, and the rAF merge collapses pointermove bursts to one
 * style write per frame.
 * @returns a disposer that drops listeners, overlays, and inline styles.
 */
export function startSpotlight(): () => void {
  /** The hovered pane (cleared on leave). */
  let current: HTMLElement | null = null
  /** Geometry for the hovered pane. */
  let session: SpotSession | null = null
  let raf = 0
  let refreshRaf = 0
  /** Panes currently carrying a JS-written transform (wipe only those). */
  const tilted = new WeakSet<HTMLElement>()
  /** Pending glow fades per overlay, so a re-entry can cancel one. */
const glowFade = new WeakMap<HTMLElement, number>()
/** Pending ease-back removal timers per pane (leave → neutral → cleanup). */
  const settle = new Map<HTMLElement, number>()

  /**
   * Guests lifted out of their pane, with where they came from.
   *
   * A `position: fixed` element resolves against the viewport — until an ancestor
   * carries a transform, at which point that ancestor becomes the containing block
   * and the element jumps. The sidebar's titlebar chrome is exactly that, and it
   * sits ABOVE the card in the reserved titlebar band, so re-anchoring it inside
   * the card both moves it and lets the card's `overflow: hidden` clip it away.
   *
   * The fix is to take the guest out of the pane entirely for the duration of the
   * press: it moves to `<body>`, keeps its `position: fixed`, and therefore keeps
   * resolving against the viewport exactly as it did before the transform existed.
   * It is put back where it came from once the press settles.
   */
  const lifted = new Map<HTMLElement, { parent: Node, next: Node | null, owner: HTMLElement }>()

  /**
   * Take every fixed guest of this pane out of it.
   *
   * Keyed per guest, not guarded on the map being empty. A single global
   * `if (lifted.size > 0) return` looks equivalent and is not: a quick
   * leave-then-enter can find the map still holding an earlier guest while this
   * pane's own button is back inside the pane, and the guard then skips the lift
   * entirely — the transform lands on a button that never left, which is the flash
   * that only showed up some of the time.
   */
  const liftFixedGuests = (spot: HTMLElement): void => {
    for (const guest of spot.querySelectorAll<HTMLElement>(FIXED_GUEST)) {
      if (lifted.has(guest)) continue
      if (window.getComputedStyle(guest).position !== 'fixed') continue
      const parent = guest.parentNode
      if (parent === null) continue
      lifted.set(guest, { parent, next: guest.nextSibling, owner: spot })
      document.body.appendChild(guest)
    }
  }

  /**
   * Put back the guests of `spot`, or every guest when called with no argument.
   *
   * Scoped by owner because a settle timer can fire while a DIFFERENT pane has
   * already started its own press: a global restore would pull that pane's button
   * home mid-rotation, which is the same flash seen from the other end.
   */
  const restoreFixedGuests = (spot?: HTMLElement): void => {
    for (const [guest, home] of [...lifted]) {
      if (spot !== undefined && home.owner !== spot) continue
      lifted.delete(guest)
      // React may have torn the row down while the pointer was inside; a node with
      // no home any more is simply dropped instead of being re-inserted.
      if (home.parent.isConnected) home.parent.insertBefore(guest, home.next)
      else guest.remove()
    }
  }

  /**
   * Cancel a pending ease-back cleanup for this pane.
   *
   * The cleanup is a timer, and it removes the inline transform with the
   * transition disabled. If the pointer comes back before it fires, the pane has
   * a brand-new transform written by `paint` — and the stale timer would then
   * wipe it in one frame. The gesture is a glide, so the wipe reads as the pane
   * snapping home the instant it is touched. Re-entering the SAME pane through
   * its wrapper's gutter raises no `pointerover` (the wrapper is the event
   * target either way), so the only place that can cancel in time is the paint
   * that re-applies the press.
   */
  const cancelSettle = (spot: HTMLElement): void => {
    const id = settle.get(spot)
    if (id === undefined) return
    clearTimeout(id)
    settle.delete(spot)
  }

  /** Ease a pressed pane back to neutral, then drop the inline transform. */
  const easeBack = (spot: HTMLElement): void => {
    if (!tilted.has(spot)) return
    tilted.delete(spot)
    // Two releases can land inside one flight (leave, nudge back over the glass,
    // leave again with a fast hand). The second write would otherwise arm a second
    // timer, and the first one firing mid-glide cuts it short.
    cancelSettle(spot)
    // Neutral transform lets the CSS transition glide the pane home; the
    // inline transform is removed after the flight (a residual transform
    // would keep the pane a containing block for fixed descendants).
    // The inline `transition: none` the tracking path wrote has to go first, or the
    // glide would be a snap.
    spot.style.removeProperty('transition')
    const layered = spot.hasAttribute(LAYERED_ATTR)
    if (layered) {
      // The 3D plate and the 2D text layers already carry their CSS transition, so
      // writing the neutral values glides them home on the same clock.
      spot.style.setProperty('--dsh-aqua-press-ms', '0.3s')
      spot.style.setProperty('--dsh-aqua-press-rx', '0rad')
      spot.style.setProperty('--dsh-aqua-press-ry', '0rad')
      spot.style.setProperty('--dsh-aqua-press-sink', '0px')
      for (const child of layerChildren(spot)) {
        child.style.transform = 'matrix(1, 0, 0, 1, 0, 0)'
      }
    } else {
      spot.style.transform =
        `perspective(${TILT_PERSPECTIVE}px) rotateX(0rad) rotateY(0rad) scale(1)`
    }
    const id = window.setTimeout(() => {
      settle.delete(spot)
      // The transform is identity by now, so dropping it changes nothing on
      // screen — but `transition: transform` is still live, and removing the
      // property ANIMATES identity → none for another 300ms. Those frames still
      // have a computed transform, so the element stays a containing block: a
      // fixed guest put back at this instant is re-anchored to the pane's
      // top-left corner and only snaps back when the animation finishes (the
      // one-frame flash past the card's corner). Snapping the removal with the
      // transition disabled is what makes the release atomic.
      spot.style.setProperty('transition', 'none')
      spot.style.removeProperty('transform')
      spot.style.removeProperty('transform-origin')
      dropLayers(spot)
      // The halo comes back with the geometry, in the same frame the transform is
      // dropped: leaving it off would keep the text drawn without it until the next press.
      clearSharp()
      void spot.offsetWidth
      spot.style.removeProperty('transition')
      // Only this pane's guests: a timer can fire while another pane has already
      // begun its own press, and a global restore would yank that pane's button
      // home mid-rotation.
      restoreFixedGuests(spot)
    }, SETTLE_MS)
    settle.set(spot, id)
  }

/**
 * How long the glow overlay takes to fade out, ms.
 *
 * The stylesheet fades `opacity` on this clock when `data-spot-on` is dropped.
 * The radial itself has to outlive that: removing the background in the same tick
 * leaves nothing to fade, and the light disappears in one frame — which reads as a
 * glitch rather than a release.
 */
const GLOW_FADE_MS = 320

  /** Drop every effect this controller wrote onto a pane. */
  const clearSpot = (spot: HTMLElement): void => {
    spot.removeAttribute(ON_ATTR)
    clearSharp()
    if (current === spot) {
      current = null
      session = null
    }
    fadeGlow(spot)
    // A frame queued before the pointer left would otherwise run after this
    // release and write a fresh tilt back onto the pane — with its guests already
    // on their way home, which is the same flash from the other direction.
    if (raf !== 0) {
      cancelAnimationFrame(raf)
      raf = 0
    }
    easeBack(spot)
  }

  /**
   * Let the glow fade instead of dropping it.
   *
   * The overlay stays in the DOM either way; only its inline radial is cleared,
   * and only after the opacity transition has finished. A queued fade is cancelled
   * by re-entry, so a fast hand does not blank a pane that is already lit again.
   * @param spot - the pane whose glow is being released.
   */
  const fadeGlow = (spot: HTMLElement): void => {
    const glow = spot.querySelector<HTMLElement>(`:scope > [${GLOW_ATTR}]`)
    if (glow === null) return
    const queued = glowFade.get(glow)
    if (queued !== undefined) clearTimeout(queued)
    const id = window.setTimeout(() => {
      glowFade.delete(glow)
      glow.style.removeProperty('background-image')
    }, GLOW_FADE_MS)
    glowFade.set(glow, id)
  }

  /** Capture (or refresh) the hover geometry; sets the glow overlay box. */
  const measure = (spot: HTMLElement): SpotSession => {
    const visual = visualRect(spot)
    const local = glassLocalRect(spot)
    // A replaced element (`<img>`) renders no children, so an injected glow
    // div inside it would never paint. The image viewer's picture is stamped
    // for its press; skip the overlay rather than append a dead node.
    const glow = glowGated() && !replacedElement(spot) ? ensureGlow(spot) : null
    if (glow !== null && !glassIsOwnBox(spot)) {
      glow.style.left = `${local.left}px`
      glow.style.top = `${local.top}px`
      glow.style.width = `${local.width}px`
      glow.style.height = `${local.height}px`
    }
    return { spot, visual, local, glow }
  }

  /** Write the glow gradient and/or the tilt transform for the pointer position. */
  const paint = (s: SpotSession, clientX: number, clientY: number): void => {
    if (raf !== 0) return
    raf = requestAnimationFrame(() => {
      raf = 0
      const { spot, visual, local } = s
      // Over a gutter / padding region, not the glass — nothing to paint.
      if (!inside(visual, clientX, clientY)) {
        clearSpot(spot)
        return
      }
      let glow = s.glow
      if (glow === null && glowGated()) {
        // Toggle flipped on mid-hover: late-bind the glow overlay.
        s = session = measure(spot)
        glow = s.glow
      }
      if (glow !== null) {
        if (glowGated()) {
          // background-image only: the shorthand would wipe any CSS paint.
          glow.style.backgroundImage =
            `radial-gradient(${glowRadius()}px at ${clientX - visual.left}px ${clientY - visual.top}px, color-mix(in srgb, var(--dsh-aqua-glow-color, var(--dsh-aqua-spot-color, ${GLOW_FALLBACK})) var(--dsh-aqua-glow-strength, 100%), transparent), transparent 70%)`
        } else {
          // Toggle flipped off mid-hover: drop the last radial so the
          // now-ungated div turns invisible immediately.
          glow.style.removeProperty('background-image')
        }
      }
      if (tiltGated() && tiltable(spot)) {
        // Normalized cursor offset from the glass center, clamped to ±0.5 —
        // the official card's formula, sign-verified against its inline
        // transform: cursor right ⇒ rotateY POSITIVE, cursor TOP ⇒ rotateX
        // POSITIVE — the edge under the cursor sinks, the far edge lifts.
        const dx = Math.min(0.5, Math.max(-0.5, (clientX - visual.left) / visual.width - 0.5))
        const dy = Math.min(0.5, Math.max(-0.5, (clientY - visual.top) / visual.height - 0.5))
        // The trajectory pane is far larger than the other glass — half the
        // magnitude there so the press stays gentle.
        const tuning = pressTuning(spot)
        const base = tuning.angle * tuning.strength * (spot.hasAttribute('data-dsh-trajectory') ? 0.5 : 1)
        // Both terms that push an edge outward are proportional to the pane's own
        // half-width, so the travel is divided back out: a pane keeps the full
        // angle until that would move it more than the budget, and larger panes
        // take a proportional share of it. See TILT_LIFT_BUDGET.
        const halfWidth = Math.max(1, visual.width / 2)
        const need = halfWidth * (Math.sin(base) + SCALE_GROWTH)
        const fit = Math.min(1, TILT_LIFT_BUDGET / Math.max(1, need))
        const tiltMax = quantiseTilt(base * fit, tuning.sharp)
        // Any `position: fixed` guest inside this pane is re-anchored BEFORE the
        // first transform lands, so it never has a frame in which to jump.
        liftFixedGuests(spot)
        // A settle timer left over from a leave that happened inside the same
        // wrapper never saw a `pointerover` to cancel it, so it is cancelled here,
        // on the write that re-applies the press. Without this the pane snaps home
        // in one frame right after it was touched again.
        // No transition while the press TRACKS the pointer.
        //
        // The stylesheet gives the press a 300ms transform transition so the GLIDE HOME is
        // soft. The tracking path writes a new matrix every frame, so a live transition
        // means every write restarts an interpolation: the rendered matrix never settles on
        // any of them, changes continuously, and the layer is re-rasterised every frame,
        // which is what reads as soft glyphs for as long as the pointer moves. Killed here
        // and restored on release, so only the way home is animated.
    spot.style.setProperty('transition', 'none')
    cancelSettle(spot)
    const rx = tiltMax * -2 * dy
    const ry = tiltMax * 2 * dx
    if (tuning.sharp && hasPlate(spot)) {
      // Layered press: the plate (`::before`) takes the 3D tilt through CSS
      // variables, so the element itself only carries a 2D affine for its text.
      // 2D rasterisation keeps glyphs crisp; the plate recedes by `sink` so its
      // projected outline never exceeds the resting box.
      const plateBox = paddingBox(spot)
      const halfW = Math.max(1, plateBox.width / 2)
      const halfH = Math.max(1, plateBox.height / 2)
      const sink = halfW * Math.abs(Math.sin(ry)) + halfH * Math.abs(Math.sin(rx))
      spot.style.setProperty('--dsh-aqua-press-rx', `${rx}rad`)
      spot.style.setProperty('--dsh-aqua-press-ry', `${ry}rad`)
      spot.style.setProperty('--dsh-aqua-press-sink', `${sink}px`)
      // Tracking writes once per frame; a live transition would lag behind the
      // pointer, so the clock is zeroed while it tracks and restored on release.
      spot.style.setProperty('--dsh-aqua-press-ms', '0s')
      spot.setAttribute(LAYERED_ATTR, '')
      // The plate pivots about its own centre; the projection is built over the
      // same box so every child's affine lands where the plate would carry it.
      const map = pressProjector(plateBox.width, plateBox.height, rx, ry, sink)
      for (const child of layerChildren(spot)) {
        const pos = localTopLeft(child, spot)
        const m = fitAffine(
          { x: pos.x, y: pos.y, w: child.offsetWidth, h: child.offsetHeight },
          map,
          tuning.shear,
        )
        child.style.transform = `matrix(${m[0]}, ${m[1]}, ${m[2]}, ${m[3]}, ${m[4]}, ${m[5]})`
      }
    } else {
      spot.removeAttribute(LAYERED_ATTR)
      // Rotate about the visible glass center (spot-local, untransformed).
      spot.style.transformOrigin =
        `${local.left + local.width / 2}px ${local.top + local.height / 2}px`
      spot.style.transform =
        `perspective(${TILT_PERSPECTIVE}px) rotateX(${rx}rad) rotateY(${ry}rad) scale(${1 + SCALE_GROWTH * fit})`
    }
        // Same lifetime as the transform: the halo is dropped only while the glyphs are
        // being re-rasterised under a rotation.
        applySharp(tuning.sharp)
        tilted.add(spot)
      } else if (tilted.has(spot)) {
        // Tilt toggled off mid-hover (or a guarded pane): release only
        // transforms this controller wrote.
        easeBack(spot)
      }
    })
  }

  /** The popup currently carrying a press (cleared on leave). */
  let currentPopup: HTMLElement | null = null
  let popupRaf = 0
  /** Pending glide-home timers for popups, same handshake as `settle`. */
  const popupSettle = new Map<HTMLElement, number>()

  /**
   * Would a live transform on this popup re-anchor something inside it?
   *
   * A transform makes its element a containing block for `position: fixed`
   * descendants. That is the whole of the "dropdown flew off the window" bug: the
   * proxy page's mode list is fixed and lives inside the settings sheet, which was
   * itself transformed by its entrance animation, so the list resolved its own
   * `fixed` against the sheet instead of the viewport. The same trap would bite
   * any popup that hosts such a guest, so it is checked instead of assumed.
   */
  const holdsFixedGuest = (popup: HTMLElement): boolean => {
    for (const node of popup.querySelectorAll<HTMLElement>('*')) {
      const style = getComputedStyle(node)
      if (style.position === 'fixed' && style.display !== 'none' && style.visibility !== 'hidden') {
        return true
      }
    }
    return false
  }

  /**
   * Write the press onto a popup.
   *
   * Same recipe as the panes — the angle and the scale share one budget so a wide
   * surface cannot throw its edge past its own box — but the pivot is the popup's
   * own centre and nothing else is touched: no glow overlay (it would grow a
   * scrollbar), no `position` (these are `fixed` and must stay anchored to their
   * trigger).
   */
  const writePress = (popup: HTMLElement, clientX: number, clientY: number): void => {
    popupRaf = 0
    if (!tiltGated()) {
      if (tilted.has(popup)) endPress(popup)
      return
    }
    const rect = popup.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    if (!inside(rect, clientX, clientY)) {
      endPress(popup)
      return
    }
    // Checked once per entry, before the first transform lands.
    if (!tilted.has(popup) && holdsFixedGuest(popup)) {
      currentPopup = null
      return
    }
    const dx = Math.min(0.5, Math.max(-0.5, (clientX - rect.left) / rect.width - 0.5))
    const dy = Math.min(0.5, Math.max(-0.5, (clientY - rect.top) / rect.height - 0.5))
    const tuning = pressTuning(popup)
    const base = tuning.angle * tuning.strength
    const halfWidth = Math.max(1, rect.width / 2)
    const need = halfWidth * (Math.sin(base) + SCALE_GROWTH)
    const fit = Math.min(1, TILT_LIFT_BUDGET / Math.max(1, need))
    const tiltMax = base * fit
    // `offsetWidth`/`offsetHeight` rather than the rect: a popup that is already
    // mid-press reports a scaled rect, and feeding that back into the origin
    // makes the pivot drift on every frame.
    popup.style.transformOrigin = `${popup.offsetWidth / 2}px ${popup.offsetHeight / 2}px`
    popup.style.transform =
      `perspective(${TILT_PERSPECTIVE}px) rotateX(${tiltMax * -2 * dy}rad) rotateY(${tiltMax * 2 * dx}rad) scale(${1 + SCALE_GROWTH * fit})`
    tilted.add(popup)
    // Same handshake as the panes: a glide still in flight would otherwise have
    // its timer drop the transform this frame just wrote.
    const glide = popupSettle.get(popup)
    if (glide !== undefined) {
      clearTimeout(glide)
      popupSettle.delete(popup)
    }
  }

  const press = (event: PointerEvent, popup: HTMLElement): void => {
    if (popup !== currentPopup) {
      startPress(event, popup)
      return
    }
    if (popupRaf !== 0) return
    popupRaf = requestAnimationFrame(() => { writePress(popup, event.clientX, event.clientY) })
  }

  const startPress = (event: PointerEvent, popup: HTMLElement): void => {
    if (currentPopup !== null && currentPopup !== popup) endPress(currentPopup)
    // A popup opened from a pane keeps that pane's session alive: the pointer
    // never "left" it as far as the document is concerned, so the card would stay
    // tilted and lit underneath the popup for as long as the list is open.
    if (current !== null && current !== popup) clearSpot(current)
    currentPopup = popup
    writePress(popup, event.clientX, event.clientY)
  }

  const endPress = (popup: HTMLElement): void => {
    if (popupRaf !== 0) {
      cancelAnimationFrame(popupRaf)
      popupRaf = 0
    }
    if (currentPopup === popup) currentPopup = null
    if (!tilted.has(popup)) return
    tilted.delete(popup)
    // The release glides on the same clock as the cards: writing the neutral
    // transform lets the popup's own `transition: transform` carry it home, and
    // the inline transform is dropped once that flight is over. A snap here was
    // the one release in the whole gesture that had no animation, and leaving a
    // menu reads as the same gesture as leaving a card.
    const stale = popupSettle.get(popup)
    if (stale !== undefined) {
      clearTimeout(stale)
      popupSettle.delete(popup)
    }
    popup.style.transform =
      `perspective(${TILT_PERSPECTIVE}px) rotateX(0rad) rotateY(0rad) scale(1)`
    const id = window.setTimeout(() => {
      popupSettle.delete(popup)
      // Whatever opened the popup may have torn it out of the document by now. A
      // detached node needs no cleanup, and touching one would only queue work for
      // a node that is already gone.
      if (!popup.isConnected) return
      popup.style.setProperty('transition', 'none')
      popup.style.removeProperty('transform')
      popup.style.removeProperty('transform-origin')
      void popup.offsetWidth
      popup.style.removeProperty('transition')
    }, SETTLE_MS)
    popupSettle.set(popup, id)
  }

  const onMove = (event: PointerEvent): void => {
    if (!hoverGated()) return
    const popup = closestPressable(event.target)
    if (popup !== null) {
      press(event, popup)
      return
    }
    const spot = closestSpot(event.target)
    if (session === null || session.spot !== spot) {
      // A pane can sit inside another pane: the session panel floats over the
      // transcript, the theme page's cards sit inside the card that holds the page, and
      // a dialog's plate holds its own cards. Both are spots, so the pointer is inside
      // BOTH boxes the whole time — and the exit test below (`inside`) therefore says
      // "still on the lit pane" on every frame while the hand is on the inner one. The
      // outer pane kept its press for as long as the inner one was hovered, which is the
      // second press the gesture must never have.
      //
      // Handing over here rather than waiting for `pointerover` closes it: the inner
      // pane's entry goes through the same path as a fresh entry, so the outer one is
      // released by it.
      if (spot !== null && enterSpot(event, spot)) return
      // The pointer has moved onto something that is not glass. If the lit pane's box
      // no longer holds the pointer, the session is over — and saying so here is what
      // keeps a slow exit from stranding the glow, because the `pointerout` path answers
      // by element identity and a plain target never matches the lit spot.
      if (current !== null && session !== null && !inside(session.visual, event.clientX, event.clientY)) {
        clearSpot(current)
      }
      return
    }
    paint(session, event.clientX, event.clientY)
  }

  /**
   * Start (or continue) the session over one pane.
   *
   * Shared by `pointerover` and `pointermove`, because a pane nested inside another pane
   * raises no usable `pointerover` for the crossing: the outer pane's box still contains
   * the pointer, so every exit test says "unchanged". One entry path means one place where
   * the previous pane is released.
   * @param event - the pointer event carrying the position.
   * @param spot - the pane the pointer is over.
   * @returns whether a session was started (the pointer was on the visible glass).
   */
  const enterSpot = (event: PointerEvent, spot: HTMLElement): boolean => {
    // The settings overlay renders INSIDE the sidebar column: while it is
    // open, the sidebar stays out of every hover effect.
    if (spot.matches(SIDEBAR_COLUMN) && document.querySelector('[role="dialog"]') !== null) return false
    // Gutter/padding entries never start a session (and must not cancel a
    // pending ease-back settle), so the glass check comes first.
    const next = measure(spot)
    if (!inside(next.visual, event.clientX, event.clientY)) return false
    // Re-entry during an ease-back: cancel the pending inline cleanup.
    const id = settle.get(spot)
    if (id !== undefined) {
      clearTimeout(id)
      settle.delete(spot)
    }
    // …and a pending glow fade: the pane is being lit again.
    const glowNode = spot.querySelector<HTMLElement>(`:scope > [${GLOW_ATTR}]`)
    if (glowNode !== null) {
      const pendingFade = glowFade.get(glowNode)
      if (pendingFade !== undefined) {
        clearTimeout(pendingFade)
        glowFade.delete(glowNode)
      }
    }
    // ONE glow in the whole app, not one per pane: entering a pane while another
    // was still lit left the previous radial on screen — two highlights, both
    // following the same pointer.
    //
    // The press is the same count. A card can hold a card, and both are spots, so
    // moving the pointer from the outer one onto the inner one left the outer one
    // rotating for as long as the hand stayed on the inner one. The release goes
    // through `clearSpot` rather than dropping the attribute alone, which is what
    // also eases the previous pane home.
    if (current !== null && current !== spot) {
      clearSpot(current)
    }
    spot.setAttribute(ON_ATTR, '')
    current = spot
    session = next
    paint(next, event.clientX, event.clientY)
    return true
  }

  const onOver = (event: PointerEvent): void => {
    if (!hoverGated()) return
    const popup = closestPressable(event.target)
    if (popup !== null) {
      startPress(event, popup)
      return
    }
    const spot = closestSpot(event.target)
    if (spot === null) return
    enterSpot(event, spot)
  }

  const onOut = (event: PointerEvent): void => {
    const popup = closestPressable(event.target)
    if (popup !== null) {
      if (popup === currentPopup) {
        const rect = popup.getBoundingClientRect()
        if (!inside(rect, event.clientX, event.clientY)) endPress(popup)
      }
      return
    }
    const spot = closestSpot(event.target)
    // Leaving the glass does not always land on another seam element: a plain div, a
    // scrollbar gutter or the page itself fires this with a target that matches no
    // spot at all. Answering by identity alone dropped those events, which is why a
    // pane could keep its last radial after the pointer had already left it.
    if (spot !== null && spot !== current) return
    // Moving between children keeps the effects live; leaving the visible
    // glass (including into the wrapper's gutters) clears them.
    if (session !== null && inside(session.visual, event.clientX, event.clientY)) return
    if (current !== null) clearSpot(current)
  }

  // The glow divs live with the panes through React re-renders; DOM/layout
  // changes also refresh the active hover session (coalesced).
  const keeper = startOverlayKeeper(() => {
    // Two panes host a `position: fixed` guest that mounts later than the
    // pane itself: the sidebar column carries the settings dialog, the
    // workbench card carries a dockkit floated pane. Neither tilts (see
    // `tiltable`), but a transform left behind by an earlier build, a hot
    // reload or a race would trap the guest inside the card — so it is
    // dropped with a SNAP, not a glide: removing the inline transform while
    // the CSS transition is live would keep the COMPUTED transform alive for
    // ~0.1s and re-trap the guest for those frames. Disabling the transition
    // around the removal makes the release instant.
    for (const spot of spotElements()) {
      const dialog = spot.matches(SIDEBAR_COLUMN) && spot.querySelector('[role="dialog"]') !== null
      const floated = spot.matches(RIGHTBAR_COLUMN) && spot.querySelector(FLOATING_PANE) !== null
      // A sheet's dropdown is the third guest that mounts after the pane. The
      // press guard in `tiltable` only runs on `pointermove`, and opening a
      // picker is a CLICK: no pointer moves, so the sheet kept the transform it
      // was given a moment earlier and the list resolved `fixed` against it.
      // The proxy page's mode picker is exactly this — a `position: fixed`
      // `role='listbox'` placed from `getBoundingClientRect` — and it landed
      // offset from its trigger, outside the panel. The keeper watches the DOM,
      // so the release happens on the insertion that opened the list.
      const picker = spot.matches(DIALOG) && spot.querySelector(PANEL_MENU) !== null
      if (!dialog && !floated && !picker) continue
      spot.removeAttribute(ON_ATTR)
      const id = settle.get(spot)
      if (id !== undefined) {
        clearTimeout(id)
        settle.delete(spot)
      }
      tilted.delete(spot)
      spot.style.setProperty('transition', 'none')
      spot.style.removeProperty('transform')
      spot.style.removeProperty('transform-origin')
      dropLayers(spot)
      void spot.offsetWidth
      spot.style.removeProperty('transition')
      if (current === spot) {
        current = null
        session = null
      }
    }
    if (session === null || refreshRaf !== 0) return
    refreshRaf = requestAnimationFrame(() => {
      refreshRaf = 0
      if (session !== null) session = measure(session.spot)
    })
  })

  /**
   * Release everything when the window stops being the one the pointer is over.
   *
   * Switching apps or showing the desktop hides DSH without a `pointerout`: the
   * glow stays frozen at its last position and nothing clears it, because the events
   * that would have cleared it belong to a window that is no longer receiving input.
   * The rule is that a highlight follows a pointer that is here, so it is released
   * on both focus loss and visibility change.
   */
  const releaseAll = (): void => {
    if (current !== null) clearSpot(current)
    current = null
    session = null
    if (currentPopup !== null) endPress(currentPopup)
  }

  const onBlur = (): void => { releaseAll() }
  const onVisibility = (): void => {
    if (document.visibilityState === 'hidden') releaseAll()
  }

  document.addEventListener('pointermove', onMove, { passive: true })
  document.addEventListener('pointerover', onOver, { passive: true })
  document.addEventListener('pointerout', onOut, { passive: true })
  window.addEventListener('blur', onBlur)
  document.addEventListener('visibilitychange', onVisibility)

  return () => {
    document.removeEventListener('pointermove', onMove)
    document.removeEventListener('pointerover', onOver)
    document.removeEventListener('pointerout', onOut)
    window.removeEventListener('blur', onBlur)
    document.removeEventListener('visibilitychange', onVisibility)
    keeper()
    if (raf !== 0) cancelAnimationFrame(raf)
    if (refreshRaf !== 0) cancelAnimationFrame(refreshRaf)
    if (popupRaf !== 0) {
      cancelAnimationFrame(popupRaf)
      popupRaf = 0
    }
    if (currentPopup !== null) {
      currentPopup.style.removeProperty('transform')
      currentPopup.style.removeProperty('transform-origin')
      currentPopup = null
    }
    for (const id of settle.values()) clearTimeout(id)
    settle.clear()
    // A popup timer left armed would touch a node the theme no longer owns.
    for (const id of popupSettle.values()) clearTimeout(id)
    popupSettle.clear()
    for (const spot of spotElements()) {
      spot.removeAttribute(ON_ATTR)
      if (tilted.has(spot)) {
        tilted.delete(spot)
        spot.style.removeProperty('transform')
        spot.style.removeProperty('transform-origin')
      }
      dropLayers(spot)
    }
    // A guest still parked on `<body>` would outlive the theme layer and never go
    // home, so the whole map is flushed on teardown.
    restoreFixedGuests()
  }
}
