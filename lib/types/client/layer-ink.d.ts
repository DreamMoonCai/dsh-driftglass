/**
 * One layer's three text roles, each as its own card.
 *
 * The card carries the three sources first, because that is the decision; the detail
 * rows under it appear only for 自定义, because a colour, a face and a weight are what
 * "a value of my own" means and none of them applies to a role that follows its layer or
 * takes the preset. Showing the rows under every source is what let a reader set a colour
 * the source then ignored.
 *
 * The outermost layer has no parent, so its cards offer two sources. That is the only
 * place the two editors differ.
 */
import type { ReactElement } from 'react';
import type { AquaPageComponentProps } from './page-props.ts';
import type { AquaLocaleKey } from './locales.ts';
import { type InkLayer, type InkMode, type InkRole, type RoleInk } from './ink-tree.ts';
/** What the editor needs beyond the page's own props. */
export interface LayerRolesProps extends AquaPageComponentProps {
    /** Which layer. */
    layer: InkLayer;
}
/**
 * The rows under a role that has values of its own.
 *
 * Extracted because a pane's card and a layer's card ask exactly the same questions
 * about exactly the same record shape — only where the answer is written differs.
 * Sharing the rows is what keeps a 字号 offered on one card from being missing on the
 * other, which is how the page ended up with a document-wide size knob and four roles
 * that could not use it.
 *
 * Every row is a slider plus a number box plus its own follow button. The follow
 * decision used to be a per-row dropdown stop ("跟随预设字重" as the first option of a
 * select, "跟随配色浓度" as stop zero of a stepped track), which had three problems: the
 * stop list had to carry a value that is not on the scale, the grip parked at the
 * track's left end read as "set to the minimum", and one button per role could not
 * express "palette weight, my own size". A row that follows now shows the number the
 * palette paints and starts its grip there; the first move or one press of 取消跟随
 * makes that number the reader's own.
 *
 * 强度 is folded into the colour rather than being an alpha channel of its own: it dims the
 * glyphs without dimming the glass behind them, and it applies to a role whose colour the
 * reader never touched, which is the whole point of a hint.
 */
export interface RoleRowsProps {
    t: (key: AquaLocaleKey) => string;
    role: InkRole;
    record: RoleInk;
    /** The colour for the scheme on screen. */
    colour: string;
    /** The board on screen; the colour row's seed is per scheme. */
    scheme: 'light' | 'dark';
    onColour: (value: string) => void;
    onFace: (family: string, weight: number, size: number, opacity: number, leading: number) => void;
}
/** Render a role's colour, face, weight, size and strength. */
export declare function RoleRows(props: RoleRowsProps): ReactElement;
/**
 * One role's card: the three sources, then the rows for 自定义.
 *
 * Shared by the pane's editor and the layer's, because they ask the same question one
 * depth apart. They used to be two different renderings — the layer's buttons carried
 * icons and the pane's did not — which is how a rail ended up showing two copies of one
 * editor, one of them with a different shape.
 */
export interface RoleCardProps {
    t: (key: AquaLocaleKey) => string;
    role: InkRole;
    record: RoleInk;
    /** The sources this card may offer; the outermost layer has no parent. */
    modes: readonly InkMode[];
    colour: string;
    /** The board on screen; a colour row seeds from it when it stops following. */
    scheme: 'light' | 'dark';
    onMode: (mode: InkMode) => void;
    onColour: (value: string) => void;
    onFace: (family: string, weight: number, size: number, opacity: number, leading: number) => void;
}
/** Render one role's card. */
export declare function RoleCard(props: RoleCardProps): ReactElement;
/**
 * Render one layer's three roles.
 * @param props - the page's injected face and the layer.
 * @returns the editor.
 */
export declare function LayerRoles(props: LayerRolesProps): ReactElement;
