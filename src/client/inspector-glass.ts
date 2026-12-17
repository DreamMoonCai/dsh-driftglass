/**
 * Glass theme for the built-in inspector plugin's DevTools (the bottom panel
 * that mounts `iframe[data-inspector-devtools]` for NodeJS diagnostics and its
 * sibling tabs).
 *
 * The panel itself is host DOM and is styled by the stylesheet. Its DevTools
 * iframe renders in a separate document served from the same origin, so the app
 * sheet cannot reach it. This module injects a small sheet into that document
 * (and into every open shadow root inside it) and maps its surface tokens onto
 * the skin's translucent glass, following the app's light/dark scheme with a
 * forced `theme-with-dark-background` class.
 */

/** The DevTools iframe the inspector plugin mounts inside the bottom panel. */
export const INSPECTOR_FRAME = 'iframe[data-inspector-devtools]'

/** Marker on the injected stylesheet inside the iframe. */
const STYLE_ATTR = 'data-dsh-aqua-inspector-style'

/** Scheme marker on the iframe's <html>. */
const FRAME_ATTR = 'data-dsh-aqua-inspector'

/** DevTools' own dark-theme class on its <html>. */
const DARK_CLASS = 'theme-with-dark-background'

/**
 * Surface tokens for the dark board.
 *
 * Every surface token resolves to `transparent`. The DevTools document sits on
 * the inspector's glass card, and DevTools nests container inside container
 * (.root-view > .panel > .overflow-auto > .console-view …), each painting
 * `--sys-color-cdt-base-container`. Even a thin wash stacked through four
 * levels turned the card into a flat grey slab, so the card is the only paint.
 */
const DARK_TOKENS: Readonly<Record<string, string>> = {
  '--sys-color-cdt-base-container': 'transparent',
  '--sys-color-cdt-base': 'transparent',
  '--sys-color-base': 'transparent',
  '--sys-color-base-container': 'transparent',
  '--sys-color-base-container-elevated': 'transparent',
  '--sys-color-surface': 'transparent',
  '--sys-color-surface-variant': 'transparent',
  '--sys-color-surface1': 'transparent',
  '--sys-color-surface2': 'transparent',
  '--sys-color-surface3': 'transparent',
  '--sys-color-surface4': 'transparent',
  '--sys-color-surface5': 'transparent',
  '--sys-color-header-container': 'transparent',
  '--sys-color-neutral-container': 'transparent',
  '--sys-color-divider': 'rgba(148, 180, 220, 0.18)',
  '--color-background': 'transparent',
  '--color-background-elevation-1': 'transparent',
  '--color-background-elevation-2': 'transparent',
  '--app-color-toolbar-background': 'transparent',
  '--app-color-card-background': 'transparent',
  '--app-color-menu-background': 'rgba(20, 30, 45, 0.92)',
}

/** Surface tokens for the light board. */
const LIGHT_TOKENS: Readonly<Record<string, string>> = {
  '--sys-color-cdt-base-container': 'transparent',
  '--sys-color-cdt-base': 'transparent',
  '--sys-color-base': 'transparent',
  '--sys-color-base-container': 'transparent',
  '--sys-color-base-container-elevated': 'transparent',
  '--sys-color-surface': 'transparent',
  '--sys-color-surface-variant': 'transparent',
  '--sys-color-surface1': 'transparent',
  '--sys-color-surface2': 'transparent',
  '--sys-color-surface3': 'transparent',
  '--sys-color-surface4': 'transparent',
  '--sys-color-surface5': 'transparent',
  '--sys-color-header-container': 'transparent',
  '--sys-color-neutral-container': 'transparent',
  '--sys-color-divider': 'rgba(19, 45, 83, 0.16)',
  '--color-background': 'transparent',
  '--color-background-elevation-1': 'transparent',
  '--color-background-elevation-2': 'transparent',
  '--app-color-toolbar-background': 'transparent',
  '--app-color-card-background': 'transparent',
  '--app-color-menu-background': 'rgba(244, 248, 253, 0.95)',
}

