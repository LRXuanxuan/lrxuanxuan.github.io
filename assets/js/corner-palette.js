(() => {
  'use strict';

  const familyKey = 'rc-palette-family-v1';
  const root = document.documentElement;
  const options = '#mode-toggle + .dropdown-menu [data-corner-palette]';

  // Chirpy's head script owns the light/dark preference and system media query.
  // Restore the independent color family before the browser paints the page.
  function restoreFamily() {
    try {
      if (localStorage.getItem(familyKey) === 'blue') {
        root.dataset.cornerFamily = 'blue';
      } else {
        delete root.dataset.cornerFamily;
      }
    } catch {
      // The current page still supports switching when storage is unavailable.
    }
  }

  function reflectChoice() {
    const blue = root.dataset.cornerFamily === 'blue';
    const dark = root.dataset.bsTheme === 'dark';
    const current = root.hasAttribute('data-theme-persisted')
      ? (blue ? (dark ? 'ocean' : 'sky') : (dark ? 'ink' : 'paper'))
      : 'system';

    document.querySelectorAll(options).forEach(button => {
      const selected = button.dataset.cornerPalette === current;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  function syncFromStorage() {
    restoreFamily();
    const theme = window.Theme;
    if (theme && theme.isToggleable) {
      try {
        const system = theme.isSystemTheme;
        if (root.dataset.bsTheme !== theme.resolvedTheme ||
            root.hasAttribute('data-theme-persisted') === system) {
          theme.update(system ? 'system' : theme.resolvedTheme);
        }
      } catch {
        // Browser privacy settings may limit access to the saved preference.
      }
    }
    reflectChoice();
  }

  restoreFamily();
  document.addEventListener('DOMContentLoaded', reflectChoice);
  window.addEventListener('pageshow', syncFromStorage);
  window.addEventListener('storage', event => {
    if (event.key === null || event.key === 'theme' || event.key === familyKey) {
      syncFromStorage();
    }
  });

  // The native dropdown applies data-theme-mode before the click bubbles here.
  document.addEventListener('click', event => {
    const button = event.target.closest(options);
    if (!button) return;
    const choice = button.dataset.cornerPalette;
    const blue = choice === 'sky' || choice === 'ocean';
    if (blue) root.dataset.cornerFamily = 'blue';
    else delete root.dataset.cornerFamily;
    try {
      if (blue) localStorage.setItem(familyKey, 'blue');
      else localStorage.removeItem(familyKey);
    } catch {
      // Keep the in-page selection.
    }
    reflectChoice();
  });
})();
