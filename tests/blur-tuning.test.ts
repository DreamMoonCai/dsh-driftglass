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
  const layer = (id: BlurLayer): BlurLayerTuning => ({
    ...BLUR_LAYER_DEFAULTS[id],
    blur: { ...BLUR_LAYER_DEFAULTS[id].blur },
    frost: { ...BLUR_LAYER_DEFAULTS[id].frost },
    brightness: { ...BLUR_LAYER_DEFAULTS[id].brightness },
  })
  const region = (id: BlurRegion): BlurTuning => ({
    ...BLUR_DEFAULTS[id],
    blur: { ...BLUR_DEFAULTS[id].blur },
    frost: { ...BLUR_DEFAULTS[id].frost },
    brightness: { ...BLUR_DEFAULTS[id].brightness },
  })
  return {
    layers: {
      window: layer('window'),
      session: layer('session'),
      sidebar: layer('sidebar'),
      rightbar: layer('rightbar'),
    },
    regions: {
      sidebar: region('sidebar'),
      rightbar: region('rightbar'),
      composer: region('composer'),
      header: region('header'),
      env: region('env'),
      dialog: region('dialog'),
      viewer: region('viewer'),
    },
  }
}

describe('per-region blur resolution', () => {
  it('follows the window layer by default', () => {
    const { layers, regions } = records()
    const out = resolveBlur({ blur: 18, frost: 20, brightness: 10 }, layers, regions, 'light')
    for (const id of Object.keys(out) as BlurRegion[]) {
      expect(out[id]).toEqual({ blur: 20, frost: 7, brightness: 0 })
    }
  })

  it('lets a custom layer drive every region that follows it', () => {
    const { layers, regions } = records()
    layers.session = {
      mode: 'custom',
      blur: { light: 30, dark: 10 },
      frost: { light: 40, dark: 15 },
      brightness: { light: 25, dark: 5 },
    }
    const out = resolveBlur({ blur: 18, frost: 20, brightness: 10 }, layers, regions, 'light')
    expect(out.header).toEqual({ blur: 30, frost: 40, brightness: 25 })
    expect(out.composer).toEqual({ blur: 30, frost: 40, brightness: 25 })
    expect(out.env).toEqual({ blur: 30, frost: 40, brightness: 25 })
    // A rail follows its own layer, which still follows the window layer.
    expect(out.sidebar).toEqual({ blur: 20, frost: 7, brightness: 0 })
  })

  it('lets a custom region override its layer and the global triple', () => {
    const { layers, regions } = records()
    layers.session = {
      mode: 'custom',
      blur: { light: 30, dark: 10 },
      frost: { light: 40, dark: 15 },
      brightness: { light: 25, dark: 5 },
    }
    regions.composer = {
      mode: 'custom',
      blur: { light: 0, dark: 8 },
      frost: { light: 100, dark: 25 },
      brightness: { light: 40, dark: -30 },
    }
    const out = resolveBlur({ blur: 18, frost: 20, brightness: 10 }, layers, regions, 'dark')
    expect(out.composer).toEqual({ blur: 8, frost: 25, brightness: -30 })
    expect(out.header).toEqual({ blur: 10, frost: 15, brightness: 5 })
  })

  it('treats an old global region record as inherit', () => {
    const { layers, regions } = records()
    layers.session = {
      mode: 'custom',
      blur: { light: 30, dark: 30 },
      frost: { light: 40, dark: 40 },
      brightness: { light: 20, dark: 30 },
    }
    regions.header = { ...regions.header, mode: 'global' as never, blur: { light: 0, dark: 0 }, frost: { light: 0, dark: 0 }, brightness: { light: 0, dark: 0 } }
    regions.composer = {
      ...regions.composer,
      mode: 'custom',
      blur: { light: 5, dark: 5 },
      frost: { light: 20, dark: 20 },
      brightness: { light: 30, dark: 30 },
    }
    const out = resolveBlur({ blur: 18, frost: 20, brightness: 10 }, layers, regions, 'light')
    // `global` is gone: an old global record falls back to inherit and reads its layer.
    expect(out.header).toEqual({ blur: 30, frost: 40, brightness: 20 })
    // `custom` keeps its own numbers; `inherit` follows the layer.
    expect(out.composer).toEqual({ blur: 5, frost: 20, brightness: 30 })
    expect(out.env).toEqual({ blur: 30, frost: 40, brightness: 20 })
  })

  it('resolves preset to the shipped numbers regardless of layers or global', () => {
    const { layers, regions } = records()
    layers.session = {
      mode: 'custom',
      blur: { light: 30, dark: 10 },
      frost: { light: 40, dark: 15 },
      brightness: { light: 25, dark: 5 },
    }
    regions.header = { ...regions.header, mode: 'preset' }
    const out = resolveBlur({ blur: 18, frost: 20, brightness: 10 }, layers, regions, 'light')
    expect(out.header).toEqual({ blur: 20, frost: 7, brightness: 0 })
  })

  it('lets the window layer carry a custom triple that its children inherit', () => {
    const { layers, regions } = records()
    layers.window = {
      mode: 'custom',
      blur: { light: 32, dark: 12 },
      frost: { light: 45, dark: 18 },
      brightness: { light: -20, dark: 30 },
    }
    const out = resolveBlur({ blur: 18, frost: 20, brightness: 10 }, layers, regions, 'light')
    // Every region inherits through its layer all the way out to the window.
    for (const id of Object.keys(out) as BlurRegion[]) {
      expect(out[id]).toEqual({ blur: 32, frost: 45, brightness: -20 })
    }
    const dark = resolveBlur({ blur: 18, frost: 20, brightness: 10 }, layers, regions, 'dark')
    expect(dark.sidebar).toEqual({ blur: 12, frost: 18, brightness: 30 })
  })

  it('lets a window layer set to preset use the shipped numbers', () => {
    const { layers, regions } = records()
    layers.window = { ...layers.window, mode: 'preset' }
    const out = resolveBlur({ blur: 18, frost: 20, brightness: 10 }, layers, regions, 'light')
    expect(out.sidebar).toEqual({ blur: 20, frost: 7, brightness: 0 })
  })
})

describe('normalisation clamps stored records', () => {
  it('defaults missing fields to the shipped numbers', () => {
    expect(normaliseBlurRegion('sidebar', null)).toEqual(BLUR_DEFAULTS.sidebar)
    expect(normaliseBlurLayer('session', null)).toEqual(BLUR_LAYER_DEFAULTS.session)
    expect(normaliseBlurLayer('window', null)).toEqual(BLUR_LAYER_DEFAULTS.window)
  })

  it('clamps blur, frost and brightness into their ranges', () => {
    const region = normaliseBlurRegion('composer', {
      mode: 'custom',
      blur: { light: 999, dark: -5 },
      frost: { light: 500, dark: -1 },
      brightness: { light: 300, dark: -300 },
    })
    expect(region.blur).toEqual({ light: 40, dark: 0 })
    expect(region.frost).toEqual({ light: 100, dark: 0 })
    expect(region.brightness).toEqual({ light: 100, dark: -100 })
  })
})
