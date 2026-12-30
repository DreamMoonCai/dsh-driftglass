/**
 * Aqua theme layer: one toggleable visual skin over the whole Web surface.
 * Everything this layer owns is an effect — token overrides ride the theme
 * service's override stack, the CSS hooks ride a `data-dsh-aqua` attribute on
 * <html> (the stylesheet only applies under it), the ambient scene and page
 * fades are mounted/removed with the layer — so switching the flag off (or
 * unloading the plugin) restores the stock UI exactly: no residue, no reload.
 *
 * The enable flag persists in localStorage: a client-only visual preference
 * (like the selected-session key), written and read by this plugin alone.
 */
import type { Context } from '@deepseek-ai/cordis';
import type { ThemeTokenOverrides } from '@deepseek-ai/dsh-client-ui-theme/client';
import { type MediaEntry, type MediaKind, type MediaLibrary } from './media-library.ts';
import type { ColourMode, EffectId, EffectScheme, EffectTuning } from './effect-tuning.ts';
import { type BlurLayer, type BlurLayerMode, type BlurLayerTuning, type BlurMode, type BlurRegion, type BlurTuning } from './blur-tuning.ts';
import { type PressRegion, type RegionMode, type RegionTuning } from './region-tuning.ts';
import { type FontRole, type ImportedFont, type TypographyTuning, type WeightRole } from './typography.ts';
import { type ThemeChannel, type ThemeSettings } from './theme-preset.ts';
import { type InkRegion, type RegionWeight, type ScopeId, type ScopeInk, type TextSettings } from './text-tuning.ts';
import { type InkLayer, type InkMode, type InkRole } from './ink-tree.ts';
/** html attribute selecting the Aqua layer: CSS hooks and ambient effects. */
export declare const AQUA_ATTRIBUTE = "data-dsh-aqua";
/** localStorage key carrying the layer enable flag. */
export declare const AQUA_ENABLED_KEY = "dsh.ui-aqua.enabled";
/** Default state when nothing is stored yet: on. */
export declare const DEFAULT_ENABLED = true;
/**
 * Alias-token override layer: the deep-sea palette. Every value is a
 * `{ light, dark }` pair so the layer stays legible when the user switches
 * the Appearance preference — dark is deep-sea navy, light is cool white-blue.
 */
export declare const AQUA_TOKEN_OVERRIDES: ThemeTokenOverrides;
/** Color scheme a wallpaper slot belongs to. */
export type AquaScheme = 'light' | 'dark';
/**
 * Which backdrop paints.
 *
 * `image` and `video` are separate modes rather than one `wallpaper`: a picture
 * already chosen should not switch to the film branch because a film was picked
 * later, and the library only has to list the kind the reader asked for.
 */
