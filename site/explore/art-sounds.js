/*
 * Art Quest — Sound effects
 * What it does: Builds twelve sound effects and Pip's voice from simple waves and noise, and changes them with echo, pitch and more.
 * Branch: main
 * Connects to: ./art-try-sounds.js, ./art-music.js, ./art-game.js, ../shared/game-sounds.js
 */
import { graphicsSettings } from './graphics-settings.js';
import { steadyChance } from './art-brushes.js';
import { soundsAreOff } from './game-sounds.js';

export const RATE = 44100;
const SILENCE = 0.0001;
const EFFECT_TAIL = 1.6;

let speaker;

/** The way to the speakers. Browsers allow it only after a click or a key. */
export function openSpeaker() {
  speaker ||= new AudioContext();
  if (speaker.state === 'suspended') speaker.resume().catch(() => {});
  return speaker;
}

export const loudness = () => (soundsAreOff() ? 0 : graphicsSettings().volume / 100);

/* A loudness that starts fast and fades out. `rise` is the part of the time that it needs to get loud. */
function shapeLoudness(room, { start, length, loud, rise = 0.04 }) {
  const volume = room.createGain();
  volume.gain.setValueAtTime(SILENCE, start);
  volume.gain.exponentialRampToValueAtTime(loud, start + Math.max(0.004, length * rise));
  volume.gain.exponentialRampToValueAtTime(SILENCE, start + length);
  return volume;
}

/** One wave that can slide from one pitch to another. */
export function addTone(room, out, { from, to = from, start = 0, length, loud = 0.4, shape = 'sine', rise, shake = 0 }) {
  const wave = room.createOscillator();
  wave.type = shape;
  wave.frequency.setValueAtTime(from, start);
  if (to !== from) wave.frequency.exponentialRampToValueAtTime(to, start + length);
  if (shake) {
    const shaker = room.createOscillator();
    const amount = room.createGain();
    shaker.frequency.value = shake;
    amount.gain.value = from * 0.16;
    shaker.connect(amount).connect(wave.frequency);
    shaker.start(start);
    shaker.stop(start + length);
  }
  wave.connect(shapeLoudness(room, { start, length, loud, rise })).connect(out);
  wave.start(start);
  wave.stop(start + length);
}

let noiseSamples;

/** Noise is every pitch at the same time, like a waterfall. A filter keeps only a part of it. */
export function addNoise(room, out, { from, to = from, start = 0, length, loud = 0.4, filter = 'bandpass', narrow = 1, rise }) {
  noiseSamples ||= Float32Array.from({ length: RATE * 2 }, (_, i) => steadyChance(i) * 2 - 1);
  const buffer = room.createBuffer(1, noiseSamples.length, RATE);
  buffer.copyToChannel(noiseSamples, 0);
  const noise = room.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const part = room.createBiquadFilter();
  part.type = filter;
  part.Q.value = narrow;
  part.frequency.setValueAtTime(from, start);
  if (to !== from) part.frequency.exponentialRampToValueAtTime(to, start + length);
  noise.connect(part).connect(shapeLoudness(room, { start, length, loud, rise })).connect(out);
  noise.start(start);
  noise.stop(start + length);
}

