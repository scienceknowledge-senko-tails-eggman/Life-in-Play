/*
 * World Atlas — The map and the country facts
 * What it does: Shows the map, the facts of two countries next to each other, the years, and the country search.
 * Branch: main
 * Connects to: ./atlas.html, ./atlas-figures.json, ./atlas-stories.js, ./atlas-journey.js, ./atlas-prices.js, ./atlas-format.js
 */
import { byId, changeCard, closeCard, drawContent, guideLink, openCard, whenCardOpens } from './atlas-card.js';
import { formatFigure, shortFigure, sortByName } from './atlas-format.js';
import { journeyActions, startJourney } from './atlas-journey.js';
import { chooseFutureYear, priceActions, readAiUseWith, showOutlook } from './atlas-prices.js';
import { SCENES, TOPICS } from './atlas-stories.js';
import { localizeStatic, t } from './i18n.js';

async function loadFigures() {
  try {
    return await (await fetch(new URL('./atlas-figures.json', import.meta.url))).json();
  } catch (error) {
    byId('caption').textContent = t('The map could not load. Check your internet and open the page again.');
    throw error;
  }
}

const { figures, places } = await loadFigures();

const FIRST_YEAR = 2000;
const LAST_YEAR = 2026;
const LAST_FIGURE_YEAR = 2025;
const YEAR_LENGTH_MS = 1650;
const MOST_ZOOM = 5;
const MOST_RESULTS = 6;

// AI use has figures for four periods, not for every year.
const AI_USE = 2;
const AI_PERIODS = [t('Jan–Jun 25'), t('Jul–Dec 25'), t('Jan–Mar 26'), t('Apr–Jun 26')];

// The topics people can compare, as places in TOPICS.
const FACTS = [0, 2, 4, 5, 6, 8, 7, 9];

const world = byId('world');
const years = byId('years');
const picker = byId('picker');
const search = byId('search');

const chosen = ['Bahrain', 'United Arab Emirates'];
let slot = 0;
let zoom = 1;
let clock = null;
let recent = [];
let results = [];

/* Figures */

function figureFor(country, topic) {
  const series = figures[country][topic] || [];
  let position = Math.min(LAST_FIGURE_YEAR, years.value) - FIRST_YEAR;
  if (topic === AI_USE) position = { 2025: 1, 2026: 3 }[years.value] ?? -1;
  while (position >= 0 && series[position] == null) position--;
  if (position < 0) return { amount: null, date: '' };
  return { amount: series[position], date: topic === AI_USE ? AI_PERIODS[position] : FIRST_YEAR + position };
}

/** How long a bar is, compared with the bar of the other country. */
function barWidth(amount, other) {
  if (amount == null || other == null) return 0;
  return 100 * Math.abs(amount) / Math.max(Math.abs(amount), Math.abs(other), 0.0001);
}

// The mark, its shape and its colour always stand for the same country: here, on the map and on the names.
const countryMark = (index) => `<i class="country-mark" data-place="${index}"></i>`;
const countryBar = (index, width) => `<div class="fact-bar" data-place="${index}"><i style="width:${width}%"></i></div>`;

function drawFacts() {
  const row = (index) => `<div class="fact-row">${countryMark(index)}${countryBar(index, 0)}<b></b></div>`;
  drawContent(byId('facts'), FACTS.map((topic) => `<button type="button" class="fact" data-action="topic" data-argument="${topic}"><span class="fact-name"><strong>${t(TOPICS[topic].card)}</strong> <small></small></span>${row(0)}${row(1)}</button>`).join(''));
}

function showFacts() {
  byId('year').textContent = years.value;
  showChosen();
  for (const country of world.children) {
    country.classList.toggle('first-place', country.dataset.name === chosen[0]);
    country.classList.toggle('second-place', country.dataset.name === chosen[1]);
  }
  for (const fact of byId('facts').children) {
    const topic = Number(fact.dataset.argument);
    const found = chosen.map((country) => figureFor(country, topic));
    const dates = [...new Set(found.map(({ date }) => date).filter(Boolean))];
    fact.querySelector('small').textContent = dates.join(' / ');
    fact.querySelectorAll('.fact-row').forEach((row, index) => {
      const { amount } = found[index];
      row.querySelector('b').textContent = shortFigure(amount, topic);
      row.querySelector('.fact-bar i').style.width = `${barWidth(amount, found[1 - index].amount)}%`;
    });
    const spokenFacts = found.map(({ amount, date }, index) => `${t(chosen[index])} ${shortFigure(amount, topic)} ${date}`);
    fact.setAttribute('aria-label', `${t(TOPICS[topic].card)} · ${spokenFacts.join(' · ')}`);
  }
}

