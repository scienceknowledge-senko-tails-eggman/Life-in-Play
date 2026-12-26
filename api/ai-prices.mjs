/*
 * Explore — Automatic AI prices address
 * What it does: Checks the prices of the AI Guide about once a day, so nobody has to update them by hand.
 * Branch: main
 * Connects to: ./_ai-prices.mjs, site/explore/ai-tools.json, site/explore/ai-live.js, vercel.json
 */
import { readFile } from 'node:fs/promises';
import { newestBrain, priceState } from './_ai-prices.mjs';

const PRICE_LIST = 'https://openrouter.ai/api/v1/models';
const UPSTREAM_TIMEOUT_MS = 12_000;
const DAY_SECONDS = 24 * 60 * 60;
const HOUR_SECONDS = 60 * 60;
const MONTH_SECONDS = 30 * DAY_SECONDS;
let remembered = null;

// Some companies show their prices more clearly on a second official page.
const priceAddress = (tool) => tool.watchedLink || tool.link;

async function readPage(address) {
  try {
    const response = await fetch(address, {
      // Pages in other languages can show other prices.
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PriceCheck/1.0)', 'Accept-Language': 'en-US' },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    return response.ok ? await response.text() : '';
  } catch {
    return '';
  }
}

async function readModels() {
  try {
    const { data } = JSON.parse(await readPage(PRICE_LIST));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function checkPrices() {
  const facts = JSON.parse(await readFile(new URL('../site/explore/ai-tools.json', import.meta.url), 'utf8'));
  const watchedTools = facts.tools.filter((tool) => tool.watched);
  // Two tools can share one price page, so each page is read only once.
  const addresses = [...new Set(watchedTools.map(priceAddress))];
  const [models, ...pages] = await Promise.all([readModels(), ...addresses.map(readPage)]);
  const pageAt = new Map(addresses.map((address, position) => [address, pages[position]]));

  const brains = facts.cloudBrains.filter((brain) => brain.line)
    .map((brain) => [brain.line, newestBrain(brain.line, models)]).filter(([, found]) => found);
  const plans = watchedTools.map((tool) => [tool.id, priceState(pageAt.get(priceAddress(tool)), tool.watched)])
    .filter(([, state]) => state !== 'unread');
  return { checked: new Date().toISOString().slice(0, 10), brains: Object.fromEntries(brains), plans: Object.fromEntries(plans) };
}

/** Remembers the answer. A failed check is tried again after an hour, a good one after a day. */
async function currentPrices() {
  if (remembered && Date.now() < remembered.expiresAt) return remembered;
  const prices = await checkPrices();
  const isComplete = Object.keys(prices.brains).length > 0 && Object.keys(prices.plans).length > 0;
  const seconds = isComplete ? DAY_SECONDS : HOUR_SECONDS;
  remembered = { prices, seconds, expiresAt: Date.now() + seconds * 1000 };
  return remembered;
}

export async function GET(request) {
  // Extra words in the address would skip the saved answer and make the server read every page again.
  if (new URL(request.url).search) {
    return Response.json({ error: 'This address takes no options.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  }
  const { prices, seconds } = await currentPrices();
  return Response.json(prices, {
    headers: {
      // Visitors get the saved answer at once. When it is old, the next check runs behind it.
      'Cache-Control': `public, s-maxage=${seconds}, stale-while-revalidate=${MONTH_SECONDS}`,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
