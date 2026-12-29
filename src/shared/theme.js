// The theme switch, the same as on learn.sentkrish.com: the new theme spreads out from the button that was
// pressed, and a short note says which theme is on.
import { flushSync } from 'react-dom';

let pressed = null;
if (typeof document !== 'undefined') document.addEventListener('pointerdown', (e) => { pressed = { x: e.clientX, y: e.clientY, at: Date.now() }; }, true);

// Where the press was; from the keyboard, the middle of the focused button.
function origin() {
  if (pressed && Date.now() - pressed.at < 1000) return pressed;
  const r = document.activeElement?.getBoundingClientRect?.();
  return r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: innerWidth - 40, y: 32 };
}

let box;
let hide;
function toast(text) {
  if (!box) {
    box = document.createElement('div');
    box.className = 'toast';
    box.setAttribute('role', 'status');
    document.body.append(box);
  }
  box.textContent = text;
  box.classList.add('show');
  clearTimeout(hide);
  hide = setTimeout(() => box.classList.remove('show'), 2200);
}

export function switchTheme(change) {
  const root = document.documentElement;
  const said = () => toast(root.getAttribute('data-theme') === 'dark' ? 'Dark theme on' : 'Light theme on');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { change(); said(); return; }
  if (!document.startViewTransition) { // an older browser: the colours cross-fade
    root.dataset.theming = 'fade';
    change(); said();
    setTimeout(() => delete root.dataset.theming, 450);
    return;
  }
  const { x, y } = origin();
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.dataset.theming = 'spread';
  const move = document.startViewTransition(() => flushSync(change));
  move.ready.then(() => root.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
    { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
  )).catch(() => {});
  move.finished.finally(() => { delete root.dataset.theming; said(); });
}
