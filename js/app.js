/* =========================================================================
   Pilotage — application : navigation, actions, démarrage
   ========================================================================= */
'use strict';
(function () {
const e = P.esc;
P.S.ui = { ws: '' };
try { P.S.ui.ws = localStorage.getItem('pilotage-ws') || ''; } catch (_) {}

const NAV = [
  ['Pilotage', [['#/dashboard', '⌂', 'Tableau de bord'], ['#/today', '☀', 'Aujourd\'hui'], ['#/inbox', '✉', 'Boîte de réception', () => P.all('inbox').filter(i => i.status === 'À traiter').length],
    ['#/projects', '▣', 'Mes projets'], ['#/remaining', '📋', 'Ce qu\'il me reste', () => P.all('task').filter(t => !P.isDone(t) && P.taskState(t) === 'actionable').length], ['#/tasks', '☐', 'Mes tâches'], ['#/calendar', '▦', 'Calendrier'], ['#/list/followup', '⏳', 'En attente de', () => P.all('followup').filter(P.followupOpen).length]]],
  ['Mémoire professionnelle', [['#/list/meeting', '👥', 'Réunions'], ['#/list/decision', '⚖', 'Décisions métier'], ['#/list/journal', '✎', 'Journal de travail'], ['#/docs', '⚙', 'Documentation technique'],
    ['#/list/source', '⛁', 'Sources de données'], ['#/list/resource', '</>', 'Code et ressources'], ['#/list/test', '🧪', 'Tests'], ['#/list/issue', '⚠', 'Erreurs et solutions']]],
  ['Carrière', [['#/list/skill', '★', 'Compétences'], ['#/list/learning', '🎓', 'Apprentissages'], ['#/list/certification', '🏅', 'Certifications'], ['#/reviews', '≡', 'Bilans']]],
  ['', [['#/archives', '🗄', 'Archives'], ['#/settings', '⚙', 'Paramètres']]]
];

P.renderNav = () => {
  const cur = location.hash || '#/dashboard';
  const wss = P.all('workspace').filter(w => w.active !== false && !w.archived).sort((a, b) => (a.order || 0) - (b.order || 0));
  document.getElementById('nav').innerHTML = `<div class="ws-pick"><label class="muted small" for="ws-sel">Espace affiché</label><select id="ws-sel"><option value="">Tous les espaces</option>${wss.map(w => `<option value="${w.id}" ${P.S.ui.ws === w.id ? 'selected' : ''}>${e((w.icon ? w.icon + ' ' : '') + w.name)}</option>`).join('')}</select></div>` +
    NAV.map(([g, items]) => `${g ? `<div class="nav-g">${e(g)}</div>` : '<div class="nav-sep"></div>'}${items.map(([h, ic, l, cnt]) => { const n = cnt ? cnt() : 0; const on = cur === h || (cur.startsWith(h + '/') || cur.startsWith(h + '?')) || (h === '#/projects' && cur.startsWith('#/project/')); return `<a href="${h}" class="${on ? 'on' : ''}"><span class="ni">${ic}</span><span>${e(l)}</span>${n ? `<span class="cnt">${n}</span>` : ''}</a>`; }).join('')}`).join('');
  document.getElementById('ws-sel').onchange = ev => { P.S.ui.ws = ev.target.value; try { localStorage.setItem('pilotage-ws', P.S.ui.ws); } catch (_) {} P.render(); };
  document.querySelectorAll('.bottom-nav a').forEach(a => a.classList.toggle('on', cur.startsWith(a.getAttribute('href'))));
};

/* ---------- Routeur ---------- */
P.parseHash = () => {
  const h = (location.hash || '#/dashboard').slice(2);
  const [path, qs] = h.split('?');
  return { parts: path.split('/').map(decodeURIComponent), params: new URLSearchParams(qs || '') };
};
P.render = () => {
  if (!P.S.ready) return;
  const { parts, params } = P.parseHash();
  const main = document.getElementById('main');
  const scroll = P.S.lastRoute === location.hash ? window.scrollY : 0;
  let html;
  try {
    switch (parts[0]) {
      case 'today': html = P.V.today(params); break;
      case 'inbox': html = P.V.inbox(params); break;
      case 'projects': html = P.V.projects(params); break;
      case 'project': html = P.V.project(params, parts[1], parts[2]); break;
      case 'tasks': html = P.V.tasks(params); break;
      case 'remaining': html = P.V.remaining(params); break;
      case 'calendar': html = P.V.calendar(params); break;
      case 'list': html = parts[1] === 'meeting' ? P.V.meetings(params) : P.V.list(params, parts[1]); break;
      case 'docs': html = P.V.docs(params); break;
      case 'search': html = P.V.search(params); break;
      case 'reviews': html = P.V.reviews(params); break;
      case 'archives': html = P.V.archives(params); break;
      case 'settings': html = P.V.settings(params, parts[1]); break;
      default: html = P.V.dashboard(params);
    }
  } catch (err) { console.error(err); html = `<div class="alert">Erreur d'affichage : ${e(err.message)}. Vos données ne sont pas affectées.</div>`; }
  main.innerHTML = html;
  P.renderNav();
  P.afterRender(parts);
  window.scrollTo(0, scroll);
  P.S.lastRoute = location.hash;
  document.body.classList.remove('nav-open');
};
P.setParam = (k, v) => {
  const { parts, params } = P.parseHash();
  if (v) params.set(k, v); else params.delete(k);
  const qs = params.toString();
  location.hash = '#/' + parts.join('/') + (qs ? '?' + qs : '');
};
P.afterRender = parts => {
  if (parts[0] === 'settings' && parts[1] === 'storage') {
    const ps = document.getElementById('persist-state');
    if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(v => { ps.textContent = v ? 'Oui — le navigateur ne supprimera pas les données automatiquement' : 'Non accordé (le navigateur pourrait libérer l\'espace en cas de saturation)'; });
    else ps.textContent = 'Non pris en charge';
    if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(q => { document.getElementById('quota-state').textContent = (q.usage / 1048576).toFixed(2) + ' Mo utilisés'; });
  }
  // Kanban : glisser-déposer
  document.querySelectorAll('.kcard').forEach(c => c.addEventListener('dragstart', ev => { ev.dataTransfer.setData('text/plain', c.dataset.id); c.classList.add('dragging'); }));
  document.querySelectorAll('.kcol').forEach(col => {
    col.addEventListener('dragover', ev => { ev.preventDefault(); col.classList.add('over'); });
    col.addEventListener('dragleave', () => col.classList.remove('over'));
    col.addEventListener('drop', ev => { ev.preventDefault(); col.classList.remove('over'); const id = ev.dataTransfer.getData('text/plain'); if (id) setTaskStatus(id, col.dataset.status); });
  });
};

/* ---------- Actions ---------- */
const setTaskStatus = async (id, status) => {
  const t = P.get(id); if (!t || t.status === status) return;
  await P.save('task', { id, status });
  if (P.catOf('taskStatuses', status) === 'done') afterTaskDone(P.get(id));
};
const afterTaskDone = async t => {
  if (t.recurrence) {
    const step = { 'Quotidienne': 1, 'Hebdomadaire': 7, 'Mensuelle': 30 }[t.recurrence] || 7;
    const base = t.plannedFor || t.dueDate || P.today();
    const c = Object.assign({}, t); ['id', 'createdAt', 'updatedAt', 'num', 'doneDate', 'startDate', 'result'].forEach(k => delete c[k]);
    c.status = (P.S.settings.taskStatuses.find(s => s.cat === 'todo') || { name: 'À faire' }).name;
    if (t.plannedFor) c.plannedFor = P.addDays(base, step); if (t.dueDate) c.dueDate = P.addDays(t.dueDate, step);
    await P.save('task', c); P.toast('Prochaine occurrence créée');
  }
  const unblocked = P.all('task').filter(x => P.arr(x.dependsOn).includes(t.id) && P.taskState(x) === 'actionable');
  if (unblocked.length) P.toast('Désormais réalisable : ' + unblocked.map(x => x.title).join(', '));
};
const doneName = () => (P.S.settings.taskStatuses.find(s => s.cat === 'done') || { name: 'Terminée' }).name;
const todoName = () => (P.S.settings.taskStatuses.find(s => s.cat === 'todo') || { name: 'À faire' }).name;

const ACTIONS = {
  'task-done': id => setTaskStatus(id, doneName()),
  'task-reopen': id => P.save('task', { id, status: todoName(), doneDate: '' }),
  'task-today': id => { const t = P.get(id); return P.save('task', { id, plannedFor: t.plannedFor === P.today() ? '' : P.today() }); },
  'task-sub': id => { const t = P.get(id); P.closeModal(); P.edit('task', null, { parentTaskId: id, projectId: t.projectId, priority: t.priority }); },
  'task-followup': id => { const t = P.get(id); P.closeModal(); P.edit('followup', null, { projectId: t.projectId, impactTasks: [id], person: t.contact || '', requestDate: P.today() }); },
  'task-journal': id => { const t = P.get(id); P.closeModal(); P.edit('journal', null, { taskId: id, projectId: t.projectId, date: P.today() }); },
  'meeting-task': id => { const m = P.get(id); P.closeModal(); P.edit('task', null, { meetingId: id, projectId: P.arr(m.projectIds)[0] || '' }, { after: () => P.view(id) }); },
  'meeting-decision': id => { const m = P.get(id); P.closeModal(); P.edit('decision', null, { meetingId: id, projectId: P.arr(m.projectIds)[0] || '', date: P.dayOf(m.date) }, { after: () => P.view(id) }); },
  'meeting-followup': id => { const m = P.get(id); P.closeModal(); P.edit('followup', null, { meetingId: id, projectId: P.arr(m.projectIds)[0] || '', requestDate: P.dayOf(m.date) }, { after: () => P.view(id) }); },
  'decision-task': id => { const d = P.get(id); P.closeModal(); P.edit('task', null, { decisionId: id, projectId: d.projectId, title: 'Appliquer : ' + d.title }); },
  'decision-replace': async id => {
    const d = P.get(id); P.closeModal();
    const c = Object.assign({}, d); ['id', 'createdAt', 'updatedAt', 'replacedBy'].forEach(k => delete c[k]); c.status = 'Proposée'; c.date = '';
    P.edit('decision', null, c, { full: true, after: async n => { await P.save('decision', { id, status: 'Remplacée', replacedBy: n.id }, { note: 'remplacée par une nouvelle version' }); P.toast('Ancienne version conservée avec le statut « Remplacée »'); } });
  },
  'followup-remind': async id => {
    const f = P.get(id); const note = await P.prompt('Noter une relance', 'Commentaire (facultatif)', { ok: 'Enregistrer la relance' }); if (note === null) return;
    await P.save('followup', { id, status: 'Relancée', reminders: [...P.arr(f.reminders), { date: P.today(), note }], reminderDate: '' }); P.closeModal(); P.view(id);
  },
  'followup-close': async id => {
    const ans = await P.prompt('Clôturer l\'attente', 'Réponse obtenue', { ok: 'Clôturer' }); if (ans === null) return;
    const closed = (P.S.settings.followupStatuses.find(s => s.cat === 'closed') || { name: 'Résolue' }).name;
    await P.save('followup', { id, status: closed, answer: ans, answerDate: P.today() }); P.closeModal(); P.toast('Attente clôturée — historique conservé');
  },
  'inbox-convert': id => { P.closeModal(); P.convertInbox(id); },
  'inbox-file': id => P.save('inbox', { id, status: 'Classé sans suite' }),
  'test-issue': id => { const t = P.get(id); P.closeModal(); P.edit('issue', null, { title: t.title, projectId: t.projectId, symptoms: t.observed, cause: t.conclusion, status: t.status === 'Réussi' ? 'Résolu' : 'Non résolu' }); },
  'skill-evidence': id => { P.closeModal(); P.edit('skill', id, {}, { full: true }); },
  'daily': () => P.openDaily(),
  'meeting-prep': id => { if (P.modalStack.length) P.closeModal(); P.openMeetingPrep(id); },
  'meeting-ics': id => { const m = P.get(id); P.exportIcs([m], P.slug(m.title) + '.ics'); },
  'meeting-ics-all': () => P.exportIcs(P.upcomingMeetings().filter(m => m.date), 'reunions-a-venir.ics'),
  'notif-perm': async () => { if (!('Notification' in window)) return P.toast('Notifications non disponibles sur ce navigateur. Utilisez l\'export calendrier.', 'err'); const r = await Notification.requestPermission(); P.toast(r === 'granted' ? 'Notifications activées' : 'Notifications refusées'); },
  'print': () => window.print(),
  'edit-group': (id, b) => P.edit('project', id, {}, { group: b.dataset.group }),
  'project-md': id => { const p = P.get(id); P.download(P.slug((p.code || '') + ' ' + p.name) + '.md', P.projectMd(p), 'text/markdown;charset=utf-8'); },
  'export-md-all': () => P.download('fiches-projets-' + P.today() + '.md', P.all('project').sort((a, b) => (a.code || '').localeCompare(b.code || '', 'fr', { numeric: true })).map(P.projectMd).join('\n\n---\n\n'), 'text/markdown;charset=utf-8'),
  'csv': (id, b) => P.download(b.dataset.type + '-' + P.today() + '.csv', P.csv(b.dataset.type), 'text/csv;charset=utf-8'),
  'csv-sel': () => { const t = document.getElementById('csv-type').value; P.download(t + '-' + P.today() + '.csv', P.csv(t), 'text/csv;charset=utf-8'); },
  'review-copy': () => { const t = document.getElementById('review-md'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => P.toast('Copié'), () => { document.execCommand('copy'); P.toast('Copié'); }); },
  'review-dl': (id, b) => P.download('bilan-' + P.slug(b.dataset.label) + '.md', document.getElementById('review-md').value, 'text/markdown;charset=utf-8'),
  'backup-json': async () => { P.download('pilotage-sauvegarde-' + P.today() + '.json', JSON.stringify(P.snapshot(), null, 1), 'application/json'); await P.setMeta('lastBackup', P.today()); P.render(); },
  'backup-enc': async () => {
    if (!window.crypto || !crypto.subtle) return P.toast('Chiffrement indisponible dans ce contexte (ouvrir l\'application en https ou en local).', 'err');
    const pass = await P.prompt('Sauvegarde chiffrée', 'Mot de passe (au moins 8 caractères — il ne pourra pas être récupéré)', { type: 'password', ok: 'Chiffrer et télécharger' });
    if (!pass) return; if (pass.length < 8) return P.toast('Mot de passe trop court', 'err');
    const enc = await P.encrypt(JSON.stringify(P.snapshot()), pass);
    P.download('pilotage-sauvegarde-chiffree-' + P.today() + '.json', enc, 'application/json'); await P.setMeta('lastBackup', P.today()); P.render();
  },
  'wipe': async () => {
    if (!await P.confirm('Effacer <b>toutes</b> les données de cet appareil ? Assurez-vous d\'avoir une sauvegarde.', 'Tout effacer')) return;
    const txt = await P.prompt('Dernière confirmation', 'Tapez EFFACER pour confirmer'); if (txt !== 'EFFACER') return P.toast('Annulé');
    P.S.records = new Map(); P.S.history = []; P.S.meta = {}; P.S.settings = P.mergeSettings(null); await P.persistAll(); location.hash = '#/dashboard'; P.render(); P.welcome();
  },
  'persist': async () => { if (navigator.storage && navigator.storage.persist) { const ok = await navigator.storage.persist(); P.toast(ok ? 'Stockage persistant accordé' : 'Le navigateur a refusé (il l\'accorde souvent après installation de l\'application ou usage régulier)'); P.render(); } },
  'lists-save': async () => {
    const s = Object.assign({}, P.S.settings);
    document.querySelectorAll('[data-list]').forEach(t => {
      const lines = t.value.split('\n').map(x => x.trim()).filter(Boolean);
      s[t.dataset.list] = t.dataset.cat ? lines.map(l => { const [name, cat] = l.split('|').map(x => x.trim()); return { name, cat: cat || '' }; }) : lines;
    });
    await P.setMeta('settings', s); P.toast('Listes enregistrées'); P.render();
  },
  'lists-reset': async () => { if (!await P.confirm('Rétablir toutes les listes par défaut ? Les éléments existants gardent leurs valeurs.', 'Rétablir')) return; const d = P.mergeSettings(null); const s = Object.assign({}, P.S.settings); LISTS().forEach(k => s[k] = d[k]); await P.setMeta('settings', s); P.render(); },
  'apply-template': id => {
    const tpls = P.all('template'); if (!tpls.length) return P.toast('Aucun modèle. Créez-en dans Paramètres → Modèles.', 'err');
    const m = P.openModal(`<div class="modal-h"><h3>Appliquer un modèle</h3><button class="icon-btn" data-close>✕</button></div><div class="modal-b">
      <label class="fld"><span>Modèle</span><select id="tpl">${tpls.map(t => `<option value="${t.id}">${e(t.name)} (${P.arr(t.phases).length} tâches)</option>`).join('')}</select></label>
      <label class="fld"><span>Projet</span><select id="tpl-p">${id ? '' : '<option value="__new">➕ Nouveau projet</option>'}${P.projectOptions().map(o => `<option value="${o.id}" ${o.id === id ? 'selected' : ''}>${e(o.label)}</option>`).join('')}</select></label>
      <p class="muted small">Les tâches sont créées avec le statut « À faire » et la priorité « Non définie », sans date.</p></div>
      <div class="modal-f"><span class="spacer"></span><button class="btn ghost" data-close>Annuler</button><button class="btn primary" data-go>Créer les tâches</button></div>`, { small: true });
    m.querySelectorAll('[data-close]').forEach(b => b.onclick = () => P.closeModal());
    m.querySelector('[data-go]').onclick = async () => {
      const tpl = P.get(m.querySelector('#tpl').value); let pid = m.querySelector('#tpl-p').value; P.closeModal();
      const create = async pid => { for (const ph of P.arr(tpl.phases)) await P.save('task', { title: (ph.phase ? ph.phase + ' — ' : '') + (ph.task || ''), projectId: pid, kind: ph.ttype || '', status: todoName(), priority: 'Non définie' }, { silent: true }); P.emit(); P.toast(P.arr(tpl.phases).length + ' tâches créées'); location.hash = '#/project/' + pid + '/tasks'; };
      if (pid === '__new') P.edit('project', null, { description: 'Créé depuis le modèle « ' + tpl.name + ' »' }, { after: p => create(p.id) }); else create(pid);
    };
  },
  'link-existing': (id, b) => {
    const type = b.dataset.type; const list = P.all(type).filter(r => !P.arr(r.projectIds).includes(id));
    if (!list.length) return P.toast('Aucun élément à lier.');
    const m = P.openModal(`<div class="modal-h"><h3>Lier ${e(P.ENT[type].plural.toLowerCase())}</h3><button class="icon-btn" data-close>✕</button></div><div class="modal-b">${P.input({ k: 'pick', t: 'refs', ref: type }, [], null)}</div>
      <div class="modal-f"><span class="spacer"></span><button class="btn primary" data-go>Lier au projet</button></div>`, { small: true });
    P.wireForm(m); m.querySelector('[data-close]').onclick = () => P.closeModal();
    m.querySelector('[data-go]').onclick = async () => { const ids = [...m.querySelectorAll('input[type=checkbox]:checked')].map(i => i.value); P.closeModal(); for (const rid of ids) await P.save(type, { id: rid, projectIds: [...P.arr(P.get(rid).projectIds), id] }, { silent: true }); P.emit(); };
  }
};
const LISTS = () => ['projectStatuses', 'taskStatuses', 'priorities', 'taskTypes', 'projectLevels', 'confidentiality', 'decisionStatuses', 'followupStatuses', 'sourceTypes', 'sourceLevels', 'resourceTypes', 'resourceStatuses', 'testStatuses', 'issueStatuses', 'skillLevels', 'learningStatuses', 'certStatuses', 'meetingKinds'];

/* ---------- Import ---------- */
P.importFile = async file => {
  let d;
  try { d = JSON.parse(await file.text()); } catch (_) { return P.toast('Fichier JSON illisible.', 'err'); }
  if (d && d.format === 'pilotage-chiffre') {
    const pass = await P.prompt('Sauvegarde chiffrée', 'Mot de passe', { type: 'password', ok: 'Déchiffrer' }); if (!pass) return;
    try { d = JSON.parse(await P.decrypt(d, pass)); } catch (_) { return P.toast('Mot de passe incorrect ou fichier endommagé.', 'err'); }
  }
  try { P.validateBackup(d); } catch (err) { return P.toast(err.message, 'err'); }
  const empty = P.S.records.size === 0;
  const m = P.openModal(`<div class="modal-h"><h3>Importer « ${e(file.name)} »</h3></div><div class="modal-b">
    <p>${d.records.length} élément(s), exporté(s) le ${e(P.fmtDateTime(d.exportedAt))}.</p>
    ${empty ? '<p>L\'application est vide : les données seront simplement chargées.</p>' : '<p><b>Fusionner</b> : ajoute ce qui manque et garde la version la plus récente de chaque élément.<br><b>Remplacer</b> : efface d\'abord les données actuelles de cet appareil.</p>'}</div>
    <div class="modal-f"><button class="btn ghost" data-x="cancel">Annuler</button><span class="spacer"></span>${empty ? '<button class="btn primary" data-x="merge">Charger</button>' : '<button class="btn danger" data-x="replace">Remplacer</button><button class="btn primary" data-x="merge">Fusionner</button>'}</div>`, { small: true, sticky: true });
  m.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-x]'); if (!b) return; P.closeModal();
    if (b.dataset.x === 'cancel') return;
    if (b.dataset.x === 'replace') { if (!await P.confirm('Remplacer toutes les données actuelles par celles du fichier ?', 'Remplacer')) return; await P.applySnapshot(d); P.toast('Données restaurées'); }
    else { const r = await P.mergeBackup(d); P.toast(`Import terminé : ${r.added} ajout(s), ${r.updated} mise(s) à jour`); }
    P.closeWelcome(); P.applyTheme(); P.render();
  });
};

