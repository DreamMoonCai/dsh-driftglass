/**
 * Every pane answer has to reach the page.
 *
 * The text page offers five answers per role — colour, face, weight, size and strength —
 * on seven panes. Each one is a custom property: `theme-layer.ts` WRITES it, and
 * `aqua.module.css` READS it. Nothing in the toolchain connects the two, so a rename on
 * one side is silent: the row keeps accepting input, the store keeps the value, and the
 * page shows nothing.
 *
 * That is exactly how all five failed at once. The writers emitted
 * `--dsh-aqua-face-<pane>-<role>` while the sheet read
 * `--dsh-aqua-pane-face-<pane>-<role>`, so the first choice was always unset and every
 * pane fell through to its layer. On the two rails it was worse: without the `pane-`
 * infix the pane loop and the layer loop wrote the SAME name, and the layer loop runs
 * last, so the rail's own answer was deleted a few lines after being written.
 *
 * These tests are written from the property builders themselves rather than from literal
 * names, so any future pane, role or channel is covered without editing the test.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  INK_ROLE_IDS,
  PANE_LAYER,
  paneFaceProperty,
  paneOpacityProperty,
  paneScaleProperty,
  paneSizeProperty,
  paneWeightProperty,
} from '../src/client/ink-tree.ts'

const css = readFileSync(resolve(__dirname, '../src/client/aqua.module.css'), 'utf8')
const flat = css.replace(/\/\*[\s\S]*?\*\//g, '')
const layer = readFileSync(resolve(__dirname, '../src/client/theme-layer.ts'), 'utf8')

/** Every custom property the stylesheet reads through `var()`. */
function readProperties(): Set<string> {
  const found = new Set<string>()
  for (const match of flat.matchAll(/var\((--dsh-aqua-[a-z0-9-]+)/g)) found.add(match[1])
  return found
}

const reads = readProperties()

/** The panes the text page draws a card for. */
const panes = Object.keys(PANE_LAYER)

describe('a pane override reaches the stylesheet', () => {
  it('reads the face, weight and size of every role on every pane', () => {
    // These three are the ones that were written under a name nothing read, so a rail
    // could hold a face and a size and still paint the layer's.
    const missing: string[] = []
    for (const pane of panes) {
      for (const role of INK_ROLE_IDS) {
        for (const name of [
          paneFaceProperty(pane, role),
          paneWeightProperty(pane, role),
          paneSizeProperty(pane, role),
        ]) {
          if (!reads.has(name)) missing.push(name)
        }
      }
    }
    expect(missing).toEqual([])
  })

  it('reads the ink of every role on every pane', () => {
    // The strength has no property of its own: it is folded into this one as a
    // `color-mix`, because `opacity` on the pane would fade the glass and the children
    // with the text. So one property per role carries both answers, and this is the one
    // the sheet has to read.
    const missing: string[] = []
    for (const pane of panes) {
      for (const role of INK_ROLE_IDS) {
        const name = `--dsh-aqua-pane-ink-${pane}-${role}`
        if (!reads.has(name)) missing.push(name)
      }
    }
    expect(missing).toEqual([])
  })

  it('folds the strength into the ink rather than writing a second property', () => {
    // A pane's 浓度 row writes `opacity`; the layer has to mix it into the colour it
    // already writes, or the row would store a number nothing reads.
    expect(layer).toContain('tinted(ink === \'\' ? PALETTE_INK[role] : ink, strength)')
    expect(layer).toContain(
      "const strength = own.mode === 'custom' && own.opacity > 0 ? own.opacity : 100",
    )
    // The two name builders for a separate strength property are unused by design.
    expect(layer).not.toContain('paneOpacityProperty(id')
    expect(layer).not.toContain('layerOpacityProperty(layer')
  })

  it('keeps a pane property distinct from the layer property it falls back to', () => {
    // The two rails are both a layer and the pane that fills it. If a builder returned
    // the layer name for them, the layer loop — which runs last — would overwrite the
    // pane's answer and the rail could only ever show its layer's.
    for (const pane of panes) {
      for (const role of INK_ROLE_IDS) {
        expect(paneFaceProperty(pane, role)).not.toBe(
          `--dsh-aqua-face-${PANE_LAYER[pane]}-${role}`,
        )
        expect(paneWeightProperty(pane, role)).not.toBe(
          `--dsh-aqua-font-weight-${PANE_LAYER[pane]}-${role}`,
        )
        expect(paneSizeProperty(pane, role)).not.toBe(
          `--dsh-aqua-font-size-${PANE_LAYER[pane]}-${role}`,
        )
      }
    }
  })

  it('writes the name the builder returns, never a literal of its own', () => {
    // A literal in the writer is how the two sides drifted apart in the first place.
    expect(layer).toContain('paneFaceProperty(id, role)')
    expect(layer).toContain('paneWeightProperty(id, role)')
    expect(layer).toContain('paneSizeProperty(id, role)')
  })
})

describe('the pane rules out-rank the layer rules they sit inside', () => {
  it('declares each pane property at the pane hook, not the layer hook', () => {
    // A rule keyed on `[class*='sidebarCol']` reaches every pane inside the rail, so it
    // can only carry the layer's answer. Each pane needs its own region hook.
    for (const pane of panes) {
      expect(flat).toContain(`[data-dsh-aqua] [data-dsh-aqua-region='${pane}'] {`)
    }
  })

  it('lets the pane weight beat the legacy per-region column', () => {
    // The region sheet predates the role cards and writes `--dsh-aqua-wb-<region>`. The
    // pane's own role weight has to be the first choice or a card picked on a pane loses
    // to a column set two releases ago.
    for (const pane of panes) {
      expect(flat).toContain(
        `font-weight: var(--dsh-aqua-pane-weight-${pane}-body, var(--dsh-aqua-wb-${pane},`,
      )
    }
  })

  it('gives the heading role its own size and ink on every pane', () => {
    // A heading is a different size at a different weight. Its layer ink property was
    // written and read by nothing at all before this.
    for (const pane of panes) {
      expect(flat).toContain(`--dsh-aqua-pane-size-${pane}-heading`)
      expect(flat).toContain(`--dsh-aqua-pane-ink-${pane}-heading`)
    }
  })
})

describe('a size that reaches text the host sizes itself', () => {
  it('re-points the host content-size variable inside the pane', () => {
    // The transcript, the bubble text and the composer card are pinned to
    // `--dsh-content-font-size`; the host derives its leading from
    // `--dsh-content-font-delta` on <body>. A `font-size` on the pane reaches neither.
    for (const pane of panes) {
      const rule = new RegExp(
        `\\[data-dsh-aqua-region='${pane}'\\] \\{[^}]*--dsh-content-font-size: var\\(--dsh-aqua-pane-size-${pane}-body, inherit\\)`,
      )
      expect(flat).toMatch(rule)
    }
  })

  it('scales the rail rows the host sizes with literal px', () => {
    // A session row is three spans at 14px / 12px / 10px. One multiplier moves all three
    // and keeps the ratio between them; `14px` writes a scale of 1, so a following rail
    // paints exactly what the host draws.
    for (const stem of ['_title', '_meta', '_time']) {
      expect(flat).toContain(`[class*='sidebarCol'] [class*='${stem}']`)
    }
    expect(flat).toContain('var(--dsh-aqua-pane-scale-sidebar, 1)')
    expect(layer).toContain('const SHIPPED_BODY_PX = 14')
    expect(layer).toContain('bodySize / SHIPPED_BODY_PX')
    expect(paneScaleProperty('sidebar')).toBe('--dsh-aqua-pane-scale-sidebar')
  })
})
