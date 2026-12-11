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
 */
import type { ReactElement } from 'react'
import type { AquaPageComponentProps } from './page-props.ts'
import type { AquaLocaleKey } from './locales.ts'
import { LINE_HEIGHT, clampLineHeight } from './text-tuning.ts'
import { TEXT_FONT_PRESETS } from './typography.ts'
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
    setChatInk, setChatInkColour, setHintInk, setLineHeight, setHintFamily,
  } = props
  const text = useStore(s => s.text)
  const dark = useStore(s => s.dark)
  const scheme = dark ? 'dark' : 'light'
  const custom = text.chatInk === 'custom'
  /** Whether the small copy has an ink of its own to hand back. */
  const own = text.hintInk[scheme] !== ''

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
          <label className={css.inkRow}>
            <span className={css.inkLabel}>
              {t(scheme === 'dark' ? 'aqua.inkChatDark' : 'aqua.inkChatLight')}
            </span>
            <input
              type="color"
              className={css.inkSwatch}
              aria-label={t(scheme === 'dark' ? 'aqua.inkChatDark' : 'aqua.inkChatLight')}
              value={scheme === 'dark' ? text.chatInkDark : text.chatInkLight}
              // Following the palette means there is no conversation colour to edit,
              // so the picker sleeps until the follow button hands it back.
              disabled={!custom}
              onChange={(event) => { setChatInkColour(event.target.value, scheme) }}
            />
            {/* Both directions exist here: the palette can take the conversation back,
                and 取消跟随 returns it to the colour this pane remembers. */}
            <FollowButton
              following={!custom}
              followingLabel={t('aqua.unfollowTheme')}
              followingOffLabel={t('aqua.followTheme')}
              onToggle={() => { setChatInk(custom ? 'follow' : 'custom') }}
            />
          </label>

          <label className={css.inkRow}>
            <span className={css.inkLabel}>{t('aqua.inkHint')}</span>
            <input
              type="color"
              className={css.inkSwatch}
              aria-label={t('aqua.inkHint')}
              value={text.hintInk[scheme] === '' ? '#808080' : text.hintInk[scheme]}
              onChange={(event) => { setHintInk(event.target.value, scheme) }}
            />
            {/* '' is "follow the palette", so the only thing this row can be told is to
                stop following: the colour picker above is how it is ever taken up. */}
            <FollowButton
              following={!own}
              followingLabel={t('aqua.unfollowTheme')}
              followingOffLabel={t('aqua.followTheme')}
              onToggle={() => { if (own) setHintInk('', scheme) }}
              available={own}
            />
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
