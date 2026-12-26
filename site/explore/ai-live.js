/*
 * Explore — AI Guide, automatic prices
 * What it does: Puts the newest automatic prices into the AI facts. Without internet or an answer, the saved facts stay.
 * Branch: main
 * Connects to: ./ai-guide.js, ./ai-tools.json, api/ai-prices.mjs
 */
const LONGEST_WAIT = 2000;
const PLAN_STATES = new Set(['seen', 'changed']);
// A day, like 2026-12-26.
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isPrice = (price) => Number.isFinite(price) && price > 0;
const isBrain = (brain) => typeof brain?.name === 'string' && isPrice(brain.read) && isPrice(brain.write);

/** The newest automatic prices, or nothing when they are late or missing. The page never waits long for them. */
export async function loadLivePrices() {
  try {
    const response = await fetch('./usage/ai-prices', { signal: AbortSignal.timeout(LONGEST_WAIT) });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

/** Returns new facts. Each brain and tool gets `live: true` or a `state` when a computer checked it. */
export function addLivePrices(facts, live) {
  if (!DAY_PATTERN.test(live?.checked)) return facts;
  const newNames = new Map();
  const cloudBrains = facts.cloudBrains.map((brain) => {
    const newest = live.brains?.[brain.line];
    if (!isBrain(newest)) return brain;
    newNames.set(brain.name, newest.name);
    return { ...brain, name: newest.name, read: newest.read, write: newest.write, live: true };
  });
  const tools = facts.tools.map((tool) => {
    const state = live.plans?.[tool.id];
    return PLAN_STATES.has(state) ? { ...tool, state } : tool;
  });
  const families = facts.families.map((family) => ({ ...family, brain: newNames.get(family.brain) || family.brain }));
  return { ...facts, cloudBrains, tools, families, liveChecked: live.checked };
}
