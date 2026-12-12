/**
 * The three text roles of one layer, and where each takes its colour from.
 *
 * This is the editor behind 视窗, 会话, 左侧边栏 and 右侧边栏. It exists because the
 * old shape asked the wrong question: one colour row with a single 跟随 button, so a
 * rail could either take the theme or take a hand-picked colour, and "follow the
 * window instead" — the answer most readers want after they have coloured the window
 * — had nowhere to live.
 *
 * The outermost layer has no parent, so it shows two sources rather than three. That
 * is the only place the two editors differ; everything else is the same list.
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
  type InkLayer,
  type InkMode,
  type InkRole,
} from './ink-tree.ts'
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

/**
 * Render one layer's three roles.
 * @param props - the page's injected face and the layer.
 * @returns the editor.
 */
export function LayerRoles(props: LayerRolesProps): ReactElement {
  const { t, useStore, layer, setLayerInkMode, setLayerInkColour } = props
  const dark = useStore(s => s.dark)
  const layers = useStore(s => s.text.layers)
  const scheme: EffectScheme = dark ? 'dark' : 'light'
  // The window layer writes the global setting, so it has nothing above it to
  // follow. Offering the button anyway would be a control that cannot apply.
  const hasParent = INK_LAYER_PARENT[layer] !== null
  const modes = INK_MODE_IDS.filter(mode => hasParent || mode !== 'inherit')

  return (
    <section className={css.paneCard} data-dsh-theme-card>
      {INK_ROLE_IDS.map(role => {
        const record = layers[layer][role]
        const chosen = record.mode as InkMode
        const custom = chosen === 'custom'
        return (
          <div key={role} className={css.colourBlock}>
            <div className={css.inkRow}>
              <span className={css.inkLabel}>{t(INK_ROLE_LABEL[role] as AquaLocaleKey)}</span>
              <input
                type="color"
                className={css.inkSwatch}
                aria-label={t(INK_ROLE_LABEL[role] as AquaLocaleKey)}
                value={(scheme === 'dark' ? record.dark : record.light) === '' ? '#808080' : (scheme === 'dark' ? record.dark : record.light)}
                disabled={!custom}
                onChange={(event) => { setLayerInkColour(layer, role, event.target.value, scheme) }}
              />
            </div>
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
                  <span className={css.choiceText}>
                    <span className={css.choiceTitle}>{t(INK_MODE_LABEL[mode] as AquaLocaleKey)}</span>
                  </span>
                  {chosen === mode && <span className={css.choiceMark}><TickIcon /></span>}
                </button>
              ))}
            </div>
            <div className={css.sectionHint}>{t(INK_ROLE_HINT[role] as AquaLocaleKey)}</div>
          </div>
        )
      })}
    </section>
  )
}

/** The type of the two setters, re-exported so the panes do not import the tree. */
export type LayerRoleSetter = (layer: InkLayer, role: InkRole, mode: InkMode) => void