/** Colours the frame borrows from the live app theme. */
export interface InspectorPalette {
  /** Body ink. */
  primary: string
  /** One step lighter ink (hints, secondary labels). */
  secondary: string
  /** Muted ink (placeholders, disabled text). */
  tertiary: string
  /** Theme accent (links, selected tab, primary icons). */
  accent: string
  /** Card hairline colour. */
  edge: string
  /** Scrollbar thumb and its hover state. */
  scrollbar: string
  scrollbarHover: string
  /** The theme's card glass colour (the tint cards are filled with). */
  glass: string
}

/** Default palette when the host tokens cannot be read (jsdom, early boot). */
const FALLBACK_PALETTE: Record<string, InspectorPalette> = {
  light: {
    primary: '#13243E', secondary: '#40597A', tertiary: '#5D7696',
    accent: '#3F76D8', edge: 'rgba(19, 45, 83, 0.18)',
    scrollbar: 'rgba(19, 45, 83, 0.28)', scrollbarHover: 'rgba(19, 45, 83, 0.42)',
    glass: '#E4E9F0',
  },
  dark: {
    primary: '#EAF2FC', secondary: '#AFC3DC', tertiary: '#8399B5',
    accent: '#6E9BE8', edge: 'rgba(148, 180, 220, 0.24)',
    scrollbar: 'rgba(148, 180, 220, 0.32)', scrollbarHover: 'rgba(148, 180, 220, 0.48)',
    glass: '#22262F',
  },
}

/**
 * Read the app's current ink, accent and scrollbar colours from the host
 * tokens the theme layer already writes, so the DevTools frame follows the
 * chosen preset instead of keeping its stock blue and grey.
 */
export function readInspectorPalette(): InspectorPalette | undefined {
  if (typeof document === 'undefined' || document.body === null) return undefined
  const root = getComputedStyle(document.documentElement)
  const body = getComputedStyle(document.body)
  const read = (name: string): string => body.getPropertyValue(name).trim() || root.getPropertyValue(name).trim()
  const primary = read('--dsw-alias-label-primary')
  const accent = read('--dsh-aqua-choice-accent') || read('--dsw-alias-state-business-primary')
  if (primary === '' && accent === '') return undefined
  const secondary = read('--dsw-alias-label-secondary') || primary || accent
  const tertiary = read('--dsw-alias-label-tertiary') || secondary
  const edge = read('--dsh-aqua-theme-edge') || primary || accent
  const scrollbar = read('--dsw-alias-scrollbar-bg-l2') || read('--dsw-alias-scrollbar-hover-l2')
  return {
    primary: primary || accent,
    secondary,
    tertiary,
    accent: accent || primary,
    edge,
    scrollbar: scrollbar || accent || primary,
    scrollbarHover: read('--dsw-alias-scrollbar-hover-l2') || scrollbar || accent || primary,
    glass: read('--dsh-aqua-theme-glass') || primary || accent,
  }
}

