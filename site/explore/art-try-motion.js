/*
 * Art Quest — Movement to play with
 * What it does: Paints what people change in the parts about animation, acting and video.
 * Branch: main
 * Connects to: ./art-try.js, ./art-scene.js, ./art-brushes.js, ./art-sounds.js
 */
import { BRUSHES, box, circle, COLOURS, starShape, steadyChance } from './art-brushes.js';
import { paintPip, paintWorld, pipJoints, VIEW } from './art-scene.js';
import { playByName, stopSound } from './art-sounds.js';
import { WORLD } from './art-game-rules.js';

const FULL_TURN = Math.PI * 2;
const FLOOR = 430;
const cartoon = (context) => (points, colour) => BRUSHES.cartoon(context, points, colour, COLOURS.day.ink);

function paintStage(context, back = '#eef0fa', floor = '#d3d8ee') {
  context.fillStyle = back;
  context.fillRect(0, 0, VIEW.width, VIEW.height);
  context.fillStyle = floor;
  context.fillRect(0, FLOOR, VIEW.width, VIEW.height - FLOOR);
}

function paintBigPip(context, size, pip) {
  context.save();
  context.translate(pip.x, pip.y);
  context.scale(size, size);
  paintPip(context, cartoon(context), COLOURS.day, { ...pip, x: 0, y: 0 });
  context.restore();
}

/* ---------- Animation ---------- */
const STEP_SPEED = 9;

const MOVES = {
  frames(context, seconds) {
    const place = (time) => ({ x: 100 + (time * 210) % 760, y: FLOOR, pose: 'run', step: time * STEP_SPEED });
    // Two older pictures shine through, like thin paper on a lamp.
    for (const [age, strength] of [[0.24, 0.14], [0.12, 0.28]]) {
      if (seconds < age) continue;
      context.globalAlpha = strength;
      paintBigPip(context, 2, place(seconds - age));
      context.globalAlpha = 1;
    }
    paintBigPip(context, 2, place(seconds));
  },
  keys(context, seconds) {
    const points = [[130, FLOOR - 40], [480, 110], [830, FLOOR - 40]];
    const time = seconds % 3 / 3;
    const place = (amount) => [points[0][0] + (points[2][0] - points[0][0]) * amount, points[0][1] - Math.sin(Math.PI * amount) * (points[0][1] - points[1][1])];
    context.fillStyle = '#9aa0c4';
    for (let i = 1; i < 24; i++) context.fillRect(place(i / 24)[0] - 3, place(i / 24)[1] - 3, 6, 6);
    points.forEach(([x, y], i) => {
      BRUSHES.cartoon(context, circle(x, y, 44), '#ffffff', '#7a4bff');
      context.fillStyle = '#4a2f9b';
      context.font = '700 26px ui-rounded, system-ui, sans-serif';
      context.textAlign = 'center';
      context.fillText(String(i + 1), x, y - 56);
    });
    BRUSHES.cartoon(context, circle(...place(time), 36), COLOURS.day.cloth, COLOURS.day.ink);
  },
  puppet(context, seconds) {
    const size = 3.5;
    const step = seconds * STEP_SPEED * 0.6;
    context.globalAlpha = 0.45;
    paintBigPip(context, size, { x: 480, y: FLOOR, pose: 'run', step });
    context.globalAlpha = 1;
    paintBones(context, { x: 480, y: FLOOR, size, step });
  },
  clay(context, seconds, frame) {
    const shake = (more) => (steadyChance(frame + more) - 0.5) * 8;
    const x = 120 + (seconds * 130) % 720;
    const hop = Math.abs(Math.sin(seconds * 5)) * 50;
    const draw = (points, colour) => BRUSHES.flat(context, points, colour);
    draw(circle(x + shake(1), FLOOR - 62 - hop + shake(2), 66 + shake(3) / 2, 18, 0.92), '#d9703c');
    draw(circle(x - 14 + shake(1), FLOOR - 84 - hop + shake(2), 22), '#e68a5b');
    for (const side of [2, 40]) draw(circle(x + side + shake(4), FLOOR - 74 - hop + shake(5), 8), '#2b1408');
  },
  physics(context, seconds) {
    const time = seconds % 4;
    // Each bounce is lower than the one before: [when it starts, how long it takes, how high it goes].
    const bounces = [[-0.6, 1.2, 330], [0.6, 0.94, 200], [1.54, 0.72, 118], [2.26, 0.52, 62], [2.78, 0.36, 28]];
    const now = bounces.find(([start, long]) => time < start + long);
    const part = now ? (time - now[0]) / now[1] : 0;
    const height = now ? 4 * part * (1 - part) * now[2] : 0;
    const squash = height < 14 && now ? 0.2 : 0;
    BRUSHES.cartoon(context, circle(300 + Math.min(time, 3.14) * 130, FLOOR - 48 * (1 - squash) - height, 48 * (1 + squash), 30, (1 - squash) / (1 + squash)), '#ff8a3c', COLOURS.day.ink);
  },
  letters(context, seconds) {
    const time = seconds % 3;
    context.font = '190px "Game Title", ui-rounded, system-ui, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    [...'PIP'].forEach((letter, i) => {
      const part = Math.min(1, Math.max(0, (time - i * 0.22) / 0.5));
      // Goes a little too far and comes back. That feels lively.
      const size = part === 1 ? 1 : part * (1 + Math.sin(part * Math.PI) * 0.5);
      if (!size) return;
      context.save();
      context.translate(270 + i * 150, 260);
      context.scale(size, size);
      context.fillStyle = ['#7a4bff', '#e2571f', '#0b7a3b'][i];
      context.fillText(letter, 0, 0);
      context.restore();
    });
    const turn = Math.min(1, Math.max(0, (time - 0.9) / 0.6));
    if (turn) BRUSHES.cartoon(context, starShape(720, 260, 70 * turn, turn * FULL_TURN), COLOURS.day.star, COLOURS.day.ink);
  },
  capture(context, seconds) {
    const step = seconds * STEP_SPEED * 0.7;
    context.fillStyle = '#1b1d38';
    context.fillRect(0, 0, VIEW.width / 2, VIEW.height);
    paintBones(context, { x: 240, y: FLOOR, size: 3.2, step, onlyDots: true });
    paintBigPip(context, 3.2, { x: 720, y: FLOOR, pose: 'run', step });
  },
};

