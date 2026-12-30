/*
 * Art Quest — Brushes and colours
 * What it does: Draws one shape in many styles, like cartoon, sketch or watercolour, and keeps the colour lists.
 * Branch: main
 * Connects to: ./art-scene.js, ./art-try-pictures.js, ./art-try-motion.js
 */
const FULL_TURN = Math.PI * 2;

export const COLOURS = {
  grey: { sky: '#f1f1f4', far: '#d9d9e0', near: '#c6c6cf', ground: '#a9a9b5', dirt: '#8f8f9d', trunk: '#8a8a97', leaf: '#b4b4bf', wall: '#d0d0d8', roof: '#93939f', stone: '#9c9ca9', star: '#fbfbfd', light: '#ffffff', cloth: '#7b7b89', pip: '#5d5d6b', eyes: '#ffffff', ink: '#4a4a57' },
  day: { sky: '#a5e1ff', far: '#9fd8c5', near: '#66c98d', ground: '#3fae5a', dirt: '#8f5f3d', trunk: '#7d4f33', leaf: '#2f9d5b', wall: '#ffe2b0', roof: '#e8594f', stone: '#b98a5e', star: '#ffd23d', light: '#fff3b0', cloth: '#ff405c', pip: '#1d1540', eyes: '#d0fffc', ink: '#1d1540' },
  night: { sky: '#232a66', far: '#38407f', near: '#2b5a70', ground: '#22604f', dirt: '#3c2f4d', trunk: '#3f3049', leaf: '#1f6b58', wall: '#6d6aa8', roof: '#8a3f78', stone: '#5c5387', star: '#ffe27a', light: '#f4f2ff', cloth: '#ff6b7f', pip: '#0c0a22', eyes: '#d0fffc', ink: '#0c0a22' },
  neon: { sky: '#0d0823', far: '#8a3ffc', near: '#ff3fa4', ground: '#19e3ff', dirt: '#5b2bd6', trunk: '#ff3fa4', leaf: '#3dffa2', wall: '#19e3ff', roof: '#ff3fa4', stone: '#8a7bff', star: '#fff04d', light: '#ff8f3f', cloth: '#ff405c', pip: '#19e3ff', eyes: '#fff04d', ink: '#0d0823' },
  mars: { sky: '#f0b48a', far: '#d98a5f', near: '#c46f45', ground: '#ad5230', dirt: '#7d3520', trunk: '#8a4a30', leaf: '#b5653f', wall: '#e8b595', roof: '#94412a', stone: '#9c5638', star: '#ffe9a8', light: '#fff6e0', cloth: '#ff405c', pip: '#1d1540', eyes: '#d0fffc', ink: '#3a1710' },
};

/* The three parts of a colour, from 0 to 255. Every colour here is written like #ff405c. */
function colourParts(colour) {
  const whole = Number.parseInt(colour.slice(1), 16);
  return [whole >> 16, (whole >> 8) & 255, whole & 255];
}

const toColour = (parts) => '#' + parts.map((part) => Math.round(Math.min(255, Math.max(0, part))).toString(16).padStart(2, '0')).join('');

/** Mixes two colours. An amount of 0 gives the first one, and 1 the second one. */
export function mixColours(first, second, amount) {
  const other = colourParts(second);
  return toColour(colourParts(first).map((part, i) => part + (other[i] - part) * amount));
}

export const lighter = (colour, amount) => mixColours(colour, '#ffffff', amount);
export const darker = (colour, amount) => mixColours(colour, '#000000', amount);

/** The same list in one single colour, only lighter and darker. */
export function oneColour(colours, base = '#7a4bff') {
  return Object.fromEntries(Object.entries(colours).map(([name, colour]) => {
    const [red, green, blue] = colourParts(colour);
    // Eyes see green as the brightest part and blue as the darkest.
    const brightness = (red * 0.3 + green * 0.59 + blue * 0.11) / 255;
    return [name, brightness < 0.5 ? mixColours('#150a35', base, brightness * 2) : mixColours(base, '#ffffff', brightness * 2 - 1)];
  }));
}

/* ---------- Shapes: lists of corners ---------- */
export function circle(x, y, radius, corners = 28, squeeze = 1) {
  return Array.from({ length: corners }, (_, i) => {
    const angle = FULL_TURN * i / corners;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * squeeze];
  });
}

export const box = (x, y, width, height) => [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];

export function starShape(x, y, radius, turn = 0) {
  return Array.from({ length: 10 }, (_, i) => {
    const reach = i % 2 ? radius * 0.5 : radius;
    const angle = turn - Math.PI / 2 + Math.PI * i / 5;
    return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
  });
}

