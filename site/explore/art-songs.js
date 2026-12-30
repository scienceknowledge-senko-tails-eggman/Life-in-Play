/*
 * Art Quest — Songs
 * What it does: Describes ten short songs, one for each genre, and turns them into a list of notes. There is no sound code here.
 * Branch: main
 * Connects to: ./art-music.js, ./art-try-sounds.js, tests/art-quest.test.mjs
 */
export const PARTS = ['drums', 'bass', 'chords', 'melody'];
const BARS = 4;
const STEPS_IN_BAR = 16;
const STEPS = BARS * STEPS_IN_BAR;

// How many piano keys each step of a scale is above its first note.
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  // Hijaz, a scale of Arabic music. The wide jump from 1 to 4 gives it its colour.
  hijaz: [0, 1, 4, 5, 7, 8, 10],
};

/*
 * How to read a song:
 * - `chords` has one chord for each of the 4 bars. 0 is the first note of the scale.
 * - Every pattern is one bar with 16 steps. A dot is silence.
 * - In drums, x is a hit. In `bass` and `strum`, a number is a note of the chord: 0 first, 1 third, 2 fifth, 3 eighth.
 * - `ring` is how many steps a chord sounds. Without it, a chord is short.
 * - `melody` has 8 steps for each bar. A number is a step of the scale, and - holds the note before.
 */
export const SONGS = {
  classical: { tempo: 92, key: 60, scale: 'major', chords: [0, 4, 5, 3], drums: {}, bass: '0.......2.......', strum: '..1.2.3...1.2.3.', ring: 4, melody: '4-2-0-2- 1-4-6-4- 5-4-2-0- 3-2-1---', tones: { bass: 'soft', chords: 'pluck', melody: 'string' } },
  rock: { tempo: 126, key: 52, scale: 'minor', chords: [0, 5, 2, 6], drums: { kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' }, bass: '0.0.0.0.0.0.0.0.', strum: 'x.x...x.x.x...x.', melody: '0.0.2.4- 4.2.0--- 2.2.4.7- 6-4-2---', tones: { bass: 'buzz', chords: 'rough', melody: 'rough' } },
  hiphop: { tempo: 86, key: 57, scale: 'minor', chords: [0, 0, 5, 4], drums: { kick: 'x..x......x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.xxx.' }, bass: '0..0......0.....', strum: 'x.......x.......', ring: 7, melody: '....4.2. 0...2.0. ....5.4. 2...1---', tones: { bass: 'deep', chords: 'soft', melody: 'pluck' } },
  jazz: { tempo: 132, key: 58, scale: 'major', swing: true, chords: [1, 4, 0, 5], drums: { kick: '................', snare: '......x.......x.', hat: 'x...x.x.x...x.x.' }, bass: '0...1...2...3...', strum: '......x.......x.', melody: '..3.5.4- 2.1.--.. ..2.4.6- 5.4.2---', tones: { bass: 'pluckLow', chords: 'soft', melody: 'reed' } },
  reggae: { tempo: 76, key: 55, scale: 'major', chords: [0, 3, 0, 4], drums: { kick: '........x.......', snare: '........x.......', hat: 'x.x.x.x.x.x.x.x.' }, bass: '0..0..2.....1.0.', strum: '....x.......x...', melody: '4--.2.0. ....0.2. 4--.5.4. 2---....', tones: { bass: 'deep', chords: 'short', melody: 'reed' } },
  arabic: { tempo: 98, key: 50, scale: 'hijaz', chords: [0, 0, 1, 0], drums: { low: 'x.......x.......', high: '..x...x.....x...' }, bass: '0.......0.......', strum: '................', melody: '0-1-2-3- 2-1-0--- 4-5-4-3- 2-1-0---', tones: { bass: 'soft', chords: 'soft', melody: 'oud' } },
  house: { tempo: 124, key: 57, scale: 'minor', chords: [0, 5, 3, 4], drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.' }, bass: '..0...0...0..0.0', strum: 'x..x..x...x.....', melody: '4.4.2.4. ........ 5.5.4.2. ........', tones: { bass: 'buzz', chords: 'short', melody: 'pluck' } },
  fast: { tempo: 172, key: 53, scale: 'minor', chords: [0, 0, 5, 6], drums: { kick: 'x.........x.....', snare: '....x..x.x..x...', hat: 'x.x.x.x.x.x.x.x.' }, bass: '0.......0.....2.', strum: 'x...............', ring: 15, melody: '4------- 2---1--- 0------- ----....', tones: { bass: 'deep', chords: 'string', melody: 'string' } },
  ambient: { tempo: 60, key: 60, scale: 'major', chords: [0, 5, 3, 4], drums: {}, bass: '0...............', strum: 'x...............', ring: 15, melody: '4------- 2---.... 5------- 4---....', tones: { bass: 'soft', chords: 'string', melody: 'soft' } },
  chip: { tempo: 140, key: 60, scale: 'major', chords: [0, 5, 3, 4], drums: { kick: 'x.......x.......', hat: '....x.......x.x.' }, bass: '0.3.0.3.0.3.0.3.', strum: '0123012301230123', melody: '0.2.4.7. 5-4-2-.. 3.5.7.5. 4-6-7-..', tones: { bass: 'square', chords: 'thin', melody: 'square' } },
};

/** The piano key number of a step in a scale. Steps above 6 go into the next octave (8 notes higher). */
function pianoKey(song, step) {
  const scale = SCALES[song.scale];
  return song.key + scale[step % scale.length] + 12 * Math.floor(step / scale.length);
}

const chordStep = (chord, note) => chord + [0, 2, 4, 7][note];

export const songSeconds = (id) => STEPS * 60 / SONGS[id].tempo / 4;

/**
 * Every note of a song as { part, sound, start, long, key }.
 * `start` and `long` are counted in steps. Drums have a `sound` and no `key`.
 */
export function songNotes(id) {
  const song = SONGS[id];
  const notes = [];
  // Swing makes the second half of each beat come a little later.
  const placed = (step) => (song.swing && step % 4 === 2 ? step + 0.7 : step);
  song.chords.forEach((chord, bar) => {
    const first = bar * STEPS_IN_BAR;
    for (const [sound, pattern] of Object.entries(song.drums)) {
      [...pattern].forEach((sign, step) => { if (sign === 'x') notes.push({ part: 'drums', sound, start: first + placed(step), long: 1 }); });
    }
    [...song.bass].forEach((sign, step) => {
      if (sign === '.') return;
      const rest = song.bass.slice(step + 1).search(/\d/);
      const long = rest === -1 ? STEPS_IN_BAR - step : rest + 1;
      notes.push({ part: 'bass', start: first + placed(step), long: Math.min(8, long), key: pianoKey(song, chordStep(chord, Number(sign))) - 24 });
    });
    [...song.strum].forEach((sign, step) => {
      if (sign === '.') return;
      const strings = sign === 'x' ? [0, 1, 2] : [Number(sign)];
      for (const note of strings) notes.push({ part: 'chords', start: first + placed(step), long: song.ring || 2, key: pianoKey(song, chordStep(chord, note)) });
    });
  });
  const signs = [...song.melody.replaceAll(' ', '')];
  signs.forEach((sign, i) => {
    if (sign === '.' || sign === '-') return;
    let long = 1;
    while (signs[i + long] === '-') long++;
    notes.push({ part: 'melody', start: placed(i * 2), long: long * 2, key: pianoKey(song, Number(sign)) + 12 });
  });
  return notes;
}

export const STEPS_IN_SONG = STEPS;
