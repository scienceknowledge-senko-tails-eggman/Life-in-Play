import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import fields from '../site/home/life-fields.json' with { type: 'json' };

const lessons = JSON.parse(readFileSync('site/explore/lessons.json', 'utf8'));

test('each part of lunch points to a real lesson and Workshop starting point', () => {
  assert.equal(new Set(fields.map(field => field.name)).size, 9);
  for (const field of fields) {
    const lesson = lessons.find(item => item.id === field.topic);
    assert.equal(lesson?.title, field.title, field.name);
    assert.ok(existsSync('site/explore/cover-' + field.topic + '.webp'));
  }
});

test('every field, story and lesson title has all six translations', () => {
  for (const language of ['ar', 'es', 'fr', 'hi', 'pt', 'zh']) {
    const words = JSON.parse(readFileSync('prototype/i18n/' + language + '.json', 'utf8'));
    for (const { name, story, title } of fields) {
      for (const text of [name, story, title]) assert.ok(words[text]?.trim(), language + ' ' + text);
    }
  }
});