/** Token overrides that map DevTools' text, accent and state colours onto the theme. */
function paletteTokens(palette: InspectorPalette, dark: boolean): Record<string, string> {
  const mix = (colour: string, share: number): string => `color-mix(in srgb, ${colour} ${share}%, transparent)`
  // Overlays (dialogs, the settings window, popup menus) float over content and
  // must hide it: the transparent container tokens above would let the text below
  // show through. Their fill is the theme's own glass colour at a high share, so
  // the plate reads as the same material as every card instead of a black slab;
  // the rules below pair it with a blur. The raised layer is a step lighter.
  const plate = `color-mix(in srgb, ${palette.glass} ${dark ? 84 : 92}%, transparent)`
  const raised = `color-mix(in srgb, ${palette.glass} ${dark ? 90 : 95}%, transparent)`
  return {
    '--sys-color-on-surface': palette.primary,
    '--sys-color-on-surface-subtle': palette.secondary,
    '--sys-color-on-surface-secondary': palette.secondary,
    '--sys-color-on-surface-light': palette.tertiary,
    '--sys-color-on-surface-primary': palette.accent,
    '--sys-color-primary': palette.accent,
    '--sys-color-primary-bright': palette.accent,
    '--sys-color-tonal-outline': palette.accent,
    '--sys-color-state-focus-ring': palette.accent,
    '--sys-color-outline': mix(palette.tertiary, 70),
    '--sys-color-neutral-outline': mix(palette.tertiary, 70),
    '--sys-color-state-disabled': mix(palette.primary, 38),
    '--sys-color-state-hover-on-subtle': mix(palette.primary, dark ? 10 : 6),
    '--sys-color-state-header-hover': mix(palette.primary, 8),
    '--sys-color-state-ripple-neutral-on-subtle': mix(palette.primary, dark ? 16 : 8),
    '--sys-color-state-ripple-primary': mix(palette.accent, 32),
    '--sys-color-state-focus-select': mix(palette.accent, 24),
    '--sys-color-state-focus-highlight': mix(palette.accent, 12),
    '--sys-color-tonal-container': mix(palette.accent, dark ? 28 : 16),
    '--sys-color-on-tonal-container': palette.primary,
    '--dsh-aqua-inspector-edge': palette.edge,
    '--color-background-elevation-1': plate,
    '--color-background-elevation-2': raised,
    '--app-color-menu-background': plate,
    '--dsh-aqua-inspector-plate': plate,
    '--dsh-aqua-inspector-raised': raised,
    // The settings sidebar (navigation drawer): the selected row's fill and its
    // label. The fill was a pinned blue and the label read `--sys-color-surface`,
    // which the transparent surface table turned invisible.
    '--app-color-navigation-drawer-background-selected': mix(palette.accent, dark ? 28 : 16),
    '--app-color-navigation-drawer-label-selected': palette.primary,
    // `--icon-gap-*` paint the gap under toolbar icons from surface tokens; a
    // transparent gap reads as no icon at all.
    '--icon-gap-default': mix(palette.primary, 18),
    '--icon-gap-inactive': mix(palette.primary, 12),
    '--icon-gap-toolbar': mix(palette.primary, 16),
    '--icon-gap-toolbar-hover': mix(palette.primary, 24),
    '--dsh-aqua-inspector-thumb': palette.scrollbar,
    '--dsh-aqua-inspector-thumb-hover': palette.scrollbarHover,
  }
}

/** Scrollbar geometry for the frame (both the document and every shadow root). */
function inspectorScrollbarRules(): string {
  return [
    `::-webkit-scrollbar { width: 10px; height: 10px; }`,
    `::-webkit-scrollbar-track, ::-webkit-scrollbar-corner { background: transparent; }`,
    `::-webkit-scrollbar-thumb {
  background-color: var(--dsh-aqua-inspector-thumb, rgba(148, 180, 220, 0.32));
  border: 2px solid transparent;
  border-radius: 999px;
  background-clip: content-box;
}`,
    `::-webkit-scrollbar-thumb:hover { background-color: var(--dsh-aqua-inspector-thumb-hover, rgba(148, 180, 220, 0.48)); }`,
  ].join('\n')
}

/**
 * The class rules for the board itself. DevTools paints almost every panel
 * through a shadow root (open mode), and a rule in the outer document cannot
 * reach inside one — so the same rules are adopted into each shadow root, and
 * written without an `html` prefix there.
 */
