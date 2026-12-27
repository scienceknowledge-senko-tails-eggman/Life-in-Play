/*
 * Home — All things
 * What it does: Runs the buttons above the list of all things on the home page: All, Calm, Quick, With people and more.
 * Branch: main
 * Connects to: ./index.html, ./things.css, ../things.json, ../../tools/build_hosted_assets.py
 */
// The two shortcuts on Start belong in the complete list and its filters too.
const wall = document.getElementById('things-wall');
const shortcuts = [...document.querySelectorAll('.star-thing[data-thing]')].map(link => {
  const item = link.cloneNode(true);
  item.className = 'thing';
  item.querySelector('span').textContent = link.querySelector('strong').textContent;
  return item;
});
wall.prepend(...shortcuts);

const tagButtons = [...document.querySelectorAll('.things-tags [data-tag]')];
const things = [...document.querySelectorAll('#things-wall [data-thing]')];

function showOnly(tag) {
  page = 0;
  for (const button of tagButtons) button.setAttribute('aria-pressed', String(button.dataset.tag === tag));
  for (const thing of things) thing.toggleAttribute('data-filtered', Boolean(tag) && !thing.dataset.tags.split(' ').includes(tag));
  showPage();
}

for (const button of tagButtons) button.addEventListener('click', () => showOnly(button.dataset.tag));

const pages = document.getElementById('things-pages');
const [previous, next] = pages.querySelectorAll('button');
let page = 0;
let pageCount = 1;

function showPage() {
  // The stylesheet knows how many tiles fit, including on small watches.
  const capacity = Number(getComputedStyle(wall).getPropertyValue('--page-size')) || things.length;
  const matches = [...wall.children].filter(item => !item.hidden && !item.hasAttribute('data-filtered'));
  pageCount = Math.max(1, Math.ceil(matches.length / capacity));
  page = Math.min(page, pageCount - 1);
  pages.hidden = pageCount === 1;
  pages.querySelector('bdi').textContent = (page + 1) + ' / ' + pageCount;
  matches.forEach((item, position) => item.toggleAttribute('data-off-page', Math.floor(position / capacity) !== page));
}

function turnPage(direction) {
  page = (page + direction + pageCount) % pageCount;
  showPage();
}

previous.addEventListener('click', () => turnPage(-1));
next.addEventListener('click', () => turnPage(1));
const MIN_SWIPE_DISTANCE = 48;
let start;
wall.addEventListener('touchstart', event => {
  start = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
wall.addEventListener('touchend', event => {
  if (!start || pageCount === 1) return;
  const end = event.changedTouches[0];
  const distance = start.clientX - end.clientX;
  if (Math.abs(distance) < MIN_SWIPE_DISTANCE || Math.abs(distance) <= Math.abs(start.clientY - end.clientY)) return;
  const forward = document.documentElement.dir === 'rtl' ? -1 : 1;
  turnPage(distance > 0 ? forward : -forward);
}, { passive: true });

// Personal layouts can change the order and which things are available.
new MutationObserver(showPage).observe(wall, { childList: true, subtree: true, attributeFilter: ['hidden'] });
window.addEventListener('resize', showPage);
showPage();
