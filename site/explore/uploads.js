/*
 * Explore — Languages and Religion
 * What it does: Shows the part that people chose in the tabs of Daily life, and sends old community library links to Explore or Create.
 * Branch: main
 * Connects to: uploads.html, ../shared/thing-tabs.js, ./sessions.html, ../workshop/media.html
 */
const panels = {
  languages: document.getElementById('languages-tab-panel'),
  religion: document.getElementById('religion-tab-panel'),
};

function showPart(name) {
  for (const [key, panel] of Object.entries(panels)) panel.hidden = key !== name;
}

function followHash() {
  const hash = location.hash;
  // “Skip to content” only moves the keyboard. It must not change the part.
  if (hash === '#main') return;
  if (hash.startsWith('#entry=')) location.replace('./sessions.html' + hash);
  else if (hash.startsWith('#edit=')) location.replace('./media.html' + hash);
  else if (hash === '#new') location.replace('./media.html');
  else showPart(hash === '#religion' || hash.startsWith('#tradition-') ? 'religion' : 'languages');
}

window.addEventListener('hashchange', followHash);
showPart('languages');
followHash();
