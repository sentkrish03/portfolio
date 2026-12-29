import { useEffect, useState } from 'react';

// Google Analytics 4 measurement ID (Analytics > Admin > Data streams). Leave empty to turn it off.
// Nothing from Google is loaded until the visitor accepts, and never on the admin page.
const GA_ID = 'G-KJ6XCQ0MGM';
const KEY = 'analytics-consent';
const OPEN = 'consent:open';

const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };

function load() {
  if (window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID);
  const s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);
}

function clearCookies() {
  const domains = ['', location.hostname, '.' + location.hostname.replace(/^www\./, '')];
  document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => n === '_ga' || n.startsWith('_ga_'))
    .forEach((n) => domains.forEach((d) => { document.cookie = n + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : ''); }));
}

// Counts an action, only once the visitor has accepted. Never send anything a person typed.
export const track = (name, details) => window.gtag?.('event', name, details);

export const openConsent = () => window.dispatchEvent(new Event(OPEN));

export default function Consent() {
  const off = !GA_ID || location.pathname.startsWith('/admin');
  // No banner on arrival: it opens only from "Cookie choices", and nothing is loaded without a yes there.
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (off) return undefined;
    if (read() === 'yes') load(); else clearCookies();
    const open = () => setShow(true);
    const toLearn = (e) => { if (e.target.closest?.('a[href*="learn.sentkrish.com"]')) track('learn_click', { from: location.pathname }); };
    window.addEventListener(OPEN, open);
    document.addEventListener('click', toLearn);
    return () => { window.removeEventListener(OPEN, open); document.removeEventListener('click', toLearn); };
  }, [off]);
  const choose = (value) => {
    try { localStorage.setItem(KEY, value); } catch (e) { /* asked again next time */ }
    setShow(false);
    if (value === 'yes') return load();
    clearCookies();
    if (window.gtag) location.reload();
  };
  if (!show) return null;
  return (
    <aside className="consent" aria-label="Analytics cookies">
      <p>May I use Google Analytics cookies to count visits? Nothing is collected unless you accept. <a href="/privacy/">Privacy</a></p>
      <div>
        <button type="button" className="btn ghost" onClick={() => choose('no')}>Decline</button>
        <button type="button" className="btn ghost" onClick={() => choose('yes')}>Accept</button>
      </div>
    </aside>
  );
}
