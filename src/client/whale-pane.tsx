/**
 * The whale's own pane — the first card on this page to have one.
 *
 * It opens with the card from 环境装饰 flat on the pane surface, not inside a
 * second card: the pane IS the card, so wrapping the title, description, sample
 * and controls in their own box drew an outline 14px inside another outline. The
 * only nested block is the ink section, which is a group of its own controls and
 * reads as one.
 *
 * The switch is deliberately absent: the pane is opened FROM a card that already
 * has it, so repeating it here would be a second control for the same flag with
 * no visible connection to the first.
 *
 * The pane is a `SideSheet`, so it slides in from the right edge, closes on
 * Escape, and gives way to the page's content on a narrow window the same way the
 * host's workbench does.
 */
import type { ReactElement } from 'react'
import { WhaleSample } from './live-samples.tsx'
import { SideSheet } from './side-sheet.tsx'
import { FollowButton } from './AquaControls.tsx'
import { channelOn } from './theme-preset.ts'
import type { AquaPageComponentProps } from './page-props.ts'
import css from './page.module.css'

/** Props: the page's injected face plus the sheet's open state. */
export interface WhalePaneProps extends AquaPageComponentProps {
  /** Whether the pane is showing. */
  open: boolean
  /** Close it. */
  onClose: () => void
}

/**
 * Render the whale pane.
 * @param props - the page's injected setters and store, plus open state.
 * @returns the pane.
 */
export function WhalePane(props: WhalePaneProps): ReactElement {
  const { t, open, onClose, setWhaleInk, setWhaleInkColour, setThemeChannel, useStore } = props
  const dark = useStore(s => s.dark)
  const whaleInk = useStore(s => s.whaleInk)
  const inkLight = useStore(s => s.whaleInkLight)
  const inkDark = useStore(s => s.whaleInkDark)
  const theme = useStore(s => s.theme)
  // The theme page's whale channel, which is where "the whale follows the theme" now
  // lives. This pane used to ask the same question with a two-option picker of its
  // own, so a theme could recolour everything except the one thing the eye lands on.
  const following = channelOn(theme, 'whale')

  // Which scheme's colour is on screen. One colour at a time: the two are stored
  // apart because one colour cannot read on both boards, but a row for the scheme
  // the user is NOT looking at is a row whose effect they cannot see.
  const scheme = dark ? 'dark' : 'light'
  const shown = dark ? inkDark : inkLight

  return (
    <SideSheet open={open} onClose={onClose} label={t('aqua.whalePane')}>
      {/* The card, flat on the pane: its own heading carries the close button and
          the sample sits straight on the glass. */}
      <div className={css.paneHead}>
        <div className={css.cardHeadText}>
          <div className={css.sectionTitle}>{t('aqua.whale')}</div>
          <div className={css.sectionHint}>{t('aqua.whaleDesc')}</div>
        </div>
        <button
          type="button"
          className={css.paneClose}
          aria-label={t('aqua.paneClose')}
          onClick={onClose}
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M4.4 4.4l7.2 7.2M11.6 4.4l-7.2 7.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className={css.sampleFrame} aria-hidden="true">
        <WhaleSample dark={dark} ink={whaleInk} inkLight={inkLight} inkDark={inkDark} />
      </div>

      <div className={css.paneSection} aria-label={t('aqua.whaleInk')}>
        <div className={css.rowHead}>
          <span className={css.sectionTitle}>{t('aqua.whaleInk')}</span>
          <FollowButton
            following={following}
            followingLabel={t('aqua.unfollowTheme')}
            followingOffLabel={t('aqua.followTheme')}
            onToggle={() => { setThemeChannel('whale', !following) }}
            available={theme.preset !== ''}
          />
        </div>
        <div className={css.sectionHint}>
          {theme.preset === ''
            ? t('aqua.followNeedsTheme')
            : t(following ? 'aqua.effectFromThemeHint' : 'aqua.followFreeHint')}
        </div>

        {/* With the theme owning the ink there is nothing to pick, so the picker
            that remains is the fallback: the shipped per-scheme pair, or a colour of
            the reader's own. Both are what "not following" means. */}
        {!following && (
          <>
            <div className={css.choices}>
              <button
                type="button"
                className={whaleInk === 'scheme' ? css.choiceActive : css.choice}
                aria-pressed={whaleInk === 'scheme'}
                onClick={() => { setWhaleInk('scheme') }}
              >
                <span className={css.choiceIcon}><SchemeIcon /></span>
                <span className={css.choiceText}>
                  <span className={css.choiceTitle}>{t('aqua.whaleInkScheme')}</span>
                  <span className={css.choiceDesc}>{t('aqua.whaleInkSchemeDesc')}</span>
                </span>
                {whaleInk === 'scheme' && <span className={css.choiceMark}><TickIcon /></span>}
              </button>
              <button
                type="button"
                className={whaleInk === 'custom' ? css.choiceActive : css.choice}
                aria-pressed={whaleInk === 'custom'}
                onClick={() => { setWhaleInk('custom') }}
              >
                <span className={css.choiceIcon}><InkIcon /></span>
                <span className={css.choiceText}>
                  <span className={css.choiceTitle}>{t('aqua.whaleInkCustom')}</span>
                  <span className={css.choiceDesc}>{t('aqua.whaleInkCustomDesc')}</span>
                </span>
                {whaleInk === 'custom' && <span className={css.choiceMark}><TickIcon /></span>}
              </button>
            </div>

            {/* The colour row exists only in custom mode, and it edits the scheme on
                screen — that is the one whose effect the user can see. */}
            {whaleInk === 'custom' && (
              <section className={css.paneCard} data-dsh-theme-card aria-label={t('aqua.whaleInk')}>
                <label className={css.inkRow}>
                  <span className={css.inkLabel}>
                    {t(scheme === 'dark' ? 'aqua.whaleInkDark' : 'aqua.whaleInkLight')}
                  </span>
                  <input
                    type="color"
                    className={css.inkSwatch}
                    aria-label={t(scheme === 'dark' ? 'aqua.whaleInkDark' : 'aqua.whaleInkLight')}
                    value={shown}
                    onChange={(e) => { setWhaleInkColour(e.target.value, scheme) }}
                  />
                </label>
                <div className={css.sectionHint}>{t('aqua.whaleInkHint')}</div>
              </section>
            )}
          </>
        )}
      </div>
    </SideSheet>
  )
}

/** Two half-filled halves — the scheme's own pair of inks. */
function SchemeIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
      <circle cx="9" cy="9" r="6.2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 2.8a6.2 6.2 0 0 1 0 12.4z" fill="currentColor" opacity="0.85" />
    </svg>
  )
}

/** A droplet — an ink of one's own. */
function InkIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path
        d="M9 2.4c2.6 3.1 4.2 5.3 4.2 7.2A4.2 4.2 0 0 1 9 13.8a4.2 4.2 0 0 1-4.2-4.2c0-1.9 1.6-4.1 4.2-7.2z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** The tick a selected choice card carries. */
function TickIcon() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none">
      <path d="M3.5 8.4l3 3 5.8-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
