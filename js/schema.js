/* =========================================================================
   Pilotage — modèle de données et paramètres configurables
   Tout ce qui est « liste » (statuts, priorités, types…) est modifiable dans
   Paramètres : rien n'est codé en dur dans les écrans.
   ========================================================================= */
'use strict';

/* Catégories internes : elles permettent au tableau de bord de comprendre un
   statut personnalisé. Chaque statut est rattaché à une catégorie. */
P.PROJECT_CATS = {
  idea: 'Idée / cadrage', todo: 'À commencer', active: 'Actif', waiting: 'En attente',
  blocked: 'Bloqué', validation: 'En validation', delivered: 'Réalisé (suite à donner)',
  run: 'En production / maintenance', done: 'Terminé', archived: 'Archivé', abandoned: 'Abandonné'
};
P.TASK_CATS = { todo: 'À faire', doing: 'En cours', waiting: 'En attente', blocked: 'Bloquée', done: 'Terminée' };

P.DEFAULT_SETTINGS = {
  projectStatuses: [
    ['Idée', 'idea'], ['À cadrer', 'idea'], ['À commencer', 'todo'], ['En cours', 'active'], ['En pause', 'waiting'],
    ['Bloqué', 'blocked'], ['En attente de données', 'waiting'], ['En attente d\'accès', 'waiting'], ['En attente de retour', 'waiting'],
    ['En validation', 'validation'], ['Réalisé techniquement', 'delivered'], ['À industrialiser', 'delivered'],
    ['En production', 'run'], ['En maintenance', 'run'], ['Terminé', 'done'], ['Archivé', 'archived'], ['Abandonné', 'abandoned']
  ].map(([name, cat]) => ({ name, cat })),
  taskStatuses: [
    ['À faire', 'todo'], ['À planifier', 'todo'], ['À confirmer', 'todo'], ['En cours', 'doing'], ['En attente', 'waiting'],
    ['Bloquée', 'blocked'], ['Terminée', 'done'], ['Abandonnée', 'done']
  ].map(([name, cat]) => ({ name, cat })),
  priorities: [
    { name: 'P0', cat: 'Urgence exceptionnelle' }, { name: 'P1', cat: 'Priorité immédiate' }, { name: 'P2', cat: 'Priorité importante' },
    { name: 'P3', cat: 'À planifier' }, { name: 'P4', cat: 'Amélioration non urgente' }, { name: 'Non définie', cat: 'Arbitrage nécessaire' }
  ],
  taskTypes: ['Analyse', 'Développement', 'Contrôle qualité', 'Reporting', 'Réunion', 'Communication', 'Documentation', 'Validation', 'Publication', 'Industrialisation', 'Maintenance', 'Apprentissage', 'Portfolio'],
  projectLevels: ['Programme', 'Projet', 'Sous-projet'],
  confidentiality: ['Public', 'Personnel', 'Interne', 'Confidentiel'],
  portfolioStatuses: ['Non évalué', 'Valorisation possible', 'À anonymiser', 'À rédiger', 'En validation', 'Prêt', 'Publié', 'Confidentiel'],
  permissionStatuses: ['Non établie', 'À demander', 'Autorisée', 'Autorisée sous conditions', 'Refusée'],
  decisionStatuses: ['Proposée', 'À confirmer', 'Validée', 'Rejetée', 'Remplacée'],
  followupStatuses: [{ name: 'En attente', cat: 'open' }, { name: 'Relancée', cat: 'open' }, { name: 'Résolue', cat: 'closed' }, { name: 'Abandonnée', cat: 'closed' }],
  sourceTypes: ['Table Databricks', 'Vue Databricks', 'Fichier Excel', 'Fichier CSV', 'Fichier GeoJSON', 'API', 'Rapport Power BI', 'Base externe', 'Autre'],
  sourceLevels: ['Bronze', 'Silver', 'Gold', 'Hors Medallion', 'À confirmer'],
  resourceTypes: ['Notebook Databricks', 'Rapport Power BI', 'Requête SQL', 'Script Python', 'Mesure DAX', 'Requête Power Query', 'Table produite', 'Fichier GeoJSON', 'Ticket DevOps', 'Documentation', 'Fichier Excel', 'Livrable', 'Autre'],
  resourceStatuses: ['Expérimentale', 'Testée', 'Fonctionnelle', 'Validée', 'En production', 'Archivée', 'À confirmer'],
  testStatuses: [{ name: 'Réussi', cat: 'ok' }, { name: 'Échoué', cat: 'ko' }, { name: 'Partiel', cat: 'partial' }, { name: 'Non concluant', cat: 'partial' }, { name: 'À refaire', cat: 'partial' }],
  issueStatuses: ['Résolu', 'Contourné', 'Non résolu', 'À documenter'],
  skillLevels: ['À autoévaluer', 'Notions', 'Débutant', 'Intermédiaire', 'Autonome', 'Avancé', 'Expert'],
  learningStatuses: ['À étudier', 'En cours', 'Compris', 'À revoir'],
  certStatuses: ['Objectif', 'En préparation', 'Examen planifié', 'Réussie', 'Reportée', 'Abandonnée'],
  meetingKinds: ['Daily', 'Cadrage', 'Échange technique', 'Validation', 'Point manager', 'Cours / école', 'Autre'],
  userName: '',
  inactivityDays: 14,
  backupReminderDays: 7,
  theme: 'auto',
  automations: { inactive: true, overdue: true, followupReminder: true, backup: true, portfolioAfterClose: true }
};
P.mergeSettings = s => {
  const d = JSON.parse(JSON.stringify(P.DEFAULT_SETTINGS));
  if (!s) return d;
  const out = Object.assign(d, s);
  out.automations = Object.assign({}, P.DEFAULT_SETTINGS.automations, s.automations || {});
  return out;
};
/** Renvoie les noms d'une liste de paramètres (liste simple ou liste d'objets {name,cat}). */
P.listNames = key => (P.S.settings[key] || []).map(x => typeof x === 'string' ? x : x.name);
P.catOf = (key, name) => { const it = (P.S.settings[key] || []).find(x => (typeof x === 'string' ? x : x.name) === name); return it && typeof it === 'object' ? it.cat : null; };
P.prioRank = p => { const n = P.listNames('priorities'); const i = n.indexOf(p); return i < 0 ? n.length : (p === 'Non définie' ? n.length - 0.5 : i); };

