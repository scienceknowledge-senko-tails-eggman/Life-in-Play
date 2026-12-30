/*
 * Art Quest — Sounds to play with
 * What it does: Plays and paints what people change in the parts about music and sound effects, so people can also see it.
 * Branch: main
 * Connects to: ./art-try.js, ./art-music.js, ./art-songs.js, ./art-sounds.js
 */
import { changeParts, playSong, songPlace, stopSong } from './art-music.js';
import { PARTS, songNotes, songSeconds, STEPS_IN_SONG } from './art-songs.js';
import { makeSound, playBuffer, stopSound } from './art-sounds.js';
import { VIEW } from './art-scene.js';

const PART_COLOURS = { drums: '#ff8a3c', bass: '#35a9ff', chords: '#a77bff', melody: '#ffd23d' };
const ROW_HEIGHT = VIEW.height / PARTS.length;
const OFF_COLOUR = '#4a4870';

/* ---------- Music: every note is a bar. Higher bars are higher notes. ---------- */
function paintMusic(context, { choice, switchedOn, moving }, seconds) {
  context.fillStyle = '#1b1838';
  context.fillRect(0, 0, VIEW.width, VIEW.height);
  const place = songPlace() ?? (moving ? seconds % songSeconds(choice) / songSeconds(choice) : 0);
  const notes = songNotes(choice);
  // The melody is on top, and the drums are at the bottom.
  [...PARTS].reverse().forEach((part, row) => {
    const top = row * ROW_HEIGHT;
    context.fillStyle = row % 2 ? '#221f45' : '#28244f';
    context.fillRect(0, top, VIEW.width, ROW_HEIGHT);
    const own = notes.filter((note) => note.part === part);
    const heights = own.map((note) => note.key ?? { kick: 0, low: 0, snare: 1, high: 1, hat: 2 }[note.sound]);
    const lowest = Math.min(...heights);
    const range = Math.max(1, Math.max(...heights) - lowest);
    own.forEach((note, i) => {
      const start = note.start / STEPS_IN_SONG;
      const long = Math.max(0.008, note.long / STEPS_IN_SONG);
      const sounds = moving && switchedOn.has(part) && place >= start && place < start + long;
      context.fillStyle = switchedOn.has(part) ? PART_COLOURS[part] : OFF_COLOUR;
      if (sounds) context.fillStyle = '#ffffff';
      const height = sounds ? 20 : 14;
      context.fillRect(start * VIEW.width + 1, top + ROW_HEIGHT - 26 - (heights[i] - lowest) / range * (ROW_HEIGHT - 46), long * VIEW.width - 3, height);
    });
  });
  context.fillStyle = '#ffffff';
  context.fillRect(place * VIEW.width - 2, 0, 4, VIEW.height);
}

/* ---------- Sound effects: how loud it is over time ---------- */
const BARS = 96;
let shown = null;

function loudnessBars(buffer) {
  const samples = buffer.getChannelData(0);
  const size = Math.floor(samples.length / BARS);
  const bars = Array.from({ length: BARS }, (_, i) => {
    let loudest = 0;
    for (let j = i * size; j < (i + 1) * size; j++) loudest = Math.max(loudest, Math.abs(samples[j]));
    return loudest;
  });
  const top = Math.max(...bars, 0.01);
  return bars.map((bar) => bar / top);
}

function paintSound(context, { moving }, seconds) {
  context.fillStyle = '#1b1838';
  context.fillRect(0, 0, VIEW.width, VIEW.height);
  if (!shown) return;
  const place = moving ? seconds / shown.seconds : 1;
  shown.bars.forEach((bar, i) => {
    const height = Math.max(6, bar * (VIEW.height - 90));
    context.fillStyle = i / BARS <= place ? '#ffd23d' : '#6b67a0';
    context.fillRect(20 + i * (VIEW.width - 40) / BARS, (VIEW.height - height) / 2, (VIEW.width - 40) / BARS - 3, height);
  });
}

export const SOUND_TRIES = {
  music: {
    paint: paintMusic, playButton: true,
    start: ({ choice, switchedOn }) => playSong(choice, switchedOn),
    changed({ choice, switchedOn, moving }, what) {
      if (!moving) return;
      if (what === 'switch') changeParts(switchedOn);
      else playSong(choice, switchedOn);
    },
    stop: stopSong,
  },
  sound: {
    paint: paintSound, playButton: true,
    // The picture needs the finished sound, so the page waits for it.
    async prepare(state) {
      const { choice, more } = state;
      const buffer = await makeSound(choice, more);
      // People already chose another sound while this one was made.
      if (state.choice !== choice || state.more !== more) return 0;
      shown = { bars: loudnessBars(buffer), seconds: buffer.duration, buffer };
      return buffer.duration;
    },
    start: () => { if (shown) playBuffer(shown.buffer); },
    playsAtOnce: true,
    stop: stopSound,
  },
};
