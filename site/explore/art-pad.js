/*
 * Art Quest — Drawing pad
 * What it does: Lets people draw the same thing on paper and on a screen, and feel the difference. The drawing can hang in the game.
 * Branch: main
 * Connects to: ./art-level.js, ./art-brushes.js, ./art-scene.js
 */
import { t } from './i18n.js';
import { starShape, steadyChance } from './art-brushes.js';
import { VIEW } from './art-scene.js';
import { choiceRow, makeButton, makeElement } from './page-parts.js';

const COLOUR_NAMES = [['#1d1540', 'Dark blue'], ['#e2571f', 'Orange'], ['#0b7a3b', 'Green'], ['#7a4bff', 'Purple']];
const FLAG = { width: 232, height: 140 };
// After this many steps of the pencil, the paint on paper is nearly gone.
const PAINT_LASTS = 90;

/* Paper: the line is rough and gets weaker. Screen: the line is always the same. */
function paintLine(context, { colour, points }, isPaper) {
  context.lineCap = 'round';
  context.strokeStyle = colour;
  for (let i = 1; i < points.length; i++) {
    const [fromX, fromY] = points[i - 1];
    const [toX, toY] = points[i];
    context.globalAlpha = isPaper ? Math.max(0.12, 0.85 - i / PAINT_LASTS) : 1;
    context.lineWidth = isPaper ? 9 + steadyChance(i + fromX) * 9 : 13;
    context.beginPath();
    context.moveTo(fromX, fromY);
    context.lineTo(toX, toY);
    context.stroke();
  }
  context.globalAlpha = 1;
}

function paintPaper(context) {
  context.fillStyle = '#fbf6e9';
  context.fillRect(0, 0, VIEW.width, VIEW.height);
  context.fillStyle = '#e9dfc6';
  for (let i = 0; i < 500; i++) context.fillRect(steadyChance(i) * VIEW.width, steadyChance(i + 900) * VIEW.height, 3, 2);
}

/** Returns the pad, and `picture()` with the drawing as a small picture for the flag. */
export function makePad(choices) {
  const node = makeElement('div', undefined, 'art-try');
  const canvas = makeElement('canvas', undefined, 'art-canvas is-pad');
  Object.assign(canvas, VIEW);
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', t('Drawing area'));
  const context = canvas.getContext('2d');
  const caption = makeElement('p', undefined, 'art-caption');
  caption.setAttribute('aria-live', 'polite');
  const lines = { paper: [], screen: [] };
  let mode = 'paper';
  let colour = COLOUR_NAMES[0][0];
  let drawing = null;

  function show() {
    if (mode === 'paper') paintPaper(context);
    else { context.fillStyle = '#ffffff'; context.fillRect(0, 0, VIEW.width, VIEW.height); }
    for (const line of lines[mode]) paintLine(context, line, mode === 'paper');
    undoButton.disabled = copyButton.disabled = mode === 'paper' || !lines.screen.length;
  }

  const undoButton = makeButton(t('↶ Undo'), () => { lines.screen.pop(); show(); }, 'chip');
  const copyButton = makeButton(t('⧉ Copy the drawing'), () => {
    const smaller = (points, left) => points.map(([x, y]) => [left + x / 2, VIEW.height / 4 + y / 2]);
    lines.screen = [0, VIEW.width / 2].flatMap((left) => lines.screen.map((line) => ({ ...line, points: smaller(line.points, left) })));
    show();
  }, 'chip');
  const starButton = makeButton(t('⭐ Draw a star for me'), () => {
    const count = lines[mode].length;
    const star = starShape(200 + (count * 190) % 620, 170 + (count % 3) * 110, 90);
    // Many small steps, so the line can get weaker on paper.
    const points = star.flatMap(([x, y], i) => {
      const [nextX, nextY] = star[(i + 1) % star.length];
      return Array.from({ length: 6 }, (_, j) => [x + (nextX - x) * j / 6, y + (nextY - y) * j / 6]);
    });
    lines[mode].push({ colour, points: [...points, star[0]] });
    show();
  }, 'chip');
  const clearButton = makeButton(t('🗑 Start again'), () => { lines[mode] = []; show(); }, 'chip');

  function placeOf(event) {
    const area = canvas.getBoundingClientRect();
    return [(event.clientX - area.left) / area.width * VIEW.width, (event.clientY - area.top) / area.height * VIEW.height];
  }
  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    const [x, y] = placeOf(event);
    drawing = { colour, points: [[x, y], [x + 0.1, y]] };
    lines[mode].push(drawing);
    show();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!drawing) return;
    drawing.points.push(placeOf(event));
    show();
  });
  for (const name of ['pointerup', 'pointercancel']) canvas.addEventListener(name, () => { drawing = null; });

  const modes = choiceRow(t('Paper or screen'), choices.map(([id, picture, label]) => ({ id, picture, label: t(label) })), (id) => {
    mode = id;
    showMode();
  });
  function showMode() {
    const [, , name, meaning] = choices.find(([id]) => id === mode);
    caption.replaceChildren(makeElement('strong', t(name)), ' ', t(meaning));
    modes.show(mode);
    show();
  }

  const colours = choiceRow(t('Colour'), COLOUR_NAMES.map(([id, name]) => ({ id, label: t(name) })), (id) => { colour = id; colours.show(id); });
  colours.row.classList.add('art-colours');
  for (const button of colours.row.children) button.style.setProperty('--dot', button.dataset.choice);
  colours.show(colour);
  const tools = makeElement('div', undefined, 'art-buttons');
  tools.append(undoButton, copyButton, starButton, clearButton);
  const stage = makeElement('div', undefined, 'art-stage');
  stage.append(canvas);
  node.append(stage, caption, modes.row, colours.row, tools);
  showMode();

  return {
    node,
    stop() {},
    picture() {
      if (!lines[mode].length) return '';
      const small = document.createElement('canvas');
      Object.assign(small, FLAG);
      small.getContext('2d').drawImage(canvas, 0, 0, FLAG.width, FLAG.height);
      return small.toDataURL('image/png');
    },
  };
}
