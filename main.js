'use strict';

const one = (selector, scope = document) => scope.querySelector(selector);
const all = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
const menu = one('.menu-button');
const nav = one('#nav');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  one('use', menu).setAttribute('href', open ? '#plus' : '#menu');
  nav.classList.toggle('is-open', open);
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('is-open')));
document.addEventListener('click', e => {
  if (nav.classList.contains('is-open') && !menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('is-open')) {
    toggleMenu(false);
    menu.focus();
  }
});
one('.header').addEventListener('focusout', e => {
  if (e.relatedTarget && !one('.header').contains(e.relatedTarget)) toggleMenu(false);
});
const links = all('a', nav);
const sections = links.map(link => one(link.hash));
function highlight() {
  const y = one('.header').offsetHeight + Math.min(170, innerHeight * .22);
  let active = sections.reduce((selected, el, index) => el.getBoundingClientRect().top <= y ? index : selected, 0);
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) active = sections.length - 1;
  links.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', highlight, {passive:true});
window.addEventListener('resize', highlight);
highlight();

const filters = all('[data-filter]');
const cards = all('.card');
one('.filters').hidden = false;
function applyFilter(category) {
  filters.forEach(f => f.setAttribute('aria-pressed', String(f.dataset.filter === category)));
  cards.forEach(c => c.hidden = category !== 'all' && c.dataset.category !== category);
  one('#filter-status').textContent = cards.filter(c => !c.hidden).length + ' projects shown';
}
filters.forEach(f => f.addEventListener('click', () => applyFilter(f.dataset.filter)));

// Use the report's nominal per-unit approximation. The IEC maximum case is separate.
function activateModel(model) {
  const slider = one('#impedance', model);
  const iBase = 300000 / (Math.sqrt(3) * 600);
  const zSource = 0.300 / 250;
  function recalculate() {
    const percent = slider.valueAsNumber;
    const kA = iBase / (zSource + percent / 100) / 1000;
    one('#z', model).value = percent.toFixed(2) + '%';
    slider.setAttribute('aria-valuetext', percent.toFixed(2) + ' percent');
    one('#fault', model).value = kA.toFixed(3) + ' kA RMS';
  }
  slider.addEventListener('input', recalculate);
  one('.reset', model).addEventListener('click', () => {
    slider.value = slider.defaultValue;
    recalculate();
  });
  recalculate();
}

const dialog = one('#study');
const reader = one('.study-body', dialog);
let opener;
function readStudy(card) {
  if (card.hidden) applyFilter('all');
  opener = one('h3 a', card);
  const cover = one('img', card).cloneNode();
  cover.loading = 'eager';
  const content = document.createElement('div');
  content.className = 'study-content';
  const heading = document.createElement('h2');
  heading.id = 'study-title';
  heading.textContent = opener.textContent;
  const summary = one('.card-body > p:last-of-type', card).cloneNode(true);
  summary.className = 'summary';
  content.append(one('.kicker', card).cloneNode(true), heading, summary, one('template', card).content.cloneNode(true));
  reader.replaceChildren(cover, content);
  const model = one('.model', reader);
  if (model) activateModel(model);
  if (!dialog.open) dialog.showModal();
  reader.scrollTop = 0;
}
function matchProject() {
  const card = cards.find(c => '#project-' + c.dataset.slug === location.hash);
  if (card) {
    if (!history.state?.fromGallery) one('#projects').scrollIntoView({behavior:'instant'});
    readStudy(card);
  } else if (dialog.open) {
    dialog.close();
  }
}
function dismiss() {
  if (history.state?.fromGallery) history.back();
  else {
    history.replaceState(null, '', '#projects');
    dialog.close();
  }
}
cards.forEach(card => one('a',card).addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  history.pushState({fromGallery:true}, '', event.currentTarget.hash);
  readStudy(card);
}));
one('.close', dialog).addEventListener('click', dismiss);
dialog.addEventListener('cancel', e => { e.preventDefault(); dismiss(); });
dialog.addEventListener('click', e => { if(e.target === dialog) dismiss(); });
dialog.addEventListener('close', () => {
  if (opener) opener.focus({preventScroll:true});
  reader.replaceChildren();
});
window.addEventListener('hashchange', matchProject);
matchProject();

const copy = one('#copy-email');
if (navigator.clipboard && window.isSecureContext) {
  copy.hidden = false;
  let notice;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(one('#email').textContent.trim());
      one('use', copy).setAttribute('href','#check');
      one('#copy-status').textContent = 'Email copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(one('#email'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      one('#copy-status').textContent = 'Email selected for copying';
    }
    clearTimeout(notice);
    notice = setTimeout(() => {
      one('#copy-status').textContent = '';
      one('use', copy).setAttribute('href','#copy');
    },2400);
  });
}
