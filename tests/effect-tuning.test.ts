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
  EFFECT_DEFAULTS, EFFECT_IDS, GLOW_SHARE, clampTuning, glowInk, normaliseColour,
} from '../src/client/effect-tuning.ts'

const pane = readFileSync(resolve(process.cwd(), 'src/client/effect-pane.tsx'), 'utf8')
const page = readFileSync(resolve(process.cwd(), 'src/client/panel-page.tsx'), 'utf8')
const state = readFileSync(resolve(process.cwd(), 'src/client/page-state.ts'), 'utf8')
const layer = readFileSync(resolve(process.cwd(), 'src/client/theme-layer.ts'), 'utf8')
const sections = readFileSync(resolve(process.cwd(), 'src/client/sections.tsx'), 'utf8')

describe('the tuning values', () => {
  it('ships one set per scheme for every effect', () => {
    expect(EFFECT_IDS).toEqual(['critters', 'mesh', 'spotlight', 'press'])
    for (const id of EFFECT_IDS) {
      const tuning = EFFECT_DEFAULTS[id]
      // A slot per scheme even where the shipped value is the same one: the glow
      // is a white specular highlight on both boards, and the ink effects each
      // need their own pair.
      expect(tuning.colour.light).toMatch(/^#[0-9a-f]{6}$/)
      expect(tuning.colour.dark).toMatch(/^#[0-9a-f]{6}$/)
      // The glow and the press paint no ink of their own: a white specular both ways.
      const inkless = id === 'spotlight' || id === 'press'
      if (!inkless) expect(tuning.colour.light).not.toBe(tuning.colour.dark)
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

  it('keeps only part of the glow colour, less on the dark board', () => {
    expect(GLOW_SHARE.dark).toBeLessThan(GLOW_SHARE.light)
    expect(glowInk('#fb923c', 'light')).toBe('color-mix(in srgb, #fb923c 72%, transparent)')
    expect(glowInk('#fb923c', 'dark')).toBe('color-mix(in srgb, #fb923c 42%, transparent)')
  })
})

describe('the glow follows the scheme it lands on', () => {
  it('softens the colour the layer writes, both themed and hand-picked', () => {
    expect(layer).toContain("glowInk(channelColour(this.settings.theme, 'glow', scheme), scheme)")
    expect(layer).toContain('glowInk(spotlight.colour[scheme], scheme)')
  })

  it('re-runs the effect writer when the Appearance switch flips', () => {
    // A boot that settled on the other scheme left --dsh-aqua-glow-color on the
    // first scheme's pale light colour, which read as plain white on the dark board.
    const handler = layer.slice(layer.indexOf("this.ctx.on('theme/change'"))
    expect(handler.slice(0, 900)).toContain('this.applyEffectTuning()')
  })

  it('softens the preview colour too, so the sample matches the page', () => {
    expect(sections).toContain('glowInk(colour, scheme)')
    expect(pane).toContain('glowInk(raw.colour, scheme)')
  })
})

describe('one pane, four effects', () => {
  it('offers one colour row, for the scheme on screen', () => {
    // `scheme` is resolved from the store, and only that slot is read or written.
    expect(pane).toContain('const scheme: EffectScheme = dark ? \'dark\' : \'light\'')
    expect(pane).toContain('tuning.colour[scheme]')
    expect(pane).toContain('setEffectColour(id, value, scheme)')
  })

  it('hides the colour row outside custom mode', () => {
    expect(pane).toContain("tuning.mode === 'custom' && (")
  })

  it('drives both knobs through the per-scheme setters', () => {
    expect(pane).toContain('setEffectScale(id, value, scheme)')
    expect(pane).toContain('setEffectDensity(id, value, scheme)')
  })

  it('is rendered for the three decorated effects', () => {
    for (const id of ['critters', 'mesh', 'spotlight']) {
      expect(page).toContain(`id="${id}"`)
    }
    // The press pane is gone: the map opens each pane's own editor and the
    // window pair lives in the window pane, so no colour row is left to hide.
    expect(page).not.toContain('id="press"')
  })

  it('remembers WHICH pane was open, not just that one was', () => {
    // Four cards open a pane; coming back to the wrong one is a different page.
    // Ten panes: four effects plus the five panes of the window the map offers,
    // so the map can send you to the one you pointed at.
    expect(state).toContain("'whale', 'critters', 'mesh', 'spotlight', 'press',")
    expect(state).toContain("'sidebar', 'rightbar', 'composer', 'header', 'env',")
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
    // The theme is the fourth argument: a channel that is on paints the preset's
    // colour whatever mode the effect is in, so a sample without it showed a
    // colour the page was not painting.
    expect(sections).toContain("tuningOf(tuning, 'critters', dark, theme)")
    expect(sections).toContain("tuningOf(tuning, 'mesh', dark, theme)")
    expect(sections).toContain("tuningOf(tuning, 'spotlight', dark, theme)")
    expect(sections).toContain("channelColour(theme, channel, scheme)")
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
    // The colour row is the shared one now, so the pane names the component
    // instead of hand-rolling the picker markup.
    expect(body).toContain('<ColourRow')
  })
})

describe('a knob that is only in the preview is not a setting', () => {
  it('drives the grid stroke from the size knob on the page too', () => {
    // It reached only the sample, so the knob looked like a decoration.
    expect(layer).toContain("'--dsh-aqua-mesh-line-width'")
    const mesh = readFileSync(resolve(process.cwd(), 'src/client/mesh.ts'), 'utf8')
    expect(mesh).toContain('ctx.lineWidth = params.lineWidth')
    // …and no literal is left behind to silently win.
    expect(mesh).not.toContain('ctx.lineWidth = 0.7')
  })

  it('writes the glow strength as a percentage a mix can use', () => {
    // Past 100% the `color-mix` is invalid and an invalid gradient paints nothing,
    // which is why the sample went black above 1.5.
    expect(layer).toContain("Math.min(100, Math.round(spotlight.density[scheme] * 100))")
    const spotlight = readFileSync(resolve(process.cwd(), 'src/client/spotlight.ts'), 'utf8')
    expect(spotlight).toContain('var(--dsh-aqua-glow-strength, 100%)')
  })

  it('centres the glow on its own box instead of a percentage margin', () => {
    // A percentage margin resolves against the container's WIDTH, so a bigger
    // radius walked the circle upward and out of the frame.
    const css = readFileSync(resolve(process.cwd(), 'src/client/page.module.css'), 'utf8')
    expect(css).toContain('transform: translate(-50%, -50%)')
    expect(css).not.toContain('margin-top: calc(min(var(--dsh-aqua-glow-radius')
  })
})

describe('the pane is the card, so its settings sit on it', () => {
  it('keeps the mode pair on the pane and the custom rows on a card', () => {
    // The pair is the pane's own header, so it sits on the pane surface. The rows
    // BELOW it belong to 自定义 alone, and grouping them on a card is what makes
    // that read as one block rather than a list that lost its heading.
    expect(pane).toContain('css.paneSection')
    expect(pane).toContain('css.paneCard')
    // The whale pane follows the same split: its ink row and the fallback picker
    // sit on the pane, exactly as the effects''' rows do.
    const whale = readFileSync(resolve(process.cwd(), 'src/client/whale-pane.tsx'), 'utf8')
    expect(whale).toContain('css.paneSection')
    expect(whale).toContain('<ColourRow')
  })
})

describe('only one glow can be lit at a time', () => {
  it('drops the previous pane before lighting the next', () => {
    // Two panes lit at once showed two highlights following the same pointer.
    const spotlight = readFileSync(resolve(process.cwd(), 'src/client/spotlight.ts'), 'utf8')
    expect(spotlight).toContain('if (current !== null && current !== spot) {')
    // `clearSpot` is what releases BOTH halves on the pane being left — the glow fades
    // and the press eases home. Dropping the attribute alone left a nested card
    // rotating for as long as the pointer stayed on the card inside it.
    expect(spotlight).toContain('clearSpot(current)')
    // The loser fades rather than dropping its radial in the same tick: an instant
    // clear leaves the opacity transition with nothing to fade.
    expect(spotlight).toContain('fadeGlow(spot)')
  })
})

describe('the press is tuned per pane of the window', () => {
  it('offers the same three sources the ink panes do', () => {
    // The panes differ in size and in how much room they have to move, so one tip
    // angle cannot mean the same thing on all of them. A region either inherits the
    // global pair, takes the shipped preset, or carries its own numbers.
    const regions = readFileSync(resolve(process.cwd(), 'src/client/region-tuning.ts'), 'utf8')
    expect(regions).toContain("export type RegionMode = 'global' | 'preset' | 'custom'")
    expect(regions).toContain("'sidebar', 'rightbar', 'composer', 'header', 'env',")
    expect(regions).toContain('export function normaliseRegion(')
  })

  it('stamps a region onto every pane it stamps a glow onto', () => {
    // Two hooks that could disagree about which panes exist would drift; the region
    // rides on the same selector as the spotlight seam.
    const seams = readFileSync(resolve(process.cwd(), 'src/client/seam-stamper.ts'), 'utf8')
    for (const id of ['sidebar', 'rightbar', 'composer', 'header', 'env']) {
      expect(seams).toContain(`value: '${id}'`)
    }
  })

  it('reads the pane own pair, falling back to the global one', () => {
    // A dialog or a menu has no region, so it must keep the behaviour it had before
    // regions existed rather than silently losing its press.
    const spotlight = readFileSync(resolve(process.cwd(), 'src/client/spotlight.ts'), 'utf8')
    expect(spotlight).toContain("const REGION_ATTR = 'data-dsh-aqua-region'")
    expect(spotlight).toContain('pressTuning(spot)')
    expect(spotlight).toContain('--dsh-aqua-press-angle${suffix}')
  })

  it('resolves the three sources when it writes the properties', () => {
    // Resolved in the layer, not the controller: the controller should not have to
    // know what a mode is, only which triple applies to the pane it is pressing.
    expect(layer).toContain("if (region.mode === 'custom') return { angle: region.angle[scheme], strength: region.strength[scheme] }")
    expect(layer).toContain("if (region.mode === 'preset') return { angle: 1, strength: 1 }")
  })

  it('shows knobs only where they have numbers to move', () => {
    // 跟随全局 and 跟随预设 both read a pair that lives elsewhere; a knob under
    // either would edit a value that is not in force.
    const pane = readFileSync(resolve(process.cwd(), 'src/client/region-pane.tsx'), 'utf8')
    expect(pane).toContain("region.mode === 'custom' && region.enabled !== false && (")
    expect(pane).toContain('setRegionAngle(id, value, scheme)')
    expect(pane).toContain('setRegionStrength(id, value, scheme)')
  })
})

describe('every pane of the map can be switched off on its own', () => {
  it('carries the flag, defaulting to on', () => {
    // A record stored before this flag existed has no `enabled`; it has to come back
    // switched on, so every read tests `=== false` rather than the truthiness.
    const regions = readFileSync(resolve(process.cwd(), 'src/client/region-tuning.ts'), 'utf8')
    expect(regions).toContain('enabled: boolean')
    expect(regions).toContain('enabled: record.enabled !== false')
    // Optional chaining: a region this build added has no stored record yet, and a
    // plain read threw through undefined the first time the map opened.
    expect(sections).toContain('regions[id]?.enabled === false')
  })

  it('writes a zero tip instead of a second flag', () => {
    // One number the controller already reads, so the switch and the gesture cannot
    // disagree about whether a pane is pressed.
    expect(layer).toContain('if (region.enabled === false) return { angle: 0, strength: 0 }')
  })

  it('keeps the pane on the map, hatched', () => {
    // The pane is still there in the window; a map that dropped it would stop
    // matching the window it claims to draw.
    const map = readFileSync(resolve(process.cwd(), 'src/client/ui-map.tsx'), 'utf8')
    expect(map).toContain('off?: readonly PressRegion[]')
    expect(map).toContain('if (disabled) classes.push(css.uiMapBlockOff)')
  })

  it('leaves the glow alone', () => {
    // The two effects are separate features with separate switches; this one only
    // governs the tilt, or switching the press off would also put the light out.
    const regions = readFileSync(resolve(process.cwd(), 'src/client/region-tuning.ts'), 'utf8')
    // The interface carries the tip, the strength, the flag and this pane's own glyph
    // answer; nothing about the light. The string `spotlight` only appears in a comment
    // about the seam hook.
    const shape = regions.slice(regions.indexOf('export interface RegionTuning'), regions.indexOf('/** The shipped values'))
    // Fields, not prose: the doc-comment explains that the glow is left alone.
    const fields = [...shape.matchAll(/^  (\w+):/gm)].map(match => match[1])
    expect(fields).toEqual(['enabled', 'mode', 'angle', 'strength'])
  })
})

describe('the still-cancel press lets go when the pointer rests', () => {
  it('writes the switch and the rest time onto <html>', () => {
    expect(layer).toContain("style.setProperty(PRESS_STILL_VAR, this.settings.pressStill ? '1' : '0')")
    expect(layer).toContain('style.setProperty(PRESS_STILL_MS_VAR, String(this.settings.pressStillMs))')
  })

  it('reads both back in the controller and arms a timer per press write', () => {
    const spotlight = readFileSync(resolve(process.cwd(), 'src/client/spotlight.ts'), 'utf8')
    expect(spotlight).toContain('function stillTuning()')
    expect(spotlight).toContain('PRESS_STILL_MS_VAR')
    expect(spotlight).toContain('armStill(() => { if (current === spot) easeBack(spot) })')
  })

  it('ships off, with the rest time stored beside the flag', () => {
    const store = readFileSync(resolve(process.cwd(), 'src/client/settings-store.ts'), 'utf8')
    expect(store).toContain('pressStill: false,')
    const still = readFileSync(resolve(process.cwd(), 'src/client/press-still.ts'), 'utf8')
    expect(still).toContain('export const PRESS_STILL_RANGE = { min: 100, max: 3000, step: 50, unit: \'ms\' }')
    expect(still).toContain('export const PRESS_STILL_DEFAULT = 800')
  })

  it('mounts one card on the window press pane, outside the 自定义 gate', () => {
    const page = readFileSync(resolve(process.cwd(), 'src/client/press-window-pane.tsx'), 'utf8')
    expect(page).toContain('<PressStillCard')
    expect(page).toContain('setPressStill(!on)')
    const pane = readFileSync(resolve(process.cwd(), 'src/client/effect-pane.tsx'), 'utf8')
    expect(pane).toContain('{extra}')
    expect(pane).not.toContain("tuning.mode === 'custom' && extra")
  })
})

describe('the window map is the way in', () => {
  it('draws every pane of the window', () => {
    const map = readFileSync(resolve(process.cwd(), 'src/client/ui-map.tsx'), 'utf8')
    for (const id of ['sidebar', 'rightbar', 'composer', 'header', 'env']) {
      expect(map).toContain(`id: '${id}'`)
    }
  })

  it('mounts only while the card foot says so', () => {
    // A closed map is not rendered at all: a picture nobody asked for would push
    // the switch down the card on every hover page.
    const sections = readFileSync(resolve(process.cwd(), 'src/client/sections.tsx'), 'utf8')
    expect(sections).toContain('const [open, toggle] = useMapOpen()')
    expect(sections).toContain('{open ? footer : null}')
    // The toggle sits on the LEFT of the foot row, the switch on the right.
    const sheet = readFileSync(resolve(process.cwd(), 'src/client/page.module.css'), 'utf8')
    expect(sheet).toContain('justify-content: space-between')
  })
})

describe('an effect that loses the window releases itself', () => {
  it('drops the glow on blur and on hide', () => {
    // Switching apps or showing the desktop hides DSH without a `pointerout` — the
    // events that would have cleared the glow belong to a window that no longer has
    // input. Without this the highlight froze at its last position and stayed there
    // until some other pane happened to light up.
    const spotlight = readFileSync(resolve(process.cwd(), 'src/client/spotlight.ts'), 'utf8')
    expect(spotlight).toContain("window.addEventListener('blur', onBlur)")
    expect(spotlight).toContain("document.addEventListener('visibilitychange', onVisibility)")
    expect(spotlight).toContain('const releaseAll = ')
  })

  it('lets the glow fade instead of clearing it in one frame', () => {
    const spotlight = readFileSync(resolve(process.cwd(), 'src/client/spotlight.ts'), 'utf8')
    // The radial is what fades; dropping it in the same tick as the attribute
    // leaves the opacity transition with nothing to fade, and the light vanished
    // in a single frame — a glitch rather than a release.
    expect(spotlight).toContain('const fadeGlow = ')
    expect(spotlight).toContain('GLOW_FADE_MS')
  })
})

describe('the message editor takes the material', () => {
  it('repaints the host editor inside the queue dock', () => {
    // Editing a queued message swaps its row for the shared `InlineEditor`, which
    // paints `var(--dsw-alias-bg-base)` — opaque white. Against the glass dock it
    // read as a paper rectangle, the one thing in the composer without the skin.
    const sheet = readFileSync(resolve(process.cwd(), 'src/client/aqua.module.css'), 'utf8')
    expect(sheet).toContain('[data-dsh-float] [data-queue-dock] textarea {')
    expect(sheet).toContain('[data-dsh-float] body[data-ds-dark-theme] [data-queue-dock] textarea {')
  })
})

describe('menus take the press too', () => {
  it('stamps the portalled menu surfaces', () => {
    // They arrive through a portal with no role of their own; `data-menu-popup`
    // and `data-dockkit-tab-menu` are the only stable hooks across releases.
    const seams = readFileSync(resolve(process.cwd(), 'src/client/seam-stamper.ts'), 'utf8')
    expect(seams).toContain("selector: '[data-menu-popup]:not([data-composer-card] *)'")
    expect(seams).toContain("selector: '[data-dockkit-tab-menu]'")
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
