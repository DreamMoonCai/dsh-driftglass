/**
 * Which text role each element plays, and what the reader set for that role.
 *
 * The text page offers four roles — heading, body, hint, caption — and five answers for
 * each. Until this module existed, a role was expressed as a CSS selector, which cannot
 * work: the host has 1959 rules that declare their own `color` from a label token and
 * 1261 that declare their own `font-size`, so a value written on a pane container is
 * shadowed by the nearest one of those. A selector can also not promise what the page
 * needs, which is that the five answers hit exactly the same elements:
 *
 *   weight → :is(h1…h6, strong, b)
 *   size   → :is(h1…h6, [class*='heading'])
 *   face   → :is(h1…h6, [class*='heading'], [class*='Title'])
 *
 * Three sets for one role, so one knob changed one set and the reader saw two different
 * results from one card. And `strong`/`b` were counted as headings, which is a role
 * changing another role's text.
 *
 * So a role is now an ATTRIBUTE this module stamps on the element itself, and the five
 * answers are written as inline declarations on that same element. One element carries
 * one role, so the four sets cannot overlap; every answer lands on the element, so the
 * five sets cannot differ; and an inline declaration outranks the host's own rules, so
 * nothing shadows them.
 *
 * The size and the weight are RELATIVE. The host draws text from 8px (a badge) to 26px
 * (a panel headline) and from 400 to 700, so one absolute value for a role flattens that
 * ladder — which is what made the environment card grow when a role was turned on. Each
 * element records what the host drew for it, and the reader's answer is a delta added to
 * that. A centred row therefore changes nothing, and a −1 moves a 26px headline to 25px
 * while moving a 10px stat to 9px.
 */

import { ROLE_PALETTE, type InkRole } from './ink-tree.ts'

/** The role attribute. An element carries one value, or none (which means body). */
export const ROLE_ATTRIBUTE = 'data-aqua-role'

/** The element's own font size, as the host computed it, in px. */
const OWN_SIZE = '--dsh-aqua-own-size'

/** The element's own font weight, as the host computed it. */
const OWN_WEIGHT = '--dsh-aqua-own-weight'

/** The element's own line height, as the host computed it, in px. */
const OWN_LEADING = '--dsh-aqua-own-leading'

/** One role's five answers, already resolved for the pane the element sits in. */
export interface RoleValues {
  /** The ink, or '' to keep whatever the host gave the element. */
  ink: string
  /** The face, or '' to keep the host's. */
  family: string
  /** The size delta in px, 0 to keep the host's. */
  size: number
  /** The weight delta in stops, 0 to keep the host's. */
  weight: number
  /** The leading delta in percent, 0 to keep the host's. */
  leading: number
}

/** Pane id (or '' for the window layer) → role → answers. */
export type RoleTable = Readonly<Record<string, Readonly<Record<InkRole, RoleValues>>>>

/** Nothing set: every answer is "keep what the host drew". */
const NO_VALUES: RoleValues = { ink: '', family: '', size: 0, weight: 0, leading: 0 }

/** The table the stamper reads. Replaced wholesale whenever a setting changes. */
let table: RoleTable = {}

/** What the host itself had written inline before we touched an element. */
const originals = new WeakMap<HTMLElement, Partial<Record<'color' | 'font-family' | 'font-size' | 'font-weight' | 'line-height', string>>>()

/**
 * Elements whose host colour is NOT the neutral label ink: green "added"
 * lines, red errors, orange warnings, coloured links and the like. The skin
 * rewrites the label tokens and stamps role ink inline, which used to repaint
 * every one of those semantic colours into the theme's body ink. They are
 * recorded once (on the first pass, before any inline write) and from then
 * on their colour is left to the host rule.
 */
const semantic = new WeakSet<HTMLElement>()

/**
 * Host tokens whose computed colours belong to the neutral text family the
 * skin owns. Anything else an element computes to is a semantic colour.
 */