/* ---------- Saisie rapide ---------- */
P.quickCapture = () => {
  const m = P.openModal(`<form><div class="modal-h"><h3>Saisie rapide</h3><button type="button" class="icon-btn" data-close>✕</button></div><div class="modal-b">
    <textarea name="text" rows="3" placeholder="Une demande, une idée, une info entendue en réunion…" autofocus required></textarea>
    <div class="seg qc-kind">${[['inbox', 'Boîte de réception'], ['task', 'Tâche'], ['journal', 'Journal'], ['followup', 'Attente']].map(([k, l], i) => `<label><input type="radio" name="kind" value="${k}" ${i === 0 ? 'checked' : ''}> ${l}</label>`).join('')}</div>
    <p class="muted small">Astuce : la boîte de réception permet de décider plus tard. Raccourci clavier : touche N.</p></div>
    <div class="modal-f"><span class="spacer"></span><button class="btn primary">Enregistrer</button></div></form>`, { small: true });
  const ta = m.querySelector('textarea'); setTimeout(() => ta.focus(), 50);
  m.querySelector('[data-close]').onclick = () => P.closeModal();
  m.querySelector('form').onsubmit = async ev => {
    ev.preventDefault(); const txt = ta.value.trim(); if (!txt) return;
    const kind = m.querySelector('input[name=kind]:checked').value; P.closeModal();
    const first = txt.split('\n')[0].slice(0, 140);
    if (kind === 'inbox') await P.save('inbox', { text: txt, status: 'À traiter' });
    if (kind === 'task') await P.save('task', { title: first, description: txt !== first ? txt : '', status: todoName(), priority: 'Non définie' });
    if (kind === 'journal') await P.save('journal', { date: P.today(), done: txt });
    if (kind === 'followup') await P.save('followup', { expected: first, request: txt, status: 'En attente', requestDate: P.today() });
    P.toast('Enregistré');
  };
};

