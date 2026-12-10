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
import type { EffectScheme } from './effect-tuning.ts'

/** Roles the host configures independently. */
export type FontRole = 'text' | 'code' | 'terminal'

/** Every role, in the order the panel lists them. */
export const FONT_ROLES: readonly FontRole[] = ['text', 'code', 'terminal']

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
  variable: string
  min: number
  max: number
  default: number
}

/** The host's ranges, role by role. */
export const FONT_SIZE_SPECS: Record<FontRole, FontSizeSpec> = {
  text: { variable: '--dsh-content-font-size', min: 10, max: 22, default: 14 },
  code: { variable: '--dsh-code-font-size', min: 10, max: 16, default: 11 },
  terminal: { variable: '--dsh-terminal-font-size', min: 10, max: 20, default: 13 },
}

/** Where a family comes from; drives the small badge in the picker. */
export type FontSource = 'theme' | 'system' | 'opensource' | 'free' | 'imported'

/** One selectable family. */
export interface FontPreset {
  /** Stable id. */
  id: string
  /** Label shown in the picker. */
  label: string
  /** CSS font-family stack; empty means "follow the theme". */
  stack: string
  /** Provenance. */
  source: FontSource
}

/**
 * Conversation and interface faces.
 *
 * Every entry is a STACK, not a bundled file: a preset only takes effect if the
 * machine actually has the family, and the fallbacks behind it are what carries
 * the page when it does not. That is why the free faces keep a system family at
 * the end rather than a bare `sans-serif`.
 */
export const TEXT_FONT_PRESETS: readonly FontPreset[] = [
  { id: 'theme', label: '跟随主题', stack: '', source: 'theme' },
  { id: 'yahei', label: '微软雅黑', stack: '"Microsoft YaHei", "Microsoft YaHei UI", "PingFang SC", sans-serif', source: 'system' },
  { id: 'dengxian', label: '等线', stack: '"DengXian", "等线", "Microsoft YaHei", sans-serif', source: 'system' },
  { id: 'simhei', label: '中易黑体', stack: '"SimHei", "黑体", "Microsoft YaHei", sans-serif', source: 'system' },
  { id: 'simsun', label: '宋体', stack: '"SimSun", "宋体", "Songti SC", serif', source: 'system' },
  { id: 'kaiti', label: '楷体', stack: '"KaiTi", "楷体", "STKaiti", "Kaiti SC", serif', source: 'system' },
  { id: 'sourceHanSans', label: '思源黑体', stack: '"Source Han Sans SC", "Noto Sans SC", "Microsoft YaHei", sans-serif', source: 'opensource' },
  { id: 'sourceHanSerif', label: '思源宋体', stack: '"Source Han Serif SC", "Noto Serif SC", "Songti SC", serif', source: 'opensource' },
  { id: 'lxgwWenkai', label: '霞鹜文楷', stack: '"LXGW WenKai", "霞鹜文楷", "KaiTi", serif', source: 'opensource' },
  { id: 'misans', label: 'MiSans', stack: '"MiSans", "MiSans VF", "Microsoft YaHei", sans-serif', source: 'free' },
  { id: 'harmonyos', label: 'HarmonyOS Sans', stack: '"HarmonyOS Sans SC", "Microsoft YaHei", sans-serif', source: 'free' },
]

/** Code-block faces. */
export const CODE_FONT_PRESETS: readonly FontPreset[] = [
  { id: 'theme', label: '跟随主题', stack: '', source: 'theme' },
  { id: 'cascadia', label: 'Cascadia Code', stack: '"Cascadia Code", "Cascadia Mono", Consolas, monospace', source: 'system' },
  { id: 'consolas', label: 'Consolas', stack: 'Consolas, "Courier New", monospace', source: 'system' },
  { id: 'sarasa', label: '更纱黑体 Mono', stack: '"Sarasa Mono SC", "Sarasa Mono HC", Consolas, monospace', source: 'opensource' },
  { id: 'jetbrains', label: 'JetBrains Mono', stack: '"JetBrains Mono", "Cascadia Code", Consolas, monospace', source: 'opensource' },
]

/** Terminal faces: monospace first, the same way the code role is built. */
export const TERMINAL_FONT_PRESETS: readonly FontPreset[] = CODE_FONT_PRESETS

/**
 * The preset list one role offers.
 * @param role - which role.
 * @returns its presets, theme first.
 */
export function presetsFor(role: FontRole): readonly FontPreset[] {
  if (role === 'code') return CODE_FONT_PRESETS
  if (role === 'terminal') return TERMINAL_FONT_PRESETS
  return TEXT_FONT_PRESETS
}

