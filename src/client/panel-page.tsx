/**
 * The glass theme's own page in the left sidebar's panel list.
 *
 * The host owns the click behaviour: a `sidebar.panellist` registration puts an
 * icon in the rail, and a `main` registration under the SAME key is what the
 * main column swaps to when that icon is pressed. Neither half navigates on its
 * own, so there is no `layout.selectPanel` call anywhere in this plugin.
 *
 * Layout: one head card carrying the title, the current page's subtitle and the
 * master switch; a tab strip; then the page body. The head is a card rather
 * than a bare title row because the master switch lives in it — the one control
 * that has to be reachable from every page.
 */
import { useEffect, useState } from 'react'
import type { ReactElement } from 'react'
import { AmbientPage, BackgroundPage, HoverPage, MaterialPage } from './sections.tsx'
import { CritterGlowSwitch } from './sections.tsx'
import type { AquaPageComponentProps } from './page-props.ts'
import type { AquaLocaleKey } from './locales.ts'
import { WhalePane } from './whale-pane.tsx'
import { EffectPane } from './effect-pane.tsx'
import { Knob } from './AquaControls.tsx'
import { PRESS_STILL_RANGE } from './press-still.ts'
import { CrittersSample, MeshSample, PressSample, SpotlightSample } from './live-samples.tsx'
import { SheetHandoverContext, useColumnCollapse } from './side-sheet.tsx'
import type { PageId, PaneId } from './page-state.ts'
import type { PressRegion } from './region-tuning.ts'
import { INK_REGIONS, SCOPE_IDS, type InkRegion, type ScopeId } from './text-tuning.ts'
import { REGION_IDS } from './region-tuning.ts'
import { BLUR_LAYER_IDS } from './blur-tuning.ts'
import { BlurLayerPane, BlurRegionPane } from './blur-pane.tsx'
import { RegionPane } from './region-pane.tsx'
import { PressWindowPane } from './press-window-pane.tsx'
import { MediaLibraryPane } from './media-pane.tsx'
import { TextPage } from './text-page.tsx'
import { InkPane } from './ink-pane.tsx'
import { ScopePane } from './scope-pane.tsx'
import { ThemePage } from './theme-page.tsx'
import { SessionPane } from './session-pane.tsx'
import { LayerPane } from './layer-pane.tsx'
import { INK_LAYER_HINT, INK_LAYER_IDS as INK_LAYERS, type InkLayer } from './ink-tree.ts'
import { regionHintKey, regionLabelKey } from './ui-map.tsx'
import { loadPageTab, loadPaneOpen, savePageTab, savePaneOpen } from './page-state.ts'
import css from './page.module.css'

/**
 * What a page body can ask the shell to do.
 *
 * The shell owns the pane because the pane is a second COLUMN of the page; a
 * page body renders inside the first column and cannot put a sibling beside
 * itself. A card that has a pane calls `openWhalePane`.
 */
export interface AquaPageActions {
  /** Open the whale pane. */
  openWhalePane: () => void
  /** Open the critters pane. */
  openCrittersPane: () => void
  /** Open the grid pane. */
  openMeshPane: () => void
  /** Open the glow pane. */
  openSpotlightPane: () => void
  /** Open the press pane. */
  openPressPane: () => void
  /** Open the window layer's press pair (the whole-window gesture). */
  openPressWindow: () => void
  /** Open one pane of the window, chosen on the map. */
  openRegionPane: (id: PressRegion) => void
  /** Open one pane's blur / frost settings (material page's blur map). */
  openBlurPane: (id: PressRegion) => void
  /** Open a blur layer pane (material page's layer row). */
  openBlurLayerPane: (layer: 'window' | 'session' | 'sidebar' | 'rightbar') => void
  /** Open the session blur layer pane from the map. */
  openBlurLayerSession: () => void
  /** Open the backdrop library drawer. */
  openLibrary: () => void
  /** Open one pane's text settings. */
  openInkPane: (id: InkRegion) => void
  /** Open the conversation layer's own text settings. */
  openSessionPane: () => void
  /** Open one ink layer's text settings. */
  openLayerPane: (id: InkLayer) => void
  /** Open the code or terminal scope's own settings. */
  openScopePane: (id: ScopeId) => void
}

