/*
 * Daily life — My day
 * What it does: Shows one thing to try today and a small home. Its objects wake up and grow with the real results of a person.
 * Branch: main
 * Connects to: ./life.html, ./life-moments.json, ./life-objects.js, ./real-tries.js, ./life.css
 */
import moments from './life-moments.json' with { type: 'json' };
import { t } from './i18n.js';
import { drawObject } from './life-objects.js';
import { makeElement } from './page-parts.js';
import { lastResult, pickToday, readTries } from './real-tries.js';

const DAY_MS = 86_400_000;
const byId = (id) => document.getElementById(id);
let today;

const topicLink = (topic, part = '') => './sessions.html#lesson-' + topic + part;

function objectWords(item) {
  if (item?.planned) return t('How did it go?');
  return item?.results.length ? t('Done for real') : t('Not tried yet');
}

function showToday(moment, tries) {
  today = moment;
  const item = tries[moment.topic];
  const last = lastResult(item);
  byId('today-picture').replaceChildren(drawObject(moment.topic, last === null ? null : last / moment.most));
  byId('today-name').textContent = t(moment.name);
  byId('today-need').textContent = `${t('{n} min', { n: moment.minutes })} · ${t(moment.need)}`;
  byId('today-screen').href = topicLink(moment.topic);
  byId('today-real').href = topicLink(moment.topic, '=real');
  byId('today-real').textContent = '✋ ' + t(item?.planned ? 'How did it go?' : 'Try it for real');
}

function showHome(tries) {
  for (const room of document.querySelectorAll('[data-room]')) {
    room.querySelector('.life-objects').replaceChildren(...moments.filter((moment) => moment.room === room.dataset.room).map((moment) => {
      const item = tries[moment.topic];
      const last = lastResult(item);
      const link = makeElement('a', undefined, 'life-object');
      link.href = topicLink(moment.topic, item?.planned ? '=real' : '');
      link.dataset.topic = moment.topic;
      const words = makeElement('span');
      words.append(makeElement('strong', t(moment.name)), makeElement('small', objectWords(item)));
      link.toggleAttribute('data-planned', Boolean(item?.planned));
      link.append(drawObject(moment.topic, last === null ? null : last / moment.most), words);
      return link;
    }));
  }
  const done = moments.filter(({ topic }) => tries[topic]?.results.length).length;
  byId('home-count').textContent = t('{n} of {total} things awake', { n: done, total: moments.length });
}

/** After a real try, the topic page leads here: "#seen=farming" shows which object changed. */
function showWhatChanged() {
  const topic = new URLSearchParams(location.hash.slice(1)).get('seen');
  const object = topic && document.querySelector(`.life-object[data-topic="${CSS.escape(topic)}"]`);
  if (!object) return;
  object.dataset.justChanged = '';
  object.scrollIntoView({ block: 'center' });
  object.focus({ preventScroll: true });
}

/** The sky over the home follows the clock of the person. */
function timeOfDay(hour) {
  if (hour < 6 || hour >= 21) return 'night';
  if (hour < 10) return 'morning';
  return hour < 18 ? 'day' : 'evening';
}

function show() {
  const tries = readTries();
  const now = new Date();
  byId('home').dataset.time = timeOfDay(now.getHours());
  showToday(pickToday(moments, tries, Math.floor(now.getTime() / DAY_MS)), tries);
  showHome(tries);
  showWhatChanged();
}

byId('today-other').addEventListener('click', () => {
  showToday(moments[(moments.indexOf(today) + 1) % moments.length], readTries());
});
// The same home can be open beside a topic, or come back with the back button.
window.addEventListener('storage', show);
window.addEventListener('pageshow', (event) => { if (event.persisted) show(); });
window.addEventListener('hashchange', showWhatChanged);
// The page can only scroll to an object that people can already see.
byId('day').hidden = false;
show();
