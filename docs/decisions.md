# Journal des décisions — nouvelle base du jeu

Chaque entrée : ce qui a été décidé, pourquoi, ce qui a été écarté.
Les plus récentes en haut. David peut revenir sur n'importe laquelle.

---

## 05/12/2026 — Lot 2a : la nouvelle base dans `jeu/`, code découpé par thème

**Décidé par Claude** (cercle « organisation, outils, découpage »).

- **Quoi** : un dossier `jeu/` à la racine. Point de départ : la sortie de
  `outils/construire-main.js` (main.html), déjà séparée en page, code,
  style, contenu JSONC et médias allégés. Le code (30 000 lignes) est coupé
  aux grands bandeaux de section en 46 fichiers, rangés en 10 thèmes
  (`base`, `interface`, `tutoriel`, `mappe`, `collection`, `quetes`,
  `carnet`, `qg`, `carte-memorielle`, `explorium`).
  `jeu/outils/construire.js` les recolle dans l'ordre de `src/ordre.txt`.
- **Pourquoi** :
  - partir de main.html plutôt que de test.html : le contenu y est déjà
    sorti du code et les médias allégés ; le générateur l'a vérifié bloc
    par bloc ;
  - recoller plutôt que passer tout de suite en modules : le code partage
    une seule portée (fonctions appelées depuis le HTML, variables
    communes). Le recollage donne **exactement** le même programme, donc
    zéro risque, tout en rendant le code lisible par thème. Le passage
    en vrais modules se fera fichier par fichier, plus tard.
  - aucun outil externe (ni Vite ni bundler) à ce stade : un script Node
    de 60 lignes suffit. Un bundler viendra s'il apporte quelque chose
    (modules, minification), pas avant.
- **Vérifié** : le jeu construit est identique octet pour octet à
  `app/main.html` + `app/main/` (hors en-têtes mis à jour) ; dans Chrome
  (téléphone simulé), les deux versions affichent les mêmes écrans avec
  les mêmes messages.
- **Provisoire** :
  - `dist/` garde la disposition de main.html (`main/jeu.js`, `main/img`…)
    pour que les chemins écrits dans le code restent bons. On simplifiera
    quand les chemins seront regroupés.
  - les images et sons d'origine (`./assets/…`, 111 Mo dans `app/assets`)
    ne sont pas copiés : le serveur de développement les sert depuis
    `app/assets`. Il faudra trier ceux que le jeu utilise vraiment avant
    l'application Capacitor.
  - seule la version « test » est construite ; la démo reste servie par
    l'ancien générateur (`app/main-demo.html`).
  - pas de Service Worker dans `jeu/` pour l'instant (inutile dans
    l'application Capacitor ; à revoir pour la version web).
- **Écarté** : découper plus fin dès maintenant (certains fichiers font
  2 000 à 3 500 lignes) : on le fera en travaillant dedans, pas à
  l'aveugle.

## 05/12/2026 — Capacitor plutôt que Bubblewrap pour l'application

**Décidé par David**, sur proposition de Claude.

- **Quoi** : l'application mobile sera construite avec Capacitor (le jeu
  embarqué dans l'application, dans son propre moteur web), d'abord
  Android puis iOS.
- **Pourquoi** :
  - iOS possible (la TWA de Bubblewrap n'existe que sur Android, et Apple
    refuse un simple site emballé) ;
  - accès au natif : GPS en arrière-plan et réglé finement (piste
    principale pour la batterie), notifications ;
  - démarrage sans réseau ;
  - l'application ne dépend plus du nom de domaine : le choix du domaine
    peut attendre la sortie publique.
- **Le prix** : un changement de **code** demande une nouvelle version sur
  le store. Le **contenu** (JSONC) reste chargeable en ligne, donc une
  nouvelle carte ou un texte corrigé ne demande pas de mise à jour.
- **Écarté** : Bubblewrap (TWA). Mises à jour instantanées, mais Android
  seul, sans natif, et lié au domaine. L'APK Bubblewrap actuelle reste en
  place pour l'existant.

## 05/12/2026 — test.html gelé

**Décidé par David.**

- **Quoi** : `app/test.html` v1.9.106 (SW v158) ne reçoit plus
  d'évolutions. Repère git `test-v1.9.106` (poussé). Le fichier reste à sa
  place, jouable.
- **Pourquoi** : la nouvelle base prend la suite ; un fichier de 45 000
  lignes ne peut pas servir de base solide (contenu mêlé au code,
  difficile à reprendre pour un autre développeur).
- **Écarté** : le déplacer dans `/archive/`. Cela casserait les liens des
  testeurs, de `test-terrain/` et de l'APK actuelle ; le repère git est
  une archive exacte.
- **Exception** : un correctif bloquant pour un test terrain, avec
  l'accord de David.
