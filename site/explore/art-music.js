/*
 * Art Quest — Music player
 * What it does: Turns the notes of a song into four loops, plays them together, and switches each part on or off.
 * Branch: main
 * Connects to: ./art-songs.js, ./art-sounds.js, ./art-try-sounds.js, ./art-game.js
 */
import { addNoise, addTone, loudness, openSpeaker, RATE } from './art-sounds.js';
import { PARTS, SONGS, songNotes, songSeconds, STEPS_IN_SONG } from './art-songs.js';

const MUSIC_IS_SOFTER = 0.55;

/* How each instrument sounds: the wave, how loud, how much of the note it holds, and how slowly it starts. */
const TONES = {
  soft: { shape: 'sine', loud: 0.3, hold: 1, rise: 0.1 },
  string: { shape: 'triangle', loud: 0.24, hold: 1.05, rise: 0.25 },
  pluck: { shape: 'triangle', loud: 0.34, hold: 0.9, rise: 0.01 },
  pluckLow: { shape: 'triangle', loud: 0.6, hold: 0.8, rise: 0.02 },
  oud: { shape: 'sawtooth', loud: 0.2, hold: 0.8, rise: 0.01 },
  reed: { shape: 'square', loud: 0.11, hold: 0.95, rise: 0.12 },
  rough: { shape: 'sawtooth', loud: 0.16, hold: 0.95, rise: 0.02, twin: true },
  buzz: { shape: 'sawtooth', loud: 0.3, hold: 0.85, rise: 0.02 },
  short: { shape: 'triangle', loud: 0.3, hold: 0.45, rise: 0.02 },
  deep: { shape: 'sine', loud: 0.8, hold: 1, rise: 0.02 },
  square: { shape: 'square', loud: 0.15, hold: 0.7, rise: 0.01 },
  thin: { shape: 'square', loud: 0.06, hold: 0.6, rise: 0.01 },
};

const DRUMS = {
  kick: (room, out, start) => addTone(room, out, { from: 150, to: 42, start, length: 0.26, loud: 0.95, rise: 0.01 }),
  snare: (room, out, start) => {
    addNoise(room, out, { from: 1500, start, length: 0.17, loud: 0.5, filter: 'highpass', rise: 0.01 });
    addTone(room, out, { from: 210, to: 140, start, length: 0.1, loud: 0.35, shape: 'triangle' });
  },
  hat: (room, out, start) => addNoise(room, out, { from: 7500, start, length: 0.05, loud: 0.22, filter: 'highpass', rise: 0.02 }),
  // The deep and the bright hit of a hand drum.
  low: (room, out, start) => addTone(room, out, { from: 130, to: 72, start, length: 0.32, loud: 0.95, rise: 0.01 }),
  high: (room, out, start) => addNoise(room, out, { from: 2300, start, length: 0.09, loud: 0.75, narrow: 3, rise: 0.02 }),
};

// Piano key 69 is the note A with 440 waves per second. Twelve keys higher is twice as many.
const pitchOf = (key) => 440 * 2 ** ((key - 69) / 12);

async function makePart(id, part) {
  const seconds = songSeconds(id);
  const stepSeconds = seconds / STEPS_IN_SONG;
  const room = new OfflineAudioContext(1, Math.round(seconds * RATE), RATE);
  const softer = room.createBiquadFilter();
  softer.type = 'lowpass';
  softer.frequency.value = part === 'drums' ? 16000 : 3400;
  softer.connect(room.destination);
  const tone = TONES[SONGS[id].tones[part]];
  for (const note of songNotes(id).filter((other) => other.part === part)) {
    const start = note.start * stepSeconds;
    if (part === 'drums') { DRUMS[note.sound](room, softer, start); continue; }
    const length = Math.min(note.long * stepSeconds * tone.hold, seconds - start);
    const { shape, loud, rise, twin } = tone;
    addTone(room, softer, { from: pitchOf(note.key), start, length, loud, shape, rise });
    // A second string, slightly out of tune, makes a guitar sound rough and big.
    if (twin) addTone(room, softer, { from: pitchOf(note.key) * 1.008, start, length, loud, shape, rise });
  }
  return room.startRendering();
}

const finished = new Map();
let playing = null;
// Counts the wishes to play, so a slow song never starts after people chose another one.
let latestWish = 0;

export const musicIsOff = () => !loudness() || document.documentElement.hasAttribute('data-music-off');

export function stopSong() {
  latestWish++;
  if (!playing) return;
  for (const { loop } of playing.parts.values()) loop.stop();
  playing.volume.disconnect();
  playing = null;
}

export function changeParts(partsOn) {
  if (!playing) return;
  // A short glide, so switching never clicks.
  for (const [name, { gain }] of playing.parts) gain.gain.setTargetAtTime(partsOn.has(name) ? 1 : 0, playing.out.currentTime, 0.03);
}

async function startSong(id, partsOn, wish) {
  const out = openSpeaker();
  if (!finished.has(id)) finished.set(id, Promise.all(PARTS.map((part) => makePart(id, part))));
  const loops = await finished.get(id);
  if (wish !== latestWish) return;
  const volume = out.createGain();
  volume.gain.value = loudness() * MUSIC_IS_SOFTER;
  volume.connect(out.destination);
  const start = out.currentTime + 0.05;
  const parts = new Map(PARTS.map((name, i) => {
    const loop = out.createBufferSource();
    const gain = out.createGain();
    loop.buffer = loops[i];
    loop.loop = true;
    gain.gain.value = partsOn.has(name) ? 1 : 0;
    loop.connect(gain).connect(volume);
    loop.start(start);
    return [name, { loop, gain }];
  }));
  playing = { id, out, start, volume, parts };
}

/** Plays a song in a loop. A song that cannot play never stops the page, and the next click tries it again. */
export function playSong(id, partsOn = new Set(PARTS)) {
  stopSong();
  if (musicIsOff()) return;
  startSong(id, partsOn, latestWish).catch(() => finished.delete(id));
}

/** How far the song is, from 0 to 1, or null when no sound plays. */
export function songPlace() {
  if (!playing) return null;
  const seconds = songSeconds(playing.id);
  return Math.max(0, playing.out.currentTime - playing.start) % seconds / seconds;
}
