/* =========================================================================
   Pilotage — noyau : utilitaires, Markdown, stockage persistant (IndexedDB)
   Aucune dépendance externe. Aucune donnée n'est envoyée sur le réseau.
   ========================================================================= */
'use strict';
window.P = window.P || {};

/* ---------- Utilitaires ---------- */
P.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
P.uid = prefix => (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
P.pad = n => String(n).padStart(2, '0');
P.isoDay = d => d.getFullYear() + '-' + P.pad(d.getMonth() + 1) + '-' + P.pad(d.getDate());
P.today = () => P.isoDay(new Date());
P.nowIso = () => new Date().toISOString();
P.addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return P.isoDay(d); };
P.dayOf = v => v ? String(v).slice(0, 10) : '';
P.MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
P.fmtDate = v => {
  if (!v) return '';
  const s = String(v); const d = new Date(s.length <= 10 ? s + 'T12:00:00' : s);
  if (isNaN(d)) return s;
  return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
};
P.fmtDateTime = v => {
  if (!v) return '';
  const d = new Date(v); if (isNaN(d)) return String(v);
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
};
P.daysBetween = (a, b) => Math.round((new Date(P.dayOf(b) + 'T12:00:00') - new Date(P.dayOf(a) + 'T12:00:00')) / 86400000);
P.norm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
P.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
P.arr = v => Array.isArray(v) ? v : (v == null || v === '' ? [] : [v]);
P.download = (name, content, mime) => {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
};
P.slug = s => P.norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'export';

