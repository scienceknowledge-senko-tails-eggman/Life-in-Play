/*
 * Art Quest — One kind of art
 * What it does: Shows one kind of art in four small steps: play with it, tell things apart, see all kinds, and do it for real.
 * Branch: main
 * Connects to: ./art.js, ./art-try.js, ./art-pad.js, ./art-record.js, ./art-levels.json
 */
import { t } from './i18n.js';
import { makePad } from './art-pad.js';
import { makeTry } from './art-try.js';
import { choiceRow, makeButton, makeElement, makePicture } from './page-parts.js';

export const STEPS = [
  { id: 'play', picture: '🎮', name: 'Play with it' },
  { id: 'compare', picture: '⚖️', name: 'What is the difference?' },
  { id: 'kinds', picture: '🗂️', name: 'All kinds' },
  { id: 'real', picture: '✋', name: 'Do it for real' },
];
const WAYS = [['✋', 'By hand'], ['💻', 'On a computer'], ['🎮', 'In a game']];
const REAL_TASKS = [['hand', '✋', 'By hand'], ['computer', '💻', 'On a computer']];

function nameAndMeaning(name, meaning, picture) {
  const card = makeElement('div', undefined, 'art-card');
  const words = makeElement('div');
  words.append(makeElement('strong', t(name)), makeElement('span', t(meaning)));
  if (picture) card.append(makePicture(picture, 'art-card-picture'));
  card.append(words);
  return card;
}

/* ---------- Step 1: play ---------- */
function playStep(level, { memory, openGame }) {
  const node = makeElement('div');
  const experiment = level.id === 'start' ? makePad(level.try.choices) : makeTry(level);
  const isIn = () => memory.record.inGame.has(level.id);
  const status = makeElement('p', undefined, 'art-status');
  status.setAttribute('aria-live', 'polite');
  const addButton = makeButton('', () => {
    if (experiment.picture && !isIn()) memory.keepDrawing(experiment.picture());
    memory.putInGame(level.id, !isIn());
    showButton();
    status.textContent = t(isIn() ? 'Now it is in your game.' : 'It is out of your game again.');
  }, 'game-button is-main');
  function showButton() {
    addButton.textContent = t(isIn() ? '− Take it out of my game' : '＋ Put it in my game');
  }
  showButton();
  const adds = makeElement('div', undefined, 'art-adds');
  const words = makeElement('p');
  words.append(makeElement('strong', t('In your game:')), ' ', t(level.adds));
  adds.append(words, addButton, makeButton(t('🎮 See my game'), openGame, 'game-button'), status);
  node.append(makeElement('p', t(level.try.hint), 'art-hint'), experiment.node, adds);
  return { node, stop: experiment.stop };
}

/* ---------- Step 2: tell things apart ---------- */
function compareStep(level) {
  const node = makeElement('div');
  const ways = makeElement('section', undefined, 'art-question');
  const wayCards = makeElement('div', undefined, 'art-cards');
  wayCards.append(...WAYS.map(([picture, name], i) => nameAndMeaning(name, level.ways[i], picture)));
  ways.append(makeElement('h2', t('Where does it happen?')), wayCards);
  node.append(ways);
  for (const { question, items, tip } of level.compare) {
    const section = makeElement('section', undefined, 'art-question');
    const cards = makeElement('div', undefined, 'art-cards');
    cards.append(...items.map(([name, meaning]) => nameAndMeaning(name, meaning)));
    const hint = makeElement('p', undefined, 'art-tip');
    hint.append(makePicture('💡', 'art-tip-picture'), makeElement('span', t(tip)));
    section.append(makeElement('h2', t(question)), cards, hint);
    node.append(section);
  }
  const computers = makeElement('p', undefined, 'art-tip');
  const words = makeElement('span');
  words.append(makeElement('strong', t('If you know computers:')), ' ', t(level.computers));
  computers.append(makePicture('🖥️', 'art-tip-picture'), words);
  node.append(computers);
  return { node };
}

