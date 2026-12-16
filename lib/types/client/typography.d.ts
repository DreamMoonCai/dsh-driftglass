/**
 * Typography: the font presets, the three roles, and the weights.
 *
 * The host owns font SIZES and the font LIST for each role — its theme service
 * exposes `setFontSize(role, px)` and `setFontFamily(role, stack)`, and DSH's own
 * 设置 → 外观 edits the same two values. This module therefore does not keep a
 * second copy of them: it keeps the preset table and the weights, which the host
 * has no concept of.
 *
 * Sizes ride the host so the two surfaces cannot drift. Families ride the host as
 * a stack, which is exactly what it stores. Weights have no host equivalent, so
 * they are written as custom properties the skin's own stylesheet reads.
 */
import type { EffectScheme } from './effect-tuning.ts';
/** Roles the host configures independently. */
export type FontRole = 'text' | 'code' | 'terminal';
/** Every role, in the order the panel lists them. */
export declare const FONT_ROLES: readonly FontRole[];
/**
 * One font-size spec, mirroring the host's own ranges.
 *
 * Kept here rather than imported from `@deepseek-ai/dsh-client-ui-theme` so a
 * host bump that moves a range cannot silently ship a slider that throws: the
 * clamp below is ours, and `setFontSize` only ever receives an integer inside the
 * range it declares.
 */
export interface FontSizeSpec {
    /** Body variable the host writes. */
    variable: string;
    min: number;
    max: number;
    default: number;
}
/** The host's ranges, role by role. */
export declare const FONT_SIZE_SPECS: Record<FontRole, FontSizeSpec>;
/** Where a family comes from; drives the small badge in the picker. */
export type FontSource = 'theme' | 'system' | 'opensource' | 'free' | 'imported';
/** One selectable family. */
export interface FontPreset {
    /** Stable id. */
    id: string;
    /** Label shown in the picker. */
    label: string;
    /** CSS font-family stack; empty means "follow the theme". */
    stack: string;
    /** Provenance. */
    source: FontSource;
}
/**
 * Conversation and interface faces.
 *
 * Every entry is a STACK, not a bundled file: a preset only takes effect if the
 * machine actually has the family, and the fallbacks behind it are what carries
 * the page when it does not. That is why the free faces keep a system family at
 * the end rather than a bare `sans-serif`.
 */
export declare const TEXT_FONT_PRESETS: readonly FontPreset[];
/** Code-block faces. */
export declare const CODE_FONT_PRESETS: readonly FontPreset[];
/** Terminal faces: monospace first, the same way the code role is built. */
export declare const TERMINAL_FONT_PRESETS: readonly FontPreset[];
/**
 * The preset list one role offers.
 * @param role - which role.
 * @returns its presets, theme first.
 */
export declare function presetsFor(role: FontRole): readonly FontPreset[];
/**
 * Weights the panel offers, and the custom property each one writes.
 *
 * The host has no weight knob, and its own stylesheet hard-codes the two it needs.
 * These land as custom properties the skin reads, so a weight cannot fight the
 * host's own rules — it only lives where this skin paints text.
 */
export type WeightRole = 'body' | 'heading' | 'hint';
/** One weight channel. */
export interface WeightSpec {
    /** Custom property the skin reads. */
    variable: string;
    min: number;
    max: number;
    step: number;
    default: number;
}
/**
 * The three weight channels.
 *
 * The custom property here is what the skin reads. The transcript and its headings
 * are painted by the host's markdown sheet, which carries its weight INSIDE a
 * `font:` shorthand — so those two channels reach it through
 * `markdownShorthands` in `text-tuning.ts`, not through a token of their own.
 */
export declare const WEIGHT_SPECS: Record<WeightRole, WeightSpec>;
/** Every weight channel, in the order the panel lists them. */
export declare const WEIGHT_ROLES: readonly WeightRole[];
/**
 * Range of the explanatory-text opacity, percent.
 *
 * 100 is "as the palette draws it", which is what makes this knob a no-op at the
 * shipped value. The floor is 40%: below that a hint stops reading as quieter ink and
 * starts reading as a disabled control.
 */
export interface HintSpec {
    min: number;
    max: number;
    step: number;
    default: number;
}
/** The explanatory-text opacity range. */
export declare const HINT_OPACITY: HintSpec;
/** One font file the user brought in, as the picker lists it. */
export interface ImportedFont {
    /** Stable id; also the suffix of its pick value. */
    id: string;
    /** Family name read out of the file. */
    family: string;
    /** Original file name, shown in the panel. */
    fileName: string;
    /** ms since epoch. */
    addedAt: number;
}
/** One role's stored family choice. */
export interface RoleChoice {
    /** Preset id, or `imported:<fontId>` for a font the user brought. */
    pick: string;
}
/** Weights and the hint channel, one set per scheme. */
export interface TypographyTuning {
    /**
     * A switched-off channel.
     *
     * Kept apart from the value so a reader can tell "400 because that is what was
     * chosen" from "400 because nothing is set".
     */
    weight: Record<WeightRole, Record<EffectScheme, number>>;
    /**
     * Explanatory-text opacity per scheme, percent.
     *
     * This is the document-wide 说明文字浓度: it fades the app's own explanatory copy
     * (`.sectionHint` and everything else the skin paints as a hint) without touching a
     * role's ink. The ink tree has a strength of its own per layer and role, which is a
     * different question — how quiet one role reads inside one layer.
     */
    hintOpacity: Record<EffectScheme, number>;
}
/** The shipped values. */
export declare const TYPOGRAPHY_DEFAULTS: TypographyTuning;
/**
 * Clamp a knob into its spec.
 * @param value - the raw value.
 * @param spec - the channel's range.
 * @returns the clamped value, snapped to the spec's step.
 */
export declare function clampWeight(value: number, spec: WeightSpec): number;
/** Every weight a spec can reach, for the tick row under a stepped slider. */
export declare function weightStops(spec: WeightSpec): number[];
/** The `@font-face` family a pick refers to, or null when it is a preset. */
export declare function importedFamilyOf(pick: string): string | null;
