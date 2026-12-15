/**
 * The glyph-sharpening press draws the pane at 2x before its 3D tilt, so the
 * tilt resamples a twice-as-dense texture. Geometry, position and the settle
 * contract stay the whole-pane tilt's.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const zoom = readFileSync(resolve(process.cwd(), 'src/client/press-zoom.ts'), 'utf8')
const controller = readFileSync(resolve(process.cwd(), 'src/client/spotlight.ts'), 'utf8')

describe('the 2x press draws the pane, not a layered copy', () => {
  it('pins the pane at twice its size without changing its footprint', () => {
    expect(zoom).toContain('export const ZOOM_FACTOR = 2')
    expect(zoom).toContain('spot.style.zoom = String(ZOOM_FACTOR)')
    expect(zoom).toContain('spot.style.flex = \'none\'')
    expect(zoom).toContain('(px(style.marginRight) - w) / ZOOM_FACTOR')
    expect(zoom).toContain('(px(style.marginBottom) - h) / ZOOM_FACTOR')
  })

  it('puts the pivot at the resting centre in zoomed physical pixels', () => {
    expect(zoom).toContain('(w * ZOOM_FACTOR) / 2')
    expect(zoom).toContain('(h * ZOOM_FACTOR) / 2')
  })

  it('measures the translation instead of assuming one CSS pixel means one screen pixel', () => {
    expect(zoom).toContain('const r0 = spot.getBoundingClientRect()')
    expect(zoom).toContain('translate(10px, 10px) scale(')
    expect(zoom).toContain('dx: Math.round(rest.left - r0.left) / unitX')
    expect(zoom).toContain('dy: Math.round(rest.top - r0.top) / unitY')
  })

  it('tilts with the plain press perspective, scaled by the measured unit', () => {
    expect(zoom).toContain('perspective(\' + PERSPECTIVE / pin.unitX + \'px)')
    expect(zoom).toContain('scale(\' + 1 / ZOOM_FACTOR + \')')
  })

  it('restores every inline style and re-pins on content growth', () => {
    expect(zoom).toContain('if (pin.saved === null) spot.removeAttribute(\'style\')')
    expect(zoom).toContain('new MutationObserver(schedule)')
    expect(zoom).toContain('export function unpinZoom(spot: HTMLElement): void')
  })

  it('is driven from the controller only when the sharp switch is on', () => {
    expect(controller).toContain('if (tuning.sharp && canZoom(spot) && pinZoom(spot)) {')
    expect(controller).toContain('writeZoom(spot, rx, ry)')
    expect(controller).toContain('if (!writeZoomNeutral(spot)) {')
    expect(controller).toContain('if (isZoomPinned(spot)) {')
    expect(controller).toContain('unpinZoom(spot)')
    expect(controller).toContain('unpinAll()')
  })

  it('keeps no layered split left behind', () => {
    expect(controller).not.toContain('data-dsh-aqua-layered')
    expect(controller).not.toContain('layerChildren')
    expect(controller).not.toContain('pressProjector')
  })
})
