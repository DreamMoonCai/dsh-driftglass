/**
 * The text-effects page: the window map, and the face the prose is set in.
 *
 * The page used to be three cards of knobs plus a map. Two of those cards were the
 * conversation's OWN settings — its ink, its explanatory copy, its line rhythm — and
 * they answered a question about a layer rather than about a pane, which is why
 * they sat next to a map that could not point at them. They live in the conversation
 * pane now, opened by clicking that layer on the map.
 *
 * What is left here is what belongs to no single pane: the map itself, and the face,
 * the size and the weight the whole document is set in.
 */
import type { ReactElement } from 'react'
import type { AquaPageComponentProps } from './page-props.ts'
import type { AquaLocaleKey } from './locales.ts'
import { FontSections } from './font-page.tsx'
import { UiMapSection, regionLabelKey } from './ui-map.tsx'
import { ScopeMap } from './scope-map.tsx'
import { INK_LAYER_LABEL } from './ink-tree.ts'
import { type ScopeId } from './text-tuning.ts'
import type { AquaPageActions } from './panel-page.tsx'
import css from './page.module.css'
/** Copy keys for each half of the scope map. */
const SCOPE_LABEL: Readonly<Record<ScopeId, AquaLocaleKey>> = {
  code: 'aqua.scopeCode',
  terminal: 'aqua.scopeTerminal',
}

/**
 * Render the text page.
 * @param props - the page's injected setters and store.
 * @returns the page.
 */
export function TextPage(props: AquaPageComponentProps & { pageActions: AquaPageActions }): ReactElement {
  const { t, pageActions } = props

  return (
    <>
      <section className={css.section} data-dsh-theme-card>
        <div className={css.sectionTitle}>{t('aqua.inkRegions')}</div>
        <div className={css.sectionHint}>{t('aqua.inkRegionsHint')}</div>
        {/* The map, not a column of blocks: this is the same picture the press page
            draws, and clicking a pane is how its own settings open. The conversation
            layer behind the three session panes opens the session's own settings,
            because "the conversation" is a layer and not one of the panes on it. */}
        <UiMapSection
          hint={t('aqua.inkMapHint')}
          label={(id) => t(regionLabelKey(id) as AquaLocaleKey)}
          off={[]}
          onPick={pageActions.openInkPane}
          onPickSession={pageActions.openSessionPane}
          sessionLabel={t('aqua.regionSession')}
          onPickLayer={pageActions.openLayerPane}
          layerLabel={(id) => t(INK_LAYER_LABEL[id] as AquaLocaleKey)}
        />
      </section>

      {/* The code and terminal scopes: surfaces that sit outside the window's
          layer tree, so the window map cannot point at them. Their own map can,
          and one press opens that scope's pane. */}
      <section className={css.section} data-dsh-theme-card>
        <div className={css.sectionTitle}>{t('aqua.scopeMapTitle')}</div>
        <div className={css.sectionHint}>{t('aqua.scopeMapHint')}</div>
        <ScopeMap
          label={(id) => t(SCOPE_LABEL[id])}
          onPick={pageActions.openScopePane}
        />
      </section>

      {/* The face, the size and the weight: the other half of the same question.
          They used to be a tab of their own, which meant the page asked "what
          colour" in one place and "what face" in another. */}
      <FontSections {...props} />
    </>
  )
}
