import type { ReactElement } from 'react';
import type { AquaPageComponentProps } from './page-props.ts';
import type { PressRegion } from './region-tuning.ts';
import { type InkRegion, type ScopeId } from './text-tuning.ts';
import { type InkLayer } from './ink-tree.ts';
/**
 * What a page body can ask the shell to do.
 *
 * The shell owns the pane because the pane is a second COLUMN of the page; a
 * page body renders inside the first column and cannot put a sibling beside
 * itself. A card that has a pane calls `openWhalePane`.
 */
export interface AquaPageActions {
    /** Open the whale pane. */
    openWhalePane: () => void;
    /** Open the critters pane. */
    openCrittersPane: () => void;
    /** Open the grid pane. */
    openMeshPane: () => void;
    /** Open the glow pane. */
    openSpotlightPane: () => void;
    /** Open the window layer's press pair (the whole-window gesture). */
    openPressWindow: () => void;
    /** Open one pane of the window, chosen on the map. */
    openRegionPane: (id: PressRegion) => void;
    /** Open one pane's blur / frost settings (material page's blur map). */
    openBlurPane: (id: PressRegion) => void;
    /** Open a blur layer pane (material page's layer row). */
    openBlurLayerPane: (layer: 'window' | 'session' | 'sidebar' | 'rightbar') => void;
    /** Open the session blur layer pane from the map. */
    openBlurLayerSession: () => void;
    /** Open the backdrop library drawer. */
    openLibrary: () => void;
    /** Open one pane's text settings. */
    openInkPane: (id: InkRegion) => void;
    /** Open the conversation layer's own text settings. */
    openSessionPane: () => void;
    /** Open one ink layer's text settings. */
    openLayerPane: (id: InkLayer) => void;
    /** Open the code or terminal scope's own settings. */
    openScopePane: (id: ScopeId) => void;
}
/**
 * Sidebar icon for the panel list.
 *
 * Drawn inline rather than imported from `@deepseek-ai/dsh-client-ui-primitives`:
 * that package is the host's own and is not a dependency of this one, so an
 * import would resolve in the monorepo and break in a bare `npm i` of the
 * published tarball.
 * @param props - the panel icon props (the rail passes the size it wants).
 * @returns the glyph.
 */
export declare function AquaPanelIcon({ size }: {
    size?: number;
}): ReactElement;
/** Injected face the page needs from the plugin body. */
export type AquaPanelPageInjected = AquaPageComponentProps;
/**
 * Render the theme page.
 * @param props - composed slot props (injected setters + locale + store).
 * @returns the panel page.
 */
export declare function AquaPanelPage(props: AquaPanelPageInjected): ReactElement;