/* ---------- Définition des entités ---------- */
const G = (g, fields) => fields.map(f => Object.assign({ g }, f));
P.ENT = {
  workspace: {
    label: 'Espace', plural: 'Espaces', icon: '◧',
    fields: [
      { k: 'name', l: 'Nom', t: 'text', req: true },
      { k: 'icon', l: 'Icône (emoji)', t: 'text', ph: '🚌' },
      { k: 'color', l: 'Couleur', t: 'color' },
      { k: 'kind', l: 'Nature', t: 'select', opts: ['Professionnel', 'École', 'Apprentissage', 'Personnel', 'Autre'] },
      { k: 'confidentiality', l: 'Confidentialité par défaut', t: 'list', list: 'confidentiality' },
      { k: 'description', l: 'Description', t: 'textarea' },
      { k: 'order', l: 'Ordre d\'affichage', t: 'number' },
      { k: 'active', l: 'Espace actif', t: 'bool', def: true },
      { k: 'archived', l: 'Espace archivé', t: 'bool' }
    ],
    cols: ['icon', 'name', 'kind', 'confidentiality', 'active', 'archived'],
    title: r => (r.icon ? r.icon + ' ' : '') + (r.name || 'Espace')
  },

  project: {
    label: 'Projet', plural: 'Projets', icon: '▣',
    fields: [
      ...G('Général', [
        { k: 'name', l: 'Nom du projet', t: 'text', req: true, quick: true },
        { k: 'code', l: 'Identifiant', t: 'text', ph: 'PRJ-2026-013', quick: true },
        { k: 'workspaceId', l: 'Espace', t: 'ref', ref: 'workspace', quick: true },
        { k: 'level', l: 'Niveau', t: 'list', list: 'projectLevels', def: 'Projet', quick: true },
        { k: 'parentId', l: 'Programme / projet parent', t: 'ref', ref: 'project', quick: true },
        { k: 'status', l: 'Statut', t: 'list', list: 'projectStatuses', def: 'À cadrer', quick: true },
        { k: 'statusNote', l: 'Précision sur le statut', t: 'text', ph: 'ex. réalisé techniquement, arbitrage métier restant' },
        { k: 'priority', l: 'Priorité', t: 'list', list: 'priorities', def: 'Non définie', quick: true },
        { k: 'priorityConfirmed', l: 'Priorité confirmée par le manager', t: 'bool' },
        { k: 'description', l: 'Description / objectif', t: 'textarea', quick: true },
        { k: 'domain', l: 'Domaine', t: 'text', more: true },
        { k: 'requester', l: 'Demandeur', t: 'people', more: true },
        { k: 'owner', l: 'Responsable', t: 'people', def: 'Moi', more: true },
        { k: 'contacts', l: 'Interlocuteurs', t: 'peoples', more: true },
        { k: 'technologies', l: 'Technologies', t: 'tags', more: true },
        { k: 'tags', l: 'Tags', t: 'tags', more: true },
        { k: 'confidentiality', l: 'Confidentialité', t: 'list', list: 'confidentiality', more: true },
        { k: 'launchDate', l: 'Date de lancement', t: 'date', more: true },
        { k: 'dueDate', l: 'Échéance', t: 'date', more: true },
        { k: 'closedDate', l: 'Date de clôture', t: 'date', more: true },
        { k: 'abandonReason', l: 'Justification (abandon / pause)', t: 'textarea', more: true },
        { k: 'portfolioStatus', l: 'Statut portfolio', t: 'list', list: 'portfolioStatuses', def: 'Non évalué', more: true },
        { k: 'color', l: 'Couleur du projet (facultatif)', t: 'color', more: true }
      ]),
      ...G('Besoin métier', [
        { k: 'context', l: 'Contexte', t: 'textarea' },
        { k: 'problem', l: 'Problématique', t: 'textarea' },
        { k: 'initialRequest', l: 'Demande initiale', t: 'textarea' },
        { k: 'originalQuote', l: 'Formulation originale (message, extrait de CR — si autorisé)', t: 'textarea' },
        { k: 'objective', l: 'Objectif / résultat attendu', t: 'textarea' },
        { k: 'targetUsers', l: 'Utilisateurs cibles', t: 'textarea' },
        { k: 'scope', l: 'Périmètre', t: 'textarea' },
        { k: 'outOfScope', l: 'Hors périmètre', t: 'textarea' },
        { k: 'constraints', l: 'Contraintes', t: 'textarea' },
        { k: 'successCriteria', l: 'Critères de réussite', t: 'textarea' },
        { k: 'openQuestions', l: 'Questions ouvertes', t: 'textarea' }
      ]),
      ...G('Documentation', [
        { k: 'achievements', l: 'Réalisations', t: 'md' },
        { k: 'rules', l: 'Règles métier connues', t: 'md' },
        { k: 'architecture', l: 'Architecture technique', t: 'md' },
        { k: 'documentation', l: 'Documentation détaillée', t: 'md' },
        { k: 'uncertain', l: 'Informations incertaines (à confirmer)', t: 'md' }
      ])
    ],
    cols: ['code', 'name', 'workspaceId', 'status', 'priority'],
    title: r => (r.code ? r.code + ' · ' : '') + (r.name || 'Projet'),
    beforeSave: (r, before) => {
      const cat = P.catOf('projectStatuses', r.status);
      if ((cat === 'done' || cat === 'abandoned') && (!before || before.status !== r.status) && !r.closedDate) r.closedDate = P.today();
    }
  },

  task: {
    label: 'Tâche', plural: 'Tâches', icon: '☐', numbered: true,
    fields: [
      { k: 'title', l: 'Titre (action concrète)', t: 'text', req: true, quick: true },
      { k: 'projectId', l: 'Projet', t: 'ref', ref: 'project', quick: true },
      { k: 'status', l: 'Statut', t: 'list', list: 'taskStatuses', def: 'À faire', quick: true },
      { k: 'priority', l: 'Priorité', t: 'list', list: 'priorities', def: 'Non définie', quick: true },
      { k: 'plannedFor', l: 'Prévue pour le', t: 'date', quick: true },
      { k: 'dueDate', l: 'Échéance', t: 'date', quick: true },
      { k: 'kind', l: 'Type', t: 'list', list: 'taskTypes' },
      { k: 'parentTaskId', l: 'Tâche parente (sous-tâche de)', t: 'ref', ref: 'task' },
      { k: 'dependsOn', l: 'Dépend de (tâches préalables)', t: 'refs', ref: 'task' },
      { k: 'blockReason', l: 'Raison du blocage', t: 'text' },
      { k: 'contact', l: 'Interlocuteur', t: 'people' },
      { k: 'priorityConfirmed', l: 'Priorité confirmée par le manager', t: 'bool' },
      { k: 'description', l: 'Description', t: 'textarea' },
      { k: 'successCriteria', l: 'Critère de réussite', t: 'textarea', more: true },
      { k: 'result', l: 'Résultat obtenu', t: 'textarea', more: true },
      { k: 'startDate', l: 'Date de début', t: 'date', more: true },
      { k: 'doneDate', l: 'Date de réalisation', t: 'date', more: true },
      { k: 'estimate', l: 'Estimation', t: 'text', ph: 'ex. 2 h', more: true },
      { k: 'actual', l: 'Temps réel', t: 'text', more: true },
      { k: 'attachments', l: 'Pièces jointes / références', t: 'textarea', more: true },
      { k: 'tags', l: 'Tags', t: 'tags', more: true },
      { k: 'meetingId', l: 'Issue de la réunion', t: 'ref', ref: 'meeting', more: true },
      { k: 'decisionId', l: 'Liée à la décision', t: 'ref', ref: 'decision', more: true },
      { k: 'recurrence', l: 'Récurrence', t: 'select', opts: ['', 'Quotidienne', 'Hebdomadaire', 'Mensuelle'], more: true }
    ],
    cols: ['num', 'title', 'projectId', 'status', 'priority', 'dueDate'],
    title: r => r.title || 'Tâche',
    beforeSave: (r, before) => {
      const cat = P.catOf('taskStatuses', r.status);
      if (cat === 'done' && (!before || P.catOf('taskStatuses', before.status) !== 'done') && !r.doneDate) r.doneDate = P.today();
      if (cat === 'doing' && !r.startDate) r.startDate = P.today();
    }
  },

  followup: {
    label: 'Attente', plural: 'En attente de', icon: '⏳',
    fields: [
      { k: 'person', l: 'Personne concernée', t: 'people', req: true, quick: true },
      { k: 'expected', l: 'Retour attendu', t: 'text', req: true, quick: true },
      { k: 'projectId', l: 'Projet', t: 'ref', ref: 'project', quick: true },
      { k: 'status', l: 'Statut', t: 'list', list: 'followupStatuses', def: 'En attente', quick: true },
      { k: 'request', l: 'Demande envoyée', t: 'textarea' },
      { k: 'requestDate', l: 'Date de la demande', t: 'date' },
      { k: 'reminderDate', l: 'Prochaine relance prévue', t: 'date' },
      { k: 'reminders', l: 'Historique des relances', t: 'rows', cols: [{ k: 'date', l: 'Date', t: 'date' }, { k: 'note', l: 'Note' }] },
      { k: 'impactTasks', l: 'Tâches bloquées par cette attente', t: 'refs', ref: 'task' },
      { k: 'answer', l: 'Réponse obtenue', t: 'textarea' },
      { k: 'answerDate', l: 'Date de la réponse', t: 'date' },
      { k: 'meetingId', l: 'Issue de la réunion', t: 'ref', ref: 'meeting', more: true }
    ],
    cols: ['person', 'expected', 'projectId', 'requestDate', 'status'],
    title: r => (r.person ? r.person + ' — ' : '') + (r.expected || 'Retour attendu'),
    beforeSave: (r, before) => {
      if (P.catOf('followupStatuses', r.status) === 'closed' && (!before || before.status !== r.status) && !r.answerDate) r.answerDate = P.today();
    }
  },

  meeting: {
    label: 'Réunion', plural: 'Réunions', icon: '👥',
    fields: [
      { k: 'title', l: 'Titre', t: 'text', req: true, quick: true },
      { k: 'date', l: 'Date et heure', t: 'datetime', quick: true },
      { k: 'kind', l: 'Type', t: 'list', list: 'meetingKinds', quick: true },
      { k: 'participants', l: 'Participants', t: 'peoples', quick: true },
      { k: 'projectIds', l: 'Projets concernés', t: 'refs', ref: 'project', quick: true },
      { k: 'objective', l: 'Objectif', t: 'textarea' },
      { k: 'prep', l: 'Préparation (points à aborder)', t: 'md' },
      { k: 'notes', l: 'Notes / compte rendu', t: 'md' },
      { k: 'requests', l: 'Demandes formulées', t: 'textarea' },
      { k: 'decisionsText', l: 'Décisions prises (notes libres)', t: 'textarea' },
      { k: 'openQuestions', l: 'Questions ouvertes', t: 'textarea' },
      { k: 'nextMeeting', l: 'Prochaine réunion', t: 'datetime', more: true }
    ],
    cols: ['date', 'title', 'participants', 'projectIds'],
    title: r => r.title || 'Réunion'
  },

  decision: {
    label: 'Décision', plural: 'Décisions métier', icon: '⚖',
    fields: [
      { k: 'title', l: 'Intitulé court', t: 'text', req: true, quick: true },
      { k: 'projectId', l: 'Projet', t: 'ref', ref: 'project', quick: true },
      { k: 'status', l: 'Statut', t: 'list', list: 'decisionStatuses', def: 'Proposée', quick: true },
      { k: 'decision', l: 'Décision / règle', t: 'textarea', quick: true },
      { k: 'application', l: 'Champ d\'application', t: 'textarea' },
      { k: 'exception', l: 'Exception', t: 'textarea' },
      { k: 'validatedBy', l: 'Validée par', t: 'people' },
      { k: 'date', l: 'Date de la décision', t: 'date' },
      { k: 'justification', l: 'Justification', t: 'textarea' },
      { k: 'impact', l: 'Impact', t: 'textarea' },
      { k: 'meetingId', l: 'Prise lors de la réunion', t: 'ref', ref: 'meeting', more: true },
      { k: 'replacedBy', l: 'Remplacée par', t: 'ref', ref: 'decision', more: true },
      { k: 'tags', l: 'Tags', t: 'tags', more: true }
    ],
    cols: ['title', 'projectId', 'status', 'validatedBy', 'date'],
    title: r => r.title || 'Décision'
  },

  journal: {
    label: 'Entrée de journal', plural: 'Journal de travail', icon: '✎',
    fields: [
      { k: 'date', l: 'Date', t: 'date', def: () => P.today(), quick: true },
      { k: 'done', l: 'Travail réalisé', t: 'textarea', req: true, quick: true },
      { k: 'projectId', l: 'Projet', t: 'ref', ref: 'project', quick: true },
      { k: 'result', l: 'Résultat', t: 'textarea' },
      { k: 'difficulty', l: 'Difficulté', t: 'textarea' },
      { k: 'blocker', l: 'Blocage', t: 'text' },
      { k: 'next', l: 'Prochaine action', t: 'text' },
      { k: 'skill', l: 'Compétence mobilisée', t: 'text' },
      { k: 'duration', l: 'Temps passé', t: 'text', more: true },
      { k: 'taskId', l: 'Tâche liée', t: 'ref', ref: 'task', more: true }
    ],
    cols: ['date', 'done', 'projectId', 'next'],
    title: r => (r.date ? P.fmtDate(r.date) + ' — ' : '') + String(r.done || 'Note').split('\n')[0].slice(0, 80)
  },

  source: {
    label: 'Source de données', plural: 'Sources de données', icon: '⛁',
    fields: [
      { k: 'name', l: 'Nom de la source', t: 'text', req: true, quick: true },
      { k: 'kind', l: 'Type', t: 'list', list: 'sourceTypes', quick: true },
      { k: 'catalog', l: 'Catalogue', t: 'text', quick: true },
      { k: 'schema', l: 'Schéma', t: 'text', quick: true },
      { k: 'table', l: 'Table / fichier', t: 'text', quick: true },
      { k: 'projectIds', l: 'Projets utilisant cette source', t: 'refs', ref: 'project', quick: true },
      { k: 'level', l: 'Niveau Medallion', t: 'list', list: 'sourceLevels' },
      { k: 'granularity', l: 'Granularité (que représente une ligne ?)', t: 'text' },
      { k: 'businessKey', l: 'Clé métier', t: 'text' },
      { k: 'importantColumns', l: 'Colonnes importantes', t: 'textarea' },
      { k: 'frequency', l: 'Fréquence d\'actualisation', t: 'text' },
      { k: 'owner', l: 'Responsable', t: 'people' },
      { k: 'access', l: 'Accès', t: 'select', opts: ['', 'Disponible', 'Non disponible', 'À demander', 'À confirmer'] },
      { k: 'quality', l: 'Qualité connue / contrôles', t: 'textarea' },
      { k: 'limits', l: 'Limites', t: 'textarea' },
      { k: 'lastChecked', l: 'Dernière vérification', t: 'date' },
      { k: 'columns', l: 'Dictionnaire de données', t: 'rows', cols: [{ k: 'col', l: 'Colonne' }, { k: 'dtype', l: 'Type' }, { k: 'meaning', l: 'Signification' }, { k: 'rule', l: 'Règle métier' }, { k: 'notes', l: 'Particularités' }] },
      { k: 'notes', l: 'Notes', t: 'md', more: true }
    ],
    cols: ['name', 'kind', 'catalog', 'schema', 'table', 'access'],
    title: r => r.name || 'Source'
  },

  step: {
    label: 'Étape technique', plural: 'Étapes techniques', icon: '⚙',
    fields: [
      { k: 'name', l: 'Nom de l\'étape', t: 'text', req: true, quick: true },
      { k: 'projectId', l: 'Projet', t: 'ref', ref: 'project', quick: true },
      { k: 'order', l: 'Ordre', t: 'number', quick: true },
      { k: 'objective', l: 'Objectif (pourquoi cette étape)', t: 'textarea', quick: true },
      { k: 'inputs', l: 'Entrées', t: 'textarea' },
      { k: 'inGranularity', l: 'Granularité d\'entrée', t: 'text' },
      { k: 'processing', l: 'Traitement effectué', t: 'md' },
      { k: 'justification', l: 'Justification de la méthode', t: 'textarea' },
      { k: 'outputs', l: 'Sorties', t: 'textarea' },
      { k: 'outGranularity', l: 'Granularité de sortie', t: 'text' },
      { k: 'controls', l: 'Contrôles', t: 'textarea' },
      { k: 'results', l: 'Résultats (volumes, observations)', t: 'textarea' },
      { k: 'difficulties', l: 'Difficultés', t: 'textarea' },
      { k: 'alternatives', l: 'Alternatives envisagées', t: 'textarea' },
      { k: 'codeRef', l: 'Code ou référence (notebook, cellule, requête)', t: 'textarea' },
      { k: 'date', l: 'Date de réalisation', t: 'date' }
    ],
    cols: ['order', 'name', 'projectId', 'date'],
    title: r => r.name || 'Étape'
  },

  resource: {
    label: 'Ressource / code', plural: 'Code et ressources', icon: '</>',
    fields: [
      { k: 'name', l: 'Nom', t: 'text', req: true, quick: true },
      { k: 'kind', l: 'Type', t: 'list', list: 'resourceTypes', quick: true },
      { k: 'projectIds', l: 'Projets', t: 'refs', ref: 'project', quick: true },
      { k: 'status', l: 'Statut', t: 'list', list: 'resourceStatuses', quick: true },
      { k: 'isProduction', l: 'Version réellement utilisée en production / retenue', t: 'bool' },
      { k: 'reference', l: 'Référence (chemin, lien, n° de ticket)', t: 'text' },
      { k: 'version', l: 'Version actuelle', t: 'text' },
      { k: 'description', l: 'Description', t: 'textarea' },
      { k: 'lastModified', l: 'Dernière modification', t: 'date' },
      { k: 'versions', l: 'Historique des versions', t: 'rows', cols: [{ k: 'version', l: 'Version' }, { k: 'description', l: 'Description' }, { k: 'status', l: 'Statut' }, { k: 'date', l: 'Date', t: 'date' }] },
      { k: 'snippet', l: 'Extrait autorisé (code)', t: 'md', more: true },
      { k: 'tags', l: 'Tags', t: 'tags', more: true }
    ],
    cols: ['name', 'kind', 'projectIds', 'version', 'status'],
    title: r => r.name || 'Ressource'
  },

  test: {
    label: 'Test', plural: 'Historique des tests', icon: '🧪',
    fields: [
      { k: 'title', l: 'Test', t: 'text', req: true, quick: true },
      { k: 'projectId', l: 'Projet', t: 'ref', ref: 'project', quick: true },
      { k: 'status', l: 'Statut', t: 'list', list: 'testStatuses', quick: true },
      { k: 'date', l: 'Date du test', t: 'date', quick: true },
      { k: 'hypothesis', l: 'Hypothèse (ce que je cherche à vérifier)', t: 'textarea' },
      { k: 'config', l: 'Configuration', t: 'textarea' },
      { k: 'data', l: 'Données utilisées', t: 'textarea' },
      { k: 'method', l: 'Méthode', t: 'textarea' },
      { k: 'expected', l: 'Résultat attendu', t: 'textarea' },
      { k: 'observed', l: 'Résultat observé', t: 'textarea' },
      { k: 'conclusion', l: 'Conclusion (ce que le test démontre)', t: 'textarea' },
      { k: 'limits', l: 'Limites (ce qu\'il ne démontre pas)', t: 'textarea' },
      { k: 'evidence', l: 'Capture / preuve (référence)', t: 'text' },
      { k: 'next', l: 'Prochaine étape', t: 'text' }
    ],
    cols: ['date', 'title', 'projectId', 'status'],
    title: r => r.title || 'Test'
  },

  issue: {
    label: 'Erreur / problème', plural: 'Erreurs et solutions', icon: '⚠',
    fields: [
      { k: 'title', l: 'Erreur ou problème', t: 'text', req: true, quick: true },
      { k: 'technology', l: 'Technologies', t: 'tags', quick: true },
      { k: 'status', l: 'Statut', t: 'list', list: 'issueStatuses', quick: true },
      { k: 'projectId', l: 'Projet où elle est apparue', t: 'ref', ref: 'project' },
      { k: 'symptoms', l: 'Symptômes / message', t: 'textarea' },
      { k: 'cause', l: 'Cause identifiée', t: 'textarea' },
      { k: 'resolution', l: 'Résolution', t: 'md' },
      { k: 'tags', l: 'Tags', t: 'tags', more: true }
    ],
    cols: ['title', 'technology', 'status', 'projectId'],
    title: r => r.title || 'Erreur'
  },

  skill: {
    label: 'Compétence', plural: 'Compétences', icon: '★',
    fields: [
      { k: 'name', l: 'Compétence', t: 'text', req: true, quick: true },
      { k: 'category', l: 'Catégorie', t: 'text', quick: true },
      { k: 'level', l: 'Niveau actuel (autoévaluation)', t: 'list', list: 'skillLevels', def: 'À autoévaluer', quick: true },
      { k: 'target', l: 'Objectif', t: 'text', quick: true },
      { k: 'evidence', l: 'Preuves concrètes', t: 'rows', cols: [{ k: 'project', l: 'Projet' }, { k: 'what', l: 'Réalisation' }, { k: 'date', l: 'Date', t: 'date' }] },
      { k: 'levelHistory', l: 'Historique des autoévaluations', t: 'rows', cols: [{ k: 'date', l: 'Date', t: 'date' }, { k: 'level', l: 'Niveau' }, { k: 'note', l: 'Commentaire' }], more: true },
      { k: 'notes', l: 'Notes', t: 'md', more: true }
    ],
    cols: ['name', 'category', 'level', 'target'],
    title: r => r.name || 'Compétence'
  },

  learning: {
    label: 'Fiche d\'apprentissage', plural: 'Apprentissages', icon: '🎓',
    fields: [
      { k: 'subject', l: 'Sujet', t: 'text', req: true, quick: true },
      { k: 'difficulty', l: 'Difficulté identifiée', t: 'textarea', quick: true },
      { k: 'status', l: 'Statut', t: 'list', list: 'learningStatuses', def: 'À étudier', quick: true },
      { k: 'domain', l: 'Domaine', t: 'text', quick: true },
      { k: 'notes', l: 'Notes personnelles', t: 'md' },
      { k: 'examples', l: 'Exemples', t: 'md' },
      { k: 'exercises', l: 'Exercices', t: 'md' },
      { k: 'skillId', l: 'Compétence liée', t: 'ref', ref: 'skill', more: true }
    ],
    cols: ['subject', 'domain', 'status'],
    title: r => r.subject || 'Apprentissage'
  },

  certification: {
    label: 'Certification', plural: 'Certifications', icon: '🏅',
    fields: [
      { k: 'name', l: 'Certification', t: 'text', req: true, quick: true },
      { k: 'domain', l: 'Domaine', t: 'text', quick: true },
      { k: 'status', l: 'Statut', t: 'list', list: 'certStatuses', def: 'Objectif', quick: true },
      { k: 'examDate', l: 'Date d\'examen', t: 'date', quick: true },
      { k: 'program', l: 'Programme', t: 'md' },
      { k: 'resources', l: 'Ressources', t: 'md' },
      { k: 'chapters', l: 'Chapitres', t: 'rows', cols: [{ k: 'chapter', l: 'Chapitre' }, { k: 'status', l: 'Statut' }, { k: 'notes', l: 'Notes' }] },
      { k: 'mocks', l: 'Examens blancs', t: 'rows', cols: [{ k: 'date', l: 'Date', t: 'date' }, { k: 'score', l: 'Score' }, { k: 'notes', l: 'Notes' }] },
      { k: 'notes', l: 'Notes', t: 'md', more: true }
    ],
    cols: ['name', 'domain', 'status', 'examDate'],
    title: r => r.name || 'Certification'
  },

  portfolio: {
    label: 'Fiche portfolio', plural: 'Portfolio', icon: '◈',
    fields: [
      ...G('Fiche', [
        { k: 'publicTitle', l: 'Titre public (anonymisé)', t: 'text', req: true, quick: true },
        { k: 'projectId', l: 'Projet interne lié', t: 'ref', ref: 'project', quick: true },
        { k: 'status', l: 'Statut portfolio', t: 'list', list: 'portfolioStatuses', def: 'Non évalué', quick: true },
        { k: 'context', l: 'Contexte (version publique)', t: 'textarea' },
        { k: 'problem', l: 'Problématique', t: 'textarea' },
        { k: 'role', l: 'Mon rôle', t: 'textarea' },
        { k: 'technologies', l: 'Technologies', t: 'tags' },
        { k: 'architecture', l: 'Architecture simplifiée', t: 'md' },
        { k: 'difficulties', l: 'Difficultés', t: 'textarea' },
        { k: 'solution', l: 'Solution', t: 'textarea' },
        { k: 'results', l: 'Résultats communicables', t: 'textarea' },
        { k: 'skills', l: 'Compétences démontrées', t: 'textarea' },
        { k: 'captures', l: 'Captures anonymisées (références)', t: 'textarea' },
        { k: 'publicCode', l: 'Code public (exemples autorisés ou recréés)', t: 'textarea' },
        { k: 'cvText', l: 'Formulation CV (à valider avant usage)', t: 'textarea' }
      ]),
      ...G('Confidentialité et autorisations', [
        { k: 'permCompany', l: 'Citer l\'entreprise', t: 'list', list: 'permissionStatuses', def: 'Non établie' },
        { k: 'permCaptures', l: 'Captures', t: 'list', list: 'permissionStatuses', def: 'Non établie' },
        { k: 'permData', l: 'Données', t: 'list', list: 'permissionStatuses', def: 'Non établie' },
        { k: 'permResults', l: 'Résultats / volumes', t: 'list', list: 'permissionStatuses', def: 'Non établie' },
        { k: 'permCode', l: 'Code', t: 'list', list: 'permissionStatuses', def: 'Non établie' },
        { k: 'anonymization', l: 'Règles d\'anonymisation (interne → public)', t: 'rows', cols: [{ k: 'info', l: 'Information' }, { k: 'internal', l: 'Version interne' }, { k: 'public', l: 'Version publique' }] },
        { k: 'restrictions', l: 'Restrictions', t: 'textarea' },
        { k: 'publication', l: 'Publication (date et support)', t: 'text' }
      ])
    ],
    cols: ['publicTitle', 'projectId', 'status', 'permCode'],
    title: r => r.publicTitle || 'Fiche portfolio'
  },

  inbox: {
    label: 'Demande à traiter', plural: 'Boîte de réception', icon: '✉',
    fields: [
      { k: 'text', l: 'Demande / idée / information', t: 'textarea', req: true, quick: true },
      { k: 'origin', l: 'Origine (réunion, Teams, mail…)', t: 'text', quick: true },
      { k: 'status', l: 'Statut', t: 'select', opts: ['À traiter', 'Traité', 'Classé sans suite'], def: 'À traiter', quick: true },
      { k: 'convertedTo', l: 'Transformé en', t: 'ref', ref: '*', more: true }
    ],
    cols: ['createdAt', 'text', 'origin', 'status'],
    title: r => String(r.text || 'Demande').split('\n')[0].slice(0, 90)
  },

  template: {
    label: 'Modèle de projet', plural: 'Modèles', icon: '⧉',
    fields: [
      { k: 'name', l: 'Nom du modèle', t: 'text', req: true, quick: true },
      { k: 'description', l: 'Usage', t: 'textarea', quick: true },
      { k: 'phases', l: 'Phases et tâches proposées', t: 'rows', cols: [{ k: 'phase', l: 'Phase' }, { k: 'task', l: 'Tâche' }, { k: 'ttype', l: 'Type' }] }
    ],
    cols: ['name', 'description'],
    title: r => r.name || 'Modèle'
  }
};
P.fieldOf = (type, k) => (P.ENT[type].fields || []).find(f => f.k === k);

