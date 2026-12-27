/*
 * Daily life — Real tries
 * What it does: Remembers on this device which real tasks people plan to do and what happened. Nothing is sent anywhere.
 * Branch: main
 * Connects to: ./life.js, ./real-task.js, ./life-moments.json, tests/daily-life.test.mjs
 */
const STORAGE_KEY = 'lcpc:real-tries';
// Enough to see yourself get better, without filling the device.
const MOST_TRIES = 20;

const isResult = (item) => Number.isFinite(item?.result) && Number.isFinite(item?.time);

/** Reads what was saved. Broken or old data never stops the page. */
export function readTries(storage = globalThis.localStorage) {
  let saved;
  try { saved = JSON.parse(storage.getItem(STORAGE_KEY)); } catch { /* Private windows may block storage. */ }
  const tries = {};
  for (const [topic, item] of Object.entries(saved && typeof saved === 'object' ? saved : {})) {
    tries[topic] = {
      planned: item?.planned === true,
      results: Array.isArray(item?.results) ? item.results.filter(isResult).slice(-MOST_TRIES) : [],
    };
  }
  return tries;
}

function change(topic, update, storage) {
  const tries = readTries(storage);
  tries[topic] = update(tries[topic] || { planned: false, results: [] });
  try { storage.setItem(STORAGE_KEY, JSON.stringify(tries)); } catch { /* The page still shows it until people leave. */ }
  return tries[topic];
}

/** People want to do this task later. "My day" asks about it next time. */
export function planTry(topic, storage = globalThis.localStorage) {
  return change(topic, (item) => ({ ...item, planned: true }), storage);
}

export function saveResult(topic, result, time = Date.now(), storage = globalThis.localStorage) {
  return change(topic, (item) => ({ planned: false, results: [...item.results, { result, time }].slice(-MOST_TRIES) }), storage);
}

export const lastResult = (item) => item?.results.at(-1)?.result ?? null;

/** The task to show first: a planned one, then one nobody tried yet. Each day starts with a different one. */
export function pickToday(moments, tries, day) {
  const planned = moments.find(({ topic }) => tries[topic]?.planned);
  if (planned) return planned;
  const start = day % moments.length;
  const inOrder = [...moments.slice(start), ...moments.slice(0, start)];
  return inOrder.find(({ topic }) => !tries[topic]?.results.length) || inOrder[0];
}
