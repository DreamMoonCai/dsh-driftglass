/**
 * One layer's three text roles, each as its own card.
 *
 * The card carries the three sources first, because that is the decision; the detail
 * rows under it appear only for 自定义, because a colour, a face and a weight are what
 * "a value of my own" means and none of them applies to a role that follows its layer or
 * takes the preset. Showing the rows under every source is what let a reader set a colour
 * the source then ignored.
 *
 * The outermost layer has no parent, so its cards offer two sources. That is the only
 * place the two editors differ.
 */
import type { ReactElement } from 'react'
import type { EffectScheme } from './effect-tuning.ts'
import type { AquaPageComponentProps } from './page-props.ts'
import type { AquaLocaleKey } from './locales.ts'
import {
  INK_LAYER_PARENT,
  INK_MODE_HINT,
  INK_MODE_IDS,
  INK_MODE_LABEL,
  INK_ROLE_HINT,
  INK_ROLE_IDS,
  INK_ROLE_LABEL,
  OPACITY_RANGE,
  SIZE_RANGE,
  WEIGHTS,
  type InkLayer,
  type InkMode,
  type InkRole,
  type RoleInk,
} from './ink-tree.ts'
import { TEXT_FONT_PRESETS } from './typography.ts'
import css from './page.module.css'

/** What the editor needs beyond the page's own props. */
export interface LayerRolesProps extends AquaPageComponentProps {
  /** Which layer. */
  layer: InkLayer
}

/** A tick for the chosen source. */
function TickIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 16 16" fill="none">
      <path d="M3.5 8.4l3 3 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** A globe: the layer above, which everything inside it shares. */
function InheritIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
      <circle cx="9" cy="9" r="6.2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 2.8a6.2 6.2 0 0 1 0 12.4z" fill="currentColor" opacity="0.85" />
    </svg>
  )
}

/** A plate: the theme's own answer. */
function PresetIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
      <rect x="2.6" y="4.2" width="12.8" height="9.6" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2.6 11.4h12.8" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

/** A droplet: a value of your own. */
function CustomIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path
        d="M9 2.4c2.6 3.1 4.2 5.3 4.2 7.2A4.2 4.2 0 0 1 9 13.8a4.2 4.2 0 0 1-4.2-4.2c0-1.9 1.6-4.1 4.2-7.2z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** The glyph for each source. */
const MODE_ICON: Readonly<Record<InkMode, () => ReactElement>> = {
  inherit: InheritIcon,
  preset: PresetIcon,
  custom: CustomIcon,
}

/**
 * The four rows under a role that has values of its own.
 *
 * Extracted because a pane's card and a layer's card ask exactly the same four questions
 * about exactly the same record shape — only where the answer is written differs. Sharing
 * the rows is what keeps a 字号 offered on one card from being missing on the other, which
 * is how the page ended up with a document-wide size knob and four roles that could not use
 * it.
 *
 * 强度 is folded into the colour rather than being an alpha channel of its own: it dims the
 * glyphs without dimming the glass behind them, and it applies to a role whose colour the
 * reader never touched, which is the whole point of a hint.
 */
export interface RoleRowsProps {
  t: (key: AquaLocaleKey) => string
  role: InkRole
  record: RoleInk
  /** The colour for the scheme on screen. */
  colour: string
  onColour: (value: string) => void
  onFace: (family: string, weight: number, size: number, opacity: number) => void
}

