/*
 * Art Quest — Pictures to play with
 * What it does: Paints what people change in the parts about stories, drawing, design, photos, 3D and special effects.
 * Branch: main
 * Connects to: ./art-try.js, ./art-scene.js, ./art-brushes.js
 */
import { t } from './i18n.js';
import { BRUSHES, box, circle, COLOURS, darker, lighter, mixColours, starShape, steadyChance, trace } from './art-brushes.js';
import { paintPip, paintWorld, VIEW } from './art-scene.js';
import { WORLD } from './art-game-rules.js';

const FONT = '"Game Title", "Game Text", ui-rounded, system-ui, sans-serif';
const PIP_FINDS = { camera: 380, pip: { x: 760, y: WORLD.ground, pose: 'cheer', feeling: 'happy' } };

function makeCanvas() {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, VIEW);
  return canvas;
}

/* ---------- Stories ---------- */
const STORY_SCENES = {
  story: { colours: COLOURS.night, pip: { x: 700, y: WORLD.ground, pose: 'stand', feeling: 'calm' } },
  poem: { colours: COLOURS.night, look: 'water', pip: { x: 700, y: WORLD.ground, pose: 'droop', feeling: 'sad' } },
  script: { colours: COLOURS.night, pip: { x: 700, y: WORLD.ground, pose: 'shrink', feeling: 'scared' } },
  choice: { colours: COLOURS.night, pip: { x: 700, y: WORLD.ground, pose: 'wide', feeling: 'calm' } },
  advert: { colours: COLOURS.day, pip: { x: 700, y: WORLD.ground, pose: 'cheer', feeling: 'happy' } },
  fact: { colours: COLOURS.night, look: 'flat', pip: { x: 700, y: WORLD.ground, pose: 'tall', feeling: 'proud' } },
};

function paintStory(context, { choice }) {
  paintWorld(context, { camera: 380, trees: true, found: new Set([0, 1]), ...STORY_SCENES[choice], glow: true });
  const glow = context.createRadialGradient(430, 408, 4, 430, 408, 90);
  glow.addColorStop(0, '#ffe27acc');
  glow.addColorStop(1, '#ffe27a00');
  context.fillStyle = glow;
  context.fillRect(330, 310, 200, 200);
  BRUSHES.cartoon(context, starShape(430, 416, 24, 0.3), COLOURS.day.star, COLOURS.day.ink);
}

/* ---------- Drawing: styles, and zooming in on dots or shapes ---------- */
const ZOOM = 6;
const DOT_SIZE = 8;
const zoomCorner = { x: PIP_FINDS.pip.x - PIP_FINDS.camera - VIEW.width / ZOOM / 2, y: WORLD.ground - 118 };
let dotPicture;

function paintZoomedDots(context, options) {
  dotPicture ||= document.createElement('canvas');
  dotPicture.width = VIEW.width / DOT_SIZE;
  dotPicture.height = VIEW.height / DOT_SIZE;
  const small = dotPicture.getContext('2d');
  small.scale(1 / DOT_SIZE, 1 / DOT_SIZE);
  // Eight times fewer dots, so people can see the squares.
  paintWorld(small, { ...options, look: options.look === 'pixel' ? 'flat' : options.look });
  context.imageSmoothingEnabled = false;
  context.drawImage(dotPicture, zoomCorner.x / DOT_SIZE, zoomCorner.y / DOT_SIZE, dotPicture.width / ZOOM, dotPicture.height / ZOOM, 0, 0, VIEW.width, VIEW.height);
  context.imageSmoothingEnabled = true;
}

function paintZoomedShapes(context, options) {
  context.save();
  context.scale(ZOOM, ZOOM);
  context.translate(-zoomCorner.x, -zoomCorner.y);
  paintWorld(context, { ...options, look: options.look === 'pixel' ? 'flat' : options.look });
  context.restore();
}

function paintDrawing(context, { choice, switchedOn }) {
  const options = { ...PIP_FINDS, look: choice };
  const both = switchedOn.has('dots') && switchedOn.has('lines');
  if (!switchedOn.size) { paintWorld(context, options); return; }
  if (switchedOn.has('dots')) paintZoomedDots(context, options);
  if (!switchedOn.has('lines')) return;
  context.save();
  if (both) { trace(context, box(VIEW.width / 2, 0, VIEW.width / 2, VIEW.height)); context.clip(); }
  paintZoomedShapes(context, options);
  context.restore();
  if (both) paintDivider(context, VIEW.width / 2);
}