export function inspectorFrameRules(dark: boolean): string {
  const edge = dark ? 'rgba(148, 180, 220, 0.24)' : 'rgba(19, 45, 83, 0.18)'
  return [
    /* The main toolbar strip (Elements / Console / Sources …) and the panel
       below it are ONE card: the panel card is the single surface, so the tab
       strip keeps its own background clear and is separated only by a
       hairline. An outlined, inset strip read as a second card floating above
       the content. */
    `.main-tabbed-pane .tabbed-pane-header,
:host(.main-tabbed-pane) .tabbed-pane-header {
  background: transparent;
  border: 0;
  border-bottom: 1px solid color-mix(in srgb, var(--dsh-aqua-inspector-edge, ${edge}) 36%, transparent);
  border-radius: 0;
  box-shadow: none;
}`,
    `.main-tabbed-pane .tabbed-pane-header-tab,
:host(.main-tabbed-pane) .tabbed-pane-header-tab {
  border-radius: 6px;
}`,
    /* The panel host backgrounds: the card behind already carries the glass. */
    `.root-view { background-color: transparent !important; }`,
    /* Floating surfaces that sit on top of content must stay opaque: the
       settings window, status dialogs and every devtools-dialog body. */
    `.settings-window-main,
:host(.settings-window-main),
.settings-window-main .tabbed-pane,
.timeline-status-dialog {
  background-color: var(--dsh-aqua-inspector-plate, rgba(34, 38, 47, 0.84)) !important;
  backdrop-filter: blur(var(--dsh-aqua-inspector-blur, 16px));
}`,
    `:host(devtools-dialog) #content,
devtools-dialog #content {
  background: var(--dsh-aqua-inspector-raised, rgba(34, 38, 47, 0.9)) !important;
  backdrop-filter: blur(var(--dsh-aqua-inspector-blur, 16px));
}`,
    /* Native <select> popups (the Network throttling menu, the Sensors
       overrides, the request-conditions selector) are drawn by Chromium from
       color-scheme and the option colours. The frame's colour-scheme was not
       forced, so the list came up white with the pale ink on top of it. */
    `select {
  color-scheme: ${dark ? 'dark' : 'light'};
  background-color: var(--dsh-aqua-inspector-plate, rgb(34 38 47)) !important;
  color: var(--sys-color-on-surface) !important;
}
select option,
select optgroup {
  background-color: var(--dsh-aqua-inspector-raised, rgb(34 38 47)) !important;
  color: var(--sys-color-on-surface) !important;
}`,
    /* DevTools' own SoftDropDown list (the Console context picker, the
       performance drop-downs): a shadow-root `.item-list` of `div.item` rows.
       Its fill reads `--sys-color-cdt-base-container`, which the surface table
       turns transparent so the board shows through — but a floating list over
       the console then lets the log text shine through it and overlap the
       rows. Give the list the raised plate and the rows the board ink. */
    `.item-list {
  color-scheme: ${dark ? 'dark' : 'light'};
  background-color: var(--dsh-aqua-inspector-raised, rgb(34 38 47)) !important;
  color: var(--sys-color-on-surface) !important;
  backdrop-filter: blur(var(--dsh-aqua-inspector-blur, 16px));
}
.item-list .item {
  color: var(--sys-color-on-surface) !important;
}
.item-list .item.highlighted {
  background-color: var(--sys-color-state-hover-on-subtle) !important;
  outline-color: var(--sys-color-primary) !important;
}
.item-list .item.disabled {
  color: var(--sys-color-state-disabled) !important;
}
.item-list .console-context-selector-element .subtitle {
  color: var(--sys-color-on-surface-subtle) !important;
}
.item-list .item.highlighted .console-context-selector-element .subtitle {
  color: inherit !important;
}`,
    /* DevTools paints a few foregrounds from the surface tokens (an icon on a
       coloured chip, the selected suggestion row, the search-result dash). Those
       tokens are transparent now, so the text vanished. Put ink back on them:
       the icon sits on a token-subtle chip, the selected row on the accent, and
       the dash on nothing. */
    `.console-message-repeat-count .expand-group-icon,
devtools-icon.copy-color-icon,
.delete-color-toolbar-active,
.suggestions > li.selected {
  color: var(--dsh-aqua-inspector-plate, rgb(34 38 47)) !important;
}`,
    `.marker-title,
.search-result-dash {
  color: var(--sys-color-outline, currentColor) !important;
}`,
    inspectorScrollbarRules(),
  ].join('\n')
}

