// @vitest-environment jsdom
/**
 * The three canvas decorations used to hold their geometry as module constants.
 * That was fine while nothing could change them and wrong the moment the page
 * grows a slider for them: a constant can only move by editing a build.
 *
 * Every tunable is a CSS custom property now, read off the element the renderer
 * is mounted into, with the old value as its fallback. These assertions pin the
 * mechanism — the table, the read, the clamp, the change detection — plus the
 * one thing the samples need from it: their own smaller values on their own
 * frame, so a 70px window does not inherit a 90px grid.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  CRITTER_PARAMS, MESH_PARAMS, WHALE_PARAMS, paramsChanged, readParam, readParams,
} from '../src/client/effect-params.ts'
import { FISH_PATH } from '../src/client/critters.ts'

const meshSource = readFileSync(resolve(process.cwd(), 'src/client/mesh.ts'), 'utf8')
const whaleSource = readFileSync(resolve(process.cwd(), 'src/client/whale.ts'), 'utf8')
const css = readFileSync(resolve(process.cwd(), 'src/client/page.module.css'), 'utf8')
const samples = readFileSync(resolve(process.cwd(), 'src/client/live-samples.tsx'), 'utf8')
// The skin's own sheet: the swim, the rise and the blink keyframes live there.
const ambientCss = readFileSync(resolve(process.cwd(), 'src/client/aqua.module.css'), 'utf8')

afterEach(() => {
  document.body.innerHTML = ''
  document.head.innerHTML = ''
})

/** A host whose own custom properties are set to `values`. */
function host(values: Record<string, string>): HTMLElement {
  const el = document.createElement('div')
  for (const [name, value] of Object.entries(values)) el.style.setProperty(name, value)
  document.body.appendChild(el)
  return el
}

describe('effect parameters are live, not baked in', () => {
  it('declares a property, a fallback and a range for every tunable', () => {
    for (const table of [MESH_PARAMS, WHALE_PARAMS]) {
      for (const spec of Object.values(table)) {
        expect(spec.name).toMatch(/^--dsh-aqua-/)
        expect(spec.fallback).toBeGreaterThanOrEqual(spec.min)
        expect(spec.fallback).toBeLessThanOrEqual(spec.max)
      }
    }
    // The three the review is most likely to get sliders for.
    expect(MESH_PARAMS.spacing.name).toBe('--dsh-aqua-mesh-spacing')
    expect(MESH_PARAMS.spacing.fallback).toBe(90)
    expect(MESH_PARAMS.repelRadius.fallback).toBe(140)
  })

  it('reads the value an ancestor wrote, and falls back when unset', () => {
    const el = host({ '--dsh-aqua-mesh-spacing': '40' })
    expect(readParam(el, MESH_PARAMS.spacing)).toBe(40)
    expect(readParam(el, MESH_PARAMS.lineGap)).toBe(MESH_PARAMS.lineGap.fallback)
  })

  it('accepts a px length as well as a bare number', () => {
    // The page writes bare numbers, but someone overriding in their own sheet
    // writes `40px`, and that must not read as a fallback.
    expect(readParam(host({ '--dsh-aqua-mesh-spacing': '40px' }), MESH_PARAMS.spacing)).toBe(40)
  })

  it('clamps into the declared range', () => {
    expect(readParam(host({ '--dsh-aqua-mesh-spacing': '5' }), MESH_PARAMS.spacing)).toBe(MESH_PARAMS.spacing.min)
    expect(readParam(host({ '--dsh-aqua-mesh-spacing': '9000' }), MESH_PARAMS.spacing)).toBe(MESH_PARAMS.spacing.max)
    expect(readParam(host({ '--dsh-aqua-mesh-spacing': 'nonsense' }), MESH_PARAMS.spacing)).toBe(MESH_PARAMS.spacing.fallback)
  })

  it('reports a change only when a value actually moved', () => {
    const a = readParams(host({}), MESH_PARAMS)
    expect(paramsChanged(a, a)).toBe(false)
    expect(paramsChanged(a, readParams(host({ '--dsh-aqua-mesh-spacing': '40' }), MESH_PARAMS))).toBe(true)
  })
})

describe('the renderers consume the properties', () => {
  it('reads its table off the host it was mounted into', () => {
    // Off the HOST, not `:root`: the ambient scene and a sample inside a card
    // are tuned apart, which is the whole reason a 70px preview works.
    expect(meshSource).toContain('readParams(host, MESH_PARAMS)')
    expect(whaleSource).toContain('readParams(host, WHALE_PARAMS)')
  })

  it('refreshes every frame and rebuilds only when spacing moved', () => {
    expect(meshSource).toContain('if (refreshParams()) build()')
    expect(meshSource).toContain('const spacingMoved = next.spacing !== params.spacing')
  })

  it('no longer holds geometry as module constants', () => {
    // The exact regression this file exists to prevent.
    for (const name of ['REPEL_RADIUS', 'REPEL_FORCE', 'LINE_GAP', 'DOT_RADIUS', 'SPACING']) {
      expect(meshSource).not.toMatch(new RegExp(`const ${name} =`))
    }
  })

  it('takes a preview flag so the whale can fill a card instead of the column', () => {
    expect(whaleSource).toContain('export function mountWhale(host: HTMLElement, dark: boolean, preview = false)')
    expect(whaleSource).toContain('if (preview) {')
    expect(whaleSource).toContain("if (preview) holder.setAttribute('data-preview', '')")
  })
})

