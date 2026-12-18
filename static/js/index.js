'use strict';

const find = selector => document.querySelector(selector);
const menu = find('#menu');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  find('#links').classList.toggle('open', open);
}
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
const links = [...document.querySelectorAll('.links a')];
function highlightSection() {
  const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  let current = links[0];
  links.forEach(link => {
    if (atEnd || find(link.hash).getBoundingClientRect().top <= 110) current = link;
    link.removeAttribute('aria-current');
  });
  current.setAttribute('aria-current', 'location');
}
window.addEventListener('scroll', highlightSection, {passive: true});
highlightSection();

// Figure 1 is a schematic. The positions below are in the floor plan's SVG coordinates.
const steps = [
  ['kitchen', 375, 370, 0, 'The refrigerator in front of the starting position in the kitchen'],
  ['left', 375, 370, -90, 'A kitchen aisle with a dining table in the distance'],
  ['table', 239, 351, -90, 'A close view of the dining table and chairs'],
  ['right', 239, 351, 0, 'The living area beyond the edge of the dining table'],
  ['sofa', 155, 191, -48, 'The brown sofa next to the coffee table']
];
const stops = [...document.querySelectorAll('.stops button')];
const play = find('#play');
let timer = null;
let position = 0;
const frameURL = name => 'static/images/route/' + name + '.webp';
for (const [name] of steps.slice(1)) new Image().src = frameURL(name);
function selectButton(buttons, index) {
  buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
}
function showStep(index) {
  position = index;
  const [name, x, y, angle, description] = steps[index];
  const image = find('#frame');
  image.src = frameURL(name);
  image.alt = description;
  find('#source').textContent = index === 0 ? 'Observed view' : 'Generated view';
  find('#source').classList.toggle('generated', index > 0);
  find('#step-count').textContent = '0' + (index + 1) + ' / 05';
  find('#cursor').setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' + angle + ')');
  find('#walked').setAttribute('stroke-dashoffset', index < 2 ? 100 : index < 4 ? 57 : 0);
  find('#route-caption').textContent = index === steps.length - 1
    ? 'Turn left → Move to the table → Turn right → Reach the sofa' : '';
  selectButton(stops, index);
  if (index === steps.length - 1) stopRoute();
}
function stopRoute() {
  clearInterval(timer);
  timer = null;
  play.querySelector('use').setAttribute('href', '#start');
  play.setAttribute('aria-label', position === steps.length - 1 ? 'Replay route' : 'Play route');
}
play.onclick = () => {
  if (timer !== null) return stopRoute();
  showStep(position === steps.length - 1 ? 0 : position + 1);
  if (position === steps.length - 1) return;
  play.querySelector('use').setAttribute('href', '#pause');
  play.setAttribute('aria-label', 'Pause route');
  timer = setInterval(() => showStep(position + 1), 2800);
};
stops.forEach((button, i) => button.onclick = () => {
  showStep(i);
  stopRoute();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) stopRoute(); });
showStep(0);

