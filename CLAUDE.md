# CLAUDE.md — Matteo's website (Quartz)

This folder is the project behind **https://matt-dlpfc.github.io**: Quartz 5, deployed to GitHub Pages from the `main` branch of `matt-dlpfc/matt-dlpfc.github.io`. Matteo is not a developer: explain changes in plain words, and show him the preview before anything goes live.

## What this folder is for
Styling and functionality: colours, fonts, layout, components, comments, custom domain, Quartz updates. **Not** for writing content.

## Where the content comes from
- Content is written in Matteo's Obsidian vault, `C:/Users/Matteo/Documents/Matteo Simple Brain/Public/`. Everything else in that vault is **private**: never read it for the site, copy from it, or link to it.
- `content/` here is a **generated copy**. `node scripts/publish.mjs` wipes it and re-copies `Public/` on every publish, so **never edit `content/` by hand**: changes are lost. Content changes happen in the vault, from a session opened there.
- The vault has its own rules (its `CLAUDE.md`, §12). Don't change the vault from this folder.

## Files
| File | Holds |
| --- | --- |
| `quartz.config.yaml` | site settings: title, theme colours and fonts, plugins and which components show where (`layout`) |
| `quartz/styles/custom.scss` | custom CSS on top of the theme |
| `scripts/publish.mjs` | copies `Public/` into `content/` with privacy checks (drafts left out; links to private notes, or `(auto)` sections, stop the publish). Don't weaken these checks. |
| `.github/workflows/deploy.yml` | GitHub's build-and-deploy recipe; rarely needs changes |

Quartz's own docs are in `docs/` (read them before changing config; Quartz 5 differs from Quartz 4).

## Working on the site
1. Make the change.
2. Preview: `npx quartz build --serve` → `http://localhost:8080`. Check light and dark mode, and phone width.
3. Show Matteo, and wait for his OK.
4. Commit with a short message saying what changed.

## Pushing = publishing
- Every push to `main` rebuilds and publishes the live site within 1–3 minutes. **Push only when Matteo asks to publish** (in chat, in this session). Prefer `node scripts/publish.mjs --push`, which re-runs the content checks first.
- Never force-push or rewrite history. To undo a change, revert its commit.
- After a push, check the run (`gh run list -R matt-dlpfc/matt-dlpfc.github.io -L 3`) and the live site. GitHub's own deploy errors (e.g. environment rules for `github-pages`) show in the run's annotations.
- After publishing from here, append `## [YYYY-MM-DD] publish | [what changed]` to the vault's `_System/log.md`: the only file outside this folder this project may write to.

## Quartz updates
`npx quartz upgrade` pulls new Quartz versions from the `upstream` remote. Do it only when Matteo asks, preview after, and expect to fix config.
