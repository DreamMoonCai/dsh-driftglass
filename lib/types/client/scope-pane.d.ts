import type { ReactElement } from 'react';
import type { AquaPageComponentProps } from './page-props.ts';
import type { FontImportFailure } from './font-store.ts';
import { type ScopeId } from './text-tuning.ts';
/** What the pane needs beyond the page's own props. */
export interface ScopePaneProps extends AquaPageComponentProps {
    /** Which scope. */
    id: ScopeId;
    /** Whether it is showing. */
    open: boolean;
    /** Close it. */
    onClose: () => void;
    /** The scope's name, translated. */
    title: string;
    /** One line under the title. */
    hint: string;
}
/** Unused-import guard: the failure type is part of the shared font plumbing. */
export type ScopePaneFailure = FontImportFailure;
/**
 * Render one scope's settings.
 * @param props - the page's injected setters and store, the scope id and its copy.
 * @returns the pane.
 */
export declare function ScopePane(props: ScopePaneProps): ReactElement;
