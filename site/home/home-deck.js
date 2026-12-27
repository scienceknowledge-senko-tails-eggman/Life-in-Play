/*
 * Home — Navigation
 * What it does: Shows one view at a time and remembers the reading position in each.
 * Branch: main
 * Connects to: ./index.html, ./home-deck.css, ./town-square.js, ../shared/space.js
 */
import { inSpace } from './pane.js';
import { linkTo } from './space-state.js';

const root = document.documentElement;
const deck = document.querySelector('.home-deck');
const links = [...deck.querySelectorAll('a')];
const positions = new Map();
const squareTabs = [...document.querySelectorAll('[data-square-tab]')];
const views = new Map([
  ['start', document.querySelector('.start')],
  ['all-things', document.querySelector('.things')],
  ['votes', document.getElementById('town-square')],
  ['plan-usage', document.getElementById('plan-usage')],
]);

function rememberPosition() {
  if (!root.hasAttribute('data-space-open') && root.dataset.homeView) {
    positions.set(root.dataset.homeView, window.scrollY);
  }
}

function showRoute() {
  const name = location.hash.slice(1);
  // Daily life was a part of this page. Old links open it as its own thing.
  if (name === 'daily-life') {
    location.replace(linkTo(['life.html']));
    return;
  }
  if (name.startsWith('open=')) {
    root.dataset.homeView ||= 'start';
    return;
  }
  const square = name === 'town-square' || squareTabs.some(tab => tab.dataset.squareTab === name);
  const view = square ? 'votes' : views.has(name) ? name : 'start';
  const target = views.get(view);
  root.dataset.homeView = view;
  for (const link of links) {
    if (link.hash === '#' + view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (name === 'main') return;
  if (view === 'start' && target.hidden) document.querySelector('.home-options').open = true;
  window.scrollTo({ top: positions.get(view) || 0, behavior: 'instant' });
  if (!deck.contains(document.activeElement) && name) {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
}

// Follow the actual row positions so arrows also work on a TV and in Arabic.
function moveFocus(event) {
  const current = event.target.closest('.home-deck a, .things-wall a, #things-pages button, .star-thing, .things-tags button, .space-tab-name');
  if (!current || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (!event.key.startsWith('Arrow')) return;
  const horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
  const direction = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
  const group = current.closest('.home-deck, .things, .star-things, .space-tabs');
  const origin = current.getBoundingClientRect();
  let nearest;
  let bestDistance = Infinity;
  for (const item of group.querySelectorAll('a, button:not(.space-tab-close)')) {
    const box = item.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    const x = box.left - origin.left + (box.width - origin.width) / 2;
    const y = box.top - origin.top + (box.height - origin.height) / 2;
    const forward = direction * (horizontal ? x : y);
    const across = Math.abs(horizontal ? y : x);
    if (forward <= 0 || forward < across) continue;
    const distance = forward + across;
    if (distance < bestDistance) {
      nearest = item;
      bestDistance = distance;
    }
  }
  if (nearest) {
    event.preventDefault();
    nearest.focus();
  }
}

if (!inSpace) {
  deck.hidden = false;
  // On watches the original floating shortcut would cover the navigation.
  const watch = document.querySelector('.watch-shortcut');
  if (watch) document.querySelector('.start').append(watch);
  const measure = new ResizeObserver(() => root.style.setProperty('--deck-height', deck.offsetHeight + 'px'));
  measure.observe(deck);
  const syncChoices = () => {
    for (const link of links) {
      const view = link.hash.slice(1);
      link.hidden = view !== 'start' && Boolean(views.get(view)?.hidden);
    }
  };
  const visibility = new MutationObserver(syncChoices);
  for (const panel of views.values()) visibility.observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  syncChoices();
  document.addEventListener('keydown', moveFocus, { capture: true });
  window.addEventListener('scroll', rememberPosition, { passive: true });
  window.addEventListener('hashchange', showRoute);
  window.addEventListener('pageshow', showRoute);
  window.addEventListener('space-home', showRoute);
  showRoute();
}
