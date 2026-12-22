/**
 * The four pages the glass theme's own panel switches between.
 *
 * Every page is a pure view over the injected setters: the layer owns the
 * state, the store mirrors it, and these components only decide how one group
 * of knobs reads. Splitting them out of the page shell keeps the shell about
 * the head card and the tab strip.
 */
import { useRef } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { FollowButton, Knob, fileToDataUrl, readFileAsDataUrl } from './AquaControls.tsx'
import { CrittersSample, MeshSample, PressSample, SpotlightSample, WhaleSample } from './live-samples.tsx'
import { MapToggleIcon, UiMapSection, regionLabelKey, useMapOpen } from './ui-map.tsx'
import { drawableKind, MediaThumb } from './media-thumb.tsx'
import { channelColour, channelOn, hueOf, rotateHue } from './theme-preset.ts'
import type { ThemeSettings } from './theme-preset.ts'
import { REGION_IDS } from './region-tuning.ts'
import type { AquaLocaleKey } from './locales.ts'
import type { SampleTuning } from './live-samples.tsx'
import { glowInk } from './effect-tuning.ts'
import type { EffectId, EffectScheme, EffectTuning } from './effect-tuning.ts'
import { OpenPaneButton } from './side-sheet.tsx'
import type { AquaPageActions } from './panel-page.tsx'
import { saveVideoBlob, saveVideoHandle } from './wallpaper-store.ts'
import type { AquaScheme, AquaWallpaperSettings } from './theme-layer.ts'
import type { AquaPageComponentProps } from './page-props.ts'
import css from './page.module.css'

/**
 * The sample stage's picture.
 *
 * It went through three passes. A smooth gradient looked right but moved almost
 * no pixel when either knob turned, so the sliders read as dead. Two hundred
 * random discs fixed that and looked like confetti. A grey test card with bars
 * measured well and looked worse than the gradient it replaced.
 *
 * This keeps the gradient as the subject — it is what makes the pane read as a
 * piece of deep-sea glass rather than a calibration chart — and adds detail
 * underneath it at a LOW alpha: one diagonal hairline lattice (24px pitch) plus
 * two soft highlights. A 2px blur eats the lattice into a wash and a 30px blur
 * erases it, so the knob still moves something visible; the frost knob veils a
 * picture worth looking at.
 *
 * The stops follow the theme. They are literals inside an SVG data URL, so no
 * custom property can reach them, and a magenta theme was left looking at a blue
 * test card. Rather than state nine new stops per theme, every stop keeps the
 * lightness and saturation it was drawn with and rotates to the theme's hue,
 * which keeps the contrast and the amount of detail the blur has to eat.
 *
 * Built inline as an SVG data URL: no asset ships with the plugin, and the stage
 * works with no wallpaper configured.
 * @param hue - the theme's anchor hue in degrees, or null for the shipped picture.
 * @returns a `url(...)` value for the stage's background image.
 */
