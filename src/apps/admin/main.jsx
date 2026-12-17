import { useEffect, useRef, useState } from 'react';
import { mount } from '../../shared/mount.jsx';
import Layout from '../../shared/Layout.jsx';
import { parsePost, serializePost } from '../../shared/frontmatter.js';
import { renderMarkdown } from '../../shared/markdown.js';
import { client, enc, friendly } from './github.js';
import { seal, unseal } from './vault.js';
import { normalizeLink } from './link.js';
import './admin.css';

const POSTS_DIR = 'content/posts';
const VAULT_PATH = 'public/vault.json';
const today = () => { const n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); };
const slugify = (t) => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70) || 'post';
// Shrinks a photo in the browser (max 1600px wide, JPEG) so pages stay fast, then returns base64.
async function shrink(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Please choose a JPG, PNG or WebP picture.');
  const bmp = await createImageBitmap(file);
  const w = Math.min(1600, bmp.width), h = Math.round(bmp.height * (w / bmp.width));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(bmp, 0, 0, w, h);
  const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.85));
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return btoa(bin);
}

const EMPTY = { title: '', category: '', date: today(), summary: '', tags: '', link: '', source: '', image: '', body: '', draft: false };

function Msg({ m }) { return <div className={'msg' + (m && m.err ? ' err' : '')} role="status" aria-live="polite">{m ? m.text : ''}</div>; }

function loadSession() {
  try { const v = JSON.parse(sessionStorage.getItem('adminCfg') || 'null'); return v && v.token ? v : null; } catch (e) { return null; }
}

