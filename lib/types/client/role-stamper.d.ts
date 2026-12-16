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
import { type InkRole } from './ink-tree.ts';
/** The role attribute. An element carries one value, or none (which means body). */
export declare const ROLE_ATTRIBUTE = "data-aqua-role";
/** One role's five answers, already resolved for the pane the element sits in. */
export interface RoleValues {
    /** The ink, or '' to keep whatever the host gave the element. */
    ink: string;
    /** The face, or '' to keep the host's. */
    family: string;
    /** The size delta in px, 0 to keep the host's. */
    size: number;
    /** The weight delta in stops, 0 to keep the host's. */
    weight: number;
    /** The leading delta in percent, 0 to keep the host's. */
    leading: number;
}
/** Pane id (or '' for the window layer) → role → answers. */
export type RoleTable = Readonly<Record<string, Readonly<Record<InkRole, RoleValues>>>>;
/**
 * Whether an element's computed host colour belongs to the neutral text family
 * the skin may repaint. Anything outside it is a semantic colour and stays.
 * @param colour - the computed colour before the skin wrote anything.
 * @param family - the colours the ink-family tokens resolve to on the page.
 * @returns true when the skin may stamp its role ink over it.
 */
export declare function isStampableInk(colour: string, family: ReadonlySet<string>): boolean;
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
export declare function roleOf(tag: string, classes: readonly string[]): InkRole;
/**
 * Replace the answers and repaint the page.
 *
 * Called on mount and on every settings change. A pass over the document is the price of
 * declaring on elements: nothing can be handed down from a pane, because the host's own
 * `color`/`font-size` declarations sit closer to the text than any container.
 * @param next - the answers, keyed by pane id ('' for the window layer) and then by role.
 */
export declare function setRoleTable(next: RoleTable): void;
/**
 * Stamp every text carrier, then keep them stamped as React remounts nodes.
 *
 * `characterData` is not observed: a text change reuses the element, and its role does
 * not depend on the text. `childList` alone is enough and keeps the observer cheap.
 * @returns a disposer that disconnects the observer and removes every stamp.
 */
export declare function startRoleStamper(): () => void;