export type BackdropSource = 'fluid' | 'image' | 'video';
/** One scheme's wallpaper: the media plus its tuning knobs. */
export interface AquaWallpaperSettings {
    /** Image data URL, `idb:<id>` / `fsa:<name>` video marker, or '' (unset). */
    image: string;
    /** Wallpaper blur radius, px. */
    blur: number;
    /** Wallpaper frost veil, 0-100. */
    frost: number;
    /** Video wallpaper blur radius, px (0 = crisp, 40 = heavy acrylic). */
    videoBlur: number;
    /** Video wallpaper brightness, 0-100 (100 = fully lit, 0 = deepest dim). */
    videoBrightness: number;
}
/** Tunable layer knobs, persisted independently of the enable flag. */
export interface AquaSettings {
    /**
     * Popup / submenu surface opacity, 0-100, 60 = the shipped look; lower is clearer.
     *
     * Independent of the card frost: popups float over dense content and need their
     * own fill strength, so one knob drives `--dsh-aqua-menu-opacity`.
     */
    menuOpacity: number;
    /**
     * Fluid hue, degrees (0-360), one value per scheme.
     *
     * The light and dark boards are not the same photograph: a hue that reads as
     * deep water on the dark canvas turns into a pale wash on the light one. They
     * used to share one number, so tuning one moved the other; each scheme keeps
     * its own now, exactly like the brightness and the wallpapers.
     */
    fluidHue: Record<AquaScheme, number>;
    /** Fluid depth, 0-100, one value per scheme (0 = deep saturated, 100 = pale). */
    fluidDepth: Record<AquaScheme, number>;
    /**
     * Background brightness, 0-100, one value per scheme AND per backdrop source
     * (0 = pure black, 50 = transparent, 100 = pure white).
     *
     * It used to be a single number driving one knob that flipped its half-range
     * with the resolved scheme, which meant tuning light also moved dark. The two
     * schemes are tuned against different boards, so they keep separate values now
     * and each knob only offers the half that makes sense for its scheme.
     *
     * The source is the third axis because the three backdrops are three different
     * pictures: a dim that reads well over the fluid board flattens a photograph, and
     * a bright wash that helps a pale image blows the water out. One shared number
     * meant tuning one source silently retuned the other two.
     */
    bgBrightness: Record<BackdropSource, Record<AquaScheme, number>>;
    /** Backdrop source: the living fluid board or a custom wallpaper. */
    background: BackdropSource;
    /** Per-scheme wallpapers: light mode draws one, dark mode the other. */
    wallpapers: Record<AquaScheme, AquaWallpaperSettings>;
    /** Particle whale in the chat area center (the harness hero fish). */
    whale: boolean;
    /**
     * Whale ink: follow the resolved scheme, or the two colours below.
     *
     * The engine has always picked its own ink per scheme — near-white on the
     * dark board, gray on the light one — because the same colour cannot read on
     * both. That stays the default; \`custom\` is for the case the scheme ink
     * cannot serve, and it keeps one colour per scheme for the same reason.
     */
    whaleInk: 'scheme' | 'custom';
    /** Custom whale ink on the light board, a \`#rrggbb\` string. */
    whaleInkLight: string;
    /** Custom whale ink on the dark board, a \`#rrggbb\` string. */
    whaleInkDark: string;
    /** Ambient marine life (fish / bubbles / plankton). */
    critters: boolean;
    /** Interactive mesh (the site's dot-grid with pointer repel). */
    mesh: boolean;
    /** Cursor spotlight glow that follows the pointer over the glass panes. */
    spotlight: boolean;
    /** Hover press-down: the pane under the cursor sinks a touch (tactile depth). */
    press: boolean;
    /**
     * Keep the text crisp while a pane is pressed — the answer every pane follows.
     *
     * The transcript carries a 1px halo (a shadow with a 1px blur radius) so the prose
     * stays legible over a wallpaper. That halo has to be re-rasterised whenever the
     * layer under it is transformed, and a rotated layer samples it at a different rate
     * than it was drawn at, which is the fuzz a reader sees the instant the pointer lands
     * on a pane.
     *
     * This is the DEFAULT, not the whole answer: each pane's own card offers 跟随全局,
     * 保持清晰 and 保持光晕, so a rail of icon-sized labels can keep its halo while a
     * column of prose drops it. The switch lives here because 跟随全局 has to follow
     * something.
     */
    pressStill: boolean;
    /** Still time in ms before a resting hover lets go of the press. */
    pressStillMs: number;
    /** Page edge fade: a 13px frosted strip at the top and bottom of the app. */
    edgeFade: boolean;
    /**
     * Soft white rim around the fish on a photo / film wallpaper.
     *
     * A `drop-shadow` filter is a per-frame paint cost on every fish, so it is off
     * by default and only switched on when the page carries it.
     */
    fishGlow: boolean;
    /**
     * Liquid glass selected capsule: the active tab, sidebar row and segmented
     * control get a clear glass droplet with a flowing rim instead of a flat fill.
     */
    liquid: boolean;
    /**
     * Per-effect colour, size and density, one set per scheme.
     *
     * Every decoration answers the same three questions and every one is tuned
     * against a different board per scheme, so the shape is shared and the values
     * are not. `EFFECT_DEFAULTS` holds the shipped values.
     */
    tuning: Record<EffectId, EffectTuning>;
    /**
     * Per-region hover press, one record per pane.
     *
     * The panes differ in size and in how much room they have to move, so one tip
     * angle cannot mean the same thing on all of them. A region either inherits the
     * global pair, falls back to the shipped preset, or carries its own numbers.
     */
    regions: Record<PressRegion, RegionTuning>;
    /**
     * Per-layer and per-region glass blur / frost.
     *
     * The window layer owns the three glass numbers (blur, frost, brightness) as
     * its custom triple; a layer or a pane can carry its own triple instead, or
     * follow the layer above it.
     */
    blurLayers: Record<BlurLayer, BlurLayerTuning>;
    blurRegions: Record<BlurRegion, BlurTuning>;
    /**
     * Font family choice per role: a preset id, or `imported:<fontId>`.
     *
     * The resulting STACK goes to the host (`setFontFamily`), so 设置 → 外观 and
     * this page edit one value. The id is kept here because the host only stores
     * the stack, and a stack cannot say which preset produced it.
     */
    fonts: Record<FontRole, string>;
    /** Weights and the explanatory-text channel, per scheme. None of it has a host
     * equivalent, so it lands as custom properties the skin reads. */
    typography: TypographyTuning;
    /** The ink palettes, the per-region weights and the line rhythm. */
    text: TextSettings;
    /** The chosen theme preset, and which channels it drives. */
    theme: ThemeSettings;
}
/**
 * Owns the Aqua layer lifecycle: reads the durable enable flag, and applies /
 * retracts every layer on change. Cross-tab flips arrive through the storage
 * event; every subscription and mounted effect are released when the plugin
 * fiber is disposed.
 */
