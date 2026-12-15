#!/usr/bin/env node
// Adds food items to the synced Stride data file in a private GitHub repo.
// The app merges them in on its next sync, exactly like an edit from another device.
//
// Usage:
//   GITHUB_TOKEN=... node tools/log-food.mjs --repo owner/stride-data --date 2026-12-15 --meal Lunch --batch lunch-1215 \
//     --items '[{"name":"Dal","portion":"1 katori","kcal":160,"protein":8,"carbs":20,"fat":5}]'
//   ... --remove-batch lunch-1215     (undo a batch)
//
// Safety: optimistic concurrency. We send the file's sha back with the update; if someone else
// changed it in between, GitHub answers 409 and we re-read, re-apply and try again.
// Idempotent per --batch: re-running the same batch does not add duplicates.

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]?.startsWith('--') ? true : arr[i + 1]]] : a), []));
const token = process.env.GITHUB_TOKEN;
const repo = args.repo, path = args.path || 'stride-data.json';
if (!token || !repo || !args.date) { console.error('Need GITHUB_TOKEN, --repo and --date'); process.exit(1); }
if (!/^\d{4}-\d{2}-\d{2}$/.test(args.date)) { console.error('--date must be YYYY-MM-DD'); process.exit(1); }

const api = (p, opts = {}) => fetch(`https://api.github.com/repos/${repo}/contents/${p}`, { ...opts, headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) } });

const newItems = args.items ? JSON.parse(args.items) : [];
for (const it of newItems) for (const k of ['name', 'kcal', 'protein']) if (it[k] == null) { console.error(`Item missing ${k}:`, it); process.exit(1); }

for (let attempt = 1; attempt <= 4; attempt++) {
  const res = await api(path);
  if (!res.ok) { console.error('Read failed', res.status, await res.text()); process.exit(1); }
  const file = await res.json();
  const data = JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'));
  data.food ||= {}; data.stamps ||= {};
  let list = data.food[args.date] || [];
  const before = list.length;
  if (args['remove-batch']) list = list.filter((x) => x.batch !== args['remove-batch']);
  if (newItems.length) {
    if (args.batch && list.some((x) => x.batch === args.batch)) { console.log(`Batch ${args.batch} already logged; nothing to do.`); process.exit(0); }
    const t = Date.now();
    newItems.forEach((it, i) => list.push({
      id: `c${t.toString(36)}${i}`, t, meal: args.meal || 'Snack', source: 'claude', batch: args.batch || null,
      name: it.name, portion: it.portion || '', kcal: Math.round(it.kcal), protein: Math.round(it.protein), carbs: Math.round(it.carbs || 0), fat: Math.round(it.fat || 0), confidence: it.confidence || 'medium',
    }));
  }
  data.food[args.date] = list;
  data.stamps[`food|${args.date}`] = Date.now(); // newest change for this day wins when devices merge
  const body = JSON.stringify({ message: `Food log ${args.date}${args.meal ? ' ' + args.meal : ''} (Claude)`, content: Buffer.from(JSON.stringify(data)).toString('base64'), sha: file.sha });
  const put = await api(path, { method: 'PUT', body });
  if (put.ok) {
    const tot = list.reduce((a, x) => ({ kcal: a.kcal + x.kcal, protein: a.protein + x.protein }), { kcal: 0, protein: 0 });
    console.log(`OK: ${args.date} now has ${list.length} items (was ${before}). Day total ≈ ${tot.kcal} kcal, ${tot.protein} g protein.`);
    process.exit(0);
  }
  if (put.status !== 409 && put.status !== 422) { console.error('Write failed', put.status, await put.text()); process.exit(1); }
  console.log(`Conflict (someone else saved first), retrying ${attempt}/4...`);
}
console.error('Gave up after 4 conflicts.'); process.exit(1);
