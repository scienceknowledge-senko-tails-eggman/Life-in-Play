/*
 * Daily life — One meal, many fields
 * What it does: Tells which kinds of work a school lunch needs, and leads to the topic, the Atlas and your own version.
 * Branch: main
 * Connects to: ./life.html, ./life-fields.json
 */
import { t } from './i18n.js';
import fields from './life-fields.json' with { type: 'json' };

const picker = document.getElementById('life-field');
const lesson = document.getElementById('life-lesson');

function showField() {
  const field = fields[picker.selectedIndex];
  document.getElementById('life-story').textContent = t(field.story);
  lesson.href = './sessions.html#lesson-' + field.topic;
  lesson.querySelector('img').src = './cover-' + field.topic + '.webp';
  lesson.querySelector('strong').textContent = t(field.title);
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
