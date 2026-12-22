import { describe, expect, it } from 'vitest'
import {
  BLUR_DEFAULTS,
  BLUR_LAYER_DEFAULTS,
  normaliseBlurLayer,
  normaliseBlurRegion,
  resolveBlur,
  type BlurLayer,
  type BlurLayerTuning,
  type BlurRegion,
  type BlurTuning,
} from '../src/client/blur-tuning.ts'

/** Build full region and layer records from the defaults, then patch one. */
function records(): {
  layers: Record<BlurLayer, BlurLayerTuning>
  regions: Record<BlurRegion, BlurTuning>
} {
  return {
    layers: {
      session: { ...BLUR_LAYER_DEFAULTS.session, blur: { ...BLUR_LAYER_DEFAULTS.session.blur }, frost: { ...BLUR_LAYER_DEFAULTS.session.frost } },
      sidebar: { ...BLUR_LAYER_DEFAULTS.sidebar, blur: { ...BLUR_LAYER_DEFAULTS.sidebar.blur }, frost: { ...BLUR_LAYER_DEFAULTS.sidebar.frost } },
      rightbar: { ...BLUR_LAYER_DEFAULTS.rightbar, blur: { ...BLUR_LAYER_DEFAULTS.rightbar.blur }, frost: { ...BLUR_LAYER_DEFAULTS.rightbar.frost } },
    },
    regions: {
      sidebar: { ...BLUR_DEFAULTS.sidebar, blur: { ...BLUR_DEFAULTS.sidebar.blur }, frost: { ...BLUR_DEFAULTS.sidebar.frost } },
      rightbar: { ...BLUR_DEFAULTS.rightbar, blur: { ...BLUR_DEFAULTS.rightbar.blur }, frost: { ...BLUR_DEFAULTS.rightbar.frost } },
      composer: { ...BLUR_DEFAULTS.composer, blur: { ...BLUR_DEFAULTS.composer.blur }, frost: { ...BLUR_DEFAULTS.composer.frost } },
      header: { ...BLUR_DEFAULTS.header, blur: { ...BLUR_DEFAULTS.header.blur }, frost: { ...BLUR_DEFAULTS.header.frost } },
      env: { ...BLUR_DEFAULTS.env, blur: { ...BLUR_DEFAULTS.env.blur }, frost: { ...BLUR_DEFAULTS.env.frost } },
      dialog: { ...BLUR_DEFAULTS.dialog, blur: { ...BLUR_DEFAULTS.dialog.blur }, frost: { ...BLUR_DEFAULTS.dialog.frost } },
      viewer: { ...BLUR_DEFAULTS.viewer, blur: { ...BLUR_DEFAULTS.viewer.blur }, frost: { ...BLUR_DEFAULTS.viewer.frost } },
    },
  }
}

describe('per-region blur resolution', () => {
  it('follows the global pair by default', () => {
    const { layers, regions } = records()
    const out = resolveBlur({ blur: 18, frost: 20 }, layers, regions, 'light')
    for (const id of Object.keys(out) as BlurRegion[]) {
      expect(out[id]).toEqual({ blur: 18, frost: 20 })
    }
  })

  it('lets a custom layer drive every region that follows it', () => {
    const { layers, regions } = records()
    layers.session = { mode: 'custom', blur: { light: 30, dark: 10 }, frost: { light: 40, dark: 15 } }
    const out = resolveBlur({ blur: 18, frost: 20 }, layers, regions, 'light')
    expect(out.header).toEqual({ blur: 30, frost: 40 })
    expect(out.composer).toEqual({ blur: 30, frost: 40 })
    expect(out.env).toEqual({ blur: 30, frost: 40 })
    // A rail follows its own layer, not the session layer.
    expect(out.sidebar).toEqual({ blur: 18, frost: 20 })
  })

  it('lets a custom region override its layer and the global pair', () => {
    const { layers, regions } = records()
    layers.session = { mode: 'custom', blur: { light: 30, dark: 10 }, frost: { light: 40, dark: 15 } }
    regions.composer = { mode: 'custom', blur: { light: 0, dark: 8 }, frost: { light: 100, dark: 25 } }
    const out = resolveBlur({ blur: 18, frost: 20 }, layers, regions, 'dark')
    expect(out.composer).toEqual({ blur: 8, frost: 25 })
    expect(out.header).toEqual({ blur: 10, frost: 15 })
  })

  it('resolves a region set to global past its custom layer', () => {
    const { layers, regions } = records()
    layers.session = { mode: 'custom', blur: { light: 30, dark: 30 }, frost: { light: 40, dark: 40 } }
    regions.header = { ...regions.header, mode: 'global', blur: { light: 0, dark: 0 }, frost: { light: 0, dark: 0 } }
    regions.composer = { ...regions.composer, mode: 'custom', blur: { light: 5, dark: 5 }, frost: { light: 20, dark: 20 } }
    const out = resolveBlur({ blur: 18, frost: 20 }, layers, regions, 'light')
    // `global` ignores the custom session layer and reads the material pair.
    expect(out.header).toEqual({ blur: 18, frost: 20 })
    // `custom` keeps its own numbers; `inherit` follows the layer.
    expect(out.composer).toEqual({ blur: 5, frost: 20 })
    expect(out.env).toEqual({ blur: 30, frost: 40 })
  })
})

describe('normalisation clamps stored records', () => {
  it('defaults missing fields to the shipped pair', () => {
    expect(normaliseBlurRegion('sidebar', null)).toEqual(BLUR_DEFAULTS.sidebar)
    expect(normaliseBlurLayer('session', null)).toEqual(BLUR_LAYER_DEFAULTS.session)
  })

  it('clamps blur and frost into their ranges', () => {
    const region = normaliseBlurRegion('composer', {
      mode: 'custom',
      blur: { light: 999, dark: -5 },
      frost: { light: 500, dark: -1 },
    })
    expect(region.blur).toEqual({ light: 40, dark: 0 })
    expect(region.frost).toEqual({ light: 100, dark: 0 })
  })
})
