/* =========================================================================
   Pilotage — composants d'interface : fenêtres, formulaires, fiches, listes
   ========================================================================= */
'use strict';
const e = P.esc;

/* ---------- Notifications et fenêtres ---------- */
P.toast = (msg, kind) => {
  const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = msg;
  document.getElementById('toasts').appendChild(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, kind === 'err' ? 7000 : 3000);
};
P.modalStack = [];
P.openModal = (html, opts = {}) => {
  const wrap = document.createElement('div'); wrap.className = 'modal-bg';
  wrap.innerHTML = `<div class="modal ${opts.wide ? 'wide' : ''} ${opts.small ? 'small' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  wrap.addEventListener('mousedown', ev => { if (ev.target === wrap && !opts.sticky) P.closeModal(); });
  document.body.appendChild(wrap); P.modalStack.push(wrap);
  document.body.classList.add('modal-open');
  const f = wrap.querySelector('[autofocus], input:not([type=hidden]), textarea, select'); if (f && window.innerWidth > 700) setTimeout(() => f.focus(), 30);
  return wrap.querySelector('.modal');
};
P.closeModal = () => { const m = P.modalStack.pop(); if (m) m.remove(); if (!P.modalStack.length) document.body.classList.remove('modal-open'); };
P.confirm = (msg, okLabel = 'Confirmer', danger = true) => new Promise(res => {
  const m = P.openModal(`<div class="modal-h"><h3>Confirmation</h3></div><div class="modal-b"><p>${msg}</p></div>
    <div class="modal-f"><button class="btn ghost" data-x="no">Annuler</button><button class="btn ${danger ? 'danger' : 'primary'}" data-x="yes">${e(okLabel)}</button></div>`, { small: true, sticky: true });
  m.addEventListener('click', ev => { const b = ev.target.closest('[data-x]'); if (!b) return; P.closeModal(); res(b.dataset.x === 'yes'); });
});
P.prompt = (title, label, opts = {}) => new Promise(res => {
  const m = P.openModal(`<div class="modal-h"><h3>${e(title)}</h3></div><div class="modal-b"><label class="fld"><span>${e(label)}</span>
    <input type="${opts.type || 'text'}" id="pr-in" value="${e(opts.value || '')}" autofocus></label>${opts.help ? `<p class="muted small">${opts.help}</p>` : ''}</div>
    <div class="modal-f"><button class="btn ghost" data-x="no">Annuler</button><button class="btn primary" data-x="yes">${e(opts.ok || 'Valider')}</button></div>`, { small: true, sticky: true });
  const inp = m.querySelector('#pr-in');
  const done = ok => { const v = inp.value; P.closeModal(); res(ok ? v : null); };
  m.addEventListener('click', ev => { const b = ev.target.closest('[data-x]'); if (b) done(b.dataset.x === 'yes'); });
  inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') done(true); });
});

/* ---------- Badges ---------- */
const CAT_COLOR = {
  idea: 'violet', todo: 'grey', active: 'blue', doing: 'blue', waiting: 'amber', blocked: 'red', validation: 'teal',
  delivered: 'teal', run: 'green', done: 'green', archived: 'grey', abandoned: 'grey', open: 'amber', closed: 'green', ok: 'green', ko: 'red', partial: 'amber'
};
P.statusBadge = (key, v) => {
  if (!v) return '';
  const cat = P.catOf(key, v);
  let c = CAT_COLOR[cat] || 'grey';
  if (!cat) {
    const n = P.norm(v);
    if (/valid|resolu|reussi|pret|publie|production|disponible|autoris/.test(n)) c = 'green';
    else if (/rejet|refus|echou|non disponible|non resolu/.test(n)) c = 'red';
    else if (/confirm|attente|propos|demander|partiel|en cours|preparation|redig|anonym/.test(n)) c = 'amber';
    else if (/remplac|archiv|abandon/.test(n)) c = 'grey';
  }
  return `<span class="badge ${c}">${e(v)}</span>`;
};
P.prioBadge = (p, confirmed, force) => p && (force || p !== 'Non définie') ? `<span class="prio prio-${e(P.slug(p))}" title="${e(((P.S.settings.priorities.find(x => x.name === p) || {}).cat || '') + (confirmed ? ' — confirmée par le manager' : ' — priorité proposée'))}">${e(p)}${confirmed ? ' ✓' : ''}</span>` : '';
P.stateBadge = t => {
  const s = P.taskState(t);
  return { done: '', blocked: '<span class="badge red">Bloquée</span>', waiting: '<span class="badge amber">En attente</span>', dependent: '<span class="badge violet" title="Une tâche préalable n\'est pas terminée">Dépend d\'une autre tâche</span>', actionable: '' }[s];
};
P.uncertain = v => /à confirmer|a confirmer/i.test(String(v || ''));

/* ---------- Libellés de références ---------- */
P.refLabel = id => { const r = P.get(id); return r ? P.titleOf(r) : ''; };
P.refLink = id => {
  const r = P.get(id); if (!r) return '';
  const href = r.type === 'project' ? `#/project/${r.id}` : '';
  return href ? `<a href="${href}" class="ref">${e(P.titleOf(r))}</a>` : `<a href="#" class="ref" data-open="${r.id}">${e(P.titleOf(r))}</a>`;
};
P.projectOptions = (excludeId) => {
  const out = []; const all = P.all('project');
  const walk = (pid, depth) => all.filter(p => (p.parentId || '') === (pid || '') && p.id !== excludeId)
    .sort((a, b) => (a.code || a.name || '').localeCompare(b.code || b.name || '', 'fr', { numeric: true }))
    .forEach(p => { out.push({ id: p.id, label: '  '.repeat(depth) + P.titleOf(p) + (P.isClosedProject(p) ? ' (clos)' : '') }); walk(p.id, depth + 1); });
  walk('', 0);
  all.filter(p => p.parentId && !P.get(p.parentId) && p.id !== excludeId).forEach(p => out.push({ id: p.id, label: P.titleOf(p) }));
  return out;
};
P.refOptions = (ref, rec) => {
  if (ref === 'project') return P.projectOptions(rec && rec.type === 'project' ? rec.id : null);
  let list = P.all(ref);
  if (ref === 'task' && rec) {
    list = list.filter(t => t.id !== rec.id);
    if (rec.projectId) list.sort((a, b) => (b.projectId === rec.projectId) - (a.projectId === rec.projectId));
  }
  if (ref === 'workspace') list.sort((a, b) => (a.order || 0) - (b.order || 0));
  return list.map(r => ({ id: r.id, label: P.titleOf(r) + (r.type === 'task' && r.projectId && (!rec || r.projectId !== rec.projectId) ? ' — ' + P.refLabel(r.projectId) : '') }));
};

