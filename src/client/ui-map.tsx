/**
 * The whole-window map: the glass panes drawn where they sit, and a way into each.
 *
 * A settings list that names "the composer" in words asks the reader to translate
 * every row back into a location. The map does that translation once: it is the
 * window with the panes in place, so choosing one is pointing at it.
 *
 * The miniature is built from cheap shapes rather than a screenshot: a title bar,
 * a rail with its nav rows, a tab strip, the composer pill and the floating
 * environment card. Proportions are percentages of a 1000 x 640 frame, which is the
 * window's own ratio — the blocks are not pixel-accurate for any particular window
 * size, they are accurate relative to each other, which is what makes them
 * recognisable.
 */
import { useState } from 'react'
import type { ReactElement, ReactNode } from 'react'
import type { PressRegion } from './region-tuning.ts'
import type { InkLayer } from './ink-tree.ts'
import css from './page.module.css'

/** Where a block sits, in percent of the frame. */
interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** One region's block, plus how its interior is sketched. */
interface RegionBlock {
  id: PressRegion
  box: Box
  /** Sketch drawn inside the block. */
  inside: ReactNode
}

/** Three rails of "text", the shape every list in this app has. */
function Rows({ count, width }: { count: number; width: number }): ReactElement {
  return (
    <span className={css.uiMapRows} style={{ width: `${width}%` }}>
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className={css.uiMapRow} />
      ))}
    </span>
  )
}

const BLOCKS: readonly RegionBlock[] = [
  {
    id: 'header',
    box: { left: 22, top: 7, width: 55, height: 8.5 },
    inside: (
      <>
        <span className={css.uiMapTitle} />
        <span className={css.uiMapTabs}>
          <span className={css.uiMapTabOn} />
          <span className={css.uiMapTab} />
          <span className={css.uiMapTab} />
        </span>
      </>
    ),
  },
  {
    id: 'sidebar',
    box: { left: 1.4, top: 7, width: 18.6, height: 90.6 },
    inside: (
      <>
        <span className={css.uiMapBrand} />
        <span className={css.uiMapPill} />
        <Rows count={6} width={78} />
        <span className={css.uiMapGap} />
        <Rows count={3} width={64} />
      </>
    ),
  },
  {
    id: 'rightbar',
    box: { left: 80, top: 7, width: 18.6, height: 90.6 },
    inside: (
      <>
        <span className={css.uiMapStrip} />
        <Rows count={5} width={84} />
      </>
    ),
  },
  {
    id: 'composer',
    box: { left: 22, top: 85.5, width: 55, height: 12.1 },
    inside: (
      <>
        <span className={css.uiMapComposer}>
          <span className={css.uiMapComposerDot} />
          <span className={css.uiMapComposerLine} />
          <span className={css.uiMapComposerSend} />
        </span>
        <span className={css.uiMapStats}>
          <span className={css.uiMapStat} />
          <span className={css.uiMapStat} />
        </span>
      </>
    ),
  },
  {
    id: 'env',
    box: { left: 60.5, top: 18.5, width: 16.5, height: 21 },
    inside: (
      <>
        <span className={css.uiMapEnvHead} />
        <Rows count={4} width={88} />
      </>
    ),
  },
  // The two sheets. They are not part of the window's grid — they open OVER it —
  // so they are drawn where they land: a plate across the conversation, and the
  // picture the viewer puts on top of everything. Without them the map had no way
  // into the two panes a reader most often wants gentler than the rest: a centred
  // plate floats over a dim and has margin on every side, the rail does not.
  {
    id: 'dialog',
    box: { left: 24, top: 26, width: 30, height: 28 },
    inside: (
      <>
        <span className={css.uiMapSheetTitle} />
        <Rows count={3} width={80} />
      </>
    ),
  },
  {
    id: 'viewer',
    box: { left: 56, top: 44, width: 20, height: 30 },
    inside: (
      <>
        <span className={css.uiMapViewerPlate} />
      </>
    ),
  },
]

/**
 * The layer the three conversation panes sit in.
 *
 * It is not a pane of the window: it is the region that CONTAINS the title row, the
 * composer and the environment card, so it is drawn behind them and is the only
 * block that is not a press region. Clicking it opens the conversation's own text
 * settings, which is the half of the text page that belongs to no single pane.
 */
