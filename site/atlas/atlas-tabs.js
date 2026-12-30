/*
 * World Atlas & AI — Tabs
 * What it does: Switches between the world map and the five parts of the AI Guide, and can keep the map open beside a part.
 * Branch: main
 * Connects to: ./atlas.html, ../shared/thing-tabs.js, ./atlas-journey.js, ../explore/ai-guide.js, ../explore/ai-parts.js
 *
 * A link like "#layers=brain" opens a tab and one part of it, so the map and the guide can point to each other.
 */
import { t } from './i18n.js';

const MAP = 'map';
const SPACE_UNDER_TABS = 12;

const tabs = [...document.querySelectorAll('[data-tab]')];
// The tabs of Daily life open the map or the guide. This row only holds the parts of the guide.
const panels = new Map([
  [MAP, document.getElementById('panel-map')],
  ...tabs.map((tab) => [tab.dataset.tab, document.getElementById(tab.getAttribute('aria-controls'))]),
]);
const tabRow = document.querySelector('.atlas-tabs');
const guideTabs = tabRow.querySelector('[role="tablist"]');
const guidePanels = document.getElementById('guide-panels');
const besideButton = document.getElementById('map-beside');
// The map and a part of the guide need about this much room together.
const hasRoomForBoth = matchMedia('(min-width: 1040px)');

const partOpeners = new Map();
const tabListeners = [];
let openName = MAP;
let lastGuideTab = 'layers';
let wantsMapBeside = false;
// A part that people asked for before its tab had finished loading.
let waitingPart = null;

export const guidePanel = (name) => panels.get(name);
export const openTabName = () => openName;

export const mapIsBeside = () => wantsMapBeside && hasRoomForBoth.matches && openName !== MAP;

export function whenTabChanges(listener) {
  tabListeners.push(listener);
}

function showTab(name) {
  openName = name;
  if (name !== MAP) lastGuideTab = name;
  const isBeside = mapIsBeside();
  for (const [key, panel] of panels) panel.hidden = key !== name && !(key === MAP && isBeside);
  for (const tab of tabs) {
    const isOpen = tab.dataset.tab === name;
    tab.setAttribute('aria-selected', String(isOpen));
    tab.tabIndex = isOpen ? 0 : -1;
  }
  guidePanels.hidden = name === MAP;
  guideTabs.hidden = name === MAP;
  tabRow.hidden = name === MAP && !hasRoomForBoth.matches;
  guidePanels.parentElement.toggleAttribute('data-map-beside', isBeside);
  besideButton.hidden = !hasRoomForBoth.matches;
  besideButton.setAttribute('aria-pressed', String(isBeside));
  besideButton.textContent = isBeside ? t('Close the map') : t('Map and guide together');
  for (const listener of tabListeners) listener();
}

/** Writes the open tab in the address, so a reload or the space comes back to the same tab. */
function noteTab() {
  const hash = '#' + openName;
  if (location.hash !== hash) location.replace(hash);
}

/** The tabs stay at the top while people scroll. A new tab starts at its beginning. */
function scrollToStart() {
  const hiddenPart = guidePanels.parentElement.getBoundingClientRect().top - Math.max(0, tabRow.getBoundingClientRect().bottom);
  if (hiddenPart < 0) scrollBy(0, hiddenPart - SPACE_UNDER_TABS);
}

export function openTab(name) {
  showTab(name);
  noteTab();
  scrollToStart();
}

/** Tells this file how to open one part of a tab. It runs at once when people already asked for a part. */
export function whenPartOpens(name, openPart) {
  partOpeners.set(name, openPart);
  if (waitingPart?.name !== name) return;
  openPart(waitingPart.part);
  waitingPart = null;
}

function followHash() {
  const [name, part = ''] = location.hash.slice(1).split('=');
  if (!panels.has(name)) return;
  const isNew = name !== openName;
  // Beside the guide, the map is on the screen already, so the open part of the guide can stay.
  if (name !== MAP || !mapIsBeside()) showTab(name);
  if (isNew) scrollToStart();
  if (!part) return;
  if (partOpeners.has(name)) partOpeners.get(name)(part);
  else waitingPart = { name, part };
  // Without the part in the address, pressing the same link again works too.
  noteTab();
}

/* The arrow keys move between tabs. In Arabic, the next tab is on the left. */
function moveBetweenTabs(event) {
  const isRightToLeft = document.documentElement.dir === 'rtl';
  const directions = { ArrowRight: isRightToLeft ? -1 : 1, ArrowLeft: isRightToLeft ? 1 : -1 };
  const direction = directions[event.key];
  if (!direction) return;
  event.preventDefault();
  const tab = tabs[(tabs.indexOf(event.currentTarget) + direction + tabs.length) % tabs.length];
  openTab(tab.dataset.tab);
  tab.focus();
}

function toggleMapBeside() {
  wantsMapBeside = !mapIsBeside();
  openTab(openName === MAP ? lastGuideTab : openName);
}

for (const tab of tabs) {
  tab.addEventListener('click', () => openTab(tab.dataset.tab));
  tab.addEventListener('keydown', moveBetweenTabs);
}
besideButton.addEventListener('click', toggleMapBeside);
hasRoomForBoth.addEventListener('change', () => showTab(openName));
window.addEventListener('hashchange', followHash);
showTab(MAP);
followHash();
