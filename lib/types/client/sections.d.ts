import type { AquaPageActions } from './panel-page.tsx';
import type { AquaPageComponentProps } from './page-props.ts';
/**
 * Page 1 — glass material.
 *
 * A live sample pane sits on a hard-edged test card and reads the two knobs
 * exactly as the real panes do, so the numbers are never abstract.
 * @param props - the page's injected setters and store.
 * @returns the material page.
 */
export declare function MaterialPage(props: AquaPageComponentProps): import("react/jsx-runtime").JSX.Element;
/**
 * Page 2 — backdrop.
 *
 * The source picker first; then the branch it selects. The wallpaper branch
 * opens with the DSH appearance picker, because which scheme is painting is what
 * decides which customization below applies — and the page then shows THAT
 * scheme's slot only, rather than two blocks side by side where one cannot
 * affect what is on screen.
 *
 * The appearance row writes through the theme service, so the bubble in
 * Settings → Appearance moves with it; it is not a second setting.
 * @param props - the page's injected setters and store.
 * @returns the backdrop page.
 */
export declare function BackgroundPage(props: AquaPageComponentProps & {
    pageActions: AquaPageActions;
}): import("react/jsx-runtime").JSX.Element;
export declare function AmbientPage(props: AquaPageComponentProps & {
    pageActions: AquaPageActions;
}): import("react/jsx-runtime").JSX.Element;
/**
 * Page 4 — hover effects.
 *
 * Same shape as the ambient page: one card per effect, each with its own sample.
 * @param props - the page's injected setters and store.
 * @returns the hover page.
 */
export declare function HoverPage(props: AquaPageComponentProps & {
    pageActions: AquaPageActions;
}): import("react/jsx-runtime").JSX.Element;
