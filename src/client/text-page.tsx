/**
 * The text page: ink palettes, per-region weights, and the line rhythm.
 *
 * The page is deliberately three cards rather than one long column. Each answers
 * a different question — what colour is the prose, how heavy is it per pane, how
 * loose are the lines — and folding them together made the page read as a single
 * wall of knobs.
 */
import type { ReactElement } from 'react'
import type { AquaPageComponentProps } from './page-props.ts'
import type { AquaLocaleKey } from './locales.ts'
import {
  INK_REGIONS,
  LINE_HEIGHT,
  REGION_WEIGHT_STOPS,
  TEXT_PALETTES,
  TEXT_SCHEME_FOLLOW,
  clampLineHeight,
} from './text-tuning.ts'
import { TEXT_FONT_PRESETS } from './typography.ts'
import { FontSections } from './font-page.tsx'
import type { InkRegion, RegionWeight } from './text-tuning.ts'
import { Knob } from './AquaControls.tsx'
import css from './page.module.css'

/**
 * What each region is called.
 *
 * The map's own labels, reused: one pane carries one name, or the press page and
 * the text page describe two different windows.
 */
const REGION_COPY: Record<InkRegion, AquaLocaleKey> = {
  sidebar: 'aqua.regionSidebar',
  rightbar: 'aqua.regionRightbar',
  composer: 'aqua.regionComposer',
  header: 'aqua.regionHeader',
  env: 'aqua.regionEnv',
}

/** The two weight columns. `ink` is not one of them. */
type WeightColumn = keyof Omit<RegionWeight, 'ink'>

/** Both columns, in the order they are listed. */
const COLUMNS: readonly WeightColumn[] = ['body', 'heading']

/** What each column is called. */
const COLUMN_COPY: Record<WeightColumn, AquaLocaleKey> = {
  body: 'aqua.inkColumnBody',
  heading: 'aqua.inkColumnHeading',
}

/**
 * Render the text page.
 * @param props - the page's injected setters and store.
 * @returns the page.
 */