function paintBones(context, { x, y, size, step, onlyDots = false }) {
  const { hip, chest, head, feet, hands } = pipJoints('run', step);
  const place = ([across, up]) => [x + across * size, y + up * size];
  if (!onlyDots) {
    context.strokeStyle = '#e2571f';
    context.lineWidth = 7;
    for (const [from, to] of [[hip, chest], [chest, head], ...feet.map((foot) => [hip, foot]), ...hands.map((hand) => [chest, hand])]) {
      context.beginPath();
      context.moveTo(...place(from));
      context.lineTo(...place(to));
      context.stroke();
    }
  }
  for (const joint of [hip, chest, head, ...feet, ...hands]) BRUSHES.cartoon(context, circle(...place(joint), 11), '#ffffff', onlyDots ? '#35a9ff' : '#7d2806');
}

function paintMove(context, { choice, amount }, seconds) {
  // Few pictures each second means that the same picture stays longer.
  const frame = Math.floor(seconds * amount);
  paintStage(context);
  MOVES[choice](context, frame / amount, frame);
}

/* ---------- Acting ---------- */
const BODIES = { happy: 'cheer', sad: 'droop', scared: 'shrink', angry: 'wide', proud: 'tall', calm: 'stand' };
const STAGE_LIGHT = { happy: '#ffe9a8', sad: '#a9bfe8', scared: '#b3a5d8', angry: '#ffb3a0', proud: '#ffd9f0', calm: '#c9ecd9' };
const VOICE_LINES = { happy: [3, 5, 8, 10], sad: [7, 6, 4, 2], scared: [9, 10, 8, 10], angry: [2, 2, 3, 1], proud: [4, 6, 6, 8], calm: [5, 5, 5, 5] };

function paintAct(context, { choice, switchedOn, moving }, seconds) {
  paintStage(context, STAGE_LIGHT[choice], '#8a5a3c');
  const shaking = moving && choice === 'scared' && switchedOn.has('body') ? Math.sin(seconds * 38) * 4 : 0;
  const breath = moving && switchedOn.has('body') ? Math.sin(seconds * (choice === 'sad' ? 1.6 : 4)) * 0.018 : 0;
  paintBigPip(context, 3.5, { x: 400 + shaking, y: FLOOR + 14, pose: switchedOn.has('body') ? BODIES[choice] : 'stand', feeling: switchedOn.has('face') ? choice : 'none', squash: breath });
  if (!switchedOn.has('voice')) return;
  // The voice as a picture: higher bars are higher sounds.
  VOICE_LINES[choice].forEach((height, i) => {
    BRUSHES.cartoon(context, box(640 + i * 46, 350 - height * 17, 32, 16 + height * 6), '#7a4bff', COLOURS.day.ink);
  });
}

/* ---------- Video: two shots and the way between them ---------- */
export const FILM_SECONDS = 6;
const CUT_AT = 0.5;
const CHANGE_LENGTH = 0.16;
// When the sound changes, as a part of the whole film. In a J-cut it is early, and in an L-cut it is late.
export const soundChangesAt = (choice) => ({ early: 0.32, late: 0.68 }[choice] ?? CUT_AT);
const TRACK_TOP = 430;

function paintDayShot(context, time) {
  paintWorld(context, { camera: 330, pip: { x: 560 + time * 420, y: WORLD.ground, pose: 'run', step: time * 40 } });
}

function paintNightShot(context, time) {
  paintWorld(context, { camera: 1180, colours: COLOURS.night, glow: true, pip: { x: 1700 - (time - CUT_AT) * 160, y: WORLD.ground, side: -1, pose: 'droop', feeling: 'calm', step: 0 } });
}

