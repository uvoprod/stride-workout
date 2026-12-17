// Cloud sync through a PRIVATE GitHub repository you own.
// Your data is saved as one JSON file; every sync is a commit, so the repo's history is also a full backup.
// The access token stays on each device (its own localStorage entry) and is never exported or synced.
import * as store from './store.js';

const CFG = 'stride.sync';
const PRESYNC = 'stride.presync';
const FILE = 'stride-data.json';

let status = { state: 'off', message: '', at: 0 };
const watchers = new Set();
const setStatus = (s) => { status = { ...status, ...s }; watchers.forEach((w) => w(status)); };
export const onStatus = (fn) => (watchers.add(fn), fn(status), () => watchers.delete(fn));
export const getStatus = () => status;

export function getConfig() {
  try { return JSON.parse(localStorage.getItem(CFG) || 'null'); } catch { return null; }
}
function saveConfig(c) {
  try { c ? localStorage.setItem(CFG, JSON.stringify(c)) : localStorage.removeItem(CFG); } catch { /* blocked */ }
}
export const isConnected = () => !!getConfig()?.token;

const enc = (str) => btoa(unescape(encodeURIComponent(str)));
const dec = (b64) => decodeURIComponent(escape(atob(b64.replace(/\s/g, ''))));

async function api(cfg, path, opts = {}) {
  let res;
  try {
    res = await fetch(`https://api.github.com${path}`, {
      ...opts,
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${cfg.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
    });
  } catch {
    throw Object.assign(new Error('Offline. Your data is safe on this device and will sync later.'), { offline: true });
  }
  return res;
}

async function pull(cfg) {
  const res = await api(cfg, `/repos/${cfg.repo}/contents/${cfg.path || FILE}`);
  if (res.status === 404) {
    // file missing is fine (first sync); repo missing or no access is not
    const repo = await api(cfg, `/repos/${cfg.repo}`);
    if (repo.status === 404) throw new Error(`Repository ${cfg.repo} not found, or the token cannot see it.`);
    return null;
  }
  if (res.status === 401) throw new Error('GitHub did not accept the token. It may have expired.');
  if (res.status === 403) throw new Error('The token does not have permission for this repository.');
  if (!res.ok) throw new Error(`GitHub error ${res.status}.`);
  const j = await res.json();
  if (!j.content && j.size > 0) throw new Error('Your data file is over 1 MB. Export a backup and tell your developer.');
  return { sha: j.sha, data: JSON.parse(dec(j.content || 'e30=')) };
}

async function push(cfg, data, sha) {
  const res = await api(cfg, `/repos/${cfg.repo}/contents/${cfg.path || FILE}`, {
    method: 'PUT',
    body: JSON.stringify({ message: `Stride sync ${new Date().toISOString()}`, content: enc(JSON.stringify(data)), ...(sha ? { sha } : {}) }),
  });
  if (res.status === 409 || res.status === 422) throw Object.assign(new Error('conflict'), { conflict: true });
  if (res.status === 403 || res.status === 404) throw new Error('The token cannot write to this repository. It needs Contents: Read and write.');
  if (!res.ok) throw new Error(`GitHub error ${res.status} while saving.`);
  return (await res.json()).content.sha;
}

let busy = false, again = false;

// "dirty" = this device has changes the cloud hasn't confirmed yet. Persisted, so it survives the app being killed.
const DIRTY = 'stride.dirty';
let edits = 0; // bumps on every local change; lets a sync know if something changed while it was uploading
export const dirtySince = () => Number(localStorage.getItem(DIRTY) || 0);
const markDirty = () => { edits++; if (!dirtySince()) try { localStorage.setItem(DIRTY, String(Date.now())); } catch { /* blocked */ } };
const clearDirty = () => { try { localStorage.removeItem(DIRTY); } catch { /* blocked */ } };

/** Pull, merge, push. Safe to call any time; never throws. */
export async function syncNow({ quiet } = {}) {
  const cfg = getConfig();
  if (!cfg?.token) { setStatus({ state: 'off' }); return false; }
  if (busy) { again = true; return false; }
  busy = true;
  if (!quiet) setStatus({ state: 'syncing', message: '' });
  let changedLocal = false;
  const startEdits = edits;
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const remote = await pull(cfg);
      let merged = store.get();
      if (remote?.data) {
        try { localStorage.setItem(PRESYNC, JSON.stringify(store.get())); } catch { /* full */ }
        merged = store.mergeStates(store.get(), remote.data);
        changedLocal = store.applyMerged(merged) || changedLocal;
      }
      const out = store.cloudCopy(store.get());
      if (remote && JSON.stringify(out) === JSON.stringify(store.cloudCopy(store.mergeStates(remote.data, remote.data)))) break; // nothing new to send
      try { await push(cfg, out, remote?.sha); break; } catch (e) { if (!e.conflict || attempt === 2) throw e; }
    }
    saveConfig({ ...getConfig(), lastSync: Date.now() });
    // only claim "saved" if nothing changed while we were uploading; otherwise another round is coming
    if (edits === startEdits) { clearDirty(); setStatus({ state: 'ok', message: '', at: Date.now() }); }
    else setStatus({ state: 'syncing', message: '' });
  } catch (e) {
    setStatus({ state: e.offline ? 'offline' : 'error', message: e.message });
  } finally {
    busy = false;
    if (again) { again = false; setTimeout(() => syncNow({ quiet: true }), 500); }
  }
  return changedLocal;
}

