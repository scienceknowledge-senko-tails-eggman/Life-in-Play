/*
 * Explore — AI Guide record
 * What it does: Remembers ticked tasks, the place where someone paused, their notes and their costs. Only on this device.
 * Branch: main
 * Connects to: ./ai-steps.js, ./ai-costs.js, ./learning-record.js
 */
import { makeSaver } from './learning-record.js';

const STORAGE_KEY = 'one-step:ai-guide';
const LONGEST_NAME = 60;
const HIGHEST_PRICE = 100_000;

const isPrice = (price) => Number.isFinite(price) && price >= 0 && price <= HIGHEST_PRICE;
const isSameCost = (first, second) => ['name', 'price', 'tool'].every((part) => first[part] === second[part]);
const isCost = (cost) => typeof cost?.name === 'string' && isPrice(cost.price);

/** Damaged or old data becomes an empty record. */
export function readAiRecord(storage) {
  let saved = {};
  try {
    saved = JSON.parse(storage.getItem(STORAGE_KEY)) || {};
  } catch {
    // Blocked or damaged storage starts an empty record.
  }
  return {
    ticks: new Set(Array.isArray(saved.ticks) ? saved.ticks.filter((tick) => typeof tick === 'string') : []),
    plan: typeof saved.plan === 'string' ? saved.plan : '',
    // One note for each plan.
    notes: Object.fromEntries(Object.entries(saved.notes || {}).filter(([, note]) => typeof note === 'string')),
    costs: Array.isArray(saved.costs) ? saved.costs.filter(isCost) : [],
    limit: isPrice(saved.limit) ? saved.limit : 0,
  };
}

export function makeAiRecord(storage) {
  const record = readAiRecord(storage);
  const saveChange = makeSaver({
    record, storage, storageKey: STORAGE_KEY, read: readAiRecord,
    pack: (value) => ({ ...value, ticks: [...value.ticks] }),
  });

  return {
    record,
    tick(name, isOn) {
      saveChange(() => {
        if (isOn) record.ticks.add(name);
        else record.ticks.delete(name);
      });
    },
    openPlan(id) {
      saveChange(() => { record.plan = id; });
    },
    restartPlan(id) {
      saveChange(() => {
        for (const tick of record.ticks) if (tick.startsWith(id + ':')) record.ticks.delete(tick);
        delete record.notes[id];
      });
    },
    writeNote(id, note) {
      saveChange(() => { record.notes[id] = note; });
    },
    addCost({ name, price, tool = '' }) {
      const cost = { name: name.trim().slice(0, LONGEST_NAME), price, tool };
      if (!cost.name || !isCost(cost)) return false;
      saveChange(() => record.costs.push(cost));
      return true;
    },
    removeCost(cost) {
      saveChange(() => {
        const position = record.costs.findIndex((other) => isSameCost(other, cost));
        if (position !== -1) record.costs.splice(position, 1);
      });
    },
    setLimit(limit) {
      saveChange(() => { record.limit = isPrice(limit) ? limit : 0; });
    },
  };
}