function sampleStage(hue: number | null): string {
  // The shipped gradient's own anchor: its deep blue. Rotating from here puts a
  // crimson theme's stage where its crimson belongs.
  const BASE_HUE = 213
  const at = (colour: string): string => (hue === null ? colour : rotateHue(colour, BASE_HUE, hue))
  // Diagonal hairlines, drawn low-contrast and far apart so they read as texture
  // rather than as a grid. Both directions cross the gradient, which is what
  // gives any blur radius an edge to soften in every direction.
  const lattice: string[] = []
  for (let offset = -300; offset < 1100; offset += 24) {
    lattice.push(`<line x1="${offset}" y1="0" x2="${offset + 300}" y2="300" stroke="#ffffff" stroke-width="1" opacity="0.12"/>`)
    lattice.push(`<line x1="${offset}" y1="300" x2="${offset + 300}" y2="0" stroke="${at('#061426')}" stroke-width="1" opacity="0.1"/>`)
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="300" viewBox="0 0 800 300">
    <defs>
      <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${at('#0a1a30')}"/>
        <stop offset="14%" stop-color="${at('#123a6b')}"/>
        <stop offset="30%" stop-color="${at('#2f7bd8')}"/>
        <stop offset="44%" stop-color="${at('#7fc4f2')}"/>
        <stop offset="56%" stop-color="${at('#e8c37a')}"/>
        <stop offset="66%" stop-color="${at('#f2a06b')}"/>
        <stop offset="78%" stop-color="${at('#8f6ff0')}"/>
        <stop offset="90%" stop-color="${at('#4bc39a')}"/>
        <stop offset="100%" stop-color="${at('#0a2033')}"/>
      </linearGradient>
      <radialGradient id="lamp" cx="0.18" cy="0.12" r="0.7">
        <stop offset="0%" stop-color="${at('#dcefff')}" stop-opacity="0.42"/>
        <stop offset="100%" stop-color="${at('#dcefff')}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="glow" cx="0.84" cy="0.9" r="0.55">
        <stop offset="0%" stop-color="${at('#61e0d8')}" stop-opacity="0.3"/>
        <stop offset="100%" stop-color="${at('#61e0d8')}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="800" height="300" fill="url(#sea)"/>
    ${lattice.join('')}
    <rect width="800" height="300" fill="url(#lamp)"/>
    <rect width="800" height="300" fill="url(#glow)"/>
  </svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

/**
 * Page 1 — glass material.
 *
 * A live sample pane sits on a hard-edged test card and reads the two knobs
 * exactly as the real panes do, so the numbers are never abstract.
 * @param props - the page's injected setters and store.
 * @returns the material page.
 */
export function MaterialPage(props: AquaPageComponentProps & { pageActions?: AquaPageActions }) {
  const { t, setBlur, setFrost, setGlassBrightness, setMenuOpacity, useStore, pageActions } = props
  const blur = useStore(s => s.blur)
  const frost = useStore(s => s.frost)
  const dark = useStore(s => s.dark)
  const glassBrightness = useStore(s => s.glassBrightness) ?? { light: 0, dark: 0 }
  const menuOpacity = useStore(s => s.menuOpacity) ?? 60
  const theme = useStore(s => s.theme)
  const stage = sampleStage(hueOf(theme))
  const scheme = dark ? 'dark' : 'light'
  const [mapOpen, toggleMap] = useMapOpen()

  return (
    <>
      <section className={css.section} data-dsh-theme-card>
        <div className={css.sectionTitle}>{t('aqua.materialCard')}</div>
        <div className={css.sampleStage} style={{ backgroundImage: stage }}>
          <div className={css.samplePane}>
            <div className={css.sampleTitle}>{t('aqua.materialSample')}</div>
            <div className={css.sampleBody}>{t('aqua.materialSampleText')}</div>
          </div>
        </div>
        <Knob label={t('aqua.blur')} value={blur} min={0} max={40} step={0.5} unit="px" onChange={setBlur} />
        <Knob label={t('aqua.frost')} value={frost} min={0} max={100} step={1} unit="%" onChange={setFrost} />
        <Knob
          label={t('aqua.glassBrightness')}
          value={glassBrightness[scheme]}
          min={-100}
          max={100}
          step={1}
          unit="%"
          onChange={(value) => { setGlassBrightness(value, scheme) }}
        />
        <div className={css.sectionHint}>{t('aqua.glassBrightnessHint')}</div>
        <Knob
          label={t('aqua.menuOpacity')}
          value={menuOpacity}
          min={0}
          max={100}
          step={1}
          unit="%"
          onChange={setMenuOpacity}
        />
        <div className={css.sectionHint}>{t('aqua.menuOpacityHint')}</div>
      </section>
      {pageActions !== undefined && (
        <section className={css.section} data-dsh-theme-card>
          <div className={css.sectionTitle}>{t('aqua.blurMapTitle')}</div>
          <div className={css.sectionHint}>{t('aqua.blurMapHint')}</div>
          <button
            type="button"
            className={css.footToggle}
            aria-expanded={mapOpen}
            onClick={toggleMap}
          >
            <MapToggleIcon open={mapOpen} />
            <span>{t('aqua.blurMapTitle')}</span>
          </button>
          {mapOpen && (
            <UiMapSection
              hint={t('aqua.blurMapHint')}
              label={(id) => t(regionLabelKey(id) as AquaLocaleKey)}
              off={[]}
              onPick={pageActions.openBlurPane}
              onPickSession={pageActions.openBlurLayerSession}
              sessionLabel={t('aqua.blurLayerSession')}
            />
          )}
          <div className={css.choices}>
            {(['session', 'sidebar', 'rightbar'] as const).map(layer => (
              <button
                key={layer}
                type="button"
                className={css.choice}
                onClick={() => { pageActions.openBlurLayerPane(layer) }}
              >
                <span className={css.choiceText}>
                  <span className={css.choiceTitle}>
                    {t(layer === 'session' ? 'aqua.blurLayerSession' : layer === 'sidebar' ? 'aqua.blurLayerSidebar' : 'aqua.blurLayerRightbar')}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </>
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
export function BackgroundPage(props: AquaPageComponentProps & { pageActions: AquaPageActions }) {
  const {
    t, setBackground, setFluidHue, setFluidDepth, setBgBrightness, setPreference,
    setWallpaperBlur, setWallpaperFrost, setVideoBlur, setVideoBrightness,
    setEdgeFade, setThemeChannel, useStore, pageActions,
  } = props
  const fluidHue = useStore(s => s.fluidHue)
  const fluidDepth = useStore(s => s.fluidDepth)
  const background = useStore(s => s.background)
  const dark = useStore(s => s.dark)
  const preference = useStore(s => s.preference)
  const brightness = useStore(s => s.bgBrightness)
  const wallpapers = useStore(s => s.wallpapers)
  const edgeFade = useStore(s => s.edgeFade)
  const theme = useStore(s => s.theme)
  // The theme page's fluid channel is this card's follow decision, not a second
  // switch: turning the water off here clears the same flag the summary lists, and
  // turning it back on restores the water. Two independent flags would let the two
  // pages disagree about whether the board is painted by the theme.
  const fluidFollowed = channelOn(theme, 'fluid')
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
          {BACKDROPS.map(entry => (
            <button
              key={entry.id}
              type="button"
              className={background === entry.id ? css.choiceActive : css.choice}
              aria-pressed={background === entry.id}
              onClick={() => { setBackground(entry.id) }}
            >
              <span className={css.choiceIcon}>{entry.icon}</span>
              <span className={css.choiceText}>
                <span className={css.choiceTitle}>{t(entry.title)}</span>
                <span className={css.choiceDesc}>{t(entry.desc)}</span>
              </span>
              {background === entry.id && <span className={css.choiceMark}><SelectedIcon /></span>}
            </button>
          ))}
        </div>
      </section>

      {/* Appearance is not a wallpaper option: the fluid board is tuned per
          scheme too, so the picker belongs above the branch. */}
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

      {background === 'fluid' && (
        <section className={css.section} data-dsh-theme-card>
          <div className={css.rowHead}>
            <span className={css.sectionTitle}>
              {t(activeScheme === 'light' ? 'aqua.backgroundFluidLight' : 'aqua.backgroundFluidDark')}
            </span>
            <FollowButton
              following={fluidFollowed}
              followingLabel={t('aqua.unfollowTheme')}
              followingOffLabel={t('aqua.followTheme')}
              onToggle={() => { setThemeChannel('fluid', !fluidFollowed) }}
              available={theme.preset !== ''}
            />
          </div>
          <div className={css.sectionHint}>
            {theme.preset === ''
              ? t('aqua.followNeedsTheme')
              : t(fluidFollowed ? 'aqua.effectFromThemeHint' : 'aqua.followFreeHint')}
          </div>
          {/* The two knobs stay on screen, greyed out: the numbers are what the
              follow decision is made between, so hiding them would leave the button
              with nothing to explain. Pressing 取消跟随 hands the water back to
              them. */}
          <Knob
            label={t('aqua.fluidHue')}
            value={fluidHue[activeScheme]}
            min={0}
            max={360}
            step={1}
            unit="°"
            onChange={(next) => { setFluidHue(next, activeScheme) }}
            disabled={fluidFollowed}
          />
          <Knob
            label={t('aqua.fluidDepth')}
            value={fluidDepth[activeScheme]}
            min={0}
            max={100}
            step={1}
            unit="%"
            onChange={(next) => { setFluidDepth(next, activeScheme) }}
            disabled={fluidFollowed}
          />
          {/* The veil belongs here too. Brightness is ONE value per scheme and it
              sits over whichever board is painting, so a reader who lowered it
              while a picture was set carried that number to the water — and the
              water card had no knob to raise it back, which is how the fluid board
              "turned black" and stayed black. It is not a theme channel: the theme
              owns the water's colours, this is how much light the page keeps. */}
          <Knob
            label={t('aqua.bgBrightness')}
            value={shown}
            min={bgMin}
            max={bgMax}
            step={1}
            unit="%"
            onChange={(next) => { setBgBrightness(next, activeScheme) }}
          />
          <div className={css.sectionHint}>
            {t(activeScheme === 'dark' ? 'aqua.bgBrightnessHintDark' : 'aqua.bgBrightnessHintLight')}
          </div>
        </section>
      )}

      {(background === 'image' || background === 'video') && (
        <WallpaperSlot
          scheme={activeScheme}
          value={wallpapers[activeScheme]}
          mode={background === 'video' ? 'video' : 'image'}
          hint={t(background === 'video' ? 'aqua.wallpaperVideoHint' : 'aqua.wallpaperHint')}
          t={t}
          openLibrary={pageActions.openLibrary}
          setWallpaperBlur={setWallpaperBlur}
          setWallpaperFrost={setWallpaperFrost}
          setVideoBlur={setVideoBlur}
          setVideoBrightness={setVideoBrightness}
          brightness={shown}
          brightnessMin={bgMin}
          brightnessMax={bgMax}
          setBgBrightness={setBgBrightness}
        />
      )}

      <section className={css.section} data-dsh-theme-card aria-label={t('aqua.edgeFade')}>
        <div className={css.rowHead}>
          <span className={css.rowText}>
            <span className={css.sectionTitle}>{t('aqua.edgeFade')}</span>
            <span className={css.sectionHint}>{t('aqua.edgeFadeDesc')}</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={edgeFade}
            aria-label={t('aqua.edgeFade')}
            className={edgeFade ? `${css.switch} ${css.switchOn}` : css.switch}
            onClick={() => { setEdgeFade(!edgeFade) }}
          >
            <span className={css.switchKnob} />
          </button>
        </div>
      </section>
    </>
  )
}

/** The three backdrops, each with the card that explains what it configures. */
const BACKDROPS = [
  { id: 'fluid' as const, title: 'aqua.backgroundFluid' as const, desc: 'aqua.backgroundFluidDesc' as const, icon: <FluidIcon /> },
  { id: 'image' as const, title: 'aqua.backgroundImage' as const, desc: 'aqua.backgroundImageDesc' as const, icon: <WallpaperIcon /> },
  { id: 'video' as const, title: 'aqua.backgroundVideo' as const, desc: 'aqua.backgroundVideoDesc' as const, icon: <FilmIcon /> },
]

/** A strip of film: the video backdrop's glyph. */
function FilmIcon() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
    <rect x="2.2" y="4.2" width="13.6" height="9.6" rx="2" stroke="currentColor" strokeWidth="1.4" />
    <path d="M5.4 4.2v9.6M12.6 4.2v9.6" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
  </svg>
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
 * One CARD per decoration, not one card holding three rows: each is a separate
 * thing the user turns on, so each gets its own pane with a sample of what it
 * paints above the switch. The samples are static — an animated dot grid would
 * run three canvases on a settings page — but they are drawn from the same
 * ingredients the real decorations use, so the preview is recognisable.
 * @param props - the page's injected setters and store.
 * @returns the ambient page.
 */
/**
 * One effect's tuning, resolved for the scheme on screen.
 *
 * The sample inside a card has to show what the knobs do — that is the whole
 * point of using the real renderer there. So it reads the same per-scheme slot
 * the pane writes, and the custom colour only when custom mode is on: passing
 * the colour unconditionally would paint a custom ink onto a card in
 * 跟随样式 mode, which is the opposite of what the mode says.
 *
 * The theme outranks both. A channel that is on paints the preset's colour no
 * matter what mode the effect is in or what colour was picked by hand — that is
 * exactly what the effect panes show — so a preview that ignored it showed a
 * colour the page was not painting.
 * @param tuning - the whole tuning record from the store.
 * @param id - which effect.
 * @param dark - the resolved scheme.
 * @param theme - the stored theme, or null for a page with no theme to consult.
 * @returns the values the sample should draw with.
 */
function tuningOf(
  tuning: Record<EffectId, EffectTuning>,
  id: EffectId,
  dark: boolean,
  theme: ThemeSettings | null = null,
): SampleTuning {
  const scheme: EffectScheme = dark ? 'dark' : 'light'
  const effect = tuning[id]
  // The channel each effect's ink feeds, where the theme has one. The press has no
  // ink at all, and the glow's channel is separate from its zoom, so the mapping is
  // explicit rather than derived from the id — the same map the pane uses.
  const channel = id === 'critters' ? 'critters' : id === 'mesh' ? 'mesh' : id === 'spotlight' ? 'glow' : null
  const themed = theme !== null && channel !== null ? channelColour(theme, channel, scheme) : ''
  const soften = (colour: string): string => id === 'spotlight' ? glowInk(colour, scheme) : colour
  if (themed !== '') return { scale: effect.scale[scheme], density: effect.density[scheme], colour: soften(themed) }
  // 跟随样式 is the built-in look: the sample shows 1x and the theme's own colour,
  // which is what the page renders in that mode.
  if (effect.mode !== 'custom') return { scale: 1, density: 1, colour: null }
  return {
    scale: effect.scale[scheme],
    density: effect.density[scheme],
    colour: soften(effect.colour[scheme]),
  }
}

export function AmbientPage(props: AquaPageComponentProps & { pageActions: AquaPageActions }) {
  const { t, setWhale, setCritters, setMesh, pageActions, useStore } = props
  const whale = useStore(s => s.whale)
  const critters = useStore(s => s.critters)
  const mesh = useStore(s => s.mesh)
  const dark = useStore(s => s.dark)
  const whaleInk = useStore(s => s.whaleInk)
  const inkLight = useStore(s => s.whaleInkLight)
  const inkDark = useStore(s => s.whaleInkDark)
  const tuning = useStore(s => s.tuning)
  const theme = useStore(s => s.theme)
  // The whale's ink follows its channel like every other colour, so the card's
  // sample paints the preset's colour while the theme owns it. Without this the
  // preview kept the shipped blue and read as a setting that did not work.
  const themeWhale = channelColour(theme, 'whale', dark ? 'dark' : 'light')

  return (
    <>
      <FeatureCard
        title={t('aqua.whale')}
        desc={t('aqua.whaleDesc')}
        on={whale}
        onChange={setWhale}
        sample={(
          <WhaleSample
            dark={dark}
            ink={themeWhale === '' ? whaleInk : 'custom'}
            inkLight={themeWhale === '' ? inkLight : themeWhale}
            inkDark={themeWhale === '' ? inkDark : themeWhale}
          />
        )}
        action={(
          <OpenPaneButton
            label={t('aqua.whalePaneOpen')}
            onClick={pageActions.openWhalePane}
          />
        )}
      />
      <FeatureCard
        title={t('aqua.critters')}
        desc={t('aqua.crittersDesc')}
        on={critters}
        onChange={setCritters}
        sample={<CrittersSample tuning={tuningOf(tuning, 'critters', dark, theme)} />}
        action={(
          <OpenPaneButton
            label={t('aqua.crittersPaneOpen')}
            onClick={pageActions.openCrittersPane}
          />
        )}
        extra={(
          <CritterGlowSwitch t={t} useStore={useStore} setFishGlow={props.setFishGlow} />
        )}
      />
      <FeatureCard
        title={t('aqua.mesh')}
        desc={t('aqua.meshDesc')}
        on={mesh}
        onChange={setMesh}
        sample={<MeshSample dark={dark} tuning={tuningOf(tuning, 'mesh', dark, theme)} />}
        action={(
          <OpenPaneButton
            label={t('aqua.meshPaneOpen')}
            onClick={pageActions.openMeshPane}
          />
        )}
      />
    </>
  )
}

/**
 * Page 4 — hover effects.
 *
 * Same shape as the ambient page: one card per effect, each with its own sample.
 * @param props - the page's injected setters and store.
 * @returns the hover page.
 */
export function HoverPage(props: AquaPageComponentProps & { pageActions: AquaPageActions }) {
  const { t, setSpotlight, setPress, pageActions, useStore } = props
  const spotlight = useStore(s => s.spotlight)
  const press = useStore(s => s.press)
  const dark = useStore(s => s.dark)
  const tuning = useStore(s => s.tuning)
  const regions = useStore(s => s.regions)
  const theme = useStore(s => s.theme)
  // The map draws a switched-off pane hatched rather than dropping it: the pane is
  // still there in the window, and a map missing it would stop matching the window.
  // `=== false` rather than a plain `!`: a record stored before this flag existed
  // has no `enabled` at all, and it must come back switched on.
  const offRegions = REGION_IDS.filter(id => regions[id]?.enabled === false)

  return (
    <>
      <FeatureCard
        title={t('aqua.spotlight')}
        desc={t('aqua.spotlightDesc')}
        on={spotlight}
        onChange={setSpotlight}
        sample={<SpotlightSample tuning={tuningOf(tuning, 'spotlight', dark, theme)} />}
        action={(
          <OpenPaneButton
            label={t('aqua.spotlightPaneOpen')}
            onClick={pageActions.openSpotlightPane}
          />
        )}
      />
      <FeatureCard
        title={t('aqua.press')}
        desc={t('aqua.pressDesc')}
        on={press}
        onChange={setPress}
        sample={<PressSample tuning={tuningOf(tuning, 'press', dark)} />}
        action={(
          <OpenPaneButton
            label={t('aqua.pressPaneOpen')}
            onClick={pageActions.openPressPane}
          />
        )}
        footToggle={t('aqua.mapTitle')}
        footer={(
          <UiMapSection
            hint={t('aqua.mapHint')}
            label={(id) => t(regionLabelKey(id) as AquaLocaleKey)}
            off={offRegions}
            onPick={pageActions.openRegionPane}
          />
        )}
      />
    </>
  )
}

/** One feature card: title, description, a sample of the effect, then the switch. */
interface FeatureCardProps {
  title: string
  desc: string
  on: boolean
  onChange: (value: boolean) => void
  /** The static preview of what the switch turns on. */
  sample: ReactNode
  /**
   * Optional trailing control on the title row. Used for the arrow that opens
   * the card's own pane; cards without a pane pass nothing and look unchanged.
   */
  action?: ReactNode
  /**
   * Optional control on the LEFT of the foot row, with the switch on the right.
   *
   * A button rather than a block: it is a second switch-like affordance, and the
   * row is where the reader already is after reading the sample.
   */
  footToggle?: string
  /**
   * Optional block under the foot row, shown only while `footToggle` is open.
   *
   * The press card uses it for the window map. A card that only needs words and a
   * switch passes nothing, so the slot costs the other four cards nothing.
   */
  footer?: ReactNode
  /**
   * Optional secondary switch, between the sample and the foot row.
   *
   * A second switch on the same card used to mean a second card, which read as a
   * second feature. This one governs how the feature above it behaves, so it sits
   * inside that card and reads as its setting.
   */
  extra?: ReactNode
}

function FeatureCard({ title, desc, on, onChange, sample, action, footToggle, footer, extra }: FeatureCardProps) {
  const [open, toggle] = useMapOpen()
  return (
    <section
      className={on ? `${css.section} ${css.sectionOff}` : css.section}
      data-dsh-theme-card
      aria-label={title}
    >
      <div className={css.cardHead}>
        <div className={css.cardHeadText}>
          <div className={css.sectionTitle}>{title}</div>
          <div className={css.sectionHint}>{desc}</div>
        </div>
        {action}
      </div>
      {/* The sample dims with the switch: an off feature still shows what it is,
          but it should not look live. */}
      <div className={css.sampleFrame} aria-hidden="true" data-sample-off={on ? undefined : ''}>
        {sample}
      </div>
      {extra}
      <div className={css.featureFoot}>
        {footToggle === undefined ? <span /> : (
          <button
            type="button"
            className={css.footToggle}
            aria-expanded={open}
            onClick={toggle}
          >
            <MapToggleIcon open={open} />
            <span>{footToggle}</span>
          </button>
        )}
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={title}
          className={on ? `${css.switch} ${css.switchOn}` : css.switch}
          onClick={() => { onChange(!on) }}
        >
          <span className={css.switchKnob} />
        </button>
      </div>
      {open ? footer : null}
    </section>
  )
}

/**
 * The fish rim-glow switch, shown inside the critters card.
 *
 * A `drop-shadow` filter re-rasterises the fish every frame, so the switch ships
 * off and only the reader who wants the white rim on a bright photo turns it on.
 */
function CritterGlowSwitch(props: {
  t: AquaPageComponentProps['t']
  useStore: AquaPageComponentProps['useStore']
  setFishGlow: AquaPageComponentProps['setFishGlow']
}): ReactElement {
  const { t, useStore, setFishGlow } = props
  const on = useStore(s => s.fishGlow)
  return (
    <div className={css.channelRow}>
      <span className={css.channelText}>
        <span className={css.channelLabel}>{t('aqua.fishGlow')}</span>
        <span className={css.channelHint}>{t('aqua.fishGlowDesc')}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={t('aqua.fishGlow')}
        className={on ? `${css.switch} ${css.switchOn}` : css.switch}
        onClick={() => { setFishGlow(!on) }}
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
  /** Which media the reader chose, which is what the card's words follow. */
  mode: 'image' | 'video'
  /** The one line under the title that explains the per-scheme split. */
  hint: string
  t: AquaPageComponentProps['t']
  /** Open the backdrop library drawer. */
  openLibrary: () => void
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
    scheme, value, hint, t, openLibrary, mode,
    brightness, brightnessMin, brightnessMax, setBgBrightness,
  } = props
  // What the reader is editing, from the source they chose. The copy and the knobs read
  // this one, not the marker: in film mode with an empty slot every word was still
  // about a wallpaper and the card offered blur and frost for a film that is not
  // there yet. The preview keeps reading the marker, because that is the media.
  const film = mode === 'video'
  const title = t(film
    ? (scheme === 'light' ? 'aqua.videoLight' : 'aqua.videoDark')
    : (scheme === 'light' ? 'aqua.wallpaperLight' : 'aqua.wallpaperDark'))
  const empty = t(film ? 'aqua.videoEmpty' : 'aqua.wallpaperEmpty')
  const opener = t(film ? 'aqua.videoOpen' : 'aqua.libOpen')

  return (
    // The card itself, not a card inside a card: the block used to render a
    // `.slot` frame inside the section's own glass pane, so the wallpaper
    // branch showed two nested outlines with the title printed twice.
    <section className={css.section} data-dsh-theme-card role="group" aria-label={title}>
      <div className={css.slotHead}>
        <span className={css.sectionTitle}>{title}</span>
        <span className={css.badge}>{t('aqua.wallpaperActive')}</span>
      </div>
      <div className={css.sectionHint}>{hint}</div>

      {/* The preview is the point of the knobs: it shows the same media under
          the same blur and frost the page will paint. */}
            {/* The preview and the library button share one row, with the button on the
          right: a button under the preview pushed the knobs below the fold on a
          laptop, and the preview is tall enough to carry it beside. */}
      <div className={css.slotRow}>
        {value.image === '' ? (
          <div className={css.slotEmpty}>{empty}</div>
        ) : (
          <div className={css.slotPreview}>
            {/* The same resolution the page behind this card uses: a preset is a
                generated data URL, a library entry is a blob read out of IndexedDB.
                The plate stands in only for the markers this component cannot read
                itself, which is why picking a picture now shows the picture. */}
            <MediaThumb
              marker={value.image}
              kind={drawableKind(value.image)}
              className={css.slotMedia}
              plateClassName={css.slotPlate}
            />
            <span className={css.slotVeil} style={{ opacity: value.frost / 100 }} />
          </div>
        )}
        {/* One button, because picking is now the drawer's job: the whole library —
            presets, pictures, films, the add tiles and the per-entry × — is there,
            and a second copy of it in this card made two places to do one thing. */}
        <div className={css.slotActions}>
          <button type="button" className={css.libOpen} onClick={openLibrary}>
            {opener}
          </button>
        </div>
      </div>

      {/* Blur, frost and brightness act on the same picture, so they sit
          together. A video plays clear, so its pair is blur + brightness. */}
      {!film && (
        <>
          <Knob label={t('aqua.wallpaperBlur')} value={value.blur} min={0} max={40} step={0.5} unit="px"
            onChange={(next) => { props.setWallpaperBlur(next, scheme) }} />
          <Knob label={t('aqua.wallpaperFrost')} value={value.frost} min={0} max={100} step={1} unit="%"
            onChange={(next) => { props.setWallpaperFrost(next, scheme) }} />
        </>
      )}
      {film && (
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
      {film && <div className={css.sectionHint}>{t('aqua.videoHint')}</div>}
    </section>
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