/** First connection: checks access, then merges both sides. Throws on a bad token or repo. */
export async function connect(repo, token) {
  token = token.trim().replace(/\s+/g, '');
  if (!token) throw new Error('Paste your access token.');
  repo = repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/$/, '').replace(/\s+/g, '');
  // 1. is the token itself valid?
  const me = await api({ token }, '/user');
  if (me.status === 401) throw new Error('GitHub says this token is not valid. Copy it again (it starts with github_pat_) or make a new one.');
  if (!me.ok) throw new Error(`GitHub error ${me.status} while checking the token.`);
  const login = (await me.json()).login;
  if (!repo.includes('/')) repo = `${login}/${repo || 'stride-data'}`; // "stride-data" alone is fine
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Enter the repository as owner/name, e.g. yourname/stride-data.');
  // 2. can the token see the repo?
  const r = await api({ token }, `/repos/${repo}`);
  if (r.status === 404) throw new Error(`Your token works, but it cannot see ${repo}. On GitHub, edit the token: Repository access \u2192 "Only select repositories" \u2192 pick ${repo.split('/')[1]}, and set Contents to "Read and write". Then tap Connect again (same token).`);
  if (!r.ok) throw new Error(`GitHub error ${r.status} while opening ${repo}.`);
  const perms = (await r.json()).permissions;
  if (perms && perms.push === false) throw new Error(`The token can see ${repo} but cannot save to it. Edit the token and set Contents to "Read and write".`);
  const cfg = { repo, token };
  const remote = await pull(cfg); // throws on bad token / repo
  const s = store.get();
  const fresh = !Object.keys(s.sessions).length && !Object.keys(s.food).length && !Object.keys(s.weights).length;
  // a brand-new device takes the cloud copy as it is (its own fresh profile must not win)
  if (remote?.data?.profile && fresh) store.applyMerged(remote.data);
  saveConfig(cfg);
  await syncNow();
  if (status.state === 'error') throw new Error(status.message);
  return true;
}

export function disconnect() { saveConfig(null); setStatus({ state: 'off', message: '' }); }

// automatic triggers
// 1. shortly after any change (1.5 s debounce, so a burst of taps becomes one upload)
// 2. immediately when the app goes to the background (you closed it right after Finish)
// 3. when the app comes back, when the network comes back, and every 30 s while anything is still unsent
let t = null;
store.subscribe((_, info) => {
  if (!info?.local || !info.changed || !isConnected()) return;
  markDirty();
  clearTimeout(t);
  t = setTimeout(() => syncNow({ quiet: true }), 1500);
});
/** Upload right now (e.g. after finishing a workout). */
export function syncSoon() { clearTimeout(t); if (!isConnected()) return; setStatus({ state: 'syncing', message: '' }); syncNow({ quiet: true }); }
addEventListener('online', () => isConnected() && syncNow({ quiet: true }));
document.addEventListener('visibilitychange', () => {
  if (!isConnected()) return;
  if (document.hidden) { if (dirtySince()) { store.flush(); syncSoon(); } }
  else syncNow({ quiet: true });
});
setInterval(() => { if (isConnected() && dirtySince() && !document.hidden && !busy) syncNow({ quiet: true }); }, 30000);
