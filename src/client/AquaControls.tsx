/**
 * Shared controls for the theme page: the Knob (slider + number box), the
 * wallpaper file readers, and the small inline glyphs. Kept in one file so the
 * page's five sections stay about layout and copy rather than input plumbing.
 */
import css from './page.module.css'

/** One slider + number box, wired to a single value. */
export interface KnobProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit: string
  onChange: (value: number) => void
  /**
   * Lock the control while something else owns the value.
   *
   * A knob that stays live under a followed theme moves a number nothing reads,
   * which reads as a broken slider rather than as a setting that is outranked. The
   * row keeps its place so the reader can still see what the follow decision is
   * between.
   */
  disabled?: boolean
}

/** The grip's width, shared with the stylesheet. */
const GRIP_WIDTH = 12

/** Render one knob row. */
export function Knob({ label, value, min, max, step, unit, onChange, disabled = false }: KnobProps) {
  const clamp = (n: number) => Math.min(max, Math.max(min, Number.isFinite(n) ? n : min))
  // The filled part of the track is painted by us rather than by the native
  // `accent-color`, which only ever draws a flat bar.
  const share = max === min ? 0 : Math.min(1, Math.max(0, (value - min) / (max - min)))
  // Where the browser puts the grip's CENTRE: half a grip in from each end, then
  // the share of what is left. The water is painted to that same point, so the
  // leading edge sits exactly under the grip at every value instead of drifting
  // by up to half a grip.
  const reach = `calc(${GRIP_WIDTH / 2}px + ${share} * (100% - ${GRIP_WIDTH}px))`
  // The wrapping `<label>` holds TWO controls, which the label association
  // cannot disambiguate on its own; each input carries the name explicitly so
  // the slider and the box are separately addressable.
  return (
    <div className={css.knob}>
      <span className={css.knobLabel}>{label}</span>
      <span className={css.sliderWrap}>
        <span className={css.sliderTrack} aria-hidden="true">
          <span className={css.sliderWater} style={{ width: reach }} />
        </span>
        <input
          type="range"
          aria-label={label}
          className={css.slider}
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => { onChange(clamp(Number(e.target.value))) }}
        />
      </span>
      <span className={css.numberWrap}>
        <input
          type="number"
          aria-label={`${label} (${unit})`}
          className={css.number}
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => { onChange(clamp(Number(e.target.value))) }}
        />
        <span className={css.unit}>{unit}</span>
      </span>
    </div>
  )
}

/**
 * A stepped slider, for values that only make sense in steps.
 *
 * A weight axis has six usable stops; a continuous 300–800 slider implies the
 * ones between them exist, and dragging there produces a value the face cannot
 * show. The stops are printed under the track so the reader can see where they
 * are instead of discovering them by landing on one.
 */
export interface StopKnobProps extends KnobProps {
  /** Every reachable value, in order. */
  stops: readonly number[]
}

/** Render a stepped knob row. */
export function StopKnob({ stops, ...knob }: StopKnobProps) {
  const active = stops.indexOf(knob.value)
  return (
    <div className={css.stopKnob}>
      <Knob {...knob} />
      <div className={css.stopRow} aria-hidden="true">
        {stops.map((stop, index) => (
          <span
            key={stop}
            className={index === active ? `${css.stopTick} ${css.stopTickOn}` : css.stopTick}
          >
            {stop}
          </span>
        ))}
      </div>
    </div>
  )
}

/**
 * A dropdown of font families.
 *
 * Native `<select>` on purpose: the list is long, it has to be filterable by
 * typing, and the platform already does both. Imported families are marked so the
 * list says where each one came from.
 */
export interface FontPickerProps {
  label: string
  value: string
  options: ReadonlyArray<{ id: string; label: string; source: string }>
  onChange: (value: string) => void
}

/** Render one font picker row. */
export function FontPicker({ label, value, options, onChange }: FontPickerProps) {
  return (
    <label className={css.fontRow}>
      <span className={css.fontLabel}>{label}</span>
      <select
        className={css.fontSelect}
        aria-label={label}
        value={value}
        onChange={(event) => { onChange(event.target.value) }}
      >
        {options.map(option => (
          <option key={option.id} value={option.id}>{option.label}</option>
        ))}
      </select>
    </label>
  )
}

