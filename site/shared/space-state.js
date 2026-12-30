/*
 * Shared Core — Space rules
 * What it does: Knows which things are open, which ones people can see now, and which ones wait. No page code.
 * Branch: main
 * Connects to: ./space.js, ../things.json, tests/space.test.mjs
 */

// More open things than this would slow phones down.
export const MAX_OPEN = 8;
// Each thing needs about this much room next to another one.
const THIRD_THING_WIDTH = 1500;
const ADDRESS_MARK = '#open=';
const WAITING_MARK = '&waiting=';

export const EMPTY_SPACE = Object.freeze({ things: [], shown: [], active: null, view: 'one', home: true, nextId: 1 });

// Pages that became part of another page. Old links, bookmarks and saved spaces still use these names.
const MOVED_PAGES = { 'ai.html': { page: 'atlas.html', hash: '#layers' } };

/** How many things fit side by side. */
export function roomFor(width) {
  return width >= THIRD_THING_WIDTH ? 3 : 2;
}

/**
 * Gives an address one spelling, like "games.html#chess". Returns null for anything that is not a page of this site.
 * `pages` holds the names of all pages that may open inside the space.
 */
export function cleanAddress(address, origin, pages) {
  let url;
  try { url = new URL(address, origin + '/'); } catch { return null; }
  if (url.origin !== origin) return null;
  let page = url.pathname.slice(1);
  if (!page || page.endsWith('/')) page += 'index.html';
  const moved = Object.hasOwn(MOVED_PAGES, page) ? MOVED_PAGES[page] : { page, hash: '' };
  return pages.has(moved.page) ? moved.page + url.search + (url.hash || moved.hash) : null;
}