/** Build the sheet injected into the DevTools document. */
export function inspectorSheet(dark: boolean, palette?: InspectorPalette): string {
  const tokens = dark ? DARK_TOKENS : LIGHT_TOKENS
  const lines = [
    `html[${FRAME_ATTR}='${dark ? 'dark' : 'light'}'] { color-scheme: ${dark ? 'dark' : 'light'}; }`,
    `html[${FRAME_ATTR}], html[${FRAME_ATTR}] body { background: transparent !important; }`,
  ]
  for (const [name, value] of Object.entries(tokens)) {
    lines.push(`html[${FRAME_ATTR}] { ${name}: ${value} !important; }`)
  }
  for (const [name, value] of Object.entries(paletteTokens(palette ?? FALLBACK_PALETTE[dark ? 'dark' : 'light'], dark))) {
    lines.push(`html[${FRAME_ATTR}] { ${name}: ${value} !important; }`)
  }
  lines.push(inspectorFrameRules(dark))
  return lines.join('\n')
}

/** Handle returned by {@link startInspectorGlass}. */
export interface InspectorGlassHandle {
  /** Re-apply the current scheme to every mounted inspector frame. */
  refresh: () => void
  /** Drop the observer and listeners. */
  dispose: () => void
}

/** A stylesheet attached to one shadow root; either constructed or a <style>. */
type ShadowEntry = { sheet: CSSStyleSheet; css: string } | { style: HTMLStyleElement; css: string }

interface FrameState {
  watched: boolean
  patched: boolean
  roots: Map<ShadowRoot, ShadowEntry>
  timer: number | undefined
  pending: number | undefined
  palette: InspectorPalette | undefined
}

/**
 * Watch for the inspector plugin's DevTools iframes and theme their documents.
 * @param scheme - the app's resolved scheme.
 * @returns a handle to refresh or dispose.
 */
