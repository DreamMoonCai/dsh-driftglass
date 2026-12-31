/**
 * Runtime seam stamper.
 *
 * The Aqua stylesheet keys off stable data-* hooks (`data-dsh-frame`,
 * `data-dsh-sidebar-root`, `data-hero-headline`, …). In the monorepo those
 * hooks are authored into the base packages' source; for a self-contained
 * distribution (installed against a stock DSH) this module stamps them onto
 * the matching elements at runtime, so the stylesheet works with zero base
 * edits. Each selector uses only stable attributes already present in the
 * stock UI (`data-composer-card`, `data-conversation-composer-overlay`,
 * ARIA roles) or lightningcss-preserved class-name substrings.
 *
 * Stamps are idempotent and inert without the `data-dsh-aqua` root attribute
 * (the whole stylesheet is gated on it), so they are simply left in place when
 * the layer flips off — "off" still renders the exact stock UI.
 */
import { subscribeDomMutations } from './dom-feed.ts'

interface Seam {
  /** Attribute to stamp (bare name; value is always '' unless `value` says otherwise). */
  readonly attribute: string
  /** CSS selector for the element(s) to stamp. */
  readonly selector: string
  /** Stamp only the first (topmost) match, not every descendant match. */
  readonly first?: boolean
  /**
   * Attribute value, when the attribute has to carry one.
   *
   * The press is tuned per region, so the pane has to say which region it is.
   * Carrying it in the same attribute keeps one hook instead of two that could
   * disagree about which panes exist.
   */
  readonly value?: string
  /**
   * Stamp only when the matched element passes this test, and REMOVE the
   * attribute when it does not. The 0.4 composer anchor exists permanently,
   * so "matched" alone would paint an empty glass strip over the input card
   * whenever no board is mounted inside it.
   */
  readonly when?: (el: HTMLElement) => boolean
}