/* ---------- Écran d'accueil (premier lancement) ---------- */
P.welcome = () => {
  if (document.getElementById('welcome')) return;
  const w = document.createElement('div'); w.id = 'welcome'; w.className = 'modal-bg';
  w.innerHTML = `<div class="modal small"><div class="modal-h"><h3>Bienvenue dans votre espace de pilotage</h3></div><div class="modal-b">
    <p>L'application est vide sur cet appareil. Vos données resteront <b>uniquement sur cet appareil</b>, dans ce navigateur.</p>
    <ul><li><b>Charger les données initiales</b> : sélectionnez le fichier de données initiales fourni avec l'application.</li>
    <li><b>Restaurer une sauvegarde</b> : sélectionnez un fichier exporté depuis un autre appareil (ordinateur ↔ téléphone).</li>
    <li><b>Commencer vide</b> : seuls les espaces et modèles par défaut sont créés.</li></ul></div>
    <div class="modal-f"><button class="btn ghost" data-w="empty">Commencer vide</button><span class="spacer"></span><label class="btn primary">Choisir un fichier…<input type="file" accept=".json,application/json" data-import hidden></label></div></div>`;
  document.body.appendChild(w);
  w.querySelector('[data-w=empty]').onclick = async () => { await P.seedDefaults(); P.closeWelcome(); P.render(); };
};
P.closeWelcome = () => { const w = document.getElementById('welcome'); if (w) w.remove(); };
P.seedDefaults = async () => {
  const ws = [['Entreprise', '💼', 'Professionnel', 'Interne', '#8b5cf6'], ['HETIC', '🎓', 'École', 'Personnel', '#14b8a6'], ['Formations', '📚', 'Apprentissage', 'Personnel', '#0ea5e9'], ['Certifications', '🏅', 'Apprentissage', 'Personnel', '#f59e0b'], ['Personnel', '🏠', 'Personnel', 'Personnel', '#22c55e']];
  for (let i = 0; i < ws.length; i++) await P.save('workspace', { name: ws[i][0], icon: ws[i][1], kind: ws[i][2], confidentiality: ws[i][3], color: ws[i][4], order: i + 1, active: true }, { silent: true });
  P.emit();
};

