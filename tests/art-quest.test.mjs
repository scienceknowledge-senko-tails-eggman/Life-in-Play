/*
 * Tests — Art Quest
 * What it does: Plays the small game, and checks every kind of art, song, sound, picture, saved record and translation.
 * Branch: main
 * Connects to: ../site/explore/art*.js, ../site/explore/art-levels.json, ../site/explore/art.html, ../prototype/i18n/art/*.json, flat-site.mjs
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import levels from '../site/explore/art-levels.json' with { type: 'json' };
import { movePlayer, newPlayer, pipDecides, WORLD } from '../site/explore/art-game-rules.js';
import { makeArtRecord, readArtRecord } from '../site/explore/art-record.js';
import { PARTS, songNotes, SONGS, songSeconds, STEPS_IN_SONG } from '../site/explore/art-songs.js';
import { flatSite, pretendBrowser } from './flat-site.mjs';

const LANGUAGES = ['ar', 'es', 'fr', 'hi', 'pt', 'zh'];
const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const levelNamed = (id) => levels.find((level) => level.id === id);
const idsOf = (rows = []) => rows.map(([id]) => id);

function fakeStorage(text = null) {
  return { getItem: () => text, setItem(_name, next) { text = next; } };
}

test('Pip can finish the game with every star, on slow and fast screens', () => {
  for (const picturesPerSecond of [30, 60, 120]) {
    const player = newPlayer();
    for (let i = 0; i < 60 * picturesPerSecond && !player.finished; i++) movePlayer(player, pipDecides(player), 1 / picturesPerSecond);
    assert.ok(player.finished, `${picturesPerSecond}: Pip reaches the gate`);
    assert.equal(player.found.size, WORLD.stars.length, `${picturesPerSecond}: every star`);
  }
});

test('nobody can fall out of the game or lose', () => {
  const player = newPlayer();
  for (let i = 0; i < 600; i++) movePlayer(player, { left: true, jump: i % 3 === 0 }, 1 / 30);
  assert.ok(player.x >= 0 && player.y <= WORLD.ground);
  assert.equal(player.finished, false);
});

test('every kind of art has all four steps', () => {
  assert.equal(levels.length, 12);
  assert.equal(new Set(levels.map((level) => level.id)).size, levels.length);
  for (const { id, picture, name, adds, what, computers, wants, ways, compare, groups, real } of levels) {
    assert.ok(picture && name && adds && what && computers && wants.length, id);
    assert.equal(ways.length, 3, `${id}: by hand, on a computer, in a game`);
    assert.ok(compare.length >= 2 && compare.every(({ question, items, tip }) => question && tip && items.length >= 2), `${id}: differences`);
    const kinds = groups.flatMap((group) => group.kinds);
    assert.ok(kinds.length >= 8 && kinds.every((kind) => kind.length === 3 && kind.every(Boolean)), `${id}: kinds`);
    assert.equal(new Set(kinds.map(([, kind]) => kind)).size, kinds.length, `${id}: the same kind twice`);
    assert.equal(real.length, 2, `${id}: one task by hand and one on a computer`);
    assert.ok(real.every((task) => task.name && task.need && task.steps.length === 3), `${id}: tasks for real`);
  }
});

test('every song has notes that fit into it', () => {
  assert.deepEqual(idsOf(levelNamed('music').try.choices).sort(), Object.keys(SONGS).sort());
  assert.deepEqual(idsOf(levelNamed('music').try.switches), PARTS);
  for (const id of Object.keys(SONGS)) {
    assert.ok(songSeconds(id) > 5 && songSeconds(id) < 20, `${id}: length`);
    const notes = songNotes(id);
    assert.ok(notes.some((note) => note.part === 'melody'), `${id}: melody`);
    for (const { part, start, long, key, sound } of notes) {
      assert.ok(PARTS.includes(part) && start >= 0 && start < STEPS_IN_SONG && long > 0, `${id}: ${part}`);
      assert.ok(part === 'drums' ? sound : key > 20 && key < 109, `${id}: a real piano key, or a drum`);
    }
  }
});

test('everything people can choose has a sound or a picture', async (context) => {
  pretendBrowser();
  const load = await flatSite(context);
  const { soundNames, effectNames } = await load('art-sounds.js');
  const { try: soundTry } = levelNamed('sound');
  assert.deepEqual(idsOf(soundTry.choices).filter((id) => !soundNames.includes(id)), []);
  assert.deepEqual(idsOf(soundTry.more).filter((id) => !effectNames.includes(id)), []);
  assert.deepEqual(idsOf(levelNamed('act').try.choices).filter((id) => !soundNames.includes('voice-' + id)), []);

  const { TRIES } = await load('art-try.js');
  const { paintWorld } = await load('art-scene.js');
  const page = document.createElement('canvas').getContext('2d');
  // "start" is the drawing pad, which has its own script.
  for (const { id, try: tryOut } of levels.filter((level) => level.id !== 'start')) {
    const recipe = TRIES[id];
    assert.ok(recipe, `${id}: something to play with`);
    for (const choice of tryOut.choices ? idsOf(tryOut.choices) : [undefined]) {
      for (const switchedOn of [new Set(), new Set(idsOf(tryOut.switches))]) {
        const state = { choice, more: tryOut.more?.[0][0], switchedOn, moving: true, amount: tryOut.slider?.[3] ?? 0, second: tryOut.second?.[3] ?? 0 };
        for (const seconds of [0, 1.7, 4]) assert.doesNotThrow(() => recipe.paint(page, state, seconds), `${id}: ${choice}`);
      }
    }
  }
  // A scene must also work with one kind of art, and with none.
  assert.doesNotThrow(() => paintWorld(page, { camera: 0, look: 'boxes' }));
});

test('a song that could not play once is tried again', async (context) => {
  pretendBrowser();
  let tries = 0;
  globalThis.AudioContext = class { state = 'running'; };
  globalThis.OfflineAudioContext = class { constructor() { tries++; throw new Error('no sound here'); } };
  context.after(() => { delete globalThis.AudioContext; delete globalThis.OfflineAudioContext; });
  const { musicIsOff, playSong } = await (await flatSite(context))('art-music.js');
  assert.equal(musicIsOff(), false);
  for (const expected of [PARTS.length, PARTS.length * 2]) {
    playSong('rock');
    await new Promise((resolve) => { setTimeout(resolve, 5); });
    assert.equal(tries, expected);
  }
});

test('the page remembers choices, and damaged data starts again', () => {
  const storage = fakeStorage();
  const saved = makeArtRecord(storage);
  saved.putInGame('music', true);
  saved.putInGame('draw', true);
  saved.putInGame('draw', false);
  saved.markDone('music-hand', true);
  saved.keepDrawing('data:image/png;base64,AAAA');
  const again = readArtRecord(storage);
  assert.deepEqual([[...again.inGame], [...again.done], again.drawing], [['music'], ['music-hand'], 'data:image/png;base64,AAAA']);

  for (const broken of ['{', '[]', 'null', '{"inGame":5,"done":{},"drawing":["a"]}', '{"drawing":"javascript:alert(1)"}']) {
    const record = readArtRecord(fakeStorage(broken));
    assert.deepEqual([record.inGame.size, record.done.size, record.drawing], [0, 0, ''], broken);
  }
});

/** Every text that people read in the parts of the game. */
function levelTexts({ name, adds, what, computers, wants, ways, try: tryOut, compare, groups, real }) {
  const rows = [...(tryOut.choices || []), ...(tryOut.more || [])].flatMap(([, , ...texts]) => texts);
  const switches = (tryOut.switches || []).flatMap(([, ...texts]) => texts);
  const sliders = [tryOut.slider?.[0], tryOut.second?.[0], tryOut.moreName];
  const differences = compare.flatMap(({ question, items, tip }) => [question, tip, ...items.flat()]);
  const kinds = groups.flatMap((group) => [group.name, ...group.kinds.flatMap(([, ...texts]) => texts)]);
  const tasks = real.flatMap((task) => [task.name, task.need, ...task.steps]);
  return [name, adds, what, computers, ...wants, ...ways, tryOut.hint, ...rows, ...switches, ...sliders, ...differences, ...kinds, ...tasks].filter(Boolean);
}