export function startInspectorGlass(scheme: () => 'light' | 'dark'): InspectorGlassHandle {
  const states = new Map<HTMLIFrameElement, FrameState>()
  const classWatched = new WeakSet<Document>()
  const classObservers: MutationObserver[] = []

  const entryFor = (state: FrameState, root: ShadowRoot, css: string, win: Window | null): ShadowEntry => {
    const existing = state.roots.get(root)
    if (existing !== undefined) {
      if ('style' in existing) {
        if (existing.style.parentNode !== root) root.append(existing.style)
        if (existing.css !== css) { existing.style.textContent = css; existing.css = css }
      } else {
        if (existing.css !== css) { existing.sheet.replaceSync(css); existing.css = css }
        if (!root.adoptedStyleSheets.includes(existing.sheet)) {
          try { root.adoptedStyleSheets = [...root.adoptedStyleSheets, existing.sheet] } catch { /* fall through */ }
        }
      }
      return existing
    }
    const Ctor = win === null ? undefined : (win as unknown as { CSSStyleSheet?: typeof CSSStyleSheet }).CSSStyleSheet
    if (Ctor !== undefined) {
      try {
        const sheet = new Ctor()
        sheet.replaceSync(css)
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet]
        const entry: ShadowEntry = { sheet, css }
        state.roots.set(root, entry)
        return entry
      } catch { /* not constructible in this document: use a <style> */ }
    }
    const style = (win ?? document.defaultView)!.document.createElement('style')
    style.setAttribute(STYLE_ATTR, '')
    style.textContent = css
    root.append(style)
    const entry: ShadowEntry = { style, css }
    state.roots.set(root, entry)
    return entry
  }

  const sweepShadows = (frame: HTMLIFrameElement, state: FrameState): void => {
    if (!frame.isConnected) {
      if (state.timer !== undefined) window.clearInterval(state.timer)
      state.timer = undefined
      states.delete(frame)
      return
    }
    let doc: Document | null = null
    try { doc = frame.contentDocument } catch { doc = null }
    if (doc === null || doc.documentElement === null) return
    const win = frame.contentWindow
    const css = inspectorFrameRules(scheme() === 'dark')
    const walk = (root: Document | ShadowRoot): void => {
      for (const el of Array.from(root.querySelectorAll('*'))) {
        const shadow = (el as HTMLElement).shadowRoot
        if (shadow === null || shadow === undefined) continue
        entryFor(state, shadow, css, win)
        walk(shadow)
      }
    }
    walk(doc)
  }

  const patchAttachShadow = (frame: HTMLIFrameElement, state: FrameState): void => {
    if (state.patched) return
    const win = frame.contentWindow as unknown as { Element?: { prototype: { attachShadow: Element['attachShadow']; __dshAquaPatch?: boolean } } } | null
    const proto = win?.Element?.prototype
    if (proto === undefined || proto.__dshAquaPatch === true) return
    const original = proto.attachShadow
    proto.attachShadow = function (this: Element, init: ShadowRootInit): ShadowRoot {
      const root = original.call(this, init)
      state.patched = true
      // Defer so the widget has rendered its first pass before the sheet lands.
      if (state.pending === undefined) {
        state.pending = window.setTimeout(() => { state.pending = undefined; sweepShadows(frame, state) }, 0)
      }
      return root
    }
    proto.__dshAquaPatch = true
    state.patched = true
  }

  const apply = (frame: HTMLIFrameElement): void => {
    let doc: Document | null = null
    try { doc = frame.contentDocument } catch { doc = null }
    if (doc === null || doc.documentElement === null) return
    const dark = scheme() === 'dark'
    const root = doc.documentElement
    root.setAttribute(FRAME_ATTR, dark ? 'dark' : 'light')
    root.classList.toggle(DARK_CLASS, dark)
    if (!classWatched.has(doc)) {
      classWatched.add(doc)
      // DevTools re-toggles the class on its own media change; keep ours in force.
      const observer = new MutationObserver(() => {
        if (root.classList.contains(DARK_CLASS) !== (scheme() === 'dark')) {
          root.classList.toggle(DARK_CLASS, scheme() === 'dark')
        }
      })
      observer.observe(root, { attributes: true, attributeFilter: ['class'] })
      classObservers.push(observer)
    }
    let state = states.get(frame)
    if (state === undefined) {
      state = { watched: false, patched: false, roots: new Map(), timer: undefined, pending: undefined, palette: undefined }
      states.set(frame, state)
    }
    state.palette = readInspectorPalette()
    const css = inspectorSheet(dark, state.palette)
    let style = doc.querySelector<HTMLStyleElement>(`style[${STYLE_ATTR}]`)
    if (style === null) {
      style = doc.createElement('style')
      style.setAttribute(STYLE_ATTR, '')
      ;(doc.head ?? root).appendChild(style)
    }
    if (style.textContent !== css) style.textContent = css
    patchAttachShadow(frame, state)
    sweepShadows(frame, state)
    if (state.timer === undefined) {
      state.timer = window.setInterval(() => { sweepShadows(frame, state) }, 1500)
    }
  }

  const attach = (frame: HTMLIFrameElement): void => {
    if (!states.has(frame)) {
      frame.addEventListener('load', () => { apply(frame) })
    }
    apply(frame)
  }

  const scan = (): void => {
    for (const frame of document.querySelectorAll<HTMLIFrameElement>(INSPECTOR_FRAME)) attach(frame)
  }

  scan()
  const observer = new MutationObserver(() => { scan() })
  observer.observe(document.documentElement, { childList: true, subtree: true })
  return {
    refresh: () => { scan() },
    dispose: () => {
      observer.disconnect()
      for (const each of classObservers.splice(0)) each.disconnect()
      for (const state of states.values()) {
        if (state.timer !== undefined) window.clearInterval(state.timer)
        if (state.pending !== undefined) window.clearTimeout(state.pending)
      }
      states.clear()
    },
  }
}
