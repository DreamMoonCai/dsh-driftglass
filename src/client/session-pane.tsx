/**
 * The conversation's own text settings: ink, the two small sizes, leading.
 *
 * These controls are not a pane of the window the way a rail or the composer is.
 * They are the conversation as a whole — the title, the bubbles, the composer and
 * the environment card all sit inside it — so they belong on one layer behind
 * those panes, and the window map is where that layer is visible.
 *
 * The rule this page follows is the theme page's rule: EVERY colour is one row with
 * one follow button, and that button is the same flag as the matching channel on the
 * theme page. There is no switch here that governs several colours at once — the
 * only thing with that shape is the theme page's text master, which lives there and
 * is not repeated here.
 */
import type { ReactElement } from 'react'
import type { AquaPageComponentProps } from './page-props.ts'
import type { AquaLocaleKey } from './locales.ts'
import { LINE_HEIGHT, clampLineHeight } from './text-tuning.ts'
import { TEXT_FONT_PRESETS } from './typography.ts'
import { channelOn } from './theme-preset.ts'
import { ColourRow, Knob } from './AquaControls.tsx'
import { SideSheet } from './side-sheet.tsx'
import css from './page.module.css'

/** What the pane needs beyond the page's own props. */
export interface SessionPaneProps extends AquaPageComponentProps {
  /** Whether it is showing. */
  open: boolean
  /** Close it. */
  onClose: () => void
}

/** A closing cross. */
function CloseIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none">
      <path d="M4.4 4.4l7.2 7.2M11.6 4.4l-7.2 7.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Render the conversation's text settings.
 * @param props - the page's injected setters and store.
 * @returns the pane.
 */
export function SessionPane(props: SessionPaneProps): ReactElement {
  const {
    t, useStore, open, onClose,
    setChatInk, setChatInkColour, setHintInk, setCaptionInk, setLineHeight, setHintFamily,
    setThemeChannel,
  } = props
  const text = useStore(s => s.text)
  const dark = useStore(s => s.dark)
  const theme = useStore(s => s.theme)
  const scheme = dark ? 'dark' : 'light'
  // The theme's text master decides whether ANY of these colours are themed. Each
  // row below then decides its own colour through its own channel — that is the
  // whole point of the split, and why this pane reads five flags rather than one.
  const masterOn = channelOn(theme, 'ink')
  const hasTheme = theme.preset !== ''

  return (
    <SideSheet open={open} onClose={onClose} label={t('aqua.regionSession')}>
      <div className={css.paneHead}>
        <div className={css.cardHeadText}>
          <div className={css.sectionTitle}>{t('aqua.regionSession')}</div>
          <div className={css.sectionHint}>{t('aqua.sessionPaneHint')}</div>
        </div>
        <button type="button" className={css.paneClose} aria-label={t('aqua.paneClose')} onClick={onClose}>
          <CloseIcon />
        </button>
      </div>

      <div className={css.paneSection}>
        <section className={css.paneCard} data-dsh-theme-card>
          <div className={css.sectionTitle}>{t('aqua.inkChat')}</div>
          <div className={css.sectionHint}>
            {hasTheme ? t('aqua.inkRowHint') : t('aqua.followNeedsTheme')}
          </div>

          {/* One row per colour. The body ink, the two small sizes and the link are
              four colours and four switches; binding them to one master is what made
              a click on 取消跟随 take four colours away at once.

              This row's switch is the conversation's OWN. It used to be the theme's
              ink channel, so 取消跟随 here recoloured the rails, the composer and the
              sheets with it — a control that says 会话 and reaches the whole window.
              The theme's ink channel stays on the theme page, where it is named for
              what it does. */}
          <ColourRow
            label={t(scheme === 'dark' ? 'aqua.inkChatDark' : 'aqua.inkChatLight')}
            value={scheme === 'dark' ? text.chatInkDark : text.chatInkLight}
            following={text.chatInk !== 'custom'}
            onChange={(value) => { setChatInkColour(value, scheme) }}
            onToggleFollow={() => { setChatInk(text.chatInk === 'custom' ? 'follow' : 'custom') }}
            followable
            followingLabel={t('aqua.unfollowTheme')}
            followingOffLabel={t('aqua.followTheme')}
          />

          <ColourRow
            label={t('aqua.inkHint')}
            value={text.hintInk[scheme] === '' ? '#808080' : text.hintInk[scheme]}
            following={channelOn(theme, 'inkTertiary')}
            onChange={(value) => { setHintInk(value, scheme) }}
            onToggleFollow={() => { setThemeChannel('inkTertiary', !channelOn(theme, 'inkTertiary')) }}
            followable={hasTheme && masterOn}
            followingLabel={t('aqua.unfollowTheme')}
            followingOffLabel={t('aqua.followTheme')}
            hint={t('aqua.inkHintHint')}
          />

          <ColourRow
            label={t('aqua.inkCaption')}
            value={text.captionInk[scheme] === '' ? '#8A8A8A' : text.captionInk[scheme]}
            following={channelOn(theme, 'inkCaption')}
            onChange={(value) => { setCaptionInk(value, scheme) }}
            onToggleFollow={() => { setThemeChannel('inkCaption', !channelOn(theme, 'inkCaption')) }}
            followable={hasTheme && masterOn}
            followingLabel={t('aqua.unfollowTheme')}
            followingOffLabel={t('aqua.followTheme')}
            hint={t('aqua.inkCaptionHint')}
          />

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
                <option key={preset.id} value={preset.stack}>{preset.label as AquaLocaleKey}</option>
              ))}
            </select>
          </label>
          <div className={css.sectionHint}>{t('aqua.inkHintFontHint')}</div>
        </section>

        <section className={css.paneCard} data-dsh-theme-card>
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
      </div>
    </SideSheet>
  )
}
