# Playground: trying out looks for the site

Nothing you do here goes live. The site only changes when you (or Claude) **push** to GitHub.

## 1. Start the preview

Ask Claude ("start the preview"), or in a terminal (VS Code: _Terminal → New Terminal_) run:

```powershell
npx quartz build --serve
```

Wait for `Started a Quartz server listening at http://localhost:8080`, then open <http://localhost:8080>.
The page reloads by itself a few seconds after you save. Stop it with `Ctrl + C`.

**Preview stopped working?** It usually means a typo in the last thing you changed. Undo it (`Ctrl + Z`, save) and run the command again.

**Want a fuller page to judge a theme on?** Your site has one page so far. This shows Quartz's own manual in your style, with callouts, tables, code and a big graph (the first load takes about half a minute):

```powershell
npx quartz build --serve -d docs
```

Good pages to look at: <http://localhost:8080/features/callouts> and <http://localhost:8080/features/syntax-highlighting>. Stop it and run the normal command to get your own site back.

## 2. Where to change what

| I want to change… | File | Look for |
| --- | --- | --- |
| the theme | `quartz.config.yaml` | `---- THEME ----` |
| fonts | `quartz.config.yaml` | `typography:` (near the top) |
| colours, **no** theme | `quartz.config.yaml` | `colors:` (near the top) |
| colours, **on top of** a theme (what you use now) | `quartz/styles/custom.scss` | `Look of the vault` |
| text size, spacing, link style, rounded images | `quartz/styles/custom.scss` | `Text`, `Links`, `Fun extras` |
| which boxes show, and where | `quartz.config.yaml` | the box's name, then `enabled:` and `layout:` |
| latest writing list | `quartz.config.yaml` | `recent-notes` |
| dates under the title | `quartz.config.yaml` | `content-meta` |

In `custom.scss`, a line starting with `//` is switched off. Delete the `//` to switch it on (`Ctrl + /` does it for selected lines).

In `quartz.config.yaml`, the spaces at the start of each line matter. Change values, not the indentation.

## The current look: a copy of your vault

Copied on 2026-12-18 from Matteo Simple Brain: the Minimal theme, your Style Settings colours, the pure black/white background and Times New Roman.

- **Colours** are in `custom.scss` under `Look of the vault`: one list for light, one for dark, each line saying what it colours. Change a value, save, look.
- It is a copy. If you change Obsidian, the site doesn't follow: ask Claude to copy it again.
- **To try another theme**, change `theme:` _and_ put `/*` before the line `:root[saved-theme="light"] body {` and `*/` just before `// ---------- Fonts`. Otherwise the vault colours win over the theme.
- **Fonts**: readers get Tinos, Google's twin of Times New Roman.

## 3. First choice: a theme, or your own colours

|  | `enabled: true` (now) | `enabled: false` |
| --- | --- | --- |
| Colours come from | the Obsidian theme | `colors:` in the config |
| Heading font | `typography:` | `typography:` |
| Body font | `typography:` (thanks to the `Fonts` lines in `custom.scss`) | `typography:` |

This is the `enabled:` line under `---- THEME ----`. While a theme is on, `colors:` does nothing. That includes the theme called `default`.

## 4. Themes

Change `theme: default` to one of these names and save. They are already installed, so they switch right away:

| Theme | Character |
| --- | --- |
| `default` | plain Obsidian, purple links |
| `minimal` | quiet, grey, small headings |
| `things` | clean white, blue |
| `flexoki` | warm paper and ink |
| `solarized` | cream in light, deep teal in dark |
| `everforest` | soft green, coloured headings |
| `rose-pine` | muted pink and purple, pale text |
| `catppuccin` | pastel |
| `anuppuccin` | pastel, close to catppuccin |
| `nord` | plain white in light, cool blue-grey in dark |
| `kanagawa` | grey paper in light, ink blue in dark |
| `obsidian-gruvbox` | retro yellow and orange |
| `primary` | warm beige and brown |
| `tokyo-night` | navy and purple, **dark only** in practice |
| `border` | neutral grey-blue, **dark only** in practice |

`tokyo-night` and `border` have a fault in their light version: it falls back to your own `colors:`. With them, use `mode: dark`.