// The case numbers and frame indices follow the files in the paper's Case Study appendix.
const cases = [
  {
    question: 'If I stand by the chair facing the refrigerator, where is the washing machine?',
    objects: ['Chair', 'Washing machine', 'Refrigerator'],
    actions: 'Turn left 27.13° → Move forward 1.841 m → Turn right 88.85°',
    prediction: 'Back-right', answer: 'Back-right',
    explanation: 'The video shows all three objects from different headings. The planner moves to the chair and turns toward the refrigerator. From this new standpoint, the model correctly places the washing machine behind the viewer and to the right.'
  },
  {
    question: 'Starting at the black desk chair and facing the bookshelf, which way should I turn to reach the red desk chair?',
    objects: ['Input 1', 'Input 2', 'Input 3'],
    actions: 'Turn left 82.84° → Move forward 0.429 m',
    prediction: 'Turn right', answer: 'Turn back',
    explanation: 'The anchor camera and the question use different starting headings. The planned left turn is relative to the camera. The answer is relative to the bookshelf. Generated views 2 and 3 distort the chair and invent background structure. The map has no confident observations there to reject the errors.'
  }
];
const caseButtons = [...document.querySelectorAll('.switch button')];
function caseFrame(number, frame, caption) {
  const path = 'static/images/cases/case' + number + '-' + frame + '.png';
  return '<figure><button type="button" class="zoom" aria-haspopup="dialog">' +
    '<img loading="lazy" src="' + path + '" alt="Case ' + number + ', ' + caption + '">' +
    '<svg aria-hidden="true"><use href="#expand"/></svg></button><figcaption>' + caption + '</figcaption></figure>';
}
function showCase(index) {
  selectButton(caseButtons, index);
  const c = cases[index];
  const number = index + 1;
  const labels = [...c.objects, 'Observed anchor', 'Generated 1', 'Generated 2', 'Generated 3'];
  const images = labels.map((caption, i) => caseFrame(number, i < 4 ? i + 1 : i + 2, caption));
  const correct = c.prediction === c.answer;
  find('#case').innerHTML =
    '<h3>' + c.question + '</h3>' +
    '<div class="frames">' + images.slice(0, 4).join('') + '</div>' +
    '<div class="actions"><strong>Camera path from the observed anchor</strong> ' + c.actions + '</div>' +
    '<div class="frames"><figure><img class="bev" alt="Path from the observed anchor overlaid on the local map" src="static/images/cases/case' + number + '-5.png"><figcaption>Planned path</figcaption></figure>' +
    images.slice(4).join('') + '</div>' +
    '<div class="outcome' + (correct ? '' : ' error') + '"><div><strong>' + (correct ? 'Correct' : 'Incorrect') +
    '</strong><span>Prediction <b>' + c.prediction + '</b></span><span>Ground truth <b>' + c.answer + '</b></span></div><p>' + c.explanation + '</p></div>';
}
caseButtons.forEach((button, i) => button.onclick = () => showCase(i));
showCase(0);

const dialog = find('dialog');
document.addEventListener('click', e => {
  const button = e.target.closest('.zoom');
  if (!button || !dialog.showModal) return;
  const source = button.querySelector('img');
  const image = dialog.querySelector('img');
  image.src = source.currentSrc || source.src;
  image.alt = source.alt;
  dialog.showModal();
});
dialog.onclick = e => { if (!e.target.matches('img')) dialog.close(); };

// Table 2, rows 1, 4, 6 and 7. Keep the reported means at their published precision.
const tasks = ['Object count', 'Absolute distance', 'Object size', 'Room size', 'Relative distance',
  'Relative direction', 'Route planning', 'Appearance order', 'Average'];
const scores = {
  backbone: [68.8, 51.4, 76.3, 66.2, 63.8, 55.4, 36.1, 74.3, 61.5],
  static: [72.8, 52.3, 75.5, 68.7, 64.7, 64.8, 37.1, 78.5, 64.3],
  frozen: [72.8, 52.3, 75.6, 68.8, 64.2, 74.1, 51.0, 78.3, 67.1],
  full: [73.1, 53.8, 75.8, 70.0, 65.2, 82.8, 54.9, 78.3, 69.2]
};
function compare() {
  const reference = scores[find('#baseline').value];
  find('#scores').innerHTML = tasks.map((task, i) => {
    const base = reference[i];
    const full = scores.full[i];
    const delta = full - base;
    return '<tr><th scope="row">' + task + '</th><td class="bars" aria-hidden="true">' +
      '<i style="width:' + base + '%"></i><i style="width:' + full + '%"></i></td>' +
      '<td>' + base.toFixed(1) + '</td><td>' + full.toFixed(1) + '</td>' +
      '<td class="' + (delta < 0 ? 'negative' : 'gain') + '">' +
      (delta > 0 ? '+' : '') + delta.toFixed(1) + '</td></tr>';
  }).join('');
}
find('#baseline').onchange = compare;
compare();

const copy = find('#copy-button');
let resetCopy;
copy.onclick = async () => {
  const bib = find('#bib');
  const label = copy.querySelector('span');
  try {
    await navigator.clipboard.writeText(bib.textContent);
    label.textContent = 'Copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(bib);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    label.textContent = 'Select & copy';
    if (document.execCommand('copy')) {
      selection.removeAllRanges();
      label.textContent = 'Copied';
    }
  }
  clearTimeout(resetCopy);
  resetCopy = setTimeout(() => { label.textContent = 'Copy BibTeX'; }, 2500);
};