function Login({ onIn }) {
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [setupMsg, setSetupMsg] = useState(null);
  const [setupBusy, setSetupBusy] = useState(false);
  const fails = useRef(0), lockUntil = useRef(0);
  const f = useRef({});
  const get = (k) => (f.current[k] ? f.current[k].value : '');

  async function login(e) {
    e.preventDefault();
    if (Date.now() < lockUntil.current) return setMsg({ text: 'Too many wrong attempts. Please wait 30 seconds and try again.', err: true });
    const u = get('l-user').trim(), p = get('l-pass');
    if (!u || !p) return setMsg({ text: 'Enter your username and password.', err: true });
    setBusy(true); setMsg({ text: 'Signing in…' });
    try {
      const r = await fetch('/vault.json', { cache: 'no-store' });
      if (r.status === 404) return setMsg({ text: 'No sign-in has been created yet. Open "First-time setup" below.', err: true });
      if (!r.ok) throw new Error('Could not load the sign-in file (' + r.status + ').');
      let cfg;
      try { cfg = await unseal(await r.json(), u, p); }
      catch (err) {
        fails.current++; if (fails.current >= 5) { lockUntil.current = Date.now() + 30000; fails.current = 0; }
        await new Promise((res) => setTimeout(res, 1000));
        return setMsg({ text: 'Incorrect username or password.', err: true });
      }
      fails.current = 0;
      try { await client(cfg).checkRepo(); }
      catch (err) { return setMsg({ text: err.status === 401 ? 'Your saved GitHub token has expired or been revoked. Run the first-time setup again with a new token.' : friendly(err), err: true }); }
      sessionStorage.setItem('adminCfg', JSON.stringify(cfg));
      onIn(cfg);
    } catch (err) { setMsg({ text: err.message, err: true }); }
    finally { setBusy(false); }
  }

  async function setup(e) {
    e.preventDefault();
    const cfg = { owner: get('owner').trim(), repo: get('repo').trim(), branch: get('branch').trim() || 'master', token: get('token').trim() };
    const u = get('n-user').trim(), p = get('n-pass'), p2 = get('n-pass2');
    if (!cfg.owner || !cfg.repo || !cfg.token) return setSetupMsg({ text: 'Enter the GitHub user, repository and token.', err: true });
    if (u.length < 3) return setSetupMsg({ text: 'The username needs at least 3 characters.', err: true });
    if (p.length < 12) return setSetupMsg({ text: 'The password needs at least 12 characters.', err: true });
    if (p !== p2) return setSetupMsg({ text: 'The two passwords do not match.', err: true });
    setSetupBusy(true); setSetupMsg({ text: 'Checking the token…' });
    try {
      const gh = client(cfg);
      await gh.checkRepo();
      setSetupMsg({ text: 'Encrypting and saving…' });
      const vault = await seal(cfg, u, p);
      await gh.write(VAULT_PATH, JSON.stringify(vault) + '\n', 'Update admin sign-in', await gh.sha(VAULT_PATH));
      sessionStorage.setItem('adminCfg', JSON.stringify(cfg));
      onIn(cfg);
    } catch (err) { setSetupMsg({ text: friendly(err), err: true }); }
    setSetupBusy(false);
  }
  const ref = (k) => (el) => { f.current[k] = el; };

  return (
    <section className="card" aria-labelledby="h-login">
      <h2 id="h-login">Sign in</h2>
      <form onSubmit={login} noValidate>
        <label>Username<input ref={ref('l-user')} autoComplete="username" autoCapitalize="none" spellCheck={false} /></label>
        <label>Password<input ref={ref('l-pass')} type="password" autoComplete="current-password" /></label>
        <div className="actions"><button className="btn primary" type="submit" disabled={busy}>Sign in</button></div>
      </form>
      <Msg m={msg} />
      <details>
        <summary>First-time setup, or changing your password</summary>
        <p className="hint">This creates your username and password. They lock your GitHub token: it is encrypted in your browser with them and saved to your repository as <code>public/vault.json</code>. Nobody can read the token without them, and nothing is sent anywhere except GitHub. If you forget the password, run this setup again with a token.</p>
        <ol>
          <li>On GitHub, open <strong>Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token</strong>.</li>
          <li>Under <strong>Repository access</strong>, choose <strong>Only select repositories</strong> and pick your site repository.</li>
          <li>Under <strong>Repository permissions</strong>, set <strong>Contents</strong> to <strong>Read and write</strong>, then generate and copy the token.</li>
        </ol>
        <form onSubmit={setup} noValidate>
          <div className="row3">
            <label>GitHub user or organisation<input ref={ref('owner')} defaultValue="sentkrish03" autoComplete="off" /></label>
            <label>Repository<input ref={ref('repo')} defaultValue="portfolio" autoComplete="off" /></label>
            <label>Branch<input ref={ref('branch')} defaultValue="master" autoComplete="off" /></label>
          </div>
          <label>GitHub token<input ref={ref('token')} type="password" autoComplete="off" placeholder="github_pat_…" /></label>
          <div className="row">
            <label>Choose a username<input ref={ref('n-user')} autoComplete="off" autoCapitalize="none" spellCheck={false} /></label>
            <span />
            <label>Choose a password (12+ characters)<input ref={ref('n-pass')} type="password" autoComplete="new-password" /></label>
            <label>Repeat the password<input ref={ref('n-pass2')} type="password" autoComplete="new-password" /></label>
          </div>
          <p className="hint">Use a long passphrase, such as four random words. A short password can be guessed by someone who downloads <code>vault.json</code>.</p>
          <div className="actions"><button className="btn primary" type="submit" disabled={setupBusy}>Create sign-in</button></div>
        </form>
        <Msg m={setupMsg} />
      </details>
    </section>
  );
}

