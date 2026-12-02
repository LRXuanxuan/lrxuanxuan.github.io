/* Standalone pages share the site's choices and retain their own tool controls. */
(() => {
  const root = document.documentElement;
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const studio = root.dataset.cornerTool === 'studio';
  const familyKey = 'rc-palette-family-v1';

  function restore() {
    let mode = media.matches ? 'dark' : 'light';
    try {
      const saved = localStorage.getItem('theme');
      if (saved === 'light' || saved === 'dark') mode = saved;
      if (localStorage.getItem(familyKey) === 'blue') root.dataset.cornerFamily = 'blue';
      else delete root.dataset.cornerFamily;
    } catch {
      // Use the operating system colors when storage is unavailable.
    }
    root.dataset.bsTheme = mode;
    if (studio) root.dataset.theme = mode;
  }

  root.toggleAttribute('data-corner-embedded', window.self !== window.top);
  restore();
  media.addEventListener('change', restore);
  window.addEventListener('pageshow', restore);
  window.addEventListener('storage', event => {
    if (event.key === null || event.key === 'theme' || event.key === familyKey) restore();
  });
  if (studio) {
    // The drawing app's existing button updates data-theme in this document.
    new MutationObserver(() => {
      root.dataset.bsTheme = root.dataset.theme;
    }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  }
})();