/* ---------- Affichage d'une valeur ---------- */
P.fmtValue = (f, v, rec) => {
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return '';
  switch (f.t) {
    case 'bool': return v ? 'Oui' : 'Non';
    case 'date': return e(P.fmtDate(v));
    case 'datetime': return e(P.fmtDateTime(v));
    case 'md': return `<div class="md">${P.md(v)}</div>`;
    case 'textarea': return `<div class="pre">${e(v)}</div>`;
    case 'ref': return f.ref === '*' ? P.refLink(v) : P.refLink(v) || '<span class="muted">(élément supprimé)</span>';
    case 'refs': return P.arr(v).map(id => P.refLink(id)).filter(Boolean).join(', ');
    case 'tags': case 'peoples': return P.arr(v).map(x => `<span class="chip">${e(x)}</span>`).join(' ');
    case 'color': return `<span class="swatch" style="background:${e(v)}"></span>`;
    case 'list': {
      if (f.list === 'priorities') return P.prioBadge(v, rec && rec.priorityConfirmed, true);
      if (/Statuses$/.test(f.list)) return P.statusBadge(f.list, v);
      return e(v);
    }
    case 'rows': {
      const rows = P.arr(v); if (!rows.length) return '';
      return `<div class="tbl-wrap"><table class="tbl compact"><tr>${f.cols.map(c => `<th>${e(c.l)}</th>`).join('')}</tr>${rows.map(r => `<tr>${f.cols.map(c => `<td>${e(c.t === 'date' ? P.fmtDate(r[c.k]) : r[c.k] || '')}</td>`).join('')}</tr>`).join('')}</table></div>`;
    }
    default: return P.uncertain(v) ? `<span class="tbc">${e(v)}</span>` : e(v);
  }
};
P.cellValue = (type, k, r) => {
  if (k === 'num') return r.num ? `<span class="muted">#${r.num}</span>` : '';
  if (k === 'createdAt') return e(P.fmtDate(r.createdAt));
  const f = P.fieldOf(type, k); if (!f) return e(r[k] || '');
  const v = r[k];
  if (f.t === 'textarea' || f.t === 'md') return e(String(v || '').split('\n')[0].slice(0, 120));
  return P.fmtValue(f, v, r);
};
P.plainValue = (f, v) => {
  if (v == null || v === '') return '';
  if (f.t === 'ref') return P.refLabel(v);
  if (f.t === 'refs') return P.arr(v).map(P.refLabel).join(' ; ');
  if (f.t === 'rows') return P.arr(v).map(r => f.cols.map(c => r[c.k] || '').join(' | ')).join(' // ');
  if (Array.isArray(v)) return v.join(' ; ');
  if (f.t === 'bool') return v ? 'Oui' : 'Non';
  return String(v);
};

