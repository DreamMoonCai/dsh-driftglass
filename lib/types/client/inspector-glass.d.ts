/**
 * Glass theme for the built-in inspector plugin's DevTools (the bottom panel
 * that mounts `iframe[data-inspector-devtools]` for NodeJS diagnostics and its
 * sibling tabs).
 *
 * The panel itself is host DOM and is styled by the stylesheet. Its DevTools
 * iframe renders in a separate document served from the same origin, so the app
 * sheet cannot reach it. This module injects a small sheet into that document
 * (and into every open shadow root inside it) and maps its surface tokens onto
 * the skin's translucent glass, following the app's light/dark scheme with a
 * forced `theme-with-dark-background` class.
 */
/** The DevTools iframe the inspector plugin mounts inside the bottom panel. */
export declare const INSPECTOR_FRAME = "iframe[data-inspector-devtools]";
/** Colours the frame borrows from the live app theme. */
export interface InspectorPalette {
    /** Body ink. */
    primary: string;
    /** One step lighter ink (hints, secondary labels). */
    secondary: string;
    /** Muted ink (placeholders, disabled text). */
    tertiary: string;
    /** Theme accent (links, selected tab, primary icons). */
    accent: string;
    /** Card hairline colour. */
    edge: string;
    /** Scrollbar thumb and its hover state. */
    scrollbar: string;
    scrollbarHover: string;
    /** The theme's card glass colour (the tint cards are filled with). */
    glass: string;
}
/**
 * Read the app's current ink, accent and scrollbar colours from the host
 * tokens the theme layer already writes, so the DevTools frame follows the
 * chosen preset instead of keeping its stock blue and grey.
 */
export declare function readInspectorPalette(): InspectorPalette | undefined;
/**
 * The class rules for the board itself. DevTools paints almost every panel
 * through a shadow root (open mode), and a rule in the outer document cannot
 * reach inside one — so the same rules are adopted into each shadow root, and
 * written without an `html` prefix there.
 */
export declare function inspectorFrameRules(dark: boolean): string;
/** Build the sheet injected into the DevTools document. */
export declare function inspectorSheet(dark: boolean, palette?: InspectorPalette): string;
/** Handle returned by {@link startInspectorGlass}. */
export interface InspectorGlassHandle {
    /** Re-apply the current scheme to every mounted inspector frame. */
    refresh: () => void;
    /** Drop the observer and listeners. */
    dispose: () => void;
}
/**
 * Watch for the inspector plugin's DevTools iframes and theme their documents.
 * @param scheme - the app's resolved scheme.
 * @returns a handle to refresh or dispose.
 */
export declare function startInspectorGlass(scheme: () => 'light' | 'dark'): InspectorGlassHandle;
