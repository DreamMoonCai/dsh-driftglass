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

/** The shipped scene: fish schools, bubbles and plankton. */
const TEMPLATE: readonly CritterSpec[] = [
  { kind: 'fish', style: 'top:22%;left:58%;animation-duration:9s', width: 30 },
  { kind: 'fish-left', style: 'top:36%;left:10%;animation-duration:14s;animation-delay:-4s', width: 20 },
  // No inline `opacity` on any critter: an inline value beats every rule in the
  // sheet, so the scheme ink and the wallpaper gain above could never reach it.
  { kind: 'fish', style: 'top:64%;left:76%;animation-duration:19s;animation-delay:-9s', width: 14 },
  // A few more swimmers in the far lanes so the scene reads as a school without
  // crowding the panes a card sits over.
  { kind: 'fish', style: 'top:16%;left:14%;animation-duration:16s;animation-delay:-6s', width: 18 },
  { kind: 'fish-left', style: 'top:48%;left:82%;animation-duration:21s;animation-delay:-13s', width: 16 },
  { kind: 'fish', style: 'top:74%;left:34%;animation-duration:17s;animation-delay:-2s', width: 12 },
  { kind: 'fish-left', style: 'top:9%;left:70%;animation-duration:23s;animation-delay:-8s', width: 15 },
  { kind: 'fish', style: 'top:42%;left:44%;animation-duration:18s;animation-delay:-11s', width: 25 },
  { kind: 'fish-left', style: 'top:60%;left:22%;animation-duration:15s;animation-delay:-5s', width: 13 },
  { kind: 'fish', style: 'top:28%;left:88%;animation-duration:20s;animation-delay:-15s', width: 19 },
  { kind: 'fish-left', style: 'top:82%;left:56%;animation-duration:24s;animation-delay:-7s', width: 11 },
  { kind: 'fish', style: 'top:52%;left:6%;animation-duration:13s;animation-delay:-3s', width: 17 },
  { kind: 'bubble', style: 'bottom:8%;left:9%;animation-duration:8s', width: 7 },
  { kind: 'bubble', style: 'bottom:5%;left:13%;animation-duration:10s;animation-delay:2.5s', width: 5 },
  { kind: 'bubble', style: 'bottom:10%;left:17%;animation-duration:9s;animation-delay:5s', width: 6 },
  { kind: 'bubble', style: 'bottom:9%;left:82%;animation-duration:11s;animation-delay:1.5s', width: 8 },
  { kind: 'bubble', style: 'bottom:6%;left:87%;animation-duration:8s;animation-delay:4s', width: 5 },
  { kind: 'bubble', style: 'bottom:12%;left:24%;animation-duration:10s;animation-delay:1s', width: 6 },
  { kind: 'bubble', style: 'bottom:14%;left:38%;animation-duration:9s;animation-delay:6s', width: 4 },
  { kind: 'bubble', style: 'bottom:7%;left:48%;animation-duration:12s;animation-delay:3s', width: 7 },
  { kind: 'bubble', style: 'bottom:11%;left:62%;animation-duration:8s;animation-delay:7s', width: 5 },
  { kind: 'bubble', style: 'bottom:13%;left:72%;animation-duration:11s;animation-delay:2s', width: 6 },
  { kind: 'bubble', style: 'bottom:4%;left:94%;animation-duration:9s;animation-delay:5s', width: 4 },
  { kind: 'bubble', style: 'bottom:15%;left:3%;animation-duration:10s;animation-delay:1.5s', width: 5 },
  { kind: 'bubble', style: 'bottom:3%;left:52%;animation-duration:12s;animation-delay:8s', width: 4 },
  { kind: 'bubble', style: 'bottom:10%;left:30%;animation-duration:7s;animation-delay:3.5s', width: 6 },
  { kind: 'plankton', style: 'top:14%;left:42%;animation-delay:-1s', width: 3 },
  { kind: 'plankton', style: 'top:32%;left:70%;animation-delay:-3s', width: 3 },
  { kind: 'plankton', style: 'top:72%;left:18%;animation-delay:-2s', width: 3 },
  { kind: 'plankton', style: 'top:56%;left:86%;animation-delay:-4s', width: 3 },
  { kind: 'plankton', style: 'top:8%;left:26%;animation-delay:-1.5s', width: 3 },
  { kind: 'plankton', style: 'top:20%;left:8%;animation-delay:-2.5s', width: 3 },
  { kind: 'plankton', style: 'top:26%;left:52%;animation-delay:-3.5s', width: 3 },
  { kind: 'plankton', style: 'top:38%;left:30%;animation-delay:-4.5s', width: 3 },
  { kind: 'plankton', style: 'top:46%;left:62%;animation-delay:-0.5s', width: 3 },
  { kind: 'plankton', style: 'top:50%;left:96%;animation-delay:-2s', width: 3 },
  { kind: 'plankton', style: 'top:64%;left:38%;animation-delay:-3s', width: 3 },
  { kind: 'plankton', style: 'top:66%;left:60%;animation-delay:-4s', width: 3 },
  { kind: 'plankton', style: 'top:78%;left:8%;animation-delay:-1s', width: 3 },
  { kind: 'plankton', style: 'top:80%;left:46%;animation-delay:-2.5s', width: 3 },
  { kind: 'plankton', style: 'top:86%;left:70%;animation-delay:-3.5s', width: 3 },
  { kind: 'plankton', style: 'top:44%;left:14%;animation-delay:-0.5s', width: 3 },
  { kind: 'plankton', style: 'top:12%;left:90%;animation-delay:-1.5s', width: 3 },
  { kind: 'plankton', style: 'top:24%;left:36%;animation-delay:-2.5s', width: 3 },
  { kind: 'plankton', style: 'top:40%;left:78%;animation-delay:-3.5s', width: 3 },
  { kind: 'plankton', style: 'top:58%;left:50%;animation-delay:-4.5s', width: 3 },
  { kind: 'plankton', style: 'top:90%;left:26%;animation-delay:-1s', width: 3 },
]

