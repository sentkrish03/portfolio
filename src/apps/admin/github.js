const API = 'https://api.github.com';

export class GhError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

export function enc(text) {
  let bin = '';
  new TextEncoder().encode(text).forEach((c) => { bin += String.fromCharCode(c); });
  return btoa(bin);
}
export function dec(b64) {
  return new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
}

export function client(cfg) {
  const repo = `/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;
  const file = (p) => `${repo}/contents/${p.split('/').map(encodeURIComponent).join('/')}`;
  async function gh(path, opts = {}) {
    const headers = { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + cfg.token, 'X-GitHub-Api-Version': '2022-11-28' };
    if (opts.body) headers['Content-Type'] = 'application/json';
    const r = await fetch(API + path, { method: opts.method || 'GET', headers, body: opts.body });
    if (!r.ok) {
      let m = '';
      try { m = (await r.json()).message; } catch (e) { /* ignore */ }
      throw new GhError(m || r.statusText, r.status);
    }
    return r.json();
  }
  const ref = '?ref=' + encodeURIComponent(cfg.branch);
  return {
    async checkRepo() {
      const r = await gh(repo);
      if (r.permissions && !r.permissions.push) throw new GhError('This token cannot write to the repository.', 403);
      return r;
    },
    async list(dir) {
      try { return await gh(file(dir) + ref); } catch (e) { if (e.status === 404) return []; throw e; }
    },
    async read(path) {
      const f = await gh(file(path) + ref);
      return { text: dec(f.content), sha: f.sha };
    },
    async sha(path) {
      try { return (await gh(file(path) + ref)).sha; } catch (e) { if (e.status === 404) return null; throw e; }
    },
    write(path, text, message, sha) {
      const body = { message, content: enc(text), branch: cfg.branch };
      if (sha) body.sha = sha;
      return gh(file(path), { method: 'PUT', body: JSON.stringify(body) });
    },
    writeBase64(path, b64, message) {
      return gh(file(path), { method: 'PUT', body: JSON.stringify({ message, content: b64, branch: cfg.branch }) });
    },
    remove(path, sha, message) {
      return gh(file(path), { method: 'DELETE', body: JSON.stringify({ message, sha, branch: cfg.branch }) });
    },
  };
}

export function friendly(e) {
  if (e.status === 401) return 'GitHub rejected the token. It may be wrong or expired. Create a new token and run the first-time setup again.';
  if (e.status === 403) return 'GitHub says no: check the token has Contents "Read and write" for this repository (' + e.message + ').';
  if (e.status === 404) return 'Repository or branch not found. Check the user, repository and branch names, and that the token can see this repository.';
  if (e.status === 409 || e.status === 422) return 'The post changed on GitHub while you were editing. Reload the list and try again.';
  return 'Something went wrong: ' + e.message;
}
