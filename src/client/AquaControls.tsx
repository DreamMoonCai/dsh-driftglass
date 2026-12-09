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
}

/** The grip's width, shared with the stylesheet. */
const GRIP_WIDTH = 12

/** Render one knob row. */
export function Knob({ label, value, min, max, step, unit, onChange }: KnobProps) {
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
          onChange={(e) => { onChange(clamp(Number(e.target.value))) }}
        />
        <span className={css.unit}>{unit}</span>
      </span>
    </div>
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

/** Tick mark inside a switch pill. */
export function CheckIcon() {
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M3.5 8l3 3 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}
