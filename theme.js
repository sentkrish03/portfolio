(function () {
  var root = document.documentElement, KEY = 'theme';
  try { var saved = localStorage.getItem(KEY); if (saved) root.setAttribute('data-theme', saved); } catch (e) {}
  var SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  function current() {
    return root.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  }
  function paint(btn) {
    var dark = current() === 'dark';
    btn.innerHTML = dark ? MOON : SUN;
    btn.setAttribute('aria-label', 'Dark mode');
    btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    btn.title = dark ? 'Dark mode on (click for light)' : 'Light mode on (click for dark)';
  }
  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    paint(btn);
    btn.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(KEY, next); } catch (e) {}
      paint(btn);
    });
    var header = document.querySelector('header.nav'), menuBtn = document.getElementById('menu-toggle');
    if (header && menuBtn) {
      function setMenu(open) {
        header.classList.toggle('open', open);
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      }
      menuBtn.addEventListener('click', function () { setMenu(!header.classList.contains('open')); });
      header.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && header.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
      });
      header.querySelectorAll('nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    }
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { paint(btn); });
  });
})();
