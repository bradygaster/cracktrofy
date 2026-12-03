/* Selects the theme before first paint: ?theme= overrides deck config.theme. */
(() => {
  'use strict';
  const themes = ['tape', 'copper'];
  let requested = null;
  try { requested = new URLSearchParams(location.search).get('theme'); } catch { /* opaque URL */ }
  const configured = window.CracktrofyData && window.CracktrofyData.config && window.CracktrofyData.config.theme;
  const theme = themes.includes(requested) ? requested : themes.includes(configured) ? configured : themes[0];
  document.documentElement.dataset.theme = theme;
  window.CracktrofyThemes = window.CracktrofyThemes || {};
})();
