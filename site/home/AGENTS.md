# Home Guide (`site/home/AGENTS.md`)

Read the root [`AGENTS.md`](../../AGENTS.md) and [`docs/STYLE_GUIDE.md`](../../docs/STYLE_GUIDE.md) for general style rules.

## What You Own Here

- The home page (`index.html`, `things.js`, `things.css`): "What do you want to do?", the big Daily life tile and three doors into its groups (Learn, World, Create), ready-made pairs, and every thing in one list. The build fills it from [`site/things.json`](../things.json).
- The **Island**, a tab of Daily life (`island.html`, `world-map.js`, `map-world.js`, `map-paths.js`): walk to World Atlas, Make things, Games, or the Room Hub, and collect stars. The four buttons below it always work without 3D. The 3D clubhouse (`clubhouse-scene.js`) is on the same page.
- The **Town Square** on the home page, also a tab of Daily life (`town-square.js`, `town-square.css`, `community/town_square.py`): Votes, Ideas, Roadmap, Stewards, Realities (`community/realities.json`), and Run your own.
- Community voting, confirmation countdown, the 7-day rule, safety pauses, steward holds, protection against trolls and bots, comments, and change history (`governance.js`, `community/governance.py`). `vote-words.js` picks the easy words of a change in the reader's language.
- Homepage show/hide customizer and party sync (`homepage-customizer.js`, `community/homepage_layouts.py`).
- Public feedback (`feedback.js`) and account & privacy (`account.js`), the two tabs of **Account & feedback**. The app installer page (`downloads.js`, `api/releases.mjs`) shares **Apps** with Cloud Apps.

## Keep In Mind

1. **Keep the homepage calm and fast.** Visitors land here first—avoid clutter, popups, or heavy blocking requests on startup.
2. **Things first, then the Town Square.** The first screen answers "What do you want to do?". The Town Square is one press away in the bar at the bottom, and it is also a tab of Daily life.
3. **No sections.** The list of all things stays flat. The groups Today, Learn, World, and Create only sort the tabs inside Daily life, with 4 tabs or fewer each. Add a new page to `site/things.json`, as a tab of the thing it belongs to or as its own thing with a picture and tags, and keep the flat live URLs (`./sessions.html`, `./games.html`) working.
4. **Never change `manifest.webmanifest` or icon filenames** without checking `tools/build_vercel.mjs` and `tools/build_hosted_assets.py`.
5. **The community comes first; the owner is only a backup.** The owner can pause a change for safety, and can give a backup approval only while nobody has rejected the change. Owner rights come only from the linked GitHub account ID (`DEFAULT_OWNER_GITHUB_IDS` in `community/governance.py`), never from a handle anyone could pick. Never let a backup approval win over a community rejection. A steward has one vote; an approved moderation or security steward can only hold a vote for 24 hours, never decide it.
6. **Use plain English names** (for example `makeElement`, `renderVoterGroup`, `activeFilter`) and keep changes scoped to `site/home/` plus its backend modules.

## Quick Check

```bash
npm run build
PYTHONPATH=community python3 -m unittest discover -s tests
```
