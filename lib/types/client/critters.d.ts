/**
 * The ambient scene's markup, sized by the tuning the page writes.
 *
 * The critters used to be a fixed list of ten elements with their widths in
 * inline attributes. Two of the three knobs the page offers need more than that:
 * `scale` has to multiply a width the element owns, and `density` has to change
 * how many of them exist at all.
 *
 * So each critter carries `--w` (its own base width) and the stylesheet computes
 * `width: calc(var(--w) * var(--dsh-aqua-critter-scale, 1))`. Density is applied
 * here, because a count cannot be expressed in CSS: the list is generated from a
 * template, repeated until it reaches the requested total.
 */
/**
 * Path of the fish glyph, shared with the sample.
 *
 * One path, 3448 characters. It was truncated to its first 97 while being moved
 * into this file — an unterminated `d` attribute draws nothing at all, so every
 * fish in the scene and in the sample disappeared at once while the markup looked
 * perfectly correct in DevTools.
 */
export declare const FISH_PATH: string;
/**
 * Build the scene markup for a density multiplier.
 *
 * The template is the shipped scene; a multiplier above 1 repeats it, each repeat
 * nudged in position and speed so the copies do not swim in lockstep. Below 1 the
 * list is cut, keeping the order so a sparse scene still has one of each kind near
 * the top.
 * @param density - 0.2-2; 1 is the shipped scene.
 * @returns the inner HTML of the ambient container.
 */
export declare function ambientScene(density?: number): string;
/** Build the ambient container element (or reuse an existing one). */
export declare function ensureAmbientScene(density?: number): HTMLElement;
/**
 * Replace the critters in an existing scene, keeping the fluid canvas.
 * @param scene - the ambient container.
 * @param density - the count multiplier.
 */
export declare function repopulateCritters(scene: HTMLElement, density: number): void;
/** Remove the ambient container wherever it lives. */
export declare function removeAmbientScene(): void;
/** Add the page edge-fade bands (5px gradient blur over the chat content). */
export declare function ensurePageFades(): void;
/** Remove the edge-fade bands. */
export declare function removePageFades(): void;
