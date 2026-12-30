/*
 * Art Quest — The world and Pip
 * What it does: Paints the small game world and Pip from plain shapes, in any style and any colours.
 * Branch: main
 * Connects to: ./art-brushes.js, ./art-game.js, ./art-game-rules.js, ./art-try-pictures.js, ./art-try-motion.js
 */
import { BRUSHES, box, circle, COLOURS, darker, lighter, limb, oneColour, starShape } from './art-brushes.js';
import { WORLD } from './art-game-rules.js';

export const VIEW = { width: 960, height: 540 };
const DOTS = { width: 160, height: 90 };
const DEPTH = 26;

/** What each style needs: the brush, its colours, and whether the picture is made of big dots. */
export const LOOKS = {
  boxes: { brush: 'boxes' }, sketch: { brush: 'sketch', paper: '#fffdf6' }, cartoon: { brush: 'cartoon' },
  flat: { brush: 'flat' }, pixel: { brush: 'flat', dots: true }, water: { brush: 'water', paper: '#fffdf6' },
  facets: { brush: 'facets' }, neon: { brush: 'neon', colours: COLOURS.neon },
  one: { brush: 'cartoon', change: oneColour }, shapes: { brush: 'shapes' },
};

function paintSky(context, colours, look, glow) {
  if (look.paper) {
    context.fillStyle = look.paper;
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    if (look.brush === 'sketch') return;
    context.globalAlpha = 0.5;
  }
  const sky = context.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, colours.sky);
  sky.addColorStop(1, look.brush === 'boxes' || look.brush === 'neon' ? colours.sky : lighter(colours.sky, 0.5));
  context.fillStyle = sky;
  context.fillRect(0, 0, VIEW.width, VIEW.height);
  context.globalAlpha = 1;
  if (!glow) return;
  const shine = context.createRadialGradient(790, 96, 20, 790, 96, 420);
  shine.addColorStop(0, colours.light);
  shine.addColorStop(1, colours.light + '00');
  context.fillStyle = shine;
  context.fillRect(0, 0, VIEW.width, VIEW.height);
}

/* A hill is half of a wide circle that stands on the ground. */
function hill(x, height, width) {
  return Array.from({ length: 19 }, (_, i) => {
    const angle = Math.PI * i / 18;
    return [x - Math.cos(angle) * width / 2, WORLD.ground - Math.sin(angle) * height];
  });
}

function paintHills(draw, colours, start, end) {
  for (let i = Math.floor(start / 420) - 1; i * 420 < end + 420; i++) draw(hill(i * 420 + 120, 190 + (i * 37 % 60), 560), colours.far);
}

function paintNearHills(draw, colours, start, end) {
  for (let i = Math.floor(start / 520) - 1; i * 520 < end + 520; i++) draw(hill(i * 520 + 380, 96 + (i * 53 % 40), 620), colours.near);
}

export function paintTree(draw, colours, x, lean = 0) {
  draw(box(x - 11, WORLD.ground - 92, 22, 92), colours.trunk);
  draw(circle(x + lean * 0.7, WORLD.ground - 132, 56), colours.leaf);
  draw(circle(x + lean - 34, WORLD.ground - 104, 36), colours.leaf);
  draw(circle(x + lean + 36, WORLD.ground - 108, 38), colours.leaf);
}

function paintHouse(draw, solid, colours, x) {
  solid(box(x, WORLD.ground - 116, 150, 116), colours.wall);
  draw([[x - 18, WORLD.ground - 112], [x + 75, WORLD.ground - 192], [x + 168, WORLD.ground - 112]], colours.roof);
  draw(box(x + 58, WORLD.ground - 62, 36, 62), colours.trunk);
  draw(box(x + 16, WORLD.ground - 90, 30, 30), colours.light);
  draw(box(x + 106, WORLD.ground - 90, 30, 30), colours.light);
}

/* The way home. The stars that Pip found shine on top of it. */
function paintGate(draw, solid, colours, found) {
  const x = WORLD.gate;
  solid(box(x - 70, WORLD.ground - 170, 30, 170), colours.stone);
  solid(box(x + 50, WORLD.ground - 170, 30, 170), colours.stone);
  solid(box(x - 84, WORLD.ground - 200, 178, 32), colours.roof);
  for (let i = 0; i < WORLD.stars.length; i++) {
    draw(starShape(x - 62 + i * 33, WORLD.ground - 184, 13), i < found ? colours.star : darker(colours.roof, 0.35));
  }
}

function paintFlag(context, draw, colours, picture) {
  const x = WORLD.flag;
  draw(box(x, WORLD.ground - 210, 9, 210), colours.trunk);
  draw(box(x + 9, WORLD.ground - 208, 124, 78), '#ffffff');
  if (picture) context.drawImage(picture, x + 13, WORLD.ground - 204, 116, 70);
  // Until people draw something, a star waits there.
  else draw(starShape(x + 71, WORLD.ground - 166, 26), colours.star);
}

