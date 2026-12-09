/**
 * The ambient scene's markup, sized by the tuning the page writes.
 *
 * The critters used to be a fixed list of ten elements with their widths in
 * inline attributes. Two of the three knobs the page offers need more than that:
 * `scale` has to multiply a width the element owns, and `density` has to change
 * how many of them exist at all.
 *
 * So each critter carries `--w` (its own base width) and the stylesheet computes
 * `width: calc(var(--w) * var(--dsh-aqua-critter-scale, 1))`. Density is applied
 * here, because a count cannot be expressed in CSS: the list is generated from a
 * template, repeated until it reaches the requested total.
 */

/** One critter in the scene template: what it is, where, and how wide. */
interface CritterSpec {
  /** Critter id, matching the `data-aqua-critter` markers the sheet styles. */
  kind: 'fish' | 'fish-left' | 'bubble' | 'plankton'
  /** Inline position and animation, in the style attribute's syntax. */
  style: string
  /** Base width, px. */
  width: number
}

/** The shipped scene: three fish, five bubbles, four motes. */
const TEMPLATE: readonly CritterSpec[] = [
  { kind: 'fish', style: 'top:22%;left:58%;animation-duration:9s', width: 30 },
  { kind: 'fish-left', style: 'top:36%;left:10%;animation-duration:14s;animation-delay:-4s', width: 20 },
  // No inline `opacity` on any critter: an inline value beats every rule in the
  // sheet, so the scheme ink and the wallpaper gain above could never reach it.
  { kind: 'fish', style: 'top:64%;left:76%;animation-duration:19s;animation-delay:-9s', width: 14 },
  { kind: 'bubble', style: 'bottom:8%;left:9%;animation-duration:8s', width: 7 },
  { kind: 'bubble', style: 'bottom:5%;left:13%;animation-duration:10s;animation-delay:2.5s', width: 5 },
  { kind: 'bubble', style: 'bottom:10%;left:17%;animation-duration:9s;animation-delay:5s', width: 6 },
  { kind: 'bubble', style: 'bottom:9%;left:82%;animation-duration:11s;animation-delay:1.5s', width: 8 },
  { kind: 'bubble', style: 'bottom:6%;left:87%;animation-duration:8s;animation-delay:4s', width: 5 },
  { kind: 'plankton', style: 'top:14%;left:42%;animation-delay:-1s', width: 3 },
  { kind: 'plankton', style: 'top:32%;left:70%;animation-delay:-3s', width: 3 },
  { kind: 'plankton', style: 'top:72%;left:18%;animation-delay:-2s', width: 3 },
  { kind: 'plankton', style: 'top:56%;left:86%;animation-delay:-4s', width: 3 },
]

/** The widest the scene may get: 2x the template, which is already busy. */
const DENSITY_MAX = 2

/** Path of the fish glyph, shared with the sample. */
export const FISH_PATH =
  'M22.9168 1.43018C22.6713 1.31018 22.5658 1.53918 22.4223 1.65519C22.3733 1.69269 22.3318 1.74169'

/** One critter's SVG, with its own base width handed to the stylesheet. */
function critter(spec: CritterSpec): string {
  const shared = `width="${spec.width}" style="--w:${spec.width}px;${spec.style}"`
  switch (spec.kind) {
    case 'bubble':
      return `<svg data-aqua-critter="bubble" viewBox="0 0 8 8" ${shared} aria-hidden="true">` +
        '<circle cx="4" cy="4" r="3" fill="none" stroke="currentColor" stroke-width="1"/></svg>'
    case 'plankton':
      return `<svg data-aqua-critter="plankton" viewBox="0 0 3 3" ${shared} aria-hidden="true">` +
        '<circle cx="1.5" cy="1.5" r="1.5" fill="currentColor"/></svg>'
    default:
      return `<svg data-aqua-critter="${spec.kind}" viewBox="0 0 23.16 17.04" ${shared} aria-hidden="true">` +
        `<path d="${FISH_PATH}" fill="currentColor"/></svg>`
  }
}

