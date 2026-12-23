/**
 * Aqua client plugin body: the toggleable glassmorphism skin. Owns the durable
 * enable flag (localStorage), applies/retracts the theme layer through
 * {@link AquaLayer}, and registers the theme's own page in the left rail.
 * One click on the master switch returns the stock UI (every layer is an
 * effect, disposed on flip).
 */
import type { Context as ClientContext } from '@deepseek-ai/cordis'
import type { BoundActions } from '@deepseek-ai/dsh-client-ui-slots'
// Type-only: pulls the `settings.general.item` SlotMap merge.
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import { AquaPanelIcon, AquaPanelPage } from './panel-page.tsx'
import { HostFontSizeNotice } from './host-font-size.tsx'
import type { AquaPageInjected } from './page-props.ts'
import { createAquaRowStore, type AquaSettingsPayload } from './settings-store.ts'
import { en, NS, zh } from './locales.ts'
import { AquaLayer } from './theme-layer.ts'
// Side-effect imports: the theme-layer stylesheet (unloaded with the plugin)
// and the self-hosted Space Grotesk @font-face (no shell dependency).
import './aqua.module.css'
import './fonts.module.css'

/** Required services: theme override stack plus the settings-card surfaces. */
export const inject = ['theme', 'slots', 'locale']

/**
 * Client plugin body.
 * @param ctx - client cordis context.
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => {
    const disposers = [ctx.locale.register(NS, { zh, en }), ctx.locale.register(NS, 'zh-CN', zh)]
    return () => { for (const dispose of disposers) dispose() }
  }, 'ui-aqua: settings dictionaries')

  // The layer owns its lifecycle: enable flag, token stack, and CSS attribute
  // are all effects released on disable/dispose.
  const layer = new AquaLayer(ctx)

  // The switch and the knobs share one mirror of the layer state.
  const appearanceStore = createAquaRowStore()
  let appearanceBound: BoundActions<typeof appearanceStore> | undefined
  let revision = 0
  const payload = (): AquaSettingsPayload => {
    const s = layer.getSettings()
    return {
      enabled: layer.getEnabled(),
      blur: s.blur,
      frost: s.frost,
      glassBrightness: s.glassBrightness,
      menuOpacity: s.menuOpacity,
      fluidHue: s.fluidHue,
      fluidDepth: s.fluidDepth,
      // The page shows one source at a time, so the mirror carries that source's
      // pair: the fluid card and the wallpaper card each read their own numbers
      // without the store having to know which card is on screen.
      bgBrightness: {
        light: s.bgBrightness[s.background].light,
        dark: s.bgBrightness[s.background].dark,
      },
      dark: layer.getDark(),
      preference: layer.getPreference(),
      background: s.background,
      wallpapers: s.wallpapers,
      whale: s.whale,
      whaleInk: s.whaleInk,
      whaleInkLight: s.whaleInkLight,
      whaleInkDark: s.whaleInkDark,
      critters: s.critters,
      mesh: s.mesh,
      spotlight: s.spotlight,
      press: s.press,
      pressStill: s.pressStill,
      pressStillMs: s.pressStillMs,
      edgeFade: s.edgeFade,
      fishGlow: s.fishGlow,
      liquid: s.liquid,
      tuning: s.tuning,
      regions: s.regions,
      blurLayers: s.blurLayers,
      blurRegions: s.blurRegions,
      fonts: s.fonts,
      fontSizes: layer.getFontSizes(),
      typography: s.typography,
      text: s.text,
      theme: s.theme,
      library: layer.getLibrary(),
    }
  }
  const sync = (): void => {
    const next = payload()
    appearanceBound?.sync(next, revision)
    revision += 1
  }
  ctx.effect(() => layer.subscribe(sync), 'ui-aqua: shared settings sync')
  // The Appearance switch flips which brightness slot paints and which half of
  // its knob is offered; re-sync the page so it re-renders with the new range.
  ctx.effect(() => ctx.on('theme/change', () => { sync() }), 'ui-aqua: appearance scheme sync')

  const appearanceInjected = (actions: BoundActions<typeof appearanceStore>): AquaPageInjected => {
    appearanceBound = actions
    sync()
    return {
      setEnabled: (enabled) => {
        layer.setEnabled(enabled)
        sync()
      },
      setBlur: (blur) => {
        layer.setBlur(blur)
        sync()
      },
      setFrost: (frost) => {
        layer.setFrost(frost)
        sync()
      },
      setGlassBrightness: (value, scheme) => {
        layer.setGlassBrightness(value, scheme)
        sync()
      },
      setMenuOpacity: (value) => {
        layer.setMenuOpacity(value)
        sync()
      },
      setBlurRegionMode: (id, mode) => {
        layer.setBlurRegionMode(id, mode)
        sync()
      },
      setBlurRegionBlur: (id, value, scheme) => {
        layer.setBlurRegionBlur(id, value, scheme)
        sync()
      },
      setBlurRegionFrost: (id, value, scheme) => {
        layer.setBlurRegionFrost(id, value, scheme)
        sync()
      },
      setBlurRegionBrightness: (id, value, scheme) => {
        layer.setBlurRegionBrightness(id, value, scheme)
        sync()
      },
      setBlurLayerMode: (layerId, mode) => {
        layer.setBlurLayerMode(layerId, mode)
        sync()
      },
      setBlurLayerBlur: (layerId, value, scheme) => {
        layer.setBlurLayerBlur(layerId, value, scheme)
        sync()
      },
      setBlurLayerFrost: (layerId, value, scheme) => {
        layer.setBlurLayerFrost(layerId, value, scheme)
        sync()
      },
      setBlurLayerBrightness: (layerId, value, scheme) => {
        layer.setBlurLayerBrightness(layerId, value, scheme)
        sync()
      },
      setFluidHue: (fluidHue, scheme) => {
        layer.setFluidHue(fluidHue, scheme)
        sync()
      },
      setFluidDepth: (fluidDepth, scheme) => {
        layer.setFluidDepth(fluidDepth, scheme)
        sync()
      },
      setBgBrightness: (bgBrightness, scheme) => {
        layer.setBgBrightness(bgBrightness, scheme)
        sync()
      },
      setPreference: (preference) => {
        layer.setPreference(preference)
        sync()
      },
      setBackground: (background) => {
        layer.setBackground(background)
        sync()
      },
      setWallpaper: (wallpaper, scheme) => {
        layer.setWallpaper(wallpaper, scheme)
        sync()
      },
      setWhale: (whale) => {
        layer.setWhale(whale)
        sync()
      },
      setWhaleInk: (whaleInk) => {
        layer.setWhaleInk(whaleInk)
        sync()
      },
      setWhaleInkColour: (colour, scheme) => {
        layer.setWhaleInkColour(colour, scheme)
        sync()
      },
      setCritters: (critters) => {
        layer.setCritters(critters)
        sync()
      },
      setMesh: (mesh) => {
        layer.setMesh(mesh)
        sync()
      },
      setSpotlight: (spotlight) => {
        layer.setSpotlight(spotlight)
        sync()
      },
      setPress: (press) => {
        layer.setPress(press)
        sync()
      },
      setEdgeFade: (edgeFade) => {
        layer.setEdgeFade(edgeFade)
        sync()
      },
      setFishGlow: (fishGlow) => {
        layer.setFishGlow(fishGlow)
        sync()
      },
      setLiquid: (liquid) => {
        layer.setLiquid(liquid)
        sync()
      },
      setWallpaperBlur: (wallpaperBlur, scheme) => {
        layer.setWallpaperBlur(wallpaperBlur, scheme)
        sync()
      },
      setWallpaperFrost: (wallpaperFrost, scheme) => {
        layer.setWallpaperFrost(wallpaperFrost, scheme)
        sync()
      },
      setVideoBlur: (videoBlur, scheme) => {
        layer.setVideoBlur(videoBlur, scheme)
        sync()
      },
      setVideoBrightness: (videoBrightness, scheme) => {
        layer.setVideoBrightness(videoBrightness, scheme)
        sync()
      },
      setEffectMode: (id, mode) => {
        layer.setEffectMode(id, mode)
        sync()
      },
      setEffectColour: (id, colour, scheme) => {
        layer.setEffectColour(id, colour, scheme)
        sync()
      },
      setEffectScale: (id, value, scheme) => {
        layer.setEffectScale(id, value, scheme)
        sync()
      },
      setEffectDensity: (id, value, scheme) => {
        layer.setEffectDensity(id, value, scheme)
        sync()
      },
      setRegionEnabled: (id, value) => {
        layer.setRegionEnabled(id, value)
        sync()
      },
      setRegionMode: (id, mode) => {
        layer.setRegionMode(id, mode)
        sync()
      },
      setRegionAngle: (id, value, scheme) => {
        layer.setRegionAngle(id, value, scheme)
        sync()
      },
      setPressStill: (value) => {
        layer.setPressStill(value)
        sync()
      },
      setPressStillMs: (value) => {
        layer.setPressStillMs(value)
        sync()
      },
      setRegionStrength: (id, value, scheme) => {
        layer.setRegionStrength(id, value, scheme)
        sync()
      },
      setFontSize: (role, px) => {
        layer.setFontSize(role, px)
        sync()
      },
      setFontPick: (role, pick, imported) => {
        layer.setFontPick(role, pick, imported)
        sync()
      },
      setWeight: (role, value, scheme) => {
        layer.setWeight(role, value, scheme)
        sync()
      },
      setHintOpacity: (value, scheme) => {
        layer.setHintOpacity(value, scheme)
        sync()
      },
      setRegionWeight: (id, column, value) => {
        layer.setRegionWeight(id, column, value)
        sync()
      },
      setRegionInkMode: (id, role, mode) => {
        layer.setRegionInkMode(id, role, mode)
        sync()
      },
      setRegionInkColour: (id, role, value, scheme) => {
        layer.setRegionInkColour(id, role, value, scheme)
        sync()
      },
      setRegionInkFace: (id, role, family, weight, size, opacity, leading) => {
        layer.setRegionInkFace(id, role, family, weight, size, opacity, leading)
        sync()
      },
      setLayerInkMode: (layerId, role, mode) => {
        layer.setLayerInkMode(layerId, role, mode)
        sync()
      },
      setLayerInkColour: (layerId, role, value, scheme) => {
        layer.setLayerInkColour(layerId, role, value, scheme)
        sync()
      },
      setLayerInkFace: (layerId, role, family, weight, size, opacity, leading) => {
        layer.setLayerInkFace(layerId, role, family, weight, size, opacity, leading)
        sync()
      },
      setScopeInk: (id, patch) => {
        layer.setScopeInk(id, patch)
        sync()
      },
      setLineHeight: (value) => {
        layer.setLineHeight(value)
        sync()
      },
      setHintFamily: (value) => {
        layer.setHintFamily(value)
        sync()
      },
      addMedia: (file, kind) => layer.addMedia(file, kind),
      removeMedia: (id) => layer.removeMedia(id),
      setThemePreset: (id) => {
        layer.setThemePreset(id)
        sync()
      },
      setThemeChannel: (channel, value) => {
        layer.setThemeChannel(channel, value)
        sync()
      },
    }
  }

  // The theme's own page: an icon in the left rail, and the main column under
  // the same key. The host does the navigation, so no `selectPanel` call is
  // needed.
  const PANEL_ID = 'aqua'
  // The rail reads `label` for the tooltip; binding the namespace keeps it in
  // step with the rest of the copy instead of pinning a literal here.
  const panelLabel = ctx.locale.bind(NS)
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist',
    id: PANEL_ID,
    order: 20,
    label: () => panelLabel('aqua.title'),
  }, AquaPanelIcon))

  ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main',
    key: PANEL_ID,
    store: appearanceStore,
    locale: NS,
    inject: appearanceInjected,
  }, AquaPanelPage))

  // The glass theme owns every font knob now, so the host's own 字号大小 row in
  // 通用设置 is replaced by a note pointing at the theme page. A list cell is
  // shadowed by a lower priority for the same id: the host registers `font-size`
  // at the default priority 0, so -10 wins and the row renders our notice instead.
  ctx.slots.inject('settings.general.item', () => ctx.slots.register({
    name: 'settings.general.item',
    id: 'font-size',
    order: 11,
    priority: -10,
    locale: NS,
  }, HostFontSizeNotice))
}