/* A box with a top and a side, so it looks solid. */
function solidBox(draw, points, colour) {
  const [[x, y], [right], [, bottom]] = points;
  draw([[right, y], [right + DEPTH, y - DEPTH / 2], [right + DEPTH, bottom - DEPTH / 2], [right, bottom]], darker(colour, 0.34));
  draw([[x, y], [x + DEPTH, y - DEPTH / 2], [right + DEPTH, y - DEPTH / 2], [right, y]], lighter(colour, 0.36));
  draw(points, colour);
}

/** How Pip holds arms and legs. All numbers are angles: 0 hangs down, and plus is forwards. */
export function poseFor(name, step = 0) {
  const swing = Math.sin(step);
  const poses = {
    stand: { legs: [0.12, -0.12], arms: [0.25, -0.25] },
    run: { legs: [swing * 0.85, -swing * 0.85], arms: [-swing * 1.1, swing * 1.1], lift: Math.abs(Math.cos(step)) * 6 },
    jump: { legs: [0.7, -0.5], arms: [2.3, -2.3] },
    cheer: { legs: [0.3, -0.3], arms: [2.7, -2.7] },
    droop: { legs: [0.05, -0.05], arms: [0.05, -0.05], bow: 9 },
    shrink: { legs: [0.3, -0.3], arms: [1.9, 2.2], bow: 14 },
    wide: { legs: [0.55, -0.55], arms: [0.9, -0.9], bow: 3 },
    tall: { legs: [0.08, -0.08], arms: [0.75, -0.75], lift: 7 },
  };
  return poses[name] || poses.stand;
}

const limbEnd = ([x, y], angle, long, side) => [x + Math.sin(angle) * long * side, y + Math.cos(angle) * long];

/** The places of Pip's joints, counted from the point between the feet. */
export function pipJoints(pose, step = 0, side = 1) {
  const { legs, arms, lift = 0, bow = 0 } = poseFor(pose, step);
  const hip = [0, -30 - lift];
  const chest = [side * bow * 0.4, -52 - lift + bow * 0.3];
  return {
    hip, chest, head: [side * bow * 0.8, -76 - lift + bow],
    feet: legs.map((angle) => limbEnd(hip, angle, 30 + lift, side)),
    hands: arms.map((angle) => limbEnd(chest, angle, 27, side)),
  };
}

function paintFace(context, colours, x, y, side, feeling) {
  const eyeX = [x + side * 1 - 9, x + side * 1 + 9].map((place) => place + side * 5);
  context.strokeStyle = colours.eyes;
  context.fillStyle = colours.eyes;
  context.lineWidth = 4;
  context.lineCap = 'round';
  const curve = (middleX, middleY, wide, bend) => {
    context.beginPath();
    context.moveTo(middleX - wide, middleY);
    context.quadraticCurveTo(middleX, middleY + bend, middleX + wide, middleY);
    context.stroke();
  };
  const line = (fromX, fromY, toX, toY) => {
    context.beginPath();
    context.moveTo(fromX, fromY);
    context.lineTo(toX, toY);
    context.stroke();
  };
  const mouthX = x + side * 5;
  if (feeling === 'happy') { for (const eye of eyeX) curve(eye, y - 1, 5, -9); curve(mouthX, y + 9, 9, 11); return; }
  if (feeling === 'proud') { for (const eye of eyeX) curve(eye, y - 3, 5, 5); curve(mouthX, y + 11, 7, 6); return; }
  if (feeling === 'scared') {
    for (const eye of eyeX) { context.beginPath(); context.arc(eye, y - 3, 7, 0, Math.PI * 2); context.fill(); }
    context.beginPath(); context.arc(mouthX, y + 13, 4, 0, Math.PI * 2); context.stroke();
    return;
  }
  for (const eye of eyeX) context.fillRect(eye - 3, y - 8, 6, 13);
  if (feeling === 'sad') { curve(mouthX, y + 15, 7, -8); line(eyeX[0] - 6, y - 11, eyeX[0] + 4, y - 15); line(eyeX[1] - 4, y - 15, eyeX[1] + 6, y - 11); }
  if (feeling === 'angry') { line(mouthX - 8, y + 13, mouthX + 8, y + 13); line(eyeX[0] - 6, y - 16, eyeX[0] + 5, y - 11); line(eyeX[1] - 5, y - 11, eyeX[1] + 6, y - 16); }
  if (feeling === 'calm') curve(mouthX, y + 11, 6, 4);
}

/**
 * Paints Pip. x and y are the place between the feet.
 * `squash` above 0 is flat and wide, and below 0 is long and thin.
 */