const SEAMS: readonly Seam[] = [
  // The layout frame: the sidebar column's direct parent.
  { attribute: 'data-dsh-frame', selector: ':has(> [class*="sidebarCol"])' },
  // The sidebar content root (topmost `root` under the column — settings
  // internals also carry a `root` class but sit deeper, so first match wins).
  { attribute: 'data-dsh-sidebar-root', selector: '[class*="sidebarCol"] [class*="root"]', first: true },
  // New-session button (the raised-surface seam).
  { attribute: 'data-dsh-surface', selector: 'button[class*="newSession"]' },
  // Trajectory view (the only composer-overlay view today).
  //
  // 0.4 renamed the anchor (data-conversation-composer-overlay →
  // data-composer-overlay) and made it PERMANENT: it always sits in the DOM
  // hosting the composer's plugin-slot wrappers (data-slot=…, data-plugin=…).
  // No content test can separate an idle anchor from a busy one reliably
  // (the slot wrapper itself is a non-plugin child), and stamping the idle
  // anchor painted a blank glass strip over the input card. So 0.4's anchor is
  // NOT stamped: the composer card it sits in is already a stamped spot
  // (data-dsh-inputbar), and the trajectory/statistics glass decoration for
  // 0.4 needs its own seam once a live 0.4 install shows where the board
  // actually mounts. The 0.2/0.3 anchor only exists while a board is mounted,
  // so the old spelling keeps its exact behaviour.
  { attribute: 'data-dsh-trajectory', selector: '[data-conversation-composer-overlay]' },
  // Right workbench column (0.2.2 renders it as layout's `[data-rightbar-col]`;
  // the 0.2.1-era `detailsCol` class never existed in stock DSH, so the old
  // selector silently matched nothing).
  { attribute: 'data-dsh-details', selector: '[data-rightbar-col]', first: true },
  // Composer bar root: the composer card's direct parent.
  { attribute: 'data-dsh-inputbar', selector: ':has(> [data-composer-card])' },
  // Composer attach "+" button.
  { attribute: 'data-dsh-add', selector: '[data-composer-card] [class*="add"]' },
  // Session stats line under the composer. It used to be a `[class*="root"]`
  // inside the composer.dock slot; 0.2.3 replaced that component with a row of
  // pills (`span[data-composer-stat]`), and `StatsPills.module.css` has no `root`
  // class at all — so the old selector matched nothing and the fused composer
  // slab never switched on.
  //
  // The stable hook is the layout's own dock band (`data-composer-dock`). The
  // `> *` on the slot anchor is what makes it mean "the slot has a
  // registration": the anchor div is always rendered, so without it the band
  // would count as docked even on an empty slot.
  {
    attribute: 'data-dsh-stats',
    selector: '[data-composer-dock]:has(> [data-slot="conversation.composer.dock"] > *)',
  },
  // Spotlight / hover-tilt panes: the floating-glass surfaces the cursor
  // glow and the geometric press target. The inputbar (composer + its
  // docked stats band) is ONE spot so the fused piece tilts and glows
  // together; the small + bead and chat bubbles stay out so the effect
  // reads as "the glass panes", not every surface.
  //
  // The header rule picks the conversation header, and ONLY that one. A main
  // panel replaces the whole main column, and several of them draw their own
  // `<header>` — the plugin manager's toolbar row is one — so an unqualified
  // `header` matched the toolbar instead and put the glow and the press on a
  // strip of buttons. The panel itself is stamped below, so the whole card
  // answers the pointer and the toolbar inside it stays still.
  { attribute: 'data-dsh-aqua-spot', selector: 'header:not([data-plugin-panel] *):not([data-global-panel] *)', first: true },
  { attribute: 'data-dsh-aqua-region', selector: 'header:not([data-plugin-panel] *):not([data-global-panel] *)', first: true, value: 'header' },
  // A main-area panel page (plugin manager, scheduled tasks): it is one big
  // glass card, so it takes the same glow and press as the floating panes.
  { attribute: 'data-dsh-aqua-spot', selector: 'section[data-plugin-panel]', first: true },
  { attribute: 'data-dsh-aqua-spot', selector: '[class*="sidebarCol"]', first: true },
  { attribute: 'data-dsh-aqua-region', selector: '[class*="sidebarCol"]', first: true, value: 'sidebar' },
  { attribute: 'data-dsh-aqua-spot', selector: '[data-dsh-inputbar]' },
  { attribute: 'data-dsh-aqua-region', selector: '[data-dsh-inputbar]', value: 'composer' },
  { attribute: 'data-dsh-aqua-spot', selector: '[data-dsh-trajectory]' },
  // The right workbench card: the third floating pane, so it takes the same
  // cursor glow and press as the other two. Stamped after the details seam.
  { attribute: 'data-dsh-aqua-spot', selector: '[data-dsh-details]', first: true },
  { attribute: 'data-dsh-aqua-region', selector: '[data-dsh-details]', first: true, value: 'rightbar' },
  // The session panel (the floating "环境" card over the transcript): the
  // fifth glass pane, so it answers the pointer exactly like the others.
  { attribute: 'data-dsh-aqua-spot', selector: 'aside[data-session-panel]', first: true },
  { attribute: 'data-dsh-aqua-region', selector: 'aside[data-session-panel]', first: true, value: 'env' },
  // The session-auto-resume recovery card: a floating `section` the host
  // renders into the overlay layer, with a visually hidden `role='status'`
  // child as its only stable hook. It paints `--dsw-alias-bg-layer-2` (an
  // opaque slab), so it gets the glass recipe and answers the pointer like the
  // other floating panes.
  { attribute: 'data-dsh-recovery-card', selector: "[class*='overlayLayer'] section:has(> [role='status'])" },
  { attribute: 'data-dsh-aqua-spot', selector: '[data-dsh-recovery-card]' },
  // The settings sheet and the confirm panels: `role='dialog'` portals on
  // <body> that this skin paints as glass, so they take the same glow and
  // press as the cards.
  //
  // The portal chain is `body > [data-document-portal] > [role='presentation']
  // > [role='dialog']`. That middle wrapper is the host's `createDocumentPortal`
  // layer (`display: contents`), and it is what the shapes below have to allow
  // for: 0.2.3-alpha.4 added it, and the old `body > [role='presentation'] >
  // [role='dialog']` form is a direct-child chain, so it stopped matching and the
  // sheet lost both its glow and its press. `:not([role='dialog'])` keeps the
  // selector anchored to the outermost layer, so a dialog nested inside another
  // dialog's body is not stamped twice.
  //
  // The image viewer is excluded here. Its `role='dialog'` is a full-viewport
  // backdrop (`XwvSfW_backdrop`, `position: fixed; inset: 0`) that owns nothing
  // but the dim; washing it with the sheet fill painted the whole window. The
  // pane the pointer should answer is the picture inside it, stamped below.
  { attribute: 'data-dsh-aqua-spot', selector: 'body > [role="dialog"]:not([class*="backdrop"]), body > [data-document-portal] > [role="presentation"] > [role="dialog"]:not([class*="backdrop"]), body > [role="presentation"] > [role="dialog"]:not([class*="backdrop"])' },
  // The sheets are one region of their own. Every dialog plate used to read the
  // global pair, so tuning the rail's angle silently moved the settings sheet too,
  // and there was no way to give a plate a gentler gesture than a full-height
  // column — which is what a centred plate needs, since it floats over a dim with
  // margin on every side.
  { attribute: 'data-dsh-aqua-region', selector: 'body > [role="dialog"]:not([class*="backdrop"]), body > [data-document-portal] > [role="presentation"] > [role="dialog"]:not([class*="backdrop"]), body > [role="presentation"] > [role="dialog"]:not([class*="backdrop"])', value: 'dialog' },
  // The image viewer's picture: the surface the pointer should answer in that
  // layer. Scoped through the backdrop's own class so a settings dialog that
  // happens to contain an image is never picked up.
  { attribute: 'data-dsh-aqua-spot', selector: '[class*="backdrop"] img', first: true },
  { attribute: 'data-dsh-aqua-region', selector: '[class*="backdrop"] img', first: true, value: 'viewer' },
  { attribute: 'data-dsh-aqua-spot', selector: '[data-dsh-surface]' },
  // The glass theme's own page: its head card and each section card are glass,
  // so they answer the pointer like every other pane. Marked by the page's own
  // `data-dsh-theme-card` attribute — the page is plain DOM this plugin owns,
  // so no host selector is involved.
  { attribute: 'data-dsh-aqua-spot', selector: '[data-dsh-theme-card]' },
  // The theme page's own right pane. It is a glass card like the rest, so it
  // answers the pointer the same way; `SideSheet` stamps the hook.
  { attribute: 'data-dsh-aqua-spot', selector: '[data-dsh-side-sheet]' },
  // The "edited N files" card the transcript prints after a turn writes to
  // disk. It is a self-contained glass card sitting in the conversation, so it
  // takes the same glow and press as the floating panes. `data-changed-files`
  // is the host's own attribute on its root div; the module class is hashed.
  { attribute: 'data-dsh-aqua-spot', selector: '[data-changed-files]', first: true },
  // The turn navigator's tick marks (the history rail beside the transcript).
  // Each turn is a virtualized `button[data-index]` inside the rail's `<nav>`;
  // the stamp lets the stylesheet colour the ticks with the scrollbar ink
  // without keying off a hashed module class that changes every release.
  { attribute: 'data-dsh-turn-mark', selector: 'nav button[data-index]' },
  // The sidebar wordmark button (its badge plate gets the official pill).
  { attribute: 'data-dsh-wordmark', selector: '[class*="sidebarCol"] [class*="brand"]', first: true },
  // Floating popups: they take the press but never the glow. A menu or a picker is
  // its own glass, so the cursor-driven press measures it fine; the glow overlay
  // cannot go inside one, both because these boxes scroll (`overflow-y: auto`, so
  // an absolutely positioned child grows a scrollbar) and because the pane rule
  // keyed off `data-dsh-aqua-spot` sets `position: relative`, which would tear a
  // `fixed` popup out of the trigger it is anchored to.
  //
  // The composer card's own "/" and "@" lists are excluded: they live inside the
  // card, which is already a spot, and pressing the list separately would fight
  // the card's own press mid-gesture.
  { attribute: 'data-dsh-aqua-pressable', selector: '[role="menu"]:not([data-composer-card] *), [role="listbox"]:not([data-composer-card] *)' },
  // The panel and tab menus reach the document through a portal and carry no
  // role of their own: the host marks them `data-menu-popup`, which is the only
  // stable hook across releases (the module classes are hashed).
  { attribute: 'data-dsh-aqua-pressable', selector: '[data-menu-popup]:not([data-composer-card] *)' },
  { attribute: 'data-dsh-aqua-pressable', selector: '[data-dockkit-tab-menu]' },
  // An anchored sheet (`position-anchor`, i.e. a CSS-anchor-positioned popup)
  // reaches <body> through the same document portal the dialogs use.
  { attribute: 'data-dsh-aqua-pressable', selector: 'body > [role="dialog"][style*="position-anchor"], body > [role="dialog"][style*="positionAnchor"], body > [data-document-portal] > [role="dialog"][style*="position-anchor"], body > [data-document-portal] > [role="dialog"][style*="positionAnchor"]' },
]

function stamp(seam: Seam): void {
  const value = seam.value ?? ''
  const sweep = (el: Element): void => {
    const ok = seam.when === undefined || seam.when(el as HTMLElement)
    if (ok && el.getAttribute(seam.attribute) !== value) el.setAttribute(seam.attribute, value)
    if (!ok && el.hasAttribute(seam.attribute)) el.removeAttribute(seam.attribute)
  }
  if (seam.first) {
    const el = document.querySelector(seam.selector)
    if (el !== null) sweep(el)
    return
  }
  for (const el of document.querySelectorAll(seam.selector)) {
    sweep(el)
  }
}

function stampAll(): void {
  for (const seam of SEAMS) stamp(seam)
}


/**
 * Stamp the seams once, then keep them stamped as React remounts nodes.
 * @returns a disposer that disconnects the observer.
 */
export function startSeamStamper(): () => void {
  stampAll()
  const unsubscribe = subscribeDomMutations(stampAll)
  return () => { unsubscribe() }
}