/** An arm or a leg: a thick line between two places. */
export function limb([fromX, fromY], [toX, toY], thickness) {
  const long = Math.hypot(toX - fromX, toY - fromY) || 1;
  const sideX = (toY - fromY) / long * thickness / 2;
  const sideY = (fromX - toX) / long * thickness / 2;
  return [[fromX + sideX, fromY + sideY], [toX + sideX, toY + sideY], [toX - sideX, toY - sideY], [fromX - sideX, fromY - sideY]];
}

/** The smallest box around a shape. */
function edges(points) {
  const across = points.map(([x]) => x);
  const down = points.map(([, y]) => y);
  const x = Math.min(...across);
  const y = Math.min(...down);
  return { x, y, width: Math.max(...across) - x, height: Math.max(...down) - y };
}

/* Looks like chance, but the same place always gives the same number, so nothing flickers. */
export function steadyChance(seed) {
  const big = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return big - Math.floor(big);
}

const LONGEST_STRAIGHT_LINE = 60;

/* Splits long edges and moves each corner a little, like a hand that is not a ruler. */
function byHand(points, strength, seed) {
  const rough = [];
  points.forEach(([x, y], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length];
    const parts = Math.max(1, Math.round(Math.hypot(nextX - x, nextY - y) / LONGEST_STRAIGHT_LINE));
    for (let j = 0; j < parts; j++) {
      const shift = (more) => (steadyChance(seed + i * 7 + j * 3 + more) - 0.5) * strength;
      rough.push([x + (nextX - x) * j / parts + shift(0), y + (nextY - y) * j / parts + shift(1)]);
    }
  });
  return rough;
}

export function trace(context, points) {
  context.beginPath();
  points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
  context.closePath();
}

function fillShape(context, points, colour) {
  trace(context, points);
  context.fillStyle = colour;
  context.fill();
}

function drawEdge(context, points, colour, width) {
  trace(context, points);
  context.strokeStyle = colour;
  context.lineWidth = width;
  context.lineJoin = 'round';
  context.stroke();
}

/* ---------- Brushes. Each one draws the same shape in its own way. ---------- */
export const BRUSHES = {
  // Before a game has art, makers build it from plain boxes.
  boxes(context, points, colour) {
    const { x, y, width, height } = edges(points);
    fillShape(context, box(x, y, width, height), colour);
    drawEdge(context, box(x + 1, y + 1, Math.max(1, width - 2), Math.max(1, height - 2)), darker(colour, 0.22), 2);
  },
  flat: fillShape,
  cartoon(context, points, colour, ink) {
    fillShape(context, points, colour);
    drawEdge(context, points, ink, 4);
  },
  sketch(context, points, colour, ink) {
    const [[x, y]] = points;
    fillShape(context, points, '#fffdf6');
    for (const time of [1, 2]) drawEdge(context, byHand(points, 5, x + y * time), mixColours(ink, '#fffdf6', 0.25), 1.8);
  },
  water(context, points, colour) {
    const [[x, y]] = points;
    context.save();
    context.globalAlpha *= 0.36;
    for (const time of [1, 2, 3]) fillShape(context, byHand(points, 14, x * time + y), lighter(colour, 0.12 * time));
    context.globalAlpha *= 0.9;
    drawEdge(context, byHand(points, 9, x + y), darker(colour, 0.2), 2);
    context.restore();
  },
  neon(context, points, colour, ink) {
    fillShape(context, points, mixColours(ink, colour, 0.16));
    context.save();
    context.shadowColor = colour;
    context.shadowBlur = 16;
    drawEdge(context, points, colour, 3);
    context.restore();
  },
  facets(context, points, colour) {
    const middleX = points.reduce((sum, [x]) => sum + x, 0) / points.length;
    const middleY = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
    // A round shape has many corners. Every fourth one is enough for folded paper.
    const corners = points.length > 12 ? points.filter((_, i) => i % 4 === 0) : points;
    corners.forEach((corner, i) => {
      const triangle = [corner, corners[(i + 1) % corners.length], [middleX, middleY]];
      const facesDown = Math.sin(FULL_TURN * i / corners.length);
      const shade = facesDown > 0 ? darker(colour, facesDown * 0.34) : lighter(colour, -facesDown * 0.36);
      fillShape(context, triangle, shade);
      drawEdge(context, triangle, shade, 1);
    });
  },
  shapes(context, points, colour) {
    const { x, y, width, height } = edges(points);
    const kind = Math.floor(steadyChance(x + y + width) * 3);
    const middle = [x + width / 2, y + height / 2];
    if (kind === 0) fillShape(context, circle(...middle, Math.min(width, height) * 0.62), colour);
    if (kind === 1) fillShape(context, [[x, y + height], [middle[0], y - height * 0.15], [x + width, y + height]], colour);
    if (kind === 2) fillShape(context, [[x, y + height * 0.2], [x + width, y], [x + width * 0.86, y + height], [x + width * 0.1, y + height * 0.9]], colour);
  },
};
