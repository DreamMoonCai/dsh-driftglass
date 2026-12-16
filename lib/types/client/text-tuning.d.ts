/**
 * Text tuning: the ink palettes, the region weights, and the line rhythm.
 *
 * Everything here answers "how does the prose look", as opposed to
 * {@link ./typography.ts}, which answers "which face and how big". They are kept
 * apart because the mechanisms are unrelated: a face is a host setting, an ink is
 * a token override, and a line rhythm is arithmetic inside a shorthand.
 *
 * The load-bearing fact in this module is that the host publishes its markdown
 * style as three- and four-part `font:` SHORTHANDS:
 *
 *   --dsw-font-markdown-base: 14px / 24px var(--dsw-font-family)
 *   --dsw-font-markdown-h1:   700 21px / 30px var(--dsw-font-family)
 *
 * Because the weight and the line height live INSIDE those shorthands, the
 * per-part tokens (`--dsw-font-markdown-base-font-weight`, `…-line-height`) are
 * defined but never read: overriding them changes nothing. So the only place a
 * weight or a line rhythm can land is the shorthand itself, which is what
 * {@link markdownShorthands} composes. And because the host defines those
 * properties on `body`, not `:root`, writing them on `<html>` is shadowed —
 * the layer writes them on the body element.
 */
import type { EffectScheme } from './effect-tuning.ts';
import { type PressRegion } from './region-tuning.ts';
import { type InkLayer, type InkRole, type LayerInk, type RoleInk } from './ink-tree.ts';
/** Line rhythm: a multiple of the host's own 24px body leading. */
export interface LineHeightSpec {
    min: number;
    max: number;
    step: number;
    /** The host's own leading, i.e. the value that changes nothing. */
    default: number;
}
/**
 * The range the line-spacing knob offers.
 *
 * Expressed as a multiple of 1.5 rather than in pixels on purpose: the host's
 * leading is `24px + font delta`, so a fixed px value would break the moment the
 * size knob moved. 1.5 is the host's ratio at the default size, which makes 1.5
 * here exactly "do nothing".
 */
export declare const LINE_HEIGHT: LineHeightSpec;
/**
 * The panes whose text can be set on its own.
 *
 * The same five the press map draws, and deliberately the same type: one window
 * has one set of panes, and a second list of names is a second thing that drifts.
 */
export type InkRegion = PressRegion;
/** Every region, in the order the map and this page list them. */
export declare const INK_REGIONS: readonly InkRegion[];
/**
 * One region's two weight columns and its three roles.
 *
 * The roles are the same three the ink tree has, and they answer the same question one
 * depth further in: a pane can paint its prose, its hints and its captions differently
 * from its layer, or follow that layer, or take the theme. The layer is what the pane's
 * `inherit` resolves to — see {@link PANE_LAYER} for which layer a pane belongs to.
 */
export interface RegionWeight {
    /** Body weight, or 0 to follow the global one. */
    body: number;
    /** Heading weight, or 0 to follow the global one. */
    heading: number;
    /** The pane's own three inks. */
    roles: Record<InkRole, RoleInk>;
}
/** Nothing overridden: every region follows the global pair and its layer's ink. */
export declare const REGION_WEIGHT_DEFAULTS: RegionWeight;
/** The stops the two columns offer, in order. */
export declare const REGION_WEIGHT_STOPS: readonly number[];
/**
 * Normalise one stored region record.
 *
 * 0 means "follow the global pair" and is the reason this cannot test for
 * truthiness: a stored 0 is a real, meaningful value.
 * @param stored - whatever came out of storage.
 * @returns a record whose fields are 0 or a legal stop.
 */
