/**
 * The theme preset page.
 *
 * A preset is a whole look — ink, glass, water, glow, fish, mesh — and every
 * channel has its own switch. That is the design: a reader who wants crimson
 * water turns the ink off and keeps their own text colour, and turning the
 * channel back on restores the preset's without having lost anything.
 *
 * The pane on the right is where one pane of the window opts in or out of the
 * preset's ink, chosen on the same map the press page draws.
 */
import type { ReactElement } from 'react'
import type { AquaPageComponentProps } from './page-props.ts'
import type { AquaLocaleKey } from './locales.ts'
import {
  THEME_CHANNELS,
  THEME_PRESETS,
  channelOn,
  presetOf,
} from './theme-preset.ts'
import type { ThemeChannel } from './theme-preset.ts'
import { INK_REGIONS } from './text-tuning.ts'
import { regionLabelKey } from './ui-map.tsx'
import css from './page.module.css'

/** What each channel is called. */
const CHANNEL_COPY: Record<ThemeChannel, { label: AquaLocaleKey; hint: AquaLocaleKey }> = {
  ink: { label: 'aqua.channelInk', hint: 'aqua.channelInkHint' },
  glass: { label: 'aqua.channelGlass', hint: 'aqua.channelGlassHint' },
  fluid: { label: 'aqua.channelFluid', hint: 'aqua.channelFluidHint' },
  glow: { label: 'aqua.channelGlow', hint: 'aqua.channelGlowHint' },
  critters: { label: 'aqua.channelCritters', hint: 'aqua.channelCrittersHint' },
  whale: { label: 'aqua.channelWhale', hint: 'aqua.channelWhaleHint' },
  mesh: { label: 'aqua.channelMesh', hint: 'aqua.channelMeshHint' },
}

/**
 * Render the theme page.
 * @param props - the page's injected setters and store.
 * @returns the page.
 */
export function ThemePage(props: AquaPageComponentProps): ReactElement {
  const { t, useStore, setThemePreset, setThemeChannel, setThemeRegion } = props
  const theme = useStore(s => s.theme)
  const dark = useStore(s => s.dark)
  const scheme = dark ? 'dark' : 'light'
  const chosen = presetOf(theme.preset)

  return (
    <>
      <section className={css.section} data-dsh-theme-card>
        <div className={css.sectionTitle}>{t('aqua.themePick')}</div>
        <div className={css.sectionHint}>{t('aqua.themePickHint')}</div>
        <div className={css.themeGrid} role="group" aria-label={t('aqua.themePick')}>
          {/* "No theme" is a choice, not an absence: without it there is no way
              back to the shipped look once a preset is on. */}
          <button
            type="button"
            className={theme.preset === '' ? css.themeCardOn : css.themeCard}
            aria-pressed={theme.preset === ''}
            onClick={() => { setThemePreset('') }}
          >
            <span className={css.themeSwatch} data-none="" />
            <span className={css.themeName}>{t('aqua.themeNone')}</span>
          </button>
          {THEME_PRESETS.map(preset => (
            <button
              key={preset.id}
              type="button"
              className={theme.preset === preset.id ? css.themeCardOn : css.themeCard}
              aria-pressed={theme.preset === preset.id}
              onClick={() => { setThemePreset(preset.id) }}
            >
              <span className={css.themeSwatch} style={{ background: preset.swatch[scheme] }} />
              <span className={css.themeName}>{t(preset.label as AquaLocaleKey)}</span>
            </button>
          ))}
        </div>
      </section>

      {/* The switches are the interesting half: with no preset there is nothing to
          switch, and showing six dead rows would be a page that lies about what it
          can do. */}
      {chosen !== null && (
        <section className={css.section} data-dsh-theme-card>
          <div className={css.sectionTitle}>{t('aqua.themeChannels')}</div>
          <div className={css.sectionHint}>{t('aqua.themeChannelsHint')}</div>
          {THEME_CHANNELS.map(channel => {
            const on = channelOn(theme, channel)
            return (
              <div key={channel} className={css.channelRow}>
                <span className={css.channelText}>
                  <span className={css.channelLabel}>{t(CHANNEL_COPY[channel].label)}</span>
                  <span className={css.channelHint}>{t(CHANNEL_COPY[channel].hint)}</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={t(CHANNEL_COPY[channel].label)}
                  className={on ? `${css.switch} ${css.switchOn}` : css.switch}
                  onClick={() => { setThemeChannel(channel, !on) }}
                >
                  <span className={css.switchKnob} />
                </button>
              </div>
            )
          })}

          {/* The ink channel is one switch over six panes, and each pane can opt out
              of it on its own — that is the switch its own pane shows. Listing those
              opt-outs here is what makes this page the summary the reader can check
              at a glance: a pane that is not taking the preset's ink is otherwise
              invisible until someone opens that pane. */}
          {channelOn(theme, 'ink') && (
            <div className={css.regionFollowList}>
              <div className={css.channelLabel}>{t('aqua.themeRegions')}</div>
              <div className={css.channelHint}>{t('aqua.themeRegionsHint')}</div>
              {INK_REGIONS.map(id => {
                const on = theme.regions[id] !== false
                return (
                  <div key={id} className={css.channelRow}>
                    <span className={css.channelText}>
                      <span className={css.channelLabel}>{t(regionLabelKey(id) as AquaLocaleKey)}</span>
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      aria-label={t(regionLabelKey(id) as AquaLocaleKey)}
                      className={on ? `${css.switch} ${css.switchOn}` : css.switch}
                      onClick={() => { setThemeRegion(id, !on) }}
                    >
                      <span className={css.switchKnob} />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

    </>
  )
}
