// @vitest-environment jsdom
/**
 * The theme page's own glass: the switch's shape, the cards' material, and the
 * fact that the cards answer the pointer.
 *
 * The first build of this page shipped a form: pill buttons that printed
 * 开启/关闭, flat card fills off the host's layer tokens, and no hover at all —
 * the page sat inside a liquid-glass skin while being the one surface in it that
 * looked like a settings form. These assertions pin the four things that were
 * wrong, because each of them is invisible to a "does it render" test.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const css = readFileSync(resolve(process.cwd(), 'src/client/page.module.css'), 'utf8')
const sections = readFileSync(resolve(process.cwd(), 'src/client/sections.tsx'), 'utf8')
const sample = readFileSync(resolve(process.cwd(), 'src/client/sample.tsx'), 'utf8')
const page = readFileSync(resolve(process.cwd(), 'src/client/panel-page.tsx'), 'utf8')
const stamper = readFileSync(resolve(process.cwd(), 'src/client/seam-stamper.ts'), 'utf8')

/**
 * One rule body, comments stripped.
 *
 * Parsed as a rule list rather than string-searched: `.choiceActive` also
 * appears in the grouped `.choice, .choiceActive` head, and a naive
 * `indexOf` finds that one first and silently asserts against the wrong body.
 */
function bodyOf(selector: string): string {
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, '')
  let depth = 0
  let start = -1
  const rules: Array<{ selector: string; body: string }> = []
  for (let index = 0; index < flat.length; index += 1) {
    const char = flat[index]
    if (char === '{') {
      if (depth === 0) start = index
      depth += 1
    } else if (char === '}') {
      depth -= 1
      if (depth === 0 && start >= 0) {
        const head = flat.slice(0, start)
        const open = head.lastIndexOf('}')
        rules.push({ selector: head.slice(open + 1).trim(), body: flat.slice(start + 1, index) })
        start = -1
      }
    }
  }
  const match = rules.find(rule => rule.selector === selector)
  if (match === undefined) throw new Error(`no rule for ${selector}`)
  return match.body
}

afterEach(() => {
  document.head.innerHTML = ''
  document.body.innerHTML = ''
})

describe('the switch looks like a switch', () => {
  it('is a track and a knob, not a pill that prints state', () => {
    // The pill printed 开启/关闭 next to a tick, which reads as a button. A
    // switch has to be a track with something sliding along it.
    expect(bodyOf('.switch')).toMatch(/width: 44px/)
    expect(bodyOf('.switch')).toMatch(/height: 24px/)
    expect(bodyOf('.switch')).toMatch(/border-radius: 12px/)
    expect(sections).toContain('css.switchKnob')
    expect(page).toContain('css.switchKnob')
  })

  it('moves the knob rather than swapping glyphs', () => {
    expect(bodyOf('.switchOn .switchKnob')).toMatch(/transform: translateX\(20px\)/)
    // No 开启/关闭 text inside the switch any more.
    expect(page).not.toContain("t('aqua.enable')}</span>")
    expect(sections).not.toContain("t('aqua.enable')")
  })

  it('lights the track with the brand fill when on, in both schemes', () => {
    // The dark base rule out-ranked `.switchOn` on its own, so an on switch kept
    // the recessed inset shadow and read as off.
    expect(bodyOf('.switchOn,\n:global(body[data-ds-dark-theme]) .switchOn'))
      .toContain('var(--dsw-alias-state-business-primary)')
  })
})

