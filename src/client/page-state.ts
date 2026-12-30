/**
 * Persisted state for the theme page.
 *
 * The page used to keep its tab and its pane in plain `useState`, which meant
 * every visit started over: switch to 环境装饰, open the whale pane, leave for
 * another page in the rail, come back — and the tab was back on 材质 with the pane
 * closed. The host's own right sidebar does not behave that way, so these three
 * facts live in `localStorage` now.
 *
 * The pane's WIDTH is a fourth fact, and the one with real arithmetic: a first
 * visit should open at a share of the window the way the host's workbench does,
 * and a width the user dragged is theirs until they change it again.
 */

/** Tabs the page can show; kept in step with `panel-page.tsx`'s PAGES table. */
import { INK_REGIONS, SCOPE_IDS, type InkRegion, type ScopeId } from './text-tuning.ts'
import type { PressRegion } from './region-tuning.ts'
import type { BlurLayer } from './blur-tuning.ts'
import { INK_LAYER_IDS, type InkLayer } from './ink-tree.ts'

export type PageId = 'material' | 'background' | 'ambient' | 'hover' | 'theme' | 'text'

/** The four storage keys. */
const KEY_TAB = 'dsh.ui-aqua.themePageTab'
const KEY_PANE = 'dsh.ui-aqua.themePagePane'
const KEY_WIDTH = 'dsh.ui-aqua.themePagePaneWidth'

/** Narrowest the pane may be dragged. Below this the sample stops reading. */
export const PANE_MIN = 360

/** Widest the pane may be dragged, as a share of the viewport. */
const PANE_MAX_RATIO = 0.6

/** The share of the viewport a first visit opens at, like the host's workbench. */
const PANE_DEFAULT_RATIO = 0.33

/** Read a value, tolerating a storage failure (private mode, quota). */
function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** Persist a value, ignoring a storage failure. */
function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* in-memory state still applies */
  }
}

/** The pane width a first visit opens at, per the window it opens in. */
export function defaultPaneWidth(viewport: number): number {
  return clampPaneWidth(Math.round(viewport * PANE_DEFAULT_RATIO), viewport)
}

/**
 * Clamp a width into the range the pane may occupy.
 *
 * The lower bound is absolute (a narrow pane cannot show the sample), the upper
 * one is a share of the window so the content column never disappears entirely.
 * @param width - the width to clamp.
 * @param viewport - the window width.
 * @returns the clamped width.
 */
export function clampPaneWidth(width: number, viewport: number): number {
  const max = Math.max(PANE_MIN + 40, Math.round(viewport * PANE_MAX_RATIO))
  if (!Number.isFinite(width)) return Math.min(max, PANE_MIN)
  return Math.min(max, Math.max(PANE_MIN, Math.round(width)))
}

/**
 * The pane width to open with: the user's, or the window's share.
 * @param viewport - the window width.
 * @returns the width, in px.
 */
export function loadPaneWidth(viewport: number): number {
  const raw = read(KEY_WIDTH)
  if (raw === null) return defaultPaneWidth(viewport)
  const parsed = Number.parseInt(raw, 10)
  return Number.isNaN(parsed) ? defaultPaneWidth(viewport) : clampPaneWidth(parsed, viewport)
}

/** Persist a dragged width. */
export function savePaneWidth(width: number): void {
  write(KEY_WIDTH, String(Math.round(width)))
}

/** Which pane the page can show: the whale, or one of the three effects. */
export type PaneId =
  | 'whale' | 'critters' | 'mesh' | 'spotlight' | 'press'
  // The window layer's own press pair, opened from the press card's pane button:
  // the map below tunes each pane, this tunes the whole-window gesture.
  | 'pressWindow'
  // The map's five regions. Each is its own pane, so a row of text does not have
  // to name which pane of the window it means.
  | 'sidebar' | 'rightbar' | 'composer' | 'header' | 'env'
  // The glass sheets: their own panes, so a plate can be given a gentler gesture
  // than the column beside it without moving that column.
  | 'dialog' | 'viewer'
  // The backdrop library: not a region of the window, but it is shown in the same
  // rail and has to remember being open the same way.
  | 'library'
  // The conversation layer, which contains three of the panes rather than being one.
  | 'session'
  // The four ink layers: the window, the conversation and the two rails. Namespaced
  // because a layer and a press region can share a name (`sidebar` is both a rail and
  // a pane), and two panes keyed the same id would open together.
  | `layer:${InkLayer}`
  // One per pane of the window: the text page opens a pane's ink settings the same
  // way the press page opens its tilt settings.
  | `ink:${InkRegion}`
  // The code and terminal scopes, outside the window tree.
  | `scope:${ScopeId}`
  // Per-region blur panes and the four blur layers (window + three inner).
  | `blur:${PressRegion}`
  | `blurLayer:${BlurLayer}`

/**
 * The pane that was open when the page was last visited.
 *
 * Stored as the pane ID rather than a boolean, because four cards now open a
 * pane and coming back to the wrong one is a different page than the one left.
 * @returns the pane id, or null when none was open.
 */
export function loadPaneOpen(): PaneId | null {
  const raw = read(KEY_PANE)
  const known: readonly string[] = [
    'whale', 'critters', 'mesh', 'spotlight', 'press',
    'pressWindow',
    'sidebar', 'rightbar', 'composer', 'header', 'env', 'dialog', 'viewer',
    'library', 'session',
    ...INK_LAYER_IDS.map(id => `layer:${id}`),
    'window',
    ...INK_REGIONS.map(id => `ink:${id}`),
    ...SCOPE_IDS.map(id => `scope:${id}`),
    ...['sidebar', 'rightbar', 'composer', 'header', 'env', 'dialog', 'viewer'].map(id => `blur:${id}`),
    ...['window', 'session', 'sidebar', 'rightbar'].map(id => `blurLayer:${id}`),
  ]
  return raw !== null && known.includes(raw) ? (raw as PaneId) : null
}

/** Persist which pane is open. */
export function savePaneOpen(pane: PaneId | null): void {
  write(KEY_PANE, pane ?? 'closed')
}

/** The tab to open on: the last one visited, or 材质 on a first visit. */
export function loadPageTab(): PageId {
  const raw = read(KEY_TAB)
  const known: readonly string[] = ['material', 'background', 'ambient', 'hover', 'theme', 'text']
  return raw !== null && known.includes(raw) ? (raw as PageId) : 'material'
}

/** Persist the tab on screen. */
export function savePageTab(tab: PageId): void {
  write(KEY_TAB, tab)
}