const SESSION_LAYER: Box = { left: 20.8, top: 5.6, width: 57, height: 92.6 }

/**
 * The window layer: the frame everything else sits in.
 *
 * Drawn as a band around the edges rather than as a filled block, because a block
 * covering the map would swallow the panes it contains. The band is what a reader
 * points at when they mean "the whole window".
 */
const WINDOW_LAYER = { inset: 0 } as const

/** Props of the map. */
export interface UiMapProps {
  /** Resolve a region's label. */
  label: (id: PressRegion) => string
  /**
   * Regions whose press is switched off.
   *
   * Shown, not hidden: the pane is still there in the window, and a map that
   * omitted it would stop matching the window it claims to draw.
   */
  off?: readonly PressRegion[]
  /** The region whose settings are open, if any. */
  selected?: PressRegion | null
  /** Called when a block is chosen. */
  onPick: (id: PressRegion) => void
  /**
   * Called when the conversation layer is chosen.
   *
   * Optional, and omitted on the press page: that layer has no tilt of its own, so a
   * block that opened an empty page there would be a control that does nothing.
   */
  onPickSession?: () => void
  /** The label of that layer. */
  sessionLabel?: string
  /**
   * Called when a layer is chosen.
   *
   * Three layers have a region on the map already (the two rails and, through the
   * session block, the conversation), so this is the way in for the window band and
   * for the session block — and for the rails when the caller wants the LAYER's
   * settings rather than the pane's.
   */
  onPickLayer?: (id: InkLayer) => void
  /** Resolve a layer's label. */
  layerLabel?: (id: InkLayer) => string
  /**
   * Called when the window band is chosen — the press page's way into the
   * window layer's own press pair. Omitted by callers whose window layer has
   * nothing of its own to tune, which leaves the band painted and inert.
   */
  onPickWindow?: () => void
  /** The window band's label. */
  windowLabel?: string
}

/**
 * Draw the window with its glass panes.
 *
 * Every block is a button: this component is only mounted while the map is open,
 * so there is no inert mode to carry.
 * @param props - the label resolver, the current region and the picker.
 * @returns the map.
 */