/**
 * Build the scene markup for a density multiplier.
 *
 * The template is the shipped scene; a multiplier above 1 repeats it, each repeat
 * nudged in position and speed so the copies do not swim in lockstep. Below 1 the
 * list is cut, keeping the order so a sparse scene still has one of each kind near
 * the top.
 * @param density - 0.2-2; 1 is the shipped scene.
 * @returns the inner HTML of the ambient container.
 */
export function ambientScene(density = 1): string {
  const factor = Math.min(DENSITY_MAX, Math.max(0.2, density))
  const total = Math.max(1, Math.round(TEMPLATE.length * factor))
  const picks: CritterSpec[] = []
  for (let index = 0; index < total; index += 1) {
    const base = TEMPLATE[index % TEMPLATE.length]
    const round = Math.floor(index / TEMPLATE.length)
    if (round === 0) {
      picks.push(base)
      continue
    }
    // A second pass gets its own position, so two fish never share a lane.
    const left = 4 + ((index * 37) % 88)
    const top = 8 + ((index * 53) % 80)
    picks.push({
      kind: base.kind,
      width: Math.max(3, Math.round(base.width * (round % 2 === 0 ? 0.8 : 1.1))),
      style: `top:${top}%;left:${left}%;animation-duration:${9 + (index % 7)}s;animation-delay:-${index % 11}s`,
    })
  }
  return '<canvas data-dsh-aqua-fluid-canvas></canvas>' + picks.map(critter).join('')
}

/** Build the ambient container element (or reuse an existing one). */
export function ensureAmbientScene(density = 1): HTMLElement {
  const existing = document.querySelector<HTMLElement>('[data-dsh-aqua-ambient]')
  if (existing !== null) return existing
  const holder = document.createElement('div')
  holder.innerHTML = `<div data-dsh-aqua-ambient aria-hidden="true">${ambientScene(density)}</div>`
  const node = holder.firstElementChild
  if (!(node instanceof HTMLElement)) throw new Error('ui-aqua: ambient scene markup failed to parse')
  document.body.prepend(node)
  // The wallpaper media lives in its OWN fixed layer: videos fail to
  // composite inside the ambient's animated opacity group (the breathe
  // animation), so the wallpaper must not be a descendant of it.
  if (document.querySelector('[data-dsh-aqua-wallpaper-layer]') === null) {
    const wallpaper = document.createElement('div')
    wallpaper.setAttribute('data-dsh-aqua-wallpaper', '')
    wallpaper.setAttribute('data-dsh-aqua-wallpaper-layer', '')
    wallpaper.setAttribute('aria-hidden', 'true')
    wallpaper.innerHTML =
      '<img data-dsh-aqua-wallpaper-img alt="">' +
      '<video data-dsh-aqua-wallpaper-video loop playsinline preload="auto"></video>'
    document.body.prepend(wallpaper)
  }
  return node
}

/**
 * Replace the critters in an existing scene, keeping the fluid canvas.
 * @param scene - the ambient container.
 * @param density - the count multiplier.
 */
export function repopulateCritters(scene: HTMLElement, density: number): void {
  for (const node of scene.querySelectorAll('[data-aqua-critter]')) node.remove()
  scene.insertAdjacentHTML('beforeend', ambientScene(density).replace('<canvas data-dsh-aqua-fluid-canvas></canvas>', ''))
}

/** Remove the ambient container wherever it lives. */
export function removeAmbientScene(): void {
  for (const node of document.querySelectorAll('[data-dsh-aqua-ambient]')) node.remove()
  for (const node of document.querySelectorAll('[data-dsh-aqua-wallpaper-layer]')) node.remove()
}

/** Add the page edge-fade bands (5px gradient blur over the chat content). */
export function ensurePageFades(): void {
  if (document.querySelector('[data-dsh-aqua-fade]') !== null) return
  for (const side of ['top', 'bottom'] as const) {
    const band = document.createElement('div')
    band.setAttribute('data-dsh-aqua-fade', side)
    band.setAttribute('aria-hidden', 'true')
    document.body.appendChild(band)
  }
}

/** Remove the edge-fade bands. */
export function removePageFades(): void {
  for (const el of document.querySelectorAll('[data-dsh-aqua-fade]')) el.remove()
}