/* A big sun and a big moon in the same place. */
function paintRoundShot(context, isDay) {
  context.fillStyle = isDay ? '#ffb45c' : '#141a4a';
  context.fillRect(0, 0, VIEW.width, VIEW.height);
  BRUSHES.flat(context, circle(480, 215, 130, 48), isDay ? '#fff0a0' : '#eceaff');
  if (!isDay) for (const [x, y, size] of [[440, 180, 24], [520, 250, 34], [500, 150, 14]]) BRUSHES.flat(context, circle(x, y, size), '#cfcdea');
}

function shifted(context, x, paint) {
  context.save();
  context.translate(x, 0);
  paint();
  context.restore();
}

/* Each way gets `change`, from 0 (first shot) to 1 (second shot), and paints both shots. */
const CHANGES = {
  fade(context, change, first, second) {
    (change < 0.5 ? first : second)();
    context.fillStyle = `rgba(0, 0, 0, ${1 - Math.abs(change - 0.5) * 2})`;
    context.fillRect(0, 0, VIEW.width, VIEW.height);
  },
  dissolve(context, change, first, second) {
    first();
    dissolveCanvas ||= Object.assign(document.createElement('canvas'), VIEW);
    second(dissolveCanvas.getContext('2d'));
    context.globalAlpha = change;
    context.drawImage(dissolveCanvas, 0, 0);
    context.globalAlpha = 1;
  },
  wipe(context, change, first, second) {
    first();
    context.save();
    context.beginPath();
    context.rect(VIEW.width * (1 - change), 0, VIEW.width, VIEW.height);
    context.clip();
    second();
    context.restore();
    context.fillStyle = '#ffffff';
    context.fillRect(VIEW.width * (1 - change) - 4, 0, 8, VIEW.height);
  },
  zoom(context, change, first, second) {
    const size = change < 0.5 ? 1 + change * 7 : 1 + (1 - change) * 1.6;
    context.save();
    context.translate(VIEW.width / 2, VIEW.height / 2);
    context.scale(size, size);
    context.translate(-VIEW.width / 2, -VIEW.height / 2);
    (change < 0.5 ? first : second)();
    context.restore();
  },
  whip(context, change, first, second) {
    const place = -VIEW.width * change;
    // Several pale copies beside each other look like a blur.
    for (const [copy, strength] of [[0, 1], [40, 0.5], [80, 0.34], [120, 0.25]]) {
      context.globalAlpha = strength;
      shifted(context, place + copy, first);
      shifted(context, place + copy + VIEW.width, second);
    }
    context.globalAlpha = 1;
  },
};
let dissolveCanvas;

function paintVideo(context, { choice, amount }) {
  const time = amount / 100;
  let first = (other = context) => paintDayShot(other, time);
  let second = (other = context) => paintNightShot(other, time);
  if (choice === 'match') { first = () => paintRoundShot(context, true); second = () => paintRoundShot(context, false); }
  // A jump cut stays in the same place, but Pip is suddenly further away.
  if (choice === 'jump') second = () => paintDayShot(context, time + 0.42);
  const change = (time - CUT_AT + CHANGE_LENGTH / 2) / CHANGE_LENGTH;
  if (CHANGES[choice] && change > 0 && change < 1) CHANGES[choice](context, change, first, second);
  else (time < CUT_AT ? first : second)();
  paintTimeline(context, choice, time);
}

/* Two rows like in an editing app: the picture above, and the sound below. */
function paintTimeline(context, choice, time) {
  context.fillStyle = '#14122c';
  context.fillRect(0, TRACK_TOP, VIEW.width, VIEW.height - TRACK_TOP);
  const left = 74;
  const wide = VIEW.width - left - 24;
  const secondColour = choice === 'jump' ? '#ffd23d' : '#8a86ff';
  const rows = [{ y: TRACK_TOP + 14, change: CUT_AT, sign: '🎞️' }, { y: TRACK_TOP + 60, change: choice === 'jump' ? 1 : soundChangesAt(choice), sign: '🔊' }];
  context.font = '26px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  for (const { y, change, sign } of rows) {
    context.fillStyle = '#ffffff';
    context.fillText(sign, 40, y + 18);
    context.fillStyle = '#ffd23d';
    context.fillRect(left, y, wide * change - 2, 36);
    context.fillStyle = secondColour;
    context.fillRect(left + wide * change + 2, y, wide * (1 - change) - 2, 36);
  }
  context.fillStyle = '#ffffff';
  context.fillRect(left + wide * time - 2, TRACK_TOP + 6, 5, 98);
}

export const MOTION_TRIES = {
  move: { paint: paintMove, moves: true },
  act: {
    paint: paintAct, moves: true, say: 'I found it!',
    changed({ choice, switchedOn }) { if (switchedOn.has('voice')) playByName('voice-' + choice); else stopSound(); },
    stop: stopSound,
  },
  video: {
    paint: paintVideo, film: FILM_SECONDS,
    // Plays the sound of the day, and later the sound of the night.
    filmMoved({ choice }, before, now) {
      const change = choice === 'jump' ? 2 : soundChangesAt(choice);
      if (before === 0) playByName('day');
      if (before < change && now >= change) playByName('night');
    },
    stop: stopSound,
  },
};
