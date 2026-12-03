// Sync settings card + the connect form (used in Me and on the first screen of a new device).
import { connect, disconnect, getConfig, getStatus, isConnected, onStatus, syncNow } from '../core/sync.js';
import { h, icon, toast } from './kit.js';
import { sfx } from '../audio/sfx.js';

const TOKEN_URL = 'https://github.com/settings/personal-access-tokens/new?name=Stride%20sync&description=Lets%20the%20Stride%20app%20save%20its%20data%20file&expires_in=366&contents=write';
const REPO_URL = 'https://github.com/new?name=stride-data&visibility=private&description=Stride%20app%20data%20(private)';

export function ago(ms) {
  if (!ms) return 'never';
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 45) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} days ago`;
}

export function connectForm(onDone) {
  const repo = h('input', { class: 'txt-in', type: 'text', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', placeholder: 'yourname/stride-data', 'aria-label': 'Private repository (owner/name)' });
  const token = h('input', { class: 'txt-in', type: 'password', autocomplete: 'off', placeholder: 'github_pat_…', 'aria-label': 'GitHub access token' });
  const btn = h('button', { class: 'btn primary big', onclick: async () => {
    btn.disabled = true; btn.textContent = 'Connecting…';
    try {
      await connect(repo.value, token.value);
      sfx.set(3); toast('Sync is on');
      onDone?.();
    } catch (e) { toast(e.message, 5000); } finally { btn.disabled = false; btn.textContent = 'Connect'; }
  } }, 'Connect');
  return h('div', { class: 'sync-form' },
    h('ol', { class: 'steps-list' },
      h('li', null, h('b', null, 'A private GitHub repo for your data. '), 'Only you can see it. ', h('a', { class: 'link-btn inline', href: REPO_URL, target: '_blank', rel: 'noopener' }, 'Create one'), ' (skip if you already have one).'),
      h('li', null, h('b', null, 'An access token. '), h('a', { class: 'link-btn inline', href: TOKEN_URL, target: '_blank', rel: 'noopener' }, 'Create a token'), ': under Repository access pick ', h('i', null, 'Only select repositories'), ' and choose your data repo, set Contents to ', h('i', null, 'Read and write'), ', then generate and copy it.'),
      h('li', null, h('b', null, 'Paste both here. '), 'Do the same on each device, using the same repo and token.')),
    h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Private repository'), repo),
    h('label', { class: 'field' }, h('span', { class: 'eyebrow' }, 'Access token'), token),
    btn,
    h('p', { class: 'muted small' }, 'The token is stored on this device only and is used only to talk to GitHub. Nothing is ever deleted: devices are merged record by record, and every sync is saved in the repo’s history.'));
}

export function syncCard(rerender) {
  const card = h('section', { class: 'card sync-card' }, h('div', { class: 'sec-head' }, h('h2', null, 'Sync & cloud backup')));
  if (!isConnected()) {
    card.append(h('p', { class: 'muted' }, 'Keep your phone and computer in step, and keep a safe copy in the cloud. Takes about 2 minutes, once.'), connectForm(rerender));
    return card;
  }
  const cfg = getConfig();
  const line = h('p', { class: 'sync-line' });
  let off = null, painted = false;
  off = onStatus((st) => {
    if (painted && !line.isConnected) { off?.(); return; }
    painted = true;
    const txt = st.state === 'syncing' ? 'Syncing…' : st.state === 'error' ? `Problem: ${st.message}` : st.state === 'offline' ? 'Offline. Will sync when you are back online.' : `Synced ${ago(getConfig()?.lastSync)}`;
    line.className = `sync-line ${st.state}`;
    line.replaceChildren(icon('cloud', 18), ' ', txt);
  });
  card.append(line,
    h('p', { class: 'muted small' }, `Saving to ${cfg.repo} (private). Changes sync a few seconds after you make them, and when you open the app.`),
    h('div', { class: 'row-actions' },
      h('button', { class: 'btn', onclick: async () => { await syncNow(); const st = getStatus(); toast(st.state === 'ok' ? 'Up to date' : st.message || 'Could not sync', 3500); } }, 'Sync now'),
      h('a', { class: 'btn ghost', href: `https://github.com/${cfg.repo}/commits/main`, target: '_blank', rel: 'noopener' }, 'Backup history')),
    h('button', { class: 'link-btn danger', onclick: () => { if (confirm('Turn off sync on this device? Your data stays here and in the cloud.')) { disconnect(); rerender?.(); } } }, 'Turn off sync on this device'));
  return card;
}
