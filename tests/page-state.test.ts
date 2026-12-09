// @vitest-environment jsdom
/**
 * The theme page's memory, and the pane's width arithmetic.
 *
 * Both are things the host's own sidebar does and the page used to skip: a
 * settings page that resets itself when you leave it reads as broken, and a pane
 * that always opens at the same narrow width ignores the window it opens in.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  clampPaneWidth, defaultPaneWidth, loadPageTab, loadPaneOpen, loadPaneWidth,
  PANE_MIN, savePageTab, savePaneOpen, savePaneWidth,
} from '../src/client/page-state.ts'

const sheet = readFileSync(resolve(process.cwd(), 'src/client/side-sheet.tsx'), 'utf8')
const page = readFileSync(resolve(process.cwd(), 'src/client/panel-page.tsx'), 'utf8')
const cssSource = readFileSync(resolve(process.cwd(), 'src/client/page.module.css'), 'utf8')

afterEach(() => { localStorage.clear() })

describe('the pane width', () => {
  it('opens at a share of the window on a first visit', () => {
    // The host's workbench opens at a ratio; a fixed 280px in a 1920px window is
    // a column of confetti.
    expect(defaultPaneWidth(1200)).toBe(Math.round(1200 * 0.33))
    expect(defaultPaneWidth(1920)).toBeGreaterThan(defaultPaneWidth(1200))
  })

  it('keeps a width the user dragged', () => {
    savePaneWidth(520)
    expect(loadPaneWidth(1920)).toBe(520)
  })

  it('clamps a drag into a usable range', () => {
    // Too narrow and the sample cannot be read; too wide and the content column
    // disappears behind it.
    expect(clampPaneWidth(10, 1920)).toBe(PANE_MIN)
    expect(clampPaneWidth(5000, 1920)).toBe(Math.round(1920 * 0.6))
  })

  it('re-clamps a stored width when the window shrinks', () => {
    savePaneWidth(1000)
    // 1000 is fine at 1920 and impossible at 1100.
    expect(loadPaneWidth(1920)).toBe(1000)
    expect(loadPaneWidth(1100)).toBe(Math.round(1100 * 0.6))
  })

  it('falls back to the window share when storage holds nonsense', () => {
    localStorage.setItem('dsh.ui-aqua.themePagePaneWidth', 'wide')
    expect(loadPaneWidth(1200)).toBe(defaultPaneWidth(1200))
  })
})

describe('the page remembers where it was', () => {
  it('opens on 材质 the first time', () => {
    expect(loadPageTab()).toBe('material')
    expect(loadPaneOpen()).toBeNull()
  })

  it('returns to the tab that was on screen', () => {
    savePageTab('hover')
    expect(loadPageTab()).toBe('hover')
  })

  it('returns with the same pane open', () => {
    // Four cards open a pane now, so the id is stored: coming back to the wrong
    // one is a different page than the one that was left.
    savePaneOpen('mesh')
    expect(loadPaneOpen()).toBe('mesh')
    savePaneOpen(null)
    expect(loadPaneOpen()).toBeNull()
  })

  it('ignores a tab name that no longer exists', () => {
    localStorage.setItem('dsh.ui-aqua.themePageTab', 'gallery')
    expect(loadPageTab()).toBe('material')
  })

  it('is wired into the page, not just available', () => {
    expect(page).toContain('loadPageTab')
    expect(page).toContain('loadPaneOpen')
    expect(page).toContain('savePageTab')
    expect(page).toContain('savePaneOpen')
  })
})

describe('the resize column', () => {
  it('is a pointer-capturing separator on the pane edge', () => {
    // Capture keeps the drag alive when the pointer leaves the 14px strip.
    expect(sheet).toContain('setPointerCapture')
    expect(sheet).toContain('releasePointerCapture')
    expect(sheet).toContain('role="separator"')
    // The cursor itself is a stylesheet rule; the source carries the role and the
    // capture, which are the behaviour.
    expect(cssSource).toContain('cursor: col-resize')
  })

  it('persists once on release, not on every frame', () => {
    // A pointermove fires dozens of times a second; writing storage there would be
    // both slow and a source of flicker.
    expect(sheet).toContain('savePaneWidth(width)')
    expect(sheet).not.toContain('savePaneWidth(next)')
  })

  it('sits immediately left of the pane it resizes', () => {
    // It is the pane's own handle, so it belongs against the pane; 12px of empty
    // lane between them read as a second gutter. Being inside the lane, which sits
    // after the content column, is what puts it right of the page's scrollbar.
    expect(cssSource).toContain('.sideHandle {')
    expect(cssSource).toMatch(/right: calc\(var\(--sheet-width, 336px\) \+ 12px\)/)
  })
})
