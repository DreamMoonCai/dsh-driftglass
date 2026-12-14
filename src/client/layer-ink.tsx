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
  ROLE_PALETTE,
  ROLE_PALETTE_HEX,
  SIZE_AXIS,
  STRENGTH_AXIS,
  WEIGHT_AXIS,
  LEADING_AXIS,
  type InkLayer,
  type InkMode,
  type InkRole,
  type RoleInk,
} from './ink-tree.ts'
import { TEXT_FONT_PRESETS } from './typography.ts'
import { FollowButton, PartSlider } from './AquaControls.tsx'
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
 * The rows under a role that has values of its own.
 *
 * Extracted because a pane's card and a layer's card ask exactly the same questions
 * about exactly the same record shape — only where the answer is written differs.
 * Sharing the rows is what keeps a 字号 offered on one card from being missing on the
 * other, which is how the page ended up with a document-wide size knob and four roles
 * that could not use it.
 *
 * Every row is a slider plus a number box plus its own follow button. The follow
 * decision used to be a per-row dropdown stop ("跟随预设字重" as the first option of a
 * select, "跟随配色浓度" as stop zero of a stepped track), which had three problems: the
 * stop list had to carry a value that is not on the scale, the grip parked at the
 * track's left end read as "set to the minimum", and one button per role could not
 * express "palette weight, my own size". A row that follows now shows the number the
 * palette paints and starts its grip there; the first move or one press of 取消跟随
 * makes that number the reader's own.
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
  /** The board on screen; the colour row's seed is per scheme. */
  scheme: 'light' | 'dark'
  onColour: (value: string) => void
  onFace: (family: string, weight: number, size: number, opacity: number, leading: number) => void
}

/** Render a role's colour, face, weight, size and strength. */
export function RoleRows(props: RoleRowsProps): ReactElement {
  const { t, role, record, colour, scheme, onColour, onFace } = props
  const name = t(INK_ROLE_LABEL[role] as AquaLocaleKey)
  const palette = ROLE_PALETTE[role]
  // Every row is a DELTA from what the host drew, so 0 is the centred answer and the
  // row is never "following" in the old sense: a role in 自定义 always owns its three
  // numbers, and 0 means "keep the host's own value for this element". Negative values
  // are the whole point — a reader asks for "this role two px smaller", not "every
  // heading in the app at 19px".
  const weight = record.weight
  const size = record.size
  const strength = record.opacity
  return (
    <>
      {/* The colour, with its own follow button on the right. It used to be a bare
          swatch with the follow decision living on the role's source buttons, so the
          one row that most needs an escape had none. */}
      <div className={css.inkRow}>
        <span className={css.inkLabel}>{t('aqua.inkColour')}</span>
        <input
          type="color"
          className={css.inkSwatch}
          aria-label={`${name} ${t('aqua.inkColour')}`}
          value={colour === '' ? '#808080' : colour}
          disabled={colour === ''}
          onChange={(event) => { onColour(event.target.value) }}
        />
        <FollowButton
          following={colour === ''}
          followingLabel={t('aqua.unfollowColour')}
          followingOffLabel={t('aqua.followColour')}
          onToggle={() => { onColour(colour === '' ? ROLE_PALETTE_HEX[role][scheme] : '') }}
        />
      </div>
      <label className={css.inkRow}>
        <span className={css.inkLabel}>{t('aqua.inkFace')}</span>
        <select
          className={css.fontSelect}
          aria-label={`${name} ${t('aqua.inkFace')}`}
          value={record.family}
          onChange={(event) => { onFace(event.target.value, record.weight, record.size, record.opacity, record.leading) }}
        >
          {/* '' is "keep the palette's face", and it is why this list starts with a value
              no preset can carry. */}
          <option value="">{t('aqua.inkFacePalette')}</option>
          {TEXT_FONT_PRESETS.filter(preset => preset.stack !== '').map(preset => (
            <option key={preset.id} value={preset.stack}>{preset.label as AquaLocaleKey}</option>
          ))}
        </select>
      </label>
      {/* The three sliders. Each is a DELTA from what the host drew, centred on 0:
          a reader asks for "this role two px smaller", not "every heading in the app at
          19px". Moving a slider left lowers this role on its own scale and right raises
          it, so a 26px panel headline stays a headline and a 10px stat stays a stat.
          Every element in the role moves the same way, which is the promise the old
          absolute rows could not keep — one value flattened the ladder, and that is what
          made the environment card grow when a role was turned on. */}
      <PartSlider
        label={t('aqua.inkWeight')}
        signed
        value={weight}
        palette={0}
        min={WEIGHT_AXIS.min}
        max={WEIGHT_AXIS.max}
        step={WEIGHT_AXIS.step}
        unit=""
        following={false}
        followingOnLabel={t('aqua.unfollowWeight')}
        followingOffLabel={t('aqua.followWeight')}
        onChange={(value) => { onFace(record.family, value, record.size, record.opacity, record.leading) }}
        onToggleFollow={() => { onFace(record.family, 0, record.size, record.opacity, record.leading) }}
      />
      <PartSlider
        label={t('aqua.inkSize')}
        signed
        value={size}
        palette={0}
        min={SIZE_AXIS.min}
        max={SIZE_AXIS.max}
        step={SIZE_AXIS.step}
        unit="px"
        following={false}
        followingOnLabel={t('aqua.unfollowSize')}
        followingOffLabel={t('aqua.followSize')}
        onChange={(value) => { onFace(record.family, record.weight, value, record.opacity, record.leading) }}
        onToggleFollow={() => { onFace(record.family, record.weight, 0, record.opacity, record.leading) }}
      />
      <PartSlider
        label={t('aqua.inkStrength')}
        signed
        value={strength}
        palette={0}
        min={STRENGTH_AXIS.min}
        max={STRENGTH_AXIS.max}
        step={STRENGTH_AXIS.step}
        unit="%"
        following={false}
        followingOnLabel={t('aqua.unfollowStrength')}
        followingOffLabel={t('aqua.followStrength')}
        onChange={(value) => { onFace(record.family, record.weight, record.size, value, record.leading) }}
        onToggleFollow={() => { onFace(record.family, record.weight, record.size, 0, record.leading) }}
      />
      {/* Leading is a delta in percent of the element's own line height, so a
          role keeps the host's rhythm and moves by the same proportion. */}
      <PartSlider
        label={t('aqua.inkLeading')}
        signed
        value={record.leading}
        palette={0}
        min={LEADING_AXIS.min}
        max={LEADING_AXIS.max}
        step={LEADING_AXIS.step}
        unit="%"
        following={false}
        followingOnLabel={t('aqua.unfollowLeading')}
        followingOffLabel={t('aqua.followLeading')}
        onChange={(value) => { onFace(record.family, record.weight, record.size, record.opacity, value) }}
        onToggleFollow={() => { onFace(record.family, record.weight, record.size, record.opacity, 0) }}
      />
    </>
  )
}

