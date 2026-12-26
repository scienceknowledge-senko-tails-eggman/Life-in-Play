/*
 * Explore — AI Guide
 * What it does: Opens the five tabs of the AI Guide, and shows the button that brings people back to where they paused.
 * Branch: main
 * Connects to: ai.html, ./ai-layers.js, ./ai-compare.js, ./ai-settings.js, ./ai-steps.js, ./ai-costs.js, ./ai-live.js, ./ai-tools.json, ./ai-lessons.json
 */
import { t } from './i18n.js';
import { makeButton, makeElement } from './page-parts.js';
import { deviceStorage } from './learning-record.js';
import { makeAiRecord } from './ai-record.js';
import { doneSteps, minutesLeft, nextStep, pricesAreOld } from './ai-facts.js';
import { addLivePrices, loadLivePrices } from './ai-live.js';
import { longDate } from './ai-parts.js';
import { showLayers } from './ai-layers.js';
import { makeCompare } from './ai-compare.js';
import { showSettings } from './ai-settings.js';
import { makeSteps } from './ai-steps.js';
import { showCosts } from './ai-costs.js';

const tabs = [...document.querySelectorAll('[data-ai-tab]')];
const panels = new Map(tabs.map((tab) => [tab.dataset.aiTab, document.getElementById(tab.getAttribute('aria-controls'))]));
const resume = document.getElementById('ai-resume');
const [FIRST_TAB] = panels.keys();
// Filled in when the guide has loaded. Until then there is nothing to go back to.
let refreshResume = () => {};

function showTab(name) {
  for (const [key, panel] of panels) panel.hidden = key !== name;
  for (const tab of tabs) {
    const isOpen = tab.dataset.aiTab === name;
    tab.setAttribute('aria-selected', String(isOpen));
    tab.tabIndex = isOpen ? 0 : -1;
  }
  refreshResume();
}

function openTab(name) {
  history.replaceState(null, '', '#' + name);
  showTab(name);
}

function followHash() {
  const name = location.hash.slice(1);
  if (panels.has(name)) showTab(name);
}

/* The arrow keys move between tabs. In Arabic, the next tab is on the left. */
function moveBetweenTabs(event) {
  const isRightToLeft = document.documentElement.dir === 'rtl';
  const directions = { ArrowRight: isRightToLeft ? -1 : 1, ArrowLeft: isRightToLeft ? 1 : -1 };
  const direction = directions[event.key];
  if (!direction) return;
  event.preventDefault();
  const tab = tabs[(tabs.indexOf(event.currentTarget) + direction + tabs.length) % tabs.length];
  openTab(tab.dataset.aiTab);
  tab.focus();
}

async function loadJson(address) {
  const response = await fetch(address);
  if (!response.ok) throw new Error(address);
  return response.json();
}

function showResume(steps, record) {
  const plan = steps.pausedPlan();
  // Inside a step, the page already says the same.
  resume.hidden = !plan || (steps.isInsideStep() && !panels.get('steps').hidden);
  if (!plan) return;
  const position = nextStep(plan, record.ticks);
  const words = makeElement('div');
  words.append(makeElement('strong', t('You are here: {plan}', { plan: t(plan.name) })),
    makeElement('span', t('Step {number} of {all}: {step}', { number: position + 1, all: plan.steps.length, step: t(plan.steps[position].name) })),
    makeElement('span', t('{done} finished · {number} min left', { done: doneSteps(plan, record.ticks), number: minutesLeft(plan, record.ticks) })));
  const note = record.notes[plan.id];
  if (note) words.append(makeElement('q', note));
  resume.replaceChildren(words, makeButton(t('Continue'), () => {
    openTab('steps');
    steps.openPlan(plan);
  }, 'primary'));
}

function showCheckedDate({ checked, liveChecked }) {
  const date = longDate(liveChecked || checked);
  const words = [liveChecked ? t('This page checks prices by itself. Last check: {date}.', { date }) : t('Prices checked on {date}.', { date }),
    t('Prices are in US dollars without tax, and can differ in your country.'),
    t('An AI (Claude, by Anthropic) helped to write this guide. No company paid for a place in it.')];
  if (!liveChecked && pricesAreOld(checked, Date.now())) words.unshift(t('⚠ These prices may be old. Please check them on the official page.'));
  document.getElementById('ai-checked').textContent = words.join(' ');
}

async function start() {
  const [savedFacts, lessons, live] = await Promise.all([loadJson('./ai-tools.json'), loadJson('./ai-lessons.json'), loadLivePrices()]);
  const facts = addLivePrices(savedFacts, live);
  const memory = makeAiRecord(deviceStorage());
  const compare = makeCompare(panels.get('compare'), { lessons, facts });
  function openCompare(change) {
    openTab('compare');
    compare.open(change);
  }
  const steps = makeSteps(panels.get('steps'), { lessons, memory, onChange: () => refreshResume() });
  refreshResume = () => showResume(steps, memory.record);
  steps.showPlans();
  showLayers(panels.get('layers'), { lessons, facts, openCompare, openTab });
  showSettings(panels.get('settings'), { lessons });
  showCosts(panels.get('costs'), { facts, memory });
  showCheckedDate(facts);
}

for (const tab of tabs) {
  tab.addEventListener('click', () => openTab(tab.dataset.aiTab));
  tab.addEventListener('keydown', moveBetweenTabs);
}
window.addEventListener('hashchange', followHash);
showTab(FIRST_TAB);
followHash();
start().catch(() => {
  // Any tab can be open, so each one says it.
  for (const panel of panels.values()) {
    panel.replaceChildren(makeElement('p', t('The guide could not load. Check your internet and open the page again.')));
  }
});
