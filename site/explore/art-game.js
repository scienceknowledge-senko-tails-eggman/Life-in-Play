/*
 * Art Quest — The game
 * What it does: A small game that starts as grey boxes. Each kind of art that people add changes how it looks, sounds and feels.
 * Branch: main
 * Connects to: ./art.js, ./art-game-rules.js, ./art-scene.js, ./art-music.js, ./art-sounds.js, ../shared/game-sounds.js
 */
import { t } from './i18n.js';
import { motionIsReduced } from './motion.js';
import { peopleCanSeeThis, whenShownChanges } from './pane.js';
import { playSound } from './game-sounds.js';
import { COLOURS } from './art-brushes.js';
import { floorBelow, movePlayer, newPlayer, pipDecides, WORLD } from './art-game-rules.js';
import { playSong, stopSong } from './art-music.js';
import { paintWorld, VIEW } from './art-scene.js';
import { playByName } from './art-sounds.js';
import { keepPhoto } from './art-try-pictures.js';
import { makeButton, makeElement } from './page-parts.js';

const LONGEST_STEP = 1 / 30;
const OPENING_SECONDS = 3.4;
const BAR_HEIGHT = 58;
const STEP_SOUND_SECONDS = 0.3;
const KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'jump', w: 'jump', ' ': 'jump' };