/* ---------- Formulaires générés depuis le modèle ---------- */
P.input = (f, v, rec) => {
  const id = 'f_' + f.k, nm = `name="${f.k}" id="${id}"`;
  switch (f.t) {
    case 'textarea': return `<textarea ${nm} rows="3">${e(v || '')}</textarea>`;
    case 'md': return `<textarea ${nm} rows="7" class="mono" placeholder="Texte libre. Mise en forme possible : # Titre, **gras**, - liste, | tableau |, \`code\`, \`\`\` bloc de code \`\`\`">${e(v || '')}</textarea>`;
    case 'date': return `<input type="date" ${nm} value="${e(P.dayOf(v))}">`;
    case 'datetime': return `<input type="datetime-local" ${nm} value="${e(v ? String(v).slice(0, 16) : '')}">`;
    case 'number': return `<input type="number" ${nm} value="${e(v ?? '')}">`;
    case 'color': return `<input type="color" ${nm} value="${e(v || '#8b5cf6')}" ${v ? '' : 'data-unset="1"'}>`;
    case 'bool': return `<label class="switch"><input type="checkbox" ${nm} ${v ? 'checked' : ''}><span></span></label>`;
    case 'select': case 'list': {
      const opts = f.t === 'select' ? f.opts : P.listNames(f.list);
      const all = v && !opts.includes(v) ? [...opts, v] : opts;
      return `<select ${nm}>${f.t === 'list' && !f.def ? '<option value=""></option>' : ''}${all.map(o => `<option ${o === v ? 'selected' : ''} value="${e(o)}">${e(o || '—')}</option>`).join('')}</select>`;
    }
    case 'ref': {
      if (f.ref === '*') return `<input type="hidden" ${nm} value="${e(v || '')}"><span class="muted">${v ? P.refLink(v) : '—'}</span>`;
      const opts = P.refOptions(f.ref, rec);
      return `<select ${nm}><option value="">—</option>${opts.map(o => `<option value="${o.id}" ${o.id === v ? 'selected' : ''}>${e(o.label)}</option>`).join('')}</select>`;
    }
    case 'refs': {
      const sel = new Set(P.arr(v)); const opts = P.refOptions(f.ref, rec);
      return `<div class="multi" data-multi="${f.k}"><input type="search" class="multi-filter" placeholder="Filtrer…">
        <div class="multi-list">${opts.map(o => `<label class="${sel.has(o.id) ? 'on' : ''}"><input type="checkbox" value="${o.id}" ${sel.has(o.id) ? 'checked' : ''}> ${e(o.label)}</label>`).join('') || '<span class="muted small">Aucun élément disponible</span>'}</div></div>`;
    }
    case 'tags': case 'peoples': return `<input type="text" ${nm} value="${e(P.arr(v).join(', '))}" placeholder="Valeurs séparées par des virgules" ${f.t === 'peoples' ? 'list="dl-people"' : ''}>`;
    case 'people': return `<input type="text" ${nm} value="${e(v || '')}" list="dl-people" autocomplete="off">`;
    case 'rows': {
      const rows = P.arr(v);
      const row = r => `<tr>${f.cols.map(c => `<td><input type="${c.t === 'date' ? 'date' : 'text'}" data-c="${c.k}" value="${e(r[c.k] || '')}"></td>`).join('')}<td><button type="button" class="icon-btn" data-rowdel title="Supprimer la ligne">✕</button></td></tr>`;
      return `<div class="rows-ed" data-rows="${f.k}"><div class="tbl-wrap"><table class="tbl compact"><thead><tr>${f.cols.map(c => `<th>${e(c.l)}</th>`).join('')}<th></th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>
        <button type="button" class="btn small ghost" data-rowadd>+ Ajouter une ligne</button><template>${row({})}</template></div>`;
    }
    default: return `<input type="text" ${nm} value="${e(v ?? '')}" ${f.ph ? `placeholder="${e(f.ph)}"` : ''}>`;
  }
};
P.collect = (form, type) => {
  const out = {};
  P.ENT[type].fields.forEach(f => {
    if (f.t === 'refs') { const box = form.querySelector(`[data-multi="${f.k}"]`); if (box) out[f.k] = [...box.querySelectorAll('input[type=checkbox]:checked')].map(i => i.value); return; }
    if (f.t === 'rows') {
      const box = form.querySelector(`[data-rows="${f.k}"]`); if (!box) return;
      out[f.k] = [...box.querySelectorAll('tbody tr')].map(tr => { const o = {}; tr.querySelectorAll('[data-c]').forEach(i => { if (i.value.trim()) o[i.dataset.c] = i.value.trim(); }); return o; }).filter(o => Object.keys(o).length);
      return;
    }
    const el = form.querySelector(`[name="${f.k}"]`); if (!el) return;
    if (f.t === 'color' && el.dataset.unset) { out[f.k] = ''; return; }
    if (f.t === 'bool') out[f.k] = el.checked;
    else if (f.t === 'tags' || f.t === 'peoples') out[f.k] = el.value.split(/[,;]/).map(s => s.trim()).filter(Boolean);
    else if (f.t === 'number') out[f.k] = el.value === '' ? null : Number(el.value);
    else out[f.k] = el.value.trim ? el.value.replace(/\s+$/, '') : el.value;
  });
  return out;
};
P.wireForm = root => {
  root.addEventListener('input', ev => {
    if (ev.target.classList.contains('multi-filter')) {
      const q = P.norm(ev.target.value); ev.target.nextElementSibling.querySelectorAll('label').forEach(l => { l.style.display = P.norm(l.textContent).includes(q) ? '' : 'none'; });
    }
  });
  root.addEventListener('change', ev => { if (ev.target.type === 'color') delete ev.target.dataset.unset; if (ev.target.closest('.multi-list')) ev.target.closest('label').classList.toggle('on', ev.target.checked); });
  root.addEventListener('click', ev => {
    if (ev.target.closest('[data-rowadd]')) { const box = ev.target.closest('.rows-ed'); box.querySelector('tbody').insertAdjacentHTML('beforeend', box.querySelector('template').innerHTML); }
    if (ev.target.closest('[data-rowdel]')) ev.target.closest('tr').remove();
  });
};

