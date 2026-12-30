# Explore (`site/explore/`)

**Live Site:** [https://life-in-play.vercel.app/sessions.html](https://life-in-play.vercel.app/sessions.html)

This folder has **Daily life**, the core of the site. Its tabs join **My day**, **Explore** (topics and everything people share), **Quizzes**, **Notes**, **3D Books**, **Art Quest**, [**Make things**](../workshop/README.md), the [**World Atlas**](../atlas/README.md), the **AI Guide**, **Languages**, the **Religion library**, and the [**Town Square** and the **Island**](../home/README.md).

## Pages & Scripts

| Live URL | Files | What it does |
| --- | --- | --- |
| `/life.html` | `life.html`, `life.js`, `life.css`, `life-objects.js`, `life-moments.json`, `real-tries.js`, `real-task.js`, `life-lunch.js`, `life-fields.json` | **Daily life**: one task for today, on the screen and for real, and a small home. Its 14 objects wake up and grow with real results, saved only on the device. Also one school lunch seen through nine jobs |
| `/sessions.html` | `sessions.html`, `library.js`, `posts.css`, `lessons.json`, `topic-page.js`, `learn-stage.js`, `topic-worlds.js`, `worlds-*.js`, `world-game.js`, `post-*.js`, `book-view.js`, `learning-progress.js`, `discussion.js`, `sessions.js`, `sessions.css`, `learning-round.js` | **Explore**: 14 living 3D topics (story, game on 3 levels, quiz, video, 8 art styles, and the same idea as a task for real) and shared posts with kind and subject filters. **Live quizzes**: Casual & Competitive sessions |
| `/study.html` | `study.html`, `study.js`, `study-tools.js`, `study.css`, `learning-workspaces.css`, `books.js`, `book-import.js` | **Notes** and **3D Books**: customizable notebooks (templates, paper, fonts, layouts, 10,000-char limit), whiteboards, and the 3D book reader/importer |
| `/art.html` | `art.html`, `art.js`, `art.css`, `art-level.js`, `art-levels.json`, `art-try.js`, `art-try-*.js`, `art-pad.js`, `art-game.js`, `art-game-rules.js`, `art-scene.js`, `art-brushes.js`, `art-songs.js`, `art-music.js`, `art-sounds.js`, `art-record.js` | **Art Quest**: one small game that starts as grey boxes. 12 kinds of art (drawing, photos, music, sound, video, 3D and more) each add their part. Every art has something to play with, clear differences, all its kinds, and two tasks for real: by hand and on a computer |
| `/uploads.html` | `uploads.html`, `uploads.js`, `learning-games.js`, `learning-games.css`, `learning-record.js`, `page-parts.js` · Languages: `languages.js`, `language-activities.js`, `phrase-practice.js`, `say-aloud.js`, `language-practice.json` · Religion: `religion.js`, `religion-activities.js`, `religions.json`, `religion.css` | **Languages & Religion**: 7 languages with 9 word sets, small games, letters and culture (`#languages`), and 15 traditions with stories, festivals and stamps (`#religion`) |
| `/atlas.html#layers` | `ai-guide.js`, `ai-guide.css`, `ai-layers.js`, `ai-compare.js`, `ai-settings.js`, `ai-steps.js`, `ai-costs.js`, `ai-facts.js`, `ai-record.js`, `ai-live.js`, `ai-parts.js`, `ai-kitchen.js`, `ai-tools.json`, `ai-lessons.json` | **AI Guide**, five parts next to the map of [World Atlas & AI](../atlas/README.md): 5 layers of AI, a comparison of features and prices, settings in plain words, small steps that remember where you stopped, and what you pay each month |

*(Standalone routes `/books.html`, `/languages.html`, and `/religion.html` also remain available for older bookmarks.)*

## Connected Backend Modules

- `community/practice.py` — Lessons, quiz rounds, live sessions, and host session deletion
- `community/study.py` — Customizable notebooks and whiteboards
- `community/uploads.py` — Shared posts, their files, likes, and filters
- `community/discussion.py` — Lesson comments and discussion threads
- `api/ai-prices.mjs` — Automatic price check for the AI Guide
- `community/sync_data.py` — Offline sync for notes, books, and progress

## Other Folders

- [Home](../home/README.md) · [World Atlas](../atlas/README.md) · [Workshop](../workshop/README.md) · [Games](../games/README.md) · [Rooms](../rooms/README.md) · [Shared Core](../shared/README.md)
