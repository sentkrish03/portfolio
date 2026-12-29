import { useEffect, useRef } from 'react';
import { track } from '../../shared/Consent.jsx';
import { mount } from '../../shared/mount.jsx';
import Breadcrumbs from '../../shared/Breadcrumbs.jsx';
import Layout from '../../shared/Layout.jsx';
import formHtml from './contact.html?raw';

function Contact() {
  const box = useRef(null);
  useEffect(() => {
    const form = box.current.querySelector('#contact-form');
    const statusEl = box.current.querySelector('#form-status');
    const onSubmit = async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const btn = form.querySelector('button');
      btn.disabled = true; statusEl.className = 'status'; statusEl.textContent = 'Sending…';
      try {
        const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
        const data = await res.json();
        if (res.ok && data.success) { track('generate_lead', { form: 'contact' }); form.reset(); statusEl.className = 'status ok'; statusEl.textContent = "Thanks! Your message was sent. I'll reply soon."; }
        else throw new Error(data.message || 'Failed');
      } catch (err) { statusEl.className = 'status err'; statusEl.textContent = 'Sorry, something went wrong. Please try again in a moment.'; }
      btn.disabled = false;
    };
    form.addEventListener('submit', onSubmit);
    return () => form.removeEventListener('submit', onSubmit);
  }, []);
  return (
    <Layout current="contact">
      <div className="wrap"><Breadcrumbs trail={[['Home', '/'], ['Contact']]} /></div>
      <div className="wrap page-head">
        <div className="eyebrow">Contact</div>
        <h1>Let's talk.</h1>
        <p>Have an ERP challenge, integration or architecture question? I'd be glad to hear about it. Fill in the form and I'll reply soon.</p>
      </div>
      <div className="wrap contact-wrap">
        <div className="contact"><div ref={box} dangerouslySetInnerHTML={{ __html: formHtml }} /></div>
      </div>
    </Layout>
  );
}

mount(<Contact />);
