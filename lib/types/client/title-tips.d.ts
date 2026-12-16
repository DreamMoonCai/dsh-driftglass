/**
 * One tooltip language: take the platform `title` over and draw it as the
 * host's own chip.
 *
 * The app has two tooltip mechanisms and they look nothing alike:
 *
 *  - `Tooltip`, the host primitive. A portal bubble on
 *    `--dsw-alias-tooltip-bg` (bluish-850 = `#2c2c2e`), white text, 13px/20px,
 *    3px 7px padding, `--dsw-radius-sm`. The stop button uses it, and it carries
 *    the `Esc Esc` hint the button has no room to show.
 *  - the platform `title` attribute. A white rounded rectangle in the system
 *    font, drawn by the OS OUTSIDE the page's paint, so no selector reaches it.
 *
 * The only way to make the second read like the first is to take the string off
 * the attribute and draw it here with the same tokens. That is what this module
 * does. The attribute moves to {@link TIP_LABEL_ATTR} rather than being dropped,
 * so the text survives a re-scan and comes back on dispose — "theme off" means
 * the stock browser tip again.
 *
 * The previous attempt at this was reverted because the chip raced the platform:
 * the attribute was still on the element for a frame, so the OS drew its
 * rectangle on top of (or instead of) the chip and the flicker read as a glitch.
 * Two changes remove that race for good:
 *
 *  1. the attribute is removed on the SAME frame it appears — the seam stamper's
 *     observer watches `title` as an attribute, not just new nodes, so a React
 *     re-render that rewrites it is caught immediately;
 *  2. the chip is only ever shown from `pointerover`/`focusin`, never
 *     speculatively, so there is no window in which both can be visible.
 *
 * Scope is deliberate, carried over from the first attempt: a `title` on a link,
 * an image or an SVG is a content fallback for something the author could not
 * render, and a `title` longer than {@link MAX_TIP_LENGTH} reads as prose. Those
 * keep the platform behaviour — replacing them with a chip would lose
 * information, which is worse than an inconsistent colour.
 */
/** Attribute holding the tip text while the element is under this module. */
export declare const TIP_LABEL_ATTR = "data-dsh-tip-label";
/** Marker on the single chip element this module owns. */
export declare const TIP_HOST_ATTR = "data-dsh-tip";
/**
 * Take the platform tips over and draw them as the host's chip.
 * @returns a disposer that restores every moved attribute.
 */
export declare function startTitleTips(): () => void;