/** `arts` is the set of arts in the game. It can change while people play. */
export function makeGame({ arts, flag }) {
  const node = makeElement('div', undefined, 'art-game');
  const stage = makeElement('div', undefined, 'art-stage');
  const canvas = makeElement('canvas', undefined, 'art-canvas');
  Object.assign(canvas, VIEW);
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  const context = canvas.getContext('2d');
  const bubble = makeElement('p', undefined, 'art-say');
  bubble.setAttribute('aria-live', 'polite');
  const pressed = { left: false, right: false, jump: false };
  let player = newPlayer();
  let sparks = [];
  let isPlaying = false;
  let pipPlaysAlone = false;
  let opening = 0;
  let seconds = 0;
  let sinceStep = 0;
  let squash = 0;
  let happyUntil = 0;
  let lastTime = 0;
  let request = 0;

  const has = (art) => arts().has(art);
  const say = (words) => { bubble.textContent = has('story') ? words : ''; };

  function cameraPlace() {
    const follow = Math.min(WORLD.length - VIEW.width, Math.max(0, player.x - 380));
    if (opening <= 0) return follow;
    // The opening starts at the gate and glides back to Pip. It is slow at both ends.
    const part = opening / OPENING_SECONDS;
    return follow + (WORLD.length - VIEW.width - follow) * (part * part * (3 - 2 * part));
  }

  function pipLook() {
    const moves = has('move');
    let pose = 'stand';
    if (moves && player.moving) pose = 'run';
    if (moves && !player.onGround) pose = 'jump';
    let feeling = 'calm';
    if (seconds < happyUntil || player.finished) feeling = 'happy';
    if (has('act') && player.finished) pose = 'cheer';
    return { x: player.x, y: player.y, floor: floorBelow(player), side: player.side, pose, step: moves ? player.x / 22 : 0, squash: moves ? squash : 0, feeling: has('act') ? feeling : '' };
  }

  function worldOptions() {
    const drawn = has('draw');
    const coloured = has('design');
    const still = motionIsReduced() || !has('move');
    let look = 'boxes';
    if (drawn) look = coloured ? 'cartoon' : 'sketch';
    return {
      look, colours: coloured ? COLOURS.day : COLOURS.grey, camera: cameraPlace(), found: player.found, pip: pipLook(),
      depth: has('model'), glow: has('effects'), lean: still ? 0 : Math.sin(seconds * 1.6) * 7, starTurn: still ? 0 : seconds * 2.4,
      flag: has('start') ? flag() : undefined,
    };
  }

  function draw() {
    const options = worldOptions();
    context.save();
    paintWorld(context, options);
    context.translate(-options.camera, 0);
    for (const { x, y, age, colour } of sparks) {
      context.globalAlpha = 1 - age;
      context.fillStyle = colour;
      context.fillRect(x - 5, y - 5, 10, 10);
    }
    context.restore();
    if (opening > 0) {
      context.fillStyle = '#000000';
      context.fillRect(0, 0, VIEW.width, BAR_HEIGHT);
      context.fillRect(0, VIEW.height - BAR_HEIGHT, VIEW.width, BAR_HEIGHT);
    } else paintCounter();
  }

  /* With design, the number of stars gets a clear sign. */
  function paintCounter() {
    const words = `★ ${player.found.size}/${WORLD.stars.length}`;
    context.textAlign = 'left';
    context.textBaseline = 'middle';
    context.font = '700 30px "Game Text", ui-rounded, system-ui, sans-serif';
    if (has('design')) {
      context.fillStyle = '#1d1540';
      context.beginPath();
      context.roundRect(18, 16, 122, 52, 26);
      context.fill();
    }
    context.fillStyle = has('design') ? '#ffd23d' : '#4a4a57';
    context.fillText(words, 38, 43);
  }

  function addSparks(x, y, colour, count) {
    if (!has('effects') || motionIsReduced()) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.PI * 2 * i / count;
      sparks.push({ x, y, across: Math.cos(angle) * 150, down: Math.sin(angle) * 150 - 90, age: 0, colour });
    }
  }

  function moveSparks(passed) {
    for (const spark of sparks) {
      spark.x += spark.across * passed;
      spark.y += spark.down * passed;
      spark.down += 420 * passed;
      spark.age += passed * 1.5;
    }
    sparks = sparks.filter((spark) => spark.age < 1);
  }

  function follow(event) {
    const sound = has('sound');
    if (event === 'jump') {
      squash = -0.16;
      if (sound) playSound('press');
    }
    if (event === 'land') {
      squash = 0.2;
      addSparks(player.x, player.y - 6, '#e8d9c0', 6);
      if (sound) playSound('step');
    }
    if (event === 'star') {
      happyUntil = seconds + 1.2;
      addSparks(player.x, player.y - 70, '#ffd23d', 14);
      if (sound) playSound('star');
      if (has('act')) playByName('voice-happy');
      say(t('{found} of {all} stars', { found: player.found.size, all: WORLD.stars.length }));
    }
    if (event === 'finish') {
      if (sound) playSound('win');
      say(player.found.size === WORLD.stars.length ? t('All the stars are home. Thank you!') : t('Some stars are still out there. Try again any time.'));
      pause(t('▶ Play again'));
      player.moving = false;
    }
  }

  function step(time) {
    const passed = Math.min(0.1, (time - lastTime) / 1000);
    lastTime = time;
    seconds += passed;
    if (opening > 0) opening -= passed;
    else {
      // Small steps, so Pip never falls through a platform on a slow device.
      for (let left = passed; left > 0 && !player.finished; left -= LONGEST_STEP) {
        const wishes = pipPlaysAlone ? pipDecides(player) : pressed;
        for (const event of movePlayer(player, wishes, Math.min(left, LONGEST_STEP))) follow(event);
      }
      pressed.jump = false;
      sinceStep += passed;
      if (has('sound') && player.moving && player.onGround && sinceStep > STEP_SOUND_SECONDS) { playSound('step'); sinceStep = 0; }
    }
    squash *= 0.86;
    moveSparks(passed);
    draw();
    if (isPlaying) request = requestAnimationFrame(step);
  }

  function pause(words = t('▶ Go on')) {
    if (!isPlaying) return;
    isPlaying = false;
    cancelAnimationFrame(request);
    stopSong();
    Object.assign(pressed, { left: false, right: false, jump: false });
    playButton.textContent = words;
    playButton.hidden = false;
    pauseButton.disabled = true;
  }

  function playMusic() {
    if (isPlaying && has('music')) playSong('chip');
    else stopSong();
  }

  function play() {
    if (player.finished || !seconds) {
      player = newPlayer();
      sparks = [];
      opening = has('video') && !motionIsReduced() ? OPENING_SECONDS : 0;
      say(t('Five stars fell down. Help me bring them home.'));
    }
    isPlaying = true;
    playButton.hidden = true;
    pauseButton.disabled = false;
    canvas.focus({ preventScroll: true });
    playMusic();
    lastTime = performance.now();
    request = requestAnimationFrame(step);
  }

  /* ---------- Buttons and keys ---------- */
  const playButton = makeButton(t('▶ Play'), () => { pipPlaysAlone = false; showAlone(); play(); }, 'game-button is-main art-start');
  const pauseButton = makeButton(t('⏸ Pause'), () => pause(), 'chip');
  pauseButton.disabled = true;
  const aloneButton = makeButton(t('🤖 Let Pip play'), () => {
    pipPlaysAlone = !pipPlaysAlone;
    showAlone();
    if (pipPlaysAlone && !isPlaying) play();
  }, 'chip');
  const showAlone = () => aloneButton.setAttribute('aria-pressed', String(pipPlaysAlone));
  const photoNote = makeElement('p', undefined, 'art-photo-note');
  photoNote.setAttribute('aria-live', 'polite');
  const photoButton = makeButton(t('📷 Take a photo'), () => {
    keepPhoto({ ...worldOptions(), found: new Set(player.found) });
    const link = makeElement('a', t('Change it in Photos'));
    link.href = '#photo';
    photoNote.replaceChildren(t('Photo taken.'), ' ', link);
  }, 'chip');

  function takeOver() {
    if (!pipPlaysAlone) return;
    pipPlaysAlone = false;
    showAlone();
  }

  function holdButton(words, name, wish) {
    const button = makeButton(words, (event) => {
      // A key press on the button has no finger to hold it down, so it walks a little.
      if (event.detail !== 0) return;
      takeOver();
      pressed[wish] = true;
      if (wish !== 'jump') setTimeout(() => { pressed[wish] = false; }, 260);
    }, 'game-button art-key');
    button.setAttribute('aria-label', name);
    button.addEventListener('pointerdown', (event) => { event.preventDefault(); takeOver(); pressed[wish] = true; });
    if (wish !== 'jump') for (const end of ['pointerup', 'pointerleave', 'pointercancel']) button.addEventListener(end, () => { pressed[wish] = false; });
    return button;
  }

  canvas.addEventListener('keydown', (event) => {
    const wish = KEYS[event.key] || KEYS[event.key.toLowerCase()];
    if (event.key === 'Escape') { pause(); return; }
    if (!wish || !isPlaying || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    event.stopPropagation();
    takeOver();
    // Holding the key does not jump again and again.
    pressed[wish] = wish !== 'jump' || !event.repeat;
  });
  canvas.addEventListener('keyup', (event) => {
    const wish = KEYS[event.key] || KEYS[event.key.toLowerCase()];
    if (wish) pressed[wish] = false;
  });
  canvas.addEventListener('blur', () => Object.assign(pressed, { left: false, right: false }));
  document.addEventListener('visibilitychange', () => { if (!peopleCanSeeThis()) pause(); });
  whenShownChanges(() => { if (!peopleCanSeeThis()) pause(); });

  const keys = makeElement('div', undefined, 'art-keys');
  // Left stays left in every language, because the game runs to the right.
  keys.dir = 'ltr';
  keys.append(holdButton('◀', t('Walk left'), 'left'), holdButton('▶', t('Walk right'), 'right'), holdButton('⤒', t('Jump'), 'jump'));
  const tools = makeElement('div', undefined, 'art-buttons');
  tools.append(aloneButton, pauseButton, photoButton);
  const under = makeElement('div', undefined, 'art-under');
  under.append(keys, tools);
  stage.append(canvas, bubble, playButton);
  node.append(stage, under, photoNote);
  showAlone();

  return {
    node,
    pause: () => pause(),
    /** Shows a change in the arts at once, also in the middle of a game. */
    refresh(names) {
      canvas.setAttribute('aria-label', names.length ? t('The game now has: {arts}.', { arts: names.join(', ') }) : t('The game is made of grey boxes.'));
      photoButton.hidden = !has('photo');
      if (!has('story')) bubble.textContent = '';
      playMusic();
      if (!isPlaying) draw();
    },
  };
}