describe('the cards are glass, not boxes', () => {
  it('shares one recipe across the head card and every section', () => {
    const recipe = bodyOf('.headCard,\n.section')
    expect(recipe).toContain('backdrop-filter: blur(var(--dsh-aqua-blur, 14px))')
    // The frost multiplier is what the material page's own knob drives, so the
    // page has to read the same variable the rest of the skin does.
    expect(recipe).toContain('var(--dsh-aqua-frost, 1)')
    expect(recipe).toContain('inset 0 1px 0 rgba(255, 255, 255, 0.5)')
  })

  it('carries a dark-scheme pair for every card', () => {
    expect(css).toContain(':global(body[data-ds-dark-theme]) .headCard,')
    expect(css).toContain(':global(body[data-ds-dark-theme]) .section {')
  })

  it('paints the choice cards and the appearance cards in the same language', () => {
    // Both read the frost multiplier, so dragging 磨砂度 moves the whole page —
    // not just the cards that happen to be sections.
    expect(bodyOf('.choice,\n.choiceActive')).toContain('var(--dsh-aqua-frost, 1)')
    expect(bodyOf('.appearance,\n.appearanceActive')).toContain('var(--dsh-aqua-frost, 1)')
    expect(bodyOf('.choiceActive')).toContain('var(--dsw-alias-state-business-primary)')
    expect(bodyOf('.appearanceActive')).toContain('var(--dsw-alias-state-business-primary)')
    // Selection reads as lit glass: a ring plus a tinted fill, not a flat block.
    expect(bodyOf('.choiceActive')).toContain('inset 0 0 0 1px')
    expect(bodyOf('.appearanceActive')).toContain('inset 0 0 0 1px')
  })

  it('keeps the geometry in a rule that also names the selected class', () => {
    // The JSX swaps one class for the other, so a base rule naming only
    // `.appearance` disappears the moment the cell is selected — and the radius
    // and `flex-direction: column` went with it: the selected cell turned into a
    // square with its icon beside its label instead of above it.
    const base = bodyOf('.appearance,\n.appearanceActive')
    expect(base).toContain('border-radius: 13px')
    expect(base).toContain('flex-direction: column')
    // 直角: the ring has to follow the radius, so no outer 0 0 0 1px shadow.
    for (const selector of ['.choiceActive', '.appearanceActive']) {
      for (const shadow of bodyOf(selector).matchAll(/box-shadow:([^;}]*)/g)) {
        expect(shadow[1]).not.toMatch(/(^|,)\s*0 0 0 1px\s/)
      }
    }
  })
})

describe('the cards answer the pointer', () => {
  it('marks every card as a spotlight target', () => {
    // The page is plain DOM this plugin owns, so it stamps its own hook.
    const marks = [...sections.matchAll(/data-dsh-theme-card/g)].length
      + [...page.matchAll(/data-dsh-theme-card/g)].length
    expect(marks).toBeGreaterThanOrEqual(5)
  })

  it('teaches the seam stamper that hook', () => {
    // Without this the attribute is inert: the glow and the press both key off
    // `data-dsh-aqua-spot`.
    expect(stamper).toContain("selector: '[data-dsh-theme-card]'")
    expect(stamper).toContain("attribute: 'data-dsh-aqua-spot'")
  })
})

describe('the sample stage shows what the knobs do', () => {
  it('keeps the gradient as the subject and hides detail underneath it', () => {
    // Three passes: a smooth gradient (pretty, but the knobs moved nothing), two
    // hundred random discs (knobs moved, looked like confetti), a grey bar card
    // (measured well, looked worse than the gradient). What ships is the
    // gradient with a low-alpha lattice under it: a 2px blur washes the lattice
    // out, a 30px blur erases it, and the picture stays worth looking at.
    // The stage is a function of the theme now: its stops are literals inside an
    // SVG data URL, so the theme reaches them by rotating each stop's hue.
    expect(sample).toContain('function sampleStage(')
    expect(sample).toContain('rotateHue(')
    expect(sample).toContain('id="sea"')
    expect(sample).toContain('lattice')
    // Textured under, not drawn over: the lattice has to be faint enough to read
    // as texture in the gradient rather than as a grid on it.
    const lattice = sample.slice(sample.indexOf('const lattice'), sample.indexOf('const svg'))
    expect(lattice).toContain('opacity="0.12"')
    expect(lattice).toContain('opacity="0.1"')
    // No random scatter, and no wide high-contrast bars.
    expect(sample).not.toContain('9301')
    expect(sample).not.toContain('Math.random')
    expect(sample).not.toContain('const widths = [1, 2, 4, 8]')
  })

  it('consumes the same two variables the real panes consume', () => {
    expect(bodyOf('.samplePane')).toContain('backdrop-filter: blur(var(--dsh-aqua-blur, 14px))')
    expect(bodyOf('.samplePane')).toContain('var(--dsh-aqua-frost, 1)')
  })

  it('names the card 玻璃舆图 and the pane inside it 玻璃组件示例', () => {
    // The card title and the sample's own title are two different strings: the
    // card holds the map, the pane is the thing being measured.
    const blurPane = readFileSync(resolve(process.cwd(), 'src/client/blur-pane.tsx'), 'utf8')
    expect(sections).toContain("t('aqua.materialCard')")
    expect(blurPane).toContain("t('aqua.materialSample')")
  })
})

