// @vitest-environment jsdom
/**
 * Host shell details that a release renames out from under us.
 *
 * Both cases here were reported from a real screen, and both had the same shape:
 * a rule keyed off a CSS-module class stem that the host had renamed, so the
 * element fell back to its own opaque plate and read as "unfinished" next to the
 * glass everywhere else.
 *
 * The lesson each one carries:
 *
 * - `InspectButton` is a SHARED primitive. 0.2.3-alpha.4 gave it one hashed class
 *   (`RQHPAa_button`) with no stem, so `[class*='inspectButton']` matched nothing.
 *   The replacement keys off a structural fact — the pill is the only `<button>`
 *   that is a direct child of a row body wrapper — and keeps the stem as a hedge.
 * - `ExitCodeBadge` is the shared `Tag` at `tone='neutral'`, and this skin resolves
 *   `--dsw-alias-bg-module-platform` to a 34% wash, so the capsule let the row's
 *   text run under it.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const skin = readFileSync(resolve(process.cwd(), 'src/client/aqua.module.css'), 'utf8')
const page = readFileSync(resolve(process.cwd(), 'src/client/page.module.css'), 'utf8')

/** The declarations of the first rule whose selector matches `needle`. */
function ruleOf(sheet: string, needle: string): string {
  const at = sheet.indexOf(needle)
  if (at < 0) return ''
  const open = sheet.indexOf('{', at)
  const close = sheet.indexOf('}', open)
  return open < 0 || close < 0 ? '' : sheet.slice(open, close)
}

describe('the inspect pill', () => {
  it('is found without a class stem', () => {
    // The structural hook: a row is `data-inspect-scope`, its body wrapper holds
    // the pill as its only button child.
    expect(skin).toContain("[data-dsh-float] [data-inspect-scope] [class*='bodyWrap'] > button")
  })

  it('keeps the stem selector as a hedge', () => {
    // A release that brings the stem back keeps working through it.
    expect(skin).toContain("[data-dsh-float] button[class*='inspectButton']")
  })

  it('is denser when it floats over a details body', () => {
    // In flow it sits under the body with nothing behind it; floating, it covers
    // the output, and the same frost let the text run through the plate.
    const floating = ruleOf(skin, "[data-dsh-float] [data-inspect-scope] [class*='detailsBodyWrap'] > button")
    expect(floating).toContain('background')
    // A mix towards white, not a mix with the frost knob: this plate must stay
    // readable at frost 0, where a `calc(..% * var(--dsh-aqua-frost))` would vanish.
    expect(floating).toMatch(/rgb\(255 255 255\) \d+%/)
    expect(page).not.toContain('detailsBodyWrap')
  })

  it('has a dark half', () => {
    expect(skin).toContain("[data-dsh-float] body[data-ds-dark-theme] [data-inspect-scope] [class*='detailsBodyWrap'] > button")
  })
})

describe('the exit-code capsule', () => {
  it('gets a plate of its own instead of the module-platform wash', () => {
    // The shared Tag paints `--dsw-alias-bg-module-platform`, which this skin
    // resolves to a 34% white wash — legible on a card, invisible over a row.
    const plate = ruleOf(skin, "[data-dsh-float] [data-inspect-scope] [class*='_badge']")
    expect(plate).toContain('background')
    expect(plate).toContain('border')
  })

  it('only reshapes the capsule that carries a dot', () => {
    // A bare `_badge` inside a row would also catch a status chip, and those are
    // deliberately left to the shared Tag recipe.
    expect(skin).toContain("[data-dsh-float] [data-inspect-scope] [class*='_badge']:has([class*='_dot'])")
  })

  it('keeps the dot red and gives it a halo', () => {
    // A failed command must still read as failed at a glance; the plate only
    // carries the colour.
    expect(skin).toContain("[data-dsh-float] [data-inspect-scope] [class*='_dot']")
    expect(skin).toContain('--dsw-alias-state-error-primary')
  })
})

describe('the customizable select', () => {
  it('lets the skin size it', () => {
    // The skin sets `appearance: base-select` on every select so the popup can be
    // frosted. That makes the trigger a two-part control (label + `::picker-icon`),
    // so a fixed height and a hand-set padding fight it: a 26px box clipped the
    // icon and the popup fell back to the OS menu.
    const select = ruleOf(page, '.fontSelect {')
    expect(select).not.toMatch(/(^|[^-])height:/)
    expect(select).not.toMatch(/padding:/)
    expect(select).toContain('min-height')
  })

  it('keeps the skin padding rule it has to agree with', () => {
    expect(skin).toContain('appearance: base-select')
    expect(skin).toContain('select::picker-icon')
  })

  it('does not paint its own dark background over the picker', () => {
    // The page used to redeclare the dark fill for `.fontSelect`, which beat the
    // skin's own value and made the trigger a flat dark box.
    expect(page).not.toContain(':global(body[data-ds-dark-theme]) .fontSelect')
  })
})