/** Ouvre le formulaire de création / modification d'un enregistrement. */
P.edit = (type, recOrId, prefill = {}, opts = {}) => {
  const ent = P.ENT[type];
  const rec = typeof recOrId === 'string' ? P.get(recOrId) : recOrId;
  const isNew = !rec || !rec.id;
  const base = Object.assign({}, rec || {}, isNew ? prefill : {});
  ent.fields.forEach(f => { if (base[f.k] == null && f.def != null && (isNew || f.t === 'select' || f.t === 'list')) base[f.k] = typeof f.def === 'function' ? f.def() : f.def; });
  let fields = ent.fields;
  if (opts.group) fields = fields.filter(f => f.g === opts.group);
  const quickOnly = isNew && !opts.full && fields.some(f => f.quick);
  const groups = [...new Set(fields.map(f => f.g || ''))];
  const fieldHtml = f => `<label class="fld ${['textarea', 'md', 'rows', 'refs'].includes(f.t) ? 'full' : ''} ${f.t === 'bool' ? 'inline' : ''}" data-k="${f.k}"><span>${e(f.l)}${f.req ? ' *' : ''}</span>${P.input(f, base[f.k], base)}</label>`;
  let body = '';
  groups.forEach(g => {
    const gf = fields.filter(f => (f.g || '') === g);
    const main = gf.filter(f => quickOnly ? f.quick : !f.more), more = gf.filter(f => quickOnly ? !f.quick : f.more);
    body += `${g && groups.length > 1 ? `<h4 class="grp">${e(g)}</h4>` : ''}<div class="form-grid">${main.map(fieldHtml).join('')}</div>`;
    if (more.length) body += `<details class="more" ${opts.open ? 'open' : ''}><summary>${quickOnly ? 'Compléter maintenant (facultatif)' : 'Plus de champs'} · ${more.length}</summary><div class="form-grid">${more.map(fieldHtml).join('')}</div></details>`;
  });
  const m = P.openModal(`<form class="edit-form" novalidate>
    <div class="modal-h"><h3>${isNew ? 'Nouveau·elle ' + e(ent.label.toLowerCase()) : 'Modifier — ' + e(P.titleOf(rec))}</h3><button type="button" class="icon-btn" data-close aria-label="Fermer">✕</button></div>
    <div class="modal-b">${quickOnly ? '<p class="muted small">Seuls les champs essentiels sont affichés. Tout le reste peut être complété plus tard.</p>' : ''}${body}</div>
    <div class="modal-f">${!isNew ? `<button type="button" class="btn ghost danger-text" data-del>Supprimer</button>` : ''}<span class="spacer"></span>
    <button type="button" class="btn ghost" data-close>Annuler</button><button type="submit" class="btn primary">Enregistrer</button></div></form>`, { wide: fields.length > 8, sticky: true });
  P.wireForm(m);
  m.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => P.closeModal()));
  const del = m.querySelector('[data-del]');
  if (del) del.addEventListener('click', async () => { if (await P.askDelete(rec)) P.closeModal(); });
  m.querySelector('form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const data = P.collect(m, type);
    const missing = fields.filter(f => f.req && !String(data[f.k] || '').trim());
    if (missing.length) { P.toast('Champ obligatoire : ' + missing.map(f => f.l).join(', '), 'err'); return; }
    const saved = await P.save(type, Object.assign(isNew ? Object.assign({}, prefill) : { id: rec.id }, data));
    P.closeModal();
    P.toast(isNew ? ent.label + ' enregistré·e' : 'Modifications enregistrées');
    if (opts.after) opts.after(saved);
  });
};