/** Read a file without changing its media type. */
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => { resolve(String(reader.result)) }
    reader.onerror = () => { reject(reader.error) }
    reader.readAsDataURL(file)
  })
}

/** Read an image, downscale to ≤1920px, and return a compact JPEG data URL. */
export async function fileToDataUrl(file: File): Promise<string> {
  const raw = await readFileAsDataUrl(file)
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new Image()
    im.onload = () => { resolve(im) }
    im.onerror = () => { reject(new Error('image load failed')) }
    im.src = raw
  })
  const scale = Math.min(1, 1920 / Math.max(image.width, image.height))
  const w = Math.max(1, Math.round(image.width * scale))
  const h = Math.max(1, Math.round(image.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (ctx === null) return raw
  ctx.drawImage(image, 0, 0, w, h)
  return canvas.toDataURL('image/jpeg', 0.82)
}

/**
 * The follow control every colour row uses, in place of a switch.
 *
 * A switch beside a colour picker reads as a second setting whose two ends are
 * unspecified. This one says what it will do: while the theme owns the colour it
 * reads 取消跟随, the picker beside it is locked, and one press hands the colour
 * back; while the colour is the reader's own it reads 跟随主题 and one press hands
 * it over. The picker is locked while following rather than hidden, so the row keeps
 * one shape and the reader can see which colour is being overridden.
 */
export interface FollowButtonProps {
  /** Whether the theme owns the colour right now. */
  following: boolean
  /** What it says while the theme owns the colour, i.e. the way out. */
  followingLabel: string
  /** What it says while the colour is the reader's own, i.e. the way back. */
  followingOffLabel: string
  /** Press it. */
  onToggle: () => void
  /**
   * False when there is nothing to follow: no theme chosen, or no channel for this
   * row. A press would then write a value nothing reads, so it is disabled.
   */
  available?: boolean
}

/** Render the follow control. */
export function FollowButton({
  following, followingLabel, followingOffLabel, onToggle, available = true,
}: FollowButtonProps) {
  return (
    <button
      type="button"
      className={css.footToggle}
      aria-pressed={following}
      disabled={!available}
      onClick={onToggle}
    >
      {following ? followingLabel : followingOffLabel}
    </button>
  )
}

/**
 * One colour, its picker, and its own follow button.
 *
 * Every colour in the app is one row of this shape, which is the rule the theme
 * page exists to enforce: one switch, one colour. A picker without a follow button
 * beside it is a colour that can only be changed by hand, and a follow button that
 * drives several pickers is one switch over several colours — both are what made
 * the old page impossible to reason about.
 *
 * While following, the picker is disabled AND visibly so: it keeps the colour it
 * will fall back to (so the row still says what the theme overrode) but loses its
 * saturation, which is the difference between "locked" and "broken".
 */
export interface ColourRowProps {
  /** What the row is called. */
  label: string
  /** The colour the picker currently shows. */
  value: string
  /** Whether the theme owns this colour right now. */
  following: boolean
  /** Written when the picker moves; not called while following. */
  onChange: (value: string) => void
  /** Flip the follow decision. */
  onToggleFollow: () => void
  /** False when there is nothing to follow (no theme, or the master is off). */
  followable?: boolean
  /** Copy for the two states of the button. */
  followingLabel: string
  followingOffLabel: string
  /** A note under the row, when it has one. */
  hint?: string
}

/** Render one colour row. */
export function ColourRow({
  label, value, following, onChange, onToggleFollow, followable = true,
  followingLabel, followingOffLabel, hint,
}: ColourRowProps) {
  return (
    <div className={css.colourBlock}>
      <div className={css.inkRow}>
        <span className={css.inkLabel}>{label}</span>
        <input
          type="color"
          className={css.inkSwatch}
          aria-label={label}
          value={value}
          disabled={following}
          onChange={(event) => { onChange(event.target.value) }}
        />
        <FollowButton
          following={following}
          followingLabel={followingLabel}
          followingOffLabel={followingOffLabel}
          onToggle={onToggleFollow}
          available={followable}
        />
      </div>
      {hint !== undefined && <div className={css.sectionHint}>{hint}</div>}
    </div>
  )
}

/** Tick mark inside a switch pill. */
export function CheckIcon() {
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M3.5 8l3 3 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}
