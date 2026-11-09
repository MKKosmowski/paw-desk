// Sets the theme before Angular boots so the page never flashes the wrong one.
// Keep in sync with ThemeService (src/app/services/theme.ts).
(function () {
  var theme = 'light';
  try {
    var stored = localStorage.getItem('pawdesk-theme');
    if (stored === 'light' || stored === 'dark') {
      theme = stored;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      theme = 'dark';
    }
  } catch (e) {
    // Storage can be unavailable (private mode); fall back to the default.
  }
  document.documentElement.dataset.bsTheme = theme;
})();
