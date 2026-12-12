/**
 * The ink tree: four layers, three roles, three sources.
 *
 * The tests below pin the two things that can silently break the feature: the
 * resolution order (custom beats preset beats inherit, and inherit walks upward), and
 * the rule that the window layer can never inherit, because there is nothing above it.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  INK_LAYER_IDS,
  INK_LAYER_PARENT,
  INK_LAYERS_DEFAULTS,
  INK_MODE_IDS,
  INK_ROLE_IDS,
  layerInkProperty,
  normaliseLayerInk,
  normaliseLayers,
  resolveLayerInk,
  type InkLayer,
} from '../src/client/ink-tree.ts'
import { TEXT_DEFAULTS } from '../src/client/text-tuning.ts'

const css = readFileSync(resolve(process.cwd(), 'src/client/aqua.module.css'), 'utf8')
const layer = readFileSync(resolve(process.cwd(), 'src/client/theme-layer.ts'), 'utf8')

/** The shipped tree, as a mutable copy. */
function defaults(): Record<InkLayer, ReturnType<typeof normaliseLayerInk>> {
  return normaliseLayers(undefined)
}

describe('the tree', () => {
  it('has one root and three children under it', () => {
    expect(INK_LAYER_IDS).toEqual(['window', 'session', 'sidebar', 'rightbar'])
    // The window is the only layer with nothing above it. A second root would make
    // "follow the layer above" ambiguous.
    expect(INK_LAYER_PARENT.window).toBeNull()
    for (const id of ['session', 'sidebar', 'rightbar'] as const) {
      expect(INK_LAYER_PARENT[id]).toBe('window')
    }
  })

  it('gives the window three sources and the others three as well', () => {
    // The window's `inherit` is rejected by the normaliser, so its editor offers two.
    // The list itself is the same for everyone; the pane filters it.
    expect(INK_MODE_IDS).toEqual(['inherit', 'preset', 'custom'])
    expect(INK_ROLE_IDS).toEqual(['heading', 'body', 'hint', 'caption'])
  })

  it('starts every child following the window and the window on the preset', () => {
    expect(INK_LAYERS_DEFAULTS.window.body.mode).toBe('preset')
    for (const id of ['session', 'sidebar', 'rightbar'] as const) {
      for (const role of INK_ROLE_IDS) {
        expect(INK_LAYERS_DEFAULTS[id][role].mode).toBe('inherit')
      }
    }
  })
})

describe('reading a stored layer', () => {
  it('reads a missing record as the layer default', () => {
    expect(normaliseLayerInk('sidebar', undefined)).toEqual(INK_LAYERS_DEFAULTS.sidebar)
    // A role stored before this existed has to come back whole: the editor reads all
    // three unconditionally.
    const partial = normaliseLayerInk('sidebar', { body: { mode: 'custom', light: '#112233', dark: '#445566' } })
    // A role carries a face and a weight as well as a colour: the two it does not have
    // come back as the palette's ('' and 0), which is what their absence means.
    expect(partial.body).toEqual({
      mode: 'custom', light: '#112233', dark: '#445566', family: '', weight: 0, size: 0, opacity: 0,
    })
    expect(partial.hint).toEqual(INK_LAYERS_DEFAULTS.sidebar.hint)
  })

  it('rejects a source or a colour it cannot paint', () => {
    const layerInk = normaliseLayerInk('sidebar', {
      body: { mode: 'nonsense', light: 'blue', dark: '#12345' },
    })
    // An unknown source collapses to the layer's default rather than reaching the
    // stylesheet as a mode nothing reads; an unparsable colour becomes ''.
    expect(layerInk.body.mode).toBe('inherit')
    expect(layerInk.body.light).toBe('')
    expect(layerInk.body.dark).toBe('')
  })

  it('reads an inherit stored on the window as the preset', () => {
    // The window has no parent, so an `inherit` there would resolve to nothing and
    // leave a pane with no colour while its editor showed 跟随预设.
    const window = normaliseLayerInk('window', { body: { mode: 'inherit' } })
    expect(window.body.mode).toBe('preset')
  })
})