const INK_FAMILY_TOKENS: readonly string[] = [
  '--dsw-alias-label-primary',
  '--dsw-alias-label-primary-bluish',
  '--dsw-alias-label-primary-dimmed',
  '--dsw-alias-label-secondary',
  '--dsw-alias-label-tertiary',
  '--dsw-alias-label-caption',
  '--dsw-alias-label-placeholder',
  '--dsw-alias-label-disabled',
]

/**
 * Resolve the computed colour of every token in {@link INK_FAMILY_TOKENS} on
 * the live page. A hidden probe is appended to body, one colour property at a
 * time, so the values come from the same cascade the elements use.
 */
/** The rgb triplet of a computed colour, ignoring its alpha. */
function rgbKey(colour: string): string {
  const match = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(colour)
  return match === null ? colour : `${match[1]},${match[2]},${match[3]}`
}

function inkFamilyColours(): Set<string> {
  const set = new Set<string>()
  if (document.body === null) return set
  const probe = document.createElement('span')
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none'
  probe.textContent = '.'
  document.body.appendChild(probe)
  try {
    for (const token of INK_FAMILY_TOKENS) {
      probe.style.color = `var(${token})`
      const value = getComputedStyle(probe).color
      if (value !== '') set.add(rgbKey(value))
    }
    probe.style.color = ''
  } finally {
    probe.remove()
  }
  return set
}

/**
 * Whether an element's computed host colour belongs to the neutral text family
 * the skin may repaint. Anything outside it is a semantic colour and stays.
 * @param colour - the computed colour before the skin wrote anything.
 * @param family - the colours the ink-family tokens resolve to on the page.
 * @returns true when the skin may stamp its role ink over it.
 */
export function isStampableInk(colour: string, family: ReadonlySet<string>): boolean {
  return colour === '' || family.has(rgbKey(colour))
}

/**
 * Class-name stems that mean "this element is a heading".
 *
 * Matched case-sensitively against the element's class list, because the host's module
 * classes are `hash_name` and the name part is the only stable half — the hash changes
 * every release. A stem is listed only when it is unambiguous: `_title` is a heading,
 * `_titlePreview` is a heading, `_subtitle` is not (it is a hint under a title).
 */
const HEADING_STEMS: readonly string[] = [
  'heading', 'Heading', 'headline', 'Headline', 'title', 'Title',
  'sectionTitle', 'cardName', 'brandName', 'methodTitle', 'guideTitle',
  'detailTitle', 'warningTitle', 'groupTitle', 'maxTokensTitle',
  'turnErrorTitle', 'questionTitle', 'cardTitle', 'panelTitle',
]

/**
 * Stems that mean "this element is a hint" — the quiet explanatory line under something.
 *
 * Checked before {@link CAPTION_STEMS} because the host uses both families for the same
 * visual weight, and a hint is the more specific meaning: `_panelHint` is a hint, not a
 * caption, even though both are small and grey.
 */
const HINT_STEMS: readonly string[] = [
  'hint', 'Hint', 'desc', 'Desc', 'description', 'Description',
  'sectionHint', 'choiceDesc', 'channelHint', 'hostFontDesc',
  'help', 'Help', 'tip', 'Tip', 'note', 'Note', 'caution', 'Caution',
  'intro', 'Intro', 'copy', 'Copy', 'summary', 'Summary',
  'guideIntro', 'panelHint', 'drillHint', 'templateHint', 'guideHint',
  'registryHint', 'updatesNote', 'versionNote', 'addMenuDescription',
  'detailDesc', 'cardDesc', 'cardDescription', 'itemDescription',
]

/**
 * Stems that mean "this element is a caption" — metadata attached to a thing.
 *
 * A caption is not a hint: a timestamp, a byte count and a status pill are facts about
 * the row they sit on, and a reader tuning "how quiet are explanations" has no reason to
 * move them. Keeping the two apart is what makes the four roles complementary.
 */
