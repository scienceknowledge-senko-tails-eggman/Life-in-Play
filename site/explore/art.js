/*
 * Art Quest — Page
 * What it does: Shows the game with its twelve kinds of art, and opens one of them when people choose it.
 * Branch: main
 * Connects to: ./art.html, ./art-game.js, ./art-level.js, ./art-record.js, ./art-levels.json, ./art.css
 */
import levels from './art-levels.json' with { type: 'json' };
import { t } from './i18n.js';
import { makeGame } from './art-game.js';
import { showLevel, STEPS } from './art-level.js';
import { makeArtRecord } from './art-record.js';
import { deviceStorage } from './learning-record.js';
import { makeElement, makePicture, moveFocusTo } from './page-parts.js';

const byId = (id) => document.getElementById(id);
const memory = makeArtRecord(deviceStorage());
const flagPicture = new Image();
const game = makeGame({ arts: () => memory.record.inGame, flag: () => (flagPicture.naturalWidth ? flagPicture : null) });
let openPart = { stop() {} };

/* ---------- The twelve tiles. Each one opens a kind of art, and has a switch for the game. ---------- */
const tiles = levels.map((level) => {
  const tile = makeElement('div', undefined, 'art-tile');
  const link = makeElement('a');
  link.href = '#' + level.id;
  const words = makeElement('span');
  const note = makeElement('small');
  words.append(makeElement('strong', t(level.name)), note);
  link.append(makePicture(level.picture, 'art-tile-picture'), words);
  const button = makeElement('button', undefined, 'art-tile-switch');
  button.type = 'button';
  button.setAttribute('role', 'switch');
  button.setAttribute('aria-label', t('{art} in the game', { art: t(level.name) }));
  button.addEventListener('click', () => {
    const isOn = !memory.record.inGame.has(level.id);
    memory.putInGame(level.id, isOn);
    byId('art-change').textContent = isOn ? `${level.picture} ${t(level.adds)}` : '';
    showGame();
  });
  tile.append(link, button);
  return { level, tile, note, button };
});

function showGame() {
  const { inGame, done, drawing } = memory.record;
  if (flagPicture.getAttribute('src') !== drawing && drawing) flagPicture.src = drawing;
  for (const { level, tile, note, button } of tiles) {
    const isOn = inGame.has(level.id);
    button.setAttribute('aria-checked', String(isOn));
    tile.toggleAttribute('data-on', isOn);
    const tried = ['hand', 'computer'].some((place) => done.has(`${level.id}:${place}`));
    note.textContent = tried ? t('✋ Done for real') : '';
  }
  const levelsInGame = levels.filter(({ id }) => inGame.has(id));
  byId('art-count').textContent = t('{n} of {total} in your game', { n: levelsInGame.length, total: levels.length });
  game.refresh(levelsInGame.map(({ name }) => t(name)));
}
flagPicture.addEventListener('load', showGame);

/* ---------- "I want to…" leads people who do not know the right word. ---------- */
function fillWishes() {
  const select = byId('art-wish');
  for (const { id, wants } of levels) for (const wish of wants) select.append(new Option(t(wish), id));
  select.addEventListener('change', () => {
    if (select.value) location.hash = select.value;
    select.value = '';
  });
}

function showPage(isFirst) {
  const [id, stepId] = location.hash.slice(1).split('=');
  const level = levels.find((other) => other.id === id);
  openPart.stop();
  openPart = { stop() {} };
  byId('art-home').hidden = Boolean(level);
  byId('art-level').hidden = !level;
  if (!level) {
    byId('art-level').replaceChildren();
    showGame();
    if (!isFirst) { scrollTo(0, 0); moveFocusTo(byId('art-title')); }
    return;
  }
  game.pause();
  const wasOpen = byId('art-level').dataset.level === id;
  byId('art-level').dataset.level = id;
  const step = STEPS.find((other) => other.id === stepId) || STEPS[0];
  openPart = showLevel(byId('art-level'), levels, level, step.id, { memory, openGame: () => { location.hash = 'game'; } });
  if (isFirst) return;
  // A new kind of art starts at the top. Another step of the same one stays where it is.
  if (wasOpen) byId('art-level').querySelector('.art-steps [aria-pressed="true"]').focus({ preventScroll: true });
  else { scrollTo(0, 0); moveFocusTo(openPart.title); }
}

byId('art-game').append(game.node);
byId('art-tiles').append(...tiles.map(({ tile }) => tile));
byId('art-all').addEventListener('click', () => { memory.putAllInGame(levels.map(({ id }) => id)); byId('art-change').textContent = t('Now it is a whole game.'); showGame(); });
byId('art-none').addEventListener('click', () => { memory.putAllInGame([]); byId('art-change').textContent = t('Only grey boxes. Every game starts like this.'); showGame(); });
fillWishes();
window.addEventListener('hashchange', () => showPage(false));
// The same page can be open twice, side by side.
window.addEventListener('storage', () => { if (!byId('art-home').hidden) { Object.assign(memory.record, makeArtRecord(deviceStorage()).record); showGame(); } });
showPage(true);
// The picture needs the letters of the site. Without them, it keeps the letters of the device.
document.fonts?.ready.then(() => { if (!byId('art-home').hidden) showGame(); }).catch(() => {});
