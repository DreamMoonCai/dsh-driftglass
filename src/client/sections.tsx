/**
 * The four pages the glass theme's own panel switches between.
 *
 * Every page is a pure view over the injected setters: the layer owns the
 * state, the store mirrors it, and these components only decide how one group
 * of knobs reads. Splitting them out of the page shell keeps the shell about
 * the head card and the tab strip.
 */
import { useRef } from 'react'
import { Knob, fileToDataUrl, readFileAsDataUrl } from './AquaControls.tsx'
import { saveVideoBlob, saveVideoHandle } from './wallpaper-store.ts'
import type { AquaScheme, AquaWallpaperSettings } from './theme-layer.ts'
import type { AquaPageComponentProps } from './page-props.ts'
import css from './page.module.css'

/**
 * The sample stage's picture.
 *
 * The first version put the sample pane on a smooth gradient, so the blur knob
 * had almost nothing to blur and the frost knob had nothing to veil: dragging
 * either barely changed a pixel. This is the opposite — hard colour bands, a
 * dense field of small discs, and thin white stripes, all at very different
 * scales. Any blur radius and any frost amount now move the picture visibly,
 * which is the whole point of a sample.
 *
 * Built inline as an SVG data URL: no asset ships with the plugin, and the stage
 * works with no wallpaper configured.
 */
