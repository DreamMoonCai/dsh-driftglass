/**
 * Theme presets: named bundles of every colour this skin owns.
 *
 * A preset is not a palette. A palette is the ink of the text; a THEME also owns
 * the glass tint, the fluid board, the glow, the fish and the mesh, because "a red
 * theme" that left the water blue would be a red heading on a blue app.
 *
 * The ink pairs below are the ones the old 字色方案 list carried: they were chosen
 * against this skin's glass for contrast, and a theme is now the only place they
 * live. Adding a theme means adding a row to {@link THEME_SEEDS}, which is why the
 * seeds are a flat table with one line per theme rather than five nested objects.
 *
 * The switches are the other half of the design, and they use the same idea as the
 * per-region press. Turning a channel OFF hands it back to whatever was set by hand
 * — preserved, not cleared. Turning it back ON writes the preset's value again.
 */
import type { EffectScheme } from './effect-tuning.ts';
import { type InkRegion } from './text-tuning.ts';
/** A channel a preset can drive. */
export type ThemeChannel = 'ink' | 'inkSecondary' | 'inkTertiary' | 'inkCaption' | 'inkLink' | 'accent' | 'glass' | 'fluid' | 'glow' | 'critters' | 'whale' | 'mesh' | 'scrollbar';
/**
 * The ink channels that the master switch governs.
 *
 * `ink` is the master: the body colour. Everything else in the app that is "text"
 * is a step away from it, and a master that also owned all four steps at once is
 * exactly what made one switch recolour five tokens. The master stays a switch of
 * its own — the body ink — and each step gets its own, so a reader who wants the
 * theme's headings but their own grey captions can say so.
 */
export declare const INK_CHILD_CHANNELS: readonly ["inkSecondary", "inkTertiary", "inkCaption", "inkLink"];
/** One switch on the theme page, with the children its master governs. */
export interface ThemeChannelGroup {
    /** The switch itself. */
    id: ThemeChannel;
    /** Children, each its own switch, shown indented under the master. */
    children: readonly ThemeChannel[];
}
/**
 * Every channel, grouped, in the order the theme page lists them.
 *
 * This is the SUMMARY of every follow decision in the app: each child is one
 * control that also exists beside the colour it paints, and both write the same
 * flag. A channel missing here is a follow button with nowhere to be seen.
 */
export declare const THEME_CHANNEL_GROUPS: readonly ThemeChannelGroup[];
/** Every channel id, master first then its children, in page order. */
export declare const THEME_CHANNELS: readonly ThemeChannel[];
/**
 * Whether a channel is a child of another.
 * @param channel - which channel.
 * @returns its master, or null when it is one.
 */
export declare function masterOf(channel: ThemeChannel): ThemeChannel | null;
/** A colour in both schemes. */
export type Pair = Record<EffectScheme, string>;
/** What one channel holds. */
export interface ChannelValue {
    /** The main colour of this channel. */
    primary: Pair;
    /** Its companion, where the channel has one. */
    accent?: Pair;
}
/** One named theme, fully resolved. */
export interface ThemePreset {
    id: string;
    label: string;
    /** The colour its card is drawn with, per scheme. */
    swatch: Pair;
    /**
     * The theme's anchor hue, in degrees.
     *
     * Exposed because a few surfaces carry the theme as a HUE rather than as one of
     * the eight channels: the hairline and the shadow every card draws under itself
     * are the same navy on every theme unless something states otherwise, and the
     * sample picture on the material page is drawn as an SVG whose stops have to be
     * computed rather than read from a property.
     */
    hue: number;
    channels: Record<ThemeChannel, ChannelValue>;
}
/** Every theme, in the order the page lists them. */
export declare const THEME_PRESETS: readonly ThemePreset[];
/** Every channel on by default: choosing a theme and finding half of it missing
 *  reads as a broken theme. */
export declare const THEME_CHANNEL_DEFAULTS: Record<ThemeChannel, boolean>;
/** Which channels the preset drives, and which panes take its ink. */
export interface ThemeSettings {
    /** The chosen preset, or '' for none (every channel is then off). */
    preset: string;
    /** Which channels the preset drives. */
    channels: Record<ThemeChannel, boolean>;
}
/** Nothing applied, nothing switched on. */
export declare const THEME_DEFAULTS: ThemeSettings;
/**
 * Look one preset up.
 * @param id - the stored id.
 * @returns the preset, or null when the id no longer exists.
 */
export declare function presetOf(id: string): ThemePreset | null;
/**
 * Normalise a stored record.
 *
 * A stored `false` is meaningful and must survive, so the booleans are read with
 * `!== false` rather than with truthiness — the same trap the region records have.
 * @param stored - whatever came out of storage.
 * @returns a record whose preset exists and whose switches are booleans.
 */
