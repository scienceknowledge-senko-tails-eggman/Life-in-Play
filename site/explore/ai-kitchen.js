/*
 * Explore — AI Guide kitchen
 * What it does: Follows one question from a phone to an AI cook and back.
 * Branch: main
 * Connects to: ./ai-layers.js, ./ai-lessons.json, ./ai-guide.css
 */
import { t } from './i18n.js';
import { choiceRow, makeElement } from './page-parts.js';

function kitchenPicture() {
  const scene = makeElement('div', undefined, 'kitchen-scene');
  scene.setAttribute('aria-hidden', 'true');
  // The drawing contains no words. Each object lines up with its step below.
  scene.innerHTML = `<svg viewBox="0 0 600 148" fill="none" stroke="#23384b" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M0 105H600" stroke="#ac7953" stroke-width="9"/>
    <g data-stop="ask" fill="#effaff">
      <rect x="33" y="13" width="54" height="88" rx="10"/>
      <path d="M53 21h14M55 92h10"/>
      <circle cx="54" cy="59" r="14" fill="#ff8065"/><path d="m48 44 7 4 6-8" stroke="#257153"/>
      <path d="M61 76V58a10 10 0 1 1 16 0v18Z" fill="#ffcf83"/>
    </g>
    <g data-stop="send" fill="#ffd477">
      <rect x="140" y="48" width="80" height="52" rx="4"/>
      <path d="m142 50 38 30 38-30"/>
      <path d="M170 44V33a10 10 0 0 1 20 0v11"/>
      <rect x="164" y="40" width="32" height="23" rx="5" fill="#83dec4"/>
    </g>
    <g data-stop="cook" fill="#fff8e9">
      <rect x="267" y="43" width="66" height="56" rx="21" fill="#83dec4"/>
      <path d="M275 53V41a15 15 0 1 1 10-27 18 18 0 0 1 30 0 15 15 0 1 1 10 27v12Z"/>
      <path d="M286 67v4m28-4v4m-21 10q7 7 14 0"/>
    </g>
    <g data-stop="save" fill="#e7ad78">
      <rect x="382" y="20" width="76" height="80" rx="6"/>
      <path d="M420 21v78m-9-46v12m18-12v12"/>
      <path d="M401 72h38q0 22-19 27-19-5-19-27Z" fill="#83dec4"/>
      <path d="m413 84 5 5 10-11"/>
    </g>
    <g data-stop="check" fill="#ffcf83">
      <path d="M513 85V58a14 14 0 0 1 4-27h46a14 14 0 0 1 4 27v27Z"/>
      <circle cx="530" cy="56" r="13" fill="#ff8065"/><circle cx="551" cy="67" r="13" fill="#ff8065"/>
      <path d="M494 85h92l-15 15h-62Z" fill="#effaff"/>
    </g>
    <path d="M60 128H540" stroke="#798b99" stroke-dasharray="3 10"/>
    <g class="kitchen-marker"><circle cx="60" cy="128" r="12" fill="#ffcf83"/><path d="m55 127 4 4 7-8"/></g>
  </svg>`;
  return scene;
}

export function kitchenStory(story) {
  const section = makeElement('section', undefined, 'ai-kitchen-story');
  const scene = kitchenPicture();
  const drawings = scene.querySelectorAll('[data-stop]');
  const caption = makeElement('div');
  caption.setAttribute('aria-live', 'polite');
  caption.setAttribute('aria-atomic', 'true');
  // Keep each reader’s choice of detail open when they switch tasks.
  function addDetail(label, open = false) {
    const detail = makeElement('details');
    detail.open = open;
    const body = makeElement('div');
    detail.append(makeElement('summary', t(label)), body);
    section.append(detail);
    return body;
  }

  const title = t(story.title);
  const choices = story.steps.map(({ id, name }, position) => ({ id, label: `${position + 1}. ${t(name)}` }));
  const controls = choiceRow(title, choices, showStep);

  section.append(makeElement('h2', title), makeElement('p', t(story.intro)), scene, controls.row, caption);
  const solution = addDetail(story.solutionLabel, true);
  const background = addDetail(story.backgroundLabel);
  const jobs = addDetail(story.jobsLabel);

  function showStep(id) {
    const position = story.steps.findIndex((step) => step.id === id);
    const step = story.steps[position];
    controls.show(id);
    for (const drawing of drawings) drawing.classList.toggle('is-current', drawing.dataset.stop === id);
    scene.style.setProperty('--station', position);
    caption.replaceChildren(makeElement('p', t(step.problem)));
    solution.replaceChildren(makeElement('p', t(step.solution)));
    background.replaceChildren(makeElement('p', t(step.action)), makeElement('p', t(step.protect)));
    if (id === 'ask') background.append(makeElement('p', t(story.basics)));
    jobs.replaceChildren(makeElement('p', t(step.people)));
  }

  showStep(story.steps[0].id);
  return section;
}