const CAPTION_STEMS: readonly string[] = [
  'meta', 'Meta', 'time', 'Time', 'timestamp', 'Timestamp',
  'badge', 'Badge', 'stat', 'Stat', 'count', 'Count',
  'caption', 'Caption', 'status', 'Status', 'label', 'Label',
  'sectionCount', 'rowState', 'subjectMeta', 'fileMeta', 'brokenBadge',
  'attemptBadge', 'statusLabel', 'previewBadge', 'badgeCount', 'rowStatus',
  'hostStatus', 'searchStatus', 'archiveActivity', 'buildVersion', 'fileSize',
]

/** Elements that ARE a heading by tag, whatever their class. */
const HEADING_TAGS = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6'])

/**
 * Decide one element's role from its tag and its class list.
 *
 * An explicit `strong`/`b` is NOT a heading: the host uses them for an emphasised word
 * inside prose, and counting them as headings is how the heading card came to change
 * text that was not a heading.
 * @param tag - the element's `tagName`, uppercase.
 * @param classes - its class tokens.
 * @returns the role it plays.
 */
export function roleOf(tag: string, classes: readonly string[]): InkRole {
  if (HEADING_TAGS.has(tag)) return 'heading'
  // Module class names come in both `<hash>_name` and `_<hash>_name` shapes
  // (e.g. `GRA1Wq_markdown` and `_7qxJPq_desc`), so the stem is whatever follows
  // the LAST underscore: the hash never spells a role stem, while the local name
  // always does. A token like `_hint_so0he_39` has its trailing index after the
  // last underscore, which keeps an icon class from being read as a hint.
  const names = classes
    .map(cls => cls.slice(cls.lastIndexOf('_') + 1))
    .filter(name => name !== '')
  const any = (stems: readonly string[]): boolean =>
    names.some(name => stems.some(stem => name === stem || name.startsWith(stem)))
  if (any(HEADING_STEMS)) return 'heading'
  if (any(HINT_STEMS)) return 'hint'
  if (any(CAPTION_STEMS)) return 'caption'
  return 'body'
}

/**
 * Whether an element can carry a role at all.
 *
 * Only elements that draw text of their own: a wrapper with child elements has its
 * `font-size` inherited by everything below it, so stamping it would apply one role to a
 * whole subtree. Code blocks and inputs are excluded on purpose — a monospace block keeps
 * its face whatever the prose around it is set to, and an input draws the caret.
 * @param el - the element.
 * @returns whether to stamp and measure it.
 */
function eligible(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false
  // A tooltip is chrome, not one of the four text roles. The host draws its label
  // white on a dark chip, and the default body ink on a light board is the same
  // navy as that chip, so stamping any role ink on it hides the label. Both the
  // host primitive and the platform-title chip from `title-tips.ts` carry
  // `role='tooltip'`; the latter also carries `data-dsh-tip`. The turn navigator's
  // preview card also uses `role='tooltip'`, but it is a content card with the
  // primary label ink, so it stays in the role tree (it marks itself with
  // `--turn-preview-center`).
  if (el.closest('[role="tooltip"]:not([style*="--turn-preview-center"]), [data-dsh-tip]') !== null) return false
  // Inverted carriers: the solid tag, the broken badges and the save button
  // paint their label on an ink fill (`--dsw-alias-bg-layer-3` or the rule in
  // aqua.module.css that pins `--dsw-alias-label-primary-inverted`). Role ink is
  // the board's text colour, so stamping it makes the label match its fill and
  // the text disappears. They stay out of the role tree, like tooltips.
  if (el.closest('[data-tone="solid"], [class*="brokenBadge"], [class*="brokenTip"], button[class*="_save"]') !== null) return false
  const tag = el.tagName
  if (tag === 'CODE' || tag === 'PRE' || tag === 'KBD' || tag === 'SAMP') return false
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION') return false
  if (tag === 'SVG' || tag === 'PATH' || tag === 'SCRIPT' || tag === 'STYLE') return false
  // A wrapper is not a carrier. `children.length === 0` is the cheap test; an element
  // with a single text child has no element children and is a carrier.
  return el.children.length === 0 && (el.textContent ?? '').trim() !== ''
}