function paintDivider(context, x) {
  context.fillStyle = '#ffffff';
  context.fillRect(x - 3, 0, 6, VIEW.height);
  context.fillStyle = '#1d1540';
  context.fillRect(x - 1, 0, 2, VIEW.height);
}

/* ---------- Design: a messy start screen that people repair ---------- */
const SCREEN_COLOURS = {
  mixed: { back: '#8fdc5c', title: '#e0218a', main: '#00a2c7', other: '#ffdf2b', words: '#5a2d00' },
  warm: { back: '#fff0dc', title: '#b3261e', main: '#e2571f', other: '#ffd08a', words: '#5a1f0a' },
  cool: { back: '#e3f1ff', title: '#24358f', main: '#2f6fe0', other: '#bcd9ff', words: '#152457' },
  opposite: { back: '#12305e', title: '#ff9d3c', main: '#ff9d3c', other: '#2b578f', words: '#ffffff' },
};
const MESSY_PLACES = [{ x: 190, y: 190 }, { x: 70, y: 236 }, { x: 285, y: 282 }, { x: 120, y: 328 }];

function paintDesign(context, { choice, switchedOn }) {
  const colours = SCREEN_COLOURS[choice];
  // Without contrast, words almost have the colour of the place behind them.
  const words = (colour, back) => (switchedOn.has('contrast') ? colour : mixColours(back, colour, 0.3));
  context.fillStyle = colours.back;
  context.fillRect(0, 0, VIEW.width, VIEW.height);
  const names = [t('Star night'), t('Play'), t('Sound'), t('Leave')];
  const sizes = switchedOn.has('size') ? [82, 46, 28, 28] : [36, 36, 36, 36];
  let y = switchedOn.has('space') ? 150 : 178;
  names.forEach((name, i) => {
    const x = switchedOn.has('line') ? 96 : MESSY_PLACES[i].x;
    const isButton = i > 0;
    context.font = `${sizes[i]}px ${FONT}`;
    context.textAlign = 'left';
    context.textBaseline = 'middle';
    const width = context.measureText(name).width;
    const back = i === 1 ? colours.main : colours.other;
    if (isButton) {
      context.fillStyle = back;
      context.beginPath();
      context.roundRect(x - 22, y - sizes[i] * 0.8, width + 44, sizes[i] * 1.6, 16);
      context.fill();
    }
    const strong = i === 1 ? '#ffffff' : colours.words;
    context.fillStyle = isButton ? words(choice === 'opposite' && i === 1 ? '#12203c' : strong, back) : words(colours.title, colours.back);
    context.fillText(name, x, y);
    y += switchedOn.has('space') ? sizes[i] * 0.8 + 62 : 46;
  });
  const draw = (points, colour) => BRUSHES.cartoon(context, points, colour, COLOURS.day.ink);
  draw(circle(735, 285, 158), switchedOn.has('contrast') ? lighter(colours.main, 0.45) : colours.back);
  context.save();
  context.translate(735, 390);
  context.scale(2.1, 2.1);
  paintPip(context, draw, COLOURS.day, { x: 0, y: 0, pose: 'cheer', feeling: 'happy' });
  context.restore();
}

/* ---------- Photos: the first picture and the changed one, side by side ---------- */
let ownPhoto = null;

/** The game keeps the moment here when somebody presses the camera button. */
export function keepPhoto(options) {
  ownPhoto = options;
}

/*
 * What can be wrong with a photo, and how much each edit helps.
 * `spoil` changes the first picture. `amount` goes from 0 to 1.
 * A dot has a red, a green and a blue part from 0 to 255.
 */
const grey = (dot) => dot[0] * 0.3 + dot[1] * 0.59 + dot[2] * 0.11;
const EDITS = {
  light: { spoil: (dot) => dot.map((part) => part * 0.38), edit: (dot, amount) => dot.map((part) => part * (1 + amount * 1.9)) },
  contrast: { spoil: (dot) => dot.map((part) => 105 + part * 0.32), edit: (dot, amount) => dot.map((part) => 128 + (part - 150) * (1 + amount * 2.6)) },
  colour: { spoil: (dot) => dot.map((part) => grey(dot) + (part - grey(dot)) * 0.28), edit: (dot, amount) => dot.map((part) => grey(dot) + (part - grey(dot)) * (1 + amount * 4)) },
  warm: { spoil: ([red, green, blue]) => [red * 0.68, green * 0.86, blue * 1.12 + 22], edit: ([red, green, blue], amount) => [red * (1 + amount * 0.62), green * (1 + amount * 0.18), blue * (1 - amount * 0.24)] },
  grade: { edit: ([red, green, blue], amount) => [red * (1 - amount * 0.72), green * (1 - amount * 0.5), blue * (1 - amount * 0.2) + 22 * amount] },
};
const OTHER_WORLDS = {
  remove: () => ({ trees: false }),
  mars: () => ({ colours: COLOURS.mars, trees: false, houses: false }),
  wings: ({ pip }) => ({ pip: { ...pip, wings: true, boxed: false } }),
};
let firstPicture;
let changedPicture;