function explainTopic(number) {
  const topic = TOPICS[number];
  const scene = SCENES[topic.scene];
  const found = chosen.map((country) => figureFor(country, Number(number)));
  const bars = chosen.map((country, index) => {
    const { amount, date } = found[index];
    const width = barWidth(amount, found[1 - index].amount);
    return `<div class="split"><span>${countryMark(index)} ${t(country)} ${date}</span><b>${formatFigure(amount, Number(number))}</b></div>${countryBar(index, width)}`;
  });
  openCard(`<small>${t('COUNTRY DATA')}</small><h2>${t(topic.name)}</h2>${bars.join('')}<small>${t(topic.about)} ${t('Dates can differ. No bar means zero or a missing comparison.')}</small>
    <div class="note"><b>${t('Why income matters')}</b><p>${t(topic.why)}</p></div>
    <b>${t('Imagine this')} · ${t(scene.title)}</b><p>${t(scene.text)}</p><p>${scene.income.map((words) => t(words)).join(' ')}</p>
    <b>${t('Different needs')}</b><p>${scene.needs.map((words) => t(words)).join(' ')}</p>
    ${Number(number) === AI_USE ? guideLink('steps', t('Try AI yourself: My steps')) : ''}`);
}

function explainBanks() {
  openCard(`<h2>${t('How money crosses borders')}</h2>
    <p><b>${t('Today')}</b> ${t('Your bank may use other banks to reach a bank abroad. Swift carries instructions. Banks move the money.')}</p>
    <p><b>${t('Another path')}</b> ${t('Hong Kong and mainland China linked fast payment systems. Europe and India are working on a similar link.')}</p>
    <p><b>${t('What changes?')}</b> ${t('Fewer steps could mean less waiting. Countries can keep their own currencies. Neither East nor West has just one system.')}</p>
    <p>${t('A faster transfer helps families share income. It cannot decide who gets paid.')}</p>`);
}

function explainGold() {
  openCard(`<h2>${t('Why keep gold?')}</h2>
    <p>${t('Central banks can hold foreign money and gold together. Gold spreads risk, but its value can fall.')}</p>
    <p>${t('Buying gold does not mean the country promises to exchange its money for gold.')}</p>
    <b>${t('At home')}</b><p>${t('Your monthly payment still needs a budget and a way to reach you.')}</p>`);
}

/* The map */

function resizeMap(size) {
  const pan = byId('pan');
  // Keep the middle of the view in the middle.
  const middleX = (pan.scrollLeft + pan.clientWidth / 2) / pan.scrollWidth;
  const middleY = (pan.scrollTop + pan.clientHeight / 2) / pan.scrollHeight;
  zoom = Math.min(MOST_ZOOM, Math.max(1, size));
  world.style.width = `${zoom * 100}%`;
  world.style.height = `${zoom * 100}%`;
  world.style.minWidth = '0px';
  pan.scrollLeft = middleX * pan.scrollWidth - pan.clientWidth / 2;
  pan.scrollTop = middleY * pan.scrollHeight - pan.clientHeight / 2;
}

function showChosen() {
  chosen.forEach((country, index) => {
    const button = byId('place-' + index);
    const label = `${index ? t('Compare with') : t('Main country')} · ${t(country)}`;
    drawContent(button, countryMark(index) + `<span>${t(country)}</span>`);
    button.title = label;
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-pressed', index === slot);
  });
  byId('what-if').textContent = t('{place} · What if?', { place: t(chosen[slot]) });
  byId('hint').textContent = slot ? t('Tap map for second place') : t('Tap map for first place');
}

function selectCountry(name) {
  if (!Object.hasOwn(figures, name)) return;
  // Choosing the other country again swaps the two.
  if (name === chosen[1 - slot]) chosen.reverse();
  else chosen[slot] = name;
  showFacts();
  recent = [name, ...recent.filter((country) => country !== name)].slice(0, MOST_RESULTS);
  if (picker.open) picker.close();
}

function chooseSlot(index) {
  slot = index;
  showFacts();
}

function connectMap() {
  for (const country of world.children) {
    const { name } = country.dataset;
    if (!name) continue;
    // A few places are on the map but have no figures.
    figures[name] ||= [];
    country.dataset.ok = '1';
    country.onclick = () => selectCountry(name);
    country.onpointerenter = () => {
      byId('hint').textContent = `${t(name)} · ${t('AI')} ${formatFigure(figures[name][AI_USE]?.[3], AI_USE)}`;
    };
    country.onpointerleave = showChosen;
  }
  chosen.forEach((_, index) => {
    byId('place-' + index).onclick = () => chooseSlot(index);
  });
  byId('plus').onclick = () => resizeMap(zoom + 1);
  byId('minus').onclick = () => resizeMap(zoom - 1);
  byId('fit').onclick = () => {
    resizeMap(1);
    byId('pan').scrollTo(0, 0);
  };
}

/* The country search */

