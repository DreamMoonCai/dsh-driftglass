# Driftglass

English | [中文](README.md)

**Deep-sea glass for the DeepSeek Harness desktop and web UI.** Driftglass turns the shell into floating frosted panes over a living fluid backdrop — or over your own image or video wallpaper. It is a plugin: DSH's source stays untouched, and one switch puts the stock interface back.

<p align="center">
  <img alt="DSH 0.4-" src="https://img.shields.io/badge/DSH-0.2.2%E2%80%930.4-0f766e?style=flat-square">
  <img alt="Version 1.10.0" src="https://img.shields.io/badge/version-1.10.0-0b3b4a?style=flat-square">
  <img alt="AGPL-3.0 license" src="https://img.shields.io/badge/license-AGPL--3.0-0f766e?style=flat-square">
  <img alt="Desktop and Web" src="https://img.shields.io/badge/platform-Desktop%20%2B%20Web-134e4a?style=flat-square">
  <a href="https://github.com/deepseek-ai/deepseek-harness"><img alt="powered by dsh" src="https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white"></a>
</p>

<p align="center">
  <img src="assets/gallery-dark.webp" alt="Driftglass in dark mode: a floating glass sidebar and composer over a deep teal fluid backdrop" width="100%">
</p>

*Screenshots are from this project. DSH's own copy follows your locale.*