function changeDots(canvas, change) {
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const picture = context.getImageData(0, 0, VIEW.width, VIEW.height);
  const { data } = picture;
  for (let i = 0; i < data.length; i += 4) {
    const [red, green, blue] = change([data[i], data[i + 1], data[i + 2]]);
    data[i] = red;
    data[i + 1] = green;
    data[i + 2] = blue;
  }
  context.putImageData(picture, 0, 0);
}

function paintPhoto(context, { choice, amount, second }) {
  const options = ownPhoto || { ...PIP_FINDS, depth: true, glow: true };
  const strength = amount / 100;
  firstPicture ||= makeCanvas();
  changedPicture ||= makeCanvas();
  const first = firstPicture.getContext('2d', { willReadFrequently: true });
  const changed = changedPicture.getContext('2d', { willReadFrequently: true });
  paintWorld(first, options);
  const recipe = EDITS[choice];
  if (recipe?.spoil) changeDots(firstPicture, recipe.spoil);
  changed.globalAlpha = 1;
  changed.drawImage(firstPicture, 0, 0);
  if (recipe) changeDots(changedPicture, (dot) => recipe.edit(dot, strength));
  if (OTHER_WORLDS[choice]) {
    const other = makeCanvas();
    paintWorld(other.getContext('2d'), { ...options, ...OTHER_WORLDS[choice](options) });
    changed.globalAlpha = strength;
    changed.drawImage(other, 0, 0);
  }
  if (choice === 'crop') {
    const size = 1 - strength * 0.66;
    const middle = options.pip.x - options.camera;
    const left = Math.min(VIEW.width * (1 - size), Math.max(0, middle - VIEW.width * size / 2));
    const top = Math.min(VIEW.height * (1 - size), Math.max(0, options.pip.y - 50 - VIEW.height * size / 2));
    changed.drawImage(firstPicture, left, top, VIEW.width * size, VIEW.height * size, 0, 0, VIEW.width, VIEW.height);
  }
  const split = VIEW.width * second / 100;
  context.drawImage(changedPicture, 0, 0);
  if (split > 0) context.drawImage(firstPicture, 0, 0, split, VIEW.height, 0, 0, split, VIEW.height);
  if (split > 0 && split < VIEW.width) paintDivider(context, split);
}

/* ---------- 3D: a rocket, turned around its middle like on a potter's wheel ---------- */
// Each ring of the rocket: how wide it is, how high it is, and the colour of the part above it.
const ROCKET_RINGS = [
  { wide: 46, high: -150, colour: '#5b5f78' }, { wide: 58, high: -112, colour: '#f4f1ff' }, { wide: 74, high: -20, colour: '#f4f1ff' },
  { wide: 70, high: 50, colour: '#ff405c' }, { wide: 48, high: 118, colour: '#ff405c' }, { wide: 3, high: 185, colour: '#ff405c' },
];
const FIN = [[60, -70], [128, -165], [128, -190], [50, -130]];
const PLAIN_GREY = '#b9bccb';
const TILT = 0.3;
const LIGHT_FROM = [-0.55, 0.62, 0.56];

/* Turns a place in space and tilts it towards the person who looks. */
function turnPoint([x, y, z], turn) {
  const across = x * Math.cos(turn) + z * Math.sin(turn);
  const near = z * Math.cos(turn) - x * Math.sin(turn);
  return [across, y * Math.cos(TILT) - near * Math.sin(TILT) * -1, near * Math.cos(TILT) - y * Math.sin(TILT)];
}

export function rocketFaces(sides) {
  const place = ({ wide, high }, side) => [Math.cos(2 * Math.PI * side / sides) * wide, high, Math.sin(2 * Math.PI * side / sides) * wide];
  const faces = [];
  for (let i = 0; i + 1 < ROCKET_RINGS.length; i++) {
    for (let side = 0; side < sides; side++) {
      const [low, high] = [ROCKET_RINGS[i], ROCKET_RINGS[i + 1]];
      faces.push({ colour: low.colour, points: [place(low, side), place(low, side + 1), place(high, side + 1), place(high, side)] });
    }
  }
  for (let fin = 0; fin < 3; fin++) {
    const angle = 2 * Math.PI * fin / 3 + 0.3;
    faces.push({ colour: '#7a4bff', twoSided: true, points: FIN.map(([wide, high]) => [Math.cos(angle) * wide, high, Math.sin(angle) * wide]) });
  }
  return faces;
}

