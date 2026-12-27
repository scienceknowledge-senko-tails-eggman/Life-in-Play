/*
 * Home — One meal, many fields
 * What it does: Keeps the lesson, map pair and Workshop starting point on the same topic.
 * Branch: main
 * Connects to: ./index.html, ./life-fields.json, ../shared/space-state.js
 */
import { t } from './i18n.js';
import { linkTo } from './space-state.js';
import fields from './life-fields.json' with { type: 'json' };

const picker = document.getElementById('life-field');
const lesson = document.getElementById('life-lesson');

function showField() {
  const field = fields[picker.selectedIndex];
  const address = 'sessions.html#lesson-' + field.topic;
  document.getElementById('life-story').textContent = t(field.story);
  lesson.href = './' + address;
  lesson.querySelector('img').src = './cover-' + field.topic + '.webp';
  lesson.querySelector('strong').textContent = t(field.title);
  document.getElementById('life-atlas').href = linkTo([address, 'atlas.html']);
  document.getElementById('life-create').href = './media.html#remix=topic:' + field.topic;
}

for (const field of fields) picker.add(new Option(t(field.name), field.name));
picker.addEventListener('change', showField);
document.getElementById('life-next').addEventListener('click', () => {
  picker.selectedIndex = (picker.selectedIndex + 1) % fields.length;
  showField();
});
showField();
document.getElementById('life').hidden = false;

// Reopening a saved pair alone can leave the previous lesson in its pane.
document.getElementById('life-atlas').addEventListener('click', async (event) => {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const address = lesson.getAttribute('href');
  const { openAddress } = await import('./space.js');
  openAddress(address);
  openAddress('atlas.html', { beside: true });
});
