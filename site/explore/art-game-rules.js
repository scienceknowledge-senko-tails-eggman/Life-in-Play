/*
 * Art Quest — Game rules
 * What it does: Holds the map of the small game and moves Pip through it. There is no page code here, so tests can play it.
 * Branch: main
 * Connects to: ./art-game.js, ./art-scene.js, tests/art-quest.test.mjs
 */
export const WORLD = {
  length: 3000,
  ground: 440,
  start: 130,
  gate: 2790,
  flag: 300,
  platforms: [{ x: 520, y: 350, width: 200 }, { x: 1000, y: 340, width: 220 }, { x: 1260, y: 250, width: 200 }, { x: 1760, y: 350, width: 240 }, { x: 2260, y: 340, width: 220 }],
  stars: [{ x: 620, y: 300 }, { x: 1360, y: 200 }, { x: 1880, y: 300 }, { x: 2130, y: 300 }, { x: 2370, y: 290 }],
  trees: [470, 861, 1590, 2091, 2560],
  houses: [900, 1490, 2300],
};
const WALK_SPEED = 260;
const JUMP_SPEED = 620;
const GRAVITY = 1500;
// Pip's middle is this far above the feet.
const MIDDLE = 45;

export const newPlayer = () => ({ x: WORLD.start, y: WORLD.ground, fall: 0, onGround: true, side: 1, moving: false, found: new Set(), finished: false });

/** The height of the floor that Pip reaches when falling from one height to another. */
function floorBetween(x, from, to) {
  const heights = WORLD.platforms.filter((platform) => x >= platform.x && x <= platform.x + platform.width).map((platform) => platform.y);
  return Math.min(WORLD.ground, ...heights.filter((height) => height >= from - 1 && height <= to));
}

/** Where Pip's shadow falls. */
export function floorBelow({ x, y }) {
  return floorBetween(x, y, Infinity);
}

/**
 * Moves the player for a short time and returns what happened: "jump", "land", "star" or "finish".
 * There is no way to lose. A fall only means a new try.
 */
export function movePlayer(player, { left = false, right = false, jump = false }, seconds) {
  const events = [];
  const way = Number(right) - Number(left);
  player.moving = way !== 0;
  if (way) player.side = way;
  player.x = Math.min(WORLD.length - 40, Math.max(40, player.x + way * WALK_SPEED * seconds));
  if (jump && player.onGround) {
    player.fall = -JUMP_SPEED;
    player.onGround = false;
    events.push('jump');
  }
  player.fall += GRAVITY * seconds;
  const next = player.y + player.fall * seconds;
  const floor = player.fall >= 0 ? floorBetween(player.x, player.y, next) : Infinity;
  if (next >= floor) {
    if (!player.onGround) events.push('land');
    player.y = floor;
    player.fall = 0;
    player.onGround = true;
  } else {
    player.y = next;
    player.onGround = false;
  }
  WORLD.stars.forEach((star, i) => {
    if (player.found.has(i) || Math.abs(star.x - player.x) > 42 || Math.abs(star.y - (player.y - MIDDLE)) > 62) return;
    player.found.add(i);
    events.push('star');
  });
  if (!player.finished && player.x >= WORLD.gate) {
    player.finished = true;
    events.push('finish');
  }
  return events;
}

/** Pip plays alone: walks to the gate, and jumps for stars and onto platforms. */
export function pipDecides(player) {
  if (player.finished) return {};
  const isAhead = (distance, nearest, farthest) => distance > nearest && distance < farthest;
  const starAbove = WORLD.stars.some((star, i) => !player.found.has(i) && isAhead(star.x - player.x, 20, 110) && star.y < player.y - MIDDLE - 30);
  const platformAhead = WORLD.platforms.some((platform) => isAhead(platform.x - player.x, 40, 105) && platform.y < player.y - 20);
  return { right: true, jump: player.onGround && (starAbove || platformAhead) };
}
