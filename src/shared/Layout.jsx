import { useEffect, useRef, useState } from 'react';
import './site.css';
import { items } from 'virtual:site-content';
import Consent, { openConsent } from './Consent.jsx';
import { switchTheme } from './theme.js';

// Only kinds of insight that have something in them are offered; with just one there is no submenu.
const KINDS = ['News', 'Articles', 'Resources'].filter((k) => items.some((p) => p.kind === 'post' && p.category === k));
const NAV = [
  ['home', 'Home', '/'],
  ['about', 'About', '/about/'],
  ['tools', 'Tools', '/tools/'],
  ['insights', 'Insights', '/insights/', KINDS.length > 1
    ? [['All insights', '/insights/'], ...KINDS.map((k) => [k, '/insights/?type=' + k])]
    : undefined],
];

const SUN = <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
const CHEVRON = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;
const MOON = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>;

function currentTheme() {
  return document.documentElement.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}

function ThemeToggle() {
  const [dark, setDark] = useState(() => currentTheme() === 'dark');
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setDark(currentTheme() === 'dark');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const toggle = () => {
    const next = dark ? 'light' : 'dark';
    switchTheme(() => {
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { /* ignore */ }
      setDark(!dark);
    });
  };
  return (
    <button className="theme-toggle" id="theme-toggle" type="button" aria-label="Dark mode" aria-pressed={dark}
      title={dark ? 'Dark mode on (click for light)' : 'Light mode on (click for dark)'} onClick={toggle}>
      <span key={dark ? 'dark' : 'light'} style={{ display: 'contents' }}>{dark ? MOON : SUN}</span>
    </button>
  );
}

function Header({ current }) {
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState(false);
  const menuBtn = useRef(null);
  const subBtn = useRef(null);
  const nav = useRef(null);
  const onKey = (e) => {
    if (e.key !== 'Escape') return;
    if (sub) { setSub(false); subBtn.current && subBtn.current.focus(); }
    else if (open) { setOpen(false); menuBtn.current && menuBtn.current.focus(); }
  };
  useEffect(() => {
    const away = (e) => { if (nav.current && !nav.current.contains(e.target)) setSub(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, []);
  return (
    <header className={'nav' + (open ? ' open' : '')} onKeyDown={onKey}>
      <div className="wrap">
        <a className="logo" href="/" aria-label="Senthil, home">Senthil<span>.</span></a>
        <nav id="site-menu" aria-label="Main" ref={nav}>
          <ul>
            {NAV.map(([key, label, href, kids]) => kids ? (
              <li key={key} className={'has-sub' + (sub ? ' sub-open' : '')}>
                <a href={href} aria-current={current === key ? 'page' : undefined} onClick={() => setOpen(false)}>{label}</a>
                <button type="button" className="sub-toggle" ref={subBtn} aria-expanded={sub} aria-controls={'sub-' + key}
                  aria-label={label + ' submenu'} onClick={() => setSub(!sub)}>{CHEVRON}</button>
                <ul className="submenu" id={'sub-' + key}>
                  {kids.map(([l, h]) => <li key={l}><a href={h} onClick={() => { setOpen(false); setSub(false); }}>{l}</a></li>)}
                </ul>
              </li>
            ) : (
              <li key={key}><a href={href} aria-current={current === key ? 'page' : undefined} onClick={() => setOpen(false)}>{label}</a></li>
            ))}
            <li className="only-mobile"><a href="/contact/" aria-current={current === 'contact' ? 'page' : undefined} onClick={() => setOpen(false)}>Contact</a></li>
          </ul>
        </nav>
        <div className="nav-actions">
          <ThemeToggle />
          <a className="btn primary" href="/contact/" aria-current={current === 'contact' ? 'page' : undefined}>Get in touch</a>
          <button className="menu-toggle" id="menu-toggle" type="button" ref={menuBtn} aria-expanded={open} aria-controls="site-menu"
            aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
            <svg className="bars" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            <svg className="x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
      </div>
    </header>
  );
}

export default function Layout({ current, copy, children }) {
  return (
    <>
      <a className="skip" href="#main">Skip to main content</a>
      <Header current={current} />
      <main id="main" tabIndex={-1}>{children}</main>
      <footer className="site-footer">
        <div className="wrap foot">
          <div className="brand">
            <a className="logo" href="/" aria-label="Senthil, home">Senthil<span>.</span></a>
            <p>JD Edwards Solution Architect · Montréal, Canada</p>
          </div>
          <nav aria-label="Footer">
            <ul>
              {NAV.map(([key, label, href]) => <li key={key}><a href={href}>{label}</a></li>)}
              <li><a href="/contact/">Contact</a></li>
              <li><a href="/privacy/">Privacy</a></li>
              <li><button type="button" className="linklike" onClick={openConsent}>Cookie choices</button></li>
            </ul>
          </nav>
          <p className="copy">{copy || `© ${new Date().getFullYear()} Senthilkumar Krishnan. All rights reserved.`}</p>
        </div>
      </footer>
      <Consent />
    </>
  );
}
