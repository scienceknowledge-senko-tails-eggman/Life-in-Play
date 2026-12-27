/*
 * Daily life — The task for real
 * What it does: Shows on a topic page how to try the same idea with things at home, and what your result means.
 * Branch: main
 * Connects to: ./topic-page.js, ../workshop/media.js, ./life-moments.json, ./real-tries.js, ./life-objects.js, ./life.css
 */
import moments from './life-moments.json' with { type: 'json' };
import { t } from './i18n.js';
import { drawObject, growObject } from './life-objects.js';
import { makeButton, makeElement, moveFocusTo } from './page-parts.js';
import { newBlock } from './post-format.js';
import { lastResult, planTry, readTries, saveResult } from './real-tries.js';

export const momentFor = (topic) => moments.find((moment) => moment.topic === topic);

const withUnit = (moment, result) => `${result} ${moment.unit && t(moment.unit)}`.trim();

/** One sentence about this result: the sum for the glass, or the step from last time to now. */
function resultWords(moment, result, before) {
  if (moment.topic === 'math' && result) return t('Three quarters of {all} cups is {part} cups.', { all: result, part: result * 3 / 4 });
  if (before === null) return t('Your first result: {result}.', { result: withUnit(moment, result) });
  return t('Last time: {before}. Now: {now}.', { before: withUnit(moment, before), now: withUnit(moment, result) });
}

function linkTo(address, words, isMain = false) {
  const link = makeElement('a', words, 'game-button' + (isMain ? ' is-main' : ''));
  link.href = address;
  return link;
}

/** Shows the task under the 3D world. `finish()` runs after people save what happened. */
export function showRealTask(root, topic, { finish } = {}) {
  const moment = momentFor(topic);
  let record = readTries()[topic];
  const box = makeElement('section', undefined, 'real-task');
  box.setAttribute('aria-labelledby', 'real-task-title');

  const heading = makeElement('h2', t(moment.name));
  heading.id = 'real-task-title';
  const need = makeElement('p');
  need.append(makeElement('strong', t('You need:') + ' '), t(moment.need));
  const words = makeElement('div');
  words.append(makeElement('p', `${t('Now for real')} · ${t('{n} min', { n: moment.minutes })}`, 'real-task-kind'), heading, need);
  const last = lastResult(record);
  const picture = drawObject(topic, last === null ? null : last / moment.most);
  const head = makeElement('div', undefined, 'real-task-head');
  head.append(picture, words);
  const steps = makeElement('ol', undefined, 'real-task-steps');
  steps.append(...moment.steps.map((step) => makeElement('li', t(step))));

  const later = makeButton('', () => {
    record = planTry(topic);
    showPlanned();
  }, 'game-button');
  const status = makeElement('p', undefined, 'real-task-status');
  status.setAttribute('role', 'status');
  function showPlanned() {
    later.textContent = '🌙 ' + t('I will do it later');
    later.setAttribute('aria-pressed', String(Boolean(record?.planned)));
    status.textContent = record?.planned ? t('Good. My day will ask you how it went.') : '';
  }

  const form = makeElement('form', undefined, 'real-task-form');
  const label = makeElement('label');
  const slider = makeElement('input');
  Object.assign(slider, { type: 'range', min: 0, max: moment.most, step: 1, value: last ?? 0 });
  const amount = makeElement('output', withUnit(moment, slider.value));
  label.append(makeElement('span', t(moment.question)), amount, slider);
  // The object grows under the finger, so people see what their number means.
  slider.addEventListener('input', () => {
    amount.textContent = withUnit(moment, slider.value);
    growObject(picture, slider.value / moment.most);
  });
  const save = makeElement('button', '✓ ' + t('Save what happened'), 'game-button is-main');
  save.type = 'submit';
  const buttons = makeElement('div', undefined, 'real-task-buttons');
  buttons.append(save, later);
  form.append(label, buttons, status);

  const outcome = makeElement('div', undefined, 'real-task-outcome');
  outcome.hidden = true;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const before = lastResult(record);
    const result = Number(slider.value);
    record = saveResult(topic, result);
    showPlanned();
    growObject(picture, result / moment.most);
    const summary = makeElement('h3', resultWords(moment, result, before));
    const next = makeElement('div', undefined, 'real-task-buttons');
    next.append(
      linkTo('./life.html#seen=' + topic, '🏡 ' + t('See it in my home'), true),
      linkTo('./media.html#real=' + topic, '📷 ' + t('Make something from it')),
    );
    outcome.replaceChildren(summary, makeElement('p', t(moment.why)), next);
    outcome.hidden = false;
    moveFocusTo(summary);
    finish?.();
  });

  showPlanned();
  box.append(head, steps, form, outcome);
  root.append(box);
  return {
    goTo() {
      box.scrollIntoView({ block: 'start' });
      moveFocusTo(heading);
    },
  };
}

/** A post that starts with the real try and the 3D world of the same topic. */
export function taskAsPost(moment, subject) {
  const result = lastResult(readTries()[moment.topic]);
  const happened = result === null ? '' : `\n${t(moment.question)} ${withUnit(moment, result)}`;
  return {
    kind: 'topic', subject, topic: t(moment.name),
    blocks: [
      { ...newBlock('text'), text: `# ${t('I tried this for real')}${happened}\n\n${t('What surprised me:')} ` },
      newBlock('file'),
      { ...newBlock('world'), world: moment.topic },
    ],
  };
}
