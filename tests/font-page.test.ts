// @vitest-environment jsdom
/**
 * Fonts: the presets, the two families of value, and where each one lands.
 *
 * Two ownership rules are what these assertions protect. SIZES are the host's —
 * 设置 → 外观 edits the same fields — so this page must never keep a second copy.
 * WEIGHTS have no host equivalent, so they leave as custom properties. And a
 * default must be a no-op: the page shipped with every knob mid-way would have
 * changed the look for everybody who never opened it.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  CODE_FONT_PRESETS,
  FONT_ROLES,
  FONT_SIZE_SPECS,
  TEXT_FONT_PRESETS,
  TYPOGRAPHY_DEFAULTS,
  WEIGHT_ROLES,
  WEIGHT_SPECS,
  clampWeight,
  presetsFor,
  weightStops,
} from '../src/client/typography.ts'
import { INK_LAYERS_DEFAULTS } from '../src/client/ink-tree.ts'

const page = readFileSync(resolve(process.cwd(), 'src/client/font-page.tsx'), 'utf8')
const textPage = readFileSync(resolve(process.cwd(), 'src/client/text-page.tsx'), 'utf8')
const layer = readFileSync(resolve(process.cwd(), 'src/client/theme-layer.ts'), 'utf8')
const panel = readFileSync(resolve(process.cwd(), 'src/client/panel-page.tsx'), 'utf8')
const state = readFileSync(resolve(process.cwd(), 'src/client/page-state.ts'), 'utf8')
const zh = readFileSync(resolve(process.cwd(), 'src/client/locales.ts'), 'utf8')

describe('the presets', () => {
  it('offers the theme stack first in every role', () => {
    for (const role of FONT_ROLES) {
      const presets = presetsFor(role)
      expect(presets[0].id).toBe('theme')
      // '' is what the host reads as "use your own stack"; a placeholder string
      // would instead override it with a face nobody has.
      expect(presets[0].stack).toBe('')
    }
  })

  it('keeps a fallback behind every face it offers', () => {
    for (const preset of [...TEXT_FONT_PRESETS, ...CODE_FONT_PRESETS]) {
      if (preset.id === 'theme') continue
      // A preset is a stack, not a bundled file: a machine without the face has
      // to land on something rather than on a blank line.
      expect(preset.stack.split(',').length).toBeGreaterThan(1)
    }
  })

  it('gives code a monospace tail', () => {
    for (const preset of CODE_FONT_PRESETS) {
      if (preset.id === 'theme') continue
      expect(preset.stack).toMatch(/monospace$/)
    }
  })
})

describe('sizes belong to the host', () => {
  it('declares a range for each role that matches the host variables', () => {
    expect(FONT_SIZE_SPECS.text.variable).toBe('--dsh-content-font-size')
    expect(FONT_SIZE_SPECS.code.variable).toBe('--dsh-code-font-size')
    expect(FONT_SIZE_SPECS.terminal.variable).toBe('--dsh-terminal-font-size')
    for (const role of FONT_ROLES) {
      expect(FONT_SIZE_SPECS[role].min).toBeLessThan(FONT_SIZE_SPECS[role].default)
      expect(FONT_SIZE_SPECS[role].max).toBeGreaterThan(FONT_SIZE_SPECS[role].default)
    }
  })

  it('writes sizes through the host instead of storing them', () => {
    expect(layer).toContain('this.ctx.theme.setFontSize(role, next)')
    expect(layer).toContain('const sizes = this.ctx.theme.getTheme().fontSizes')
    // A second copy of the value would drift the first time somebody used the
    // host's own appearance page.
    expect(layer).not.toContain('FONT_SIZES_KEY')
  })

  it('is rendered as cards, not as a page of its own', () => {
    expect(page).toContain('export function FontSections')
    expect(page).not.toContain('export function FontPage')
  })

  it('clamps before handing over, because the host throws on a bad value', () => {
    expect(layer).toMatch(/Math\.min\(spec\.max, Math\.max\(spec\.min, Math\.round\(px\)\)\)/)
  })
})

describe('the weights', () => {
  it('snaps to the stops the face actually has', () => {
    const body = WEIGHT_SPECS.body
    expect(clampWeight(437, body)).toBe(400)
    expect(clampWeight(950, body)).toBe(body.max)
    expect(clampWeight(-20, body)).toBe(body.min)
    expect(weightStops(body)).toEqual([300, 400, 500, 600, 700, 800])
  })

  it('defaults to the shipped look', () => {
    expect(TYPOGRAPHY_DEFAULTS.weight.body.light).toBe(400)
    expect(TYPOGRAPHY_DEFAULTS.weight.heading.light).toBe(600)
    // The strength of a role's ink is 0 in the shipped record, which means "the palette's
    // own": a value that dimmed every hint the moment it landed is a change nobody asked
    // for, and the absent property is what makes an untouched install paint what it did.
    expect(INK_LAYERS_DEFAULTS.window.hint.opacity).toBe(0)
  })

  it('reaches the transcript through the shorthands, not the per-part tokens', () => {
    // The host publishes its markdown style as `font: 700 21px / 30px …` and
    // defines the per-part tokens beside it WITHOUT reading them, so a weight
    // written to `…-font-weight` changed nothing. The shorthands are the hook.
    for (const role of WEIGHT_ROLES) {
      expect(WEIGHT_SPECS[role]).not.toHaveProperty('tokens')
    }
    expect(layer).toContain('markdownShorthands({ body, heading, lineHeight: text.lineHeight })')
    expect(layer).toContain('document.body.style.setProperty(name, value)')
  })
})

describe('the page', () => {
  it('is the lower half of the text tab, not a tab of its own', () => {
    // Merging them was the point: one page asks what the text looks like, and a
    // second tab for the face split one question in two.
    expect(panel).not.toContain("id: 'font'")
    expect(panel).toContain("id: 'text'")
    expect(panel).not.toContain('aqua.tabFont')
    expect(state).not.toContain("'font'")
    expect(textPage).toContain('<FontSections {...props} />')
  })

  it('leaves only the faces, because sizes, weights and strengths are per role now', () => {
    // Three cards used to sit beside the faces: sizes, weights and the explanatory
    // copy's opacity. They are rows on each role's card on the 文字 page now: a heading
    // has to be able to be larger, heavier and quieter than the prose it leads, and a
    // document-wide set cannot express that.
    expect(page).not.toContain('setFontSize(role, value)')
    expect(page).not.toContain('setWeight(role, clampWeight(value, spec), scheme)')
    expect(page).not.toContain('FONT_SIZE_SPECS')
    expect(page).not.toContain('weightStops')
    expect(page).not.toContain('setHintOpacity')
    // What is left is the import control: the two faces already live in the
    // code and terminal scope panes, so this page no longer duplicates them.
    expect(page).not.toContain('FontPicker')
    expect(page).toContain('aqua.fontImport')
    expect(page).toContain('export function FontSections')
    // The rows themselves: three sliders with their own follow buttons, per role, plus
    // the colour row's own. That is where every one of these values is set now.
    const ink = readFileSync(resolve(process.cwd(), 'src/client/layer-ink.tsx'), 'utf8')
    expect(ink).toContain('<PartSlider')
    expect(ink).toContain('<FollowButton')
    expect(ink).toContain('ROLE_PALETTE')
  })

  it('says why an import failed instead of swallowing it', () => {
    for (const key of ['aqua.fontImportEmpty', 'aqua.fontImportTooLarge', 'aqua.fontImportNotAFont', 'aqua.fontImportCollection']) {
      expect(page).toContain(key)
      expect(zh).toContain(`'${key}'`)
    }
  })

  it('points the body role at the skin variable as well as the host token', () => {
    // The skin's own `body { font-family: var(--dsh-aqua-font-ui) }` outranks the
    // host token, so a pick that only reached the host left the transcript on the
    // shipped face.
    expect(layer).toContain("style.setProperty('--dsh-aqua-font-ui', family)")
    expect(layer).toContain("style.removeProperty('--dsh-aqua-font-ui')")
  })
})