export declare function normaliseTheme(stored: unknown): ThemeSettings;
/**
 * Whether a channel is currently painted by the preset.
 *
 * One switch, one colour — including the text steps. The master used to gate its
 * children, which read as a convenience and behaved as a trap: pressing 取消跟随 on
 * the body ink switched the two small sizes off with it, and the pane showed three
 * unfollowed rows from one click. The indentation says where the steps belong; the
 * flag says what each one does, and it does only its own.
 * @param settings - the stored theme settings.
 * @param channel - which channel.
 * @returns true when the preset drives it.
 */
export declare function channelOn(settings: ThemeSettings, channel: ThemeChannel): boolean;
/**
 * The colour a channel paints, or '' when the preset does not drive it.
 * @param settings - the stored theme settings.
 * @param channel - which channel.
 * @param scheme - which scheme is painting.
 * @param accent - true for the channel's companion colour.
 * @returns a #rrggbb colour, or ''.
 */
export declare function channelColour(settings: ThemeSettings, channel: ThemeChannel, scheme: EffectScheme, accent?: boolean): string;
/**
 * The ink the preset gives one pane, or '' when that pane keeps its own.
 * @param settings - the stored theme settings.
 * @param id - which pane.
 * @param scheme - which scheme is painting.
 * @param accent - true for the companion colour.
 * @returns a #rrggbb colour, or ''.
 */
export declare function regionInkOf(settings: ThemeSettings, id: InkRegion, scheme: EffectScheme, accent?: boolean): string;
/**
 * The token overrides one theme's ink produces.
 *
 * One token per channel, and each is its own switch: primary takes the body ink,
 * secondary / tertiary / caption take their own step, and the link takes the
 * accent. That is the whole reason the steps are channels — a single "ink" switch
 * that wrote all five tokens is what made one control recolour the entire page.
 * The brand token is deliberately absent: a brand fill that went orange would
 * recolour every primary button.
 * @param settings - the stored theme settings.
 * @returns the override table, empty when no ink channel is on.
 */
export declare function inkTokens(settings: ThemeSettings): Record<string, Pair>;
/**
 * The anchor hue of the chosen theme, or null when no theme is on.
 * @param settings - the stored theme settings.
 * @returns the hue in degrees.
 */
export declare function hueOf(settings: ThemeSettings): number | null;
/**
 * Rotate one colour's hue, keeping its saturation and lightness.
 *
 * The sample picture on the material page is an SVG: its stops are literals in a
 * data URL, so no custom property can reach them. Rather than pick nine new stops
 * per theme — nine chances to land on a combination nobody looked at — the shipped
 * picture keeps its own lightness and saturation and only slides around the wheel
 * to the theme's hue. The result has the same contrast and the same amount of
 * detail for the blur to eat.
 * @param colour - a `#rrggbb` colour.
 * @param from - the hue it was drawn at, in degrees.
 * @param to - the hue it should sit at, in degrees.
 * @returns the rotated `#rrggbb`, or the input when it is not a hex colour.
 */
export declare function rotateHue(colour: string, from: number, to: number): string;
/**
 * The accent family: every fill the eye reads as "the app's colour".
 *
 * This is the group the reader sees first and the one a theme most needs to own.
 * The host builds all of it from one static blue — `--dsw-static-deepseek-500` and
 * its `-blue-*` neighbours — and this skin had overridden only four of the
 * seventeen tokens that read it, so a crimson theme still had blue file icons, a
 * blue running-status line, a blue selection underlay, a blue toast action and a
 * blue trajectory accent. Listing the whole family here is what makes the switch
 * mean what it says.
 *
 * It is one switch, not seventeen, because these ARE one colour: a send button in a
 * different blue from the primary action beside it would be a bug, not a
 * preference. The tints are the same colour at a low alpha, which is how the host
 * derives them too.
 * @param settings - the stored theme settings.
 * @returns the override table, empty when the accent channel is off.
 */
export declare function accentTokens(settings: ThemeSettings): Record<string, Pair>;
/**
 * The scrollbar's ink.
 *
 * The host renders its own bar from `--dsh-scrollbar-thumb` and
 * `--dsh-scrollbar-thumb-hover`, which the host derives from the `-l1`/`-l2`
 * aliases. Writing all four keeps the window bar, the pane bars and the plugin's
 * own bars in one colour — the alternative was the window following the theme while
 * the plugin's pages kept the shipped ink.
 *
 * One table per scheme, because the host swaps its whole palette on the `body`
 * attribute and a bar written for one board is invisible on the other: the dark
 * theme's ink is pale, so the same colour at 26% reads as a light smear on a dark
 * bar. The caller that wants the current board takes one of the two.
 * @param settings - the stored theme settings.
 * @returns the four values for each scheme, empty when the channel is off.
 */
export declare function scrollbarTokens(settings: ThemeSettings): Record<EffectScheme, Record<string, string>>;