function Editor({ cfg }) {
  const gh = useRef(client(cfg)).current;
  const [posts, setPosts] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null); // { slug, sha }
  const [msg, setMsg] = useState(null);
  const [listMsg, setListMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState('');
  const titleRef = useRef(null);
  const bodyRef = useRef(null);
  const [imgBusy, setImgBusy] = useState(false);
  const [imgMsg, setImgMsg] = useState(null);

  async function addPicture(e, as) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const label = as === 'body' ? (prompt('Describe this picture in a few words (used as the caption and for screen readers):', '') || '').trim() : '';
    if (as === 'body' && !label) return setImgMsg({ text: 'A short description is needed so the picture is accessible. Try again.', err: true });
    setImgBusy(true); setImgMsg({ text: 'Uploading picture…' });
    try {
      const b64 = await shrink(file);
      const name = (form.title ? slugify(form.title).slice(0, 40) : 'post') + '-' + Date.now().toString(36) + '.jpg';
      await gh.writeBase64('public/images/posts/' + name, b64, 'Add picture: ' + name);
      const url = '/images/posts/' + name;
      if (as === 'cover') setForm((f) => ({ ...f, image: url }));
      else {
        const md = '\n\n![' + label.replace(/[\[\]]/g, '') + '](' + url + ')\n\n';
        const t = bodyRef.current; const at = t ? t.selectionStart : form.body.length;
        setForm((f) => ({ ...f, body: f.body.slice(0, at) + md + f.body.slice(at) }));
      }
      setImgMsg({ text: 'Picture added. It will show on the site after you publish and GitHub rebuilds (1–2 minutes).' });
    } catch (err) { setImgMsg({ text: err.status ? friendly(err) : err.message, err: true }); }
    setImgBusy(false);
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function refresh() {
    setListMsg({ text: 'Loading posts…' });
    try {
      const files = (await gh.list(POSTS_DIR)).filter((x) => x.name && x.name.endsWith('.md'));
      const loaded = await Promise.all(files.map(async (x) => {
        const { text, sha } = await gh.read(x.path);
        const { data, body } = parsePost(text);
        return { slug: x.name.replace(/\.md$/, ''), path: x.path, sha, title: data.title || x.name, category: data.category || 'Articles', date: String(data.date || '').slice(0, 10), summary: data.summary || '', tags: data.tags, link: data.link || '', source: data.source || '', image: data.image || '', draft: data.draft === true, body };
      }));
      loaded.sort((a, b) => b.date.localeCompare(a.date));
      setPosts(loaded); setListMsg(null);
    } catch (e) { setListMsg({ text: friendly(e), err: true }); }
  }
  useEffect(() => { refresh(); }, []);

  function reset() { setEditing(null); setForm({ ...EMPTY, date: today() }); setMsg(null); setPreview(''); }
  function validate(p) {
    if (!p.title) return 'Please add a title.';
    if (!p.category) return 'Please add a category.';
    if (!p.summary) return 'Please add a short summary.';
    if (!p.link && !p.body) return 'Add a link, a full article, or both.';
    if (p.link && !/^https?:\/\//i.test(p.link)) return 'That does not look like a web address. Use a full link such as https://example.com/article, or leave the box empty.';
    return '';
  }
  async function publish() {
    const p = { ...form, title: form.title.trim(), category: form.category.trim(), summary: form.summary.trim(), link: normalizeLink(form.link), source: form.source.trim(), image: form.image.trim(), body: form.body.trim(), tags: [...new Set(form.tags.split(/[,\n]/).map((x) => x.trim().replace(/^#+\s*/, '')).filter(Boolean))] };
    const bad = validate(p);
    if (bad) return setMsg({ text: bad, err: true });
    setBusy(true); setMsg({ text: 'Publishing…' });
    try {
      let slug, sha;
      if (editing) { slug = editing.slug; sha = editing.sha; }
      else { const taken = new Set(posts.map((x) => x.slug)); const base = slugify(p.title); slug = base; for (let i = 2; taken.has(slug); i++) slug = base + '-' + i; }
      await gh.write(POSTS_DIR + '/' + slug + '.md', serializePost(p), (editing ? 'Update post: ' : 'Add post: ') + p.title, sha);
      reset(); setMsg({ text: p.draft ? 'Saved as a draft. It is not shown on the site.' : 'Saved! GitHub is rebuilding the site; the post will be live in about 1–2 minutes.' });
      await refresh();
    } catch (e) { setMsg({ text: friendly(e), err: true }); }
    setBusy(false);
  }
  function edit(p) {
    setEditing({ slug: p.slug, sha: p.sha });
    setForm({ title: p.title, category: p.category, date: p.date, summary: p.summary, tags: p.tags.join(', '), link: p.link, source: p.source, image: p.image, body: p.body, draft: p.draft });
    setMsg(null); setPreview('');
    titleRef.current && titleRef.current.scrollIntoView({ behavior: 'smooth' }); titleRef.current && titleRef.current.focus();
  }
  async function del(p) {
    if (!confirm('Delete "' + p.title + '"? This removes it from your site.')) return;
    setListMsg({ text: 'Deleting…' });
    try { await gh.remove(p.path, p.sha, 'Delete post: ' + p.title); await refresh(); setListMsg({ text: 'Deleted. The change will be live in about 1–2 minutes.' }); }
    catch (e) { setListMsg({ text: friendly(e), err: true }); }
  }

  return (
    <>
      <section className="card" aria-labelledby="h-editor">
        <h2 id="h-editor">{editing ? 'Edit post' : 'New post'}</h2>
        <label>Title<input ref={titleRef} value={form.title} onChange={set('title')} maxLength={140} autoComplete="off" /></label>
        <div className="row">
          <label>Category<input list="cat-options" value={form.category} onChange={set('category')} placeholder="News, Articles or Resources" autoComplete="off" /></label>
          <label>Date<input type="date" value={form.date} onChange={set('date')} /></label>
        </div>
        <datalist id="cat-options"><option value="News" /><option value="Articles" /><option value="Resources" /><option value="Reading" /></datalist>
        <label>Short summary (shown on the card)<textarea value={form.summary} onChange={set('summary')} maxLength={260} /></label>
        <label>Hashtags (separated by commas, # is optional)<input value={form.tags} onChange={set('tags')} placeholder="#JDE, #Integration, #Release27" autoComplete="off" /></label>
        <div className="row">
          <label>Link to another site (optional)<input type="text" inputMode="url" value={form.link} onChange={set('link')} placeholder="https://example.com/article" autoComplete="off" /></label>
          <label>Source name (optional)<input value={form.source} onChange={set('source')} placeholder="example.com" autoComplete="off" /></label>
        </div>
        <div className="row">
          <label>Cover picture (shown on the card and top of the article)<input value={form.image} onChange={set('image')} placeholder="/images/posts/… or https://…" autoComplete="off" /></label>
          <label>Upload a cover picture<input type="file" accept="image/jpeg,image/png,image/webp" disabled={imgBusy} onChange={(e) => addPicture(e, 'cover')} /></label>
        </div>
        <label>Full article (optional, markdown)<textarea ref={bodyRef} className="body" value={form.body} onChange={set('body')} placeholder="Write the article here. Use ## for headings, - for lists, **bold**, and [text](https://link)." /></label>
        <div className="actions">
          <label className="btn ghost filebtn">Add a picture to the article<input type="file" accept="image/jpeg,image/png,image/webp" disabled={imgBusy} onChange={(e) => addPicture(e, 'body')} /></label>
          <span className="hint">Click in the article where the picture should go first.</span>
        </div>
        <Msg m={imgMsg} />
        <label className="check"><input type="checkbox" checked={form.draft} onChange={set('draft')} /> Save as a draft (hidden from the site)</label>
        <p className="hint">A post needs a link, a full article, or both. With an article and no link, the card opens the article on your site. Never paste secrets here.</p>
        <div className="actions">
          <button className="btn primary" type="button" onClick={publish} disabled={busy}>{editing ? 'Save changes' : 'Publish'}</button>
          <button className="btn ghost" type="button" onClick={() => setPreview(form.body.trim() ? renderMarkdown(form.body) : '<p class="muted">Nothing to preview yet.</p>')}>Preview article</button>
          <button className="btn ghost" type="button" onClick={reset}>Clear form</button>
        </div>
        <Msg m={msg} />
        <div className="preview prose" aria-label="Article preview" dangerouslySetInnerHTML={{ __html: preview }} />
      </section>
      <section className="card" aria-labelledby="h-list">
        <h2 id="h-list">Your posts</h2>
        <ul className="plist">
          {posts.length ? posts.map((p) => (
            <li key={p.slug}>
              <div><div className="t">{p.title}</div><div className="m">{p.category} · {p.date}{p.body ? ' · article' : ''}{p.link ? ' · link' : ''}{p.draft ? ' · draft' : ''}</div></div>
              <div className="b">
                <button className="btn ghost" type="button" onClick={() => edit(p)}>Edit<span className="sr-only"> {p.title}</span></button>
                <button className="btn ghost" type="button" onClick={() => del(p)}>Delete<span className="sr-only"> {p.title}</span></button>
              </div>
            </li>
          )) : <li className="muted">No posts yet.</li>}
        </ul>
        <Msg m={listMsg} />
      </section>
    </>
  );
}

function Admin() {
  const [cfg, setCfg] = useState(loadSession);
  const signOut = () => { sessionStorage.removeItem('adminCfg'); setCfg(null); };
  return (
    <Layout>
      <div className="admin">
        <div>
          <div className="eyebrow">Admin</div>
          <h1>Publish a post</h1>
          <p className="muted">Sign in to write a post and publish it straight to your site.</p>
          {cfg && <div className="actions"><button className="btn ghost" type="button" onClick={signOut}>Sign out</button></div>}
        </div>
        {cfg ? <Editor cfg={cfg} /> : <Login onIn={setCfg} />}
      </div>
    </Layout>
  );
}

mount(<Admin />);
