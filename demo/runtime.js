/* Original Cracktrofy runtime. See NOTICE for upstream design inspiration. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const data = window.CracktrofyData;
  if (!data || !Array.isArray(data.slides) || !data.slides.length) {
    $('error').hidden = false;
    $('error').textContent = 'Presentation data is missing. Run Cracktrofy refresh and keep data.js beside index.html.';
    $('slide').hidden = true;
    for (const button of document.querySelectorAll('button')) button.disabled = true;
    return;
  }
  document.title = `${data.title} | Cracktrofy`;
  const slides = data.slides;
  document.querySelector('.wordmark').href = `#${slides[0].id}`;
  document.querySelector('.skip').addEventListener('click', event => {
    event.preventDefault();
    $('stage').focus();
  });
  const dialogs = [...document.querySelectorAll('dialog')];
  let current = 0;
  let opener;
  for (const _ of slides) $('progress').append(document.createElement('span'));
  function show(index, updateHash = true) {
    current = Math.max(0, Math.min(slides.length - 1, index));
    const slide = slides[current];
    $('slide-title').textContent = slide.title;
    $('body').textContent = slide.body;
    $('label').textContent = slide.label;
    $('ordinal').textContent = `${String(current + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    $('notes').textContent = slide.notes || 'No speaker notes for this slide.';
    $('status').textContent = `${current + 1} / ${slides.length} - ${slide.title}`;
    // Keep boundary controls focusable, so advancing never drops keyboard focus.
    $('previous').setAttribute('aria-disabled', String(current === 0));
    $('next').setAttribute('aria-disabled', String(current === slides.length - 1));
    $('evidence').replaceChildren();
    const evidence = slide.evidence || [];
    if (!evidence.length) {
      $('evidence').textContent = slide.kind === 'inventory' ? 'DETERMINISTIC / indexed paths / see notes for method and digest' : 'CURATED / author-maintained narrative';
    }
    for (const entry of evidence) {
      const line = document.createElement('span');
      line.textContent = `${entry.stale ? 'REVIEW NEEDED' : 'SOURCE'} / ${entry.path} / SHA-256 ${entry.sha256}`;
      if (entry.stale) line.className = 'stale';
      $('evidence').append(line);
    }
    $('extensions').replaceChildren();
    for (const entry of slide.extensions || []) {
      const term = document.createElement('dt');
      const value = document.createElement('dd');
      term.textContent = entry.extension;
      value.textContent = String(entry.count);
      $('extensions').append(term, value);
    }
    [...$('progress').children].forEach((el, i) => el.classList.toggle('past', i <= current));
    $('slide').classList.remove('enter');
    void $('slide').offsetWidth;
    $('slide').classList.add('enter');
    if (updateHash && location.hash !== `#${slide.id}`) location.hash = slide.id;
  }
  function followHash() {
    const id = location.hash.slice(1);
    const index = slides.findIndex(slide => slide.id === id);
    if (index >= 0) {
      $('error').hidden = true;
      show(index, false);
    } else {
      $('error').hidden = !id;
      $('error').textContent = `Unknown slide: ${id}. Showing the opening; use Search to find a slide.`;
      show(0, false);
    }
  }
  function open(id, button) {
    opener = button;
    $(id).showModal();
    if (id === 'search-dialog') {
      $('query').value = '';
      search();
      $('query').focus();
    }
  }
  function search() {
    const query = $('query').value.trim().toLocaleLowerCase();
    const matches = slides.filter(slide =>
      [slide.title, slide.body, slide.notes, ...(slide.evidence || []).map(entry => entry.path)]
        .join(' ').toLocaleLowerCase().includes(query));
    $('result-count').textContent = `${matches.length} ${matches.length === 1 ? 'slide' : 'slides'}`;
    $('results').replaceChildren();
    for (const slide of matches) {
      const button = document.createElement('button');
      button.textContent = `${slide.title} / ${slide.label}`;
      button.addEventListener('click', () => {
        $('search-dialog').close();
        show(slides.indexOf(slide));
        $('stage').focus();
      });
      $('results').append(button);
    }
  }
  $('query').addEventListener('input', search);
  $('previous').addEventListener('click', () => show(current - 1));
  $('next').addEventListener('click', () => show(current + 1));
  for (const name of ['search', 'notes', 'help']) {
    $(`${name}-open`).addEventListener('click', () => open(`${name}-dialog`, $(`${name}-open`)));
  }
  for (const dialog of dialogs) {
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => opener?.focus());
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const controls = [...dialog.querySelectorAll('button:not([disabled]), input')];
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || dialogs.some(dialog => dialog.open) ||
        event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const key = event.key.toLowerCase();
    if (event.target.closest('button, a') && (key === ' ' || key === 'enter')) return;
    const actions = {
      arrowright: () => show(current + 1), pagedown: () => show(current + 1),
      arrowleft: () => show(current - 1), pageup: () => show(current - 1),
      ' ': () => show(current + (event.shiftKey ? -1 : 1)),
      home: () => show(0), end: () => show(slides.length - 1),
      '/': () => open('search-dialog', $('search-open')),
      n: () => open('notes-dialog', $('notes-open')), '?': () => open('help-dialog', $('help-open'))
    };
    if (actions[key]) { event.preventDefault(); actions[key](); }
  });
  window.addEventListener('hashchange', followHash);
  followHash();
})();
