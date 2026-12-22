import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * One-stroke surface alignment.
 *
 * The host paints its surfaces through a fixed family of alias tokens. As long as
 * any of them still resolves to a flat hex, every host sheet that reads it lands
 * an opaque slab on the glass. Those values are the host palette, not a per-screen
 * decision, so they are fixed in the skin's own token table: the layers, the
 * markdown / code fills, the input and selector fills, the card fills and the
 * upload progress track all carry an alpha in both schemes. Inks, hairlines and
 * the state / brand action colours stay as they were — text has to stay readable.
 */
const layer = readFileSync(resolve(__dirname, '../src/client/theme-layer.ts'), 'utf8')

const SURFACE_TOKENS = [
  '--dsw-alias-bg-layer-1',
  '--dsw-alias-bg-layer-2',
  '--dsw-alias-bg-layer-3',
  '--dsw-alias-bg-overlay',
  '--dsw-alias-bg-multi-select',
  '--dsw-alias-bg-document-preview',
  '--dsw-alias-card-fill',
  '--dsw-alias-card-fill-hover',
  '--dsw-alias-markdown-code-block',
  '--dsw-alias-markdown-code-block-banner',
  '--dsw-alias-markdown-inline-code',
  '--dsw-alias-markdown-citation',
  '--dsw-alias-markdown-tag',
  '--dsw-alias-markdown-placeholder',
  '--dsw-alias-markdown-code-segment-selected',
  '--dsw-alias-markdown-code-segment-unselected',
  '--dsw-specific-input-major',
  '--dsw-specific-login-input',
  '--dsw-specific-selector',
  '--dsw-specific-bubble',
  '--dsw-specific-bubble-highlight',
  '--dsw-specific-tip',
  '--dsw-alias-button-elevated-fill',
  '--dsw-alias-button-floating-fill',
  '--dsw-alias-button-ghost-active-fill',
  '--dsw-specific-file-upload-track',
]

function declaration(token: string): { light: string; dark: string } | null {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = new RegExp(`'${escaped}':\\s*\\{\\s*light:\\s*'([^']+)',\\s*dark:\\s*'([^']+)'`).exec(layer)
  return match === null ? null : { light: match[1]!, dark: match[2]! }
}

describe('the host surface token family is translucent at the source', () => {
  it('gives every surface token an alpha in both schemes', () => {
    for (const token of SURFACE_TOKENS) {
      const value = declaration(token)
      expect(value, token).not.toBeNull()
      for (const scheme of ['light', 'dark'] as const) {
        expect(value![scheme], `${token} ${scheme}`).toMatch(/^rgba\(/)
      }
    }
  })

  it('keeps the upload progress track visible on both boards', () => {
    // The host paints it black at 8% on both schemes: invisible on dark glass and
    // a dark bar on light. Both schemes get an ink at a readable alpha instead.
    const track = declaration('--dsw-specific-file-upload-track')!
    expect(track.light).toMatch(/rgba\(19, 45, 83, 0\./)
    expect(track.dark).toMatch(/rgba\(226, 236, 250, 0\./)
  })

  it('leaves the canvas and the action inks opaque', () => {
    // Those two are not surfaces: the canvas is what the glass hangs on, and the
    // action inks are what buttons and states paint their fills with.
    expect(declaration('--dsw-alias-bg-base')).not.toBeNull()
    expect(declaration('--dsw-alias-bg-base')!.light).toMatch(/^#/)
    expect(declaration('--dsw-alias-state-business-primary')!.light).toMatch(/^#/)
    expect(declaration('--dsw-alias-button-primary-fill')!.light).toMatch(/^#/)
  })
})