There are hundreds more: [gallery](https://github.com/saberzero1/quartz-themes). Each has a live demo at `https://quartz-themes.github.io/<name>`, e.g. [minimal](https://quartz-themes.github.io/minimal).
**The first time you use one that isn't in the table, the preview stops with an error.** It has downloaded the theme by then: run the preview command again and it works.

### Options that work for every theme

```yaml
    options:
      theme: catppuccin
      mode: both          # both, light or dark (light/dark hides the sun/moon button)
      variation: frappe   # only some themes: catppuccin has frappe and macchiato
      aspects:            # take one part from another theme, or false to leave it out
        callouts: anuppuccin
```

Parts you can mix: `headings`, `typography`, `callouts`, `tables`, `code`, `links`, `blockquotes`, `checkboxes`, `images`, `search`, `explorer`, `toc`, `graph`, `popover`, `footer`, `breadcrumbs`, `lists`, `properties`. (Full list: `docs/plugins/ThemesCore.md`.)

### Options of one theme (`styleSettings`)

These are the settings you know from the Style Settings plugin in Obsidian. If you have tuned a theme there, you can use that plugin's _Export_ here.

Minimal:

```yaml
      theme: minimal
      styleSettings:
        minimal-style@@bg1@@light: "#fffaf0"      # page background
        minimal-style@@bg1@@dark: "#1c1c1c"
        minimal-style@@ax1@@light: "#b3402a"      # links
        minimal-style@@ax1@@dark: "#e8a87c"
        minimal-style@@h2-color@@light: "#b3402a" # heading colour (h1 to h6)
        minimal-style@@h2-color@@dark: "#e8a87c"
        minimal-style@@h2-l: true                 # line under headings (h1 to h6)
```

Tokyo Night:

```yaml
      theme: tokyo-night
      mode: dark
      styleSettings:
        Editor@@h2-color@@dark: "#ff9e64"            # heading colour (h1 to h6)
        Editor@@link-external-color@@dark: "#7dcfff" # links to other sites
```

Always give both `@@light` and `@@dark`: a light value on its own is used in dark mode too.

Other settings in these two: `h1-size`, `h1-weight`, `h1-font` (any level), `blockquote-color`, `blockquote-border-color`, `code-background`, `code-normal`. `nord`, `rose-pine`, `everforest` and `flexoki` have no settings of their own: use `custom.scss`.

## 5. Fonts

Under `typography:`, any name from [Google Fonts](https://fonts.google.com) works, spelled exactly as there. Pairs to try:

| `header` | `body` |
| --- | --- |
| Fraunces | Literata |
| Playfair Display | Source Serif 4 |
| Space Grotesk | Inter |
| Newsreader | Newsreader |

Replace the whole block under `header:` or `body:` with one line, e.g. `body: Literata`.

## 6. Dates and latest writing

In the note's properties in Obsidian:

```yaml
---
published: 2026-12-18
updated: 2026-12-20
---
```

- **`published`**: you set it. It shows under the title, and it puts the note in the "Latest writing" list. A note without it is not in the list, and the list is hidden while it is empty.
- **`updated`**: optional. If you write it, that date shows. If you leave it out, the site uses the day the changed note was last published.
- Use those exact names. `last updated` (with a space) is not recognised. Don't add `created` or `date`: the site would show that as the updated date when `updated` is missing.

## 7. Comments (Giscus): off for now

Each page gets a comment box. Comments are stored in the "Discussions" tab of the site's GitHub repository, free and without ads. Readers **need a GitHub account** to comment, and comments are public.

To switch it on:

1. On GitHub, in the `matt-dlpfc.github.io` repository: _Settings → General → Features_, tick **Discussions**.
2. Install the app from <https://github.com/apps/giscus>, for that repository only.
3. On <https://giscus.app>, type `matt-dlpfc/matt-dlpfc.github.io`, choose the category **Announcements** and copy the `data-category-id` value. (Or ask Claude to look it up.)
4. In `quartz.config.yaml`, under `comments`: paste it in `categoryId` and set `enabled: true`.

To hide the box on one page, add `comments: false` to the note's properties. You moderate in the Discussions tab.

## 8. Undo

Ask Claude to "put the look back the way it was". Don't use `git checkout` on the config files until the current setup has been committed: it would also remove the latest writing list and the dates.

## Careful

`node scripts/publish.mjs --push` commits **everything** in this folder, experiments included. When you like a look, tell Claude, so it is committed on purpose before publishing.
