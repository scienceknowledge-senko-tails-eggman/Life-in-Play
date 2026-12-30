# World Atlas Guide (`site/atlas/AGENTS.md`)

Read the root [`AGENTS.md`](../../AGENTS.md) and [`docs/STYLE_GUIDE.md`](../../docs/STYLE_GUIDE.md) for general style rules.

## What You Own Here

- World Atlas & AI (`atlas.html`, `atlas.css` and the `atlas*.js` scripts). [`README.md`](README.md) says what each file does.
- The tabs of Daily life open the map (`#map`) or the guide (`#layers`). The five AI Guide tabs on this page belong to [`site/explore/`](../explore/AGENTS.md) (`ai-*`).

## Rules for This Folder

- **Words:** Show every word through `t()`. Add each new sentence to all 6 files in `prototype/i18n/atlas/` (unless every page or the AI Guide already has it), and remove sentences nobody uses.
- **Stories:** Write them in `atlas-stories.js`. Every story needs a source, and made-up examples must say so.
- **Map and guide:** Give each AI story in `JOURNEYS` a `guide` part, such as `layers=brain`. The two link to each other by themselves.
- **Look:** Use the theme colours (`--theme-surface`, `--theme-accent`), so every theme and dark mode fits. Only signs drawn on the map have their own colours.
- **Numbers:** Never count a missing number as zero.
- **Buttons:** Give each button a `data-action` with a matching action in the scripts.
- **Check your work:** `node --test tests/atlas.test.mjs` and `python3 tools/check_translations.py`.