Driftglass is the end of a fork chain: [WYH66666666's Aqua v1.3.0](https://github.com/WYH66666666/DSH-Transparent-UI-Plugin) → v1.5.0 maintained by [realhenrylan](https://github.com/realhenrylan/DSH-Transparent-UI-Plugin) → [this repository](https://github.com/DreamMoonCai/dsh-driftglass). The two tables below cover the two links: the first is what this fork adds on top of v1.5.0, the second is what realhenrylan added on top of the original Aqua v1.3.0.

## What this fork changes since v1.5.0

This repository forks [realhenrylan/DSH-Transparent-UI-Plugin](https://github.com/realhenrylan/DSH-Transparent-UI-Plugin) at v1.5.0, carries the theme to DSH 0.2.3, and extends the glass from the three main panels to every surface that was still an opaque block.

| Area | Since the v1.5.0 baseline |
| --- | --- |
| **Text page and regions** | A new text page: every role and every glass pane gets its own face, size, weight, colour, strength and line rhythm; code blocks, inline code, tool output and the terminal read their own ink scope. |
| **DSH 0.3** | Adapted to 0.3.0: the new `[data-drop-zone]` drop card gets the glass recipe, and the preview's CodeMirror gutters and find bar give up their opaque fill. Every other seam (`data-dockkit-*`, `data-session-panel`, `data-rightbar-col`, `--dsh-hover-preview-fade`) is unchanged in the 0.3 source. `engines.dsh` now spans `>=0.2.2-rc.1 <0.4.0-0`; verified on 0.3.0-rc.2. |
| **DSH 0.4** | Adapted to 0.4.0-rc.2: the composer trajectory anchor was renamed from `data-conversation-composer-overlay` to `data-composer-overlay`; the seam stamper matches both names side by side, so one build serves 0.2/0.3 and 0.4 alike. The other hooks in use (`data-rightbar-col`, `data-dockkit-*`, `data-sidebar-right-panel`, …) are unchanged in the 0.4 source. `engines.dsh` now spans `>=0.2.2-rc.1 <0.5.0-0`; verified on 0.4.0-rc.2. |
| **DSH 0.2.3** | Adapted from 0.2.2-rc.1 to 0.2.3: dockkit renamed its CSS modules, so the right workbench seams now key off the `data-dockkit-*` attributes. |
| **Sidebar press** | The left card tilts with the others. Its two `position: fixed` titlebar buttons are lifted to `<body>` during a press so they keep resolving against the viewport, and the release and the restore land in the same frame. |
| **Session panel** | The environment card becomes one pane of glass: one material, a press expressed by shadow instead of a transform, and the host's scrollbar lane kept at its own width. |
| **Native selects** | The `<select>` popup was a system white sheet. `appearance: base-select` (behind `@supports`) renders it in the page so `::picker(select)`, `option` and `::checkmark` take the same frosted recipe, rising from 0.96 on open. |
| **Dialogs and popups** | The settings sheet, the confirm panels and the image viewer join the floating panes; `role='menu'` lists, `role='listbox'` pickers, popper cards, hover cards and the diff preview all get the same press and material. |
| **Type and code** | The workbench's active tab chip goes from flat grey to glass; the pinned header of an expanded reasoning row, a transcript code block (including shiki's inline background and its banner) and the terminal pane each move to their own layer of the material. |
| **Inside panels** | Settings rows, in-sheet cards, the plugin manager, scheduled tasks, the edited-files card, the shared segmented tabs and the change-request card all re-point their surfaces to translucent tokens in their own scope. |
| **Scrollbars** | Neutral ink instead of the brand blue, a specular sweep down the thumb, and a groove that only appears under the pointer. The lane stays the host's 5px because other surfaces derive their padding from it. |
| **Cards in the transcript** | The diff / read / terminal blocks a tool call expands, and the comparison preview that opens over a file row, all take the secondary glass; the red/green row tints stay at low density. |
| **Fullscreen panel** | Hitting fullscreen in the right workbench makes the card step aside (no clip, no margin) and take rank 41, above the header and composer cards' 8 — the panel's own rank is trapped inside the card, so the card is what moves. The glass stays: the conversation underneath sits behind a 14px blur. The glow and the press measure the panel rather than the card, so they cover the page instead of only the right column. |
| **Contrast fixes** | White-on-white tooltips, a switch thumb invisible in dark mode, a code block banner sliding under the header, and the 5px column jump caused by the press growing a horizontal scrollbar. |
| **Edit menu** | The native right-click menu is rebuilt in the page as a glass menu (Undo, Redo, Cut, Copy, Paste, Delete, Select All); its Undo and Redo states read the editor history, so Redo is no longer always disabled. |
| **Translucent surfaces** | The solid fills of background layers, cards, popovers, code blocks, the composer and bubbles become translucent so the glass backdrop shows through; the upload progress track gets its own theme colour. |
| **Result cards** | `web_fetch` and `web_search` result cards take the glass card recipe, and the markdown link HoverCard image preview loses its opaque white fill. |
| **Computer Use** | The first-use card, caution plates, app-cast preview and accent ring follow the theme glass palette. |
| **DevTools drop-down** | The Console context picker gets a raised plate with blur; its rows, highlighted row and subtitle take the DevTools theme ink so console text no longer shows through. |
| **Jitter-proof still rest** | After the pointer rests and cancels the press, less than 4px of movement no longer restores it or resets the timer; a pane with a portaled anchor menu stops tilting while that list is open. |
| **Small plates in prose** | The inline code chip was an opaque `neutral-50` plate with a hairline, and the 查看 pill at the foot of a tool call was painted with the canvas colour; both take the frost family now, and the pill keeps the host's radius, padding and hover reveal. |
| **Glow reaching the edge** | The glow overlay should fill its pane through `inset: 0`, but a main panel's `.page > *` pins it to `max-width: 960px` — the light stopped on a line down the middle, and past that line the cursor fell outside the element and lit nothing. It takes `width: auto` back; the radius stays at 180px. |
| **Task dock** | The "Tasks - 6 done - 1 running" strip above the composer was painted with the menu family's 70% white and the menu blur, so over the composer's own glass it read as another pale slab stacked on top. It takes the card material, the same top highline and shoulders that line up with the fused slab below it; the seam is the host's `data-testid`, not a hashed class that changes every release. |
| **Press inside its margin** | The press's travel scales with the pane's width, so a wide pane threw its edge tens of pixels into the frame's clip and came back as a straight cut. The angle and the scale now share one budget: a card keeps its gesture, and a wide pane gets the same one at a magnitude its geometry can hold. |
| **Tests** | 70 test files / 964 Vitest checks plus 6 package-contract checks and 6 node:test checks, covering every seam, the scope of every recipe, the text page and the press map, and the invariant that switching the theme off restores the stock UI exactly. |

## What the v1.5.0 baseline changed since v1.3.0

*This table is what realhenrylan added on top of the original Aqua v1.3.0, kept as written.*

| Area | Since the v1.3.0 baseline |
| --- | --- |
| **DSH 0.2.3-alpha.4** | Rebuilt for the redesigned General settings (the row sits right after Font size) and the new right workbench, which now shares the same glass card; installation and the theme switch are covered by regression tests. |
| **Desktop backdrop** | The opaque center column is gone: the fluid or wallpaper now reaches the page edge behind the floating cards. |
| **Main panels** | Scheduled tasks and the plugin manager join the floating-card family. The plugin page keeps its own scrollport and a stable scrollbar gutter. |
| **Wallpapers** | Light and dark each keep their own image or video, plus their own blur, frost and brightness. |
| **Video** | Loads survive theme and background switches, stale async loads are dropped, an already-authorized file can be replaced, and the data-URL fallback keeps the video format. |
| **Windows chrome** | Titlebar controls stay anchored, transcript text clears the floating header, and the sidebar column no longer tilts. |
| **Type and details** | A serif CJK face with Space Grotesk for Latin, a white cursor glow, blue checked switches, real glass on the slash-command popover, and sidebar glass aligned with the cards. |
| **Multi-window** | Theme, wallpaper and ambience settings stay in sync across windows. |

## The glass theme page

The theme has a page of its own: the glass icon in the left rail's panel list. A large glass card sits at the top — the **Glass theme** title and the current page's subtitle on the left, the master switch for the whole theme on the right. Below it, four pages:

| Page | What it holds |
| --- | --- |
| **Glass material** | A live sample pane that reads the blur and frost knobs directly, so the numbers are visible as you drag |
| **Backdrop** | Fluid and wallpaper as two cards; picking wallpaper adds Appearance (light / dark / system) and one slot per scheme |
| **Ambient** | Particle whale, fish, interactive grid |
| **Hover effects** | Cursor glow, hover press, edge fade |

The **Appearance** row writes DSH's own light/dark preference — the same state as the switch in Settings, not a private copy the theme keeps.

## One card language

<p align="center">
  <img src="assets/readme-panels.webp" alt="Chat, Scheduled tasks, and Plugins panels sharing the same rounded glass card recipe" width="100%">
</p>

All three main panels share one recipe: **20px corners, a 16px inset, a hairline border, an inset top highlight, a soft drop shadow, and backdrop blur**.

- **Chat** — header, sidebar, composer + stats, and the trajectory view float as one family.
- **Scheduled tasks** — the list and detail live inside a single glass sheet; the inner detail and save footer go transparent so the card reads as one surface.
- **Plugins** — the plugin manager gets the same card. It owns its scrollport, so it keeps `overflow: auto` and `scrollbar-gutter: stable` instead of clipping content below the fold or shifting the content column when the scrollbar appears.

## The room behind the glass

<p align="center">
  <img src="assets/readme-backdrop.webp" alt="The Background settings card: a light image slot and a dark video slot, plus image blur, frost, brightness, and video brightness" width="100%">
</p>

The default backdrop is a **live fluid shader** with hue and color-depth controls. If you want your own room, switch to **Wallpaper**:

- Each scheme — light and dark — stores its own image or video, plus its own knobs.
- Image wallpapers get **blur** and **frost**; videos get **blur** and **brightness**.
- Videos use native decoding, loop, cover the page, and are dimmed automatically so text stays readable.
- A scheme without a wallpaper falls back to the fluid board. Switching Appearance swaps the backdrop immediately, and the slot currently painting the page is marked **In use**.
- On the first run after upgrading, an existing wallpaper is seeded into both scheme slots once, so nothing changes until you pull them apart.
- Deleting the live slot's media also switches the backdrop back to the fluid board.

Chromium can remember a video file's authorization; other browsers fall back to a stored local copy. Background brightness follows the resolved scheme: dark mode darkens from 50 down to 0, light mode brightens from 50 up to 100, and 50 is untouched.

## The look

<p align="center">
  <img src="assets/gallery-workbench.webp" alt="Driftglass with the workbench in fullscreen: a GitHub panel filling the page, its glass ranked above the titlebar and the composer" width="100%">
</p>

*The right workbench in fullscreen: the panel takes the whole page, the glass ranks above the titlebar and the composer, and the conversation sits behind a 14px blur.*

<p align="center">
  <img src="assets/gallery-light.webp" alt="Driftglass in light mode over the pale teal fluid backdrop" width="100%">
</p>

*Light mode uses the same material and geometry as dark mode, with a brighter fill and a pale-teal fluid backdrop.*

The composer and statistics line share one pane of glass, so the divider lands exactly on the rounded edge instead of splitting two different blurs.

## Everything in the box

| Feature | What you get |
| --- | --- |
| **Backdrop studio** | Fluid shader, image wallpaper, or video wallpaper — with per-scheme media and independent knobs. |
| **Glass everywhere** | Menus, context menus, cards, bubbles, popovers, toasts, and the settings panel. |
| **Deep-sea ambience** | A particle whale (a 2D port of the deepseek.com/harness engine), fish and bubbles, an interactive mesh, soft page-edge fades, and a glossy Harness badge in dark mode. |
| **Text page** | Per-role and per-glass faces, sizes, weights, colours, strengths and line rhythm; code blocks, inline code, tool output and the terminal each have their own ink scope. |
| **Cursor and motion** | White cursor glow and hover tilt on the floating panes; focus rings, text selection, and `prefers-reduced-motion` are respected. |
| **Typography** | Space Grotesk for Latin and digits, a serif CJK face for body and display (Noto Serif SC, Songti/STSong, SimSun), serif headings and conversation tree, and a 14/10/8px radius language. |
| **One switch** | Turn the theme off and the stock UI comes back; uninstall removes the layer with the plugin. |
| **Multi-window** | Settings stay in sync when more than one window is open. |
| **Tested** | 964 Vitest checks across 70 files plus 6 package-contract checks and 6 node:test checks: the theme page's four sections and its paging, appearance, backdrops, panels, wallpaper selection, hover cards, the transcript block cards, the terminal and code blocks, the fullscreen panel, the context menu and the translucent surface tokens. |

## Controls

Everything lives on the **Glass theme** page in the left rail's panel list, split into four pages. Defaults are in parentheses; wallpaper knobs appear once media is set.

| Page | Controls |
| --- | --- |
| **Glass material** | Sample pane · Glass blur 0–40px (20) · Frost 0–100% (7) |
| **Backdrop** | Fluid / Wallpaper · fluid: hue 0–360° (320), color depth 0–100% (25) · wallpaper: Appearance (light / dark / system), one slot per scheme, image blur 0–40px, image frost 0–100%, video blur 0–40px, video brightness 0–100%, delete, empty falls back to fluid · background brightness 0–50 in dark and 50–100 in light, one value per scheme |
| **Ambient** | Particle whale · Fish · Interactive grid — all on by default |
| **Hover effects** | Cursor glow · Hover press · Edge fade — all on by default; every pane gets its own angle, strength or off switch from the window map; the press can release when the pointer rests, and the glow colour is softened per scheme |

## Install

### Requirements

- **DSH 0.2.2 or later, below 0.5.0** (the manifest declares `>=0.2.2-rc.1 <0.5.0-0`), Desktop or Web. Every release from 0.2.2 on installs; the verified builds are 0.2.3-alpha.4, 0.3.0-rc.4 and 0.4.0-rc.2.
- No build tools on the user machine: the compiled client in `lib/` is committed.
- Node.js 24 only for development.

### From DSH

1. If the earlier `dsh-aqua-glass-henry` package is installed in the same profile, remove it first so two themes do not fight.
2. Open **Plugin management → Add plugin**.
3. Enter the package name:

```text
dsh-driftglass
```

4. Restart DSH.
5. Open **Settings → General → Appearance**, find **Glass theme**, and turn it on.

The package is named `dsh-driftglass` and is published to npm. With the npm source the plugin page shows a **Versions** section with newer versions and an **Update** button. You can also use the GitHub source `github:DreamMoonCai/dsh-driftglass#main`, which tracks `main` and shows no Versions section; pin a tag or commit SHA for a frozen build. Existing theme settings keep their storage keys, so an earlier setup keeps its look.

### From the CLI

Use the terminal opened from the DSH Desktop tray:

```sh
dsh plugin --profile desktop add dsh-driftglass
```

For Web, replace `desktop` with `web`. To track the branch instead, swap the package name for `github:DreamMoonCai/dsh-driftglass#main`.

### From a release package

No git, no Node.js. Both files ride the Releases:

```sh
# Windows: download and run; it resolves the latest release, installs the
# tarball and registers the bundle
powershell -ExecutionPolicy Bypass -Command "Invoke-WebRequest 'https://github.com/DreamMoonCai/dsh-driftglass/releases/latest/download/install.ps1' -OutFile install.ps1; .\install.ps1 -Profile desktop"
```

Or download `dsh-driftglass.tgz` alone, `pnpm add` it in the profile directory, and list `dsh-driftglass` in `dsh.profile.bundles` — which is exactly what `install.ps1` does.

`dsh-driftglass` declares `dsh.bundle.patch`, so installing the dependency alone does nothing: the profile has to list it under `dsh.profile.bundles` for its patch layer to compose in.

### Updating and uninstalling

A plugin installed from npm shows newer versions and an **Update** button on its page; update and restart DSH. For a GitHub install, reinstall the same source and restart DSH; keep `#main` to follow the branch, or pin a tag or commit SHA for a frozen build. To uninstall, turn the theme off first, then remove the plugin from **Plugin management**; the injected layer and its CSS go with it.

## Use

Open the **Glass theme** page from the left rail's panel list; the master switch sits on the right of the big card at the top and stays visible when the theme is off.

- **Glass material** is where blur and frost live; the sample pane moves as you drag.
- **Backdrop** picks fluid or wallpaper. The wallpaper branch holds **Appearance** (light / dark / system) — clicking it is the same as changing Appearance in Settings.
- **Wallpaper** has a separate slot for light and dark. The slot painting the page is marked **In use**; edit either one, then choose an image or video.
- If a video does not start after a reload, click **Choose video** once — the host needs a fresh file grant.
- If the theme is installed but invisible, check the master switch before reinstalling.

## Compatibility

| | |
| --- | --- |
| **DSH** | 0.2.2 or later, below 0.5.0 (`>=0.2.2-rc.1 <0.5.0-0`); verified on 0.2.3-alpha.4, 0.3.0-rc.4 and 0.4.0-rc.2. The 0.4 composer trajectory rename (`data-conversation-composer-overlay` → `data-composer-overlay`) is handled by the seam stamper matching both names |
| **Hosts** | Desktop and Web |
| **Browsers** | Chromium recommended for video wallpapers; other browsers fall back to a stored copy |
| **Other plugins** | Compatibility mode extends the glass material to third-party surfaces |
| **Caveat** | DSH DOM changes can still move a stable hook. The theme uses the most stable seams it can, but another DSH release may need an update |

## Development

Node.js 24:

```sh
npm install
npm run build   # tsdown + declaration emit
npm run lint    # tsc --noEmit
npm test        # node:test + Vitest suites
```

The compiled `lib/` output is committed so GitHub installations do not compile on the user's machine.

A quick map:

- `src/client/theme-layer.ts` — state, lifecycle, document attributes, CSS variables.
- `src/client/aqua.module.css` — the theme layer and panel recipes (the internal Aqua namespace is kept for compatibility).
- `src/client/AquaAppearanceRow.tsx` — the settings row, per-scheme wallpaper blocks, and wallpaper controls.
- `src/client/wallpaper-store.ts` — per-scheme media persistence.
- `tests/` — package checks plus Vitest coverage for appearance, backdrops, panels, wallpaper selection, and Windows chrome.

## Credits

Driftglass is based on the original **Aqua** theme and its **v1.3.0 baseline** by [WYH66666666](https://github.com/WYH66666666/DSH-Transparent-UI-Plugin). The project is maintained by [realhenrylan](https://github.com/realhenrylan). DeepSeek Harness and the particle-whale design belong to DeepSeek. This project is not affiliated with DeepSeek.

## License

[AGPL-3.0](LICENSE), inherited from the original repository.
