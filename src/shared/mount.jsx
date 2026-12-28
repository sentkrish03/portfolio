import { createRoot } from 'react-dom/client';

// Blocks further down the page rise into place as they are scrolled to. Only what starts below the
// screen is hidden, and only once this has run, so nothing is lost without it.
function reveal(root) {
  if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const seen = new IntersectionObserver((entries) => entries.filter((e) => e.isIntersecting).forEach((e, i) => {
    e.target.style.transitionDelay = Math.min(i, 4) * 90 + 'ms';
    e.target.classList.add('in');
    seen.unobserve(e.target);
    // Afterwards the block is left as it was, so hovering it is not slowed down.
    setTimeout(() => { e.target.classList.remove('rise', 'in'); e.target.style.transitionDelay = ''; }, 1200);
  }), { rootMargin: '0px 0px -8% 0px' });
  root.querySelectorAll('.section-head, .card, .stat, .post-card, .tool-card, .job, .widget, .contact').forEach((el) => {
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add('rise');
    seen.observe(el);
  });
}

export function mount(element) {
  const root = document.getElementById('root');
  const drawn = new MutationObserver(() => { drawn.disconnect(); reveal(root); });
  drawn.observe(root, { childList: true });
  createRoot(root).render(element);
}