describe('the sample windows are filled, not left empty', () => {
  it('shows a paragraph in the glow sample, not two bare lines', () => {
    // The frame grew from 78px to 140px while its content stayed at two 6px
    // rules, and a card in this app holds running text anyway.
    expect(css).toContain('.glowTitle')
    const samples = readFileSync(resolve(process.cwd(), 'src/client/live-samples.tsx'), 'utf8')
    const glow = samples.slice(samples.indexOf('export function SpotlightSample'))
    // The signature grew a tuning parameter, so anchor on the body rather than on
    // the first N characters.
    const body = glow.slice(0, glow.indexOf('export function PressSample'))
    expect(body).toContain('css.glowTitle')
    // A heading plus at least three lines of text.
    expect((body.match(/css\.glowLine/g) ?? []).length).toBeGreaterThanOrEqual(3)
  })

  it('sizes the sample blocks inside the frame, not around it', () => {
    // `height: 100%` on a content-box block PLUS its padding is taller than the
    // frame it sits in, which is what spilled the paragraph out of the card.
    for (const selector of ['.sampleFrame', '.glowPane', '.pressPane']) {
      expect(bodyOf(selector)).toContain('box-sizing: border-box')
    }
  })

  it('keeps the light inside the sample frame', () => {
    // The stage was sized by its contents, so the pane's `height: 100%` resolved
    // against `auto`, collapsed, and the 180px light painted over the card.
    expect(bodyOf('.sampleFrame')).toMatch(/align-items: stretch/)
    expect(bodyOf('.glowStage')).toMatch(/overflow: hidden/)
    // …and the light itself is capped at the pane, so it cannot outgrow a short
    // frame even if the layout changes again.
    expect(bodyOf('.glowPane::after')).toMatch(/width: min\(var\(--dsh-aqua-glow-radius, 180px\), 100%\)/)
    expect(bodyOf('.glowPane::after')).toMatch(/height: min\(var\(--dsh-aqua-glow-radius, 180px\), 100%\)/)
  })

  it('centres the glow pane content', () => {
    // Top-aligned left the paragraph stranded above a band of empty glass.
    expect(bodyOf('.glowPane')).toMatch(/justify-content: center/)
    expect(bodyOf('.glowPane')).toMatch(/padding: 14px 16px/)
  })

  it('gives the press sample content that tilts with it', () => {
    // One centred dot read as an empty pane being wobbled.
    expect(bodyOf('.pressPane')).toMatch(/flex-direction: column/)
    expect(bodyOf('.pressPane')).toMatch(/align-items: stretch/)
    expect(css).toContain('.pressText')
  })
})