/** Copy keys for each scope's pane title and hint. */
const SCOPE_COPY: Readonly<Record<ScopeId, { title: AquaLocaleKey; hint: AquaLocaleKey }>> = {
  code: { title: 'aqua.scopeCode', hint: 'aqua.scopeCodeHint' },
  terminal: { title: 'aqua.scopeTerminal', hint: 'aqua.scopeTerminalHint' },
}

/** One page in the tab strip. */
interface PageDef {
  /** Stable id, also the React key. */
  id: PageId
  /** Label in the tab strip. */
  label: AquaLocaleKey
  /** Subtitle under the title; changes with the page, per the brief. */
  subtitle: AquaLocaleKey
  /** Body renderer. */
  render: (props: AquaPageComponentProps, pageActions: AquaPageActions) => ReactElement
}

/** The four pages, in the order the brief listed them. */
const PAGES: readonly PageDef[] = [
  { id: 'material', label: 'aqua.tabMaterial', subtitle: 'aqua.subMaterial', render: (props, pageActions) => <MaterialPage {...props} pageActions={pageActions} /> },
  { id: 'background', label: 'aqua.tabBackground', subtitle: 'aqua.subBackground', render: (props, pageActions) => <BackgroundPage {...props} pageActions={pageActions} /> },
  { id: 'ambient', label: 'aqua.tabAmbient', subtitle: 'aqua.subAmbient', render: (props, pageActions) => <AmbientPage {...props} pageActions={pageActions} /> },
  { id: 'hover', label: 'aqua.tabHover', subtitle: 'aqua.subHover', render: (props, pageActions) => <HoverPage {...props} pageActions={pageActions} /> },
  { id: 'theme', label: 'aqua.tabTheme', subtitle: 'aqua.subTheme', render: props => <ThemePage {...props} /> },
  { id: 'text', label: 'aqua.tabText', subtitle: 'aqua.subText', render: (props, pageActions) => <TextPage {...props} pageActions={pageActions} /> },
]

/**
 * Sidebar icon for the panel list.
 *
 * Drawn inline rather than imported from `@deepseek-ai/dsh-client-ui-primitives`:
 * that package is the host's own and is not a dependency of this one, so an
 * import would resolve in the monorepo and break in a bare `npm i` of the
 * published tarball.
 * @param props - the panel icon props (the rail passes the size it wants).
 * @returns the glyph.
 */
export function AquaPanelIcon({ size }: { size?: number }): ReactElement {
  const px = size ?? 16
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {/* A pane of glass with a highlight across its upper third. */}
      <rect
        x="1.9"
        y="2.4"
        width="12.2"
        height="11.2"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M2.6 6.1c2.2-1.15 4.3-1.7 6.4-1.7 1.9 0 3.3.42 4.3 1.26"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.55"
      />
      <circle cx="10.9" cy="10.6" r="1.15" fill="currentColor" opacity="0.75" />
    </svg>
  )
}

/** Injected face the page needs from the plugin body. */
export type AquaPanelPageInjected = AquaPageComponentProps

/**
 * Render the theme page.
 * @param props - composed slot props (injected setters + locale + store).
 * @returns the panel page.
 */
