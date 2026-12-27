/*
 * Daily life — Objects at home
 * What it does: Draws one small object for each topic. The part called "grows" follows the real result of a person.
 * Branch: main
 * Connects to: ./life.js, ./real-task.js, ./life.css
 *
 * CSS gives "grows" its size through --result, from 0 (nothing yet) to 1 (the most).
 */
const DARK = '#1d1540';

const DRAWINGS = {
  // A bean that gets taller in its pot.
  farming: `<g class="grows is-tall"><path fill="none" stroke="#2f9e57" stroke-width="5" d="M50 72V22"/><path fill="#5fe08a" d="M50 46Q28 44 26 26q22-2 24 20ZM50 34Q70 34 74 14 52 12 50 34Z"/></g><path fill="#e07a3f" d="M30 68h40l-5 25H35z"/><path fill="#f39a5f" d="M26 62h48v10H26z"/>`,
  // A ball that rolls to the wall.
  robotics: `<path fill="#c98a52" d="M78 24h14v68H78z"/><path fill="none" d="M78 47h14M78 70h14"/><g class="grows is-moving"><circle cx="58" cy="76" r="15" fill="#ff5d6c"/><path fill="none" d="M46 68q12 9 24 0M46 85q12-9 24 0"/></g><path fill="none" d="M6 92h72"/>`,
  // Water in a glass.
  math: `<path fill="#fff" d="M26 14h48l-7 78H33z"/><g class="grows is-tall"><path fill="#4dc9ff" stroke="none" d="M29 24h42l-6 66H35z"/></g><path fill="none" d="M26 14h48l-7 78H33zM60 34h9M59 52h8M58 70h7"/>`,
  // Ice that melts into a puddle.
  science: `<path fill="#aeb8cc" d="M10 78h80l-8 14H18z"/><g class="grows is-wide"><ellipse cx="50" cy="78" rx="38" ry="7" fill="#4dc9ff"/></g><path fill="#d8f4ff" d="M34 44 52 36l16 9v24l-17 8-17-9z"/><path fill="none" d="m34 44 17 9 17-8M51 53v24"/>`,
  // A sandwich with more and more layers.
  technology: `<path fill="#ffd9a0" d="M16 74h68v12q-34 10-68 0z"/><g class="grows is-tall"><path fill="#5fe08a" d="M12 66q9-9 19 0t19 0 19 0 19 0v9H12z"/><path fill="#ff5d6c" d="M20 54h60v10H20z"/><path fill="#ffd34d" d="M16 46h68v8H16z"/></g><g class="grows is-lifted"><path fill="#e0a45a" d="M16 44q0-26 34-26t34 26z"/><path fill="none" d="M38 30h1M52 27h1M64 33h1"/></g>`,
  // A fruit bowl that fills up.
  'color-vision': `<g class="grows is-tall"><circle cx="34" cy="48" r="15" fill="#ff5d6c"/><circle cx="64" cy="48" r="16" fill="#5fe08a"/><circle cx="49" cy="34" r="15" fill="#ffd34d"/><path fill="none" d="M49 19q1-8 8-9"/></g><path fill="#7a9bff" d="M10 54h80q-4 34-28 36H38Q14 88 10 54Z"/>`,
  // A lantern that shines brighter.
  education: `<g class="grows is-bright"><circle cx="50" cy="54" r="42" fill="#ffd34d" stroke="none" opacity=".55"/></g><path fill="none" d="M38 22q12-18 24 0"/><path fill="#7a4bff" d="M32 22h36v9H32zM32 80h36v11H32z"/><path fill="#fff36b" d="M35 31h30v49H35z"/><path fill="#ff8a3c" d="M50 44q12 14 0 26-12-12 0-26Z"/>`,
  // Coins on a paper bridge.
  engineering: `<g class="grows is-tall"><path fill="#ffd34d" d="M38 46h24v7H38zM40 38h24v8H40zM37 30h24v8H37zM40 22h24v8H40z"/></g><path fill="#fff" d="m14 64 9-11 9 11 9-11 9 11 9-11 9 11 9-11 9 11v6l-9-10-9 10-9-10-9 10-9-10-9 10-9-10-9 10z"/><path fill="#2f7de1" d="M4 66h20v26H4z"/><path fill="#ff5d8f" d="M76 66h20v26H76z"/>`,
  // A scale that tips.
  philosophy: `<path fill="#c98a52" d="M46 24h8v60h-8zM30 84h40v8H30z"/><g class="grows is-tipping"><path fill="#ffd34d" d="M12 26h76v7H12z"/><path fill="none" d="m20 33-10 24h20zM80 33 70 57h20z"/><path fill="#ffb04d" d="M8 57h24q-2 12-12 12T8 57ZM68 57h24q-2 12-12 12T68 57Z"/></g><circle cx="50" cy="22" r="7" fill="#ff5d6c"/>`,
  // A hand that speaks.
  'hearing-access': `<path fill="#ffd9a0" d="M34 92V62L22 46q3-8 11 0l4 5V22q6-8 10 0v22-30q6-8 10 0v30-24q6-7 10 0v28-16q6-6 9 0v34q0 14-10 26z"/><g class="grows is-bright"><path fill="none" stroke="#7a4bff" stroke-width="5" d="M10 20q-6 10 0 20M88 14q8 12 0 26"/></g>`,
  // A soft chair and its lamp.
  autism: `<g class="grows is-bright"><path fill="#fff36b" stroke="none" opacity=".75" d="M62 30h26l12 58H48z"/></g><path fill="none" d="M76 28v64M66 92h20"/><path fill="#ff8a3c" d="M66 8h20l8 22H58z"/><path fill="#7a9bff" d="M14 46q16-10 32 0v22h8v24H6V68h8z"/><path fill="#a9beff" d="M12 70h36v12H12z"/>`,
  // Steps up to a flag.
  adhd: `<path fill="#c7cede" d="M6 78h22v14H6z"/><g class="grows is-tall"><path fill="#4dc9ff" d="M28 64h20v28H28z"/><path fill="#5fe08a" d="M48 50h20v42H48z"/><path fill="#ffd34d" d="M68 36h22v56H68z"/><path fill="#ff5d6c" d="M80 8l-18 7 18 7z"/><path fill="none" d="M80 8v28"/></g>`,
  // A bag that fills up.
  healthcare: `<g class="grows is-tall"><path fill="#fff" d="M28 16h18v34H28z"/><path fill="none" d="M32 24h10M32 32h10"/><path fill="#5fe08a" d="M52 20h18v30H52z"/><path fill="#c98a52" d="M48 32a8 8 0 0 1 16 0v14H48z"/></g><path fill="none" d="M34 46q0-18 16-18t16 18"/><path fill="#ff5d6c" d="M12 44h76v48H12z"/><path fill="#fff" d="M44 54h12v9h9v12h-9v9H44v-9h-9V63h9z"/>`,
  // A key, a cup and a small bell felt in the dark.
  'vision-access': `<path fill="#2b2252" d="M8 10h84v82H8z"/><g class="grows is-bright"><circle cx="50" cy="52" r="34" fill="#ffd34d" stroke="none" opacity=".4"/></g><path fill="#ffd34d" d="M34 64q0-32 16-32t16 32l6 8H28zM44 74a6 6 0 0 0 12 0z"/><circle cx="50" cy="28" r="5" fill="#fff"/>`,
};

/** A drawing of the topic. "share" is how far the result is on the way to the most, from 0 to 1. Null means not tried yet. */
export function drawObject(topic, share = null) {
  const picture = document.createElement('span');
  picture.className = 'life-picture';
  // The drawings above are our own, so they are read as a picture and never as page code.
  const drawing = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" stroke="${DARK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${DRAWINGS[topic]}</svg>`;
  picture.append(new DOMParser().parseFromString(drawing, 'image/svg+xml').documentElement);
  growObject(picture, share);
  return picture;
}

export function growObject(picture, share) {
  picture.toggleAttribute('data-asleep', share === null);
  picture.style.setProperty('--result', share ?? 0);
}

export const drawnTopics = Object.keys(DRAWINGS);