test('every text is translated, and no old text is left in the word lists', () => {
  // A name in capitals, like PNG or 3D, is the same in every language.
  const isSameEverywhere = (text) => /^[A-Z0-9.]+$/.test(text);
  const texts = new Set(levels.flatMap(levelTexts).filter((text) => !isSameEverywhere(text)));
  const page = read('site/explore/art.html').split('<main')[1];
  for (const [, text] of page.matchAll(/>([^<>]+)</g)) if (/[a-z]{2}/i.test(text)) texts.add(text.trim());
  for (const [, text] of page.matchAll(/aria-label="([^"]+)"/g)) texts.add(text);

  for (const language of LANGUAGES) {
    const words = { ...JSON.parse(read(`prototype/i18n/${language}.json`)), ...JSON.parse(read(`prototype/i18n/art/${language}.json`)) };
    assert.deepEqual([...texts].filter((text) => !words[text]?.trim()), [], language);
  }

  const scripts = readdirSync(new URL('../site/explore/', import.meta.url))
    .filter((name) => /^art.*\.js$/.test(name)).map((name) => read('site/explore/' + name)).join('\n').replaceAll("\\'", "'");
  const ownWords = Object.keys(JSON.parse(read('prototype/i18n/art/es.json')));
  assert.deepEqual(ownWords.filter((text) => !texts.has(text) && !scripts.includes(`'${text}'`)), []);
});