/* ---------- Markdown minimal et sûr (le HTML est toujours échappé) ---------- */
P.md = function (src) {
  if (!src) return '';
  const lines = String(src).replace(/\r/g, '').split('\n');
  let out = '', i = 0;
  const inline = t => P.esc(t)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  while (i < lines.length) {
    let l = lines[i];
    if (/^```/.test(l)) {
      const buf = []; i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++; out += '<pre><code>' + P.esc(buf.join('\n')) + '</code></pre>'; continue;
    }
    if (/^\s*\|.*\|\s*$/.test(l)) {
      const rows = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(lines[i++]);
      const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const body = rows.filter(r => !/^\s*\|[\s:|-]+\|\s*$/.test(r));
      out += '<div class="tbl-wrap"><table class="md-table">' + body.map((r, k) =>
        '<tr>' + cells(r).map(c => k === 0 && rows.length > 1 && /^\s*\|[\s:|-]+\|\s*$/.test(rows[1]) ? '<th>' + inline(c) + '</th>' : '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</table></div>';
      continue;
    }
    let m;
    if ((m = l.match(/^(#{1,4})\s+(.*)$/))) { const n = Math.min(m[1].length + 2, 6); out += `<h${n}>${inline(m[2])}</h${n}>`; i++; continue; }
    if (/^\s*[-*]\s+/.test(l)) {
      out += '<ul>'; while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) out += '<li>' + inline(lines[i++].replace(/^\s*[-*]\s+/, '')) + '</li>'; out += '</ul>'; continue;
    }
    if (/^\s*\d+[.)]\s+/.test(l)) {
      out += '<ol>'; while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) out += '<li>' + inline(lines[i++].replace(/^\s*\d+[.)]\s+/, '')) + '</li>'; out += '</ol>'; continue;
    }
    if (/^>\s?/.test(l)) {
      const buf = []; while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(inline(lines[i++].replace(/^>\s?/, ''))); out += '<blockquote>' + buf.join('<br>') + '</blockquote>'; continue;
    }
    if (!l.trim()) { i++; continue; }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|\s*[-*]\s+|\s*\d+[.)]\s+|>|\s*\|)/.test(lines[i])) buf.push(inline(lines[i++]));
    if (!buf.length) { buf.push(inline(lines[i++])); }
    out += '<p>' + buf.join('<br>') + '</p>';
  }
  return out;
};

/* ---------- Stockage ---------- */
P.DB_NAME = 'pilotage-pro';
P.DB_VERSION = 1;
P.S = { records: new Map(), history: [], settings: null, meta: {}, backend: 'indexeddb' };
P.listeners = [];
P.onChange = fn => P.listeners.push(fn);
P.emit = () => P.listeners.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });

P.idb = null;
P.openDB = () => new Promise((resolve, reject) => {
  if (!('indexedDB' in window)) return reject(new Error('IndexedDB indisponible'));
  const req = indexedDB.open(P.DB_NAME, P.DB_VERSION);
  req.onupgradeneeded = () => {
    const db = req.result;
    if (!db.objectStoreNames.contains('records')) db.createObjectStore('records', { keyPath: 'id' });
    if (!db.objectStoreNames.contains('history')) db.createObjectStore('history', { keyPath: 'id' });
    if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
  };
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
P.idbAll = store => new Promise((res, rej) => { const r = P.idb.transaction(store).objectStore(store).getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
P.idbWrite = (ops) => new Promise((res, rej) => {
  // ops: [{store, put: obj} | {store, del: key} | {store, clear: true}]
  const stores = [...new Set(ops.map(o => o.store))];
  const tx = P.idb.transaction(stores, 'readwrite');
  ops.forEach(o => { const s = tx.objectStore(o.store); if (o.clear) s.clear(); else if (o.del) s.delete(o.del); else s.put(o.put); });
  tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error);
});

// Repli localStorage si IndexedDB est indisponible (navigation privée de certains navigateurs)
P.lsKey = 'pilotage-pro-fallback';
P.lsSave = () => { try { localStorage.setItem(P.lsKey, JSON.stringify(P.snapshot())); } catch (e) { P.toast('Échec de l\'enregistrement local : ' + e.message, 'err'); } };

P.persistOps = async ops => {
  try {
    if (P.S.backend === 'indexeddb') await P.idbWrite(ops); else P.lsSave();
    P.S.lastSaveOk = true;
  } catch (e) {
    P.S.lastSaveOk = false; console.error(e);
    P.toast('Attention : l\'enregistrement a échoué (' + e.message + '). Faites une sauvegarde JSON.', 'err');
  }
};

P.load = async () => {
  try {
    P.idb = await P.openDB();
    const [recs, hist, meta] = await Promise.all([P.idbAll('records'), P.idbAll('history'), P.idbAll('meta')]);
    recs.forEach(r => P.S.records.set(r.id, r));
    P.S.history = hist.sort((a, b) => a.at < b.at ? -1 : 1);
    meta.forEach(m => { P.S.meta[m.key] = m.value; });
  } catch (e) {
    console.warn('IndexedDB indisponible, repli localStorage', e);
    P.S.backend = 'localstorage';
    try {
      const raw = localStorage.getItem(P.lsKey);
      if (raw) { const d = JSON.parse(raw); P.applySnapshot(d, true); }
    } catch (e2) { console.error(e2); }
  }
  P.S.settings = P.mergeSettings(P.S.meta.settings);
};

P.setMeta = async (key, value) => {
  P.S.meta[key] = value;
  if (key === 'settings') P.S.settings = value;
  await P.persistOps([{ store: 'meta', put: { key, value } }]);
};

/* ---------- Accès aux enregistrements ---------- */
P.get = id => id ? P.S.records.get(id) : null;
P.all = type => { const out = []; P.S.records.forEach(r => { if (r.type === type) out.push(r); }); return out; };
P.nextNum = type => {
  const counters = P.S.meta.counters || {};
  counters[type] = (counters[type] || 0) + 1; P.S.meta.counters = counters;
  return counters[type];
};

const SYS = ['id', 'type', 'createdAt', 'updatedAt', 'num'];
P.diff = (a, b) => {
  const ch = {}; const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  keys.forEach(k => {
    if (SYS.includes(k)) return;
    const x = JSON.stringify(a ? a[k] ?? null : null), y = JSON.stringify(b ? b[k] ?? null : null);
    const empty = v => v === 'null' || v === '""' || v === '[]';
    if (x !== y && !(empty(x) && empty(y))) ch[k] = [a ? a[k] ?? null : null, b ? b[k] ?? null : null];
  });
  return ch;
};

/** Crée ou met à jour un enregistrement, en traçant l'historique. */
P.save = async (type, data, opts = {}) => {
  const before = data.id ? P.get(data.id) : null;
  const now = P.nowIso();
  const rec = Object.assign({}, before || {}, data, { type });
  if (!rec.id) rec.id = P.uid(type.slice(0, 3));
  if (!rec.createdAt) rec.createdAt = now;
  if (!before && P.ENT[type] && P.ENT[type].numbered && !rec.num) rec.num = P.nextNum(type);
  if (P.ENT[type] && P.ENT[type].beforeSave) P.ENT[type].beforeSave(rec, before);
  const changes = P.diff(before, rec);
  if (before && !Object.keys(changes).length) return rec;
  rec.updatedAt = now;
  P.S.records.set(rec.id, rec);
  const h = { id: P.uid('h'), at: now, recId: rec.id, recType: type, title: P.titleOf(rec), action: before ? 'update' : 'create', changes: before ? changes : {}, projectId: P.projectOf(rec), note: opts.note || '' };
  P.S.history.push(h);
  const ops = [{ store: 'records', put: rec }, { store: 'history', put: h }];
  if (!before && P.S.meta.counters) ops.push({ store: 'meta', put: { key: 'counters', value: P.S.meta.counters } });
  await P.persistOps(ops);
  if (!opts.silent) P.emit();
  return rec;
};

P.remove = async id => {
  const rec = P.get(id); if (!rec) return;
  P.S.records.delete(id);
  const h = { id: P.uid('h'), at: P.nowIso(), recId: id, recType: rec.type, title: P.titleOf(rec), action: 'delete', changes: {}, snapshot: rec, projectId: P.projectOf(rec) };
  P.S.history.push(h);
  await P.persistOps([{ store: 'records', del: id }, { store: 'history', put: h }]);
  P.emit();
};

/** Restaure un enregistrement supprimé à partir de son instantané d'historique. */
P.restoreDeleted = async hid => {
  const h = P.S.history.find(x => x.id === hid); if (!h || !h.snapshot) return;
  const rec = Object.assign({}, h.snapshot);
  P.S.records.set(rec.id, rec);
  const h2 = { id: P.uid('h'), at: P.nowIso(), recId: rec.id, recType: rec.type, title: P.titleOf(rec), action: 'restore', changes: {}, projectId: P.projectOf(rec) };
  P.S.history.push(h2);
  await P.persistOps([{ store: 'records', put: rec }, { store: 'history', put: h2 }]);
  P.emit();
};

P.projectOf = r => {
  if (!r) return null;
  if (r.type === 'project') return r.id;
  if (r.projectId) return r.projectId;
  if (r.projectIds && r.projectIds.length) return r.projectIds[0];
  return null;
};
P.titleOf = r => {
  if (!r) return '';
  const e = P.ENT && P.ENT[r.type];
  if (e && e.title) return e.title(r);
  return r.title || r.name || r.id;
};

/* ---------- Sauvegarde / restauration ---------- */
P.APP_ID = 'pilotage-pro';
P.FORMAT_VERSION = 1;
P.snapshot = () => ({
  app: P.APP_ID, formatVersion: P.FORMAT_VERSION, exportedAt: P.nowIso(),
  records: [...P.S.records.values()], history: P.S.history,
  meta: Object.assign({}, P.S.meta, { settings: P.S.settings })
});
P.applySnapshot = (d, memoryOnly) => {
  P.S.records = new Map(); (d.records || []).forEach(r => P.S.records.set(r.id, r));
  P.S.history = (d.history || []).slice();
  P.S.meta = Object.assign({}, d.meta || {});
  P.S.settings = P.mergeSettings(P.S.meta.settings);
  if (!memoryOnly) return P.persistAll();
};
P.persistAll = async () => {
  if (P.S.backend !== 'indexeddb') { P.lsSave(); return; }
  const ops = [{ store: 'records', clear: true }, { store: 'history', clear: true }, { store: 'meta', clear: true }];
  P.S.records.forEach(r => ops.push({ store: 'records', put: r }));
  P.S.history.forEach(h => ops.push({ store: 'history', put: h }));
  Object.keys(P.S.meta).forEach(k => ops.push({ store: 'meta', put: { key: k, value: k === 'settings' ? P.S.settings : P.S.meta[k] } }));
  await P.persistOps(ops);
};
P.validateBackup = d => {
  if (!d || typeof d !== 'object') throw new Error('Fichier illisible.');
  if (d.format === 'pilotage-chiffre') throw new Error('ENCRYPTED');
  if (d.app !== P.APP_ID || !Array.isArray(d.records)) throw new Error('Ce fichier n\'est pas une sauvegarde de l\'application.');
  return true;
};
/** Fusion : ajoute les nouveaux éléments et garde la version la plus récente de chaque élément. */
P.mergeBackup = async d => {
  let added = 0, updated = 0;
  d.records.forEach(r => {
    const cur = P.S.records.get(r.id);
    if (!cur) { P.S.records.set(r.id, r); added++; }
    else if ((r.updatedAt || '') > (cur.updatedAt || '')) { P.S.records.set(r.id, r); updated++; }
  });
  const known = new Set(P.S.history.map(h => h.id));
  (d.history || []).forEach(h => { if (!known.has(h.id)) P.S.history.push(h); });
  P.S.history.sort((a, b) => a.at < b.at ? -1 : 1);
  const c1 = P.S.meta.counters || {}, c2 = (d.meta && d.meta.counters) || {};
  Object.keys(c2).forEach(k => { c1[k] = Math.max(c1[k] || 0, c2[k]); }); P.S.meta.counters = c1;
  if (!P.S.meta.settings && d.meta && d.meta.settings) { P.S.settings = P.mergeSettings(d.meta.settings); P.S.meta.settings = P.S.settings; }
  await P.persistAll();
  return { added, updated };
};

/* ---------- Chiffrement des exports (WebCrypto, AES-GCM 256, PBKDF2) ---------- */
P.b64 = buf => { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
P.unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
P.deriveKey = async (pass, salt) => {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
};
P.encrypt = async (text, pass) => {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await P.deriveKey(pass, salt);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text));
  return JSON.stringify({ format: 'pilotage-chiffre', v: 1, kdf: 'PBKDF2-SHA256-250000', cipher: 'AES-GCM-256', salt: P.b64(salt), iv: P.b64(iv), data: P.b64(ct) });
};
P.decrypt = async (obj, pass) => {
  const key = await P.deriveKey(pass, P.unb64(obj.salt));
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: P.unb64(obj.iv) }, key, P.unb64(obj.data));
  return new TextDecoder().decode(pt);
};
