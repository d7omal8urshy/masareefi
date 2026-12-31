// Standalone storage for the app: everything lives on this phone, and a private link (kept only on the phone)
// brings in new bank messages and keeps a copy of the data in the owner's own Google Sheet.
{
const DATA = 'masareefi-data', ROWS = 'masareefi-rows', LINK = 'masareefi-link', QUEUE = 'masareefi-queue', DASH = 'masareefi-dash';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { throw { code: 'quota_exceeded' }; } };
let data = read(DATA, {}), rows = read(ROWS, null), link = read(LINK, null), queue = read(QUEUE, {}), busy = null, last = '', asked = 0, seen = Date.now(); // when it last asked, and when he last opened it
const subs = new Set(), watchers = new Set(), tell = () => subs.forEach(f => f());
const put = (p, d) => {
  const next = { ...data }; d ? next[p] = d : delete next[p]; save(DATA, next); data = next;
  if (link) { queue = { ...queue, [p]: d || null }; save(QUEUE, queue); setTimeout(sync, 400); }
  tell();
};
// One request does both ways: send what changed here, get the messages and the stored data. The key travels in the body, never in an address.
async function sync() {
  if (!link) return; asked = Date.now(); if (busy) return busy.then(() => Object.keys(queue).length ? sync() : 0);
  const sent = queue, say = (busy, ok) => dispatchEvent(new CustomEvent('masareefi-sync', { detail: { busy, ok } })); say(true);
  busy = (async () => {
    try {
      const r = await fetch(link.u, { method: 'POST', body: JSON.stringify({ k: link.k, w: sent }) }), j = await r.json();
      if (!j.ok) throw Error(j.error || 'refused');
      for (const p in sent) if (queue[p] === sent[p]) delete queue[p]; save(QUEUE, queue);
      const next = { ...j.docs }; for (const p in queue) queue[p] ? next[p] = queue[p] : delete next[p];
      if (JSON.stringify(next) !== JSON.stringify(data)) { save(DATA, next); data = next; tell(); }
      if (JSON.stringify(j.rows) !== JSON.stringify(rows)) save(ROWS, rows = j.rows);
      if (j.u && j.u !== read(DASH, '')) { save(DASH, j.u); dash(); }
      last = ''; watchers.forEach(h => h({ type: 'data', result: { payload: { values: rows } } }));
    } catch (e) { last = e.message === 'key' ? 'رمز الربط ما عاد يشتغل' : 'ما فيه اتصال، هذي آخر بيانات محفوظة'; watchers.forEach(h => h({ type: 'error', error: { code: last } })); }
  })();
  await busy; busy = null; say(false, !last);
}
// The dashboard's address comes from the owner's own sheet, so it is never part of the public code
const dash = () => { const u = read(DASH, ''), a = document.getElementById('s-dash'); if (a && /^https:\/\/docs\.google\.com\/spreadsheets\//.test(u)) { a.href = u; a.hidden = false; } };
const snap = (p, d) => ({ id: p.split('/').pop(), exists: !!d, data: () => d && structuredClone(d), metadata: { fromCache: false } });
const listen = f => { subs.add(f); queueMicrotask(f); return () => subs.delete(f); };
const doc = p => ({ set: async d => put(p, structuredClone(d)), update: async d => { if (!data[p]) throw { code: 'invalid_argument' }; put(p, { ...data[p], ...structuredClone(d) }); }, delete: async () => put(p, null), onSnapshot: f => listen(() => f(snap(p, data[p]))) });
const collection = c => ({ onSnapshot: f => listen(() => f({ docs: Object.keys(data).filter(k => k.startsWith(c + '/')).map(k => snap(k, data[k])), metadata: { fromCache: false } })) });
const mcp = { watchTool: (s, t, i, h) => { watchers.add(h); if (rows) queueMicrotask(() => h({ type: 'data', result: { payload: { values: rows } } })); sync(); const id = setInterval(() => { if (!document.hidden && Date.now() - asked >= (Date.now() - seen < 18e4 ? 15e3 : 6e4) - 500) sync(); }, 2000); return () => { watchers.delete(h); clearInterval(id); }; } };
window.claude = { use: async n => n === 'db' ? { doc, collection } : n === 'mcp' ? mcp : null };
addEventListener('visibilitychange', () => { if (!document.hidden) { seen = Date.now(); sync(); } }); addEventListener('online', sync); addEventListener('masareefi-pull', () => { seen = Date.now(); sync(); });
navigator.storage?.persist?.().catch(() => {});

// First run on a phone: paste the pairing code once
const pair = code => { try { const o = JSON.parse(atob(code.trim().replace(/-/g, '+').replace(/_/g, '/'))); return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(o.u) && o.k?.length >= 32 ? o : null; } catch { return null; } };
addEventListener('DOMContentLoaded', () => {
  dash(); if (link) return;
  const box = document.getElementById('dpair'); box.addEventListener('cancel', e => e.preventDefault()); box.showModal();
  document.getElementById('fpair').onsubmit = async e => {
    e.preventDefault(); const err = document.getElementById('p-err'), o = pair(document.getElementById('p-code').value);
    if (!o) { err.textContent = 'الرمز ناقص، انسخه كامل.'; return; }
    err.textContent = 'جاري الربط…'; link = o; await sync(); if (last) { link = null; err.textContent = last; return; }
    save(LINK, o); location.reload();
  };
});
if ('serviceWorker' in navigator) {
  const old = navigator.serviceWorker.controller; let due = false; const swap = () => { if (due && !document.querySelector('dialog[open]')) location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (old) { due = true; swap(); } }); addEventListener('close', swap, true);
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => addEventListener('visibilitychange', () => document.hidden || r.update().catch(() => {}))).catch(() => {});
}
}