/** The widest the scene may get: 2x the template, which is already busy. */
const DENSITY_MAX = 2

/**
 * Path of the fish glyph, shared with the sample.
 *
 * One path, 3448 characters. It was truncated to its first 97 while being moved
 * into this file — an unterminated `d` attribute draws nothing at all, so every
 * fish in the scene and in the sample disappeared at once while the markup looked
 * perfectly correct in DevTools.
 */
export const FISH_PATH =
  'M22.9168 1.43018C22.6713 1.31018 22.5658 1.53918 22.4223 1.65519C22.3733 1.69269 22.3318 1.74169'
  + ' 22.2903 1.78669C21.9317 2.1697 21.5127 2.42121 20.9657 2.39121C20.1657 2.34621 19.4827 2.59771 '
  + '18.8787 3.20973C18.7502 2.45521 18.3236 2.0047 17.6746 1.71569C17.3351 1.56568 16.9916 1.41518 1'
  + '6.7536 1.08867C16.5876 0.856163 16.5421 0.597155 16.4591 0.341647C16.4061 0.187643 16.3536 0.030'
  + '1382 16.1761 0.00363739C15.9836 -0.0263635 15.9081 0.135141 15.8326 0.270145C15.5306 0.822162 15'
  + '.4136 1.43018 15.4251 2.0462C15.4516 3.43174 16.0366 4.53527 17.1991 5.3203C17.3311 5.4103 17.36'
  + '51 5.5003 17.3236 5.63181C17.2441 5.90231 17.1501 6.16482 17.0671 6.43533C17.0141 6.60784 16.935'
  + '1 6.64584 16.7501 6.57033C16.1121 6.30383 15.5611 5.90931 15.074 5.4328C14.2475 4.63328 13.5 3.7'
  + '5075 12.568 3.05973C12.349 2.89822 12.13 2.74822 11.9034 2.60522C10.9524 1.68169 12.028 0.923165'
  + ' 12.277 0.833162C12.5375 0.739159 12.3675 0.41615 11.5259 0.42015C10.6844 0.42365 9.91439 0.7056'
  + '58 8.93286 1.08117C8.78935 1.13767 8.63835 1.17867 8.48384 1.21267C7.59332 1.04367 6.66829 1.006'
  + '17 5.70226 1.11517C3.88321 1.31768 2.43016 2.1777 1.36213 3.64575C0.0790928 5.4103 -0.222916 7.4'
  + '1536 0.146595 9.50642C0.535106 11.7105 1.66014 13.535 3.38869 14.9616C5.18125 16.4406 7.24581 17'
  + '.1657 9.60138 17.0266C11.0319 16.9441 12.6245 16.7526 14.421 15.2321C14.874 15.4576 15.3496 15.5'
  + '476 16.1381 15.6151C16.7456 15.6716 17.3306 15.5851 17.7836 15.4911C18.4931 15.3411 18.4441 14.6'
  + '841 18.1876 14.5636C16.1081 13.595 16.5646 13.9891 16.1496 13.67C17.2061 12.42 18.8202 10.1979 1'
  + '9.3182 7.17235C19.3672 6.83834 19.4297 6.36783 19.4222 6.09732C19.4182 5.93231 19.4562 5.86831 1'
  + '9.6447 5.84931C20.1657 5.78931 20.6712 5.64681 21.1357 5.3913C22.4833 4.65528 23.0268 3.44624 23'
  + '.1548 1.9972C23.1738 1.77569 23.1508 1.54668 22.9168 1.43018ZM11.1749 14.4736C9.15936 12.889 8.1'
  + '8184 12.3675 7.77832 12.39C7.40081 12.4125 7.46881 12.8445 7.55182 13.126C7.63882 13.404 7.75182'
  + ' 13.5955 7.91033 13.8396C8.01983 14.0011 8.09533 14.2411 7.80083 14.4216C7.15181 14.8231 6.02327'
  + ' 14.2866 5.97027 14.2601C4.65673 13.4865 3.5587 12.4655 2.78467 11.069C2.03715 9.72493 1.60314 8'
  + '.28289 1.53164 6.74384C1.51264 6.37233 1.62214 6.24082 1.99215 6.17332C2.47916 6.08332 2.98118 6'
  + '.06432 3.46769 6.13582C5.52476 6.43633 7.27581 7.35586 8.74385 8.8129C9.58188 9.64243 10.2159 10'
  + '.634 10.8689 11.6025C11.5634 12.631 12.3105 13.611 13.262 14.4146C13.598 14.6961 13.866 14.9101 '
  + '14.1225 15.0681C13.349 15.1546 12.058 15.1731 11.1749 14.4746L11.1749 14.4736ZM12.141 8.25988C12'
  + '.141 8.09488 12.273 7.96338 12.439 7.96338C12.4765 7.96338 12.5105 7.97088 12.541 7.98188C12.582'
  + '5 7.99688 12.6205 8.01938 12.6505 8.05338C12.7035 8.10588 12.7335 8.18088 12.7335 8.25988C12.733'
  + '5 8.42489 12.6015 8.55639 12.4355 8.55639C12.2695 8.55639 12.141 8.42489 12.141 8.25988ZM15.1415'
  + ' 9.79893C14.949 9.87793 14.7565 9.94544 14.5715 9.95294C14.2845 9.96794 13.9715 9.85143 13.8015 '
  + '9.70893C13.5375 9.48742 13.3485 9.36342 13.2695 8.97691C13.2355 8.8119 13.2545 8.55639 13.2845 8'
  + '.40989C13.3525 8.09438 13.277 7.89187 13.0545 7.70787C12.8735 7.55786 12.643 7.51636 12.39 7.516'
  + '36C12.2955 7.51636 12.209 7.47486 12.1445 7.44136C12.039 7.38886 11.9519 7.25735 12.035 7.09585C'
  + '12.0615 7.04335 12.19 6.91584 12.22 6.89334C12.5635 6.69784 12.9595 6.76184 13.326 6.90834C13.66'
  + '55 7.04735 13.9225 7.30236 14.292 7.66287C14.6695 8.09838 14.7375 8.21838 14.9525 8.54539C15.122'
  + '5 8.8009 15.277 9.06341 15.3831 9.36392C15.4471 9.55142 15.3641 9.70493 15.1415 9.79893Z'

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
  // Guarantee a 48-piece school at density 1: pad with plankton if the template
  // was trimmed, so density reads as a school size rather than a multiplier.
  while (picks.length < 48) {
    const n = picks.length
    picks.push({
      kind: 'plankton',
      width: 3,
      style: `top:${5 + ((n * 29) % 90)}%;left:${3 + ((n * 41) % 94)}%;animation-delay:-${n % 9}s`,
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
