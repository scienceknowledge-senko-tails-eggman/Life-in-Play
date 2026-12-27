/*
 * World Atlas — Cards
 * What it does: Opens the big card with details, and draws markup safely into the page.
 * Branch: main
 * Connects to: ./atlas.html, ./atlas-stories.js, ./atlas.js, ./atlas-journey.js, ./atlas-prices.js
 */
import { SOURCES } from './atlas-stories.js';

export const byId = (id) => document.getElementById(id);

const card = byId('detail');
const beforeOpening = [];

// Only our own map drawings and translated texts belong here. What people type stays in its input.
export function drawContent(container, markup) {
  const range = document.createRange();
  range.selectNodeContents(container);
  const fragment = range.createContextualFragment(markup);
  for (const node of fragment.querySelectorAll('script, iframe, object, embed')) node.remove();
  container.replaceChildren(fragment);
}

/** Runs before a card opens, so the map and the years can wait behind it. */
export function whenCardOpens(action) {
  beforeOpening.push(action);
}

export function whenCardCloses(action) {
  card.addEventListener('close', action);
}

export function openCard(markup) {
  for (const action of beforeOpening) action();
  drawContent(byId('card-content'), markup);
  card.showModal();
  card.scrollTop = 0;
}

/** Shows something else in the same card, or opens it. */
export function changeCard(markup) {
  if (!card.open) {
    openCard(markup);
    return;
  }
  drawContent(byId('card-content'), markup);
  card.scrollTop = 0;
}

/** A link to a part of the AI Guide, like "steps". Pressing it closes the card (see atlas.js). */
export function guideLink(guidePart, words) {
  return `<a class="tool-button atlas-guide-link" href="#${guidePart}">${words}</a>`;
}

export function closeCard() {
  card.close();
}

export function sourceLink(source, words) {
  return `<a target="_blank" rel="noopener noreferrer" href="${SOURCES[source] || source}">${words}</a>`;
}