/* The direction in which a face looks. */
function facingOf([first, second, , last]) {
  const along = second.map((part, i) => part - first[i]);
  const up = last.map((part, i) => part - first[i]);
  const facing = [along[1] * up[2] - along[2] * up[1], along[2] * up[0] - along[0] * up[2], along[0] * up[1] - along[1] * up[0]];
  const long = Math.hypot(...facing) || 1;
  return facing.map((part) => -part / long);
}

function paintModel(context, { choice, amount }) {
  const stage = ['points', 'faces', 'smooth', 'paint', 'light'].indexOf(choice);
  const turn = amount * Math.PI / 180;
  context.fillStyle = stage === 4 ? '#2b2a5c' : '#eef0fa';
  context.fillRect(0, 0, VIEW.width, VIEW.height);
  if (stage === 4) {
    const lamp = context.createRadialGradient(330, 130, 20, 420, 260, 620);
    lamp.addColorStop(0, '#8d8af0');
    lamp.addColorStop(1, '#2b2a5c');
    context.fillStyle = lamp;
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    context.fillStyle = '#00000055';
    context.beginPath();
    context.ellipse(540, 476, 150, 24, 0, 0, Math.PI * 2);
    context.fill();
  }
  const faces = rocketFaces(stage < 2 ? 6 : 26).map(({ points, ...face }) => {
    const turned = points.map((point) => turnPoint(point, turn));
    return { ...face, turned, near: turned.reduce((sum, [, , z]) => sum + z, 0) / turned.length };
  });
  // Paint far faces first, so near ones cover them.
  faces.sort((first, second) => first.near - second.near);
  for (const { turned, colour, twoSided } of faces) {
    const flat = turned.map(([x, y]) => [VIEW.width / 2 + x * 1.18, VIEW.height / 2 + 6 - y * 1.18]);
    if (stage === 0) {
      trace(context, flat);
      context.strokeStyle = '#7a4bff';
      context.lineWidth = 2;
      context.stroke();
      context.fillStyle = '#1d1540';
      for (const [x, y] of flat) context.fillRect(x - 4, y - 4, 8, 8);
      continue;
    }
    const facing = facingOf(turned);
    const light = facing.reduce((sum, part, i) => sum + part * LIGHT_FROM[i], 0);
    const bright = twoSided ? Math.abs(light) : light;
    let fill = stage < 3 ? mixColours(PLAIN_GREY, '#ffffff', Math.max(0, bright) * 0.5) : colour;
    if (stage === 4) fill = bright > 0 ? lighter(darker(colour, 0.34 * (1 - bright)), Math.max(0, bright - 0.86) * 4) : darker(colour, 0.36 - bright * 0.42);
    const edge = { 1: '#4b4f6b', 2: '#8f93aa' }[stage] || fill;
    trace(context, flat);
    context.fillStyle = fill;
    context.fill();
    context.strokeStyle = edge;
    context.lineWidth = stage === 1 ? 2.5 : 1;
    context.stroke();
  }
}

/* ---------- Special effects: one film scene, built in layers ---------- */
const FILM_WORLD = { camera: 1420, look: 'flat', colours: COLOURS.night, sun: false, found: new Set([0, 1, 2, 3, 4]) };

function paintShip(context, { x, y, belongs }) {
  const body = belongs ? '#6f78b8' : '#e8ecff';
  if (belongs) {
    const beam = context.createLinearGradient(0, y, 0, y + 260);
    beam.addColorStop(0, '#d9fff0aa');
    beam.addColorStop(1, '#d9fff000');
    context.fillStyle = beam;
    trace(context, [[x - 40, y + 20], [x + 40, y + 20], [x + 130, y + 260], [x - 130, y + 260]]);
    context.fill();
  }
  BRUSHES.flat(context, circle(x, y - 26, 58, 40, 0.8), belongs ? '#9adfe0' : '#c9ffff');
  BRUSHES.flat(context, circle(x, y, 142, 48, 0.26), body);
  BRUSHES.flat(context, circle(x, y + 9, 118, 48, 0.2), darker(body, 0.3));
  for (let i = -2; i <= 2; i++) BRUSHES.flat(context, circle(x + i * 46, y + 12 - Math.abs(i) * 4, 8), '#ffe27a');
  if (belongs) return;
  // Without compositing, the ship looks like a sticker.
  context.strokeStyle = '#ffffff';
  context.lineWidth = 7;
  trace(context, circle(x, y, 146, 48, 0.3));
  context.stroke();
}