export declare function normaliseRegionWeight(stored: unknown): RegionWeight;
/** A region's effective weight: its own stop, or the global one when it has none. */
export declare function effectiveWeight(own: number, global: number): number;
/** The substitutions {@link markdownShorthands} needs. */
export interface MarkdownTypeInput {
    /** Body weight. */
    body: number;
    /** Heading weight. */
    heading: number;
    /** Line-height multiple of 1.5. */
    lineHeight: number;
}
/**
 * Compose the host's markdown shorthands with a weight and a line rhythm.
 *
 * Every string below is the host's own shorthand with two edits: the weight is
 * written at the front, and the leading's `calc()` is multiplied by the knob. The
 * sizes and the `var(--dsw-font-family)` tail are copied verbatim, so the family
 * still follows the host (and therefore our own font page).
 *
 * A weight of 0 or a rhythm of 1.5 reproduces the shipped shorthand, which is why
 * the layer can always write these without the page drifting on first launch.
 * @param input - the two weights and the rhythm.
 * @returns the property names and their values.
 */
export declare function markdownShorthands(input: MarkdownTypeInput): Record<string, string>;
/** One independent scope (code or terminal) outside the pane tree. */
export interface ScopeInk {
    /** Weight delta in stops, 0 to keep the host's. */
    weight: number;
    /** Colour on the light board, or '' to keep the host's. */
    light: string;
    /** Colour on the dark board, or '' to keep the host's. */
    dark: string;
    /** Strength delta in percent, 0 to keep the host's. */
    opacity: number;
}
/** The scopes that sit outside the window/panes tree. */
export type ScopeId = 'code' | 'terminal';
/** Every extra scope, in the order the text page lists them. */
export declare const SCOPE_IDS: readonly ScopeId[];
/** The palette ink a scope dims when it has strength but no colour of its own. */
export declare const SCOPE_PALETTE_INK = "var(--dsw-alias-label-primary)";
/** The palette hex a scope colour row seeds from when following stops. */
export declare const SCOPE_PALETTE_HEX: Readonly<Record<'light' | 'dark', string>>;
/** Normalise one stored scope record. */
export declare function normaliseScope(stored: unknown): ScopeInk;
/** One scope's resolved ink, ready to write as custom properties. */
export interface ResolvedScope {
    /** The ink for paint, or '' to keep the host's. */
    ink: string;
    /** The weight delta in stops, 0 to keep the host's. */
    weight: number;
}
/**
 * Resolve one scope's three stored answers into what the stylesheet paints.
 *
 * The strength is folded into the colour the same way a role's is: `color-mix`
 * towards transparent dims the glyphs without dimming the surface behind them,
 * and with no colour of its own the palette ink is what gets dimmed.
 * @param record - the stored scope record.
 * @param scheme - the scheme on screen.
 * @param palette - the palette ink, or the theme's channel colour.
 * @returns the ink and the weight delta.
 */
export declare function resolveScopeInk(record: ScopeInk, scheme: EffectScheme, palette?: string): ResolvedScope;
/** Everything the text page stores. */
export interface TextSettings {
    /** Region weight overrides; 0 follows the global pair. */
    regions: Record<InkRegion, RegionWeight>;
    /** Line rhythm, as a multiple of the host's own 1.5. */
    lineHeight: number;
    /** The code and terminal scopes, outside the pane tree. */
    scopes: Record<ScopeId, ScopeInk>;
    /**
     * The small copy's own family, or '' to follow the body.
     *
     * A STACK, not a role id: the point of this knob is a face the body is not,
     * and the font page's role presets are what the body already offers.
     */
    hintFamily: string;
    /**
     * The ink tree: what the window, the conversation and each rail paint.
     *
     * Separate from `regions` because the two answer different questions. `regions`
     * is per PANE (the header, the composer, the environment card), and this is per
     * LAYER (the window and the three things it holds). A pane's own ink still wins
     * over its layer's, which is why the two tables can coexist without a rule saying
     * which "wins": they are written into different properties and the pane's is
     * nearer the text.
     */
    layers: Record<InkLayer, LayerInk>;
}
/** The shipped text settings: every knob at the value that changes nothing. */
export declare const TEXT_DEFAULTS: TextSettings;
/**
 * Clamp the line-spacing knob onto its own step.
 * @param value - the raw value.
 * @returns a multiple inside the range, snapped to the step.
 */
export declare function clampLineHeight(value: number): number;
