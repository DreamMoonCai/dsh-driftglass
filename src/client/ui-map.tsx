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
    box: { left: 22, top: 2.6, width: 55, height: 8.5 },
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
    box: { left: 1.4, top: 2.6, width: 18.6, height: 95 },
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
    box: { left: 80, top: 2.6, width: 18.6, height: 95 },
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
    box: { left: 60.5, top: 14.5, width: 16.5, height: 21 },
    inside: (
      <>
        <span className={css.uiMapEnvHead} />
        <Rows count={4} width={88} />
      </>
    ),
  },
]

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
}

/**
 * Draw the window with its glass panes.
 *
 * Every block is a button: this component is only mounted while the map is open,
 * so there is no inert mode to carry.
 * @param props - the label resolver, the current region and the picker.
 * @returns the map.
 */
export function UiMap({ label, off = [], selected = null, onPick }: UiMapProps): ReactElement {
  const pick = (id: PressRegion): void => { onPick(id) }
  return (
    <div className={css.uiMap} role="group">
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
  hint: string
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
export function UiMapSection({ label, off, onPick, hint }: UiMapSectionProps): ReactElement {
  return (
    <div className={css.mapSection}>
      <div className={css.sectionHint}>{hint}</div>
      <UiMap label={label} off={off} onPick={onPick} />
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