/** The press pane's still-cancel card: the switch and its rest-time knob. */
function PressStillCard(props: Pick<AquaPageComponentProps, 't' | 'useStore' | 'setPressStill' | 'setPressStillMs'>): ReactElement {
  const { t, useStore, setPressStill, setPressStillMs } = props
  const on = useStore(s => s.pressStill)
  const ms = useStore(s => s.pressStillMs)
  return (
    <section className={css.paneCard} data-dsh-theme-card aria-label={t('aqua.pressStill')}>
      <div className={css.rowHead}>
        <span className={css.rowText}>
          <span className={css.sectionTitle}>{t('aqua.pressStill')}</span>
          <span className={css.sectionHint}>{t('aqua.pressStillHint')}</span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={t('aqua.pressStill')}
          className={on ? `${css.switch} ${css.switchOn}` : css.switch}
          onClick={() => { setPressStill(!on) }}
        >
          <span className={css.switchKnob} />
        </button>
      </div>
      <Knob
        label={t('aqua.pressStillMs')}
        value={ms}
        min={PRESS_STILL_RANGE.min}
        max={PRESS_STILL_RANGE.max}
        step={PRESS_STILL_RANGE.step}
        unit={PRESS_STILL_RANGE.unit}
        disabled={!on}
        onChange={setPressStillMs}
      />
    </section>
  )
}

