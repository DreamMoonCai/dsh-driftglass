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
    fonts: { text: 'theme', code: 'theme', terminal: 'theme' },
    fontSizes: { text: 14, code: 11, terminal: 13 },
    typography: {
      weight: {
        body: { light: 400, dark: 400 },
        heading: { light: 600, dark: 600 },
        hint: { light: 400, dark: 400 },
      },
      hintOpacity: { light: 80, dark: 80 },
    },
    text: {
      hintFamily: '',
      scopes: { code: { weight: 0, light: '', dark: '', opacity: 0 }, terminal: { weight: 0, light: '', dark: '', opacity: 0 } },
      regions: {
        sidebar: { body: 0, heading: 0, roles: {
            heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
            hint: { mode: 'inherit', light: '', dark: '' },
            caption: { mode: 'inherit', light: '', dark: '' },
          } },
        rightbar: { body: 0, heading: 0, roles: {
            heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
            hint: { mode: 'inherit', light: '', dark: '' },
            caption: { mode: 'inherit', light: '', dark: '' },
          } },
        composer: { body: 0, heading: 0, roles: {
            heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
            hint: { mode: 'inherit', light: '', dark: '' },
            caption: { mode: 'inherit', light: '', dark: '' },
          } },
        header: { body: 0, heading: 0, roles: {
            heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
            hint: { mode: 'inherit', light: '', dark: '' },
            caption: { mode: 'inherit', light: '', dark: '' },
          } },
        env: { body: 0, heading: 0, roles: {
            heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
            hint: { mode: 'inherit', light: '', dark: '' },
            caption: { mode: 'inherit', light: '', dark: '' },
          } },
      },
      lineHeight: 1.5,
      layers: {
        window: {
          heading: { mode: 'preset', light: '', dark: '' },
          body: { mode: 'preset', light: '', dark: '' },
          hint: { mode: 'preset', light: '', dark: '' },
          caption: { mode: 'preset', light: '', dark: '' },
        },
        session: {
          heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
          hint: { mode: 'inherit', light: '', dark: '' },
          caption: { mode: 'inherit', light: '', dark: '' },
        },
        sidebar: {
          heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
          hint: { mode: 'inherit', light: '', dark: '' },
          caption: { mode: 'inherit', light: '', dark: '' },
        },
        rightbar: {
          heading: { mode: 'inherit', light: '', dark: '' },
            body: { mode: 'inherit', light: '', dark: '' },
          hint: { mode: 'inherit', light: '', dark: '' },
          caption: { mode: 'inherit', light: '', dark: '' },
        },
      },
    },
    theme: { preset: '', channels: { ink: false, glass: false, fluid: false, glow: false, critters: false, mesh: false }, regions: { sidebar: true, rightbar: true, composer: true, header: true, env: true } },
    library: { images: [], videos: [] },
    submenuHold: true,
    regions: {
      sidebar: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      rightbar: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      composer: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      header: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
      env: { mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 } },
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

describe('switching the theme mid-page does not tear the tree down', () => {
  it('reads the store at the top, never in a branch', () => {
    // The drawer's `scheme` and `mode` were read with `props.useStore(...)`
    // inline in its props, and the drawer only renders while `enabled` is true. So
    // switching the theme off inside its own page removed two hook calls from the
    // same component; React refuses a changed hook count and the page went blank
    // until a relaunch. Every store read has to be above the branches.
    const page = readFileSync(resolve(process.cwd(), 'src/client/panel-page.tsx'), 'utf8')
    const calls = [...page.matchAll(/^(\s*)(const \w+ = )?useStore\(/gm)]
    expect(calls.length).toBeGreaterThan(0)
    for (const call of calls) {
      // Indented one level: a hook read inside JSX sits much deeper.
      expect(call[1]).toHaveLength(2)
    }
    expect(page).not.toContain('props.useStore(')
  })

  it('renders both states without throwing', () => {
    // The render is the assertion: a changed hook count throws here too.
    expect(() => { renderPage(true) }).not.toThrow()
    cleanup()
    expect(() => { renderPage(false) }).not.toThrow()
  })
})

describe('the page fills and scrolls the main column', () => {
  it('scrolls a full-width viewport, not the centred column', () => {
    // The column is capped at 760px and centred, so it leaves a wide gutter on
    // each side. A wheel tick over that gutter landed on `.page`, which is
    // `overflow: hidden` — the page did not scroll at all unless the pointer
    // happened to be over the cards. The viewport spans the lane instead.
    const page = bodyOf('.page')
    expect(page).toMatch(/flex: 1/)
    expect(page).toMatch(/min-height: 0/)
    expect(page).toMatch(/overflow: hidden/)
    expect(bodyOf('.pageScroll')).toMatch(/flex: 1 1 auto/)
    expect(bodyOf('.pageScroll')).toMatch(/overflow-y: auto/)
  })

  it('never grows a horizontal scrollbar from the press transform', () => {
    // The cards take the hover press, whose transform carries `scale(1.01)`; a
    // transform counts toward the scrollable overflow region, so `auto` on the
    // x-axis would shave height off the column — the composer's 5px jump again.
    expect(bodyOf('.pageScroll')).toMatch(/overflow-x: clip/)
  })

  it('takes the host bar rather than the skin effect', () => {
    // The skin paints a specular sweep and a hover groove on every scrollbar; this
    // page sits beside the conversation, so two different bars on one screen would
    // read as two materials. Only the paint is put back — the lane width and the
    // thumb inset stay the host's, because surfaces derive their padding from them.
    expect(css).toMatch(/\.pageScroll::-webkit-scrollbar-thumb/)
    expect(css).toMatch(/background-image: none/)
    expect(css).not.toMatch(/::-webkit-scrollbar \{/)
    expect(css).not.toMatch(/scrollbar-width:/)
    expect(bodyOf('.pageScroll')).not.toMatch(/scrollbar-color/)
  })

  it('keeps the measured column as a child of the scroller', () => {
    // A scroller and a 760px measured column cannot be the same box: the column
    // needs its own padding, the viewport needs to be the full width. Since the
    // side sheet exists the page is also a row, so the column is a flex child with
    // a basis rather than a centred block.
    const body = bodyOf('.pageBody')
    expect(body).toMatch(/flex: 0 0 auto/)
    expect(body).toMatch(/max-width: 760px/)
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
    expect(screen.getAllByRole('tab')).toHaveLength(6)
  })
})
