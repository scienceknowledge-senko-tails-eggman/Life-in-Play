/*
 * Explore — Rules for the automatic AI prices
 * What it does: Finds the newest version of each AI brain in a public price list, and checks if a known price is still on an official page.
 * Branch: main
 * Connects to: ./ai-prices.mjs, site/explore/ai-tools.json
 */
const TOKENS_PER_MILLION = 1_000_000;
const CENTS_PER_DOLLAR = 100;
const LONGEST_NAME = 40;

const escapeForPattern = (text) => text.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

/** In "openai/gpt-*-sol", the star stands for a version number, like 6.2. Special versions like "-pro" do not fit. */
function linePattern(line) {
  return new RegExp('^' + line.split('*').map(escapeForPattern).join(String.raw`\d[\d.-]*`) + '$');
}

const pricePerMillion = (price) => Math.round(Number(price) * TOKENS_PER_MILLION * CENTS_PER_DOLLAR) / CENTS_PER_DOLLAR;

/** The newest brain of this line with its price in dollars, or nothing when the list has no usable answer. */
export function newestBrain(line, models) {
  const pattern = linePattern(line);
  const [newest] = models.filter((model) => pattern.test(model.id)).sort((left, right) => right.created - left.created);
  if (!newest) return null;
  // The list writes "Anthropic: Claude Opus 5.6". The page already shows the company.
  const name = String(newest.name).split(': ').at(-1).trim();
  const read = pricePerMillion(newest.pricing?.prompt);
  const write = pricePerMillion(newest.pricing?.completion);
  const isUsable = name && name.length <= LONGEST_NAME && read > 0 && write > 0;
  return isUsable ? { name, read, write } : null;
}

// A dollar sign that people can see. Page code like "$20" (with a quote in front) is not a price.
// Some pages put an empty comment between the sign and the number.
const VISIBLE_DOLLAR = String.raw`(?<!["'\\\w])\$(?:<!-- -->)?\s?`;
const ANY_PRICE = new RegExp(VISIBLE_DOLLAR + String.raw`\d`);

export function showsPrice(page, price) {
  // $20 must not be found inside $200, $20.50 or $20k.
  return new RegExp(VISIBLE_DOLLAR + escapeForPattern(String(price)) + String.raw`(?!\w|[.,]\d)`).test(page);
}

/** "seen": every known price is still there. "changed": the page has prices, but not these. "unread": nobody can tell. */
export function priceState(page, watched) {
  if (!ANY_PRICE.test(page)) return 'unread';
  return watched.every((price) => showsPrice(page, price)) ? 'seen' : 'changed';
}
