# Explore Guide (`site/explore/AGENTS.md`)

Read the root [`AGENTS.md`](../../AGENTS.md) and [`docs/STYLE_GUIDE.md`](../../docs/STYLE_GUIDE.md) for general style rules.

## What You Own Here

- Daily life (`life.html`), the core of the site. Thirteen tabs in four groups look like one place. They come from [`site/things.json`](../things.json); `../shared/thing-tabs.js` marks the open one.
  - Every topic has a task for real in `life-moments.json` and an object in `life-objects.js`. `real-task.js` shows the task on the topic page. `real-tries.js` saves results on the device only.
  - "Make something from it" opens the Workshop with the result (`./media.html#real=<topic>`).
- Art Quest (`art.html`, `art.js`, `art.css`), a tab of Daily life. One small game starts as grey boxes, and each of the 12 kinds of art in `art-levels.json` adds its part to it.
  - `art-level.js` shows the four steps of an art: play, differences, all kinds, for real. `art-try*.js` and `art-pad.js` are the things to play with.
  - `art-game.js` is the game, `art-game-rules.js` its rules, `art-scene.js` and `art-brushes.js` paint it. `art-songs.js` and `art-music.js` play the songs, `art-sounds.js` makes every sound in the browser, and `art-record.js` saves on the device only.
  - Words: `prototype/i18n/art/`. A word in this folder replaces the same word of the main list on this page.
- Explore (`sessions.html`, `library.js`, `post-card.js`, `posts.css`): built-in topics and shared posts in one list with filters.
- Topics (`lessons.json`, `topic-page.js`, `learn-stage.js`, `topic-worlds.js`, `worlds-*.js`, `world-game.js`, `cover-<topic>.webp`, `learning-progress.js`, `discussion.js`). The 3D engine and art styles are in `../shared/art-engine.js`, `art-styles.js`, and `world-kit.js`.
- Opening any post (`post-format.js`, `post-viewer.js`, `post-files.js`, `book-view.js`).
- Live sessions and quiz rounds (`sessions.html`, `sessions.js`, `learning-round.js`, `community/practice.py`).
- Notes (`study.html`, `study-tools.js`) and 3D Books (`books.html`, `book-import.js`).
- Languages and Religion library, two tabs of Daily life (`uploads.html`). Both use `learning-games.js` (match, quiz, sentence building) and `learning-record.js` (progress saved only on the device).
  - Languages: `languages.js` (page), `language-activities.js` (games, letters, culture), `phrase-practice.js` (speak and write), `say-aloud.js` (voices), `language-practice.json` (words).
  - Religion: `religion.js` (page), `religion-activities.js` (shared ideas, festivals, quizzes), `religions.json` (traditions).
- AI Guide (`ai-guide.css`), five tabs on the page [`site/atlas/atlas.html`](../atlas/AGENTS.md). `ai-guide.js` fills them: `ai-layers.js`, `ai-compare.js`, `ai-settings.js`, `ai-steps.js`, `ai-costs.js`. `ai-facts.js` does the sums, `ai-record.js` saves on the device only, `ai-live.js` adds the automatic prices, and `ai-parts.js` has the shared pieces. `ai.html` only brings old links to the new place.
  - Facts and prices: `ai-tools.json`. Lessons, settings and steps: `ai-lessons.json`. Words: `prototype/i18n/ai/`.

## Keep In Mind

1. **Always keep `lessons.json` valid** across all 3 levels (`easy`, `medium`, `hard`) and translations—`tests/test_lesson_levels.py` and `tests/test_lesson_translations.py` verify every entry. `tests/topic-models.test.mjs` plays every game; update `tests/topic-wins.json` when a game changes.
2. **Keep `vercel.json` aware of `site/explore/lessons.json`**—the Python API reads this file at runtime on Vercel.
3. **Quiz submissions must stay retry-safe** (`learning-round.js`) so simultaneous answers never double-score or lose progress on a temporary 503.
4. **A new word needs all 7 languages** in `language-practice.json`, and a picture nobody else in its set uses. Words speak with the voice of the device.
5. **A new tradition needs every part** of the others in `religions.json`, a real source for each quote, and respectful words like "many people believe". Then add its texts to `prototype/i18n/`. `tests/languages-and-religion.test.mjs` checks both.
6. **AI prices check themselves** about once a day (`api/ai-prices.mjs`, `ai-live.js`). A brain with a `line`, like `openai/gpt-*-sol`, gets its newest version and price from OpenRouter's public list. A tool with `watched` prices is compared with its official page (`watchedLink` or `link`), and the page warns people when a price is gone. For everything else, check the company's own page, change `ai-tools.json`, then set `checked` to that day. If a price comes from another website, keep `"priceFrom": "news"`. Stay neutral: tools are always in A–Z order.
7. **Screen and real life belong together.** A new topic needs a task for real: safe, a few minutes, with things people have at home, and also possible alone. Never compare people with each other. `tests/daily-life.test.mjs` checks every part.
8. **Art Quest stays calm and complete.** Nobody can lose. Pictures move only when people press a button. A new kind of art needs all four steps, and every choice needs a picture or a sound. `tests/art-quest.test.mjs` checks this and plays the game.
9. **Heavy media stays in `prototype/media/`** so jsDelivr CDN URLs keep working.

## Quick Check

```bash
node --test tests/daily-life.test.mjs tests/art-quest.test.mjs tests/ai-guide.test.mjs tests/languages-and-religion.test.mjs tests/learning-round.test.mjs tests/media-and-comments.test.mjs tests/offline.test.mjs
PYTHONPATH=community python3 -m unittest discover -s tests
npm run build
```
