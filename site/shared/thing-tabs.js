/*
 * Shared Core — Tabs of one thing
 * What it does: Marks the open tab, and its group, in the tabs that all pages of one thing share. The build writes the tabs.
 * Branch: main
 * Connects to: ../things.json, ../../tools/build_hosted_assets.py, ./thing-tabs.css
 */
const tabs = document.querySelector('.thing-tabs');
const rows = tabs ? [...tabs.querySelectorAll('.thing-row')] : [];
const groups = tabs ? [...tabs.querySelectorAll('.thing-group')] : [];
const links = rows.flatMap((row) => [...row.querySelectorAll('a')]);
// The home page has two addresses: "/" and "/index.html".
const fullPath = (path) => path.replace(/\/$/, '/index.html');
const here = links.filter((link) => fullPath(link.pathname) === fullPath(location.pathname));

// Some places inside a page have no tab of their own. They belong to one of these tabs.
const TAB_OF_PLACE = {
  '#session': '#sessions', '#join': '#sessions',
  '#compare': '#layers', '#settings': '#layers', '#steps': '#layers', '#costs': '#layers',
};

/** A page can hold two tabs, like Explore and Quizzes. The first word after the # tells them apart. */
function findOpenTab() {
  const [name] = location.hash.split('=');
  if (name.startsWith('#tradition-')) return here.find((link) => link.hash === '#religion');
  return here.find((link) => link.hash === (TAB_OF_PLACE[name] || name));
}

function markOpenTab() {
  const found = findOpenTab();
  const open = found || here[0];
  for (const link of links) {
    if (link === open) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  rows.forEach((row, position) => {
    row.hidden = !row.contains(open);
    if (row.hidden) groups[position]?.removeAttribute('aria-current');
    else groups[position]?.setAttribute('aria-current', 'true');
  });
  // The games page also shows Chess and other games. These tabs do not belong to them.
  if (document.documentElement.dataset.experience === 'games') tabs.hidden = !found;
}

if (tabs) {
  window.addEventListener('hashchange', markOpenTab);
  markOpenTab();
}