const SAMPLE_STAGE = (() => {
  const discs: string[] = []
  const palette = ['#2f7bd8', '#7fc4f2', '#f2b53f', '#f27141', '#4bc39a', '#8f6ff0', '#ffffff']
  for (let index = 0; index < 210; index += 1) {
    // Deterministic pseudo-random: the picture must not change between renders.
    const seed = (index * 9301 + 49297) % 233280
    const rand = (offset: number): number => ((seed * (offset + 1)) % 233280) / 233280
    const x = Math.round(rand(0) * 800)
    const y = Math.round(rand(3) * 300)
    const r = 3 + Math.round(rand(7) * 11)
    const fill = palette[index % palette.length]
    discs.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="0.78"/>`)
  }
  const stripes: string[] = []
  for (let index = 0; index < 14; index += 1) {
    const x = index * 58 + 12
    stripes.push(`<rect x="${x}" y="0" width="2.5" height="300" fill="#ffffff" opacity="0.5"/>`)
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="300" viewBox="0 0 800 300">
    <defs>
      <linearGradient id="bands" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#123a6b"/>
        <stop offset="18%" stop-color="#2f7bd8"/>
        <stop offset="34%" stop-color="#7fc4f2"/>
        <stop offset="48%" stop-color="#f2b53f"/>
        <stop offset="62%" stop-color="#f27141"/>
        <stop offset="76%" stop-color="#8f6ff0"/>
        <stop offset="90%" stop-color="#4bc39a"/>
        <stop offset="100%" stop-color="#0d2036"/>
      </linearGradient>
    </defs>
    <rect width="800" height="300" fill="url(#bands)"/>
    ${stripes.join('')}
    ${discs.join('')}
  </svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
})()

/** Schemes whose wallpapers are stored separately. */
const SCHEMES: readonly AquaScheme[] = ['light', 'dark']

/**
 * Page 1 — glass material.
 *
 * A live sample pane sits on a hard-edged test picture and reads the two knobs
 * exactly as the real panes do, so the numbers are never abstract.
 * @param props - the page's injected setters and store.
 * @returns the material page.
 */
export function MaterialPage(props: AquaPageComponentProps) {
  const { t, setBlur, setFrost, useStore } = props
  const blur = useStore(s => s.blur)
  const frost = useStore(s => s.frost)

  return (
    <section className={css.section} data-dsh-theme-card>
      <div className={css.sectionTitle}>{t('aqua.materialCard')}</div>
      <div className={css.sampleStage} style={{ backgroundImage: SAMPLE_STAGE }}>
        <div className={css.samplePane}>
          <div className={css.sampleTitle}>{t('aqua.materialSample')}</div>
          <div className={css.sampleBody}>{t('aqua.materialSampleText')}</div>
        </div>
      </div>
      <Knob label={t('aqua.blur')} value={blur} min={0} max={40} step={0.5} unit="px" onChange={setBlur} />
      <Knob label={t('aqua.frost')} value={frost} min={0} max={100} step={1} unit="%" onChange={setFrost} />
    </section>
  )
}

/**
 * Page 2 — backdrop.
 *
 * The source picker first; then the branch it selects. The wallpaper branch
 * opens with the DSH appearance picker, because which scheme is painting is what
 * decides which customization below applies — and the page then shows THAT
 * scheme's slot only, rather than two blocks side by side where one cannot
 * affect what is on screen.
 *
 * The appearance row writes through the theme service, so the bubble in
 * Settings → Appearance moves with it; it is not a second setting.
 * @param props - the page's injected setters and store.
 * @returns the backdrop page.
 */
export function BackgroundPage(props: AquaPageComponentProps) {
  const {
    t, setBackground, setFluidHue, setFluidDepth, setBgBrightness, setPreference,
    setWallpaper, setWallpaperBlur, setWallpaperFrost, setVideoBlur, setVideoBrightness,
    useStore,
  } = props
  const fluidHue = useStore(s => s.fluidHue)
  const fluidDepth = useStore(s => s.fluidDepth)
  const background = useStore(s => s.background)
  const dark = useStore(s => s.dark)
  const preference = useStore(s => s.preference)
  const brightness = useStore(s => s.bgBrightness)
  const wallpapers = useStore(s => s.wallpapers)
  // The scheme whose slot currently paints the page. With `system` this is
  // whichever the OS resolved to, which is exactly the one the user sees.
  const activeScheme: AquaScheme = dark ? 'dark' : 'light'

  // Each scheme only offers the half that makes sense for its board: dark
  // darkens (0-50), light brightens (50-100). The values are stored per scheme,
  // so tuning one never moves the other.
  const bgMin = dark ? 0 : 50
  const bgMax = dark ? 50 : 100
  const shown = Math.min(bgMax, Math.max(bgMin, brightness[activeScheme]))

  return (
    <>
      <section className={css.section} data-dsh-theme-card>
        <div className={css.sectionTitle}>{t('aqua.backdropPick')}</div>
        <div className={css.choices}>
          <button
            type="button"
            className={background === 'fluid' ? css.choiceActive : css.choice}
            aria-pressed={background === 'fluid'}
            onClick={() => { setBackground('fluid') }}
          >
            <span className={css.choiceIcon}><FluidIcon /></span>
            <span className={css.choiceText}>
              <span className={css.choiceTitle}>{t('aqua.backgroundFluid')}</span>
              <span className={css.choiceDesc}>{t('aqua.backgroundFluidDesc')}</span>
            </span>
            {background === 'fluid' && <span className={css.choiceMark}><SelectedIcon /></span>}
          </button>
          <button
            type="button"
            className={background === 'wallpaper' ? css.choiceActive : css.choice}
            aria-pressed={background === 'wallpaper'}
            onClick={() => { setBackground('wallpaper') }}
          >
            <span className={css.choiceIcon}><WallpaperIcon /></span>
            <span className={css.choiceText}>
              <span className={css.choiceTitle}>{t('aqua.backgroundWallpaper')}</span>
              <span className={css.choiceDesc}>{t('aqua.backgroundWallpaperDesc')}</span>
            </span>
            {background === 'wallpaper' && <span className={css.choiceMark}><SelectedIcon /></span>}
          </button>
        </div>
      </section>

      {background === 'fluid' && (
        <section className={css.section} data-dsh-theme-card>
          <div className={css.sectionTitle}>{t('aqua.backgroundFluid')}</div>
          <Knob label={t('aqua.fluidHue')} value={fluidHue} min={0} max={360} step={1} unit="°" onChange={setFluidHue} />
          <Knob label={t('aqua.fluidDepth')} value={fluidDepth} min={0} max={100} step={1} unit="%" onChange={setFluidDepth} />
        </section>
      )}

      {background === 'wallpaper' && (
        <>
          <section className={css.section} data-dsh-theme-card>
            <div className={css.sectionTitle}>{t('aqua.appearance')}</div>
            <div className={css.appearanceChoices} role="group" aria-label={t('aqua.appearance')}>
              {APPEARANCE.map(option => (
                <button
                  key={option.id}
                  type="button"
                  className={preference === option.id ? css.appearanceActive : css.appearance}
                  aria-pressed={preference === option.id}
                  onClick={() => { setPreference(option.id) }}
                >
                  <span className={css.appearanceGlyph}>{option.icon}</span>
                  {t(option.key)}
                </button>
              ))}
            </div>
            <div className={css.sectionHint}>
              {preference === 'system'
                ? `${t('aqua.appearanceHint')} · ${t(dark ? 'aqua.appearanceDark' : 'aqua.appearanceLight')}`
                : t('aqua.appearanceHint')}
            </div>
          </section>

          <section className={css.section} data-dsh-theme-card>
            <div className={css.sectionTitle}>
              {t(activeScheme === 'light' ? 'aqua.wallpaperLight' : 'aqua.wallpaperDark')}
            </div>
            <div className={css.sectionHint}>{t('aqua.wallpaperHint')}</div>
            <WallpaperSlot
              scheme={activeScheme}
              value={wallpapers[activeScheme]}
              t={t}
              setWallpaper={setWallpaper}
              setBackground={setBackground}
              setWallpaperBlur={setWallpaperBlur}
              setWallpaperFrost={setWallpaperFrost}
              setVideoBlur={setVideoBlur}
              setVideoBrightness={setVideoBrightness}
              brightness={shown}
              brightnessMin={bgMin}
              brightnessMax={bgMax}
              setBgBrightness={setBgBrightness}
            />
          </section>
        </>
      )}
    </>
  )
}

/** The three built-in DSH appearance preferences, with their glyphs. */
const APPEARANCE = [
  { id: 'light' as const, key: 'aqua.appearanceLight' as const, icon: <SunIcon /> },
  { id: 'dark' as const, key: 'aqua.appearanceDark' as const, icon: <MoonIcon /> },
  { id: 'system' as const, key: 'aqua.appearanceSystem' as const, icon: <AutoIcon /> },
]

/**
 * Page 3 — ambient decorations.
 *
 * One row per switch, each with the sentence that says what it actually
 * paints. No knobs: these are boolean and the point is deciding whether the
 * page has them at all.
 * @param props - the page's injected setters and store.
 * @returns the ambient page.
 */
export function AmbientPage(props: AquaPageComponentProps) {
  const { t, setWhale, setCritters, setMesh, useStore } = props
  const whale = useStore(s => s.whale)
  const critters = useStore(s => s.critters)
  const mesh = useStore(s => s.mesh)

  return (
    <section className={css.section} data-dsh-theme-card>
      <div className={css.sectionTitle}>{t('aqua.decorAmbient')}</div>
      <div className={css.sectionHint}>{t('aqua.ambientHint')}</div>
      <div className={css.rowList}>
        <SwitchRow label={t('aqua.whale')} desc={t('aqua.whaleDesc')} on={whale} onChange={setWhale} />
        <SwitchRow label={t('aqua.critters')} desc={t('aqua.crittersDesc')} on={critters} onChange={setCritters} />
        <SwitchRow label={t('aqua.mesh')} desc={t('aqua.meshDesc')} on={mesh} onChange={setMesh} />
      </div>
    </section>
  )
}

/**
 * Page 4 — hover effects.
 * @param props - the page's injected setters and store.
 * @returns the hover page.
 */
export function HoverPage(props: AquaPageComponentProps) {
  const { t, setSpotlight, setPress, setEdgeFade, useStore } = props
  const spotlight = useStore(s => s.spotlight)
  const press = useStore(s => s.press)
  const edgeFade = useStore(s => s.edgeFade)

  return (
    <section className={css.section} data-dsh-theme-card>
      <div className={css.sectionTitle}>{t('aqua.decorHover')}</div>
      <div className={css.sectionHint}>{t('aqua.hoverHint')}</div>
      <div className={css.rowList}>
        <SwitchRow label={t('aqua.spotlight')} desc={t('aqua.spotlightDesc')} on={spotlight} onChange={setSpotlight} />
        <SwitchRow label={t('aqua.press')} desc={t('aqua.pressDesc')} on={press} onChange={setPress} />
        <SwitchRow label={t('aqua.edgeFade')} desc={t('aqua.edgeFadeDesc')} on={edgeFade} onChange={setEdgeFade} />
      </div>
    </section>
  )
}

/** One labelled switch row: title, one-line description, switch on the right. */
interface SwitchRowProps {
  label: string
  desc: string
  on: boolean
  onChange: (value: boolean) => void
}

function SwitchRow({ label, desc, on, onChange }: SwitchRowProps) {
  return (
    <div className={css.row}>
      <span className={css.rowText}>
        <span className={css.rowLabel}>{label}</span>
        <span className={css.rowDesc}>{desc}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        className={on ? `${css.switch} ${css.switchOn}` : css.switch}
        onClick={() => { onChange(!on) }}
      >
        <span className={css.switchKnob} />
      </button>
    </div>
  )
}

/** Props of one scheme's wallpaper block. */
interface WallpaperSlotProps {
  /** Which scheme this block edits. */
  scheme: AquaScheme
  /** Stored settings for this scheme's slot. */
  value: AquaWallpaperSettings
  t: AquaPageComponentProps['t']
  setWallpaper: AquaPageComponentProps['setWallpaper']
  setBackground: AquaPageComponentProps['setBackground']
  setWallpaperBlur: AquaPageComponentProps['setWallpaperBlur']
  setWallpaperFrost: AquaPageComponentProps['setWallpaperFrost']
  setVideoBlur: AquaPageComponentProps['setVideoBlur']
  setVideoBrightness: AquaPageComponentProps['setVideoBrightness']
  /** This scheme's backdrop brightness, and the half of the range it offers. */
  brightness: number
  brightnessMin: number
  brightnessMax: number
  setBgBrightness: AquaPageComponentProps['setBgBrightness']
}

/**
 * One scheme's wallpaper block: a live preview, the pickers, then every knob
 * that acts on what the preview shows.
 *
 * Brightness belongs here rather than in a separate card: it is the third knob
 * on the same picture (blur, frost, brightness), and it is stored per scheme
 * exactly like the media and its blur/frost. Splitting it out made it look like
 * a global setting that applied to both schemes at once, which it never did.
 */
function WallpaperSlot(props: WallpaperSlotProps) {
  const {
    scheme, value, t, setWallpaper, setBackground,
    brightness, brightnessMin, brightnessMax, setBgBrightness,
  } = props
  const fileRef = useRef<HTMLInputElement | null>(null)
  const videoRef = useRef<HTMLInputElement | null>(null)
  // Videos are `idb:` blobs, `fsa:` remembered-file handles, or legacy
  // `data:video/` URLs.
  const isVideo = value.image.startsWith('data:video/') || value.image.startsWith('idb:') || value.image.startsWith('fsa:')

  /** Pick a video. Chromium: File System Access — the browser remembers the
   *  file authorization, so later visits re-read the ORIGINAL file with no
   *  storage copy. Other browsers fall back to the plain file input. */
  const pickVideo = (): void => {
    if (window.showOpenFilePicker !== undefined) {
      void (async () => {
        try {
          const [handle] = await window.showOpenFilePicker({
            multiple: false,
            types: [{ description: 'Video', accept: { 'video/*': ['.mp4', '.webm', '.ogg', '.mov', '.m4v', '.mkv'] } }],
          })
          if (handle === undefined) return
          if (await saveVideoHandle(handle, scheme)) {
            setWallpaper(`fsa:${handle.name}`, scheme)
          } else {
            // idb unavailable — degrade to the blob store / data URL path.
            const file = await handle.getFile()
            void saveVideoBlob(file).then((id) => {
              if (id !== '') setWallpaper(id, scheme)
              else void readFileAsDataUrl(file).then((source) => { setWallpaper(source, scheme) })
            })
          }
        } catch (error) {
          // Electron or browser policy may expose the API but reject it for
          // this origin. A normal file input is still available in that case.
          if (error instanceof DOMException && error.name === 'AbortError') return
          videoRef.current?.click()
        }
      })()
    } else {
      videoRef.current?.click()
    }
  }

  return (
    <div className={css.slot} role="group" aria-label={t(scheme === 'light' ? 'aqua.wallpaperLight' : 'aqua.wallpaperDark')}>
      <div className={css.slotHead}>
        <span className={css.slotLabel}>{t(scheme === 'light' ? 'aqua.wallpaperLight' : 'aqua.wallpaperDark')}</span>
        <span className={css.badge}>{t('aqua.wallpaperActive')}</span>
      </div>

      {/* The preview is the point of the knobs: it shows the same media under
          the same blur and frost the page will paint. */}
      {value.image === '' ? (
        <div className={css.slotEmpty}>{t('aqua.wallpaperEmpty')}</div>
      ) : (
        <div className={css.slotPreview}>
          {isVideo ? (
            <video className={css.slotMedia} src={value.image.startsWith('data:') ? value.image : undefined} muted playsInline />
          ) : (
            <img className={css.slotMedia} src={value.image} alt="" />
          )}
          <span className={css.slotVeil} style={{ opacity: value.frost / 100 }} />
        </div>
      )}

      <div className={css.pickRow}>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className={css.fileInput}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file !== undefined) {
              void fileToDataUrl(file).then((source) => { setWallpaper(source, scheme) })
            }
            e.target.value = ''
          }}
        />
        <input
          ref={videoRef}
          type="file"
          accept="video/mp4,video/webm,video/ogg,video/quicktime"
          className={css.fileInput}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file !== undefined) {
              // ALWAYS persist videos in IndexedDB: even a small video's data
              // URL can blow the localStorage quota (base64 inflates 33%),
              // which would silently lose the wallpaper on the next reload.
              // Only when idb is unavailable do we fall back to the data URL.
              void saveVideoBlob(file).then((id) => {
                if (id !== '') {
                  setWallpaper(id, scheme)
                } else {
                  void readFileAsDataUrl(file).then((source) => { setWallpaper(source, scheme) })
                }
              })
            }
            e.target.value = ''
          }}
        />
        <button type="button" className={css.pickButton} onClick={() => { fileRef.current?.click() }}>
          {t('aqua.chooseImage')}
        </button>
        <button type="button" className={css.pickButton} onClick={pickVideo}>
          {t('aqua.chooseVideo')}
        </button>
        {value.image !== '' && (
          <button
            type="button"
            className={css.deleteButton}
            onClick={() => {
              setWallpaper('', scheme)
              setBackground('fluid')
            }}
          >
            {t('aqua.deleteWallpaper')}
          </button>
        )}
      </div>

      {/* Blur, frost and brightness act on the same picture, so they sit
          together. A video plays clear, so its pair is blur + brightness. */}
      {!isVideo && (
        <>
          <Knob label={t('aqua.wallpaperBlur')} value={value.blur} min={0} max={40} step={0.5} unit="px"
            onChange={(next) => { props.setWallpaperBlur(next, scheme) }} />
          <Knob label={t('aqua.wallpaperFrost')} value={value.frost} min={0} max={100} step={1} unit="%"
            onChange={(next) => { props.setWallpaperFrost(next, scheme) }} />
        </>
      )}
      {isVideo && (
        <>
          <Knob label={t('aqua.videoBlur')} value={value.videoBlur} min={0} max={40} step={0.5} unit="px"
            onChange={(next) => { props.setVideoBlur(next, scheme) }} />
          <Knob label={t('aqua.videoBrightness')} value={value.videoBrightness} min={0} max={100} step={1} unit="%"
            onChange={(next) => { props.setVideoBrightness(next, scheme) }} />
        </>
      )}
      <Knob
        label={t('aqua.bgBrightness')}
        value={brightness}
        min={brightnessMin}
        max={brightnessMax}
        step={1}
        unit="%"
        onChange={(next) => { setBgBrightness(next, scheme) }}
      />
      <div className={css.sectionHint}>
        {t(scheme === 'dark' ? 'aqua.bgBrightnessHintDark' : 'aqua.bgBrightnessHintLight')}
      </div>
      {isVideo && <div className={css.sectionHint}>{t('aqua.videoHint')}</div>}
    </div>
  )
}

/** Two drifting wave lines — the fluid board's glyph. */
function FluidIcon() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
    <path d="M2 6.5c1.6-1.6 3.2-1.6 4.8 0s3.2 1.6 4.8 0 3.2-1.6 4.4 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M2 11.5c1.6-1.6 3.2-1.6 4.8 0s3.2 1.6 4.8 0 3.2-1.6 4.4 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
  </svg>
}

/** A framed picture — the wallpaper glyph. */
function WallpaperIcon() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
    <rect x="2.2" y="3.2" width="13.6" height="11.6" rx="2.4" stroke="currentColor" strokeWidth="1.4" />
    <circle cx="6.6" cy="7.2" r="1.3" fill="currentColor" opacity="0.75" />
    <path d="M3.4 12.6l3.5-3.2 2.6 2.2 2.4-2.6 2.7 3.1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

/** A sun for the light scheme. */
function SunIcon() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
    <circle cx="9" cy="9" r="3.4" stroke="currentColor" strokeWidth="1.4" />
    <path d="M9 1.8v1.7M9 14.5v1.7M1.8 9h1.7M14.5 9h1.7M3.9 3.9l1.2 1.2M12.9 12.9l1.2 1.2M14.1 3.9l-1.2 1.2M5.1 12.9l-1.2 1.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
}

/** A crescent for the dark scheme. */
function MoonIcon() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
    <path d="M14.2 11.4A6 6 0 0 1 6.6 3.8a6 6 0 1 0 7.6 7.6z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
}

/** A half-filled circle for "follow the system". */
function AutoIcon() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
    <circle cx="9" cy="9" r="6.2" stroke="currentColor" strokeWidth="1.4" />
    <path d="M9 2.8a6.2 6.2 0 0 1 0 12.4z" fill="currentColor" opacity="0.85" />
  </svg>
}

/** A tick, drawn in the selected card's corner. */
function SelectedIcon() {
  return <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none">
    <path d="M3.5 8.4l3 3 5.8-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}
