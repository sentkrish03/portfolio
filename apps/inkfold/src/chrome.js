// Header behaviour: the light and dark switch, and the menu on small screens.
const root = document.documentElement;
const media = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => (root.getAttribute('data-theme') || (media.matches ? 'dark' : 'light')) === 'dark';

const toggle = document.getElementById('theme-toggle');
const show = () => {
  toggle.setAttribute('aria-pressed', String(isDark()));
  toggle.title = isDark() ? 'Dark mode on (click for light)' : 'Light mode on (click for dark)';
};
toggle.addEventListener('click', (event) => {
  const next = isDark() ? 'light' : 'dark';
  const change = () => {
    root.setAttribute('data-theme', next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Private browsing: the choice just lasts for this page.
    }
    show();
  };
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return change();
  // The new theme spreads out from the button, as on the rest of the site.
  const x = event.clientX || innerWidth - 40;
  const y = event.clientY || 32;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.dataset.theming = 'spread';
  const move = document.startViewTransition(change);
  move.ready
    .then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }))
    .catch(() => {});
  move.finished.finally(() => delete root.dataset.theming);
});
media.addEventListener('change', show);
addEventListener('storage', (e) => e.key === 'theme' && e.newValue && (root.setAttribute('data-theme', e.newValue), show()));
show();

const header = document.querySelector('header.nav');
const menu = document.getElementById('menu-toggle');
const setMenu = (open) => {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
menu.addEventListener('click', () => setMenu(!header.classList.contains('open')));
header.addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false));

// "Skip to content" must not change the address, which selects the tool.
document.querySelector('.skip').addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('app').focus();
});
