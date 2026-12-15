import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(resolve(__dirname, '../src/client/aqua.module.css'), 'utf8')
const flat = css.replace(/\/\*[\s\S]*?\*\//g, '')

describe('DSH 0.3 surfaces', () => {
  it('gives the drop zone card the card material', () => {
    const rule = /\[data-dsh-float\] \[data-drop-zone\] > \* \{[^}]*\}/.exec(flat)
    expect(rule).not.toBeNull()
    expect(rule?.[0]).toMatch(/background:\s*color-mix\(in srgb, var\(--dsh-aqua-theme-glass/)
    expect(rule?.[0]).toMatch(/backdrop-filter:\s*blur\(var\(--dsh-aqua-blur, 14px\)\)/)
  })

  it('clears the CodeMirror gutter and find-bar fills', () => {
    expect(flat).toMatch(/\[data-dsh-float\] :global\(\.cm-gutters\) \{[^}]*background:\s*transparent/)
    expect(flat).toMatch(/\[data-dsh-float\] :global\(\.cm-panels-top\) \{[^}]*background:\s*transparent/)
  })

  it('does not leave a partial bg-base override in the right card', () => {
    // 0.3's right card interior still sets --dsw-alias-bg-base on the card
    // scope; the fullscreen and docked pane scopes keep their own rules.
    expect(flat).toContain("[data-dsh-float] [data-dsh-details] [data-dockkit-host='dock'] > section")
  })
})
