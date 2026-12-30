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
import { type InkRegion, type ScopeId } from './text-tuning.ts';
import type { PressRegion } from './region-tuning.ts';
import type { BlurLayer } from './blur-tuning.ts';
import { type InkLayer } from './ink-tree.ts';
export type PageId = 'material' | 'background' | 'ambient' | 'hover' | 'theme' | 'text';
/** Narrowest the pane may be dragged. Below this the sample stops reading. */
export declare const PANE_MIN = 360;
/** The pane width a first visit opens at, per the window it opens in. */
export declare function defaultPaneWidth(viewport: number): number;
/**
 * Clamp a width into the range the pane may occupy.
 *
 * The lower bound is absolute (a narrow pane cannot show the sample), the upper
 * one is a share of the window so the content column never disappears entirely.
 * @param width - the width to clamp.
 * @param viewport - the window width.
 * @returns the clamped width.
 */
export declare function clampPaneWidth(width: number, viewport: number): number;
/**
 * The pane width to open with: the user's, or the window's share.
 * @param viewport - the window width.
 * @returns the width, in px.
 */
export declare function loadPaneWidth(viewport: number): number;
/** Persist a dragged width. */
export declare function savePaneWidth(width: number): void;
/** Which pane the page can show: the whale, or one of the three effects. */
export type PaneId = 'whale' | 'critters' | 'mesh' | 'spotlight' | 'press' | 'pressWindow' | 'sidebar' | 'rightbar' | 'composer' | 'header' | 'env' | 'dialog' | 'viewer' | 'library' | 'session' | `layer:${InkLayer}` | `ink:${InkRegion}` | `scope:${ScopeId}` | `blur:${PressRegion}` | `blurLayer:${BlurLayer}`;
/**
 * The pane that was open when the page was last visited.
 *
 * Stored as the pane ID rather than a boolean, because four cards now open a
 * pane and coming back to the wrong one is a different page than the one left.
 * @returns the pane id, or null when none was open.
 */
export declare function loadPaneOpen(): PaneId | null;
/** Persist which pane is open. */
export declare function savePaneOpen(pane: PaneId | null): void;
/** The tab to open on: the last one visited, or 材质 on a first visit. */
export declare function loadPageTab(): PageId;
/** Persist the tab on screen. */
export declare function savePageTab(tab: PageId): void;