export function TextPage(props: AquaPageComponentProps): ReactElement {
  const {
    t, useStore, setPalette, setChatInk, setChatInkColour, setHintInk,
    setRegionWeight, setRegionInk, setLineHeight, setHintFamily,
  } = props
  const text = useStore(s => s.text)
  const dark = useStore(s => s.dark)
  const scheme = dark ? 'dark' : 'light'

  return (
    <>
      <section className={css.section} data-dsh-theme-card>
        <div className={css.sectionTitle}>{t('aqua.inkPalette')}</div>
        <div className={css.sectionHint}>{t('aqua.inkPaletteHint')}</div>
        <div className={css.swatchGrid} role="group" aria-label={t('aqua.inkPalette')}>
          {[{ id: TEXT_SCHEME_FOLLOW, label: 'aqua.paletteTheme', accent: '' }, ...TEXT_PALETTES.map(p => ({
            id: p.id,
            label: p.label,
            accent: p.accent[scheme],
          }))].map(entry => (
            <button
              key={entry.id}
              type="button"
              className={text.palette === entry.id ? css.swatchOn : css.swatch}
              aria-pressed={text.palette === entry.id}
              onClick={() => { setPalette(entry.id) }}
            >
              <span className={css.swatchInk} data-palette={entry.id} data-scheme={scheme} />
              <span className={css.swatchLabel}>{t(entry.label as AquaLocaleKey)}</span>
            </button>
          ))}
        </div>
      </section>

      <section className={css.section} data-dsh-theme-card>
        <div className={css.sectionTitle}>{t('aqua.inkChat')}</div>
        <div className={css.sectionHint}>{t('aqua.inkChatHint')}</div>
        <label className={css.inkRow}>
          <span className={css.inkLabel}>{t('aqua.inkChatUse')}</span>
          <button
            type="button"
            role="switch"
            aria-checked={text.chatInk === 'custom'}
            aria-label={t('aqua.inkChatUse')}
            className={text.chatInk === 'custom' ? `${css.switch} ${css.switchOn}` : css.switch}
            onClick={() => { setChatInk(text.chatInk === 'custom' ? 'follow' : 'custom') }}
          >
            <span className={css.switchKnob} />
          </button>
        </label>
        {text.chatInk === 'custom' && (
          <label className={css.inkRow}>
            <span className={css.inkLabel}>
              {t(scheme === 'dark' ? 'aqua.inkChatDark' : 'aqua.inkChatLight')}
            </span>
            <input
              type="color"
              className={css.inkSwatch}
              aria-label={t(scheme === 'dark' ? 'aqua.inkChatDark' : 'aqua.inkChatLight')}
              value={scheme === 'dark' ? text.chatInkDark : text.chatInkLight}
              onChange={(event) => { setChatInkColour(event.target.value, scheme) }}
            />
          </label>
        )}
        <label className={css.inkRow}>
          <span className={css.inkLabel}>{t('aqua.inkHint')}</span>
          <input
            type="color"
            className={css.inkSwatch}
            aria-label={t('aqua.inkHint')}
            value={text.hintInk[scheme] === '' ? '#808080' : text.hintInk[scheme]}
            onChange={(event) => { setHintInk(event.target.value, scheme) }}
          />
          <button
            type="button"
            className={css.footToggle}
            disabled={text.hintInk[scheme] === ''}
            onClick={() => { setHintInk('', scheme) }}
          >
            {t('aqua.inkFollow')}
          </button>
        </label>
        <div className={css.sectionHint}>{t('aqua.inkHintHint')}</div>
        <label className={css.inkRow}>
          <span className={css.inkLabel}>{t('aqua.inkHintFont')}</span>
          <select
            className={css.fontSelect}
            aria-label={t('aqua.inkHintFont')}
            value={text.hintFamily}
            onChange={(event) => { setHintFamily(event.target.value) }}
          >
            {/* '' is "follow the body", and it is the reason this list starts with a
                value no preset can carry: a family named "follow" would be a face. */}
            <option value="">{t('aqua.inkHintFontFollow')}</option>
            {TEXT_FONT_PRESETS.filter(preset => preset.stack !== '').map(preset => (
              <option key={preset.id} value={preset.stack}>{preset.label}</option>
            ))}
          </select>
        </label>
        <div className={css.sectionHint}>{t('aqua.inkHintFontHint')}</div>
      </section>

      <section className={css.section} data-dsh-theme-card>
        <div className={css.sectionTitle}>{t('aqua.inkRegions')}</div>
        <div className={css.sectionHint}>{t('aqua.inkRegionsHint')}</div>
        {INK_REGIONS.map(id => {
          const record = text.regions[id]
          return (
            <div key={id} className={css.inkRegionBlock}>
              <div className={css.inkRegionName}>{t(REGION_COPY[id])}</div>
              {COLUMNS.map(column => (
                <label key={column} className={css.inkRow}>
                  <span className={css.inkLabel}>{t(COLUMN_COPY[column])}</span>
                  <select
                    className={css.fontSelect}
                    aria-label={`${t(REGION_COPY[id])} ${t(COLUMN_COPY[column])}`}
                    value={record[column]}
                    onChange={(event) => { setRegionWeight(id, column, Number(event.target.value)) }}
                  >
                    {/* 0 is a real value here: it means "follow the global pair",
                        and the stylesheet reads it by the absence of the
                        property. A −1 or an empty option would need a second
                        concept for the same thing. */}
                    <option value={0}>{t('aqua.inkFollowGlobal')}</option>
                    {REGION_WEIGHT_STOPS.map(stop => (
                      <option key={stop} value={stop}>{stop}</option>
                    ))}
                  </select>
                </label>
              ))}
              <label className={css.inkRow}>
                <span className={css.inkLabel}>{t('aqua.inkRegionInk')}</span>
                <input
                  type="color"
                  className={css.inkSwatch}
                  aria-label={`${t(REGION_COPY[id])} ${t('aqua.inkRegionInk')}`}
                  value={record.ink[scheme] === '' ? '#808080' : record.ink[scheme]}
                  onChange={(event) => { setRegionInk(id, event.target.value, scheme) }}
                />
                <button
                  type="button"
                  className={css.footToggle}
                  disabled={record.ink[scheme] === ''}
                  onClick={() => { setRegionInk(id, '', scheme) }}
                >
                  {t('aqua.inkFollow')}
                </button>
              </label>
            </div>
          )
        })}
      </section>

      <section className={css.section} data-dsh-theme-card>
        <div className={css.sectionTitle}>{t('aqua.inkLineHeight')}</div>
        <div className={css.sectionHint}>{t('aqua.inkLineHeightHint')}</div>
        <Knob
          label={t('aqua.inkLineHeight')}
          value={text.lineHeight}
          min={LINE_HEIGHT.min}
          max={LINE_HEIGHT.max}
          step={LINE_HEIGHT.step}
          unit="x"
          onChange={(value) => { setLineHeight(clampLineHeight(value)) }}
        />
      </section>

      {/* The face, the size and the weight: the other half of the same question.
          They used to be a tab of their own, which meant the page asked "what
          colour" in one place and "what face" in another. */}
      <FontSections {...props} />
    </>
  )
}