/* ---------- Thème ---------- */
P.applyTheme = () => {
  const t = P.S.settings.theme || 'auto';
  if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t);
};

/* ---------- Événements globaux ---------- */
document.addEventListener('click', async ev => {
  const t = ev.target;
  const act = t.closest('[data-act]');
  if (act && act.tagName !== 'SELECT') { ev.preventDefault(); ev.stopPropagation(); const fn = ACTIONS[act.dataset.act]; if (fn) await fn(act.dataset.id, act); return; }
  const nw = t.closest('[data-new]');
  if (nw) { ev.preventDefault(); let pre = {}; try { pre = nw.dataset.prefill ? JSON.parse(nw.dataset.prefill) : {}; } catch (_) {} P.edit(nw.dataset.new, null, pre); return; }
  const ed = t.closest('[data-edit]');
  if (ed && ed.dataset.edit) { ev.preventDefault(); const r = P.get(ed.dataset.edit); if (r) P.edit(r.type, r.id, {}, { full: true }); return; }
  const rs = t.closest('[data-restore]');
  if (rs) { ev.preventDefault(); await P.restoreDeleted(rs.dataset.restore); P.toast('Élément restauré'); P.closeModal(); return; }
  const th = t.closest('th[data-sort]'); if (th) { P.sortTable(th); return; }
  const op = t.closest('[data-open]');
  if (op && !t.closest('a[href^="#/"]')) { ev.preventDefault(); if (P.modalStack.length && op.closest('.modal')) P.closeModal(); P.view(op.dataset.open); return; }
  if (t.closest('#menu-btn')) { document.body.classList.toggle('nav-open'); return; }
  if (t.closest('#nav-shade')) { document.body.classList.remove('nav-open'); return; }
  if (t.closest('#fab, #qc-btn')) { P.quickCapture(); return; }
  if (t.closest('#theme-btn')) { const order = ['auto', 'light', 'dark']; const s = Object.assign({}, P.S.settings); s.theme = order[(order.indexOf(s.theme || 'auto') + 1) % 3]; await P.setMeta('settings', s); P.applyTheme(); P.toast('Thème : ' + { auto: 'automatique', light: 'clair', dark: 'sombre' }[s.theme]); return; }
});
document.addEventListener('change', async ev => {
  const t = ev.target;
  if (t.matches('[data-tlk]')) { document.querySelectorAll('.timeline .k-' + t.dataset.tlk).forEach(li => { li.hidden = !t.checked; }); return; }
  if (t.matches('[data-import]')) { const f = t.files[0]; t.value = ''; if (f) P.importFile(f); return; }
  if (t.matches('[data-act-change="task-status"]')) { await setTaskStatus(t.dataset.id, t.value); return; }
  if (t.matches('select.filter, input[type=date].filter')) { P.setParam(t.dataset.param, t.value); return; }
  if (t.matches('[data-pref]')) { const s = Object.assign({}, P.S.settings); s[t.dataset.pref] = t.type === 'number' ? Number(t.value) : t.value; await P.setMeta('settings', s); P.applyTheme(); P.toast('Préférence enregistrée'); return; }
  if (t.matches('[data-auto]')) { const s = Object.assign({}, P.S.settings); s.automations = Object.assign({}, s.automations, { [t.dataset.auto]: t.checked }); await P.setMeta('settings', s); return; }
});
document.addEventListener('input', P.debounce(ev => {
  const t = ev.target;
  if (t.matches('input[type=search].filter')) { const pos = t.selectionStart; P.setParam(t.dataset.param, t.value); setTimeout(() => { const n = document.querySelector(`input.filter[data-param="${t.dataset.param}"]`); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (_) {} } }, 30); }
}, 350));
document.addEventListener('submit', async ev => {
  const f = ev.target;
  if (f.matches('[data-search]')) { ev.preventDefault(); location.hash = '#/search?q=' + encodeURIComponent(f.q.value); return; }
  if (f.matches('#top-search')) { ev.preventDefault(); const q = f.q.value.trim(); if (q) location.hash = '#/search?q=' + encodeURIComponent(q); f.q.blur(); return; }
  const qk = f.dataset.quick; if (!qk) return;
  ev.preventDefault();
  if (qk === 'inbox') { if (!f.text.value.trim()) return; await P.save('inbox', { text: f.text.value.trim(), origin: f.origin.value.trim(), status: 'À traiter' }); P.toast('Ajouté à la boîte de réception'); }
  if (qk === 'journal') { if (!f.done.value.trim()) return; await P.save('journal', { date: P.today(), done: f.done.value.trim(), projectId: f.projectId.value }); P.toast('Ajouté au journal'); }
  if (qk === 'progress') {
    const done = f.done.value.trim(); if (!done) return P.toast('Écris d\'abord ce qui a avancé', 'err');
    const next = f.next.value.trim(), pid = f.dataset.project;
    await P.save('journal', { date: f.date.value || P.today(), done, projectId: pid, next, blocker: f.blocker.value.trim(), result: f.result.value.trim() });
    if (next) await P.save('project', { id: pid, nextStep: next, nextStepDate: P.today() });
    P.toast(next ? 'Avancée notée — prochaine étape mise à jour' : 'Avancée notée dans le journal');
  }
  if (qk === 'task') { if (!f.title.value.trim()) return; await P.save('task', { title: f.title.value.trim(), projectId: f.dataset.project || '', status: todoName(), priority: 'Non définie' }); P.toast('Tâche ajoutée'); }
});
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && P.modalStack.length) { P.closeModal(); return; }
  const inField = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); document.querySelector('#top-search input').focus(); return; }
  if (!inField && !P.modalStack.length && ev.key === 'n' && !ev.ctrlKey && !ev.metaKey) { ev.preventDefault(); P.quickCapture(); }
  if (!inField && !P.modalStack.length && ev.key === '/') { ev.preventDefault(); document.querySelector('#top-search input').focus(); }
});
window.addEventListener('hashchange', () => { while (P.modalStack.length) P.closeModal(); P.render(); });

