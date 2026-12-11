// @vitest-environment jsdom
/**
 * The two decorations that shipped invisible.
 *
 * Neither was broken enough to throw: the mesh painted the light scheme's ink
 * on the dark board (a two-point luminance step on #0C121B) and the fish swam
 * at 0.22 in one colour for both schemes. Both switches read 开启 while the
 * picture did not change, which is the worst way for a decoration to fail.
 *
 * These assertions read the sources, so they also pin the wiring: a canvas
 * cannot be recoloured by the sheet, so the ink has to arrive through the
 * handle at mount and follow the scheme afterwards.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const aquaCss = readFileSync(resolve(process.cwd(), 'src/client/aqua.module.css'), 'utf8')
const meshSource = readFileSync(resolve(process.cwd(), 'src/client/mesh.ts'), 'utf8')
const critterSource = readFileSync(resolve(process.cwd(), 'src/client/critters.ts'), 'utf8')
const layerSource = readFileSync(resolve(process.cwd(), 'src/client/theme-layer.ts'), 'utf8')

afterEach(() => {
  document.head.innerHTML = ''
  document.body.innerHTML = ''
  // `innerHTML = ''` drops children only, so the scheme attribute from the
  // previous case would otherwise ride along and win the next one.
  document.body.removeAttribute('data-ds-dark-theme')
  document.documentElement.removeAttribute('data-dsh-aqua')
  document.documentElement.removeAttribute('data-dsh-aqua-media')
})

/**
 * Computed opacity of a critter under the given attributes.
 *
 * The scheme lives on `<body>` (`body[data-ds-dark-theme]`), the rest on
 * `<html>`, so the two carriers are passed separately.
 */
function critterOpacity(
  htmlAttrs: Record<string, string>,
  bodyAttrs: Record<string, string>,
  kind: 'fish' | 'fish-left',
): string {
  document.documentElement.setAttribute('data-dsh-aqua', '')
  document.body.removeAttribute('data-ds-dark-theme')
  for (const [name, value] of Object.entries(htmlAttrs)) document.documentElement.setAttribute(name, value)
  document.head.innerHTML = `<style>${aquaCss}</style>`
  document.body.innerHTML = `<div data-dsh-aqua-ambient><span data-aqua-critter="${kind}"></span></div>`
  for (const [name, value] of Object.entries(bodyAttrs)) document.body.setAttribute(name, value)
  return getComputedStyle(document.querySelector('[data-aqua-critter]')!).opacity
}

describe('the mesh draws in the scheme it is painting on', () => {
  it('keeps a dark ink that reads on the navy board', () => {
    // The light ink is `rgba(60, 100, 160)`: on the dark fluid board that is a
    // dark navy dot a couple of luminance points off the backdrop.
    expect(meshSource).toContain("dark: { line: 'rgba(150, 196, 255, ', dot: 'rgba(150, 196, 255, '")
    expect(meshSource).toContain("light: { line: 'rgba(60, 100, 160, ', dot: 'rgba(60, 100, 160, '")
  })

  it('takes the scheme at mount and follows it', () => {
    expect(meshSource).toMatch(/export function mountMesh\(host: HTMLElement, dark: boolean\): MeshHandle/)
    expect(meshSource).toMatch(/setDark: \(dark: boolean\) => void/)
    expect(meshSource).toMatch(/setBackdrop: \(onWallpaper: boolean\) => void/)
  })

  it('lifts the strokes for a wallpaper and drops them back on the board', () => {
    expect(meshSource).toMatch(/const next = onWallpaper \? 1\.35 : 1/)
    // Both alpha helpers feed every paint path, so the gain reaches the static
    // frame (touch / reduced motion) and not just the animated one.
    expect(meshSource).toContain('const lineAlpha = (): number => LINE_ALPHA * alphaScale')
    expect(meshSource).toContain('const dotAlpha = (): number => DOT_ALPHA * alphaScale')
    expect(meshSource).not.toMatch(/strokeStyle = `\$\{c\.line\}\$\{LINE_ALPHA\}\)`/)
    expect(meshSource).not.toMatch(/fillStyle = `\$\{c\.dot\}\$\{DOT_ALPHA\}\)`/)
  })

  it('is mounted with the resolved scheme and told the backdrop it sits on', () => {
    expect(layerSource).toContain('this.meshHandle = mountMesh(ambient, this.dark)')
    // The backdrop has three sources now, so the grid asks whether it is on the
    // board at all rather than whether it is specifically on a wallpaper.
    expect(layerSource).toContain('this.meshHandle.setBackdrop(this.backdrop() !== \'fluid\')')
    expect(layerSource).toContain('this.meshHandle?.setDark(this.dark)')
    expect(layerSource).toContain('this.meshHandle?.setBackdrop(wallpaperOn)')
  })
})

describe('the ambient fish read on both boards', () => {
  it('carries one ink per scheme instead of a single pale blue', () => {
    // The colour is a variable now, so the page can override it; the shipped pair
    // is the fallback and that is what keeps the default look.
    expect(aquaCss).toMatch(/\[data-dsh-aqua\] \[data-aqua-critter\] \{[^}]*color: var\(--dsh-aqua-critter-color, #5b86c4\)/)
    expect(aquaCss).toMatch(/\[data-dsh-aqua\] body\[data-ds-dark-theme\] \[data-aqua-critter\] \{[^}]*color: var\(--dsh-aqua-critter-color, #96c4ff\)/)
  })

  it('sits above the 0.22 that measured as nothing under a frosted card', () => {
    expect(critterOpacity({}, {}, 'fish')).toBe('0.35')
    expect(critterOpacity({}, { 'data-ds-dark-theme': '' }, 'fish')).toBe('0.4')
  })

  it('brightens on a photo or a film, and stays bright on a dark one', () => {
    expect(critterOpacity({ 'data-dsh-aqua-media': 'image' }, {}, 'fish')).toBe('0.6')
    expect(critterOpacity({ 'data-dsh-aqua-media': 'video' }, {}, 'fish-left')).toBe('0.6')
    // The scheme rule carries more attributes than the wallpaper rule, so the
    // wallpaper gain needs its own dark pair or a dark wallpaper drops it back.
    expect(critterOpacity({ 'data-dsh-aqua-media': 'image' }, { 'data-ds-dark-theme': '' }, 'fish')).toBe('0.68')
  })

  it('never lets an inline opacity outrank the sheet', () => {
    // The third fish shipped `opacity:0.55` inline; an inline value wins over
    // every rule, so neither the scheme ink nor the wallpaper gain reached it.
    expect(critterSource).not.toMatch(/fish[^(]*\([^)]*opacity:/)
  })
})