function paintSmoke(context, x, seconds) {
  for (let i = 0; i < 34; i++) {
    const age = (steadyChance(i) + seconds * 0.35) % 1;
    const side = steadyChance(i + 60) * 2 - 1;
    context.fillStyle = `rgba(214, 220, 255, ${0.34 * (1 - age)})`;
    context.beginPath();
    context.arc(x + side * (60 + age * 190), WORLD.ground - 8 - age * 60 * steadyChance(i + 30), 14 + age * 34, 0, Math.PI * 2);
    context.fill();
  }
}

/* The bolt stays still. Flashing light can make people ill. */
function paintLightning(context) {
  context.save();
  context.strokeStyle = '#f7f4ff';
  context.shadowColor = '#b9a8ff';
  context.shadowBlur = 24;
  context.lineWidth = 5;
  context.lineJoin = 'miter';
  context.beginPath();
  for (const [x, y] of [[180, 0], [150, 84], [196, 110], [138, 214], [176, 232], [120, 336]]) context.lineTo(x, y);
  context.stroke();
  context.restore();
}

function paintFilm(context, switchedOn, seconds) {
  paintWorld(context, FILM_WORLD);
  const x = 560 + Math.sin(seconds * 0.7) * 34;
  const y = 170 + Math.sin(seconds * 1.1) * 10;
  if (switchedOn.has('ship')) paintShip(context, { x, y, belongs: switchedOn.has('place') });
  if (switchedOn.has('ship') && switchedOn.has('place')) {
    // The hill goes in front, so the ship is behind it.
    BRUSHES.flat(context, circle(690, WORLD.ground + 40, 250, 60, 0.92), COLOURS.night.near);
    BRUSHES.flat(context, box(0, WORLD.ground, VIEW.width, 30), COLOURS.night.ground);
    BRUSHES.flat(context, box(0, WORLD.ground + 30, VIEW.width, 80), COLOURS.night.dirt);
  }
  if (switchedOn.has('smoke')) { paintSmoke(context, x, seconds); paintLightning(context); }
}

/* The second shot: very close to Pip, who looks up. */
function paintLookUp(context) {
  context.fillStyle = '#1b2157';
  context.fillRect(0, 0, VIEW.width, VIEW.height);
  context.save();
  context.translate(VIEW.width / 2, 700);
  context.scale(5.2, 5.2);
  const colours = { ...COLOURS.night, pip: '#070618' };
  paintPip(context, (points, colour) => BRUSHES.flat(context, points, colour), colours, { x: 0, y: 0, pose: 'shrink', feeling: 'scared' });
  context.restore();
}

const SHOT_SECONDS = 3;

function paintEffects(context, { switchedOn, moving }, seconds) {
  const showsSecondShot = switchedOn.has('cut') && moving && Math.floor(seconds / SHOT_SECONDS) % 2 === 1;
  if (showsSecondShot) paintLookUp(context);
  else paintFilm(context, switchedOn, seconds);
  if (switchedOn.has('cut') && !moving) {
    // A still picture cannot cut, so both shots are shown at the same time.
    context.save();
    context.translate(630, 40);
    context.scale(0.3, 0.3);
    trace(context, box(0, 0, VIEW.width, VIEW.height));
    context.clip();
    paintLookUp(context);
    context.restore();
    context.strokeStyle = '#ffffff';
    context.lineWidth = 5;
    context.strokeRect(630, 40, VIEW.width * 0.3, VIEW.height * 0.3);
  }
  if (switchedOn.has('mood')) {
    context.save();
    context.globalCompositeOperation = 'multiply';
    context.fillStyle = '#5fb3b0';
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    context.restore();
    context.fillStyle = '#000000';
    context.fillRect(0, 0, VIEW.width, 46);
    context.fillRect(0, VIEW.height - 46, VIEW.width, 46);
  }
  if (switchedOn.has('title') && !showsSecondShot) {
    const arrived = moving ? Math.min(1, seconds % (SHOT_SECONDS * 2) / 0.8) : 1;
    context.font = `64px ${FONT}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = '#ffffff';
    context.fillText(t('Star night'), VIEW.width / 2 - (1 - arrived) ** 3 * 700, 400);
  }
}

export const PICTURE_TRIES = {
  story: { paint: paintStory },
  draw: { paint: paintDrawing },
  design: { paint: paintDesign },
  photo: { paint: paintPhoto },
  model: { paint: paintModel },
  effects: { paint: paintEffects, moves: true },
};
