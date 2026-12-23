# Pilotage — application personnelle de gestion de projets et de mémoire professionnelle

Version 1.3 — 21 décembre 2026 (onglet « Où j'en suis », portfolio retiré)

Application web installable (PWA) qui fonctionne sur ordinateur et sur téléphone, **sans serveur, sans compte et sans connexion Internet**. Toutes les données restent dans le navigateur de l'appareil (base IndexedDB). Rien n'est envoyé sur le réseau : la politique de sécurité intégrée à la page (`Content-Security-Policy`, `connect-src 'self'`) interdit techniquement tout envoi vers un service externe.

---

## 1. Contenu du dossier

```
pilotage/
├── application/                  ← l'application (aucune donnée dedans)
│   ├── index.html
│   ├── css/app.css, css/theme.css   (structure + thème coloré)
│   ├── js/core.js                stockage IndexedDB, historique, sauvegarde, chiffrement
│   ├── js/schema.js              modèle de données et listes paramétrables
│   ├── js/ui.js                  formulaires, fiches, tableaux
│   ├── js/views.js               écrans
│   ├── js/app.js                 navigation, actions, démarrage
│   ├── manifest.webmanifest, sw.js, icons/   (installation et hors-ligne)
├── (fichier de données initiales) ← conservé hors du dépôt
└── README.md                     ← ce document
```

Les données initiales sont volontairement **séparées** du code : le dossier `application/` peut être hébergé (par exemple pour l'installer sur téléphone) sans jamais publier d'information interne.

---

## 2. Installation

### Sur l'ordinateur (le plus simple, 100 % local)

1. Décompressez le dossier où vous voulez.
2. Double-cliquez sur `application/index.html` (Chrome, Edge ou Firefox).
3. Au premier lancement, cliquez sur **Choisir un fichier…** et sélectionnez votre fichier de données initiales, puis **Charger**.
4. Ajoutez la page aux favoris. Les données restent liées à ce navigateur et à ce chemin de fichier : ouvrez toujours le même `index.html` avec le même navigateur.

> En mode fichier local, l'application fonctionne entièrement mais n'est pas « installable » (pas d'icône d'application). Pour l'installer comme une application, voir ci-dessous.

### Comme application installée (ordinateur et téléphone)

L'installation PWA nécessite que le dossier `application/` soit servi en **https**. Deux possibilités :

- **Hébergement statique du code seul** (GitHub Pages, Netlify, Cloudflare Pages…). Seul le code est publié ; vos données restent sur chaque appareil. Ensuite :
  - **iPhone** : ouvrir l'adresse dans **Safari** → bouton Partager → **Sur l'écran d'accueil**.
  - **Android** : ouvrir dans Chrome → menu ⋮ → **Installer l'application**.
  - **Ordinateur** : Chrome/Edge → icône d'installation dans la barre d'adresse.
- **Serveur local** (test) : dans le dossier `application/`, `python -m http.server 8000` puis `http://localhost:8000`.

Après installation, l'application fonctionne hors ligne.

> iPhone : installez bien l'application sur l'écran d'accueil. Safari peut effacer les données d'un site simplement visité et inutilisé pendant plusieurs semaines ; une application installée est protégée de ce nettoyage.

---

## 3. Utilisation au quotidien

| Besoin | Où |
|---|---|
| Savoir où j'en suis sur un projet (en revenant des cours) | Fiche projet → onglet **Où j'en suis** (ouvert par défaut) : ce qu'il faut faire, point actuel daté, prochaine étape, chronologie des avancées et évolutions. **Noter une avancée** crée une entrée du Journal de travail rattachée au projet et peut remplacer la prochaine étape |
| Voir d'un coup d'œil ce qu'il reste (téléphone, métro) | **Ce qu'il me reste** (onglet « Reste » en bas sur téléphone) : tâches réalisables groupées par projet, en couleurs ; filtres Réalisables / En attente / Tout |
| Savoir quoi faire maintenant | **Tableau de bord → Mes priorités** : les 3 actions réalisables les plus importantes |
| Planifier la journée | ☼ sur une tâche = « prévue aujourd'hui » ; écran **Aujourd'hui** |
| Noter une demande en réunion | Touche **N** ou bouton **＋** → Boîte de réception ; à transformer plus tard en tâche, projet, attente, décision… |
| Préparer le daily | **Préparer mon daily** : synthèse modifiable générée depuis le journal et les tâches |
| Préparer une réunion | **Réunions** : ordre du jour, infos à apporter, puis **Préparer** génère la fiche (retours à demander aux participants, décisions à faire valider, point par projet, suites de la dernière réunion). **📅** ajoute la réunion à ton calendrier avec un rappel la veille et avant la réunion, même application fermée |
| Suivre les retours attendus | **En attente de** : regroupés par personne, relances, clôture avec réponse |
| Retrouver une règle métier | **Décisions métier** ou recherche |
| Ne pas refaire un test | **Tests** (ou onglet Tests du projet) |
| Documenter comment un projet a été réalisé | Fiche projet → **Étapes techniques** (objectif, entrées, granularités, traitement, justification, contrôles, résultats, difficultés, alternatives, code) |
| Bilan pour le manager / l'école | **Bilans** : semaine, mois, trimestre, année, fin d'alternance — export Markdown |
| Chercher partout | Barre du haut (**Ctrl+K** ou **/**). Accepte aussi une période : « octobre 2026 » |

Principes qui réduisent la charge mentale :

- Une tâche **dépendante** d'une tâche non terminée, **bloquée** ou **en attente** n'est jamais présentée comme réalisable.
- À la création, seuls les champs essentiels sont demandés ; le reste se complète plus tard (« Compléter maintenant (facultatif) »).
- Les priorités sont **proposées** par défaut ; cochez « Priorité confirmée par le manager » quand elle est validée (affichée avec ✓).
- L'avancement affiché est **factuel** (x tâches terminées sur y), jamais un pourcentage estimé. Le niveau des compétences n'est jamais calculé automatiquement.
- Filtre **Espace affiché** (en haut du menu) pour ne voir qu'un espace (entreprise, école, personnel…)

Le prénom affiché dans l'accueil, le thème (clair, sombre, automatique) et les couleurs des espaces et projets se règlent dans Paramètres et dans chaque fiche.

Tout est configurable sans toucher au code : **Paramètres → Espaces / Listes et statuts / Modèles**. Chaque statut est rattaché à une catégorie (actif, en attente, bloqué, terminé…) afin que le tableau de bord sache l'interpréter même si vous le renommez.

---

## 4. Sauvegarde, restauration, synchronisation téléphone ↔ ordinateur

**Les données ne vivent que sur l'appareil.** Effacer les données du navigateur les supprime. Le tableau de bord rappelle de sauvegarder (réglable).

- **Sauvegarder** : Paramètres → Sauvegarde et export → **Sauvegarde JSON** (ou **chiffrée** : AES-256, mot de passe non récupérable). Le fichier contient tout : éléments, relations, historique, paramètres.
- **Restaurer** : même écran → **Choisir un fichier…** → **Remplacer** (repart de la sauvegarde) ou **Fusionner**.
- **Passer de l'ordinateur au téléphone** : sauvegarde chiffrée sur l'un, import → **Fusionner** sur l'autre. La fusion garde, pour chaque élément, la version modifiée le plus récemment ; rien n'est dupliqué. (Réimporter les données initiales est aussi sans risque de doublon.)
- **Exports** : CSV par type (séparateur `;`, compatible Excel), Markdown de toutes les fiches projet, fiche projet individuelle (bouton **Exporter**) et **Imprimer / PDF**.

Recommandation : une sauvegarde chiffrée par semaine, rangée dans un emplacement autorisé par l'entreprise.

---

## 5. Historique et suppression

- Chaque création, modification (champ par champ, ancienne → nouvelle valeur), suppression et restauration est tracée : onglet **Historique** d'un projet, bas de chaque fiche, et Paramètres → Historique.
- Une décision se **remplace** par une nouvelle version : l'ancienne passe au statut « Remplacée » et reste consultable.
- Supprimer un élément le retire des listes mais en garde une copie restaurable (Paramètres → Historique). Pour effacer définitivement, utilisez « Effacer toutes les données » après une sauvegarde.

---

## 6. Données initiales

Le fichier de données initiales n'est pas inclus dans ce dépôt : il est conservé hors ligne, sur l'appareil, et s'importe au premier lancement (Paramètres → Sauvegarde et export → Choisir un fichier).

## 7. Architecture et choix techniques

| Choix | Raison |
|---|---|
| HTML/CSS/JavaScript sans framework ni compilation | Aucun outil à installer, aucune dépendance qui vieillit : le code s'ouvre et se modifie dans n'importe quel éditeur, dans 5 ans comme aujourd'hui. |
| IndexedDB (navigateur) | Persistance réelle après fermeture, redémarrage et mise à jour ; fonctionne hors ligne ; aucune donnée ne quitte l'appareil. Demande de « stockage persistant » au navigateur. Repli automatique sur localStorage si IndexedDB est indisponible. |
| PWA (manifest + service worker) | Une seule application pour ordinateur et téléphone, installable, hors ligne. |
| Modèle générique par entités | Chaque type (projet, tâche, réunion, décision, attente, journal, source, étape technique, ressource, test, erreur, compétence, apprentissage, certification, boîte de réception, modèle, espace) est décrit dans `schema.js` ; formulaires, fiches, recherche, CSV et historique sont générés à partir de cette description. Ajouter un champ = une ligne. |
| Relations par identifiant | Une tâche référence son projet, sa tâche parente, ses dépendances, sa réunion, sa décision : aucune recopie. Une source ou une ressource peut être liée à plusieurs projets. |
| Export JSON complet + chiffrement WebCrypto | Propriété des données, migration possible vers une autre solution, transfert sûr entre appareils. |

Modèle de données (correspondance avec le §58 du cahier des charges) : Workspaces, Projects (programmes / projets / sous-projets via `level` + `parentId`), Tasks (+ dépendances, sous-tâches), Meetings, Decisions (+ versions), FollowUps, DataSources (+ dictionnaire de colonnes), TechnicalSteps, Resources (+ versions), Tests, Issues, ActivityLogs (journal), Skills (+ preuves), Learnings, Certifications, Inbox, Templates, AuditLogs (historique). Blockers = statut de tâche + raison + attentes liées ; Deliverables = ressources de type Livrable ; Tags = champs multi-valeurs.

---

## 8. Maintenance

- **Mettre à jour l'application** : remplacer les fichiers du dossier `application/` (les données ne sont pas dans ces fichiers et ne sont pas touchées). En version hébergée, incrémenter `VERSION` dans `sw.js` pour que les appareils récupèrent la nouvelle version. Faire une sauvegarde avant, par principe.
- **Ajouter un champ** : ajouter une ligne dans l'entité concernée de `js/schema.js` (`{ k: 'nom', l: 'Libellé', t: 'text' }`). Types : text, textarea, md, date, datetime, number, bool, select, list (liste paramétrable), ref, refs, tags, people, peoples, rows (tableau).
- **Ajouter un type d'élément** : nouvelle entrée dans `P.ENT` + une ligne de menu dans `NAV` (`js/app.js`).
- **Format de sauvegarde** : `{ app: "pilotage-pro", formatVersion: 1, records: [...], history: [...], meta: {...} }`. Chaque élément porte `id`, `type`, `createdAt`, `updatedAt`.

---

## 9. Feuille de route

- **V1 (livrée)** : tout le socle « indispensable » du §63, plus — déjà disponibles — sources avec dictionnaire, étapes techniques, tests, base d'erreurs, compétences et preuves, apprentissages, certifications, calendrier, bilans exportables, modèles, tâches récurrentes.
- **V2** : vue timeline, éditeur de documentation plus riche, pièces jointes stockées dans l'application, sélection de projets pour générer une synthèse CV, rappels sous forme de notifications.
- **V3** : assistant IA *facultatif* interrogeant vos données (désactivé par défaut, uniquement avec votre accord explicite et si l'entreprise l'autorise), synchronisation automatique entre appareils si un hébergement autorisé est retenu, analyse de charge.


---

## Nouveautés 1.3

- **Portfolio retiré** (menu, onglet projet, champ « Statut portfolio », listes et rappel associés). Les anciennes valeurs éventuellement présentes dans une sauvegarde sont simplement ignorées.
- **Onglet « Où j'en suis »** sur chaque projet. Nouveaux champs projet (groupe « Où j'en suis ») : `brief`, `currentState`, `currentStateDate`, `nextStep`, `nextStepDate`. Les dates se remplissent automatiquement quand le texte change. La chronologie est calculée (rien n'est stocké en double) à partir du journal, des tâches terminées (`doneDate`), décisions, tests, réunions passées, attentes (demande / réponse), dates de lancement / clôture et changements de statut de l'historique. Les éléments sans date sont regroupés sous « Date non renseignée » : aucune date n'est inventée.