/**
 * The pane an element belongs to, as the region value it sits under.
 *
 * Walking to the nearest stamped region is what makes "follow" mean the right thing: an
 * element in the environment card reads the environment card's answers, the card inside
 * it does not read the transcript's, and an element in no pane at all reads the window
 * layer. The value is the pane id the settings page uses, so the table can be indexed
 * by it directly.
 *
 * The transcript carries no region hook of its own — it is the session layer's body, and
 * the header, composer and environment card are its siblings rather than its ancestors.
 * So it gets its own table key, and the writer resolves that key against the session
 * layer. Without this, every paragraph in the transcript would fall through to the
 * window layer and a session-layer answer would never reach the prose.
 * @param el - the element.
 * @returns the pane id, or '' for the window layer.
 */
function paneOf(el: Element): string {
  const region = el.closest('[data-dsh-aqua-region]')
  if (region !== null) return region.getAttribute('data-dsh-aqua-region') ?? ''
  return el.closest('[data-conversation-scroll]') !== null ? 'transcript' : ''
}

/**
 * Stamp one element: its role, and the five answers for that role in its pane.
 *
 * The host's own size and weight are measured once, before this module writes anything,
 * and kept in two custom properties. Measuring again would read back an already-adjusted
 * value and the delta would compound; the host only changes its own size when the reader
 * moves the host's font setting, which remounts the tree.
 * @param el - the element to stamp.
 */
function stampElement(el: HTMLElement, family: ReadonlySet<string>): void {
  const role = roleOf(el.tagName, Array.from(el.classList))
  if (el.getAttribute(ROLE_ATTRIBUTE) !== role) el.setAttribute(ROLE_ATTRIBUTE, role)

  const first = el.style.getPropertyValue(OWN_SIZE) === ''
  if (first) {
    // Before the skin paints anything: a colour outside the label family is the
    // host's semantic ink (success green, error red, warning amber…) and is left alone.
    const before = getComputedStyle(el).color
    if (!isStampableInk(before, family)) semantic.add(el)
    // Remember what the host had inline before we overwrite anything, so turning the
    // skin off can hand the element back exactly as it was.
    originals.set(el, {
      color: el.style.getPropertyValue('color'),
      'font-family': el.style.getPropertyValue('font-family'),
      'font-size': el.style.getPropertyValue('font-size'),
      'font-weight': el.style.getPropertyValue('font-weight'),
      'line-height': el.style.getPropertyValue('line-height'),
    })
    const computed = getComputedStyle(el)
    const size = Number.parseFloat(computed.fontSize)
    const weight = Number.parseInt(computed.fontWeight, 10)
    const leading = Number.parseFloat(computed.lineHeight)
    if (Number.isFinite(size) && size > 0) el.style.setProperty(OWN_SIZE, `${size}px`)
    if (Number.isFinite(weight) && weight > 0) el.style.setProperty(OWN_WEIGHT, String(weight))
    if (Number.isFinite(leading) && leading > 0) el.style.setProperty(OWN_LEADING, `${leading}px`)
  }

  const values = table[paneOf(el)]?.[role] ?? NO_VALUES
  const ownSize = Number.parseFloat(el.style.getPropertyValue(OWN_SIZE))
  const ownWeight = Number.parseInt(el.style.getPropertyValue(OWN_WEIGHT), 10)
  const ownLeading = Number.parseFloat(el.style.getPropertyValue(OWN_LEADING))

  // Colour and face: an empty answer means "keep what the host drew". That is a
  // RESTORE of whatever the host had inline, not a bare removal: an element the host
  // itself colours inline would lose it, and there are elements that do.
  const saved = originals.get(el)
  const keep = (prop: 'color' | 'font-family' | 'font-size' | 'font-weight' | 'line-height', value: string): void => {
    const original = saved?.[prop] ?? ''
    if (value === '') {
      if (original === '') el.style.removeProperty(prop)
      else el.style.setProperty(prop, original)
    } else el.style.setProperty(prop, value)
  }
  // A semantic colour keeps the host rule (and any inline colour the host wrote).
  keep('color', semantic.has(el) ? '' : values.ink)
  keep('font-family', values.family)

  // Size and weight: own + delta, so a centred row is pixel-identical to the stock page
  // and one knob keeps the ladder's proportions.
  const baseSize = Number.isFinite(ownSize) ? ownSize : ROLE_PALETTE[role].size
  const baseWeight = Number.isFinite(ownWeight) ? ownWeight : ROLE_PALETTE[role].weight
  keep('font-size', values.size === 0 ? '' : `${Math.max(1, baseSize + values.size)}px`)
  keep('font-weight', values.weight === 0 ? '' : String(Math.min(1000, Math.max(1, baseWeight + values.weight))))
  // Leading: the host's own line height, scaled by the delta. A percentage keeps the
  // rhythm's shape — the body's 24px becomes 26px at +10% while a 20px row title
  // becomes 22px, so one knob moves this role without flattening the others.
  keep('line-height', values.leading === 0 || !Number.isFinite(ownLeading)
    ? ''
    : `${Math.max(1, Math.round(ownLeading * (100 + values.leading) / 100))}px`)
}