describe('the slider is poured glass, not a native bar', () => {
  it('paints its own trough, water and grip', () => {
    // `accent-color` draws a flat 4px bar with a round cap on one end: the one
    // control on the page that still looked like a browser default.
    expect(css).toContain('.sliderTrack')
    expect(css).toContain('.sliderWater')
    // A thick bar, not a hairline: 40px row, 20px of trough.
    expect(bodyOf('.sliderWrap')).toMatch(/height: 40px/)
    expect(bodyOf('.sliderTrack')).toMatch(/inset: 10px 0/)
    expect(bodyOf('.sliderTrack')).toMatch(/border-radius: 10px/)
  })

  it('refracts what is behind it, which is what makes it glass', () => {
    // A translucent fill alone reads as a flat tinted bar no matter how the
    // colour is tuned — that was the review's "没看到玻璃效果". The trough has to
    // carry a backdrop-filter, and the grip has to refract the water it sits on.
    expect(bodyOf('.sliderTrack')).toContain('backdrop-filter: blur(')
    const grip = css.slice(css.indexOf('::-webkit-slider-thumb'), css.indexOf('.slider:focus-visible'))
    expect(grip).toContain('backdrop-filter:')
  })

  it('stays flat, so it does not read as a moulded part', () => {
    // The second pass used the neumorphism recipe — an inner shadow plus a
    // top/bottom highlight pair — and the trough read as plastic pressed into
    // the card. Glass is flat translucency: a hairline border and one sheen.
    const track = bodyOf('.sliderTrack')
    expect(track).toMatch(/border: 1px solid rgba\(255, 255, 255/)
    expect(track).toContain('inset 0 1px 0 rgba(255, 255, 255, 0.6)')
    // No blurred inner shadow on the trough, and none on the grip either.
    expect(track).not.toMatch(/inset 0 [1-9]\d*px [1-9]\d*px/)
    const grip = css.slice(css.indexOf('::-webkit-slider-thumb'), css.indexOf('.slider:focus-visible'))
    expect(grip).not.toMatch(/inset 0 [1-9]/)
  })

  it('shapes the water as liquid, not as a three-stop bar', () => {
    // The hard horizontal gradient was the plastic tell. A liquid body has one
    // soft vertical falloff plus a broad highlight where light enters.
    const water = bodyOf('.sliderWater')
    expect(water).toContain('radial-gradient')
    expect(water).toMatch(/linear-gradient\(\s*180deg/)
    // And the three stops are the theme's, with the shipped blue as the fallback:
    // the water was a literal blue, so every theme kept a blue slider while the
    // buttons beside it were the theme's colour.
    expect(water).toContain('var(--dsh-aqua-slider-head')
    expect(water).toContain('var(--dsh-aqua-slider-body')
    // No horizontal colour run: that is what made it look like a printed bar.
    expect(water).not.toContain('linear-gradient(90deg, #')
    // …and a meniscus at the leading face.
    expect(css).toContain('.sliderWater::after')
  })

  it('tracks the grip rather than lagging behind it', () => {
    // 280ms of easing read as "the colour column responds slowly" while
    // dragging. Fast enough to sit under the grip, still eased so a
    // click-to-jump lands smoothly instead of teleporting.
    expect(bodyOf('.sliderWater')).toMatch(/transition: width 0\.09s cubic-bezier/)
  })

  it('fills the run to where the browser puts the grip', () => {
    const controls = readFileSync(resolve(process.cwd(), 'src/client/AquaControls.tsx'), 'utf8')
    // Measured from the value rather than from the thumb position, so typing in
    // the number box moves the water too.
    expect(controls).toContain('(value - min) / (max - min)')
    // …and painted to the grip's CENTRE, which is half a grip in from each end
    // plus the share of what is left. A plain percentage left the leading edge up
    // to half a grip short of the handle.
    expect(controls).toContain('const GRIP_WIDTH = 12')
    expect(controls).toContain('calc(${GRIP_WIDTH / 2}px + ${share} * (100% - ${GRIP_WIDTH}px))')
    expect(controls).not.toContain('width: `${share * 100}%`')
  })

  it('centres the grip on the trough', () => {
    // `margin-top: -5px` pushed the 30px grip up by 5px inside the 40px row, so
    // it sat above the trough's own centre line.
    const grip = css.slice(css.indexOf('.slider::-webkit-slider-thumb'), css.indexOf('.slider::-moz-range-thumb'))
    expect(grip).toContain('margin-top: 5px')
    expect(grip).not.toContain('margin-top: -')
  })

  it('keeps the native input on top for the whole interaction surface', () => {
    // Drag, arrow keys and click-to-jump all still come from the real input; it
    // is only made invisible.
    expect(bodyOf('.slider')).toMatch(/appearance: none/)
    expect(bodyOf('.slider')).toMatch(/z-index: 1/)
    expect(bodyOf('.sliderTrack')).toMatch(/pointer-events: none/)
  })

  it('uses a slim vertical grip instead of a dot', () => {
    // A rounded bar taller than it is wide: a circle cannot read as a grip on a
    // 20px trough.
    const thumb = css.slice(css.indexOf('::-webkit-slider-thumb'))
    expect(thumb).toContain('width: 12px')
    expect(thumb).toContain('height: 30px')
    expect(thumb).toContain('border-radius: 6px')
  })

  it('carries a dark pair for the trough and the grip', () => {
    expect(css).toContain(':global(body[data-ds-dark-theme]) .sliderTrack')
    expect(css).toContain(':global(body[data-ds-dark-theme]) .slider::-webkit-slider-thumb')
    expect(css).toContain(':global(body[data-ds-dark-theme]) .sliderWater')
  })
})

describe('the samples got room and motion', () => {
  it('gives the sample window enough height for a wave or a tilt', () => {
    // 78px showed a sliver of a 60px whale and nothing of a rotation.
    expect(bodyOf('.sampleFrame')).toMatch(/height: 1[0-9]\dpx/)
  })

  it('gives the wallpaper preview enough height to judge a picture', () => {
    expect(bodyOf('.slotPreview')).toMatch(/height: 1[0-9]\dpx/)
  })

  it('sends the glow across the pane at a constant speed', () => {
    // A two-stop alternation parked the light at the left edge and read as a
    // static hotspot; a linear pass at 50% of the containing block travels the
    // whole card.
    const glow = bodyOf('.glowPane::after')
    expect(glow).toMatch(/animation: dsh-aqua-sample-glow [\d.]+s linear infinite alternate/)
    const frames = css.slice(css.indexOf('@keyframes dsh-aqua-sample-glow'))
    expect(frames).toContain('from { left: 0; }')
    expect(frames).toContain('to { left: 100%; }')
    // …and the light is the real radius, croppable by the pane.
    expect(glow).toContain('var(--dsh-aqua-glow-radius, 180px)')
  })

  it('puts the pickers and the delete button on the right edge', () => {
    expect(bodyOf('.pickRow')).toMatch(/justify-content: flex-end/)
  })
})

describe('the wallpaper branch edits the scheme on screen', () => {
  it('renders one slot, chosen by the resolved scheme', () => {
    // Two blocks meant editing a slot whose effect could not be seen.
    expect(sections).toContain('scheme={activeScheme}')
    expect(sections).not.toContain('SCHEMES.map')
  })

  it('previews the media so blur, frost and brightness have something to show', () => {
    expect(bodyOf('.slotPreview')).toContain('height: 168px')
    expect(bodyOf('.slotMedia')).toContain('filter: blur(var(--dsh-aqua-wallpaper-blur, 0px))')
    expect(css).toContain('.slotVeil')
  })

  it('keeps brightness with the media knobs it acts on', () => {
    // Splitting it into its own card made it read as a global setting applied to
    // both schemes at once, which it never was.
    const slot = sections.slice(sections.indexOf('function WallpaperSlot'))
    expect(slot).toContain("t('aqua.bgBrightness')")
    expect(slot).toContain("t('aqua.wallpaperBlur')")
    expect(slot).toContain("t('aqua.wallpaperFrost')")
    // …and the standalone brightness card is gone.
    expect(sections).not.toMatch(/<section[^>]*>\s*<div className=\{css\.sectionTitle\}>\{t\('aqua\.bgBrightness'\)\}/)
  })
})

describe('the appearance cards carry glyphs', () => {
  it('gives each of the three preferences an icon', () => {
    // Bare words in three equal cells read as a segmented control, which is what
    // the brief rejected.
    expect(sections).toContain('function SunIcon')
    expect(sections).toContain('function MoonIcon')
    expect(sections).toContain('function AutoIcon')
    const appearance = sections.slice(sections.indexOf('const APPEARANCE'))
    expect(appearance.slice(0, 500)).toContain('icon: <SunIcon />')
    expect(appearance.slice(0, 500)).toContain('icon: <MoonIcon />')
    expect(appearance.slice(0, 500)).toContain('icon: <AutoIcon />')
  })

  it('puts the glyph in a glass tile', () => {
    expect(bodyOf('.appearanceGlyph')).toContain('border-radius: 10px')
    expect(bodyOf('.appearanceGlyph')).toContain('inset 0 1px 0 rgba(255, 255, 255, 0.6)')
  })
})

describe('a library tile insets its picture the same way in both groups', () => {
  // A preset puts the picture straight into the button; an imported row nests it
  // one level deeper. The inset used to be padding on the inner row, so the presets
  // sat flush against the frame's border while the imported pictures were pushed in.
  it('keeps the inset on the frame rather than on the inner row', () => {
    expect(bodyOf('.libTile')).toContain('padding: 5px')
    expect(bodyOf('.libTileOn')).toContain('padding: 5px')
    expect(bodyOf('.libTilePick')).toContain('padding: 0')
  })
})

describe('the selected state follows the theme', () => {
  // The dark selected cell drew itself in a fixed blue: `rgb(56 92 148)` for the
  // fill and `rgba(110 155 232, 0.85)` for the ring, on every theme. A magenta
  // theme therefore had a magenta page with a blue selected cell.
  it('takes the accent for the fill on both boards', () => {
    const light = bodyOf('.choiceActive')
    expect(light).toContain('var(--dsh-aqua-choice-accent, var(--dsw-alias-state-business-primary, rgb(120 175 245)))')
    const dark = bodyOf(':global(body[data-ds-dark-theme]) .choiceActive')
    expect(dark).toContain('var(--dsh-aqua-choice-accent, var(--dsw-alias-state-business-primary, rgb(56 92 148)))')
  })

  it('takes the accent for the ring as well, not only the fill', () => {
    const dark = bodyOf(':global(body[data-ds-dark-theme]) .choiceActive')
    expect(dark).toContain('var(--dsh-aqua-choice-accent, var(--dsw-alias-state-business-primary, rgb(110 155 232))) 85%')
    expect(dark).toContain('var(--dsh-aqua-choice-accent, var(--dsw-alias-state-business-primary, rgb(110 155 232))) 50%')
  })

  it('gives the dark tab pill the accent too', () => {
    expect(bodyOf(':global(body[data-ds-dark-theme]) .tabActive'))
      .toContain('var(--dsh-aqua-choice-accent, var(--dsw-alias-state-business-primary, rgb(60 92 140)))')
  })
})

describe('the edge follows the theme', () => {
  // Every card hairline and every drop shadow this page draws was one fixed navy
  // on the light board and one fixed pale blue on the dark one — 138 declarations
  // across the sheet — so a theme recoloured the fills and left the outlines blue.
  it('states the edge as a property the layer writes', () => {
    const layer = readFileSync(resolve(process.cwd(), 'src/client/theme-layer.ts'), 'utf8')
    expect(layer).toContain("style.setProperty('--dsh-aqua-theme-edge', edge)")
    expect(layer).toContain("style.removeProperty('--dsh-aqua-theme-edge')")
  })

  it('reads the ink first, so the outline is not a second accent', () => {
    const layer = readFileSync(resolve(process.cwd(), 'src/client/theme-layer.ts'), 'utf8').replace(/\r\n/g, '\n')
    const at = layer.indexOf("channelColour(this.settings.theme, 'ink', scheme)")
    expect(at).toBeGreaterThan(-1)
    const next = layer.slice(at, at + 220)
    expect(next).toContain("channelColour(this.settings.theme, 'accent', scheme)")
  })

  it('keeps the literals as the fallback and puts the themed values behind a gate', () => {
    // jsdom drops a whole border declaration whose colour holds a var(), and the
    // computed-style tests read those borders. The literals therefore stay in the
    // rules and the themed values live in one feature-gated block: a browser that
    // can mix colours reads it, and a parser that cannot never sees it.
    const gate = css.indexOf('@supports (color: color-mix(in srgb, red, blue))')
    expect(gate).toBeGreaterThan(-1)
    const gated = css.slice(gate)
    expect(gated).toContain('--dsh-aqua-theme-edge')
    expect(gated).toContain('border-color: color-mix(in srgb, var(--dsh-aqua-theme-edge, rgb(148 180 220))')
    // The un-gated part keeps every literal it had.
    expect(css.slice(0, gate)).toContain('rgba(19, 45, 83, 0.18)')
    expect(css.slice(0, gate)).toContain('rgba(148, 180, 220, 0.32)')
  })

  it('outlines the settings sheet and the cards inside it in the theme edge', () => {
    const aquaCss = readFileSync(resolve(process.cwd(), 'src/client/aqua.module.css'), 'utf8')
    const gate = aquaCss.indexOf('@supports (color: color-mix(in srgb, red, blue))')
    const gated = aquaCss.slice(gate)
    // The sheet root: its 26% / 32% hairline and the Appearance cube's ring.
    expect(gated).toContain("[data-dsh-aqua] body [role='dialog']:not([class*='backdrop']) {\n    border-color: color-mix(in srgb, var(--dsh-aqua-theme-edge, rgb(19 45 83)) 26%")
    expect(gated).toContain("--dsw-alias-appearance-selected-border: color-mix(in srgb, var(--dsh-aqua-theme-edge, rgb(19 45 83)) 22%, transparent)")
    expect(gated).toContain("--dsw-alias-appearance-selected-border: color-mix(in srgb, var(--dsh-aqua-theme-edge, rgb(148 180 220)) 26%, transparent)")
    // The cards inside the sheet keep their literal border as the fallback and get the edge here.
    expect(gated).toContain('border-color: color-mix(in srgb, var(--dsh-aqua-theme-edge, rgb(19 45 83)) 12%, transparent)')
    expect(gated).toContain('border-color: color-mix(in srgb, var(--dsh-aqua-theme-edge, rgb(148 180 220)) 18%, transparent)')
  })

  it('moves the dark card fills with the glass tint', () => {
    // `rgb(22 33 48)` and its neighbours were the dark board's own plate colour.
    expect(bodyOf(':global(body[data-ds-dark-theme]) .paneCard'))
      .toContain('var(--dsh-aqua-theme-glass, rgb(22 33 48))')
  })
})

describe('the sample picture follows the theme', () => {
  // The stage is an SVG data URL: its stops are literals, so no custom property can
  // reach them, and a magenta theme was left looking at a blue test card.
  it('rotates each stop to the theme hue instead of restating nine per theme', () => {
    expect(sample).toContain('function sampleStage(hue: number | null): string')
    expect(sample).toContain('rotateHue(colour, BASE_HUE, hue)')
  })

  it('leaves the shipped picture alone when no theme is on', () => {
    expect(sample).toContain('hue === null ? colour : rotateHue')
  })

  it('exposes the anchor hue on the resolved theme', () => {
    const preset = readFileSync(resolve(process.cwd(), 'src/client/theme-preset.ts'), 'utf8')
    expect(preset).toContain('export function rotateHue(colour: string, from: number, to: number): string')
    expect(preset).toContain('export function hueOf(settings: ThemeSettings): number | null')
    expect(preset).toContain('hue: h,')
  })

  it('keeps the lightness and the saturation of every stop', () => {
    // Only the hue moves, so a rotated stage has the same contrast and the same
    // amount of detail for the blur knob to eat.
    const preset = readFileSync(resolve(process.cwd(), 'src/client/theme-preset.ts'), 'utf8')
    const at = preset.indexOf('export function rotateHue')
    const body = preset.slice(at, preset.indexOf('export function accentTokens'))
    expect(body).toContain('return hsl(shifted, saturation, lightness)')
  })
})