describe('the pointer is mapped into the renderer\'s own space', () => {
  it('converts the grid\'s pointer to canvas-local coordinates', () => {
    // Window coordinates minus nothing cancels out for the ambient canvas (it sits
    // at the viewport origin) and is hundreds of pixels off for a sample inside a
    // card — the card\'s grid looked deaf to the pointer because the distance was
    // measured against a 46px radius.
    expect(meshSource).toContain('const rect = canvas.getBoundingClientRect()')
    expect(meshSource).toContain('mouse.x = event.clientX - rect.left')
    expect(meshSource).toContain('mouse.y = event.clientY - rect.top')
  })

  it('scales the whale\'s pointer by half the canvas per axis', () => {
    // It used WORLD_H/2 for both axes, which is only the half-WIDTH while the
    // holder is square. The sample is wider than tall, so the pointer pushed the
    // particles to a point beside the fish.
    expect(whaleSource).toContain('const halfW = width / 2 / Math.max(scale, 0.0001)')
    expect(whaleSource).toContain('const halfH = height / 2 / Math.max(scale, 0.0001)')
    expect(whaleSource).not.toContain('mouseNdc.x * WORLD_H) / 2')
  })
})

describe('the samples are the real renderers', () => {
  it('mounts the same engines the ambient scene runs', () => {
    // A drawing of an effect drifts away from the effect the moment either is
    // tuned; these cannot.
    expect(samples).toContain("from './mesh.ts'")
    expect(samples).toContain("from './whale.ts'")
    expect(samples).toContain('mountMesh(node, dark)')
    expect(samples).toContain('mountWhale(node, dark, true)')
  })

  it('draws the critters from the real brand path, not a generic fish', () => {
    // The review caught a stock fish outline here: the decoration is the
    // DeepSeek brand silhouette, and the sample has to be the same animal.
    expect(samples).toContain('FISH_PATH')
    // The sample draws with the scene's own hook, which is the only way it can
    // inherit the swim: a CSS module scopes each file's keyframes separately, so a
    // page-local class pointed at a name that does not exist in that sheet.
    expect(samples).toContain('data-aqua-critter={kind}')
    expect(ambientCss).toContain('animation: dsh-aqua-fish-swim')
    expect(FISH_PATH.startsWith('M22.9168 1.43018')).toBe(true)
    // The whole path, not just its opening: it was truncated to 97 characters while
    // being moved into this file, and an unterminated `d` draws NOTHING — the markup
    // still looked right in DevTools, so `startsWith` alone could not catch it.
    expect(FISH_PATH.length).toBe(3448)
    expect(FISH_PATH.trimEnd().endsWith('Z')).toBe(true)
    // Four subpaths: the body, the belly line, and the two parts of the eye.
    expect((FISH_PATH.match(/M/g) ?? []).length).toBe(4)
  })

  it('reuses the critters keyframes, not a reimplementation', () => {
    // The tempo, the rise and the blink are the ambient scene's own animations,
    // so the sample cannot drift from them.
    expect(ambientCss).toContain('animation: dsh-aqua-bubble-rise')
    expect(ambientCss).toContain('animation: dsh-aqua-plankton')
    expect(samples).toContain('data-aqua-critter="bubble"')
    expect(samples).toContain('data-aqua-critter="plankton"')
    expect(samples).toContain('data-aqua-critter="plankton"')
  })

  it('gives the frame its own smaller values', () => {
    // A 78px window cannot show a 90px grid.
    expect(css).toContain('--dsh-aqua-mesh-spacing: 26px')
    expect(css).toContain('--dsh-aqua-mesh-repel-radius: 46px')
  })
})

describe('the glow and press samples loop instead of tracking the mouse', () => {
  it('drives the glow with the real radius variable', () => {
    expect(css).toContain('var(--dsh-aqua-glow-radius, 180px)')
    expect(css).toContain('var(--dsh-aqua-spot-color')
    expect(css).toContain('@keyframes dsh-aqua-sample-glow')
  })

  it('carries the press formula, perspective included', () => {
    // `rotateX(-2*dy*TILT_MAX)` / `rotateY(2*dx*TILT_MAX)` at TILT_MAX 0.0175,
    // with `perspective(800px)` — the sample must tip like the real card.
    const press = css.slice(css.indexOf('@keyframes dsh-aqua-sample-press'))
    expect(press).toContain('perspective(800px)')
    // The tip comes off `--press-angle` so the knob reaches the sample too: a
    // fixed radian value here would make the card promise a preview of a
    // constant while the gesture next door obeyed the settings.
    expect(press).toContain('--press-angle')
    expect(press).toContain('--press-strength')
  })

  it('does not respond to the real pointer', () => {
    // A loop that also chased the cursor would show two positions at once.
    expect(css).toContain('pointer-events: none')
    expect(samples).not.toContain('onPointerMove')
  })
})