/** Render a role's colour, face, weight, size and strength. */
export function RoleRows(props: RoleRowsProps): ReactElement {
  const { t, role, record, colour, onColour, onFace } = props
  const name = t(INK_ROLE_LABEL[role] as AquaLocaleKey)
  return (
    <>
      <div className={css.inkRow}>
        <span className={css.inkLabel}>{t('aqua.inkColour')}</span>
        <input
          type="color"
          className={css.inkSwatch}
          aria-label={`${name} ${t('aqua.inkColour')}`}
          value={colour === '' ? '#808080' : colour}
          onChange={(event) => { onColour(event.target.value) }}
        />
      </div>
      <label className={css.inkRow}>
        <span className={css.inkLabel}>{t('aqua.inkFace')}</span>
        <select
          className={css.fontSelect}
          aria-label={`${name} ${t('aqua.inkFace')}`}
          value={record.family}
          onChange={(event) => { onFace(event.target.value, record.weight, record.size, record.opacity) }}
        >
          {/* '' is "keep the palette's face", and it is why this list starts with a value
              no preset can carry. */}
          <option value="">{t('aqua.inkFacePalette')}</option>
          {TEXT_FONT_PRESETS.filter(preset => preset.stack !== '').map(preset => (
            <option key={preset.id} value={preset.stack}>{preset.label as AquaLocaleKey}</option>
          ))}
        </select>
      </label>
      <label className={css.inkRow}>
        <span className={css.inkLabel}>{t('aqua.inkWeight')}</span>
        <select
          className={css.fontSelect}
          aria-label={`${name} ${t('aqua.inkWeight')}`}
          value={record.weight}
          onChange={(event) => { onFace(record.family, Number(event.target.value), record.size, record.opacity) }}
        >
          {/* 0 is a real value: it means "keep the palette's weight", and the stylesheet
              reads it by the absence of the property. */}
          <option value={0}>{t('aqua.inkWeightPalette')}</option>
          {WEIGHTS.map(weight => (
            <option key={weight} value={weight}>{weight}</option>
          ))}
        </select>
      </label>
      <label className={css.inkRow}>
        <span className={css.inkLabel}>{t('aqua.inkSize')}</span>
        <select
          className={css.fontSelect}
          aria-label={`${name} ${t('aqua.inkSize')}`}
          value={record.size}
          onChange={(event) => { onFace(record.family, record.weight, Number(event.target.value), record.opacity) }}
        >
          <option value={0}>{t('aqua.inkSizePalette')}</option>
          {SIZE_RANGE.map(size => (
            <option key={size} value={size}>{`${size}px`}</option>
          ))}
        </select>
      </label>
      <label className={css.inkRow}>
        <span className={css.inkLabel}>{t('aqua.inkStrength')}</span>
        <select
          className={css.fontSelect}
          aria-label={`${name} ${t('aqua.inkStrength')}`}
          value={record.opacity}
          onChange={(event) => { onFace(record.family, record.weight, record.size, Number(event.target.value)) }}
        >
          <option value={0}>{t('aqua.inkStrengthFull')}</option>
          {OPACITY_RANGE.map(percent => (
            <option key={percent} value={percent}>{`${percent}%`}</option>
          ))}
        </select>
      </label>
    </>
  )
}

/**
 * Render one layer's three roles.
 * @param props - the page's injected face and the layer.
 * @returns the editor.
 */
export function LayerRoles(props: LayerRolesProps): ReactElement {
  const { t, useStore, layer, setLayerInkMode, setLayerInkColour, setLayerInkFace } = props
  const dark = useStore(s => s.dark)
  const layers = useStore(s => s.text.layers)
  const scheme: EffectScheme = dark ? 'dark' : 'light'
  // The window layer writes the global setting, so it has nothing above it to
  // follow. Offering the button anyway would be a control that cannot apply.
  const hasParent = INK_LAYER_PARENT[layer] !== null
  const modes = INK_MODE_IDS.filter(mode => hasParent || mode !== 'inherit')

  return (
    <>
      {INK_ROLE_IDS.map(role => {
        const record = layers[layer][role]
        const chosen = record.mode as InkMode
        const custom = chosen === 'custom'
        const current = scheme === 'dark' ? record.dark : record.light
        return (
          <section key={role} className={css.paneCard} data-dsh-theme-card>
            <div className={css.sectionTitle}>{t(INK_ROLE_LABEL[role] as AquaLocaleKey)}</div>
            <div className={css.sectionHint}>{t(INK_ROLE_HINT[role] as AquaLocaleKey)}</div>

            {/* The three sources. This is the whole decision, so it comes first and the
                rows below exist only while the third one is chosen. */}
            <div className={css.choices}>
              {modes.map(mode => (
                <button
                  key={mode}
                  type="button"
                  className={chosen === mode ? css.choiceActive : css.choice}
                  aria-pressed={chosen === mode}
                  title={t(INK_MODE_HINT[mode] as AquaLocaleKey)}
                  onClick={() => { setLayerInkMode(layer, role, mode) }}
                >
                  <span className={css.choiceIcon}>{MODE_ICON[mode]()}</span>
                  <span className={css.choiceText}>
                    <span className={css.choiceTitle}>{t(INK_MODE_LABEL[mode] as AquaLocaleKey)}</span>
                    <span className={css.choiceDesc}>{t(INK_MODE_HINT[mode] as AquaLocaleKey)}</span>
                  </span>
                  {chosen === mode && <span className={css.choiceMark}><TickIcon /></span>}
                </button>
              ))}
            </div>

            {/* Only 自定义 has values of its own to show. A row under 跟随上层 would be
                a field whose write changes nothing until the source moves. */}
            {custom && (
              <RoleRows
                t={t}
                role={role}
                record={record}
                colour={current}
                onColour={(value) => { setLayerInkColour(layer, role, value, scheme) }}
                onFace={(family, weight, size, opacity) => {
                  setLayerInkFace(layer, role, family, weight, size, opacity)
                }}
              />
            )}
          </section>
        )
      })}
    </>
  )
}