/* How each sound is built. `long` is its length in seconds. */
const SOUNDS = {
  steps: { long: 1.6, build(room, out) {
    for (const start of [0, 0.4, 0.8, 1.2]) {
      addNoise(room, out, { from: 900, to: 300, start, length: 0.12, loud: 0.9 });
      addTone(room, out, { from: 120, to: 60, start, length: 0.1, loud: 0.5 });
    }
  } },
  rain: { long: 2.4, build(room, out) {
    addNoise(room, out, { from: 2600, length: 2.4, loud: 0.22, filter: 'highpass', rise: 0.3 });
    for (let i = 0; i < 26; i++) addTone(room, out, { from: 1400 + steadyChance(i) * 2200, start: steadyChance(i + 40) * 2.2, length: 0.05, loud: 0.12 });
  } },
  button: { long: 0.2, build(room, out) {
    addTone(room, out, { from: 660, length: 0.07, loud: 0.5, shape: 'triangle' });
    addTone(room, out, { from: 990, start: 0.06, length: 0.13, loud: 0.5, shape: 'triangle' });
  } },
  laser: { long: 0.5, build(room, out) { addTone(room, out, { from: 2400, to: 140, length: 0.45, loud: 0.35, shape: 'sawtooth' }); } },
  door: { long: 0.7, build(room, out) {
    addTone(room, out, { from: 170, to: 45, length: 0.5, loud: 1 });
    addNoise(room, out, { from: 700, to: 160, length: 0.25, loud: 0.9 });
    addNoise(room, out, { from: 2600, start: 0.1, length: 0.06, loud: 0.4 });
  } },
  whoosh: { long: 0.8, build(room, out) {
    addNoise(room, out, { from: 260, to: 3200, length: 0.42, loud: 0.8, rise: 0.8 });
    addNoise(room, out, { from: 3200, to: 260, start: 0.36, length: 0.42, loud: 0.8, rise: 0.1 });
  } },
  riser: { long: 2.4, build(room, out) {
    addTone(room, out, { from: 110, to: 1400, length: 2.3, loud: 0.26, shape: 'sawtooth', rise: 0.94 });
    addNoise(room, out, { from: 400, to: 7000, length: 2.3, loud: 0.4, rise: 0.94 });
  } },
  boom: { long: 1.8, build(room, out) {
    addTone(room, out, { from: 110, to: 28, length: 1.7, loud: 1, rise: 0.01 });
    addNoise(room, out, { from: 300, to: 50, length: 0.9, loud: 0.8, filter: 'lowpass', rise: 0.01 });
  } },
  glitch: { long: 0.8, build(room, out) {
    for (let i = 0; i < 14; i++) addTone(room, out, { from: 120 + steadyChance(i) * 2600, start: i * 0.055, length: 0.04, loud: 0.1 + steadyChance(i + 9) * 0.25, shape: 'square' });
  } },
  boing: { long: 0.9, build(room, out) { addTone(room, out, { from: 150, to: 420, length: 0.85, loud: 0.6, shape: 'triangle', shake: 13 }); } },
  monster: { long: 1.5, build(room, out) {
    addTone(room, out, { from: 95, to: 48, length: 1.4, loud: 0.5, shape: 'sawtooth', rise: 0.2, shake: 27 });
    addNoise(room, out, { from: 420, to: 170, length: 1.4, loud: 0.8, rise: 0.2 });
  } },
  sting: { long: 1.4, build(room, out) {
    for (const from of [277, 294, 554, 880]) addTone(room, out, { from, length: 1.3, loud: 0.17, shape: 'sawtooth', rise: 0.01 });
  } },
  // The two places in the video part: birds by day, and crickets at night.
  day: { long: 4, build(room, out) {
    for (let i = 0; i < 9; i++) addTone(room, out, { from: 2100 + steadyChance(i) * 900, to: 3100, start: i * 0.42, length: 0.12, loud: 0.22 });
    addNoise(room, out, { from: 700, length: 4, loud: 0.05, rise: 0.2 });
  } },
  night: { long: 4, build(room, out) {
    for (let i = 0; i < 26; i++) addTone(room, out, { from: 4300, start: i * 0.15, length: 0.07, loud: 0.12, shape: 'triangle' });
    addTone(room, out, { from: 92, length: 4, loud: 0.12, rise: 0.2 });
  } },
};