P.askDelete = async rec => {
  const ok = await P.confirm(`Supprimer « ${e(P.titleOf(rec))} » ? L'élément disparaît des listes, mais une copie est conservée dans l'historique (Paramètres → Historique) et peut être restaurée.`, 'Supprimer');
  if (!ok) return false;
  if (rec.type === 'project') P.all('project').filter(c => c.parentId === rec.id).forEach(c => P.save('project', { id: c.id, parentId: rec.parentId || '' }, { silent: true }));
  await P.remove(rec.id); P.toast('Élément supprimé'); return true;
};

/* ---------- Fiche de consultation d'un enregistrement ---------- */
P.HIST_LABEL = { create: 'Création', update: 'Modification', delete: 'Suppression', restore: 'Restauration' };
P.historyHtml = (list, withTitle) => {
  if (!list.length) return '<p class="muted">Aucun historique.</p>';
  return `<ul class="history">${list.slice().reverse().map(h => {
    const ent = P.ENT[h.recType];
    const ch = Object.keys(h.changes || {}).map(k => {
      const f = ent && P.fieldOf(h.recType, k); const [a, b] = h.changes[k];
      const pv = v => f ? P.plainValue(f, v) : (typeof v === 'object' ? JSON.stringify(v) : String(v ?? ''));
      const A = pv(a), B = pv(b);
      return `<li><b>${e(f ? f.l : k)}</b> : ${A ? `<s>${e(A.slice(0, 200))}</s> → ` : ''}${e(B.slice(0, 300)) || '<i>vidé</i>'}</li>`;
    }).join('');
    return `<li><div class="h-head"><span class="h-date">${e(P.fmtDateTime(h.at))}</span> <span class="badge ${h.action === 'delete' ? 'red' : h.action === 'create' ? 'green' : 'grey'}">${P.HIST_LABEL[h.action] || h.action}</span>
      ${withTitle ? `<span class="muted">${e(ent ? ent.label : h.recType)}</span> ${P.get(h.recId) ? P.refLink(h.recId) : e(h.title)}` : ''}
      ${h.action === 'delete' && h.snapshot && !P.get(h.recId) ? `<button class="btn small ghost" data-restore="${h.id}">Restaurer</button>` : ''}${h.note ? ` <span class="muted">${e(h.note)}</span>` : ''}</div>${ch ? `<ul class="h-ch">${ch}</ul>` : ''}</li>`;
  }).join('')}</ul>`;
};

