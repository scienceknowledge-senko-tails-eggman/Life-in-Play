/*
 * Art Quest — Record
 * What it does: Remembers which kinds of art are in the game, the drawing on the flag, and what people tried for real. Only on this device.
 * Branch: main
 * Connects to: ./art.js, ./learning-record.js
 */
import { makeSaver } from './learning-record.js';

const STORAGE_KEY = 'lcpc:art-quest';
const BIGGEST_DRAWING = 200_000;
// Only a small picture that this page made itself.
const PICTURE = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;

const names = (list) => (Array.isArray(list) ? list.filter((name) => typeof name === 'string') : []);
const isDrawing = (text) => typeof text === 'string' && text.length < BIGGEST_DRAWING && PICTURE.test(text);

/** Damaged or old data becomes an empty record. */
export function readArtRecord(storage) {
  let saved = {};
  try {
    saved = JSON.parse(storage.getItem(STORAGE_KEY)) || {};
  } catch {
    // Blocked or damaged storage starts an empty record.
  }
  return { inGame: new Set(names(saved.inGame)), done: new Set(names(saved.done)), drawing: isDrawing(saved.drawing) ? saved.drawing : '' };
}

export function makeArtRecord(storage) {
  const record = readArtRecord(storage);
  const saveChange = makeSaver({
    record, storage, storageKey: STORAGE_KEY, read: readArtRecord,
    pack: ({ inGame, done, drawing }) => ({ inGame: [...inGame], done: [...done], drawing }),
  });
  const mark = (list, name, isOn) => saveChange(() => {
    if (isOn) record[list].add(name);
    else record[list].delete(name);
  });
  return {
    record,
    putInGame: (art, isOn) => mark('inGame', art, isOn),
    putAllInGame: (arts) => saveChange(() => { record.inGame = new Set(arts); }),
    markDone: (task, isDone) => mark('done', task, isDone),
    keepDrawing: (drawing) => saveChange(() => { record.drawing = isDrawing(drawing) ? drawing : ''; }),
  };
}
