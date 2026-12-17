import { useEffect, useRef, useState } from 'react';

// Sticky "On this page" bar. sections: [[id, label], ...]. Highlights the section being read.
export default function SectionNav({ sections }) {
  const [active, setActive] = useState(sections[0][0]);
  const bar = useRef(null);

  useEffect(() => {
    const update = () => {
      const nav = document.querySelector('.section-nav');
      const line = (nav ? nav.getBoundingClientRect().bottom : 0) + 24; // just below the sticky bars
      let cur = sections[0][0];
      for (const [id] of sections) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) cur = id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = sections[sections.length - 1][0];
      setActive(cur);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, [sections]);

  // keep the active pill visible when the bar scrolls sideways on phones
  useEffect(() => {
    const el = bar.current && bar.current.querySelector('[aria-current="true"]');
    if (el && bar.current.scrollWidth > bar.current.clientWidth) {
      bar.current.scrollTo({ left: el.offsetLeft - 24, behavior: 'smooth' });
    }
  }, [active]);

  return (
    <nav className="section-nav" aria-label="On this page">
      <div className="wrap">
        <span className="section-nav-label" aria-hidden="true">On this page</span>
        <ul ref={bar}>
          {sections.map(([id, label]) => (
            <li key={id}><a href={'#' + id} aria-current={active === id ? 'true' : undefined}>{label}</a></li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
