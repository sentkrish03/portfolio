import { useRef, useState } from 'react';
import { track } from '../../src/shared/Consent.jsx';
import Layout from '../../src/shared/Layout.jsx';
import Breadcrumbs from '../../src/shared/Breadcrumbs.jsx';
import './tool.css';

// Common frame for every tool: breadcrumb (Home > Tools > this tool), title and intro.
export default function ToolPage({ title, intro, wide, copy, align, children }) {
  // Counted once a visit, the first time someone does something with the tool.
  const used = useRef(false);
  const use = () => { if (used.current || !window.gtag) return; used.current = true; track('tool_use', { tool: title }); };
  return (
    <Layout current="tools" copy={copy}>
      <div className="wrap"><Breadcrumbs trail={[['Home', '/'], ['Tools', '/tools/'], [title]]} /></div>
      <div className={'tool-page' + (wide ? ' wide' : '')}>
        <div className={'tool-head' + (align === 'center' ? '' : ' left')}>
          <h1>{title}</h1>
          <p>{intro}</p>
        </div>
        <div className="stack" onClickCapture={use} onChangeCapture={use}>{children}</div>
      </div>
    </Layout>
  );
}

// Copies text and says so out loud for screen readers.
export function CopyBtn({ text, label = 'Copy' }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); } catch (err) { /* ignore */ } t.remove();
    }
    setDone(true); setTimeout(() => setDone(false), 1500);
  }
  return (
    <button type="button" className="btn ghost copybtn" onClick={copy} disabled={!text}>
      {done ? 'Copied' : label}<span className="sr-only" role="status">{done ? ' to clipboard' : ''}</span>
    </button>
  );
}