/* ---------- Step 3: every kind, one group at a time ---------- */
function kindsStep(level) {
  const node = makeElement('div');
  const cards = makeElement('div', undefined, 'art-cards is-small');
  const count = makeElement('p', undefined, 'art-hint');
  count.setAttribute('aria-live', 'polite');
  const groups = choiceRow(t('Groups'), level.groups.map(({ name }) => ({ id: name, label: t(name) })), showGroup);
  function showGroup(id) {
    const { name, kinds } = level.groups.find((group) => group.name === id);
    groups.show(id);
    count.textContent = `${t(name)}: ${kinds.length}`;
    cards.replaceChildren(...kinds.map(([picture, kind, meaning]) => nameAndMeaning(kind, meaning, picture)));
  }
  showGroup(level.groups[0].name);
  node.append(makeElement('p', t('You do not have to learn these. Look around, and come back when you meet a word.'), 'art-hint'), groups.row, count, cards);
  return { node };
}

/* ---------- Step 4: do it for real ---------- */
function realStep(level, { memory }) {
  const node = makeElement('div', undefined, 'art-tasks');
  level.real.forEach(({ name, minutes, need, steps }, i) => {
    const [place, picture, placeName] = REAL_TASKS[i];
    const task = `${level.id}:${place}`;
    const card = makeElement('section', undefined, 'art-task');
    const list = makeElement('ol');
    list.append(...steps.map((step) => makeElement('li', t(step))));
    const doneButton = makeButton('', () => {
      memory.markDone(task, !memory.record.done.has(task));
      showDone();
    }, 'game-button');
    function showDone() {
      const isDone = memory.record.done.has(task);
      doneButton.textContent = t(isDone ? '✓ I did it' : 'I did it');
      doneButton.setAttribute('aria-pressed', String(isDone));
    }
    showDone();
    card.append(makeElement('p', `${picture} ${t(placeName)}`, 'art-task-place'), makeElement('h2', t(name)),
      makeElement('p', `${t('{n} min', { n: minutes })} · ${t(need)}`), list, doneButton);
    if (place === 'computer') card.append(appList(level.apps));
    node.append(card);
  });
  return { node };
}

function appList(apps) {
  const list = makeElement('p', undefined, 'art-apps');
  list.append(makeElement('strong', t('Free to start with:')));
  for (const [name, address] of apps) {
    const link = makeElement('a', name);
    link.href = address;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    list.append(' ', link);
  }
  const studio = makeElement('a', t('Our own workshop'));
  studio.href = './media.html#make';
  list.append(' ', studio);
  return list;
}

const BUILDERS = { play: playStep, compare: compareStep, kinds: kindsStep, real: realStep };

/** Shows one step of one kind of art. Returns `stop`, which ends its sound and movement. */
export function showLevel(place, levels, level, stepId, helpers) {
  const position = levels.indexOf(level);
  const top = makeElement('div', undefined, 'art-level-top');
  const link = (words, address, className = 'chip') => {
    const node = makeElement('a', words, className);
    node.href = address;
    return node;
  };
  const others = makeElement('div', undefined, 'art-buttons');
  const [before, after] = [levels[position - 1], levels[position + 1]];
  // An arrow points the other way in Arabic, so the words say it instead.
  if (before) others.append(link(`${t('Before')}: ${t(before.name)}`, '#' + before.id));
  if (after) others.append(link(`${t('Next')}: ${t(after.name)}`, '#' + after.id));
  top.append(link(t('🎮 My game'), '#game'), others);

  const head = makeElement('header', undefined, 'art-level-head');
  const title = makeElement('h1', t(level.name));
  const words = makeElement('div');
  words.append(title, makeElement('p', t(level.what)));
  head.append(makePicture(level.picture, 'art-level-picture'), words);

  const row = choiceRow(t('Steps'), STEPS.map(({ id, picture, name }) => ({ id, picture, label: t(name) })), (id) => {
    location.hash = id === STEPS[0].id ? level.id : `${level.id}=${id}`;
  });
  row.row.classList.add('art-steps');
  row.show(stepId);
  const body = BUILDERS[stepId](level, helpers);
  body.node.classList.add('art-step');
  place.replaceChildren(top, head, row.row, body.node);
  return { title, stop: body.stop || (() => {}) };
}