const OTHER_NAMES = {
  'United Arab Emirates': 'uae emirates', 'United States': 'usa america us', 'United Kingdom': 'uk britain england', 'Saudi Arabia': 'ksa',
  'South Korea': 'korea', Turkey: 'turkiye', 'Ivory Coast': 'cote divoire', 'DR Congo': 'democratic republic of congo',
};
const QUICK_PICKS = ['Bahrain', 'United Arab Emirates', 'Saudi Arabia', 'United Kingdom', 'Japan', 'United States'];
const NO_MATCH = 4;

/** Leaves out accents, spaces and signs, so "Cote d Ivoire" finds "Côte d’Ivoire". */
function plainLetters(words) {
  // First accents and Arabic vowel marks, then everything that is not a letter, a number or a vowel sign.
  return words.normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0655]/g, '').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu, '');
}

/** 0 is the best match. */
function matchRank(name, typed) {
  const names = [plainLetters(name), plainLetters(t(name))];
  const others = (OTHER_NAMES[name] || '').split(' ').filter(Boolean);
  if (names.includes(typed) || others.includes(typed)) return 0;
  if (names.some((words) => words.startsWith(typed))) return 1;
  if (others.some((words) => words.startsWith(typed))) return 2;
  return names.some((words) => words.includes(typed)) ? 3 : NO_MATCH;
}

function matchLabel(typed) {
  if (!results.length) return t('No match. Try a shorter name.');
  return typed ? t('Choose a place') : t('Quick picks');
}

function countryButton(words, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = words;
  button.onclick = action;
  return button;
}

function findCountries() {
  const typed = plainLetters(search.value);
  results = [...new Set([...recent, ...QUICK_PICKS])];
  if (typed) {
    results = sortByName(Object.keys(figures)).filter((name) => matchRank(name, typed) < NO_MATCH)
      .sort((first, second) => matchRank(first, typed) - matchRank(second, typed));
  }
  results = results.slice(0, MOST_RESULTS);
  byId('match-label').textContent = matchLabel(typed);
  byId('matches').replaceChildren(...results.map((name) => countryButton(t(name), () => selectCountry(name))));
}

function drawSlots() {
  byId('targets').replaceChildren(...chosen.map((country, index) => {
    const button = countryButton(`${index ? t('Second') : t('First')} · ${t(country)}`, () => {
      chooseSlot(index);
      drawSlots();
      search.focus();
    });
    button.setAttribute('aria-pressed', index === slot);
    return button;
  }));
}

function connectSearch() {
  byId('find').onclick = () => {
    stopYears();
    search.value = '';
    drawSlots();
    findCountries();
    picker.showModal();
    search.focus();
  };
  search.oninput = findCountries;
  search.onkeydown = (event) => {
    if (!results.length || !['Enter', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Enter') selectCountry(results[0]);
    else byId('matches').firstChild.focus();
  };
}

/* The years */

function stopYears() {
  clearInterval(clock);
  clock = null;
  byId('play-years').textContent = `▶ ${t('Years')}`;
}

function playYears() {
  if (clock) {
    stopYears();
    return;
  }
  if (Number(years.value) === LAST_YEAR) years.value = FIRST_YEAR;
  showFacts();
  byId('play-years').textContent = `Ⅱ ${t('Pause')}`;
  clock = setInterval(() => {
    years.value = Number(years.value) + 1;
    showFacts();
    if (Number(years.value) === LAST_YEAR) stopYears();
  }, YEAR_LENGTH_MS);
}

function connectYears() {
  years.oninput = () => {
    stopYears();
    showFacts();
  };
  byId('play-years').onclick = playYears;
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopYears(); });
  whenCardOpens(stopYears);
}

/* Every button with data-action in the page and in the cards runs one of these. */
const actions = {
  ...journeyActions,
  ...priceActions,
  guide() {
    stopYears();
    byId('info').showModal();
  },
  closeGuide: () => byId('info').close(),
  closePicker: () => picker.close(),
  closeCard,
  countryOutlook: () => showOutlook(chosen[slot]),
  planetReport: (number) => changeCard(byId('report' + number).innerHTML),
  topic: explainTopic,
  banks: explainBanks,
  gold: explainGold,
};

document.addEventListener('click', (event) => {
  const { action, argument } = event.target.closest('button')?.dataset || {};
  if (action) actions[action](argument);
  // A link in the card leads to the AI Guide on this page, so the card makes room.
  if (event.target.closest('#detail a[href^="#"]')) closeCard();
});
document.addEventListener('input', (event) => {
  if (event.target.id === 'projection') chooseFutureYear(Number(event.target.value));
});

// i18n.js translates the page itself. The reports wait in templates, which it does not look into.
for (const report of document.querySelectorAll('template')) localizeStatic(report.content);
readAiUseWith((country) => figures[country]?.[AI_USE]?.[3] ?? null);
drawFacts();
connectMap();
connectSearch();
connectYears();
showFacts();
startJourney(places);
