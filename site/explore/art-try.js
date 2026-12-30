/*
 * Art Quest — Something to play with
 * What it does: Builds the picture, the choices, switches and sliders for each kind of art, and moves the picture when people want it.
 * Branch: main
 * Connects to: ./art-level.js, ./art-try-pictures.js, ./art-try-motion.js, ./art-try-sounds.js, ./art-levels.json
 */
import { t } from './i18n.js';
import { motionIsReduced } from './motion.js';
import { peopleCanSeeThis } from './pane.js';
import { VIEW } from './art-scene.js';
import { loudness } from './art-sounds.js';
import { MOTION_TRIES } from './art-try-motion.js';
import { PICTURE_TRIES } from './art-try-pictures.js';
import { SOUND_TRIES } from './art-try-sounds.js';
import { choiceRow, makeButton, makeElement } from './page-parts.js';

export const TRIES = { ...PICTURE_TRIES, ...MOTION_TRIES, ...SOUND_TRIES };
// These parts start with every switch on, because people take things away.
const STARTS_FULL = new Set(['music', 'act']);

function makeSlider([name, least, most, start], onChange) {
  const label = makeElement('label', undefined, 'art-slider');
  const slider = makeElement('input');
  const number = makeElement('output', String(start));
  Object.assign(slider, { type: 'range', min: least, max: most, value: start });
  slider.addEventListener('input', () => { number.textContent = slider.value; onChange(Number(slider.value)); });
  label.append(makeElement('span', t(name)), number, slider);
  return { label, show(value) { slider.value = value; number.textContent = Math.round(value); } };
}

export function makeTry(level) {
  const { choices = [], more = [], moreName, switches = [], slider, second } = level.try;
  const recipe = TRIES[level.id];
  const state = {
    choice: choices[0]?.[0], more: more[0]?.[0],
    switchedOn: new Set(STARTS_FULL.has(level.id) ? switches.map(([id]) => id) : []),
    amount: slider?.[3] ?? 0, second: second?.[3] ?? 0, moving: false,
  };
  const node = makeElement('div', undefined, 'art-try');
  const canvas = makeElement('canvas', undefined, 'art-canvas');
  Object.assign(canvas, VIEW);
  canvas.setAttribute('role', 'img');
  const context = canvas.getContext('2d');
  const bubble = makeElement('p', undefined, 'art-say');
  const caption = makeElement('p', undefined, 'art-caption');
  caption.setAttribute('aria-live', 'polite');
  let seconds = 0;
  let lastTime = 0;
  let request = 0;
  // How long the picture moves before it stops by itself. Most of them never stop.
  let endsAt = Infinity;
  // A sound can be ready after people left. Then it stays quiet.
  let isClosed = false;

  function draw() {
    context.save();
    recipe.paint(context, state, seconds);
    context.restore();
  }

  function showPlayButton() {
    const words = recipe.moves ? ['▶ Move', '⏸ Hold still'] : ['▶ Play', '⏹ Stop'];
    playButton.textContent = t(words[Number(state.moving)]);
  }

  function hold() {
    cancelAnimationFrame(request);
    state.moving = false;
    recipe.stop?.();
    showPlayButton();
    draw();
  }

  function step(time) {
    const passed = Math.min(0.1, (time - lastTime) / 1000);
    lastTime = time;
    if (peopleCanSeeThis()) {
      const before = seconds;
      seconds += passed;
      if (recipe.film) {
        state.amount = Math.min(100, seconds / recipe.film * 100);
        firstSlider.show(state.amount);
        recipe.filmMoved(state, before / recipe.film, seconds / recipe.film);
      }
      if (seconds >= endsAt) { hold(); return; }
      draw();
    }
    request = requestAnimationFrame(step);
  }

  function start() {
    cancelAnimationFrame(request);
    if (!recipe.moves) seconds = 0;
    if (recipe.film) endsAt = recipe.film;
    state.moving = true;
    recipe.start?.(state);
    showPlayButton();
    lastTime = performance.now();
    request = requestAnimationFrame(step);
  }

  function showCaption(pressed) {
    const shown = pressed || choices.find(([id]) => id === state.choice);
    if (!shown) { caption.textContent = t(level.try.hint); return; }
    // A choice has a picture before its name. A switch has not.
    const [name, meaning] = shown.length > 3 ? shown.slice(2) : shown.slice(1);
    caption.replaceChildren(makeElement('strong', t(name)), ' ', t(meaning));
    canvas.setAttribute('aria-label', t(name) + '. ' + t(meaning));
    const words = choices.find(([id]) => id === state.choice)?.[4] || recipe.say;
    bubble.textContent = words ? t(words) : '';
  }

  function showChange(what) {
    if (recipe.playsAtOnce && what !== 'open') { start(); return; }
    if (what !== 'open') recipe.changed?.(state, what);
    if (recipe.film && what === 'choice') { start(); return; }
    if (!state.moving) draw();
  }

  function changed(what, pressed) {
    showCaption(pressed);
    if (!recipe.prepare) { showChange(what); return; }
    recipe.prepare(state).then((length) => {
      if (!length || isClosed) return;
      endsAt = length;
      showChange(what);
    }).catch(draw);
  }

  const playButton = makeButton('', () => (state.moving ? hold() : start()), 'game-button is-main art-play');
  const stage = makeElement('div', undefined, 'art-stage');
  stage.append(canvas, bubble);
  node.append(stage, caption);
  if (recipe.moves || recipe.playButton || recipe.film) node.append(playButton);

  function addChoices(name, list, part) {
    if (!list.length) return;
    const row = choiceRow(name, list.map(([id, picture, label]) => ({ id, picture, label: t(label) })), (id) => {
      state[part] = id;
      row.show(id);
      changed('choice', list.find(([other]) => other === id));
    });
    row.show(state[part]);
    node.append(row.row);
  }
  addChoices(t(level.name), choices, 'choice');
  if (moreName) node.append(makeElement('h3', t(moreName)));
  addChoices(moreName ? t(moreName) : '', more, 'more');

  if (switches.length) {
    const row = makeElement('div', undefined, 'art-switches');
    for (const item of switches) {
      const [id, name] = item;
      const button = makeButton(t(name), () => {
        const isOn = !state.switchedOn.has(id);
        if (isOn) state.switchedOn.add(id);
        else state.switchedOn.delete(id);
        button.setAttribute('aria-pressed', String(isOn));
        changed('switch', item);
      }, 'art-switch');
      button.setAttribute('aria-pressed', String(state.switchedOn.has(id)));
      row.append(button);
    }
    node.append(row);
  }

  const firstSlider = slider && makeSlider(slider, (value) => {
    if (recipe.film && state.moving) hold();
    state.amount = value;
    if (!state.moving) draw();
  });
  const secondSlider = second && makeSlider(second, (value) => { state.second = value; draw(); });
  for (const part of [firstSlider, secondSlider]) if (part) node.append(part.label);
  if (level.id in SOUND_TRIES || recipe.filmMoved) {
    const quiet = makeElement('p', t('Sound is off now. The picture still shows what happens. You can turn sound on in Tools.'), 'art-quiet');
    quiet.hidden = loudness() > 0;
    node.append(quiet);
  }

  showPlayButton();
  changed('open');
  if (recipe.moves && !motionIsReduced()) start();
  // Titles are painted into the picture, so they need the letters of the site first.
  document.fonts?.ready.then(() => { if (!state.moving) draw(); }).catch(() => {});
  return { node, stop() { isClosed = true; cancelAnimationFrame(request); state.moving = false; recipe.stop?.(); } };
}
