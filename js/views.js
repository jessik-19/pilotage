/* =========================================================================
   Pilotage — écrans
   ========================================================================= */
'use strict';
(function () {
const e = P.esc;
P.V = {};

/* ---------- Petites briques ---------- */
const doneStatus = () => (P.S.settings.taskStatuses.find(s => s.cat === 'done') || { name: 'Terminée' }).name;
const hdr = (title, sub, actions) => `<div class="page-h"><div><h1>${title}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div><div class="page-actions">${actions || ''}</div></div>`;
const btnNew = (type, label, prefill) => `<button class="btn primary" data-new="${type}" ${prefill ? `data-prefill='${e(JSON.stringify(prefill))}'` : ''}>+ ${label || P.ENT[type].label}</button>`;
const card = (title, body, opts = {}) => `<section class="card ${opts.cls || ''}">${title ? `<div class="card-h"><h2>${title}</h2>${opts.action || ''}</div>` : ''}<div class="card-b">${body}</div></section>`;
const isOverdue = t => t.dueDate && t.dueDate < P.today() && !P.isDone(t);
P.taskLine = (t, opts = {}) => {
  const proj = t.projectId ? P.get(t.projectId) : null;
  const meta = [
    !opts.noProject && proj ? `<a href="#/project/${proj.id}" class="pchip" style="--c:${P.colorOf(proj.id)}">${e(proj.code || proj.name)}</a>` : (!opts.noProject && !t.projectId ? '<span class="muted">Transverse</span>' : ''),
    t.dueDate ? `<span class="${isOverdue(t) ? 'red-text' : 'muted'}">Échéance ${e(P.fmtDate(t.dueDate))}</span>` : '',
    t.plannedFor && !opts.noPlanned ? `<span class="muted">Prévue ${t.plannedFor === P.today() ? 'aujourd\'hui' : e(P.fmtDate(t.plannedFor))}</span>` : '',
    t.contact ? `<span class="muted">${e(t.contact)}</span>` : ''
  ].filter(Boolean).join(' · ');
  const done = P.isDone(t);
  return `<div class="task-line ${done ? 'done' : ''}" data-id="${t.id}">
    <button class="check ${done ? 'on' : ''}" data-act="${done ? 'task-reopen' : 'task-done'}" data-id="${t.id}" title="${done ? 'Rouvrir' : 'Marquer comme terminée'}" aria-label="${done ? 'Rouvrir' : 'Terminer'}"></button>
    <div class="tl-main" data-open="${t.id}"><div class="tl-title">${P.prioBadge(t.priority, t.priorityConfirmed)} ${e(t.title)} ${P.stateBadge(t)}</div>${meta ? `<div class="tl-meta">${meta}</div>` : ''}</div>
    ${!done && !opts.noToday ? `<button class="icon-btn" data-act="task-today" data-id="${t.id}" title="${t.plannedFor === P.today() ? 'Retirer d\'aujourd\'hui' : 'Prévoir pour aujourd\'hui'}">${t.plannedFor === P.today() ? '☀' : '☼'}</button>` : ''}</div>`;
};
const taskList = (list, opts) => list.length ? `<div class="task-list">${list.map(t => P.taskLine(t, opts)).join('')}</div>` : `<div class="empty">${(opts && opts.empty) || 'Aucune tâche.'}</div>`;
P.sortTasks = list => list.sort((a, b) =>
  (isOverdue(b) - isOverdue(a)) || ((b.plannedFor === P.today()) - (a.plannedFor === P.today())) ||
  (P.prioRank(a.priority) - P.prioRank(b.priority)) || ((a.dueDate || '9999') < (b.dueDate || '9999') ? -1 : (a.dueDate || '9999') > (b.dueDate || '9999') ? 1 : 0) || ((a.num || 0) - (b.num || 0)));
const openTasks = () => P.all('task').filter(t => !P.isDone(t) && P.inWs(t));
const kpi = (label, value, href, tone, hint, icon) => `<a class="kpi ${tone || ''}" href="${href || '#'}">${icon ? `<span class="kpi-i">${icon}</span>` : ''}<span class="kpi-v">${value}</span><span class="kpi-l">${label}</span>${hint ? `<span class="kpi-h">${hint}</span>` : ''}</a>`;
const projLink = p => `<a href="#/project/${p.id}">${e(P.titleOf(p))}</a>`;

/* ---------- Tableau de bord ---------- */
P.V.dashboard = () => {
  const s = P.S.settings, today = P.today();
  const projects = P.all('project').filter(P.inWs);
  const leafish = projects.filter(p => p.level !== 'Programme');
  const active = leafish.filter(p => !P.isClosedProject(p) && !['idea'].includes(P.projCat(p)));
  const waitingP = leafish.filter(p => ['waiting', 'blocked'].includes(P.projCat(p)));
  const validationP = leafish.filter(p => ['validation', 'delivered'].includes(P.projCat(p)));
  const closed = leafish.filter(p => P.projCat(p) === 'done');
  const tasks = openTasks();
  const actionable = P.sortTasks(tasks.filter(t => P.taskState(t) === 'actionable'));
  const todayT = P.sortTasks(tasks.filter(t => t.plannedFor === today || t.dueDate === today));
  const overdue = tasks.filter(isOverdue);
  const blocked = tasks.filter(t => ['blocked', 'waiting'].includes(P.taskState(t)));
  const fus = P.all('followup').filter(f => P.followupOpen(f) && P.inWs(f));
  const monthStart = today.slice(0, 8) + '01';
  const doneMonth = P.all('task').filter(t => P.isDone(t) && t.doneDate >= monthStart && P.inWs(t));
  const days = Number(s.inactivityDays) || 14;
  const stale = s.automations.inactive ? active.filter(p => P.daysBetween(P.lastActivity(p), today) >= days) : [];
  const weekEnd = P.addDays(today, 7);
  const upcoming = [
    ...tasks.filter(t => t.dueDate && t.dueDate >= today && t.dueDate <= P.addDays(today, 21)).map(t => ({ d: t.dueDate, html: `☐ ${P.refLink(t.id)}` })),
    ...projects.filter(p => p.dueDate && p.dueDate >= today && !P.isClosedProject(p)).map(p => ({ d: p.dueDate, html: `▣ ${projLink(p)}` })),
    ...P.all('certification').filter(c => c.examDate && c.examDate >= today).map(c => ({ d: c.examDate, html: `🏅 ${P.refLink(c.id)}` })),
    ...fus.filter(f => f.reminderDate).map(f => ({ d: f.reminderDate, html: `⏳ Relancer ${P.refLink(f.id)}` }))
  ].sort((a, b) => a.d < b.d ? -1 : 1).slice(0, 8);
  const meetings = P.upcomingMeetings().slice(0, 3);
  const soonM = meetings.filter(m => P.meetingStart(m) - Date.now() < 24 * 3600000);
  const inbox = P.all('inbox').filter(i => i.status === 'À traiter');
  const recentDone = P.all('task').filter(t => P.isDone(t) && P.inWs(t)).sort((a, b) => (b.doneDate || b.updatedAt) > (a.doneDate || a.updatedAt) ? 1 : -1).slice(0, 6);
  const weekT = P.sortTasks(tasks.filter(t => (t.dueDate && t.dueDate <= weekEnd) || (t.plannedFor && t.plannedFor > today && t.plannedFor <= weekEnd))).slice(0, 8);
  const skillsWithEvidence = P.all('skill').filter(k => P.arr(k.evidence).length).length;

  // Rappels (désactivables dans Paramètres)
  const alerts = [];
  const lastBackup = P.S.meta.lastBackup;
  if (s.automations.backup && (!lastBackup || P.daysBetween(lastBackup, today) >= (Number(s.backupReminderDays) || 7)))
    alerts.push(`<div class="alert"><b>Sauvegarde :</b> ${lastBackup ? 'dernière sauvegarde le ' + e(P.fmtDate(lastBackup)) : 'aucune sauvegarde réalisée pour le moment'}. Vos données sont sur cet appareil uniquement. <a href="#/settings/backup">Sauvegarder maintenant</a></div>`);
  soonM.forEach(m => alerts.push(`<div class="alert meet"><b>🔔 ${e(m.title)}</b> — ${e(P.countdown(m))}. <a href="#" data-act="meeting-prep" data-id="${m.id}">Préparer la réunion</a></div>`));
  if (inbox.length) alerts.push(`<div class="alert info">${inbox.length} demande(s) dans la boîte de réception à trier. <a href="#/inbox">Trier</a></div>`);
  const dueFu = fus.filter(f => s.automations.followupReminder && f.reminderDate && f.reminderDate <= today);
  if (dueFu.length) alerts.push(`<div class="alert">${dueFu.length} relance(s) prévue(s) aujourd'hui ou dépassée(s). <a href="#/list/followup">Voir</a></div>`);

  const focus = actionable.slice(0, 3);
  const byPerson = {}; fus.forEach(f => { (byPerson[f.person || '—'] = byPerson[f.person || '—'] || []).push(f); });

  const hour = new Date().getHours();
  const hello = (hour < 5 || hour >= 18 ? 'Bonsoir' : 'Bonjour') + (s.userName ? ' ' + e(s.userName) : '');
  const mood = focus.length ? `${focus.length === 1 ? 'Une action' : focus.length + ' actions'} pour avancer aujourd'hui${fus.length ? ` · ${fus.length} retour${fus.length > 1 ? 's' : ''} attendu${fus.length > 1 ? 's' : ''}` : ''}` : 'Tout est à jour ou en attente : profitez-en pour documenter une réalisation ✨';
  return `<section class="hero"><div class="hero-txt"><p class="hero-date">${e(new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))}</p><h1>${hello} <span class="wave">✨</span></h1><p class="hero-mood">${mood}</p></div>
    <div class="hero-act"><button class="btn glass" data-act="daily">Préparer mon daily</button>${btnNew('task', 'Tâche')}</div>
    <div class="hero-stats"><a href="#/remaining"><b>${tasks.filter(t => P.taskState(t) === 'actionable').length}</b><span>réalisables</span></a><a href="#/tasks?v=done"><b>${doneMonth.length}</b><span>faites ce mois</span></a><a href="#/projects"><b>${active.length}</b><span>projets actifs</span></a></div></section>` +
    alerts.join('') +
    `<div class="kpis">
      ${kpi('Tâches du jour', todayT.length, '#/today', 'k-violet', '', '☀')}
      ${s.automations.overdue ? kpi('En retard', overdue.length, '#/tasks?v=overdue', overdue.length ? 'k-red' : 'k-green', '', '⏰') : ''}
      ${kpi('Bloquées / en attente', blocked.length, '#/tasks?v=waiting', 'k-amber', '', '⛔')}
      ${kpi('Retours attendus', fus.length, '#/list/followup', 'k-coral', '', '⏳')}
      ${kpi('En attente / bloqués', waitingP.length, '#/projects?f=waiting', 'k-amber', 'projets', '▣')}
      ${kpi('Validations attendues', validationP.length, '#/projects?f=validation', 'k-teal', 'réalisés, suite à donner', '✓')}
      ${kpi('Projets terminés', closed.length, '#/archives', 'k-green', '', '🏁')}
      ${kpi('Compétences prouvées', skillsWithEvidence, '#/list/skill', 'k-pink', 'avec au moins une preuve', '★')}
    </div>
    <div class="grid-2">
      ${card('🎯 Mes priorités', focus.length ? `<p class="muted small">Les ${focus.length} actions réalisables les plus importantes. Le reste peut attendre.</p>${taskList(focus)}` : '<div class="empty">Aucune action réalisable : tout est terminé, bloqué ou en attente.</div>', { cls: 'focus', action: '<a href="#/tasks?v=actionable" class="small">Toutes les réalisables</a>' })}
      ${card('☀ Aujourd\'hui', taskList(todayT, { empty: 'Rien de planifié aujourd\'hui. Utilisez ☼ sur une tâche pour la prévoir.' }), { action: '<a href="#/today" class="small">Ouvrir</a>' })}
      ${card('⏳ En attente de', Object.keys(byPerson).length ? `<ul class="rel">${Object.keys(byPerson).sort().map(p => `<li><b>${e(p)}</b><ul>${byPerson[p].map(f => `<li><a href="#" data-open="${f.id}">${e(f.expected || 'Retour attendu')}</a>${f.projectId ? ' <span class="muted">· ' + e((P.get(f.projectId) || {}).code || '') + '</span>' : ''}</li>`).join('')}</ul></li>`).join('')}</ul>` : '<div class="empty">Aucun retour attendu.</div>', { action: '<a href="#/list/followup" class="small">Gérer</a>' })}
      ${card('📅 Cette semaine', taskList(weekT, { empty: 'Aucune échéance dans les 7 prochains jours.' }))}
      ${card('▣ Projets actifs', active.length ? `<ul class="rel">${active.sort((a, b) => P.prioRank(a.priority) - P.prioRank(b.priority)).slice(0, 12).map(p => `<li>${P.prioBadge(p.priority, p.priorityConfirmed)} ${projLink(p)} ${P.statusBadge('projectStatuses', p.status)}</li>`).join('')}</ul>` : '<div class="empty">Aucun projet actif.</div>', { action: '<a href="#/projects" class="small">Tous</a>' })}
      ${card('↻ À reprendre', stale.length ? `<p class="muted small">Sans activité depuis ${days} jours ou plus.</p><ul class="rel">${stale.map(p => `<li>${projLink(p)} <span class="muted">· dernière activité ${e(P.fmtDate(P.lastActivity(p)))}</span></li>`).join('')}</ul>` : `<div class="empty">Aucun projet actif sans activité depuis ${days} jours.</div>`)}
      ${card('✓ Dernières réalisations', recentDone.length ? taskList(recentDone) : '<div class="empty">Les tâches terminées apparaîtront ici.</div>')}
      ${card('👥 Prochaines réunions', meetings.length ? meetings.map(P.meetingCard).join('') : '<div class="empty">Aucune réunion à venir.</div>', { action: '<a href="#/list/meeting" class="small">Toutes</a>' })}
      ${card('🗓 Prochaines échéances', upcoming.length ? `<ul class="rel">${upcoming.map(u => `<li><span class="muted">${e(P.fmtDate(u.d))}</span> — ${u.html}</li>`).join('')}</ul>` : '<div class="empty">Aucune date renseignée. Les échéances seront ajoutées au fil de l\'eau.</div>')}
    </div>`;
};

/* ---------- Synthèse daily ---------- */
P.dailyText = () => {
  const today = P.today();
  const journal = P.all('journal').filter(j => j.date && j.date < today).sort((a, b) => a.date < b.date ? 1 : -1);
  const lastDay = journal.length ? journal[0].date : null;
  const doneTasks = P.all('task').filter(t => P.isDone(t) && t.doneDate && t.doneDate < today);
  const lastDone = doneTasks.length ? doneTasks.map(t => t.doneDate).sort().pop() : null;
  const ref = [lastDay, lastDone].filter(Boolean).sort().pop();
  const proj = id => { const p = P.get(id); return p ? ` (${p.code || p.name})` : ''; };
  const hier = ref ? [...P.all('journal').filter(j => j.date === ref).map(j => '- ' + String(j.done).split('\n')[0] + proj(j.projectId)), ...doneTasks.filter(t => t.doneDate === ref).map(t => '- ' + t.title + proj(t.projectId) + ' — terminé')] : [];
  const todayList = P.sortTasks(P.all('task').filter(t => !P.isDone(t) && (t.plannedFor === today || P.taskCat(t) === 'doing'))).map(t => '- ' + t.title + proj(t.projectId));
  const blocks = [...P.all('task').filter(t => P.taskCat(t) === 'blocked').map(t => '- ' + t.title + proj(t.projectId) + (t.blockReason ? ' : ' + t.blockReason : '')),
    ...P.all('followup').filter(P.followupOpen).map(f => '- Attente ' + (f.person || '') + ' : ' + (f.expected || '') + proj(f.projectId))];
  return `Ce que j'ai fait${ref ? ' (' + P.fmtDate(ref) + ')' : ''} :\n${hier.join('\n') || '- (rien d\'enregistré dans le journal)'}\n\nCe que je prévois aujourd'hui :\n${todayList.join('\n') || '- (aucune tâche prévue aujourd\'hui)'}\n\nBlocages / attentes :\n${blocks.join('\n') || '- Aucun'}`;
};
P.openDaily = () => {
  const m = P.openModal(`<div class="modal-h"><h3>Préparation du daily</h3><button class="icon-btn" data-close>✕</button></div>
  <div class="modal-b"><p class="muted small">Générée à partir du journal et des tâches. Uniquement des faits enregistrés ; modifiez librement avant de l'utiliser.</p><textarea id="daily-t" rows="16" class="mono">${e(P.dailyText())}</textarea></div>
  <div class="modal-f"><span class="spacer"></span><button class="btn ghost" data-copy>Copier</button><button class="btn primary" data-close>Fermer</button></div>`, { wide: true });
  m.querySelectorAll('[data-close]').forEach(b => b.onclick = () => P.closeModal());
  m.querySelector('[data-copy]').onclick = () => { const t = m.querySelector('#daily-t'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => P.toast('Copié'), () => { document.execCommand('copy'); P.toast('Copié'); }); };
};

/* ---------- Aujourd'hui ---------- */
P.V.today = () => {
  const today = P.today(); const tasks = openTasks();
  const planned = P.sortTasks(tasks.filter(t => t.plannedFor === today || t.dueDate === today || isOverdue(t)));
  const doing = P.sortTasks(tasks.filter(t => P.taskCat(t) === 'doing' && !planned.includes(t)));
  const suggestions = P.sortTasks(tasks.filter(t => P.taskState(t) === 'actionable' && !planned.includes(t) && !doing.includes(t))).slice(0, 5);
  const doneToday = P.all('task').filter(t => P.isDone(t) && t.doneDate === today);
  const journal = P.all('journal').filter(j => j.date === today);
  return hdr('Aujourd\'hui', e(P.fmtDate(today)), `<button class="btn ghost" data-act="daily">Préparer mon daily</button>`) +
    `<div class="grid-2">
    ${card('Prévu aujourd\'hui', taskList(planned, { noPlanned: true, empty: 'Rien de prévu. Choisissez 2 ou 3 actions dans les suggestions.' }))}
    ${card('En cours', taskList(doing, { empty: 'Aucune tâche en cours.' }))}
    ${card('Suggestions réalisables', `<p class="muted small">Non bloquées et sans préalable en suspens. ☼ pour les prévoir aujourd'hui.</p>` + taskList(suggestions, { empty: 'Aucune suggestion.' }))}
    ${card('Journal du jour', `<form class="quick-journal" data-quick="journal"><textarea name="done" rows="3" placeholder="Qu'avez-vous fait ? (une phrase suffit)"></textarea>
        <div class="row"><select name="projectId"><option value="">Projet (facultatif)</option>${P.projectOptions().map(o => `<option value="${o.id}">${e(o.label)}</option>`).join('')}</select><button class="btn primary">Ajouter au journal</button></div></form>
        ${journal.length ? `<ul class="rel">${journal.map(j => `<li>${P.refLink(j.id)}</li>`).join('')}</ul>` : ''}
        ${doneToday.length ? `<h4 class="grp">Terminé aujourd'hui</h4>${taskList(doneToday)}` : ''}`)}
    </div>`;
};

/* ---------- Boîte de réception ---------- */
P.V.inbox = () => {
  const all = P.all('inbox').sort((a, b) => a.createdAt < b.createdAt ? 1 : -1);
  const todo = all.filter(i => i.status === 'À traiter'), donel = all.filter(i => i.status !== 'À traiter');
  const item = i => `<div class="inbox-item"><div class="ii-main" data-open="${i.id}"><div>${e(i.text)}</div><div class="muted small">${e(P.fmtDateTime(i.createdAt))}${i.origin ? ' · ' + e(i.origin) : ''}${i.convertedTo && P.get(i.convertedTo) ? ' · → ' + P.refLink(i.convertedTo) : ''}</div></div>
    ${i.status === 'À traiter' ? `<div class="ii-act"><button class="btn small primary" data-act="inbox-convert" data-id="${i.id}">Transformer…</button><button class="btn small ghost" data-act="inbox-file" data-id="${i.id}">Classer</button></div>` : P.statusBadge('', i.status)}</div>`;
  return hdr('Boîte de réception', 'Notez une demande en quelques secondes, décidez plus tard de ce qu\'elle devient.') +
    `<form class="capture" data-quick="inbox"><textarea name="text" rows="2" placeholder="ex. Ma manager souhaite que je regarde un nouveau rapport Power BI" required></textarea><div class="row"><input name="origin" placeholder="Origine (réunion, Teams…)"><button class="btn primary">Enregistrer</button></div></form>` +
    card(`À traiter · ${todo.length}`, todo.length ? todo.map(item).join('') : '<div class="empty">Boîte vide. 🎉</div>') +
    (donel.length ? `<details class="more"><summary>Traitées · ${donel.length}</summary>${donel.map(item).join('')}</details>` : '');
};
P.convertInbox = id => {
  const i = P.get(id); if (!i) return;
  const opts = [['task', 'Tâche'], ['project', 'Projet'], ['followup', 'Attente (retour attendu)'], ['decision', 'Décision / question métier'], ['journal', 'Note de journal'], ['meeting', 'Réunion'], ['learning', 'Fiche d\'apprentissage']];
  const m = P.openModal(`<div class="modal-h"><h3>Transformer la demande</h3><button class="icon-btn" data-close>✕</button></div><div class="modal-b"><blockquote>${e(i.text)}</blockquote>
    <div class="choice">${opts.map(([t, l]) => `<button class="btn ghost" data-to="${t}">${P.ENT[t].icon} ${l}</button>`).join('')}</div></div>`, { small: true });
  m.querySelector('[data-close]').onclick = () => P.closeModal();
  m.addEventListener('click', ev => {
    const b = ev.target.closest('[data-to]'); if (!b) return; P.closeModal();
    const t = b.dataset.to, txt = i.text, first = txt.split('\n')[0].slice(0, 120);
    const pre = { task: { title: first, description: txt }, project: { name: first, initialRequest: txt, originalQuote: txt }, followup: { expected: first, request: txt }, decision: { title: first, decision: txt, status: 'À confirmer' }, journal: { done: txt }, meeting: { title: first, notes: txt }, learning: { subject: first, difficulty: txt } }[t];
    P.edit(t, null, pre, { after: s => P.save('inbox', { id: i.id, status: 'Traité', convertedTo: s.id }) });
  });
};

/* ---------- Projets ---------- */
P.projectRow = (p, depth, hasChildren) => {
  const tasks = P.all('task').filter(t => t.projectId === p.id);
  const done = tasks.filter(P.isDone).length; const fu = P.all('followup').filter(f => f.projectId === p.id && P.followupOpen(f)).length;
  const sub = P.descendants(p.id); const subT = P.all('task').filter(t => sub.some(s => s.id === t.projectId));
  const counts = tasks.length ? `${done}/${tasks.length} tâches` : (subT.length ? `${subT.filter(P.isDone).length}/${subT.length} tâches (sous-projets)` : 'aucune tâche');
  return `<div class="proj-row depth-${Math.min(depth, 3)} ${P.isClosedProject(p) ? 'closed' : ''}">
    <a href="#/project/${p.id}" class="pr-main" style="--c:${P.colorOf(p.id)}"><span class="pr-title"><span class="pdot"></span>${depth ? '<span class="tree">└</span>' : ''}${p.level === 'Programme' ? '<span class="badge outline">Programme</span> ' : ''}${p.code ? `<span class="code">${e(p.code)}</span>` : ''} ${e(p.name)}</span>
    <span class="pr-meta">${P.statusBadge('projectStatuses', p.status)} ${P.prioBadge(p.priority, p.priorityConfirmed)} <span class="muted small">${counts}${fu ? ` · ⏳ ${fu}` : ''}</span>${p.statusNote ? `<span class="muted small note">${e(p.statusNote)}</span>` : ''}</span></a></div>`;
};
P.V.projects = (params) => {
  const f = params.get('f') || 'open', q = P.norm(params.get('q') || '');
  const all = P.all('project').filter(P.inWs);
  const match = p => {
    const c = P.projCat(p);
    if (f === 'open' && P.isClosedProject(p)) return false;
    if (f === 'waiting' && !['waiting', 'blocked'].includes(c)) return false;
    if (f === 'validation' && !['validation', 'delivered'].includes(c)) return false;
    if (f === 'active' && c !== 'active') return false;
    if (q && !P.norm([p.code, p.name, p.description, p.domain, P.arr(p.tags).join(' '), P.arr(p.technologies).join(' ')].join(' ')).includes(q)) return false;
    return true;
  };
  const visible = new Set(all.filter(match).map(p => p.id));
  // garder les parents des projets visibles pour conserver la hiérarchie
  [...visible].forEach(id => { let cur = P.get(id), g = 0; while (cur && cur.parentId && g++ < 10) { visible.add(cur.parentId); cur = P.get(cur.parentId); } });
  const wss = P.all('workspace').filter(w => !w.archived).sort((a, b) => (a.order || 0) - (b.order || 0));
  const render = (pid, depth, wsId) => all.filter(p => (p.parentId || '') === pid && visible.has(p.id) && (depth || (P.workspaceOfProject(p) || '') === wsId))
    .sort((a, b) => (a.code || a.name).localeCompare(b.code || b.name, 'fr', { numeric: true }))
    .map(p => P.projectRow(p, depth) + render(p.id, depth + 1, wsId)).join('');
  let html = '';
  [...wss, { id: '', name: 'Sans espace', icon: '◌' }].forEach(w => {
    const inner = render('', 0, w.id);
    if (inner) html += card(`${e(w.icon || '')} ${e(w.name)}`, inner, { cls: 'ws-card" style="--c:' + (w.color || '#94a3b8'), action: btnNew('project', 'Projet', { workspaceId: w.id }) });
  });
  const tabs = [['open', 'Ouverts'], ['active', 'En cours'], ['waiting', 'En attente / bloqués'], ['validation', 'Réalisés / en validation'], ['all', 'Tous']];
  return hdr('Mes projets', 'Programmes, projets et sous-projets, par espace.', `<button class="btn ghost" data-act="apply-template">Depuis un modèle</button>${btnNew('project')}`) +
    `<div class="toolbar"><div class="seg">${tabs.map(([k, l]) => `<a href="#/projects?f=${k}" class="${f === k ? 'on' : ''}">${l}</a>`).join('')}</div>
    <input type="search" class="filter" data-param="q" value="${e(params.get('q') || '')}" placeholder="Filtrer les projets…"></div>` + (html || '<div class="empty">Aucun projet ne correspond.</div>');
};

/* ---------- Fiche projet ---------- */
const PTABS = [
  ['suivi', 'Où j\'en suis'], ['overview', 'Vue d\'ensemble'], ['need', 'Besoin métier'], ['tasks', 'Tâches'], ['doc', 'Documentation'], ['sources', 'Sources'],
  ['steps', 'Étapes techniques'], ['resources', 'Code et ressources'], ['tests', 'Tests'], ['decisions', 'Décisions'], ['meetings', 'Réunions'],
  ['followups', 'Attentes'], ['journal', 'Journal'], ['issues', 'Erreurs'], ['history', 'Historique']
];
const linkedTo = (r, id) => r.projectId === id || P.arr(r.projectIds).includes(id);
P.projectCounts = p => ({
  tasks: P.all('task').filter(t => t.projectId === p.id).length, sources: P.all('source').filter(r => linkedTo(r, p.id)).length,
  steps: P.all('step').filter(r => r.projectId === p.id).length, resources: P.all('resource').filter(r => linkedTo(r, p.id)).length,
  tests: P.all('test').filter(r => r.projectId === p.id).length, decisions: P.all('decision').filter(r => r.projectId === p.id).length,
  meetings: P.all('meeting').filter(r => linkedTo(r, p.id)).length, followups: P.all('followup').filter(r => r.projectId === p.id && P.followupOpen(r)).length,
  journal: P.all('journal').filter(r => r.projectId === p.id).length, issues: P.all('issue').filter(r => r.projectId === p.id).length
});
const fieldBlock = (p, group, emptyMsg) => {
  const fs = P.ENT.project.fields.filter(f => f.g === group);
  const filled = fs.filter(f => P.fmtValue(f, p[f.k], p));
  const empty = fs.filter(f => !P.fmtValue(f, p[f.k], p));
  return (filled.length ? `<dl class="kv-grid">${filled.map(f => `<div class="kv ${['textarea', 'md'].includes(f.t) ? 'full' : ''}"><dt>${e(f.l)}</dt><dd>${P.fmtValue(f, p[f.k], p)}</dd></div>`).join('')}</dl>` : `<div class="empty">${emptyMsg}</div>`) +
    (empty.length ? `<p class="muted small">À compléter : ${empty.map(f => e(f.l)).join(', ')}.</p>` : '');
};
const relSection = (type, list, prefill, opts = {}) => {
  const ent = P.ENT[type];
  return `<div class="toolbar"><span class="muted">${list.length} élément(s)</span><span class="spacer"></span>${opts.extra || ''}${btnNew(type, opts.label || ent.label, prefill)}</div>` +
    (opts.render ? opts.render(list) : P.table(type, list, { cols: opts.cols || ent.cols.filter(c => c !== 'projectId' && c !== 'projectIds'), empty: opts.empty }));
};
P.V.project = (params, id, tab) => {
  const p = P.get(id); if (!p) return hdr('Projet introuvable', 'Il a peut-être été supprimé.') + '<a href="#/projects">← Retour aux projets</a>';
  tab = tab || 'suivi';
  const c = P.projectCounts(p);
  const ws = P.get(P.workspaceOfProject(p));
  const crumbs = []; let cur = p.parentId ? P.get(p.parentId) : null, g = 0; while (cur && g++ < 10) { crumbs.unshift(`<a href="#/project/${cur.id}">${e(cur.code || cur.name)}</a>`); cur = cur.parentId ? P.get(cur.parentId) : null; }
  const tabCount = { tasks: c.tasks, sources: c.sources, steps: c.steps, resources: c.resources, tests: c.tests, decisions: c.decisions, meetings: c.meetings, followups: c.followups, journal: c.journal, issues: c.issues };
  const pre = { projectId: p.id }, preM = { projectIds: [p.id] };
  let body = '';
  switch (tab) {
    case 'overview': {
      const children = P.all('project').filter(x => x.parentId === p.id);
      const tasks = P.all('task').filter(t => t.projectId === p.id);
      const next = P.sortTasks(tasks.filter(t => P.taskState(t) === 'actionable')).slice(0, 5);
      const waiting = tasks.filter(t => ['blocked', 'waiting', 'dependent'].includes(P.taskState(t)));
      const fus = P.all('followup').filter(f => f.projectId === p.id && P.followupOpen(f));
      const gen = P.ENT.project.fields.filter(f => f.g === 'Général' && !['name', 'code', 'description', 'status', 'priority', 'statusNote', 'priorityConfirmed'].includes(f.k));
      body = `<div class="grid-2">
        ${card('Synthèse', `${p.description ? `<p class="lead">${e(p.description)}</p>` : '<p class="muted">Objectif à préciser.</p>'}
          <dl class="kv-grid">${gen.map(f => { const v = P.fmtValue(f, p[f.k], p); return v ? `<div class="kv"><dt>${e(f.l)}</dt><dd>${v}</dd></div>` : ''; }).join('')}
          <div class="kv"><dt>Avancement factuel</dt><dd>${tasks.length ? `${tasks.filter(P.isDone).length} tâche(s) terminée(s) sur ${tasks.length}` : 'Aucune tâche enregistrée'}</dd></div>
          <div class="kv"><dt>Dernière activité</dt><dd>${e(P.fmtDate(P.lastActivity(p)))}</dd></div></dl>`)}
        ${card('Prochaines actions réalisables', taskList(next, { noProject: true, empty: 'Aucune action réalisable.' }) + (waiting.length ? `<h4 class="grp">Bloquées, en attente ou dépendantes</h4>${taskList(waiting, { noProject: true })}` : ''), { action: `<a href="#/project/${p.id}/tasks" class="small">Toutes les tâches</a>` })}
        ${fus.length ? card('En attente de', `<ul class="rel">${fus.map(f => `<li>${P.refLink(f.id)}</li>`).join('')}</ul>`) : ''}
        ${children.length ? card('Sous-projets', children.map(ch => P.projectRow(ch, 0)).join('')) : ''}
        ${p.uncertain ? card('À confirmer', `<div class="md">${P.md(p.uncertain)}</div>`, { cls: 'tbc-card' }) : ''}
        ${card('Mémoire du projet', `<div class="mem-grid">${[['sources', 'Sources'], ['steps', 'Étapes techniques'], ['resources', 'Code et ressources'], ['tests', 'Tests'], ['decisions', 'Décisions'], ['meetings', 'Réunions'], ['journal', 'Journal'], ['issues', 'Erreurs']].map(([k, l]) => `<a href="#/project/${p.id}/${k}"><b>${tabCount[k]}</b><span>${l}</span></a>`).join('')}</div>`)}
      </div>`;
      break;
    }
    case 'suivi': body = P.suiviHtml(p); break;
    case 'need': body = card('Besoin métier', fieldBlock(p, 'Besoin métier', 'Le besoin métier n\'est pas encore documenté.'), { action: `<button class="btn small" data-act="edit-group" data-id="${p.id}" data-group="Besoin métier">Modifier</button>` }); break;
    case 'doc': body = card('Documentation', fieldBlock(p, 'Documentation', 'Aucune documentation pour le moment.'), { action: `<button class="btn small" data-act="edit-group" data-id="${p.id}" data-group="Documentation">Modifier</button>` }) +
      `<p class="muted small">Pour documenter pas à pas comment le projet a été réalisé, utilisez l'onglet <a href="#/project/${p.id}/steps">Étapes techniques</a>.</p>`; break;
    case 'tasks': {
      const tasks = P.all('task').filter(t => t.projectId === p.id);
      const roots = P.sortTasks(tasks.filter(t => !t.parentTaskId || !tasks.some(x => x.id === t.parentTaskId)));
      const tree = (list, d) => list.map(t => `<div class="sub-${Math.min(d, 3)}">${P.taskLine(t, { noProject: true })}</div>` + tree(P.sortTasks(tasks.filter(x => x.parentTaskId === t.id)), d + 1)).join('');
      const open = roots.filter(t => !P.isDone(t)), closedT = roots.filter(P.isDone);
      body = `<form class="capture inline" data-quick="task" data-project="${p.id}"><input name="title" placeholder="Ajouter une tâche à ce projet…" required><button class="btn primary">Ajouter</button></form>
        <div class="toolbar"><span class="spacer"></span><button class="btn ghost small" data-act="apply-template" data-id="${p.id}">Appliquer un modèle</button><a class="btn ghost small" href="#/tasks?v=kanban&p=${p.id}">Kanban du projet</a></div>
        ${open.length ? `<div class="task-list">${tree(open, 0)}</div>` : '<div class="empty">Aucune tâche ouverte.</div>'}
        ${closedT.length ? `<details class="more"><summary>Terminées · ${closedT.length}</summary><div class="task-list">${tree(closedT, 0)}</div></details>` : ''}`;
      break;
    }
    case 'sources': body = relSection('source', P.all('source').filter(r => linkedTo(r, p.id)), preM, { extra: `<button class="btn ghost" data-act="link-existing" data-type="source" data-id="${p.id}">Lier une source existante</button>` }); break;
    case 'steps': body = relSection('step', P.all('step').filter(r => r.projectId === p.id).sort((a, b) => (a.order || 0) - (b.order || 0)), Object.assign({ order: c.steps + 1 }, pre), {
      render: list => list.length ? list.map(s => card(`${s.order ? s.order + '. ' : ''}${e(s.name)}`, `<dl class="kv-grid">${P.ENT.step.fields.filter(f => !['name', 'projectId', 'order'].includes(f.k)).map(f => { const v = P.fmtValue(f, s[f.k], s); return v ? `<div class="kv ${['textarea', 'md'].includes(f.t) ? 'full' : ''}"><dt>${e(f.l)}</dt><dd>${v}</dd></div>` : ''; }).join('')}</dl>`, { action: `<button class="btn small ghost" data-edit="${s.id}">Modifier</button>` })).join('') : '<div class="empty">Documentez ici chaque étape : objectif, entrées, traitement, justification, contrôles, résultats, difficultés.</div>'
    }); break;
    case 'resources': body = relSection('resource', P.all('resource').filter(r => linkedTo(r, p.id)), preM, { cols: ['name', 'kind', 'version', 'status', 'isProduction'], extra: `<button class="btn ghost" data-act="link-existing" data-type="resource" data-id="${p.id}">Lier une ressource existante</button>` }); break;
    case 'tests': body = relSection('test', P.all('test').filter(r => r.projectId === p.id).sort((a, b) => (b.date || '') > (a.date || '') ? 1 : -1), Object.assign({ date: P.today() }, pre), { cols: ['date', 'title', 'status'] }); break;
    case 'decisions': body = relSection('decision', P.all('decision').filter(r => r.projectId === p.id), pre, { cols: ['title', 'status', 'validatedBy', 'date'] }); break;
    case 'meetings': body = relSection('meeting', P.all('meeting').filter(r => linkedTo(r, p.id)).sort((a, b) => (b.date || '') > (a.date || '') ? 1 : -1), preM, { cols: ['date', 'title', 'participants'] }); break;
    case 'followups': body = relSection('followup', P.all('followup').filter(r => r.projectId === p.id), pre, { cols: ['person', 'expected', 'requestDate', 'status'] }); break;
    case 'journal': body = relSection('journal', P.all('journal').filter(r => r.projectId === p.id).sort((a, b) => (b.date || '') > (a.date || '') ? 1 : -1), Object.assign({ date: P.today() }, pre), { cols: ['date', 'done', 'next'] }); break;
    case 'issues': body = relSection('issue', P.all('issue').filter(r => r.projectId === p.id), pre, { cols: ['title', 'technology', 'status'] }); break;
    case 'history': {
      const ids = new Set([p.id]); const hist = P.S.history.filter(h => ids.has(h.recId) || h.projectId === p.id);
      body = card('Historique du projet et de ses éléments', P.historyHtml(hist, true)); break;
    }
  }
  return `<div class="proj-band" style="--c:${P.colorOf(p.id)}"></div><div class="crumbs"><a href="#/projects">Projets</a>${ws ? ` / ${e(ws.name)}` : ''}${crumbs.length ? ' / ' + crumbs.join(' / ') : ''}</div>` +
    hdr(`${p.code ? `<span class="code">${e(p.code)}</span> ` : ''}${e(p.name)}`, `${P.statusBadge('projectStatuses', p.status)} ${P.prioBadge(p.priority, p.priorityConfirmed)} ${p.statusNote ? e(p.statusNote) : ''}`,
      `<button class="btn ghost" data-act="project-md" data-id="${p.id}" title="Exporter la fiche complète en Markdown">Exporter</button><button class="btn ghost" data-act="print">Imprimer / PDF</button><button class="btn ghost" data-new="project" data-prefill='${e(JSON.stringify({ parentId: p.id, workspaceId: P.workspaceOfProject(p) || '', level: 'Sous-projet' }))}'>+ Sous-projet</button><button class="btn primary" data-edit="${p.id}">Modifier</button>`) +
    `<nav class="tabs">${PTABS.map(([k, l]) => `<a href="#/project/${p.id}/${k}" class="${tab === k ? 'on' : ''}">${l}${tabCount[k] ? ` <span class="cnt">${tabCount[k]}</span>` : ''}</a>`).join('')}</nav>` + body;
};

/* ---------- Où j'en suis : résumé, point actuel, prochaine étape, chronologie ---------- */
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const monthLabel = d => { const [y, m] = String(d).slice(0, 7).split('-'); return `${MONTHS[Number(m) - 1] || ''} ${y}`; };
const clip = (s, n) => { s = String(s || '').trim(); return s.length > n ? s.slice(0, n).trim() + '…' : s; };
/** Tous les événements datés d'un projet (et de ses sous-projets), du plus récent au plus ancien. */
P.projectTimeline = p => {
  const ids = new Set([p.id, ...P.descendants(p.id).map(x => x.id)]);
  const mine = r => ids.has(r.projectId) || P.arr(r.projectIds).some(i => ids.has(i));
  const sub = r => { const pid = r.projectId || P.arr(r.projectIds).find(i => ids.has(i)); return pid && pid !== p.id ? P.get(pid) : null; };
  const ev = [];
  const add = (date, kind, icon, title, body, rec, extra = {}) => ev.push(Object.assign({ date: date ? String(date).slice(0, 10) : '', kind, icon, title, body, id: rec ? rec.id : '', sub: rec ? sub(rec) : null }, extra));
  P.all('journal').filter(mine).forEach(j => add(j.date || j.createdAt, 'journal', '✎', 'Avancée', j.done, j, { result: j.result, difficulty: j.difficulty, blocker: j.blocker, next: j.next }));
  P.all('task').filter(mine).filter(P.isDone).forEach(t => add(t.doneDate, 'task', '✓', 'Tâche terminée', t.title + (t.result ? ' — ' + clip(t.result, 160) : ''), t));
  P.all('decision').filter(mine).forEach(d => add(d.date, 'decision', '⚖', `Décision · ${d.status || ''}`, d.title + (d.decision ? ' — ' + clip(d.decision, 160) : ''), d));
  P.all('test').filter(mine).forEach(t => add(t.date, 'test', '🧪', `Test · ${t.status || ''}`, t.title + (t.conclusion ? ' — ' + clip(t.conclusion, 160) : ''), t));
  P.all('meeting').filter(mine).filter(m => m.date && String(m.date).slice(0, 10) <= P.today()).forEach(m => add(m.date, 'meeting', '👥', 'Réunion', m.title, m));
  P.all('followup').filter(mine).forEach(f => {
    if (f.requestDate) add(f.requestDate, 'followup', '⏳', `Demande à ${f.person || '?'}`, f.expected, f);
    if (f.answerDate) add(f.answerDate, 'followup', '↩', `Réponse de ${f.person || '?'}`, f.answer || f.expected, f);
  });
  if (p.launchDate) add(p.launchDate, 'status', '🚀', 'Lancement du projet', '', null);
  if (p.closedDate) add(p.closedDate, 'status', '🏁', 'Clôture du projet', p.status || '', null);
  P.S.history.filter(h => h.recId === p.id && h.action === 'update' && h.changes && h.changes.status).forEach(h => {
    const [a, b] = h.changes.status; add(h.at, 'status', '↻', 'Changement de statut', `${a || '—'} → ${b || '—'}`, null);
  });
  return ev.sort((a, b) => (b.date || '') > (a.date || '') ? 1 : (b.date || '') < (a.date || '') ? -1 : 0);
};
const KIND_LABEL = { journal: 'Avancées', task: 'Tâches terminées', decision: 'Décisions', test: 'Tests', meeting: 'Réunions', followup: 'Échanges', status: 'Statut' };
const evHtml = x => `<li class="tl-ev k-${x.kind}"><span class="tl-ic">${x.icon}</span><div class="tl-c">
  <div class="tl-h"><b>${e(x.title)}</b>${x.sub ? ` <span class="code small">${e(x.sub.code || x.sub.name)}</span>` : ''}<span class="tl-d">${x.date ? e(P.fmtDate(x.date)) : ''}</span>${x.id ? `<button class="btn small ghost" data-edit="${x.id}" title="Ouvrir / modifier">✎</button>` : ''}</div>
  ${x.body ? `<div class="tl-t">${e(x.body)}</div>` : ''}
  ${x.result ? `<div class="tl-x"><span>Résultat</span> ${e(x.result)}</div>` : ''}${x.difficulty ? `<div class="tl-x"><span>Difficulté</span> ${e(x.difficulty)}</div>` : ''}
  ${x.blocker ? `<div class="tl-x red-text"><span>Blocage</span> ${e(x.blocker)}</div>` : ''}${x.next ? `<div class="tl-x"><span>Ensuite</span> ${e(x.next)}</div>` : ''}</div></li>`;
P.suiviHtml = p => {
  const tasks = P.all('task').filter(t => t.projectId === p.id);
  const doneN = tasks.filter(P.isDone).length;
  const actionable = P.sortTasks(tasks.filter(t => P.taskState(t) === 'actionable'));
  const stuck = tasks.filter(t => ['blocked', 'waiting'].includes(P.taskState(t)));
  const fus = P.all('followup').filter(f => f.projectId === p.id && P.followupOpen(f));
  const journal = P.all('journal').filter(j => j.projectId === p.id).sort((a, b) => (b.date || '') > (a.date || '') ? 1 : -1);
  const lastJ = journal[0];
  const tl = P.projectTimeline(p);
  const edit = `<button class="btn small" data-act="edit-group" data-id="${p.id}" data-group="Où j'en suis">Modifier</button>`;
  // 1. Ce qu'il faut faire
  const briefSrc = p.brief ? null : [['objective', 'Objectif'], ['description', 'Description'], ['initialRequest', 'Demande initiale']].find(([k]) => p[k]);
  const brief = p.brief ? `<div class="md lead">${P.md(p.brief)}</div>` : briefSrc ? `<p class="lead">${e(p[briefSrc[0]])}</p><p class="muted small">Repris du champ « ${briefSrc[1]} ». Écris ton propre résumé avec <b>Modifier</b> : quoi, pour qui, avec quoi, livré sous quelle forme.</p>` : '<div class="empty">Résumé à écrire : ce qu\'il faut faire, pour qui, avec quelles données, et ce qu\'on doit livrer.</div>';
  const extra = [['scope', 'Périmètre'], ['successCriteria', 'Critères de réussite'], ['requester', 'Demandeur']].filter(([k]) => p[k]).map(([k, l]) => `<div class="kv"><dt>${l}</dt><dd>${e(p[k])}</dd></div>`).join('');
  // 2. Où j'en suis
  const pct = tasks.length ? Math.round(doneN / tasks.length * 100) : 0;
  const state = (p.currentState ? `<div class="md">${P.md(p.currentState)}</div><p class="muted small">${p.currentStateDate ? `Point écrit le ${e(P.fmtDate(p.currentStateDate))}` : 'Point non daté'}${lastJ && lastJ.date > (p.currentStateDate || '') ? ` · une avancée plus récente a été notée le ${e(P.fmtDate(lastJ.date))} (voir ci-dessous)` : ''}.</p>`
      : lastJ ? `<p><span class="muted small">Dernière avancée notée le ${e(P.fmtDate(lastJ.date))} :</span><br>${e(lastJ.done)}</p><p class="muted small">Pour un point plus complet, écris « Où j'en suis » avec <b>Modifier</b>.</p>`
      : '<div class="empty">Aucun point écrit et aucune avancée notée. Commence par noter une avancée ci-dessous.</div>');
  const progress = `<div class="kv"><dt>Avancement factuel</dt><dd>${tasks.length ? `${doneN} tâche(s) terminée(s) sur ${tasks.length}<div class="bar"><i style="width:${pct}%"></i></div>` : 'Aucune tâche enregistrée'}</dd></div>`;
  const waitHtml = (stuck.length || fus.length) ? `<h4 class="grp">Ce qui bloque ou attend</h4><ul class="rel">${fus.map(f => `<li>⏳ ${P.refLink(f.id)}</li>`).join('')}${stuck.map(t => `<li>⛔ ${P.refLink(t.id)}${t.blockReason ? ` <span class="muted small">— ${e(t.blockReason)}</span>` : ''}</li>`).join('')}</ul>` : '';
  // 3. Prochaine étape
  const nextFromJ = !p.nextStep && lastJ && lastJ.next ? lastJ : null;
  const nextHtml = (p.nextStep ? `<p class="next-step">→ ${e(p.nextStep)}</p>${p.nextStepDate ? `<p class="muted small">Notée le ${e(P.fmtDate(p.nextStepDate))}.</p>` : ''}`
      : nextFromJ ? `<p class="next-step">→ ${e(nextFromJ.next)}</p><p class="muted small">Tirée de l'avancée du ${e(P.fmtDate(nextFromJ.date))}.</p>`
      : '<p class="muted">Pas de prochaine étape écrite.</p>') +
    (actionable.length ? `<h4 class="grp">Tâches réalisables maintenant</h4>${taskList(actionable.slice(0, 3), { noProject: true })}${actionable.length > 3 ? `<a class="small" href="#/project/${p.id}/tasks">+ ${actionable.length - 3} autre(s)</a>` : ''}` : '');
  // 4. Noter une avancée (→ Journal de travail)
  const form = `<form class="capture progress-form" data-quick="progress" data-project="${p.id}">
    <label class="fld full"><span>Qu'est-ce qui a avancé ?</span><textarea name="done" rows="3" placeholder="ex. Calcul des absences maladie terminé, vérifié sur 3 agents. Reste l'extrapolation du taux." required></textarea></label>
    <div class="form-grid"><label class="fld"><span>Date</span><input type="date" name="date" value="${P.today()}"></label>
    <label class="fld"><span>Prochaine étape (remplace celle affichée)</span><input name="next" placeholder="facultatif"></label></div>
    <details class="more"><summary>Résultat, blocage (facultatif)</summary><div class="form-grid"><label class="fld"><span>Résultat obtenu</span><input name="result"></label><label class="fld"><span>Blocage</span><input name="blocker"></label></div></details>
    <div class="row"><span class="muted small">Enregistré dans le <a href="#/list/journal">Journal de travail</a>, rattaché à ce projet.</span><span class="spacer"></span><button class="btn primary">Noter l'avancée</button></div></form>`;
  // 5. Chronologie
  const kinds = [...new Set(tl.map(x => x.kind))];
  const dated = tl.filter(x => x.date), undated = tl.filter(x => !x.date);
  let lastM = '', shown = 0;
  const items = dated.map(x => { const m = x.date.slice(0, 7); const head = m !== lastM ? `<li class="tl-m">${e(monthLabel(x.date))}</li>` : ''; lastM = m; shown++; return head + evHtml(x); }).join('');
  const timeline = tl.length ? `<div class="tl-filter">${kinds.map(k => `<label class="chip"><input type="checkbox" checked data-tlk="${k}"> ${KIND_LABEL[k]} <span class="cnt">${tl.filter(x => x.kind === k).length}</span></label>`).join('')}</div>
      <ul class="timeline">${items}${undated.length ? `<li class="tl-m nd">Date non renseignée</li>${undated.map(evHtml).join('')}` : ''}</ul>`
    : '<div class="empty">Rien n\'est encore daté pour ce projet. Chaque avancée notée, tâche terminée, décision ou test apparaîtra ici.</div>';
  return `<div class="suivi">
    <div class="grid-2">
      ${card('📌 Ce qu\'il faut faire', brief + (extra ? `<dl class="kv-grid">${extra}</dl>` : ''), { action: edit, cls: 'suivi-brief' })}
      ${card('📍 Où j\'en suis', `<div class="row wrap">${P.statusBadge('projectStatuses', p.status)} ${p.statusNote ? `<span class="muted">${e(p.statusNote)}</span>` : ''}</div>${state}<dl class="kv-grid">${progress}</dl>${waitHtml}`, { action: edit, cls: 'suivi-state' })}
      ${card('→ Prochaine étape', nextHtml, { cls: 'suivi-next' })}
      ${card('✎ Noter une avancée', form, { cls: 'suivi-add' })}
    </div>
    ${p.uncertain ? card('À confirmer', `<div class="md">${P.md(p.uncertain)}</div>`, { cls: 'tbc-card' }) : ''}
    ${card('🗓 Avancées et évolutions', timeline, { action: `<span class="muted small">${tl.length} événement(s)</span>` })}
  </div>`;
};

/* ---------- Ce qu'il me reste (vue mobile, par projet) ---------- */
P.V.remaining = params => {
  const f = params.get('f') || 'actionable', q = P.norm(params.get('q') || '');
  const open = openTasks().filter(t => !q || P.norm(t.title + ' ' + P.refLabel(t.projectId)).includes(q));
  const keep = t => f === 'all' ? true : f === 'waiting' ? ['blocked', 'waiting', 'dependent'].includes(P.taskState(t)) : P.taskState(t) === 'actionable';
  const groups = {}; open.filter(keep).forEach(t => { (groups[t.projectId || ''] = groups[t.projectId || ''] || []).push(t); });
  const keys = Object.keys(groups).sort((a, b) => Math.min(...groups[a].map(t => P.prioRank(t.priority))) - Math.min(...groups[b].map(t => P.prioRank(t.priority))) || P.refLabel(a).localeCompare(P.refLabel(b), 'fr', { numeric: true }));
  const total = Object.values(groups).reduce((n, l) => n + l.length, 0);
  const segs = [['actionable', 'Réalisables'], ['waiting', 'En attente'], ['all', 'Tout']];
  return `<div class="page-h"><div><h1>Ce qu'il me reste</h1><p class="muted">${total} tâche${total > 1 ? 's' : ''} · ${keys.length} projet${keys.length > 1 ? 's' : ''}</p></div><div class="page-actions">${btnNew('task', 'Tâche')}</div></div>
    <div class="toolbar wrap"><div class="seg pills">${segs.map(([k, l]) => `<a href="#/remaining?f=${k}" class="${f === k ? 'on' : ''}">${l}</a>`).join('')}</div><input type="search" class="filter" data-param="q" value="${e(params.get('q') || '')}" placeholder="Filtrer…"></div>` +
    (keys.length ? keys.map(k => {
      const p = P.get(k); const list = P.sortTasks(groups[k]);
      return `<details class="rem" open style="--c:${k ? P.colorOf(k) : '#94a3b8'}"><summary><span class="pdot"></span><span class="rem-t">${p ? `${p.code ? `<span class="code">${e(p.code)}</span> ` : ''}${e(p.name)}` : 'Transverse'}</span><span class="cnt">${list.length}</span></summary>
        ${taskList(list, { noProject: true })}${p ? `<a class="rem-more small" href="#/project/${p.id}/tasks">Ouvrir le projet →</a>` : ''}</details>`;
    }).join('') : `<div class="empty big">${f === 'actionable' ? 'Plus rien de réalisable pour l\'instant 🌿' : 'Rien ici.'}</div>`);
};

/* ---------- Tâches : liste, Kanban, filtres ---------- */
P.V.tasks = params => {
  const v = params.get('v') || 'actionable';
  const fp = params.get('p') || '', fprio = params.get('prio') || '', fst = params.get('st') || '', fwho = params.get('who') || '', ftag = params.get('tag') || '', q = P.norm(params.get('q') || '');
  const today = P.today();
  let list = P.all('task').filter(P.inWs);
  const projSet = fp ? new Set([fp, ...P.descendants(fp).map(x => x.id)]) : null;
  list = list.filter(t => (!projSet || projSet.has(t.projectId)) && (!fprio || t.priority === fprio) && (!fst || t.status === fst) && (!fwho || t.contact === fwho) &&
    (!ftag || P.arr(t.tags).includes(ftag) || (P.get(t.projectId) && P.arr(P.get(t.projectId).technologies).includes(ftag))) &&
    (!q || P.norm([t.title, t.description, t.result, P.arr(t.tags).join(' ')].join(' ')).includes(q)));
  const views = {
    actionable: ['Réalisables', l => l.filter(t => P.taskState(t) === 'actionable')],
    open: ['Toutes ouvertes', l => l.filter(t => !P.isDone(t))],
    kanban: ['Kanban', l => l],
    week: ['Cette semaine', l => l.filter(t => !P.isDone(t) && ((t.dueDate && t.dueDate <= P.addDays(today, 7)) || (t.plannedFor && t.plannedFor <= P.addDays(today, 7))))],
    waiting: ['Bloquées / en attente', l => l.filter(t => ['blocked', 'waiting', 'dependent'].includes(P.taskState(t)))],
    overdue: ['En retard', l => l.filter(isOverdue)],
    done: ['Terminées', l => l.filter(P.isDone).sort((a, b) => (b.doneDate || '') > (a.doneDate || '') ? 1 : -1)],
    table: ['Tableau', l => l]
  };
  const [, fn] = views[v] || views.actionable; const shown = fn(list);
  const sel = (param, label, opts, cur) => `<select class="filter" data-param="${param}"><option value="">${label}</option>${opts.map(o => typeof o === 'string' ? [o, o] : o).map(([val, l]) => `<option value="${e(val)}" ${val === cur ? 'selected' : ''}>${e(l)}</option>`).join('')}</select>`;
  const tagsAll = [...new Set([...P.all('task').flatMap(t => P.arr(t.tags)), ...P.all('project').flatMap(p => P.arr(p.technologies))])].sort();
  const filters = `<div class="toolbar wrap">
    <input type="search" class="filter" data-param="q" value="${e(params.get('q') || '')}" placeholder="Filtrer…">
    ${sel('p', 'Tous les projets', P.projectOptions().map(o => [o.id, o.label]), fp)}
    ${sel('prio', 'Priorité', P.listNames('priorities'), fprio)}
    ${v !== 'kanban' ? sel('st', 'Statut', P.listNames('taskStatuses'), fst) : ''}
    ${sel('who', 'Interlocuteur', P.people(), fwho)}
    ${sel('tag', 'Technologie / tag', tagsAll, ftag)}
    ${(fp || fprio || fst || fwho || ftag || q) ? `<a class="btn small ghost" href="#/tasks?v=${v}">Effacer les filtres</a>` : ''}</div>`;
  let body;
  if (v === 'kanban') {
    const cols = P.S.settings.taskStatuses;
    body = `<div class="kanban">${cols.map(c => {
      const items = P.sortTasks(shown.filter(t => t.status === c.name));
      return `<div class="kcol" data-status="${e(c.name)}"><div class="kcol-h"><span class="dot ${CAT[c.cat]}"></span>${e(c.name)} <span class="cnt">${items.length}</span></div><div class="kcol-b">${items.map(t => `<div class="kcard" draggable="true" data-id="${t.id}"><div data-open="${t.id}">${P.prioBadge(t.priority, t.priorityConfirmed)} ${e(t.title)}</div><div class="muted small">${t.projectId ? e((P.get(t.projectId) || {}).code || (P.get(t.projectId) || {}).name || '') : 'Transverse'}${t.dueDate ? ' · ' + e(P.fmtDate(t.dueDate)) : ''}</div>${P.stateBadge(t)}
        <select class="kmove" data-act-change="task-status" data-id="${t.id}" aria-label="Changer le statut">${cols.map(x => `<option ${x.name === t.status ? 'selected' : ''}>${e(x.name)}</option>`).join('')}</select></div>`).join('')}</div></div>`;
    }).join('')}</div><p class="muted small">Glissez une carte pour changer son statut (sur téléphone : utilisez le menu de la carte).</p>`;
  } else if (v === 'table') {
    body = P.table('task', P.sortTasks(shown), { cols: ['num', 'title', 'projectId', 'status', 'priority', 'kind', 'contact', 'dueDate'] });
  } else {
    const groupBy = params.get('g') === 'project';
    if (groupBy) {
      const groups = {}; shown.forEach(t => { (groups[t.projectId || ''] = groups[t.projectId || ''] || []).push(t); });
      body = Object.keys(groups).sort((a, b) => P.refLabel(a).localeCompare(P.refLabel(b), 'fr', { numeric: true })).map(k => card(k ? P.refLink(k) : 'Transverse', taskList(P.sortTasks(groups[k]), { noProject: true }))).join('') || '<div class="empty">Aucune tâche.</div>';
    } else body = taskList(v === 'done' ? shown : P.sortTasks(shown), { empty: v === 'actionable' ? 'Aucune tâche réalisable avec ces filtres.' : 'Aucune tâche.' });
  }
  const keep = [...params.entries()].filter(([k]) => k !== 'v').map(([k, val]) => `&${k}=${encodeURIComponent(val)}`).join('');
  return hdr('Mes tâches', `${shown.length} tâche(s)`, `<a class="btn ghost" href="#/tasks?v=${v}${keep.replace(/&g=[^&]*/, '')}${params.get('g') === 'project' ? '' : '&g=project'}">${params.get('g') === 'project' ? 'Liste simple' : 'Grouper par projet'}</a>${btnNew('task', 'Tâche', fp ? { projectId: fp } : null)}`) +
    `<nav class="tabs">${Object.entries(views).map(([k, [l]]) => `<a href="#/tasks?v=${k}${keep}" class="${v === k ? 'on' : ''}">${l}</a>`).join('')}</nav>` + filters + body;
};
const CAT = { todo: 'grey', doing: 'blue', waiting: 'amber', blocked: 'red', done: 'green' };

/* ---------- Listes génériques (réunions, décisions, sources…) ---------- */
const LIST_INTRO = {
  followup: 'Toutes les personnes dont vous attendez une réponse. Une attente clôturée conserve son historique.',
  meeting: 'Comptes rendus, demandes et décisions. Une réunion peut générer directement des tâches, des décisions et des attentes.',
  decision: 'Règles métier validées ou à confirmer. Chaque modification est historisée ; « Remplacer » crée une nouvelle version et garde l\'ancienne.',
  journal: 'Une trace de votre travail, même lorsque la tâche n\'est pas terminée.',
  source: 'Tables, fichiers et données. Une source peut être liée à plusieurs projets.',
  step: 'Comment chaque projet a été réalisé, étape par étape.',
  resource: 'Notebooks, rapports, requêtes, scripts, tickets… avec leurs versions. Distinguez l\'expérimental de la version retenue.',
  test: 'Ce qui a déjà été essayé, avec son résultat et sa conclusion, pour ne pas refaire les mêmes tests.',
  issue: 'Base de connaissances des erreurs rencontrées et de leur résolution, consultable indépendamment des projets.',
  skill: 'Niveau autoévalué (jamais calculé automatiquement) et preuves concrètes.',
  learning: 'Concepts à approfondir, avec exemples, exercices et notes.',
  certification: 'Objectifs de certification, programme, ressources, examens blancs.',
  workspace: 'Espaces configurables : créez-en, désactivez-les ou archivez-les sans toucher au code.',
  template: 'Modèles réutilisables de phases et tâches.'
};
P.V.list = (params, type) => {
  const ent = P.ENT[type]; if (!ent) return hdr('Page introuvable');
  const q = P.norm(params.get('q') || ''), fp = params.get('p') || '', fst = params.get('st') || '';
  const statusF = ent.fields.find(f => f.k === 'status');
  let list = P.all(type).filter(P.inWs);
  if (fp) list = list.filter(r => linkedTo(r, fp));
  if (fst) list = list.filter(r => r.status === fst);
  if (q) list = list.filter(r => P.norm(ent.fields.map(f => P.plainValue(f, r[f.k])).join(' ')).includes(q));
  const dateKey = ['date', 'requestDate', 'examDate'].find(k => P.fieldOf(type, k));
  list.sort((a, b) => dateKey ? ((b[dateKey] || '') > (a[dateKey] || '') ? 1 : (b[dateKey] || '') < (a[dateKey] || '') ? -1 : 0) || (b.createdAt > a.createdAt ? 1 : -1) : P.titleOf(a).localeCompare(P.titleOf(b), 'fr', { numeric: true }));
  const hasProject = ent.fields.some(f => f.k === 'projectId' || f.k === 'projectIds');
  const toolbar = `<div class="toolbar wrap"><input type="search" class="filter" data-param="q" value="${e(params.get('q') || '')}" placeholder="Filtrer…">
    ${hasProject ? `<select class="filter" data-param="p"><option value="">Tous les projets</option>${P.projectOptions().map(o => `<option value="${o.id}" ${o.id === fp ? 'selected' : ''}>${e(o.label)}</option>`).join('')}</select>` : ''}
    ${statusF ? `<select class="filter" data-param="st"><option value="">Tous les statuts</option>${(statusF.t === 'select' ? statusF.opts : P.listNames(statusF.list)).map(o => `<option ${o === fst ? 'selected' : ''}>${e(o)}</option>`).join('')}</select>` : ''}
    <span class="spacer"></span><button class="btn ghost small" data-act="csv" data-type="${type}">Export CSV</button></div>`;
  let body;
  if (type === 'followup') {
    const open = list.filter(P.followupOpen), closed = list.filter(f => !P.followupOpen(f));
    const byP = {}; open.forEach(f => { (byP[f.person || '—'] = byP[f.person || '—'] || []).push(f); });
    body = (Object.keys(byP).sort().map(p => card(`${e(p)} <span class="cnt">${byP[p].length}</span>`, P.table('followup', byP[p], { cols: ['expected', 'projectId', 'requestDate', 'reminderDate', 'status'] }))).join('') || '<div class="empty">Aucun retour attendu.</div>') +
      (closed.length ? `<details class="more"><summary>Attentes clôturées · ${closed.length}</summary>${P.table('followup', closed)}</details>` : '');
  } else if (type === 'journal') {
    const byD = {}; list.forEach(j => { (byD[j.date || ''] = byD[j.date || ''] || []).push(j); });
    body = `<form class="capture" data-quick="journal"><textarea name="done" rows="2" placeholder="Note rapide : qu'avez-vous fait ?" required></textarea><div class="row"><select name="projectId"><option value="">Projet (facultatif)</option>${P.projectOptions().map(o => `<option value="${o.id}">${e(o.label)}</option>`).join('')}</select><button class="btn primary">Ajouter</button></div></form>` +
      (Object.keys(byD).sort().reverse().map(d => card(d ? e(P.fmtDate(d)) : 'Sans date', byD[d].map(j => `<div class="jentry" data-open="${j.id}"><div>${j.projectId ? `<span class="code">${e((P.get(j.projectId) || {}).code || '')}</span> ` : ''}${e(j.done)}</div>${['result', 'difficulty', 'blocker', 'next', 'skill'].filter(k => j[k]).map(k => `<div class="small"><span class="muted">${e(P.fieldOf('journal', k).l)} :</span> ${e(j[k])}</div>`).join('')}</div>`).join(''))).join('') || '<div class="empty">Le journal est vide. Une phrase par jour suffit.</div>');
  } else if (type === 'skill') {
    body = `<div class="cards">${list.map(s => `<div class="scard" data-open="${s.id}"><div class="sc-h"><b>${e(s.name)}</b>${P.statusBadge('', s.level || 'À autoévaluer')}</div><div class="muted small">Objectif : ${e(s.target || '—')}</div><div class="small">${P.arr(s.evidence).length} preuve(s)</div>${P.arr(s.evidence).slice(0, 3).map(x => `<div class="small muted">• ${e(x.project || '')}${x.project && x.what ? ' — ' : ''}${e(x.what || '')}</div>`).join('')}</div>`).join('')}</div>` || '<div class="empty">Aucune compétence.</div>';
  } else body = P.table(type, list);
  return hdr(e(ent.plural), LIST_INTRO[type] || '', btnNew(type, type === 'followup' ? 'Attente' : null, type === 'journal' || type === 'test' ? { date: P.today() } : null)) + toolbar + body;
};
P.V.docs = params => {
  const projects = P.all('project').filter(P.inWs).filter(p => p.documentation || p.architecture || p.rules || p.achievements || P.all('step').some(s => s.projectId === p.id));
  return hdr('Documentation technique', 'Comment chaque projet a été réalisé : règles, architecture, étapes, sources et ressources.') +
    (projects.length ? projects.map(p => { const c = P.projectCounts(p); return card(projLink(p), `<div class="mem-grid">${[['doc', 'Documentation', (p.documentation || p.architecture || p.rules || p.achievements) ? '✓' : '—'], ['steps', 'Étapes', c.steps], ['sources', 'Sources', c.sources], ['resources', 'Ressources', c.resources], ['tests', 'Tests', c.tests], ['decisions', 'Décisions', c.decisions]].map(([k, l, n]) => `<a href="#/project/${p.id}/${k}"><b>${n}</b><span>${l}</span></a>`).join('')}</div>`); }).join('') : '<div class="empty">Aucune documentation encore.</div>') +
    `<div class="toolbar"><h2 class="sec">Toutes les étapes techniques</h2><span class="spacer"></span>${btnNew('step')}</div>` + P.table('step', P.all('step').filter(P.inWs).sort((a, b) => P.refLabel(a.projectId).localeCompare(P.refLabel(b.projectId), 'fr', { numeric: true }) || (a.order || 0) - (b.order || 0)), { empty: 'Aucune étape technique documentée.' });
};

/* ---------- Calendrier ---------- */
P.V.calendar = params => {
  const base = params.get('m') || P.today().slice(0, 7);
  const [y, mo] = base.split('-').map(Number);
  const first = new Date(y, mo - 1, 1); const startDow = (first.getDay() + 6) % 7; const nDays = new Date(y, mo, 0).getDate();
  const ev = {};
  const add = (d, html) => { if (!d) return; d = P.dayOf(d); if (d.slice(0, 7) !== base) return; (ev[d] = ev[d] || []).push(html); };
  P.all('task').filter(P.inWs).forEach(t => { if (P.isDone(t)) return; add(t.dueDate, `<span class="ev task ${isOverdue(t) ? 'late' : ''}" data-open="${t.id}">☐ ${e(t.title)}</span>`); if (t.plannedFor && t.plannedFor !== t.dueDate) add(t.plannedFor, `<span class="ev plan" data-open="${t.id}">☼ ${e(t.title)}</span>`); });
  P.all('meeting').forEach(m => add(m.date, `<span class="ev meet" data-open="${m.id}">👥 ${e(m.title)}</span>`));
  P.all('followup').filter(P.followupOpen).forEach(f => add(f.reminderDate, `<span class="ev fu" data-open="${f.id}">⏳ ${e(f.person || '')}</span>`));
  P.all('certification').forEach(c => add(c.examDate, `<span class="ev cert" data-open="${c.id}">🏅 ${e(c.name)}</span>`));
  P.all('project').forEach(p => add(p.dueDate, `<a class="ev proj" href="#/project/${p.id}">▣ ${e(p.code || p.name)}</a>`));
  const prev = P.isoDay(new Date(y, mo - 2, 1)).slice(0, 7), next = P.isoDay(new Date(y, mo, 1)).slice(0, 7);
  let cells = ''; for (let i = 0; i < startDow; i++) cells += '<div class="cal-c empty-c"></div>';
  for (let d = 1; d <= nDays; d++) { const iso = base + '-' + P.pad(d); cells += `<div class="cal-c ${iso === P.today() ? 'today' : ''}"><span class="cal-d">${d}</span>${(ev[iso] || []).join('')}</div>`; }
  const n = Object.values(ev).reduce((s, a) => s + a.length, 0);
  return hdr('Calendrier', `${P.MONTHS[mo - 1]} ${y} · ${n} élément(s) daté(s)`, `<a class="btn ghost" href="#/calendar?m=${prev}">←</a><a class="btn ghost" href="#/calendar">Ce mois</a><a class="btn ghost" href="#/calendar?m=${next}">→</a>`) +
    `<div class="cal"><div class="cal-dow">${['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'].map(x => `<span>${x}</span>`).join('')}</div><div class="cal-grid">${cells}</div></div>
    <p class="muted small">Seules les dates réellement renseignées apparaissent. Les tâches sans date restent dans « Mes tâches ».</p>`;
};

/* ---------- Recherche globale ---------- */
P.search = q => {
  const nq = P.norm(q).trim(); if (!nq) return [];
  let monthRange = null; const mm = nq.match(/^(janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\s+(\d{4})$/);
  if (mm) { const mi = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'].indexOf(mm[1]); monthRange = mm[2] + '-' + P.pad(mi + 1); }
  const terms = nq.split(/\s+/).filter(Boolean);
  const out = [];
  P.S.records.forEach(r => {
    const ent = P.ENT[r.type]; if (!ent) return;
    if (monthRange) {
      const dates = ent.fields.filter(f => f.t === 'date' || f.t === 'datetime').map(f => P.dayOf(r[f.k])).filter(Boolean);
      dates.push(P.dayOf(r.createdAt));
      if (dates.some(d => d.startsWith(monthRange))) out.push({ r, score: 1, snippet: '' });
      return;
    }
    const parts = ent.fields.map(f => [f, P.plainValue(f, r[f.k])]).filter(([, v]) => v);
    const hay = P.norm(parts.map(([, v]) => v).join(' \n '));
    if (!terms.every(t => hay.includes(t))) return;
    const title = P.norm(P.titleOf(r));
    const score = terms.reduce((s, t) => s + (title.includes(t) ? 5 : 1), 0);
    const hit = parts.find(([, v]) => P.norm(v).includes(terms[0]));
    let snippet = '';
    if (hit) { const v = hit[1]; const i = P.norm(v).indexOf(terms[0]); snippet = hit[0].l + ' : ' + (i > 40 ? '…' : '') + v.slice(Math.max(0, i - 40), i + 100) + (v.length > i + 100 ? '…' : ''); }
    out.push({ r, score, snippet });
  });
  return out.sort((a, b) => b.score - a.score);
};
P.V.search = params => {
  const q = params.get('q') || '';
  const res = P.search(q);
  const groups = {}; res.forEach(x => { (groups[x.r.type] = groups[x.r.type] || []).push(x); });
  const hl = s => { let h = e(s); P.norm(q).split(/\s+/).filter(t => t.length > 1).forEach(t => { h = h.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>'); }); return h; };
  return hdr('Recherche', q ? `${res.length} résultat(s) pour « ${e(q)} »` : 'Cherchez dans les titres, descriptions, notes, tags, documentation… Essayez aussi « octobre 2026 ».') +
    `<form class="capture inline" data-search><input name="q" type="search" value="${e(q)}" placeholder="Nom de projet, règle, personne, erreur, « novembre 2026 »…" autofocus><button class="btn primary">Rechercher</button></form>` +
    (q && !res.length ? '<div class="empty">Aucun résultat.</div>' : '') +
    Object.keys(groups).map(t => card(`${P.ENT[t].icon} ${e(P.ENT[t].plural)} <span class="cnt">${groups[t].length}</span>`, `<ul class="results">${groups[t].slice(0, 50).map(x => `<li><div>${P.refLink(x.r.id)}</div>${x.snippet ? `<div class="muted small">${hl(x.snippet)}</div>` : ''}</li>`).join('')}</ul>`)).join('');
};

/* ---------- Bilans ---------- */
P.periodRange = (k, from, to) => {
  const t = new Date(); const td = P.today(); const dow = (t.getDay() + 6) % 7;
  const monday = P.addDays(td, -dow);
  switch (k) {
    case 'week': return [monday, P.addDays(monday, 6), 'Semaine du ' + P.fmtDate(monday)];
    case 'lastweek': return [P.addDays(monday, -7), P.addDays(monday, -1), 'Semaine du ' + P.fmtDate(P.addDays(monday, -7))];
    case 'month': return [td.slice(0, 8) + '01', P.isoDay(new Date(t.getFullYear(), t.getMonth() + 1, 0)), P.MONTHS[t.getMonth()] + ' ' + t.getFullYear()];
    case 'lastmonth': { const a = new Date(t.getFullYear(), t.getMonth() - 1, 1); return [P.isoDay(a), P.isoDay(new Date(t.getFullYear(), t.getMonth(), 0)), P.MONTHS[a.getMonth()] + ' ' + a.getFullYear()]; }
    case 'quarter': { const qs = Math.floor(t.getMonth() / 3) * 3; return [P.isoDay(new Date(t.getFullYear(), qs, 1)), P.isoDay(new Date(t.getFullYear(), qs + 3, 0)), 'T' + (qs / 3 + 1) + ' ' + t.getFullYear()]; }
    case 'year': return [t.getFullYear() + '-01-01', t.getFullYear() + '-12-31', 'Année ' + t.getFullYear()];
    case 'all': return ['0000-01-01', '9999-12-31', 'Synthèse complète (fin d\'alternance)'];
    default: return [from || td, to || td, 'Du ' + P.fmtDate(from) + ' au ' + P.fmtDate(to)];
  }
};
P.reviewMd = (from, to, label) => {
  const inR = d => d && P.dayOf(d) >= from && P.dayOf(d) <= to;
  const pl = id => { const p = P.get(id); return p ? (p.code ? p.code + ' ' : '') + p.name : 'Transverse'; };
  const groupBy = (list, key) => { const g = {}; list.forEach(x => { (g[key(x)] = g[key(x)] || []).push(x); }); return g; };
  const done = P.all('task').filter(t => P.isDone(t) && inR(t.doneDate));
  const journal = P.all('journal').filter(j => inR(j.date)).sort((a, b) => a.date < b.date ? -1 : 1);
  const decisions = P.all('decision').filter(d => inR(d.date) || inR(d.createdAt));
  const meetings = P.all('meeting').filter(m => inR(m.date));
  const tests = P.all('test').filter(t => inR(t.date));
  const closedP = P.all('project').filter(p => inR(p.closedDate));
  const difficulties = journal.filter(j => j.difficulty || j.blocker);
  const skills = [...new Set(journal.map(j => j.skill).filter(Boolean))];
  const evidence = P.all('skill').flatMap(s => P.arr(s.evidence).filter(x => inR(x.date)).map(x => `${s.name} — ${x.project || ''} ${x.what || ''}`.trim()));
  const next = P.sortTasks(P.all('task').filter(t => P.taskState(t) === 'actionable')).slice(0, 8);
  const fus = P.all('followup').filter(P.followupOpen);
  let md = `# Bilan — ${label}\n\nPériode : ${P.fmtDate(from === '0000-01-01' ? '' : from) || 'origine'} → ${P.fmtDate(to === '9999-12-31' ? '' : to) || 'aujourd\'hui'}\n\n_Généré le ${P.fmtDate(P.today())} à partir des éléments enregistrés. À relire et compléter avant diffusion._\n\n`;
  md += `## Tâches réalisées (${done.length})\n\n`;
  const g = groupBy(done, t => pl(t.projectId)); Object.keys(g).sort().forEach(k => { md += `**${k}**\n\n` + g[k].map(t => `- ${t.title}${t.result ? ' — ' + t.result.split('\n')[0] : ''}`).join('\n') + '\n\n'; });
  if (!done.length) md += '- Aucune tâche terminée enregistrée sur la période.\n\n';
  if (closedP.length) md += `## Projets clôturés\n\n${closedP.map(p => `- ${pl(p.id)} (${p.status})`).join('\n')}\n\n`;
  md += `## Journal de travail (${journal.length})\n\n${journal.map(j => `- ${P.fmtDate(j.date)} · ${pl(j.projectId)} : ${String(j.done).split('\n')[0]}${j.result ? ' → ' + j.result : ''}`).join('\n') || '- Aucune entrée.'}\n\n`;
  if (difficulties.length) md += `## Difficultés et blocages rencontrés\n\n${difficulties.map(j => `- ${pl(j.projectId)} : ${[j.difficulty, j.blocker].filter(Boolean).join(' / ')}`).join('\n')}\n\n`;
  if (decisions.length) md += `## Décisions métier\n\n${decisions.map(d => `- ${d.title} (${d.status || ''}${d.validatedBy ? ', ' + d.validatedBy : ''}) — ${pl(d.projectId)}`).join('\n')}\n\n`;
  if (meetings.length) md += `## Réunions\n\n${meetings.map(m => `- ${P.fmtDateTime(m.date)} — ${m.title}`).join('\n')}\n\n`;
  if (tests.length) md += `## Tests réalisés\n\n${tests.map(t => `- ${t.title} : ${t.status || ''}${t.conclusion ? ' — ' + t.conclusion : ''}`).join('\n')}\n\n`;
  if (skills.length || evidence.length) md += `## Compétences mobilisées\n\n${[...skills.map(s => '- ' + s), ...evidence.map(s => '- ' + s)].join('\n')}\n\n`;
  md += `## En attente de\n\n${fus.map(f => `- ${f.person || ''} : ${f.expected || ''} (${pl(f.projectId)})`).join('\n') || '- Rien.'}\n\n`;
  md += `## Prochaines priorités (réalisables)\n\n${next.map(t => `- [${t.priority || '—'}] ${t.title} — ${pl(t.projectId)}`).join('\n') || '- Aucune.'}\n`;
  return md;
};
P.V.reviews = params => {
  const k = params.get('k') || 'week';
  const [from, to, label] = P.periodRange(k, params.get('from'), params.get('to'));
  const md = P.reviewMd(from, to, label);
  const opts = [['week', 'Cette semaine'], ['lastweek', 'Semaine dernière'], ['month', 'Ce mois-ci'], ['lastmonth', 'Mois dernier'], ['quarter', 'Trimestre'], ['year', 'Année'], ['all', 'Fin d\'alternance (tout)'], ['custom', 'Personnalisé']];
  return hdr('Bilans', 'Hebdomadaire, mensuel, trimestriel, annuel ou complet — pour les points manager, entretiens et bilans d\'alternance.',
    `<button class="btn ghost" data-act="review-copy">Copier</button><button class="btn primary" data-act="review-dl" data-label="${e(label)}">Exporter (.md)</button>`) +
    `<nav class="tabs">${opts.map(([key, l]) => `<a href="#/reviews?k=${key}" class="${k === key ? 'on' : ''}">${l}</a>`).join('')}</nav>` +
    (k === 'custom' ? `<div class="toolbar"><label>Du <input type="date" class="filter" data-param="from" value="${e(params.get('from') || '')}"></label><label>au <input type="date" class="filter" data-param="to" value="${e(params.get('to') || '')}"></label></div>` : '') +
    `<div class="grid-2 review"><section class="card"><div class="card-h"><h2>Aperçu</h2></div><div class="card-b md">${P.md(md)}</div></section>
     <section class="card"><div class="card-h"><h2>Texte modifiable</h2></div><div class="card-b"><textarea id="review-md" rows="28" class="mono">${e(md)}</textarea></div></section></div>`;
};

/* ---------- Archives ---------- */
P.V.archives = () => {
  const closed = P.all('project').filter(P.isClosedProject).filter(P.inWs).sort((a, b) => (b.closedDate || '') > (a.closedDate || '') ? 1 : -1);
  const wsA = P.all('workspace').filter(w => w.archived || w.active === false);
  return hdr('Archives', 'Projets terminés, archivés ou abandonnés : toujours consultables avec toute leur mémoire.') +
    card('Projets clos', closed.length ? closed.map(p => P.projectRow(p, 0)).join('') : '<div class="empty">Aucun projet clos pour le moment.</div>') +
    (wsA.length ? card('Espaces archivés ou désactivés', `<ul class="rel">${wsA.map(w => `<li>${P.refLink(w.id)}</li>`).join('')}</ul>`) : '');
};

/* ---------- Paramètres ---------- */
const LIST_KEYS = [
  ['projectStatuses', 'Statuts des projets', true, P.PROJECT_CATS], ['taskStatuses', 'Statuts des tâches', true, P.TASK_CATS],
  ['priorities', 'Priorités (nom | signification)', true, null], ['taskTypes', 'Types de tâches'], ['projectLevels', 'Niveaux de hiérarchie'],
  ['confidentiality', 'Classifications de confidentialité'], ['decisionStatuses', 'Statuts des décisions'], ['followupStatuses', 'Statuts des attentes', true, { open: 'Ouverte', closed: 'Clôturée' }],
  ['sourceTypes', 'Types de sources'], ['sourceLevels', 'Niveaux de sources'],
  ['resourceTypes', 'Types de ressources'], ['resourceStatuses', 'Statuts des ressources'], ['testStatuses', 'Statuts des tests', true, { ok: 'Réussi', ko: 'Échoué', partial: 'Partiel' }],
  ['issueStatuses', 'Statuts des erreurs'], ['skillLevels', 'Niveaux de compétence'], ['learningStatuses', 'Statuts d\'apprentissage'], ['certStatuses', 'Statuts des certifications'], ['meetingKinds', 'Types de réunions']
];
P.V.settings = (params, sub) => {
  sub = sub || 'workspaces'; const s = P.S.settings;
  const tabs = [['workspaces', 'Espaces'], ['lists', 'Listes et statuts'], ['templates', 'Modèles'], ['backup', 'Sauvegarde et export'], ['prefs', 'Affichage et rappels'], ['history', 'Historique'], ['storage', 'Stockage']];
  let body = '';
  if (sub === 'workspaces') body = `<div class="toolbar"><span class="spacer"></span>${btnNew('workspace')}</div>` + P.table('workspace', P.all('workspace').sort((a, b) => (a.order || 0) - (b.order || 0)));
  if (sub === 'templates') body = `<div class="toolbar"><span class="spacer"></span>${btnNew('template')}</div>` + P.table('template', P.all('template'));
  if (sub === 'lists') body = `<p class="muted">Une valeur par ligne. Pour les listes à catégorie, écrivez <code>Nom | catégorie</code> : la catégorie indique au tableau de bord comment interpréter le statut. Renommer une valeur ne modifie pas les éléments existants qui l'utilisent.</p>` +
    LIST_KEYS.map(([k, l, withCat, cats]) => card(e(l), `${cats ? `<p class="muted small">Catégories : ${Object.entries(cats).map(([a, b]) => `<code>${a}</code> = ${e(b)}`).join(', ')}</p>` : ''}<textarea class="mono" rows="${Math.min(12, (s[k] || []).length + 1)}" data-list="${k}" data-cat="${withCat ? 1 : ''}">${e((s[k] || []).map(x => typeof x === 'string' ? x : x.name + ' | ' + x.cat).join('\n'))}</textarea>`)).join('') +
    `<div class="toolbar"><button class="btn ghost" data-act="lists-reset">Rétablir les valeurs par défaut</button><span class="spacer"></span><button class="btn primary" data-act="lists-save">Enregistrer les listes</button></div>`;
  if (sub === 'backup') body = card('Sauvegarde complète', `<p>Exporte <b>toutes</b> les données (projets, tâches, réunions, décisions, historique, paramètres) en conservant les relations. C'est aussi le moyen de transférer vos données entre l'ordinateur et le téléphone.</p>
      <p class="muted small">Dernière sauvegarde : ${P.S.meta.lastBackup ? e(P.fmtDate(P.S.meta.lastBackup)) : 'jamais'}.</p>
      <div class="row wrap"><button class="btn primary" data-act="backup-json">Sauvegarde JSON</button><button class="btn" data-act="backup-enc">Sauvegarde chiffrée (mot de passe)</button></div>`) +
    card('Restauration / import', `<p>Importez une sauvegarde JSON (chiffrée ou non) ou le fichier de données initiales.</p>
      <div class="row wrap"><label class="btn">Choisir un fichier…<input type="file" accept=".json,application/json" data-import hidden></label></div>
      <p class="muted small"><b>Fusionner</b> ajoute les nouveaux éléments et garde la version la plus récente de chaque élément (idéal entre téléphone et ordinateur). <b>Remplacer</b> efface les données actuelles avant import.</p>`) +
    card('Exports', `<div class="row wrap"><select id="csv-type">${Object.entries(P.ENT).map(([k, v]) => `<option value="${k}">${e(v.plural)}</option>`).join('')}</select><button class="btn" data-act="csv-sel">Export CSV</button>
      <button class="btn" data-act="export-md-all">Export Markdown (toutes les fiches projet)</button></div><p class="muted small">Les fiches projet individuelles s'exportent depuis chaque projet (bouton Exporter). Les bilans s'exportent depuis la page Bilans.</p>`) +
    card('Zone sensible', `<div class="row wrap"><button class="btn danger" data-act="wipe">Effacer toutes les données de cet appareil</button></div><p class="muted small">Faites d'abord une sauvegarde. Cette action est irréversible.</p>`, { cls: 'danger-card' });
  if (sub === 'prefs') body = card('Affichage', `<label class="fld"><span>Prénom affiché dans l'accueil</span><input type="text" data-pref="userName" value="${e(s.userName || '')}" placeholder="ex. Angie"></label><label class="fld"><span>Thème</span><select data-pref="theme">${[['auto', 'Automatique (système)'], ['light', 'Clair'], ['dark', 'Sombre']].map(([v, l]) => `<option value="${v}" ${s.theme === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`) +
    card('Rappels et signalements', `<p class="muted small">Tous les rappels sont affichés dans l'application, sans notification intrusive. Ils peuvent être désactivés.</p>
      ${[['inactive', 'Signaler les projets sans activité récente'], ['overdue', 'Afficher les tâches en retard'], ['followupReminder', 'Rappeler les relances prévues'], ['backup', 'Rappeler de faire une sauvegarde'], ['meetingReminder', 'Rappels de réunion (dans l\'application)']].map(([k, l]) => `<label class="fld inline"><span>${l}</span><label class="switch"><input type="checkbox" data-auto="${k}" ${s.automations[k] ? 'checked' : ''}><span></span></label></label>`).join('')}
      <p class="small">Sur téléphone, les rappels fiables passent par votre calendrier : bouton <b>📅</b> d'une réunion (rappel la veille + avant la réunion, même application fermée). <button class="btn small ghost" data-act="notif-perm">Autoriser les notifications</button> (affichées quand Pilotage est ouvert).</p>
      <label class="fld"><span>Projet considéré inactif après (jours)</span><input type="number" min="1" data-pref="inactivityDays" value="${e(s.inactivityDays)}"></label>
      <label class="fld"><span>Rappel de sauvegarde après (jours)</span><input type="number" min="1" data-pref="backupReminderDays" value="${e(s.backupReminderDays)}"></label>`);
  if (sub === 'history') {
    const del = P.S.history.filter(h => h.action === 'delete' && h.snapshot && !P.get(h.recId));
    body = (del.length ? card('Éléments supprimés (restaurables)', P.historyHtml(del, true)) : '') + card('Dernières modifications', P.historyHtml(P.S.history.slice(-200), true));
  }
  if (sub === 'storage') body = card('Où sont mes données ?', `<p>Vos données sont enregistrées <b>uniquement dans ce navigateur, sur cet appareil</b> (${P.S.backend === 'indexeddb' ? 'base IndexedDB' : '<b class="red-text">stockage de secours localStorage — IndexedDB indisponible</b>'}). Rien n'est envoyé sur Internet. Elles survivent à la fermeture, au redémarrage et aux mises à jour de l'application.</p>
    <dl class="kv-grid"><div class="kv"><dt>Éléments enregistrés</dt><dd>${P.S.records.size}</dd></div><div class="kv"><dt>Entrées d'historique</dt><dd>${P.S.history.length}</dd></div>
    <div class="kv"><dt>Stockage persistant</dt><dd id="persist-state">vérification…</dd></div><div class="kv"><dt>Espace utilisé</dt><dd id="quota-state">—</dd></div></dl>
    <p class="muted small">Attention : effacer les données de navigation du site, ou utiliser une fenêtre privée, supprime ces données. D'où l'importance des sauvegardes régulières.</p>
    <button class="btn" data-act="persist">Demander un stockage persistant</button>`);
  return hdr('Paramètres') + `<nav class="tabs">${tabs.map(([k, l]) => `<a href="#/settings/${k}" class="${sub === k ? 'on' : ''}">${l}</a>`).join('')}</nav>` + body;
};

/* ---------- Exports Markdown / CSV ---------- */
P.projectMd = p => {
  const L = []; const fv = (f, v) => P.plainValue(f, v);
  L.push(`# ${P.titleOf(p)}\n`);
  const sec = (title, fields, rec) => { const rows = fields.filter(f => fv(f, rec[f.k])); if (!rows.length) return; L.push(`## ${title}\n`); rows.forEach(f => { const v = fv(f, rec[f.k]); L.push(['md', 'textarea'].includes(f.t) || v.includes('\n') ? `**${f.l}**\n\n${v}\n` : `- **${f.l}** : ${v}`); }); L.push(''); };
  ['Où j\'en suis', 'Général', 'Besoin métier', 'Documentation'].forEach(g => sec(g, P.ENT.project.fields.filter(f => f.g === g), p));
  const related = [['task', 'Tâches', r => r.projectId === p.id], ['step', 'Étapes techniques', r => r.projectId === p.id], ['source', 'Sources de données', r => linkedTo(r, p.id)], ['resource', 'Code et ressources', r => linkedTo(r, p.id)], ['test', 'Tests', r => r.projectId === p.id], ['decision', 'Décisions', r => r.projectId === p.id], ['meeting', 'Réunions', r => linkedTo(r, p.id)], ['followup', 'Attentes', r => r.projectId === p.id], ['journal', 'Journal', r => r.projectId === p.id], ['issue', 'Erreurs', r => r.projectId === p.id]];
  related.forEach(([t, title, fn]) => {
    const list = P.all(t).filter(fn); if (!list.length) return;
    L.push(`## ${title}\n`);
    list.forEach(r => { L.push(`### ${P.titleOf(r)}\n`); P.ENT[t].fields.filter(f => !['projectId', 'projectIds'].includes(f.k)).forEach(f => { const v = fv(f, r[f.k]); if (v) L.push(['md', 'textarea'].includes(f.t) ? `**${f.l}** :\n\n${v}\n` : `- **${f.l}** : ${v}`); }); L.push(''); });
  });
  L.push(`\n_Exporté le ${P.fmtDate(P.today())}. Contenu ${p.confidentiality || 'non classifié'} — vérifier avant tout partage._`);
  return L.join('\n');
};
P.csv = type => {
  const ent = P.ENT[type]; const list = P.all(type);
  const head = ['id', ...(ent.numbered ? ['num'] : []), ...ent.fields.map(f => f.l), 'Créé le', 'Modifié le'];
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const rows = list.map(r => [r.id, ...(ent.numbered ? [r.num] : []), ...ent.fields.map(f => P.plainValue(f, r[f.k])), r.createdAt, r.updatedAt].map(q).join(';'));
  return '﻿' + [head.map(q).join(';'), ...rows].join('\r\n');
};
})();
