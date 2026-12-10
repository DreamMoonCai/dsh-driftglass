// @vitest-environment jsdom
/**
 * Per-effect tuning: the four panes' shared arithmetic, and that the panes exist.
 *
 * The rule every one of these follows is the same, and it is the one the whale
 * established: colour, size and density are stored PER SCHEME, because one colour
 * cannot read on both boards — but only the scheme on screen is offered, because a
 * row whose effect cannot be seen is a row that lies.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  EFFECT_DEFAULTS, EFFECT_IDS, clampTuning, normaliseColour,
} from '../src/client/effect-tuning.ts'

const pane = readFileSync(resolve(process.cwd(), 'src/client/effect-pane.tsx'), 'utf8')
const page = readFileSync(resolve(process.cwd(), 'src/client/panel-page.tsx'), 'utf8')
const state = readFileSync(resolve(process.cwd(), 'src/client/page-state.ts'), 'utf8')
const layer = readFileSync(resolve(process.cwd(), 'src/client/theme-layer.ts'), 'utf8')
const sections = readFileSync(resolve(process.cwd(), 'src/client/sections.tsx'), 'utf8')

describe('the tuning values', () => {
  it('ships one set per scheme for every effect', () => {
    expect(EFFECT_IDS).toEqual(['critters', 'mesh', 'spotlight'])
    for (const id of EFFECT_IDS) {
      const tuning = EFFECT_DEFAULTS[id]
      // A slot per scheme even where the shipped value is the same one: the glow
      // is a white specular highlight on both boards, and the ink effects each
      // need their own pair.
      expect(tuning.colour.light).toMatch(/^#[0-9a-f]{6}$/)
      expect(tuning.colour.dark).toMatch(/^#[0-9a-f]{6}$/)
      if (id !== 'spotlight') expect(tuning.colour.light).not.toBe(tuning.colour.dark)
      expect(tuning.scale.light).toBe(1)
      expect(tuning.density.light).toBe(1)
      expect(tuning.mode).toBe('scheme')
    }
  })

  it('clamps a knob into its range', () => {
    expect(clampTuning(5, 0.2, 2.5, 1)).toBe(2.5)
    expect(clampTuning(0, 0.2, 2.5, 1)).toBe(0.2)
    expect(clampTuning(1.234, 0.2, 2.5, 1)).toBe(1.23)
    // A number box can be emptied, which arrives as NaN.
    expect(clampTuning(Number.NaN, 0.2, 2.5, 1)).toBe(1)
  })

  it('only accepts a full hex colour', () => {
    // The value goes straight into a canvas fill and a CSS colour.
    expect(normaliseColour('#AABBCC')).toBe('#aabbcc')
    expect(normaliseColour('aabbcc')).toBeNull()
    expect(normaliseColour('#abc')).toBeNull()
    expect(normaliseColour('red')).toBeNull()
  })
})

describe('one pane, four effects', () => {
  it('offers one colour row, for the scheme on screen', () => {
    // `scheme` is resolved from the store, and only that slot is read or written.
    expect(pane).toContain('const scheme: EffectScheme = dark ? \'dark\' : \'light\'')
    expect(pane).toContain('tuning.colour[scheme]')
    expect(pane).toContain("setEffectColour(id, e.target.value, scheme)")
  })

  it('hides the colour row outside custom mode', () => {
    expect(pane).toContain("tuning.mode === 'custom' && (")
  })

  it('drives both knobs through the per-scheme setters', () => {
    expect(pane).toContain('setEffectScale(id, value, scheme)')
    expect(pane).toContain('setEffectDensity(id, value, scheme)')
  })

  it('is rendered for the three effects that have tunables', () => {
    for (const id of ['critters', 'mesh', 'spotlight']) {
      expect(page).toContain(`id="${id}"`)
    }
    // The press card has nothing to tune, so it gets no pane.
    expect(page).not.toContain('id="press"')
  })

  it('remembers WHICH pane was open, not just that one was', () => {
    // Four cards open a pane; coming back to the wrong one is a different page.
    expect(state).toContain("export type PaneId = 'whale' | 'critters' | 'mesh' | 'spotlight'")
    expect(state).toContain('export function loadPaneOpen(): PaneId | null')
  })

  it('writes the tuning onto the page as custom properties', () => {
    // One write path for the stylesheet and the canvas renderers.
    expect(layer).toContain("'--dsh-aqua-critter-color'")
    expect(layer).toContain("'--dsh-aqua-critter-scale'")
    expect(layer).toContain("'--dsh-aqua-mesh-color'")
    expect(layer).toContain("'--dsh-aqua-glow-radius'")
    // A count cannot be a property, so density rebuilds the critter list.
    expect(layer).toContain("repopulateCritters(scene, custom('critters') ? critters.density[scheme] : 1)")
  })
})

describe('the knobs reach the component, not just the page', () => {
  it('copies the tuning into the store on every sync', () => {
    // Without this line the effect CHANGED — the layer writes the CSS itself — but
    // the page never saw the new value: the pane buttons stopped responding and the
    // colour row froze on the old one.
    const store = readFileSync(resolve(process.cwd(), 'src/client/settings-store.ts'), 'utf8')
    expect(store).toContain('d.tuning = next.tuning')
  })

  it('gives every pane the live sample its card shows', () => {
    // A pane of knobs with no picture is a form; the whole point is to see the
    // effect move.
    expect(pane).toContain('{sample(shown, dark)}')
    // The grid also takes the scheme, so its opening tag is wider.
    expect(page).toContain('<CrittersSample tuning={tuning}')
    expect(page).toContain('<MeshSample dark={dark} tuning={tuning}')
    expect(page).toContain('<SpotlightSample tuning={tuning}')
  })

  it('feeds the samples the per-scheme values, colour only in custom mode', () => {
    // Passing the colour unconditionally would paint a custom ink onto a card in
    // 跟随样式 mode, which is the opposite of what the mode says.
    // 跟随样式 is the built-in look: the sample shows 1x and the theme's own colour.
    expect(sections).toContain('tuningOf(tuning, \'critters\', dark)')
    expect(sections).toContain('tuningOf(tuning, \'mesh\', dark)')
    expect(sections).toContain('tuningOf(tuning, \'spotlight\', dark)')
  })
})

describe('跟随样式 is the built-in look, not a saved custom value', () => {
  it('applies the custom numbers only in custom mode', () => {
    // Leaving the custom numbers in force meant choosing the built-in look changed
    // nothing on screen, and the only way back was to retype them.
    expect(layer).toContain("of(id).mode === 'custom'")
    expect(layer).toContain("custom('critters') ? critters.scale[scheme] : 1")
    expect(layer).toContain("custom('mesh') ? Math.round(90 / mesh.density[scheme]) : 90")
    expect(layer).toContain("custom('spotlight') ? Math.round(180 * spotlight.scale[scheme]) : 180")
  })

  it('hides every knob outside custom mode', () => {
    // The built-in look has nothing to tune; showing the knobs in both modes made
    // it look editable when it is not.
    const body = pane.slice(pane.indexOf("tuning.mode === 'custom' && ("))
    expect(body).toContain('<Knob')
    expect(body).toContain('css.inkRow')
  })
})

describe('the canvas previews redraw when their box changes', () => {
  it('observes the canvas box, not just the window', () => {
    // Dragging the pane's handle changes the canvas size while the window stays
    // put; a bitmap that keeps its old size is stretched by the browser, which is
    // the smear the user saw.
    for (const file of ['whale.ts', 'mesh.ts']) {
      const source = readFileSync(resolve(process.cwd(), 'src/client', file), 'utf8')
      expect(source).toContain('new ResizeObserver(')
      expect(source).toContain('boxObserver?.disconnect()')
    }
  })
})