/**
 * One role's card: the three sources, then the rows for 自定义.
 *
 * Shared by the pane's editor and the layer's, because they ask the same question one
 * depth apart. They used to be two different renderings — the layer's buttons carried
 * icons and the pane's did not — which is how a rail ended up showing two copies of one
 * editor, one of them with a different shape.
 */
export interface RoleCardProps {
  t: (key: AquaLocaleKey) => string
  role: InkRole
  record: RoleInk
  /** The sources this card may offer; the outermost layer has no parent. */
  modes: readonly InkMode[]
  colour: string
  /** The board on screen; a colour row seeds from it when it stops following. */
  scheme: 'light' | 'dark'
  onMode: (mode: InkMode) => void
  onColour: (value: string) => void
  onFace: (family: string, weight: number, size: number, opacity: number, leading: number) => void
}

/** Render one role's card. */
export function RoleCard(props: RoleCardProps): ReactElement {
  const { t, role, record, modes, colour, scheme, onMode, onColour, onFace } = props
  const chosen = record.mode as InkMode
  return (
    <section className={css.paneCard} data-dsh-theme-card>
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
            onClick={() => { onMode(mode) }}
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
      {chosen === 'custom' && (
        <RoleRows
          t={t}
          role={role}
          record={record}
          colour={colour}
          scheme={scheme}
          onColour={onColour}
          onFace={onFace}
        />
      )}
    </section>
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
        const current = scheme === 'dark' ? record.dark : record.light
        return (
          <RoleCard
            key={role}
            t={t}
            role={role}
            record={record}
            modes={modes}
            colour={current}
            scheme={scheme}
            onMode={(mode) => { setLayerInkMode(layer, role, mode) }}
            onColour={(value) => { setLayerInkColour(layer, role, value, scheme) }}
            onFace={(family, weight, size, opacity, leading) => {
              setLayerInkFace(layer, role, family, weight, size, opacity, leading)
            }}
          />
        )
      })}
    </>
  )
}