export function AquaPanelPage(props: AquaPanelPageInjected): ReactElement {
  const { t, setEnabled, useStore } = props
  const enabled = useStore(s => s.enabled)
  // Both are read HERE, not at the drawer's props below. They used to be called
  // inline inside the `{enabled && …}` block, so switching the theme off removed
  // two hook calls from the same component — React refuses to render a tree whose
  // hook count changed, and the whole page went blank until a relaunch. A hook
  // read at the top cannot be inside a branch.
  const dark = useStore(s => s.dark)
  const background = useStore(s => s.background)
  // The tab and the pane are restored, not reset: leaving the page and coming
  // back used to drop the user on 材质 with the pane closed, which reads as a
  // broken page rather than a fresh visit.
  const [active, setActive] = useState<PageId>(() => loadPageTab())
  const page = PAGES.find(entry => entry.id === active) ?? PAGES[0]
  // The pane is the page's second column, so the shell owns it and hands the
  // cards a way to ask for it. Which pane is stored rather than a boolean: four
  // cards open one now, and coming back to the wrong one is a different page than
  // the one that was left.
  const [pane, setPane] = useState<PaneId | null>(() => loadPaneOpen())
  // True for the render in which one open pane is replaced by another. The lane
  // stays at its open width through that swap (see SheetHandoverContext), so the
  // content column does not drop back to the centre for a frame. It stays true
  // for as long as the incoming pane is open: clearing it after the commit would
  // re-run the sheet's entrance effect with handover false and replay the slide.
  const [handover, setHandover] = useState(false)

  useEffect(() => { savePageTab(active) }, [active])
  useEffect(() => { savePaneOpen(pane) }, [pane])
  const narrow = useColumnCollapse()
  const openPane = (next: PaneId | null): void => {
    setHandover(pane !== null && next !== null)
    setPane(next)
  }
  const pageActions: AquaPageActions = {
    openWhalePane: () => { openPane('whale') },
    openCrittersPane: () => { openPane('critters') },
    openMeshPane: () => { openPane('mesh') },
    openSpotlightPane: () => { openPane('spotlight') },
    openPressPane: () => { openPane('press') },
    openPressWindow: () => { openPane('pressWindow') },
    openRegionPane: (id) => { openPane(id) },
    openBlurPane: (id) => { openPane(`blur:${id}`) },
    openBlurLayerPane: (layer) => { openPane(`blurLayer:${layer}`) },
    openBlurLayerSession: () => { openPane('blurLayer:session') },
    openLibrary: () => { openPane('library') },
    openInkPane: (id) => { openPane(`ink:${id}`) },
    openSessionPane: () => { openPane('session') },
    openLayerPane: (id) => { openPane(`layer:${id}`) },
    openScopePane: (id) => { openPane(`scope:${id}`) },
  }
  const closePane = (): void => { openPane(null) }

  return (
    <div className={css.page} data-narrow={narrow && pane !== null ? '' : undefined}>
      <div className={css.pageScroll}>
        <div className={css.pageBody}>
        <div className={css.headCard} data-dsh-theme-card>
          <div className={css.headText}>
            <h1 className={css.headTitle}>{t('aqua.title')}</h1>
            <div className={css.headSub}>{enabled ? t(page.subtitle) : t('aqua.description')}</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-label={t('aqua.title')}
            aria-checked={enabled}
            className={enabled ? `${css.switch} ${css.switchOn}` : css.switch}
            onClick={() => { setEnabled(!enabled) }}
          >
            <span className={css.switchKnob} />
          </button>
        </div>

        {/* Off means off: no tab strip and no page body. The switcher is a
            control for a theme that is not running, so it stays hidden until the
            master switch is back on — the head card alone carries the state and
            the way back. */}
        {enabled && (
          <>
            <div className={css.tabs} role="tablist" aria-label={t('aqua.title')}>
              {PAGES.map(entry => (
                <button
                  key={entry.id}
                  type="button"
                  role="tab"
                  aria-selected={entry.id === active}
                  className={entry.id === active ? css.tabActive : css.tab}
                  onClick={() => { setActive(entry.id) }}
                >
                  {t(entry.label)}
                </button>
              ))}
            </div>
            {page.render(props, pageActions)}
          </>
        )}
        </div>
      </div>
      {/* One lane, four possible bodies. `SideSheet` is keyed on the pane so a
          switch between two panes replays the entrance rather than swapping the
          content inside a pane that is already open. The handover context turns
          that entrance off for the switch itself: the lane is already open, and
          replaying it passes the column through the centre. */}
      {enabled && (
        <SheetHandoverContext.Provider value={handover}>
          <WhalePane {...props} open={pane === 'whale'} onClose={closePane} />
          <EffectPane
            {...props}
            id="critters"
            open={pane === 'critters'}
            onClose={closePane}
            title={t('aqua.critters')}
            sample={(tuning) => <CrittersSample tuning={tuning} />}
            hint={t('aqua.crittersPaneHint')}
            scaleLabel={t('aqua.crittersScale')}
            scaleRange={{ min: 0.4, max: 2.5, step: 0.1, unit: 'x' }}
            densityLabel={t('aqua.crittersDensity')}
            densityRange={{ min: 0.2, max: 2, step: 0.1, unit: 'x' }}
            customExtra={(
              <CritterGlowSwitch t={t} useStore={props.useStore} setFishGlow={props.setFishGlow} />
            )}
          />
          <EffectPane
            {...props}
            id="mesh"
            open={pane === 'mesh'}
            onClose={closePane}
            title={t('aqua.mesh')}
            sample={(tuning, dark) => <MeshSample dark={dark} tuning={tuning} />}
            hint={t('aqua.meshPaneHint')}
            scaleLabel={t('aqua.meshScale')}
            scaleRange={{ min: 0.4, max: 2.5, step: 0.1, unit: 'x' }}
            densityLabel={t('aqua.meshDensity')}
            densityRange={{ min: 0.2, max: 2, step: 0.1, unit: 'x' }}
          />
          <EffectPane
            {...props}
            id="spotlight"
            open={pane === 'spotlight'}
            onClose={closePane}
            title={t('aqua.spotlight')}
            sample={(tuning) => <SpotlightSample tuning={tuning} />}
            hint={t('aqua.spotlightPaneHint')}
            scaleLabel={t('aqua.spotlightScale')}
            scaleRange={{ min: 0.4, max: 2.5, step: 0.1, unit: 'x' }}
            densityLabel={t('aqua.spotlightDensity')}
            densityRange={{ min: 0.2, max: 2, step: 0.1, unit: 'x' }}
          />
          <EffectPane
            {...props}
            id="press"
            open={pane === 'press'}
            onClose={closePane}
            title={t('aqua.press')}
            hint={t('aqua.pressPaneHint')}
            showColour={false}
            sample={(tuning) => <PressSample tuning={tuning} />}
            scaleLabel={t('aqua.pressScale')}
            scaleRange={{ min: 0.2, max: 3, step: 0.1, unit: 'x' }}
            densityLabel={t('aqua.pressDensity')}
            densityRange={{ min: 0, max: 1.5, step: 0.1, unit: 'x' }}
            extra={(
              <PressStillCard
                t={t}
                useStore={props.useStore}
                setPressStill={props.setPressStill}
                setPressStillMs={props.setPressStillMs}
              />
            )}
          />
          {/* The window layer's own press pair. The map on the hover page tunes
              each pane of the window; this tunes the gesture every pane inherits
              when it follows 全局 — the same numbers the old press pane moved. */}
          <PressWindowPane
            {...props}
            open={pane === 'pressWindow'}
            onClose={closePane}
          />
          {REGION_IDS.map(id => (
            <RegionPane
              key={id}
              {...props}
              id={id}
              open={pane === id}
              onClose={closePane}
              title={t(regionLabelKey(id) as AquaLocaleKey)}
              hint={t(regionHintKey(id) as AquaLocaleKey)}
            />
          ))}
          {/* The material page's blur map: one pane per window region, plus the
              three layers a region can follow. */}
          {REGION_IDS.map(id => (
            <BlurRegionPane
              key={`blur:${id}`}
              {...props}
              id={id}
              open={pane === `blur:${id}`}
              onClose={closePane}
              title={t(regionLabelKey(id) as AquaLocaleKey)}
              hint={t('aqua.blurRegionInheritDesc')}
            />
          ))}
          {BLUR_LAYER_IDS.map(layer => (
            <BlurLayerPane
              key={`blurLayer:${layer}`}
              {...props}
              layer={layer}
              open={pane === `blurLayer:${layer}`}
              onClose={closePane}
              title={t(layer === 'window' ? 'aqua.blurLayerWindow' : layer === 'session' ? 'aqua.blurLayerSession' : layer === 'sidebar' ? 'aqua.blurLayerSidebar' : 'aqua.blurLayerRightbar')}
              hint={t(layer === 'window' ? 'aqua.blurLayerWindowHint' : 'aqua.blurLayerHint')}
            />
          ))}
          {/* One ink pane per window region: the text page's map opens these, the
              same way the press page's map opens the tilt panes. */}
          {INK_REGIONS.map(id => (
            <InkPane
              key={id}
              {...props}
              id={id}
              open={pane === `ink:${id}`}
              onClose={closePane}
              title={t(regionLabelKey(id) as AquaLocaleKey)}
              hint={t(regionHintKey(id) as AquaLocaleKey)}
            />
          ))}
          {/* The conversation layer's own settings. Not a region pane: the layer is
              the thing the three session panes sit on, so it has its own body. */}
          <SessionPane {...props} open={pane === 'session'} onClose={closePane} />
          {/* The four ink layers, outermost first. Their bodies are the same shape;
              only the layer they read and the copy differ. The window layer's editor
              hides 跟随上层, because there is nothing above it to follow. */}
          {INK_LAYERS.map(layer => (
            <LayerPane
              key={layer}
              {...props}
              layer={layer}
              open={pane === `layer:${layer}`}
              onClose={closePane}
              hint={t(INK_LAYER_HINT[layer] as AquaLocaleKey)}
            />
          ))}
          {/* The code and terminal scopes: surfaces outside the window tree, so
              they live in their own map and open their own panes here. */}
          {SCOPE_IDS.map(id => (
            <ScopePane
              key={id}
              {...props}
              id={id}
              open={pane === `scope:${id}`}
              onClose={closePane}
              title={t(SCOPE_COPY[id].title)}
              hint={t(SCOPE_COPY[id].hint)}
            />
          ))}
          {/* The backdrop library shares the rail: it is the same kind of
              side panel as a region's settings, and a modal would block the
              preview it is choosing for. */}
          <MediaLibraryPane
            {...props}
            open={pane === 'library'}
            onClose={closePane}
            scheme={dark ? 'dark' : 'light'}
            mode={background === 'video' ? 'video' : 'image'}
          />
        </SheetHandoverContext.Provider>
      )}
    </div>
  )
}