/**
 * Weights the panel offers, and the custom property each one writes.
 *
 * The host has no weight knob, and its own stylesheet hard-codes the two it needs.
 * These land as custom properties the skin reads, so a weight cannot fight the
 * host's own rules — it only lives where this skin paints text.
 */
export type WeightRole = 'body' | 'heading' | 'hint'

/** One weight channel. */
export interface WeightSpec {
  /** Custom property the skin reads. */
  variable: string
  /** Host tokens this channel writes; empty means the skin handles it. */
  tokens: readonly string[]
  min: number
  max: number
  step: number
  default: number
}

/**
 * The three weight channels, and the host tokens each one drives.
 *
 * These are the host's own font tokens rather than properties of this skin: the
 * transcript and its headings are painted by the host's stylesheet, and a token
 * override is the only way to reach them without naming a class that moves every
 * release. The hint channel has no host token (its lines are label-tertiary
 * text), so it drives the skin's own hint rules.
 */
export const WEIGHT_SPECS: Record<WeightRole, WeightSpec> = {
  body: {
    variable: '--dsh-aqua-weight-body',
    tokens: ['--dsw-font-markdown-base-font-weight', '--dsw-font-s-14-font-weight', '--dsw-font-xs-13-font-weight'],
    min: 300,
    max: 800,
    step: 100,
    default: 400,
  },
  heading: {
    variable: '--dsh-aqua-weight-heading',
    tokens: [
      '--dsw-font-markdown-h1-font-weight',
      '--dsw-font-markdown-h2-font-weight',
      '--dsw-font-markdown-h3-font-weight',
      '--dsw-font-markdown-h4-font-weight',
    ],
    min: 400,
    max: 800,
    step: 100,
    default: 600,
  },
  hint: { variable: '--dsh-aqua-weight-hint', tokens: [], min: 300, max: 800, step: 100, default: 400 },
}

/** Every weight channel, in the order the panel lists them. */
export const WEIGHT_ROLES: readonly WeightRole[] = ['body', 'heading', 'hint']

/** Resolution rules for the explanatory text's own weight: the hint channel, or a share of it. */
export interface HintSpec {
  /** Opacity of the explanatory text, percent. */
  min: number
  max: number
  step: number
  default: number
}

/** Range of the explanatory-text opacity. */
export const HINT_OPACITY: HintSpec = { min: 40, max: 100, step: 5, default: 100 }

/** One font file the user brought in, as the picker lists it. */
export interface ImportedFont {
  /** Stable id; also the suffix of its pick value. */
  id: string
  /** Family name read out of the file. */
  family: string
  /** Original file name, shown in the panel. */
  fileName: string
  /** ms since epoch. */
  addedAt: number
}

/** One role's stored family choice. */
export interface RoleChoice {
  /** Preset id, or `imported:<fontId>` for a font the user brought. */
  pick: string
}

/** Weights and the hint channel, one set per scheme. */
export interface TypographyTuning {
  /**
   * A switched-off channel.
   *
   * Kept apart from the value so a reader can tell "400 because that is what was
   * chosen" from "400 because nothing is set".
   */
  weight: Record<WeightRole, Record<EffectScheme, number>>
  /** Explanatory-text opacity per scheme, percent. */
  hintOpacity: Record<EffectScheme, number>
}

/** The shipped values. */
export const TYPOGRAPHY_DEFAULTS: TypographyTuning = {
  weight: {
    body: { light: 400, dark: 400 },
    heading: { light: 600, dark: 600 },
    hint: { light: 400, dark: 400 },
  },
  hintOpacity: { light: 100, dark: 100 },
}

/**
 * Clamp a knob into its spec.
 * @param value - the raw value.
 * @param spec - the channel's range.
 * @returns the clamped value, snapped to the spec's step.
 */
export function clampWeight(value: number, spec: WeightSpec): number {
  if (!Number.isFinite(value)) return spec.default
  const snapped = Math.round(value / spec.step) * spec.step
  return Math.min(spec.max, Math.max(spec.min, snapped))
}

/** Every weight a spec can reach, for the tick row under a stepped slider. */
export function weightStops(spec: WeightSpec): number[] {
  const out: number[] = []
  for (let value = spec.min; value <= spec.max; value += spec.step) out.push(value)
  return out
}

/** The `@font-face` family a pick refers to, or null when it is a preset. */
export function importedFamilyOf(pick: string): string | null {
  return pick.startsWith('imported:') ? pick.slice('imported:'.length) : null
}