export function UiMap({
  label, off = [], selected = null, onPick, onPickSession, sessionLabel, onPickLayer, layerLabel = () => '', onPickWindow, windowLabel = '',
}: UiMapProps): ReactElement {
  const pick = (id: PressRegion): void => { onPick(id) }
  return (
    <div className={css.uiMap} role="group">
      {/* The window layer, painted FIRST and covering the whole frame. It sits under
          everything else, so the panes above it still take their own clicks and only
          the gaps fall through to it — which is exactly how the layer behaves in the
          real window: it is behind the panes, not over them. */}
      {(onPickLayer !== undefined || onPickWindow !== undefined) && (
        <button
          type="button"
          className={css.uiMapWindow}
          style={{ inset: `${WINDOW_LAYER.inset}%` }}
          aria-label={onPickWindow !== undefined ? windowLabel : layerLabel('window')}
          title={onPickWindow !== undefined ? windowLabel : layerLabel('window')}
          onClick={() => { if (onPickWindow !== undefined) { onPickWindow() } else if (onPickLayer !== undefined) { onPickLayer('window') } }}
        >
          <span className={css.uiMapWindowLabel}>{onPickWindow !== undefined ? windowLabel : layerLabel('window')}</span>
        </button>
      )}
      <div className={css.uiMapChrome} aria-hidden="true">
        <span className={css.uiMapDot} />
        <span className={css.uiMapDot} />
        <span className={css.uiMapDot} />
        <span className={css.uiMapChromeLine} />
      </div>
      {/* The transcript: not a region of its own, but without it the panes float
          in an empty frame and the picture stops reading as a window. */}
      <div className={css.uiMapTranscript} aria-hidden="true">
        <span className={css.uiMapBubble} />
        <span className={css.uiMapBubbleShort} />
        <span className={css.uiMapBubble} />
      </div>
      {/* The conversation layer, painted BEFORE the panes so they sit on top of it:
          a block that enclosed three buttons has to be underneath them to be
          clickable only in the gaps. */}
      {onPickSession !== undefined && (
        <button
          type="button"
          className={css.uiMapSession}
          style={{
            left: `${SESSION_LAYER.left}%`,
            top: `${SESSION_LAYER.top}%`,
            width: `${SESSION_LAYER.width}%`,
            height: `${SESSION_LAYER.height}%`,
          }}
          aria-label={sessionLabel ?? ''}
          title={sessionLabel ?? ''}
          onClick={onPickSession}
        >
          <span className={css.uiMapSessionLabel}>{sessionLabel ?? ''}</span>
        </button>
      )}
      {BLOCKS.map(block => {
        const active = selected === block.id
        const disabled = off.includes(block.id)
        const classes = [css.uiMapBlock]
        if (active) classes.push(css.uiMapBlockOn)
        if (disabled) classes.push(css.uiMapBlockOff)
        return (
          <button
            key={block.id}
            type="button"
            className={classes.join(' ')}
            style={{
              left: `${block.box.left}%`,
              top: `${block.box.top}%`,
              width: `${block.box.width}%`,
              height: `${block.box.height}%`,
            }}
            aria-pressed={active}
            aria-label={label(block.id)}
            data-off={disabled ? '' : undefined}
            title={label(block.id)}
            onClick={() => { pick(block.id) }}
          >
            <span className={css.uiMapInside} aria-hidden="true">{block.inside}</span>
            <span className={css.uiMapLabel}>{label(block.id)}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Props of the expandable map block on the press card. */
export interface UiMapSectionProps {
  /** Resolve a region's label. */
  label: (id: PressRegion) => string
  /** Regions whose press is switched off. */
  off: readonly PressRegion[]
  /** Called when a block is chosen. */
  onPick: (id: PressRegion) => void
  /** One line above the map, so the picture has a caption. */
  hint?: string
  /** Called when the conversation layer is chosen; see {@link UiMapProps}. */
  onPickSession?: () => void
  /** The layer's label. */
  sessionLabel?: string
  /** Called when a layer is chosen; see {@link UiMapProps}. */
  onPickLayer?: (id: InkLayer) => void
  /** Resolve a layer's label. */
  layerLabel?: (id: InkLayer) => string
  /** Called when the window band is chosen; see {@link UiMapProps}. */
  onPickWindow?: () => void
  /** The window band's label. */
  windowLabel?: string
}

/**
 * The map and its caption, shown only while the card's foot toggle says so.
 *
 * The toggle itself lives in the card's foot row, next to the switch — that is
 * where the reader already is after reading the sample, so the map opens under
 * their eyes instead of from a corner of a card they may not have noticed.
 * @param props - the labels, the picker and the caption.
 * @returns the section.
 */
export function UiMapSection({ label, off, onPick, hint, onPickSession, sessionLabel, onPickLayer, layerLabel, onPickWindow, windowLabel }: UiMapSectionProps): ReactElement {
  return (
    <div className={css.mapSection}>
      {hint === undefined ? null : <div className={css.sectionHint}>{hint}</div>}
      <UiMap
        label={label}
        off={off}
        onPick={onPick}
        onPickSession={onPickSession}
        sessionLabel={sessionLabel}
        onPickLayer={onPickLayer}
        layerLabel={layerLabel}
        onPickWindow={onPickWindow}
        windowLabel={windowLabel}
      />
    </div>
  )
}

/** Label of a region in the current language. */
export function regionLabelKey(id: PressRegion): string {
  return `aqua.region${id.charAt(0).toUpperCase()}${id.slice(1)}`
}

/** Hint of a region in the current language. */
export function regionHintKey(id: PressRegion): string {
  return `aqua.region${id.charAt(0).toUpperCase()}${id.slice(1)}Hint`
}

/** A chevron: the map opens downward. */
export function MapToggleIcon({ open }: { open: boolean }): ReactElement {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none">
      <path
        d={open ? 'M3.6 10.2L8 5.8l4.4 4.4' : 'M3.6 5.8L8 10.2l4.4-4.4'}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Whether the map is open, kept with the component that draws it. */
export function useMapOpen(): [boolean, () => void] {
  const [open, setOpen] = useState(false)
  return [open, () => { setOpen(current => !current) }]
}