export function paintPip(context, draw, colours, { x, y, side = 1, pose = 'stand', step = 0, squash = 0, feeling = '', boxed = false, wings = false }) {
  const { hip, chest, head, feet, hands } = pipJoints(pose, step, side);
  context.save();
  context.translate(x, y);
  context.scale(1 + squash, 1 - squash);
  if (boxed) {
    draw(box(-24, -88, 48, 88), colours.pip);
    if (feeling) paintFace(context, colours, 0, -62, side, feeling);
    context.restore();
    return;
  }
  if (wings) for (const wing of [-1, 1]) draw([[chest[0], chest[1]], [wing * 44, chest[1] - 46], [wing * 66, chest[1] - 12], [wing * 42, chest[1] + 12]], '#ffffff');
  for (const foot of feet) draw(limb(hip, foot, 9), colours.pip);
  for (const hand of hands) draw(limb(chest, hand, 8), colours.pip);
  draw(limb(hip, chest, 12), colours.pip);
  draw(circle(head[0], head[1], 25, 24, 0.86), colours.pip);
  draw(limb([head[0] - side * 13, head[1] + 23], [head[0] + side * 15, head[1] + 23], 11), colours.cloth);
  draw(limb([head[0] - side * 12, head[1] + 23], [head[0] - side * 34, head[1] + 17 + Math.sin(step) * 5], 9), colours.cloth);
  paintFace(context, colours, head[0], head[1] - 2, side, feeling || 'none');
  context.restore();
}

let dotCanvas;

/* Paints small and shows big, so every dot becomes a square. */
function paintWithDots(context, paint, dots) {
  dotCanvas ||= document.createElement('canvas');
  dotCanvas.width = dots.width;
  dotCanvas.height = dots.height;
  const small = dotCanvas.getContext('2d');
  small.save();
  small.scale(dots.width / VIEW.width, dots.height / VIEW.height);
  paint(small);
  small.restore();
  context.save();
  context.imageSmoothingEnabled = false;
  context.drawImage(dotCanvas, 0, 0, dots.width, dots.height, 0, 0, VIEW.width, VIEW.height);
  context.restore();
}

/**
 * Paints the whole world.
 * Options: look, colours, camera, pip, stars (numbers of stars already found), trees, houses,
 * depth (sides and far hills), glow, lean (how far the trees sway), starTurn, flag (a picture).
 */
export function paintWorld(context, options = {}) {
  const look = LOOKS[options.look || 'cartoon'];
  if (look.dots) paintWithDots(context, (small) => paintPlain(small, options, look), DOTS);
  else paintPlain(context, options, look);
}

function paintPlain(context, options, look) {
  const { camera = 0, pip, found = new Set(), depth = false, glow = false, lean = 0, starTurn = 0, trees = true, sun = true, houses = true, flag } = options;
  const plain = look.colours || options.colours || COLOURS.day;
  const colours = look.change ? look.change(plain) : plain;
  const brush = BRUSHES[look.brush];
  const draw = (points, colour) => brush(context, points, colour, colours.ink);
  const solid = (points, colour) => (depth ? solidBox(draw, points, colour) : draw(points, colour));
  // Far things move slower than near ones. That alone makes a flat picture deep.
  const layer = (speed, paint) => {
    const shift = camera * (depth ? speed : 1);
    context.save();
    context.translate(-shift, 0);
    paint(shift, shift + VIEW.width);
    context.restore();
  };

  paintSky(context, colours, look, glow);
  if (sun) draw(circle(790, 96, 46), colours.light);
  layer(0.25, (start, end) => paintHills(draw, colours, start, end));
  layer(0.55, (start, end) => paintNearHills(draw, colours, start, end));
  layer(1, (start, end) => {
    const isNear = (x) => x > start - 220 && x < end + 220;
    if (houses) for (const x of WORLD.houses.filter(isNear)) paintHouse(draw, solid, colours, x);
    if (trees) for (const x of WORLD.trees.filter(isNear)) paintTree(draw, colours, x, lean * (x % 2 ? 1 : 0.7));
    if (flag !== undefined && isNear(WORLD.flag)) paintFlag(context, draw, colours, flag);
    if (isNear(WORLD.gate)) paintGate(draw, solid, colours, found.size);
    draw(box(start - 20, WORLD.ground, VIEW.width + 40, 30), colours.ground);
    draw(box(start - 20, WORLD.ground + 30, VIEW.width + 40, VIEW.height - WORLD.ground), colours.dirt);
    for (const { x, y, width } of WORLD.platforms) if (isNear(x) || isNear(x + width)) solid(box(x, y, width, 26), colours.stone);
    WORLD.stars.forEach(({ x, y }, i) => {
      if (found.has(i) || !isNear(x)) return;
      // A star that turns gets thin and wide again, like a coin.
      const turned = starShape(0, 0, 22).map(([cornerX, cornerY]) => [x + cornerX * Math.cos(starTurn), y + cornerY]);
      draw(turned, colours.star);
    });
    if (!pip) return;
    if (depth) {
      context.fillStyle = '#00000033';
      context.beginPath();
      context.ellipse(pip.x + 6, pip.floor ?? pip.y, 30, 7, 0, 0, Math.PI * 2);
      context.fill();
    }
    paintPip(context, draw, colours, { boxed: look.brush === 'boxes', ...pip });
  });
}
