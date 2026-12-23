/* =========================================================================
   Pilotage — réunions : préparation automatique, rappels, export calendrier
   ========================================================================= */
'use strict';
(function () {
const e = P.esc;
const REM_MIN = { 'Aucun': 0, '15 min avant': 15, '30 min avant': 30, '1 h avant': 60, '1 jour avant': 1440 };
P.reminderMinutes = m => m.reminder == null ? 30 : (REM_MIN[m.reminder] || 0);
P.meetingStart = m => m.date ? new Date(String(m.date).length <= 10 ? m.date + 'T09:00' : m.date) : null;
P.upcomingMeetings = () => { const now = Date.now() - 60 * 60000; return P.all('meeting').filter(m => { const d = P.meetingStart(m); return d && d.getTime() + (Number(m.duration) || 60) * 60000 >= now; }).sort((a, b) => P.meetingStart(a) - P.meetingStart(b)); };
P.countdown = m => {
  const d = P.meetingStart(m); if (!d) return 'Date à définir';
  const min = Math.round((d - Date.now()) / 60000);
  if (min < -((Number(m.duration) || 60))) return 'Passée';
  if (min <= 0) return 'En cours';
  if (min < 60) return 'Dans ' + min + ' min';
  if (min < 24 * 60 && P.dayOf(P.isoDay(d)) === P.today()) return 'Aujourd\'hui à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const days = P.daysBetween(P.today(), P.isoDay(d));
  if (days === 1) return 'Demain à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return 'Dans ' + days + ' jours';
};

/** Fiche de préparation : uniquement des faits enregistrés dans l'application. */
P.meetingPrep = m => {
  const parts = P.arr(m.participants).map(p => P.norm(p));
  const isParticipant = name => name && parts.some(p => P.norm(name).includes(p) || p.includes(P.norm(name)));
  const projects = P.arr(m.projectIds).map(P.get).filter(Boolean);
  const sections = [];
  if (m.objective) sections.push({ t: 'Sujet', items: [m.objective] });
  if (m.agenda) sections.push({ t: 'Ordre du jour', md: m.agenda });
  if (m.prep) sections.push({ t: 'À préparer / apporter', md: m.prep });
  // Retours attendus des participants (tous projets)
  const fromThem = P.all('followup').filter(f => P.followupOpen(f) && isParticipant(f.person));
  if (fromThem.length) sections.push({ t: '⏳ À demander en réunion (retours attendus)', items: fromThem.map(f => `${f.person} : ${f.expected}${f.projectId ? ' — ' + P.refLabel(f.projectId) : ''}${f.requestDate ? ' (demandé le ' + P.fmtDate(f.requestDate) + ')' : ''}`), ids: fromThem.map(f => f.id) });
  // Décisions à faire valider
  const pids = new Set(projects.flatMap(p => [p.id, ...P.descendants(p.id).map(x => x.id)]));
  const toDecide = P.all('decision').filter(d => pids.has(d.projectId) && ['Proposée', 'À confirmer'].includes(d.status));
  if (toDecide.length) sections.push({ t: '⚖ Décisions à faire valider', items: toDecide.map(d => `${d.title} — ${P.refLabel(d.projectId)}`), ids: toDecide.map(d => d.id) });
  // Point par projet
  projects.forEach(p => {
    const all = P.all('task').filter(t => pids.has(t.projectId) && (t.projectId === p.id || P.descendants(p.id).some(x => x.id === t.projectId)));
    const done = all.filter(t => P.isDone(t) && t.doneDate && P.daysBetween(t.doneDate, P.today()) <= 14);
    const doing = all.filter(t => P.taskCat(t) === 'doing');
    const blocked = all.filter(t => ['blocked', 'waiting'].includes(P.taskState(t)));
    const next = P.sortTasks(all.filter(t => P.taskState(t) === 'actionable' && P.taskCat(t) !== 'doing')).slice(0, 3);
    const items = [`Statut : ${p.status || '—'}${p.statusNote ? ' (' + p.statusNote + ')' : ''}`];
    if (done.length) items.push('Fait récemment : ' + done.map(t => t.title).join(' ; '));
    if (doing.length) items.push('En cours : ' + doing.map(t => t.title).join(' ; '));
    if (blocked.length) items.push('Bloqué / en attente : ' + blocked.map(t => t.title + (t.blockReason ? ' (' + t.blockReason + ')' : '')).join(' ; '));
    if (next.length) items.push('Prochaines étapes : ' + next.map(t => t.title).join(' ; '));
    if (p.openQuestions) items.push('Questions ouvertes : ' + p.openQuestions.replace(/\n+/g, ' '));
    sections.push({ t: '▣ ' + P.titleOf(p), items, pid: p.id });
  });
  // Dernière réunion avec les mêmes personnes
  const prev = P.all('meeting').filter(x => x.id !== m.id && x.date && m.date && x.date < m.date && P.arr(x.participants).some(isParticipant)).sort((a, b) => a.date < b.date ? 1 : -1)[0];
  if (prev && (prev.requests || prev.decisionsText || prev.openQuestions)) sections.push({ t: '↩ Lors de la dernière réunion (' + P.fmtDate(prev.date) + ')', items: [prev.requests && 'Demandes : ' + prev.requests.replace(/\n+/g, ' '), prev.decisionsText && 'Décisions : ' + prev.decisionsText.replace(/\n+/g, ' '), prev.openQuestions && 'Questions restées ouvertes : ' + prev.openQuestions.replace(/\n+/g, ' ')].filter(Boolean) });
  return sections;
};
P.meetingPrepHtml = m => {
  const s = P.meetingPrep(m);
  if (!s.length) return '<div class="empty">Ajoutez un ordre du jour, des participants ou des projets : la préparation se remplira automatiquement.</div>';
  return `<div class="prep">${s.map(x => `<div class="prep-s"><h5>${x.pid ? `<a href="#/project/${x.pid}">${e(x.t)}</a>` : e(x.t)}</h5>${x.md ? `<div class="md">${P.md(x.md)}</div>` : ''}${x.items ? `<ul>${x.items.map((it, i) => `<li>${x.ids ? `<a href="#" data-open="${x.ids[i]}">${e(it)}</a>` : e(it)}</li>`).join('')}</ul>` : ''}</div>`).join('')}</div>`;
};
P.meetingPrepText = m => {
  const head = `${m.title}\n${m.date ? P.fmtDateTime(m.date) : 'Date à définir'}${m.location ? ' · ' + m.location : ''}${P.arr(m.participants).length ? '\nParticipants : ' + P.arr(m.participants).join(', ') : ''}\n`;
  return head + P.meetingPrep(m).map(x => `\n${x.t.replace(/^[^\wÀ-ÿ]+\s*/, '').toUpperCase()}\n${x.md ? x.md : x.items.map(i => '- ' + i).join('\n')}`).join('\n');
};

/* ---------- Export calendrier (.ics) avec rappel natif ---------- */
const icsEsc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const fold = line => { const out = []; let cur = ''; for (const ch of line) { if (new TextEncoder().encode(cur + ch).length > 73) { out.push(cur); cur = ' ' + ch; } else cur += ch; } out.push(cur); return out.join('\r\n'); };
const icsDate = d => d.getFullYear() + P.pad(d.getMonth() + 1) + P.pad(d.getDate()) + 'T' + P.pad(d.getHours()) + P.pad(d.getMinutes()) + '00';
P.meetingIcs = (list, withPrep) => {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pilotage//Reunions//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  list.forEach(m => {
    const start = P.meetingStart(m); if (!start) return;
    const end = new Date(start.getTime() + (Number(m.duration) || 60) * 60000);
    const desc = withPrep ? P.meetingPrepText(m) : [m.objective && 'Sujet : ' + m.objective, m.agenda && 'Ordre du jour :\n' + m.agenda, 'Préparation complète : ouvrir Pilotage → Réunions.'].filter(Boolean).join('\n\n');
    L.push('BEGIN:VEVENT', 'UID:' + m.id + '@pilotage', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), 'DTSTART:' + icsDate(start), 'DTEND:' + icsDate(end), 'SUMMARY:' + icsEsc(m.title), 'DESCRIPTION:' + icsEsc(desc));
    if (m.location) L.push('LOCATION:' + icsEsc(m.location));
    const rem = P.reminderMinutes(m);
    if (rem) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc('Réunion : ' + m.title + (m.agenda ? ' — ' + m.agenda.split('\n')[0] : '')), 'TRIGGER:-PT' + rem + 'M', 'END:VALARM');
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc('Préparer : ' + m.title), 'TRIGGER:-P1D', 'END:VALARM');
    L.push('END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
};
P.exportIcs = (list, name) => {
  const m = P.openModal(`<div class="modal-h"><h3>Ajouter au calendrier</h3><button class="icon-btn" data-close>✕</button></div><div class="modal-b">
    <p>Un fichier <b>.ics</b> est créé ${list.length > 1 ? `pour ${list.length} réunions` : ''}. Ouvert sur le téléphone ou l'ordinateur, il ajoute la réunion à votre calendrier avec <b>deux rappels natifs</b> : la veille (« Préparer ») et ${list.length === 1 ? e(list[0].reminder || '30 min avant') : 'selon le rappel choisi'}. Les rappels fonctionnent même si Pilotage est fermé.</p>
    <label class="fld inline"><span>Inclure toute la préparation (projets, attentes, décisions) dans la description</span><label class="switch"><input type="checkbox" id="ics-full"><span></span></label></label>
    <p class="muted small">Par défaut, seuls le sujet et l'ordre du jour sont copiés. Votre calendrier peut être synchronisé dans le cloud (iCloud, Outlook) : n'y mettez le détail que si c'est autorisé.</p></div>
    <div class="modal-f"><span class="spacer"></span><button class="btn ghost" data-close>Annuler</button><button class="btn primary" data-go>Télécharger le .ics</button></div>`, { small: true });
  m.querySelectorAll('[data-close]').forEach(b => b.onclick = () => P.closeModal());
  m.querySelector('[data-go]').onclick = () => { const full = m.querySelector('#ics-full').checked; P.closeModal(); P.download(name || 'reunion.ics', P.meetingIcs(list, full), 'text/calendar;charset=utf-8'); P.toast('Ouvrez le fichier pour l\'ajouter au calendrier'); };
};

