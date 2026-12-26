/*
 * Explore — Learning record
 * What it does: Remembers known words, tricky words, finished activities and tradition stamps on this device.
 * Branch: main
 * Connects to: ./languages.js, ./religion.js, ./ai-record.js
 */
const STORAGE_KEY = 'one-step:languages-and-religion';

/**
 * Returns a function that changes a record and saves it.
 * It reads the saved record again first, so two tabs or windows never erase each other's progress.
 */
export function makeSaver({ record, storage, storageKey, read, pack = (value) => value }) {
  let canSave = true;
  return function saveChange(change) {
    if (canSave) Object.assign(record, read(storage));
    change();
    try {
      storage.setItem(storageKey, JSON.stringify(pack(record)));
    } catch {
      // The record still works until the page closes.
      canSave = false;
    }
  };
}

/* Reads one saved list per name. Damaged or old data becomes an empty record. */
export function readRecord(storage) {
  const record = { known: {}, tricky: {}, finished: {}, steps: {} };
  try {
    const saved = JSON.parse(storage.getItem(STORAGE_KEY)) || {};
    for (const part of Object.keys(record)) {
      for (const [name, list] of Object.entries(saved[part] || {})) {
        if (Array.isArray(list)) record[part][name] = list.filter((item) => typeof item === 'string');
      }
    }
  } catch {
    // Blocked or damaged storage starts an empty record.
  }
  return record;
}

export function makeLearningRecord(storage) {
  const record = readRecord(storage);
  const list = (part, name) => record[part][name] || [];

  const saveChange = makeSaver({ record, storage, storageKey: STORAGE_KEY, read: readRecord });
  function add(part, name, item) {
    if (list(part, name).includes(item)) return;
    record[part][name] = [...list(part, name), item];
  }
  function remove(part, name, item) {
    record[part][name] = list(part, name).filter((other) => other !== item);
  }

  return {
    knownWords: (language) => list('known', language),
    trickyWords: (language) => list('tricky', language),
    markKnown(language, word) {
      saveChange(() => {
        add('known', language, word);
        remove('tricky', language, word);
      });
    },
    markTricky(language, word) {
      saveChange(() => add('tricky', language, word));
    },
    finishedActivities: (language, wordSet) => list('finished', language + ':' + wordSet),
    finishActivity(language, wordSet, activity) {
      saveChange(() => add('finished', language + ':' + wordSet, activity));
    },
    finishedSteps: (tradition) => list('steps', tradition),
    finishStep(tradition, step) {
      saveChange(() => add('steps', tradition, step));
    },
  };
}

/* Some browsers throw an error just for asking about storage. Then everything is remembered until the page closes. */
export function deviceStorage() {
  try {
    return window.localStorage;
  } catch {
    const remembered = new Map();
    return { getItem: (name) => remembered.get(name) ?? null, setItem: (name, value) => remembered.set(name, value) };
  }
}