P.view = id => {
  const r = P.get(id); if (!r) return;
  if (r.type === 'project') { location.hash = '#/project/' + id; return; }
  const ent = P.ENT[r.type]; if (!ent) return;
  const groups = [...new Set(ent.fields.map(f => f.g || ''))];
  let body = '', emptyCount = 0;
  groups.forEach(g => {
    const rows = ent.fields.filter(f => (f.g || '') === g).map(f => {
      const v = P.fmtValue(f, r[f.k], r); if (!v) { emptyCount++; return ''; }
      return `<div class="kv ${['textarea', 'md', 'rows'].includes(f.t) ? 'full' : ''}"><dt>${e(f.l)}</dt><dd>${v}</dd></div>`;
    }).join('');
    if (rows) body += `${g && groups.length > 1 ? `<h4 class="grp">${e(g)}</h4>` : ''}<dl class="kv-grid">${rows}</dl>`;
  });
  const extra = P.relatedHtml(r);
  const hist = P.S.history.filter(h => h.recId === id);
  const m = P.openModal(`<div class="modal-h"><div><div class="muted small">${ent.icon} ${e(ent.label)}${r.num ? ' #' + r.num : ''}</div><h3>${e(P.titleOf(r))}</h3></div><button class="icon-btn" data-close aria-label="Fermer">✕</button></div>
    <div class="modal-b">${P.stateBadge && r.type === 'task' ? `<div class="mb">${P.stateBadge(r)} ${P.openDeps(r).length ? '<span class="muted small">Préalable(s) non terminé(s) : ' + P.openDeps(r).map(d => P.refLink(d.id)).join(', ') + '</span>' : ''}</div>` : ''}
    ${body || '<p class="muted">Fiche encore vide.</p>'}${emptyCount ? `<p class="muted small">${emptyCount} champ(s) non renseigné(s) — à compléter quand l'information sera disponible.</p>` : ''}
    ${extra}<details class="more"><summary>Historique des modifications · ${hist.length}</summary>${P.historyHtml(hist)}</details></div>
    <div class="modal-f">${P.recordActions(r)}<span class="spacer"></span><button class="btn ghost" data-dup>Dupliquer</button><button class="btn primary" data-edit>Modifier</button></div>`, { wide: true });
  m.querySelector('[data-close]').onclick = () => P.closeModal();
  m.querySelector('[data-edit]').onclick = () => { P.closeModal(); P.edit(r.type, r.id, {}, { full: true, after: s => P.view(s.id) }); };
  m.querySelector('[data-dup]').onclick = async () => { const c = Object.assign({}, r); ['id', 'createdAt', 'updatedAt', 'num'].forEach(k => delete c[k]); if (c.title) c.title += ' (copie)'; else if (c.name) c.name += ' (copie)'; const s = await P.save(r.type, c); P.closeModal(); P.view(s.id); };
};

/** Actions spécifiques à un type d'élément (créer une tâche depuis une réunion, etc.) */
P.recordActions = r => {
  const b = (act, label) => `<button class="btn small ghost" data-act="${act}" data-id="${r.id}">${label}</button>`;
  switch (r.type) {
    case 'meeting': return b('meeting-prep', '📋 Préparer') + (r.date ? b('meeting-ics', '📅 Calendrier') : '') + b('meeting-task', '+ Tâche') + b('meeting-decision', '+ Décision') + b('meeting-followup', '+ Attente');
    case 'decision': return b('decision-task', '+ Tâche liée') + (r.status !== 'Remplacée' ? b('decision-replace', 'Remplacer par une nouvelle version') : '');
    case 'task': return (P.isDone(r) ? '' : b('task-done', '✓ Terminer')) + b('task-sub', '+ Sous-tâche') + b('task-followup', '+ Attente liée') + b('task-journal', '+ Journal');
    case 'followup': return P.followupOpen(r) ? b('followup-remind', 'Noter une relance') + b('followup-close', 'Clôturer (réponse reçue)') : '';
    case 'inbox': return b('inbox-convert', 'Transformer…');
    case 'test': return b('test-issue', '→ Base d\'erreurs');
    case 'skill': return b('skill-evidence', '+ Preuve');
    default: return '';
  }
};

P.relatedHtml = r => {
  const sec = (title, list) => list.length ? `<h4 class="grp">${title}</h4><ul class="rel">${list.map(x => `<li>${P.ENT[x.type].icon} ${P.refLink(x.id)} ${x.status ? P.statusBadge(x.type === 'task' ? 'taskStatuses' : x.type === 'followup' ? 'followupStatuses' : x.type === 'decision' ? 'decisionStatuses' : '', x.status) : ''}</li>`).join('')}</ul>` : '';
  if (r.type === 'meeting') return `<details class="more" open><summary>📋 Préparation de la réunion</summary>${P.meetingPrepHtml(r)}</details>` + sec('Tâches issues de la réunion', P.all('task').filter(t => t.meetingId === r.id)) + sec('Décisions prises', P.all('decision').filter(d => d.meetingId === r.id)) + sec('Attentes créées', P.all('followup').filter(f => f.meetingId === r.id));
  if (r.type === 'decision') return sec('Tâches liées', P.all('task').filter(t => t.decisionId === r.id)) + sec('Versions précédentes', P.all('decision').filter(d => d.replacedBy === r.id));
  if (r.type === 'task') return sec('Sous-tâches', P.all('task').filter(t => t.parentTaskId === r.id)) + sec('Tâches qui dépendent de celle-ci', P.all('task').filter(t => P.arr(t.dependsOn).includes(r.id))) + sec('Attentes qui la bloquent', P.openFollowupsFor(r)) + sec('Journal', P.all('journal').filter(j => j.taskId === r.id));
  return '';
};

/* ---------- Tableau générique ---------- */
P.table = (type, list, opts = {}) => {
  const ent = P.ENT[type]; const cols = opts.cols || ent.cols;
  if (!list.length) return `<div class="empty">${opts.empty || 'Rien pour le moment.'}</div>`;
  const label = k => k === 'num' ? 'N°' : k === 'createdAt' ? 'Créé le' : (P.fieldOf(type, k) || { l: k }).l;
  return `<div class="tbl-wrap"><table class="tbl sortable" data-type="${type}"><thead><tr>${cols.map(k => `<th data-sort="${k}">${e(label(k))}</th>`).join('')}<th class="act-col"></th></tr></thead>
    <tbody>${list.map(r => `<tr data-open="${r.id}" class="${r.type === 'task' && P.isDone(r) ? 'done' : ''}">${cols.map(k => `<td data-label="${e(label(k))}">${P.cellValue(type, k, r)}${k === cols[1] && r.type === 'task' ? ' ' + P.stateBadge(r) : ''}</td>`).join('')}<td class="act-col"><button class="icon-btn edit-btn" data-edit="${r.id}" title="Modifier" aria-label="Modifier">✎</button></td></tr>`).join('')}</tbody></table></div>`;
};
P.sortTable = th => {
  const table = th.closest('table'); const idx = [...th.parentNode.children].indexOf(th);
  const dir = th.dataset.dir === 'asc' ? 'desc' : 'asc'; th.parentNode.querySelectorAll('th').forEach(x => delete x.dataset.dir); th.dataset.dir = dir;
  const rows = [...table.tBodies[0].rows];
  rows.sort((a, b) => { const x = a.cells[idx].textContent.trim(), y = b.cells[idx].textContent.trim(); return (dir === 'asc' ? 1 : -1) * x.localeCompare(y, 'fr', { numeric: true }); });
  rows.forEach(r => table.tBodies[0].appendChild(r));
};