/* ---------- Démarrage ---------- */
P.start = async () => {
  await P.load();
  P.applyTheme();
  P.S.ready = true;
  P.onChange(() => { P.render(); P.updatePeople(); });
  P.updatePeople();
  P.render();
  P.checkMeetingReminders();
  if (P.S.records.size === 0) P.welcome();
  if (P.S.backend !== 'indexeddb') P.toast('Stockage IndexedDB indisponible : stockage de secours utilisé. Sauvegardez régulièrement.', 'err');
  // Stockage persistant : demandé une fois, silencieusement
  if (navigator.storage && navigator.storage.persist && !P.S.meta.persistAsked) { navigator.storage.persist().catch(() => {}); P.setMeta('persistAsked', true); }
  // Application installable / hors ligne (uniquement en https ou localhost)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => { const nw = reg.installing; nw && nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) P.toast('Nouvelle version installée : elle sera active au prochain lancement. Vos données sont conservées.'); }); });
    }).catch(err => console.warn('Service worker', err));
  }
};
P.updatePeople = () => { const dl = document.getElementById('dl-people'); if (dl) dl.innerHTML = P.people().map(p => `<option value="${e(p)}">`).join(''); };
window.addEventListener('beforeprint', () => document.body.classList.add('printing'));
window.addEventListener('afterprint', () => document.body.classList.remove('printing'));
document.addEventListener('DOMContentLoaded', P.start);
})();