/* ---------- Écran Réunions ---------- */
P.meetingCard = m => {
  const d = P.meetingStart(m);
  const soon = d && (d - Date.now()) < 24 * 3600000 && (d - Date.now()) > -3600000;
  return `<div class="mcard ${soon ? 'soon' : ''} ${d ? '' : 'nodate'}">
    <div class="mc-date">${d ? `<b>${d.getDate()}</b><span>${e(d.toLocaleDateString('fr-FR', { month: 'short' }))}</span><span>${e(d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }))}</span>` : '<b>?</b><span>date</span>'}</div>
    <div class="mc-main" data-open="${m.id}"><div class="mc-t">${e(m.title)}</div>
      <div class="mc-meta"><span class="badge ${soon ? 'amber' : 'violet'}">${e(P.countdown(m))}</span>${P.arr(m.participants).map(p => `<span class="chip">${e(p)}</span>`).join(' ')}${m.location ? ` <span class="muted small">📍 ${e(m.location)}</span>` : ''}${P.reminderMinutes(m) && d ? ` <span class="muted small">🔔 ${e(m.reminder || '30 min avant')}</span>` : ''}</div>
      ${m.agenda || m.objective ? `<div class="mc-ag muted small">${e(String(m.agenda || m.objective).split('\n').slice(0, 2).join(' · ').slice(0, 160))}</div>` : ''}</div>
    <div class="mc-act"><button class="btn small primary" data-act="meeting-prep" data-id="${m.id}">Préparer</button><button class="btn small ghost" data-edit="${m.id}">✎ Modifier</button>${d ? `<button class="btn small ghost" data-act="meeting-ics" data-id="${m.id}" title="Ajouter au calendrier avec rappels">📅</button>` : ''}</div></div>`;
};
P.V.meetings = params => {
  const q = P.norm(params.get('q') || '');
  const all = P.all('meeting').filter(P.inWs).filter(m => !q || P.norm([m.title, m.agenda, m.notes, P.arr(m.participants).join(' ')].join(' ')).includes(q));
  const up = P.upcomingMeetings().filter(m => all.includes(m));
  const nodate = all.filter(m => !m.date);
  const past = all.filter(m => m.date && !up.includes(m)).sort((a, b) => a.date < b.date ? 1 : -1);
  return `<div class="page-h"><div><h1>Réunions</h1><p class="muted">Ordre du jour, préparation automatique et rappels dans votre calendrier.</p></div><div class="page-actions">${up.length ? `<button class="btn ghost" data-act="meeting-ics-all">📅 Toutes à venir → calendrier</button>` : ''}<button class="btn primary" data-new="meeting">+ Réunion</button></div></div>
    <div class="toolbar"><input type="search" class="filter" data-param="q" value="${e(params.get('q') || '')}" placeholder="Filtrer…"><span class="spacer"></span><button class="btn ghost small" data-act="csv" data-type="meeting">Export CSV</button></div>
    <h2 class="sec">À venir</h2>${up.length ? up.map(P.meetingCard).join('') : '<div class="empty">Aucune réunion à venir. Ajoutez-en une avec sa date et son ordre du jour pour recevoir un rappel.</div>'}
    ${nodate.length ? `<h2 class="sec">Date à définir</h2>${nodate.map(P.meetingCard).join('')}` : ''}
    ${past.length ? `<h2 class="sec">Passées</h2>${P.table('meeting', past)}` : ''}`;
};
P.openMeetingPrep = id => {
  const m = P.get(id); if (!m) return;
  const md = P.openModal(`<div class="modal-h"><div><div class="muted small">👥 Préparation de réunion · ${e(m.date ? P.fmtDateTime(m.date) : 'date à définir')}</div><h3>${e(m.title)}</h3></div><button class="icon-btn" data-close>✕</button></div>
    <div class="modal-b">${P.meetingPrepHtml(m)}<p class="muted small">Généré à partir de vos projets, tâches, attentes et décisions : uniquement des faits enregistrés.</p></div>
    <div class="modal-f"><button class="btn ghost" data-copy>Copier</button>${m.date ? `<button class="btn ghost" data-act="meeting-ics" data-id="${m.id}">📅 Calendrier</button>` : ''}<span class="spacer"></span><button class="btn ghost" data-edit="${m.id}">✎ Modifier</button><button class="btn primary" data-close>Fermer</button></div>`, { wide: true });
  md.querySelectorAll('[data-close]').forEach(b => b.onclick = () => P.closeModal());
  md.querySelector('[data-copy]').onclick = () => { const t = P.meetingPrepText(m); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => P.toast('Préparation copiée'), () => P.toast('Copie impossible', 'err')); };
};

/* ---------- Rappels pendant que l'application est ouverte ---------- */
P.notified = new Set();
P.checkMeetingReminders = () => {
  if (!P.S.ready || !P.S.settings.automations.meetingReminder) return;
  const now = Date.now();
  P.all('meeting').forEach(m => {
    const d = P.meetingStart(m); const rem = P.reminderMinutes(m); if (!d || !rem) return;
    const at = d.getTime() - rem * 60000; const key = m.id + '@' + at;
    if (now >= at && now < d.getTime() && !P.notified.has(key)) {
      P.notified.add(key);
      const body = (m.agenda || m.objective || 'Ouvrez Pilotage pour la préparation').split('\n')[0].slice(0, 140);
      P.toast('🔔 ' + m.title + ' — ' + P.countdown(m));
      try { if ('Notification' in window && Notification.permission === 'granted') { const n = new Notification('Réunion : ' + m.title, { body: P.countdown(m) + ' · ' + body, icon: 'icons/icon-192.png', tag: key }); n.onclick = () => { window.focus(); P.openMeetingPrep(m.id); }; } } catch (_) {}
    }
  });
};
setInterval(P.checkMeetingReminders, 30000);
})();