/** Walk the document and stamp every carrier. */
function stampAll(): void {
  const family = inkFamilyColours()
  for (const el of document.body.querySelectorAll('*')) {
    if (eligible(el)) stampElement(el, family)
  }
}

/**
 * Replace the answers and repaint the page.
 *
 * Called on mount and on every settings change. A pass over the document is the price of
 * declaring on elements: nothing can be handed down from a pane, because the host's own
 * `color`/`font-size` declarations sit closer to the text than any container.
 * @param next - the answers, keyed by pane id ('' for the window layer) and then by role.
 */
export function setRoleTable(next: RoleTable): void {
  table = next
  if (document.body !== null) stampAll()
}

/**
 * Undo one element's stamp: remove the role and the declarations this module wrote.
 *
 * Turning the skin off has to leave the stock UI exactly as it was. An inline `color`
 * or `font-size` outranks every host rule, so a leftover would outlive the theme and
 * there would be no way back except reloading. A value the host itself had written as
 * an inline style is put back, rather than left empty.
 * @param el - the element to clean.
 */
function clearElement(el: HTMLElement): void {
  const saved = originals.get(el)
  el.removeAttribute(ROLE_ATTRIBUTE)
  for (const prop of ['color', 'font-family', 'font-size', 'font-weight', 'line-height'] as const) {
    const original = saved?.[prop] ?? ''
    if (original === '') el.style.removeProperty(prop)
    else el.style.setProperty(prop, original)
  }
  el.style.removeProperty(OWN_SIZE)
  el.style.removeProperty(OWN_WEIGHT)
  el.style.removeProperty(OWN_LEADING)
  originals.delete(el)
}

/** Remove every stamp and every declaration this module wrote. */
function clearAll(): void {
  for (const el of document.body.querySelectorAll(`[${ROLE_ATTRIBUTE}]`)) clearElement(el as HTMLElement)
  // An element stamped before the table emptied, but whose attribute was already gone,
  // still carries the two measurement properties. Sweep those too.
  for (const el of document.body.querySelectorAll<HTMLElement>(`[style*="--dsh-aqua-own-size"]`)) clearElement(el)
}

/**
 * Stamp every text carrier, then keep them stamped as React remounts nodes.
 *
 * `characterData` is not observed: a text change reuses the element, and its role does
 * not depend on the text. `childList` alone is enough and keeps the observer cheap.
 * @returns a disposer that disconnects the observer and removes every stamp.
 */
export function startRoleStamper(): () => void {
  stampAll()
  let queued = false
  const observer = new MutationObserver(() => {
    // React commits in bursts; one stamp per frame is enough and keeps a long list
    // from turning every inserted row into a full pass.
    if (queued) return
    queued = true
    requestAnimationFrame(() => {
      queued = false
      stampAll()
    })
  })
  observer.observe(document.body, { childList: true, subtree: true })
  return () => {
    observer.disconnect()
    if (document.body !== null) clearAll()
  }
}
