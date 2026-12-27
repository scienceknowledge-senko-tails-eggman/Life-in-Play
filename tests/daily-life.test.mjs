/*
 * Tests — Daily life
 * What it does: Checks that every topic has a task for real, an object at home and all translations, and that results are saved well.
 * Branch: main
 * Connects to: ../site/explore/life-moments.json, ../site/explore/life-objects.js, ../site/explore/real-tries.js, ../site/explore/life-fields.json
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import fields from '../site/explore/life-fields.json' with { type: 'json' };
import moments from '../site/explore/life-moments.json' with { type: 'json' };
import { drawnTopics } from '../site/explore/life-objects.js';
import { lastResult, pickToday, planTry, readTries, saveResult } from '../site/explore/real-tries.js';

const lessons = JSON.parse(readFileSync('site/explore/lessons.json', 'utf8'));
const topics = lessons.map(lesson => lesson.id).sort();
const LANGUAGES = ['ar', 'es', 'fr', 'hi', 'pt', 'zh'];

function assertTranslated(texts) {
  for (const language of LANGUAGES) {
    const words = JSON.parse(readFileSync('prototype/i18n/' + language + '.json', 'utf8'));
    for (const text of texts) assert.ok(words[text]?.trim(), language + ' ' + text);
  }
}

/** Works like the storage of a browser, for one test. */
function makeStorage(text = null) {
  return { getItem: () => text, setItem(_name, next) { text = next; } };
}

test('each part of lunch points to a real lesson and a picture', () => {
  assert.equal(new Set(fields.map(field => field.name)).size, 9);
  for (const field of fields) {
    const lesson = lessons.find(item => item.id === field.topic);
    assert.equal(lesson?.title, field.title, field.name);
    assert.ok(existsSync('site/explore/cover-' + field.topic + '.webp'));
  }
});

test('every field, story and lesson title has all six translations', () => {
  assertTranslated(fields.flatMap(({ name, story, title }) => [name, story, title]));
});

test('every topic has one task for real and one object at home', () => {
  assert.deepEqual(moments.map(moment => moment.topic).sort(), topics);
  assert.deepEqual([...drawnTopics].sort(), topics);
  const page = readFileSync('site/explore/life.html', 'utf8');
  for (const moment of moments) {
    assert.ok(page.includes(`data-room="${moment.room}"`), moment.topic);
    assert.equal(moment.steps.length, 3, moment.topic);
    assert.ok(moment.minutes <= 20 && moment.most > 0, moment.topic);
  }
});

test('every task for real is translated', () => {
  assertTranslated(moments.flatMap(({ name, need, steps, question, why, unit }) => [name, need, ...steps, question, why, unit].filter(Boolean)));
});

test('a planned task waits, and a result takes its place', () => {
  const storage = makeStorage();
  assert.equal(planTry('farming', storage).planned, true);
  assert.equal(lastResult(readTries(storage).farming), null);
  saveResult('farming', 4, 1, storage);
  saveResult('farming', 9, 2, storage);
  assert.equal(readTries(storage).farming.planned, false);
  assert.equal(lastResult(readTries(storage).farming), 9);
});

test('a result of zero is a result too', () => {
  const storage = makeStorage();
  saveResult('robotics', 0, 1, storage);
  assert.equal(lastResult(readTries(storage).robotics), 0);
});

test('only the newest results stay, and broken data never stops the page', () => {
  const storage = makeStorage();
  for (let i = 1; i <= 30; i++) saveResult('math', i, i, storage);
  assert.equal(readTries(storage).math.results.length, 20);
  assert.equal(lastResult(readTries(storage).math), 30);
  for (const broken of ['{', 'null', '[]', '{"math":null}', '{"math":{"results":"many"}}']) {
    assert.equal(lastResult(readTries(makeStorage(broken)).math), null);
  }
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.equal(saveResult('math', 3, 1, blocked).results.length, 1);
});

test('today shows a planned task first, then a new one, and a different one each day', () => {
  assert.equal(pickToday(moments, {}, 0).topic, moments[0].topic);
  assert.equal(pickToday(moments, {}, 1).topic, moments[1].topic);
  const done = { planned: false, results: [{ result: 1, time: 1 }] };
  assert.equal(pickToday(moments, { [moments[0].topic]: done }, 0).topic, moments[1].topic);
  assert.equal(pickToday(moments, { [moments[5].topic]: { planned: true, results: [] } }, 0).topic, moments[5].topic);
  const everythingDone = Object.fromEntries(topics.map(topic => [topic, done]));
  assert.equal(pickToday(moments, everythingDone, 2).topic, moments[2].topic);
});