/* ---------- Règles métier de l'application ---------- */
P.taskCat = t => P.catOf('taskStatuses', t.status) || 'todo';
P.isDone = t => P.taskCat(t) === 'done';
P.openDeps = t => P.arr(t.dependsOn).map(P.get).filter(d => d && !P.isDone(d));
P.openFollowupsFor = t => P.all('followup').filter(f => P.catOf('followupStatuses', f.status) !== 'closed' && P.arr(f.impactTasks).includes(t.id));
/** Une tâche est réalisable si elle n'est ni terminée, ni bloquée, ni en attente, et si ses dépendances sont terminées. */
P.taskState = t => {
  const cat = P.taskCat(t);
  if (cat === 'done') return 'done';
  if (cat === 'blocked') return 'blocked';
  if (cat === 'waiting' || P.openFollowupsFor(t).length) return 'waiting';
  if (P.openDeps(t).length) return 'dependent';
  return 'actionable';
};
P.projCat = p => P.catOf('projectStatuses', p.status) || 'idea';
P.isClosedProject = p => ['done', 'archived', 'abandoned'].includes(P.projCat(p));
P.followupOpen = f => P.catOf('followupStatuses', f.status) !== 'closed';
P.lastActivity = p => {
  let last = p.updatedAt || p.createdAt || '';
  P.S.records.forEach(r => { if (r.type !== 'project' && (r.projectId === p.id || P.arr(r.projectIds).includes(p.id)) && (r.updatedAt || '') > last) last = r.updatedAt; });
  return last;
};
P.descendants = id => { const out = []; const walk = pid => P.all('project').filter(x => x.parentId === pid).forEach(c => { out.push(c); walk(c.id); }); walk(id); return out; };
P.workspaceOfProject = p => { let cur = p, guard = 0; while (cur && !cur.workspaceId && cur.parentId && guard++ < 10) cur = P.get(cur.parentId); return cur ? cur.workspaceId : null; };
P.wsFilter = () => P.S.ui && P.S.ui.ws ? P.S.ui.ws : '';
/** Filtre global « Espace » : un enregistrement est visible s'il n'est pas rattaché à un projet, ou si son projet est dans l'espace choisi. */
P.inWs = r => {
  const ws = P.wsFilter(); if (!ws) return true;
  const pid = r.type === 'project' ? r.id : P.projectOf(r);
  if (!pid) return r.type !== 'task'; // tâches transverses : visibles seulement sans filtre
  const p = P.get(pid); return p ? P.workspaceOfProject(p) === ws : true;
};
P.people = () => {
  const s = new Set();
  P.S.records.forEach(r => {
    ['requester', 'owner', 'contact', 'person', 'validatedBy'].forEach(k => r[k] && s.add(String(r[k]).trim()));
    ['contacts', 'participants'].forEach(k => P.arr(r[k]).forEach(x => x && s.add(String(x).trim())));
  });
  return [...s].filter(Boolean).sort((a, b) => a.localeCompare(b, 'fr'));
};

/* ---------- Couleurs ---------- */
P.PALETTE = ['#8b5cf6', '#ec4899', '#f97362', '#14b8a6', '#0ea5e9', '#f59e0b', '#22c55e', '#6366f1'];
P.colorOf = pid => {
  const p = P.get(pid); if (!p) return '#94a3b8';
  if (p.color) return p.color;
  // un sous-projet prend la couleur de son projet parent (même famille = même couleur)
  const key = p.level === 'Sous-projet' && p.parentId ? p.parentId : p.id;
  const ws = P.get(P.workspaceOfProject(p));
  if (p.level === 'Programme') return ws && ws.color ? ws.color : P.PALETTE[0];
  let h = 7; String(key).split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) >>> 0; });
  return P.PALETTE[h % P.PALETTE.length];
};
