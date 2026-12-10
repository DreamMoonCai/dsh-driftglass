// @vitest-environment jsdom
/**
 * The page shell's two behaviours that only show up in the real app: it has to
 * fill and scroll the main column, and switching the theme off has to leave the
 * head card alone.
 *
 * The host's `mainPanel` is `flex: 1; min-height: 0; display: flex;
 * flex-direction: column`, so a page that does not claim that height and scroll
 * inside it simply gets its bottom cut off — there is nothing below to scroll.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { AquaPanelPage } from '../src/client/panel-page.tsx'
import { zh } from '../src/client/locales.ts'

const css = readFileSync(resolve(process.cwd(), 'src/client/page.module.css'), 'utf8')

/** One rule body, comments stripped, parsed as a rule list. */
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

function renderPage(enabled: boolean) {
  const store = {
    enabled,
    blur: 20,
    frost: 7,
    fluidHue: 320,
    fluidDepth: 25,
    bgBrightness: { light: 50, dark: 50 },
    dark: false,
    preference: 'system',
    background: 'fluid',
    wallpapers: {
      light: { image: '', blur: 0, frost: 0, videoBlur: 6, videoBrightness: 45 },
      dark: { image: '', blur: 0, frost: 0, videoBlur: 6, videoBrightness: 45 },
    },
    whale: true, critters: true, mesh: true, spotlight: true, press: true, edgeFade: true,
    tuning: {
      critters: { mode: 'scheme', colour: { light: '#5b86c4', dark: '#96c4ff' }, scale: { light: 1, dark: 1 }, density: { light: 1, dark: 1 } },
      mesh: { mode: 'scheme', colour: { light: '#3c64a0', dark: '#96c4ff' }, scale: { light: 1, dark: 1 }, density: { light: 1, dark: 1 } },
      spotlight: { mode: 'scheme', colour: { light: '#ffffff', dark: '#ffffff' }, scale: { light: 1, dark: 1 }, density: { light: 1, dark: 1 } },
    press: { mode: 'scheme', colour: { light: '#ffffff', dark: '#ffffff' }, scale: { light: 1, dark: 1 }, density: { light: 1, dark: 1 } },
    },
  }
  const noop = () => {}
  render(<AquaPanelPage {...({
    t: (key: keyof typeof zh) => zh[key],
    useStore: (select: (s: typeof store) => unknown) => select(store),
    setEnabled: noop, setBlur: noop, setFrost: noop, setFluidHue: noop, setFluidDepth: noop,
    setBgBrightness: noop, setPreference: noop, setBackground: noop, setWallpaper: noop,
    setWhale: noop, setCritters: noop, setMesh: noop, setSpotlight: noop, setPress: noop,
    setEdgeFade: noop, setWallpaperBlur: noop, setWallpaperFrost: noop, setVideoBlur: noop,
    setVideoBrightness: noop,
    setEffectMode: noop, setEffectColour: noop, setEffectScale: noop, setEffectDensity: noop,
  } as unknown as React.ComponentProps<typeof AquaPanelPage>)} />)
}

afterEach(cleanup)

describe('the page fills and scrolls the main column', () => {
  it('claims the leftover height and hands the scroll to the content column', () => {
    // Without `flex: 1; min-height: 0` the host's column gives the page its
    // natural height and then cuts it. The page itself must NOT scroll: its
    // scrollbar would land at the far right — outside the pane lane and its
    // resize handle — so the handle looked like it sat inside the content.
    const page = bodyOf('.page')
    expect(page).toMatch(/flex: 1/)
    expect(page).toMatch(/min-height: 0/)
    expect(page).toMatch(/overflow: hidden/)
    // The column scrolls instead.
    expect(bodyOf('.pageBody')).toMatch(/overflow-y: auto/)
  })

  it('never grows a horizontal scrollbar from the press transform', () => {
    // The cards take the hover press, whose transform carries `scale(1.01)`; a
    // transform counts toward the scrollable overflow region, so `auto` on the
    // x-axis would shave height off the column — the composer's 5px jump again.
    expect(bodyOf('.pageBody')).toMatch(/overflow-x: clip/)
  })

  it('hides its scrollbar until the pointer is on the column', () => {
    // A native grey strip laid over a glass card. The thumb is invisible at rest
    // and fades in on hover, with a transparent track so no stripe appears.
    expect(bodyOf('.pageBody::-webkit-scrollbar')).toMatch(/width: 10px/)
    expect(bodyOf('.pageBody::-webkit-scrollbar-track')).toMatch(/background: transparent/)
    expect(bodyOf('.pageBody::-webkit-scrollbar-thumb')).toMatch(/background-color: transparent/)
    expect(bodyOf('.pageBody:hover::-webkit-scrollbar-thumb')).toMatch(/background-color: rgba/)
    // Firefox path.
    expect(bodyOf('.pageBody')).toMatch(/scrollbar-width: thin/)
    expect(bodyOf('.pageBody')).toMatch(/scrollbar-color: transparent transparent/)
  })

  it('keeps the measured column as a child of the scroller', () => {
    // A scroller and a 760px measured column cannot be the same box: the column
    // needs its own padding, the viewport needs to be the full width. Since the
    // side sheet exists the page is also a row, so the column is a flex child with
    // a basis rather than a centred block.
    const body = bodyOf('.pageBody')
    expect(body).toMatch(/flex: 0 1 760px/)
    expect(body).toMatch(/min-width: 0/)
    expect(bodyOf('.page')).not.toMatch(/max-width: 760px/)
  })
})

describe('switching the theme off leaves only the head card', () => {
  it('hides the tab strip', () => {
    // The switcher is a control for a theme that is not running.
    renderPage(false)
    expect(screen.queryAllByRole('tab')).toHaveLength(0)
  })

  it('hides every page body', () => {
    renderPage(false)
    expect(screen.queryByText(zh['aqua.materialSampleText'])).toBeNull()
    expect(screen.queryByRole('switch', { name: zh['aqua.mesh'] })).toBeNull()
  })

  it('keeps the master switch and says what the theme is', () => {
    renderPage(false)
    expect(screen.getByRole('switch', { name: zh['aqua.title'] })).toBeTruthy()
    // The subtitle falls back to the one-line description, so the card still
    // explains itself with no page selected.
    expect(screen.getByText(zh['aqua.description'])).toBeTruthy()
  })

  it('brings the tabs back when it is switched on', () => {
    renderPage(true)
    expect(screen.getAllByRole('tab')).toHaveLength(4)
  })
})
