/**
 * Imported fonts: the bytes live in IndexedDB, the page gets an `@font-face`.
 *
 * A CJK face runs 8–24 MB, far past localStorage's ~5 MB quota, so the blob goes
 * to IndexedDB and only its id is stored in the settings. Each stored file is
 * injected as one `@font-face` rule whose family is the name read out of the
 * font's own `name` table, which is what the picker offers.
 *
 * Three failure modes shaped this module, all of them silent in the first
 * version:
 *
 * - One unreadable record aborted the whole injection pass, which left every
 *   imported face unregistered while the panel's `catch` swallowed the error —
 *   the list went empty and there was no row left to delete the bad record.
 *   A broken record is pruned individually now.
 * - The family name is text from the file that gets spliced into CSS. It is
 *   sanitised before it reaches the stylesheet.
 * - Removing a font left its object URL allocated forever; it is revoked.
 */
import type { ImportedFont } from './typography.ts';
/** Why an import was rejected, so the panel can say something useful. */
export type FontImportFailure = 'empty' | 'too-large' | 'not-a-font' | 'collection';
/** Raised by {@link saveImportedFont} with a machine-readable reason. */
export declare class FontImportError extends Error {
    readonly reason: FontImportFailure;
    constructor(reason: FontImportFailure);
}
/**
 * Persist one picked font file and report the family it carries.
 *
 * A file whose family is already imported replaces that entry instead of
 * producing a second, unreachable row with the same stack.
 * @param file - the picked file.
 * @returns the stored font's metadata.
 * @throws FontImportError when the file is empty, oversized, not a font, or a collection.
 */
export declare function saveImportedFont(file: File): Promise<ImportedFont>;
/** Delete one stored font (its object URL is released by {@link releaseImportedFont}). */
export declare function deleteImportedFont(id: string): Promise<void>;
/** Revoke one font's object URL; nothing else frees that memory. */
export declare function releaseImportedFont(id: string): void;
/**
 * Read every stored font, inject one `@font-face` per family and return the list
 * the panel offers. Safe to call on every boot.
 * @returns the imported fonts, oldest first.
 */
export declare function ensureImportedFontFaces(): Promise<ImportedFont[]>;