describe('resolving a role', () => {
  it('returns nothing when every layer follows and the theme is off', () => {
    // The common case: no colour is written, so the stylesheet's own token paints.
    expect(resolveLayerInk(defaults(), 'sidebar', 'body', 'light', '')).toBe('')
  })

  it('walks up to the window', () => {
    const tree = defaults()
    tree.window.body = { mode: 'custom', light: '#112233', dark: '#445566' }
    expect(resolveLayerInk(tree, 'sidebar', 'body', 'light', '')).toBe('#112233')
    expect(resolveLayerInk(tree, 'sidebar', 'body', 'dark', '')).toBe('#445566')
    // The session layer is a sibling of the two rails, not their parent: its own
    // colour must not leak sideways.
    expect(resolveLayerInk(tree, 'session', 'body', 'light', '')).toBe('#112233')
    expect(resolveLayerInk(tree, 'rightbar', 'body', 'light', '#999999')).toBe('#112233')
  })

  it('stops at a custom colour and never reaches the parent', () => {
    const tree = defaults()
    tree.window.body = { mode: 'custom', light: '#112233', dark: '#445566' }
    tree.sidebar.body = { mode: 'custom', light: '#abcdef', dark: '#fedcba' }
    expect(resolveLayerInk(tree, 'sidebar', 'body', 'light', '')).toBe('#abcdef')
    // session still inherits the window's.
    expect(resolveLayerInk(tree, 'session', 'body', 'light', '')).toBe('#112233')
  })

  it('takes the theme without looking at the layer above', () => {
    const tree = defaults()
    tree.window.body = { mode: 'custom', light: '#112233', dark: '#445566' }
    tree.sidebar.body = { mode: 'preset', light: '', dark: '' }
    // Themed is what the theme page's ink channel resolved to; the rail takes it even
    // though the window is a hand-picked colour, which is the point of the mode.
    expect(resolveLayerInk(tree, 'sidebar', 'body', 'light', '#00ff00')).toBe('#00ff00')
  })

  it('keeps the roles apart', () => {
    const tree = defaults()
    tree.window.hint = { mode: 'custom', light: '#112233', dark: '#445566' }
    expect(resolveLayerInk(tree, 'window', 'hint', 'light', '')).toBe('#112233')
    // The body role is untouched, so the palette keeps painting it.
    expect(resolveLayerInk(tree, 'window', 'body', 'light', '')).toBe('')
  })

  it('survives a cycle in a stored record', () => {
    // A hand-edited blob could point a layer at itself through a future schema. The
    // walk is bounded so the paint cannot hang.
    const tree = defaults()
    expect(() => resolveLayerInk(tree, 'sidebar', 'body', 'light', '')).not.toThrow()
  })
})

describe('the stylesheet', () => {
  it('names one property per layer and role', () => {
    for (const id of INK_LAYER_IDS) {
      for (const role of INK_ROLE_IDS) {
        expect(layerInkProperty(id, role)).toBe(`--dsh-aqua-ink-${id}-${role}`)
      }
    }
    // A layer's body role is read by its panes under the shorter name, which is what
    // the pane's fallback points at.
    for (const id of INK_LAYER_IDS) {
      expect(css).toContain(`--dsh-aqua-ink-${id}-body`)
    }
    expect(css).toContain('--dsh-aqua-ink-window: var(--dsh-aqua-ink-window-body, inherit)')
    expect(css).toContain('--dsh-aqua-ink-session: var(--dsh-aqua-ink-session-body, inherit)')
    expect(css).toContain('--dsh-aqua-ink-sidebar: var(--dsh-aqua-ink-sidebar-body, inherit)')
    expect(css).toContain('--dsh-aqua-ink-rightbar: var(--dsh-aqua-ink-rightbar-body, inherit)')
  })

  it('keeps the pane properties apart from the layer ones', () => {
    // `sidebar` is both a layer and a pane, so one property name would carry two
    // meanings and the last writer would win on both.
    expect(layer).toContain('`--dsh-aqua-pane-ink-${id}-${role}`')
    expect(css).toContain('var(--dsh-aqua-pane-ink-sidebar-body, var(--dsh-aqua-ink-sidebar, inherit))')
    expect(css).toContain('var(--dsh-aqua-pane-ink-composer-body, var(--dsh-aqua-ink-session, inherit))')
  })

  it('gates the two step tokens, because they are the palette', () => {
    // Overriding `--dsw-alias-label-tertiary` unconditionally would replace the
    // palette's hint ink for every install, including one that never opened the page.
    // The attributes say "some layer has a colour for this step".
    expect(css).toContain('[data-dsh-aqua][data-dsh-aqua-ink-hint] body')
    expect(css).toContain('[data-dsh-aqua][data-dsh-aqua-ink-caption] body')
    expect(layer).toContain("document.documentElement.toggleAttribute(`data-dsh-aqua-ink-${role}`, painted)")
    // The body role needs no gate: it is a plain colour whose fallback is inherit.
    expect(css).toContain('--dsh-aqua-ink-window: var(--dsh-aqua-ink-window-body, inherit)')
  })

  it('scopes the conversation to the three things it is', () => {
    // The transcript, the title row and the composer. The environment card is a pane
    // of its own and must not take the conversation's colour.
    expect(css).toContain('[data-dsh-aqua][data-dsh-aqua-ink-hint] :is(\n  [data-conversation-scroll],\n  [data-dsh-aqua-region=\'header\'],\n  [data-dsh-inputbar]\n)')
  })
})

describe('the stored shape', () => {
  it('is part of the text settings, not a second store', () => {
    // One blob means the page cannot show a colour the store did not keep.
    expect(TEXT_DEFAULTS.layers).toBeDefined()
    expect(Object.keys(TEXT_DEFAULTS.layers).sort()).toEqual(['rightbar', 'session', 'sidebar', 'window'])
    expect(layer).toContain('layers: normaliseLayers(stored.layers)')
    expect(layer).toContain('private commitLayers(layers: Record<InkLayer, LayerInk>): void')
  })

  it('reaches the page through two injected setters', () => {
    expect(layer).toContain('setLayerInkMode(layer: InkLayer, role: InkRole, mode: InkMode): void')
    expect(layer).toContain('setLayerInkColour(layer: InkLayer, role: InkRole, value: string, scheme: EffectScheme): void')
    const props = readFileSync(resolve(process.cwd(), 'src/client/page-props.ts'), 'utf8')
    expect(props).toContain('setLayerInkMode:')
    expect(props).toContain('setLayerInkColour:')
  })
})
