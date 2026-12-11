/**
 * The conversation's own text settings: ink, explanatory copy, leading.
 *
 * These four controls are not a pane of the window the way a rail or the composer
 * is. They are the conversation as a whole — the title, the bubbles, the composer
 * and the environment card all sit inside it — so they belong on one layer behind
 * those panes, and the window map is where that layer is visible.
 *
 * That is why this pane is opened by clicking the layer rather than by a card of
 * its own: the map already answers "where", and a card answering "what" for the
 * same thing twice is how the text page came to be a wall of knobs.
 *
 * The follow control here is the SAME flag as the theme page's ink channel, not a
 * second one. That is the whole point of the summary: one decision ("does the theme
 * own the ink"), reachable from both places, and the pane's own colours are what
 * that decision is made between.
 */
import type { ReactElement } from 'react'
import type { AquaPageComponentProps } from './page-props.ts'
import type { AquaLocaleKey } from './locales.ts'
import { LINE_HEIGHT, clampLineHeight } from './text-tuning.ts'
import { TEXT_FONT_PRESETS } from './typography.ts'
import { channelOn } from './theme-preset.ts'
import { FollowButton, Knob } from './AquaControls.tsx'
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
    setChatInkColour, setHintInk, setLineHeight, setHintFamily, setThemeChannel,
  } = props
  const text = useStore(s => s.text)
  const dark = useStore(s => s.dark)
  const theme = useStore(s => s.theme)
  const scheme = dark ? 'dark' : 'light'
  // The theme page's ink channel IS this pane's follow decision. Reading it here
  // rather than the pane's own flag is what makes the two views one switch: turning
  // the ink off on the theme page lights this button's other half, and pressing this
  // button clears or restores the same channel there.
  const following = channelOn(theme, 'ink')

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
          <div className={css.rowHead}>
            <span className={css.sectionTitle}>{t('aqua.channelInk')}</span>
            <FollowButton
              following={following}
              followingLabel={t('aqua.unfollowTheme')}
              followingOffLabel={t('aqua.followTheme')}
              onToggle={() => { setThemeChannel('ink', !following) }}
              available={theme.preset !== ''}
            />
          </div>
          <div className={css.sectionHint}>
            {theme.preset === ''
              ? t('aqua.followNeedsTheme')
              : t(following ? 'aqua.effectFromThemeHint' : 'aqua.followFreeHint')}
          </div>

          <label className={css.inkRow}>
            <span className={css.inkLabel}>
              {t(scheme === 'dark' ? 'aqua.inkChatDark' : 'aqua.inkChatLight')}
            </span>
            <input
              type="color"
              className={css.inkSwatch}
              aria-label={t(scheme === 'dark' ? 'aqua.inkChatDark' : 'aqua.inkChatLight')}
              value={scheme === 'dark' ? text.chatInkDark : text.chatInkLight}
              disabled={following}
              onChange={(event) => { setChatInkColour(event.target.value, scheme) }}
            />
          </label>

          <label className={css.inkRow}>
            <span className={css.inkLabel}>{t('aqua.inkHint')}</span>
            <input
              type="color"
              className={css.inkSwatch}
              aria-label={t('aqua.inkHint')}
              value={text.hintInk[scheme] === '' ? '#808080' : text.hintInk[scheme]}
              disabled={following}
              onChange={(event) => { setHintInk(event.target.value, scheme) }}
            />
            {/* '' is "follow the palette", and the palette is the theme's ink while
                the channel is on. Handing it back is the follow button above, so this
                row needs no second one. */}
            {text.hintInk[scheme] !== '' && !following && (
              <button
                type="button"
                className={css.footToggle}
                onClick={() => { setHintInk('', scheme) }}
              >
                {t('aqua.resetToPalette')}
              </button>
            )}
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