export declare class AquaLayer {
    private enabled;
    private settings;
    /** Resolved palette scheme: dark = the brightness knob darkens, light = it brightens. */
    private dark;
    private tokenDisposers;
    private mainFluid;
    private interactionDisposer;
    private themeListener;
    private roleDisposer;
    private seamDisposer;
    private spotlightDisposer;
    private titleTipDisposer;
    private contextMenuDisposer;
    private inspectorGlass;
    private whaleHandle;
    private meshHandle;
    /** Object URL of the current large-video wallpaper (revoked on replace). */
    private videoObjectUrl;
    /** IndexedDB id backing the current object URL (guards against reloads). */
    private videoBlobId;
    /** Only the most recent asynchronous video load may update the element. */
    private videoLoadId;
    /** Object URL of the current library picture (revoked on replace). */
    private imageObjectUrl;
    /** Only the most recent asynchronous picture read may update the element. */
    private imageLoadId;
    /** The backdrop library, mirrored here so the page reads one record. */
    private library;
    private readonly listeners;
    private readonly ctx;
    /**
     * @param ctx - owning client context.
     */
    constructor(ctx: Context);
    /** Current enable state (the settings row mirrors this). */
    getEnabled(): boolean;
    /** Notify the settings row when another window changes persisted state. */
    subscribe(listener: () => void): () => void;
    /** Tell the page its store is stale. */
    private notify;
    /** Current knob values (the settings row mirrors these). */
    getSettings(): AquaSettings;
    /**
     * The DSH appearance preference the theme service holds.
     * @returns `light`, `dark`, or `system`.
     */
    getPreference(): 'light' | 'dark' | 'system';
    /**
     * Switch the DSH appearance preference. This is the theme service's own
     * write entry, so the bubble in Settings → Appearance follows immediately.
     * @param value - `light`, `dark`, or `system`.
     */
    setPreference(value: 'light' | 'dark' | 'system'): void;
    /** Whether the resolved palette is dark (the brightness knob darkens). */
    getDark(): boolean;
    /** Resolved scheme from the theme service (falls back to the body attribute). */
    private resolveScheme;
    /** The scheme whose wallpaper is on screen (and the setters' default). */
    private scheme;
    /** Effective backdrop: a scheme without a wallpaper falls back to fluid. */
    private backdrop;
    /** Rewrite one scheme's wallpaper slot and persist it. */
    private patchWallpaper;
    /** Rewrite one wallpaper knob for a scheme (clamped) and re-apply. */
    private patchWallpaperKnob;
    /** Re-read every knob from localStorage into memory. */
    private reloadSettings;
    /** Flip the layer: persist, then apply or retract every owned effect. */
    setEnabled(value: boolean): void;
    /** Set the popup / submenu surface opacity (0-100, default 60). */
    setMenuOpacity(value: number): void;
    /**
     * Set one scheme's fluid hue (degrees).
     * @param value - the hue, clamped to 0-360.
     * @param scheme - whose slot to write; defaults to the painting scheme.
     */
    setFluidHue(value: number, scheme?: AquaScheme): void;
    /**
     * Set one scheme's fluid depth (0-100: deep ↔ pale).
     * @param value - the depth, clamped to 0-100.
     * @param scheme - whose slot to write; defaults to the painting scheme.
     */
    setFluidDepth(value: number, scheme?: AquaScheme): void;
    /**
     * Set one scheme's background brightness (0-100: 0 = pure black,
     * 50 = transparent, 100 = pure white).
     *
     * Each scheme keeps its own value: the two boards are lit differently, so a
     * number tuned in one is wrong in the other. The default reads the painter's
     * scheme, which is what a single-knob caller wants.
     * @param value - the brightness, clamped to 0-100.
     * @param scheme - whose slot to write.
     */
    setBgBrightness(value: number, scheme?: AquaScheme, source?: BackdropSource): void;
    /** Set the backdrop source (fluid board or custom wallpaper). */
    setBackground(value: BackdropSource): void;
    /** Replace one scheme's wallpaper: an image data URL, an `idb:<id>` blob
     *  marker, or an `fsa:<name>` remembered file ('' clears the slot, which
     *  falls back to the fluid backdrop for that scheme). */
    setWallpaper(value: string, scheme?: AquaScheme): void;
    /** Set the particle-whale flag (chat-area center decoration). */
    setWhale(value: boolean): void;
    /**
     * Set the whale ink mode.
     * @param value - `scheme` (follow light/dark) or `custom` (the two colours).
     */
    setWhaleInk(value: 'scheme' | 'custom'): void;
    /**
     * Set one scheme's custom whale ink.
     * @param value - a `#rrggbb` colour; anything else is ignored, because it is
     *   written straight into a canvas fill.
     * @param scheme - which scheme's slot to write.
     */
    setWhaleInkColour(value: string, scheme: AquaScheme): void;
    /**
     * Set how one effect picks its colour.
     * @param id - which effect.
     * @param mode - `scheme` for the theme ink, `custom` for the colours below.
     */
    setEffectMode(id: EffectId, mode: ColourMode): void;
    /**
     * Set one scheme's custom colour for an effect.
     * @param id - which effect.
     * @param value - a `#rrggbb` colour; anything else is ignored, because it is
     *   written straight into a canvas fill or a CSS colour.
     * @param scheme - which scheme's slot to write.
     */
    setEffectColour(id: EffectId, value: string, scheme: EffectScheme): void;
    /**
     * Set one scheme's size multiplier for an effect.
     * @param id - which effect.
     * @param value - the multiplier; clamped to the effect's range.
     * @param scheme - which scheme's slot to write.
     */
    setEffectScale(id: EffectId, value: number, scheme: EffectScheme): void;
    /**
     * Set one scheme's density multiplier for an effect.
     * @param id - which effect.
     * @param value - the multiplier; clamped to the effect's range.
     * @param scheme - which scheme's slot to write.
     */
    setEffectDensity(id: EffectId, value: number, scheme: EffectScheme): void;
    /**
     * Set one region's source: the global pair, the shipped preset, or its own.
     * @param id - which pane.
     * @param mode - where its numbers come from.
     */
    setRegionMode(id: PressRegion, mode: RegionMode): void;
    /**
     * Switch one region's press on or off.
     *
     * Its glow is a separate feature with its own switch, so this one only governs
     * the tilt on that pane.
     * @param id - which pane.
     * @param value - whether it takes the press.
     */
    setRegionEnabled(id: PressRegion, value: boolean): void;
    /**
     * Set one region's own tip, per scheme.
     * @param id - which pane.
     * @param value - degrees.
     * @param scheme - which scheme's slot to write.
     */
    setRegionAngle(id: PressRegion, value: number, scheme: EffectScheme): void;
    /**
     * Set one region's own strength, per scheme.
     * @param id - which pane.
     * @param value - share of the gesture.
     * @param scheme - which scheme's slot to write.
     */
    setRegionStrength(id: PressRegion, value: number, scheme: EffectScheme): void;
    /** Change where one pane's blur and frost come from. */
    setBlurRegionMode(id: BlurRegion, mode: BlurMode): void;
    /** Set one pane's own blur radius, per scheme, px. */
    setBlurRegionBlur(id: BlurRegion, value: number, scheme: EffectScheme): void;
    /** Set one pane's own frost percent, per scheme. */
    setBlurRegionFrost(id: BlurRegion, value: number, scheme: EffectScheme): void;
    /** Set one pane's own glass brightness, per scheme, -100..100. */
    setBlurRegionBrightness(id: BlurRegion, value: number, scheme: EffectScheme): void;
    /** Change where one layer's blur and frost come from. */
    setBlurLayerMode(layer: BlurLayer, mode: BlurLayerMode): void;
    /** Set one layer's own blur radius, per scheme, px. */
    setBlurLayerBlur(layer: BlurLayer, value: number, scheme: EffectScheme): void;
    /** Set one layer's own frost percent, per scheme. */
    setBlurLayerFrost(layer: BlurLayer, value: number, scheme: EffectScheme): void;
    /** Set one layer's own glass brightness, per scheme, -100..100. */
    setBlurLayerBrightness(layer: BlurLayer, value: number, scheme: EffectScheme): void;
    /**
     * Pick one role's font family.
     *
     * A preset resolves to its stack and an imported font to its own family; the
     * stack goes to the host, so 设置 → 外观 shows the same list this page does.
     * The id is kept because a stack cannot say which preset produced it.
     * @param role - which role.
     * @param pick - preset id, or `imported:<fontId>`.
     * @param imported - the imported fonts, so an id can be resolved to a family.
     */
    setFontPick(role: FontRole, pick: string, imported: readonly ImportedFont[]): void;
    /**
     * Set one scheme's weight for a channel.
     * @param role - which channel.
     * @param value - the weight, snapped to the channel's step.
     * @param scheme - which scheme's slot to write.
     */
    setWeight(role: WeightRole, value: number, scheme: EffectScheme): void;
    /**
     * Set one scheme's opacity for the explanatory text.
     * @param value - percent.
     * @param scheme - which scheme's slot to write.
     */
    setHintOpacity(value: number, scheme: EffectScheme): void;
    /**
     * Set one region's own weight column, or 0 to follow the global one.
     * @param id - which region.
     * @param column - which column.
     * @param value - a weight stop, or 0.
     */
    setRegionWeight(id: InkRegion, column: Exclude<keyof RegionWeight, 'ink'>, value: number): void;
    /**
     * Give the small copy its own family, or hand it back to the body.
     * @param value - a font-family stack, or '' to follow the body.
     */
    setHintFamily(value: string): void;
    /**
     * Choose where one role of one pane takes its ink.
     * @param id - which pane.
     * @param role - which text role.
     * @param mode - the source.
     */
    setRegionInkMode(id: InkRegion, role: InkRole, mode: InkMode): void;
    /**
     * Give one role of one pane its own face, weight, size and strength.
     *
     * The same four answers a layer's card offers, one depth in. Writing any of them makes
     * the source 自定义, for the same reason a colour write does: a face stored under
     * 跟随上层 is a value nothing reads.
     * @param id - which pane.
     * @param role - which text role.
     * @param family - a font-family stack, or '' for the palette's.
     * @param weight - a stop DELTA from WEIGHT_DELTAS, or 0 to keep the host's.
     * @param size - a px DELTA from SIZE_DELTAS, or 0 to keep the host's.
     * @param opacity - a strength DELTA from OPACITY_DELTAS, or 0 for full ink.
     */
    setRegionInkFace(id: InkRegion, role: InkRole, family: string, weight: number, size: number, opacity: number, leading: number): void;
    /**
     * Give one role of one pane a colour of its own.
     *
     * Writing a colour is also how the source becomes 自定义: a colour stored under any
     * other source is a value nothing reads.
     * @param id - which pane.
     * @param role - which text role.
     * @param value - a #rrggbb colour.
     * @param scheme - whose slot to write.
     */
    setRegionInkColour(id: InkRegion, role: InkRole, value: string, scheme: EffectScheme): void;
    /** Store one pane's ink record and repaint the inks. */
    private commitRegionInk;
    /**
     * Choose where one role of one layer takes its ink.
     * @param layer - which layer.
     * @param role - which text role.
     * @param mode - the source.
     */
    setLayerInkMode(layer: InkLayer, role: InkRole, mode: InkMode): void;
    /**
     * Give one role of one layer a colour of its own.
     *
     * Writing a colour is also how the source becomes 自定义: leaving the source alone
     * would store a colour nothing reads.
     * @param layer - which layer.
     * @param role - which text role.
     * @param value - a #rrggbb colour.
     * @param scheme - whose slot to write.
     */
    setLayerInkColour(layer: InkLayer, role: InkRole, value: string, scheme: EffectScheme): void;
    /**
     * Give one role of one layer its own face and weight.
     *
     * One call for both: they are one decision ("this role is set differently"), and
     * splitting them would let a stored face pair with a weight that was never meant for
     * it. Writing either is also what makes the source 自定义.
     * @param layer - which layer.
     * @param role - which text role.
     * @param family - a font stack, or '' for the palette's.
     * @param weight - a weight stop, or 0 for the palette's.
     * @param size - a size in px, or 0 for the palette's.
     */
    setLayerInkFace(layer: InkLayer, role: InkRole, family: string, weight: number, size: number, opacity: number, leading: number): void;
    /** Store the ink tree and repaint it. */
    private commitLayers;
    /**
     * Set the line rhythm.
     * @param value - a multiple of the host's own 1.5.
     */
    setLineHeight(value: number): void;
    /**
     * Write one scope's (code or terminal) answers, and repaint.
     *
     * The face and the size ride the host theme (it owns those two), so only the
     * weight, colour and strength are stored here. A changed answer goes through
     * the same write path every other knob uses: store, then stamp.
     * @param id - which scope.
     * @param patch - the fields to change.
     */
    setScopeInk(id: ScopeId, patch: Partial<ScopeInk>): void;
    /** The current library, for the page to render. */
    getLibrary(): MediaLibrary;
    /**
     * Import one file into the library and return its entry.
     *
     * The bytes go to IndexedDB and the name to the list; a file whose bytes cannot
     * be stored is not added at all, because an entry with no bytes resolves to
     * nothing and reads as a broken wallpaper.
     * @param file - the picture or film.
     * @param kind - which list to put it in.
     * @returns the new entry, or null when the write failed.
     */
    addMedia(file: File, kind: MediaKind): Promise<MediaEntry | null>;
    /**
     * Drop one entry, its bytes, and every slot pointing at it.
     *
     * Dropping the slots is the half that matters: a marker left behind resolves to
     * nothing, so the page falls back to the fluid board with no way to tell why. A
     * slot that pointed at the deleted entry goes back to the fluid backdrop, which is
     * what the library page shows next to the empty list.
     * @param id - the entry id.
     */
    removeMedia(id: string): Promise<void>;
    /** Load the stored library and collect the pre-library picture, once. */
    private loadLibrary;
    /**
     * Choose the theme preset, or drop to none.
     * @param id - a preset id, or '' for no theme.
     */
    setThemePreset(id: string): void;
    /**
     * Switch one of the preset's channels on or off.
     *
     * Off does not clear anything: the manual value the reader set stays where it
     * was, which is what makes switching back restore their colours rather than the
     * shipped ones.
     * @param channel - which channel.
     * @param value - whether the preset drives it.
     */
    setThemeChannel(channel: ThemeChannel, value: boolean): void;
    /**
     * Push the preset onto the page.
     *
     * Three places, because the channels do not all land in the same one: the ink is
     * a token layer, the glass tint and the fluid are custom properties the sheet
     * reads, and the glow and the critters are the effect properties the controllers
     * already consult. Writing the tokens again re-registers the override stack,
     * which is what ranks the preset above the skin's own table.
     */
    private applyTheme;
    /** The channel colours the sheet and the controllers read. */
    private applyThemeColours;
    /**
     * Store one region's press and push it onto the page.
     * @param id - which pane.
     * @param value - the whole record, already merged.
     */
    private commitRegion;
    /** Store one layer's blur / frost and re-resolve the per-region properties. */
    private commitBlurLayer;
    /** Store one region's blur / frost and re-resolve the per-region properties. */
    private commitBlurRegion;
    /**
     * Resolve every region's blur and frost for the active scheme and write them as
     * custom properties. The stylesheet reads these per region through
     * `--dsh-aqua-blur-<id>` / `--dsh-aqua-frost-<id>`.
     */
    private applyBlurTuning;
    /** The glass-brightness multiplier for one signed value; 1 at 0. */
    private brightFactorOf;
    /**
     * Store one effect's tuning and push it onto the page.
     * @param id - which effect.
     * @param value - the whole record, already merged.
     */
    private commitTuning;
    /** Set the ambient marine-life flag (fish / bubbles / plankton). */
    setCritters(value: boolean): void;
    /** Set the interactive-mesh flag (dot-grid decoration). */
    setMesh(value: boolean): void;
    /** Set the cursor-spotlight flag (pointer-tracking glass glow). */
    setSpotlight(value: boolean): void;
    /** Set the hover-press flag (pane sinks a touch under the cursor). */
    /** Set the still-cancel flag: a resting hover lets go of the press. */
    setPressStill(value: boolean): void;
    /** Set the still time, ms: how long a hover may rest before the press lets go. */
    setPressStillMs(value: number): void;
    setPress(value: boolean): void;
    /** Set the page-edge-fade flag. */
    setEdgeFade(value: boolean): void;
    /** Set the fish rim-glow flag (off keeps the drop-shadow filter off). */
    setFishGlow(value: boolean): void;
    /** Set the liquid selected-capsule flag. */
    setLiquid(value: boolean): void;
    /** Set a scheme's wallpaper blur radius (px). */
    setWallpaperBlur(value: number, scheme?: AquaScheme): void;
    /** Set a scheme's wallpaper frost veil (0-100). */
    setWallpaperFrost(value: number, scheme?: AquaScheme): void;
    /** Set a scheme's video wallpaper blur radius (px). */
    setVideoBlur(value: number, scheme?: AquaScheme): void;
    /** Set a scheme's video wallpaper brightness (0-100, 100 = fully lit). */
    setVideoBrightness(value: number, scheme?: AquaScheme): void;
    private sync;
    /** Write the knob-driven CSS variables and mode attributes onto <html>. */
    private applySettings;
    /**
     * The host's live font sizes, role by role.
     *
     * Read from the theme service rather than stored here: the host owns them, DSH
     * 设置 → 外观 edits the same values, and a second copy would drift the first time
     * somebody used that page.
     * @returns integer px sizes.
     */
    getFontSizes(): Record<FontRole, number>;
    /**
     * Change one role's size through the host.
     *
     * The host validates the value itself — an out-of-range or fractional number
     * throws — so it is clamped here first rather than handed over to be rejected.
     * @param role - which role.
     * @param px - the wanted size.
     */
    setFontSize(role: FontRole, px: number): void;
    /**
     * Whether an in-flight picture read is still the one that should paint.
     *
     * Same guard the video path has, for the same reason: two quick picks race, and
     * the loser must not overwrite the winner's element.
     * @param img - the element being written.
     * @param marker - the marker this read belongs to.
     * @param loadId - the read's id.
     * @returns true when it is still current.
     */
    private isCurrentImageLoad;
    /** Set the picture and keep its object URL so it can be released. */
    private adoptImage;
    /** Revoke the current picture's object URL; nothing else frees that memory. */
    private releaseImageUrl;
    /** Adopt a freshly created object URL for the given slot marker. */
    private adoptVideo;
    /** Ignore loads superseded by a backdrop switch, replacement, or unmount. */
    private isCurrentVideoLoad;
    /** The wallpaper plays as a plain <video> element (the browser's own
     *  decoder, no player chrome at all): looping on, cover fill via CSS, and
     *  autoplay with a muted fallback where policy requires it. A direct
     *  element (not an iframe) keeps backdrop-filter working over it, so the
     *  glass panels stay frosted above the video. */
    private configureWallpaperVideo;
    /** Drop the cached object URL once neither scheme's slot references it. */
    private releaseUnusedVideoCache;
    /** Reuse a cached file without restarting it on ordinary knob changes. */
    private restoreCachedVideo;
    /**
     * Apply the token layers.
     *
     * Three of them, because they must rank against each other in a fixed order:
     * the skin's own palette first, then the chosen ink palette, then the small
     * copy's ink. A later layer on the same token wins, so the region an author
     * set last is the one that paints even when it lands on the same property as an
     * earlier layer.
     */
    private applyTokens;
    /**
     * The scrollbar's four aliases, resolved for the scheme on screen.
     *
     * The host's own sheet reads `--dsw-alias-scrollbar-bg-l1` / `-l2` and their
     * hover pair, so writing these four is what makes the window bar, the transcript
     * bar and the plugin's own bars one colour. `scrollbarTokens` states the theme's
     * colour at two opacities; a theme off leaves the skin's neutral ink in place.
     * @returns the token table, empty when the channel is off.
     */
    private scrollbarTokenPairs;
    /**
     * Apply the ink the token layers cannot express.
     *
     * The conversation's own colour is a scoped override: it must not reach the
     * sidebar or a dialog, so it is a custom property the stylesheet reads behind an
     * attribute rather than a document-wide token.
     */
    private applyText;
    private mount;
    /**
     * Mount or drop the page edge-fade bands to match enabled + the edgeFade flag.
     *
     * The bands are two 13px frosted strips pinned to the top and bottom of the
     * viewport. They are the one decoration that some users read as an extra wash
     * over the content rather than as depth, so they get their own switch instead
     * of riding the master flag.
     */
    private syncEdgeFade;
    /** Mount or drop the particle whale to match enabled + the whale flag. */
    private syncWhale;
    /**
     * Push the ink to the mounted whale.
     *
     * `scheme` mode passes nulls, which is the engine's own per-scheme pair — the
     * appearance the theme has always shipped. `custom` passes both colours,
     * because one colour cannot read on both boards either.
     */
    private applyWhaleInk;
    /**
     * Write the per-effect tuning onto the page.
     *
     * Everything lands as a CSS custom property on <html>, which is what both the
     * stylesheet and the canvas renderers read — one write path for the real scene
     * and the samples on the theme page. Density is the exception: a count cannot
     * be expressed as a property, so the critter list is rebuilt instead.
     */
    /**
       * Write the weights and the hint opacity onto <html>.
       *
       * The host has no weight channel, so these are the skin's own properties:
       * its stylesheet reads them where it paints text, and nothing outside it does.
       * A weight therefore cannot fight the host's own hard-coded rules.
       */
    /**
     * Put the stored font picks back onto the page.
     *
     * The host stores the stacks it was given, so this only has to run when the
     * record and the host could disagree — i.e. after a restart, or after the user
     * cleared the host-side value from 设置 → 外观. The imported faces are injected
     * first: handing the host a family whose `@font-face` is not registered yet
     * would render one frame in the fallback.
     */
    private syncFonts;
    /**
     * Write the weights and the line rhythm.
     *
     * The host publishes its markdown style as `font:` SHORTHANDS
     * (`--dsw-font-markdown-base: 14px / 24px …`), and the per-part tokens beside
     * them — `…-font-weight`, `…-line-height` — are defined but never read. So a
     * weight or a line rhythm only lands if the shorthand itself is rewritten, which
     * is what `markdownShorthands` composes.
     *
     * The properties go on `document.body`, not on the root element: the host defines
     * them on `body`, and a value written on `<html>` is shadowed by that more
     * specific declaration. Writing them on the body leaves the host's own stylesheet
     * untouched (they are the same properties, re-declared inline).
     */
    private applyTypography;
    private applyEffectTuning;
    /** Mount or drop the interactive mesh to match enabled + the mesh flag. */
    private syncMesh;
    private unmount;
    /** Theme every DevTools iframe the built-in inspector plugin mounts. */
    private startInspectorGlass;
    /** Attach the fluid shader and the interaction feeds. */
    private mountFluid;
    /**
     * Power the fluid loop only while it is actually on screen.
     *
     * The board is only drawn over `background === 'fluid'`; on a wallpaper it is
     * covered, so the shader is told to stop (visible false) instead of burning a
     * 30fps loop behind an opaque picture.
     */
    private syncFluidPower;
    private teardownFluid;
    private fluidParams;
    private applyFluidPalettes;
    /** Stamp the data-* seams the stylesheet keys off (self-contained mode). */
    /**
     * Attach the text-role stamper (idempotent per mount).
     *
     * A role is an attribute on the element that draws the text, not a CSS selector: the
     * host declares its own colour in 1959 rules and its own size in 1261, so nothing
     * handed down from a pane container can win. See `role-stamper.ts`.
     */
    private startRoleStamper;
    private startSeamStamper;
    /**
     * Attach the platform-tip takeover (idempotent per mount).
     *
     * `title=` is drawn by the OS outside the page's paint, so the only way to
     * keep one tooltip language is to take the string off the attribute and draw
     * the chip here with the host's own tooltip tokens.
     */
    private startTitleTips;
    /** Attach the glass edit context menu (idempotent per mount). */
    private startContextMenu;
    /** Attach the cursor-spotlight pointer feeds (idempotent per mount). */
    private startSpotlightFeed;
}