export const pageOf = (address) => address.split(/[?#]/)[0];

/** The place an address points to, like "games.html#chess". A room invite after the name, like "#chess=code", is left out. */
export function placeOf(address) {
  const hash = address.includes('#') ? address.slice(address.indexOf('#')) : '';
  return pageOf(address) + hash.split('=')[0];
}

/**
 * Names the thing that each place belongs to, like { 'study.html': 'life.html', 'games.html#flash': 'games.html#retroarch' }.
 * `parts` holds the address of each tab and of its thing. A page that also holds other things, like games.html, gets no name of its own.
 */
export function thingsOfParts(parts, knownKeys) {
  const partOf = {};
  for (const { address, thing } of parts) {
    const page = pageOf(address);
    partOf[address] = thing;
    if (!knownKeys.some(key => key !== thing && pageOf(key) === page)) partOf[page] = thing;
  }
  return partOf;
}

/** Names the part of a thing that an address opens. Notes and 3D Books share one page, so they are one part. Retro consoles and Flash games are two. */
export function partKey(address, partOf) {
  const page = pageOf(address);
  const place = placeOf(address);
  return !Object.hasOwn(partOf, page) && Object.hasOwn(partOf, place) ? place : page;
}

/** Two addresses with the same key are the same thing. Every game counts as its own thing. `partOf` comes from thingsOfParts(). */
export function thingKey(address, knownKeys, partOf = {}) {
  const page = pageOf(address);
  const place = placeOf(address);
  if (Object.hasOwn(partOf, place)) return partOf[place];
  if (knownKeys.includes(place)) return place;
  if (Object.hasOwn(partOf, page)) return partOf[page];
  if (knownKeys.includes(page)) return page;
  return knownKeys.find(key => key.startsWith(page + '#')) || page;
}

export function isShown(space, id) {
  return !space.home && space.shown.includes(id);
}

/** Puts a thing in front. Things that no longer fit go on waiting, and nothing closes. */
export function showThing(space, id, room) {
  const next = { ...space, active: id, home: false };
  if (space.view === 'one') return { ...next, shown: [id] };
  if (space.shown.includes(id)) return next;
  const shown = [...space.shown];
  if (shown.length >= room) {
    const leaving = shown.filter(other => other !== space.active).pop() ?? shown[0];
    shown.splice(shown.indexOf(leaving), 1);
  }
  return { ...next, shown: inOpenOrder(space, [...shown, id]) };
}

// The things stand in the same order as their buttons in the bar.
function inOpenOrder(space, ids) {
  return space.things.map(thing => thing.id).filter(id => ids.includes(id));
}

/**
 * Opens a thing, or goes back to it when it is open already. `full` is true when too many things are open.
 * With `apart`, two different parts of one thing can both be open, like a topic beside your notes.
 */
export function openThing(space, { address, key, part = pageOf(address) }, room, { beside, apart = beside } = {}) {
  // Ordinary links keep the current view. The picker can explicitly switch back to one.
  let start = space;
  if (beside && space.shown.length) start = { ...space, view: 'beside' };
  if (beside === false) start = { ...space, view: 'one' };
  const same = space.things.filter(thing => thing.key === key && (!apart || thing.part === part));
  // When two parts of a thing are open, the one people use now is the right one.
  const open = same.find(thing => thing.id === space.active) || same[0];
  if (open) return { space: showThing(start, open.id, room), id: open.id, full: false };
  if (space.things.length >= MAX_OPEN) return { space, id: null, full: true };
  const id = space.nextId;
  const added = { ...start, nextId: id + 1, things: [...space.things, { id, address, key, part }] };
  return { space: showThing(added, id, room), id, full: false };
}

export function closeThing(space, id) {
  const things = space.things.filter(thing => thing.id !== id);
  let shown = space.shown.filter(other => other !== id);
  // With one thing on screen, the thing next to it in the bar takes its place.
  if (!shown.length && things.length) {
    const place = space.things.findIndex(thing => thing.id === id);
    shown = [things[Math.min(place, things.length - 1)].id];
  }
  const active = shown.includes(space.active) ? space.active : shown[shown.length - 1] ?? null;
  return { ...space, things, shown, active, home: space.home || !things.length };
}

/** Changes between one thing and side by side. Side by side brings back a waiting thing when there is one. */
export function changeView(space, view, room) {
  if (view === 'one') return { ...space, view, shown: space.active === null ? [] : [space.active] };
  const next = { ...space, view };
  const waiting = space.things.filter(thing => !space.shown.includes(thing.id)).pop();
  if (space.shown.length !== 1 || !waiting) return next;
  return { ...showThing(next, waiting.id, room), active: space.active, home: space.home };
}

/** Fewer things fit after a window gets smaller or a phone turns. The active thing always stays. */
export function fitRoom(space, room) {
  if (space.shown.length <= room) return space;
  const others = space.shown.filter(id => id !== space.active).slice(0, room - 1);
  return { ...space, shown: inOpenOrder(space, [space.active, ...others]) };
}

// Pick exactly two open activities without closing the rest or changing their order.
export function showPair(space, id) {
  const shown = inOpenOrder(space, [space.active, id]);
  if (shown.length !== 2) return space;
  return { ...space, shown, active: id, view: 'beside', home: false };
}

export function goHome(space) {
  return { ...space, home: true };
}

const packed = things => things.map(thing => encodeURIComponent(thing.address)).join(',');

/** The part after the # in the address bar, so a reload, a bookmark and the back button all work. */
export function spaceHash(space) {
  if (space.home || !space.shown.length) return '';
  const shown = space.things.filter(thing => space.shown.includes(thing.id));
  // The active thing comes first.
  shown.sort((first, second) => (second.id === space.active) - (first.id === space.active));
  return ADDRESS_MARK + packed(shown);
}

/** Reads "#open=first,second&waiting=third". Returns null when the hash is about something else. */
export function readHash(hash) {
  if (!hash.startsWith(ADDRESS_MARK)) return null;
  const [shown, waiting = ''] = hash.slice(ADDRESS_MARK.length).split(WAITING_MARK);
  const unpack = text => text.split(',').filter(Boolean).slice(0, MAX_OPEN).flatMap(part => {
    try { return [decodeURIComponent(part)]; } catch { return []; }
  });
  return { shown: unpack(shown), waiting: unpack(waiting) };
}

export function linkTo(shown, waiting = []) {
  const list = addresses => addresses.map(encodeURIComponent).join(',');
  return './' + ADDRESS_MARK + list(shown) + (waiting.length ? WAITING_MARK + list(waiting) : '');
}
