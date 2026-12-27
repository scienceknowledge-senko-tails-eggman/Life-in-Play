/*
 * Daily life — Tabs
 * What it does: Marks the open tab in the row that all Daily life pages share. The build writes the row itself.
 * Branch: main
 * Connects to: ../things.json, ../../tools/build_hosted_assets.py, ./life.css
 */
const links = [...document.querySelectorAll('.life-tabs a')];
const here = links.filter((link) => link.pathname === location.pathname);

/** A page can hold two tabs, like Explore and Quizzes. The first word after the # tells them apart. */
function markOpenTab() {
  const [name] = location.hash.split('=');
  const names = { '#session': '#sessions', '#join': '#sessions' };
  const open = here.find((link) => link.hash === (names[name] || name)) || here[0];
  for (const link of links) {
    if (link === open) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

window.addEventListener('hashchange', markOpenTab);
markOpenTab();