/* Pip speaks without words. Each voice has the pitch of its syllables (the beats of a word) and their length in seconds. */
const VOICES = {
  happy: { pitches: [520, 660, 880, 1040], length: 0.12 },
  sad: { pitches: [420, 370, 320, 260], length: 0.32 },
  scared: { pitches: [900, 960, 880, 980], length: 0.09, shake: 18 },
  angry: { pitches: [190, 180, 230, 150], length: 0.15, shape: 'sawtooth' },
  proud: { pitches: [330, 440, 440, 550], length: 0.24 },
  calm: { pitches: [390, 390, 410, 390], length: 0.22 },
};
for (const [feeling, { pitches, length, shape = 'triangle', shake = 0 }] of Object.entries(VOICES)) {
  SOUNDS['voice-' + feeling] = { long: pitches.length * length + 0.1, build(room, out) {
    pitches.forEach((from, i) => addTone(room, out, { from, to: from * (i % 2 ? 0.94 : 1.07), start: i * length, length: length * 0.94, loud: 0.42, shape, rise: 0.15, shake }));
  } };
}

export const soundNames = Object.keys(SOUNDS);

const offlineRoom = (seconds) => new OfflineAudioContext(1, Math.ceil(seconds * RATE), RATE);

/* A room answers with thousands of tiny echoes that fade out. */
function hallEcho(room) {
  const echo = room.createConvolver();
  const answer = Float32Array.from({ length: RATE * EFFECT_TAIL }, (_, i) => (steadyChance(i + 5) * 2 - 1) * (1 - i / (RATE * EFFECT_TAIL)) ** 3);
  const buffer = room.createBuffer(1, answer.length, RATE);
  buffer.copyToChannel(answer, 0);
  echo.buffer = buffer;
  return echo;
}

/* What each audio effect does between the sound and the speaker. */
const EFFECTS = {
  clean: {},
  echo: { tail: EFFECT_TAIL, connect(room, sound) {
    const wait = room.createDelay(1);
    const again = room.createGain();
    wait.delayTime.value = 0.28;
    again.gain.value = 0.5;
    sound.connect(wait).connect(again).connect(wait);
    again.connect(room.destination);
    sound.connect(room.destination);
  } },
  hall: { tail: EFFECT_TAIL, connect(room, sound) {
    sound.connect(hallEcho(room)).connect(room.destination);
    sound.connect(room.destination);
  } },
  phone: { connect(room, sound) {
    const middle = room.createBiquadFilter();
    middle.type = 'bandpass';
    middle.frequency.value = 1500;
    middle.Q.value = 2.4;
    sound.connect(middle).connect(room.destination);
  } },
  deep: { speed: 0.55 },
  high: { speed: 1.8 },
  backwards: { reverse: true },
};
export const effectNames = Object.keys(EFFECTS);

const finished = new Map();

/** The finished sound with its effect, ready to play and to draw. */
export async function makeSound(name, effect = 'clean') {
  const known = finished.get(name + effect);
  if (known) return known;
  const { long, build } = SOUNDS[name];
  const plainRoom = offlineRoom(long);
  build(plainRoom, plainRoom.destination);
  let buffer = await plainRoom.startRendering();
  if (effect !== 'clean') {
    const { tail = 0, speed = 1, reverse = false, connect = (room, sound) => sound.connect(room.destination) } = EFFECTS[effect];
    if (reverse) buffer.getChannelData(0).reverse();
    const room = offlineRoom(long / speed + tail);
    const sound = room.createBufferSource();
    sound.buffer = buffer;
    sound.playbackRate.value = speed;
    connect(room, sound);
    sound.start();
    buffer = await room.startRendering();
  }
  finished.set(name + effect, buffer);
  return buffer;
}

let playing;

export function stopSound() {
  playing?.stop();
  playing = null;
}

/** Plays a finished sound. A new sound stops the old one, so they never pile up. */
export function playBuffer(buffer) {
  stopSound();
  if (!loudness()) return;
  const out = openSpeaker();
  const sound = out.createBufferSource();
  const volume = out.createGain();
  sound.buffer = buffer;
  volume.gain.value = loudness();
  sound.connect(volume).connect(out.destination);
  sound.onended = () => { if (playing === sound) playing = null; };
  sound.start();
  playing = sound;
}

/** Plays a short sound in the game. A sound that cannot play never stops the game. */
export function playByName(name, effect) {
  makeSound(name, effect).then(playBuffer).catch(() => {});
}
