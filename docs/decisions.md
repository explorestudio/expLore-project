# Journal des décisions — nouvelle base du jeu

Chaque entrée : ce qui a été décidé, pourquoi, ce qui a été écarté.
Les plus récentes en haut. David peut revenir sur n'importe laquelle.

---

## 11/12/2026 — Passe de clarté sur le tableau de bord, l'éditeur et Publier

**Demandé par David** (« la clarté et la compréhension avant le côté sexy » ;
des teintes plus claires ne le dérangent pas).

- **Un peu plus clair** (`commun.css`) : fonds moins noirs, textes
  secondaires plus contrastés, corps de texte 14,5 px.
- **Formulaires hiérarchisés** : libellés en gras, aides lisibles (plus
  d'opacité réduite), « FRANÇAIS / ANGLAIS » en petites capitales, groupes
  imbriqués avec titre en gras et filet doré à gauche, focus visible.
- **Tableau de bord** : étiquettes « Période » et « Joueurs » devant les
  filtres ; quêtes de grappe nommées par leurs titres (plus d'identifiants) ;
  plus de nom de fichier dans les explications.
- **Éditeur** : aides sans jargon technique ; identifiants retirés des blocs
  de sons.
- **Publier** : le bloc d'import s'intitule « Importer les changements de
  Claude » et dit quand et pourquoi s'en servir.
- **Écarté** : un thème clair complet (refonte plus lourde, sans gain de
  clarté évident sur ces pages de travail).

---

## 11/12/2026 — Personnages et dialogues à déclencheurs ; format du contenu 2

**Demandé par David** (interface « autour du personnage » ; présence en ville,
au QG ou près du joueur ; conditions d'avancée extensibles).

- **Une liste `DIALOGUES`** remplace `DIALOGUES_QG` et les champs de quête :
  chaque dialogue a un déclencheur — *routine* (lieu `qg` / `ville` + le
  personnage à qui l'on parle ; premier dialogue valable dans l'ordre, mode
  « suite » ou « une par une ») ou *événement* (accueil QG, fauteuil, dormeur,
  guéridon, ouverture de l'Explorium, départ/réussite de quête locale ou
  d'étape de grappe ; tous les dialogues valables s'enchaînent) —, des
  conditions (tutoriel terminé, clé, Explorium ouvert, Clara au QG, scène de
  Ricardo, grade minimum, carte, quête, étape ; chacune inversable) et des
  répliques { pnj, texte }. Conversion de l'existant : 14 dialogues, même
  comportement (vérifié : Aurèle avant/avec la clé/après, guéridon, etc.).
- **Listes `CONDITIONS_DIALOGUE` / `EVENEMENTS_DIALOGUE`** dans
  `src/base/dialogues.js`, copiées dans `modeles.js` (garde-fou de
  construction). Une condition ou un événement nouveau = du code + une APK ;
  les conditions paramétrées (carte, quête, étape, grade) suivent seules.
- **Présence** (`PNJ[id].presence`) : `ville` (point fixe + rayon + conditions)
  et `apparition` (près du joueur, distance, une fois par session, « une
  seule fois », départ après 15 min) — `src/mappe/pnj-ville.js` ; toucher le
  personnage d'assez près joue sa routine « ville ». Place au QG : les cinq
  d'origine seulement (le QG grandira plus tard).
- **Éditeur** : section « 👥 Personnages » (liste + « Nouveau personnage » ;
  onglets Fiche / Dialogues / Où le croiser ; édition d'un dialogue avec
  champs selon le déclencheur ; ↑ ↓ = priorité). Monde › QG ne garde que le
  lieu (agencement à venir). Les formulaires de personnages et de dialogues se
  redessinent quand un choix change (champs conditionnels).
- **Format du contenu 1 → 2** : les APK existantes ignorent les publications
  au format 2 et gardent leur contenu (rien ne casse chez les testeurs). Ordre
  : David importe le dépôt dans le brouillon et publie (format 2), PUIS
  nouvelle APK — sinon elle embarquerait le dépôt seul, sans ses réglages de
  l'éditeur (sons, musique…).

---

## 11/12/2026 — QG, lots Q1 à Q3 : PNJ et dialogues dans le contenu et l'éditeur

- **Placement (David)** : le QG est un lieu du Monde. Section « Monde » de
  l'éditeur = sous-onglets « 🏙️ Ville » (terrain : caméra, collecte, zones,
  points…) et « 🏠 QG » ; d'autres lieux pourront s'y ajouter.

**Demandé par David** (les trois lots d'un coup).

- **Rangement** (proposé par Claude) : un dialogue est rangé avec ce qui le
  déclenche — ceux du QG dans la section QG, ceux d'une quête dans la
  quête ; le catalogue des PNJ est commun, et la fiche QG dit dans quelles
  quêtes chacun parle (lecture seule). Jamais deux copies d'un texte.
- **Q1** : `CONTENU.PNJ` (nom, rôle, couleur, couleurDialogue, portrait ;
  fond et bordure du dialogue calculés depuis la couleur) et
  `CONTENU.DIALOGUES_QG` (14 moments, 24 répliques { pnj, texte }) sortis de
  `src/qg/hub.js` et `sections-12-18.js`. Mots-clés colorés : notation
  `[[clé|mot]]` / `[[clé|mot|icone]]`, rendue par `vnMot` au moment de jouer
  (`src/base/dialogues.js`). Les traductions de ces répliques, écrites dans
  le code de l'Explorium sur le html rendu, sont passées dans
  `contenu/en.jsonc` sur la notation ; le jeu fait le pont vers le html.
  « Clara » / « La jeune fille » reste calculé au moment de jouer.
- **Q2** : section « 🏠 QG » de l'éditeur (fiches des 5 PNJ, 14 jeux de
  répliques avec le moment où ils sont joués, traductions). Un PNJ ou un
  moment nouveau demande du code.
- **Q3** : `dialogueDebut` / `dialogueFin` dans les quêtes locales (avant
  l'écran des reliques ; avant la cristallisation) et dans les étapes de
  quête de grappe (à l'acceptation ; à la réussite, une seule fois).
- **Pas encore** (lot à part, proposé) : les ~140 répliques du tutoriel et
  les 9 de l'Explorium (arrivée, fresque), mêlées à leur logique (sections,
  expressions de Clara, noms calculés).
- **Musique d'origine** : publiée par David (contenu n° 7) ; le fichier
  `jeu/medias/audio/ambient_bg_1.m4a` et le bouton de reprise sont retirés.
- **À faire par David** : « Importer dans le brouillon » (page Publier) pour
  que l'éditeur ait les PNJ, les dialogues du QG et leurs traductions, puis
  publier.

---

## 11/12/2026 — Monde, lot M4 : ancres, échoppes dans le contenu, stock rechargé ; « poussière »

**Accord de David.**

- **« Poudre » → « poussière »** partout (éditeur, clés du Monde :
  `collecte.poussiereMin/Max`, `reapparition.poussiere`, `densite.poussiere`).
  Les anciens noms d'un brouillon déjà enregistré restent lus. Gardés :
  « poudre à canon » (texte d'un média) et le jeton de charte
  `--poudre-particule` (nom interne, invisible).
- **Ancres** (`MONDE.ancres`, rayon en m ; défauts 25 / 40 / 60) : poussière,
  orbes et butin gardent leur point d'origine (`p.ancre`) et le jeu tire
  leur position dans le disque à chaque lancement et à chaque réapparition
  (hachage id + graine) ; le marqueur est déplacé. Rayons modestes : le
  tirage ne vérifie ni l'eau ni les rues (l'éditeur, lui, place les
  ancres sur des emplacements valides).
- **Échoppes dans le contenu** (`BAZAR_POINTS`, contenu/carte.jsonc) : sur la
  carte du Monde, déplaçables et ajoutables. L'échoppe du tutoriel reste
  dans le code.
- **Stock** : il n'était pas sauvegardé (remis à 3 à chaque lancement). Les
  achats sont désormais mémorisés (`bazarAchats` dans la sauvegarde) et le
  stock revient à sa valeur du contenu `MONDE.echoppes.rechargeHeures`
  (24 h) après le premier achat de la période.

---

## 11/12/2026 — Monde, lot M3 : règles de densité et « Proposer des points »

**Accord de David** (règles de sa note Notion, indicatives, modifiables).

- **`MONDE.densite`** (défauts dans `config/monde-defaut.json`) :
  - poudre, butin, ressources : « espacement » min-max en m par type de zone
    ([0, 0] = aucun) ; `maxPeripherique` (butin : 1 par zone périphérique) ;
  - orbes : « grille », cases de 600 m alignées sur une origine fixe (même
    quadrillage pour toute la ville), un point dans la bande des 15 % du
    bord de chaque case (lecture de « en lisière de zone ») ;
  - parchemins : « quartier », un par quartier (`TEST_ZONES`) ;
  - `loinDesCartes` : distance minimale à un lieu de carte (poudre : 80 m).
  - Ressources (encre…) absentes de la note : valeurs de départ à régler.
- **Proposition** (éditeur, carte du Monde) : pour une zone ou toutes ;
  tirage au hasard avec rejet (espacement tiré entre min et max par point,
  points déjà en place hors zone respectés), emplacement valide = pas dans
  l'eau (ponts tolérés), à moins de 20 m d'une rue ou d'un chemin, assez
  loin des cartes — lu sur la carte affichée (la carte se cale sur la zone).
  Affichée en cercles clairs ; « Accepter » ou « Annuler ».
- **Accepter déplace les points existants** vers les positions proposées
  (le plus proche d'abord) en gardant identifiant et champs (noms des
  parchemins, sauvegardes des joueurs) ; crée ce qui manque, retire le
  surplus. **Écarté** : supprimer puis recréer (perdait noms et ids).
- **Le jeu ne lit pas ces règles** : il lit les points qu'elles ont
  produits. Zones et ancres en jeu (position au hasard autour du point,
  stock d'échoppe) : lot M4.
- **Limite connue** : une case de la grille à cheval sur le bord d'une zone
  reçoit une orbe si sa partie dans la zone a un emplacement valide.

---

## 11/12/2026 — Monde, lot M2 : zones et points sur la carte ; aperçu de la caméra

**Accord de David.**

- **Aperçu de la caméra** (section Caméra) : écran de téléphone sur la place
  Bellecour, même calcul que le jeu (inclinaison en deux segments, joueur
  placé par un padding haut), curseur « Pincer » entre les zooms extrêmes,
  mis à jour à chaque saisie. Le fond est le style OpenFreeMap « bright »
  de l'éditeur, pas les couches propres au jeu : l'aperçu juge le cadrage,
  pas les couleurs.
- **Zones** : `MONDE.zones` = [{ id, nom, type (dense | intermediaire |
  peripherique), polygon: [{lat, lng}] }] — même forme que `TEST_ZONES`.
  Première proposition pour Lyon (8 zones, d'après la note de David) dans
  `config/monde-defaut.json`, à corriger dans l'éditeur. Le jeu ne s'en
  sert pas encore (lots M3-M4).
- **Points** : la carte affiche tous les types par calques. Poudre, orbes,
  parchemins, butin et ressources se déplacent (glisser), s'ajoutent (mode
  « Ajouter un point ») et se retirent ; alerte si le point tombe dans
  l'eau. Cartes, points d'information et panneaux : repères seulement
  (leurs textes et lieux se règlent ailleurs). Quartiers (`TEST_ZONES`)
  en repère pointillé.
- **Zones à la souris** : clic = choisir ; glisser un sommet ; glisser un
  milieu de côté = nouveau sommet ; clic droit = retirer un sommet ; mode
  « Dessiner une zone » (clics, double-clic pour finir).
- **Écarté** : un greffon de dessin MapLibre (mapbox-gl-draw…) — une
  dépendance de plus pour trois gestes simples.
- **Constat** : la poudre actuelle (527 points) forme une grille régulière ;
  c'est ce que les règles de densité (M3) remplaceront.

---

## 11/12/2026 — Monde, lot M1 : caméra, collecte, réapparition ; musique d'origine sortie de l'appli

**Accord de David** (plan « Monde », voir mémoire `project_monde_densite`).

- **Contenu `MONDE`** : `camera` (zooms, inclinaisons en deux segments, place
  du joueur), `collecte` (rayon de collecte d'une carte, poudre min/max),
  `reapparition` par type (poudre, orbe, parchemin, butin, ressource :
  délai min/max en minutes, tiré au hasard ; distance minimale du joueur).
- **Une seule source pour les valeurs par défaut** : `config/monde-defaut.json`,
  injecté en tête du code par `construire.js` (`MONDE_DEFAUT`) et lu par
  l'éditeur. Défauts = comportement d'avant (3 min partout, sans distance).
  `src/base/monde.js` valide le contenu : valeur absente ou incohérente →
  défaut (un réglage raté ne casse pas le jeu).
- **Réapparition** : délai tiré par hachage id + instant de collecte (rien
  de plus à sauvegarder) ; condition de distance sur la position du point.
  Le menu test impose toujours un délai unique (bouton « Monde (défaut) »
  pour revenir aux réglages). L'ancien `poiCooldownMs` des sauvegardes
  (3 min) est ignoré, sinon il aurait figé tout le monde à 3 min ; seul un
  délai imposé au menu test est sauvegardé (`poiCooldownTest`).
- **Éditeur** : section « 🌍 Monde » (Caméra, Collecte, Réapparition ;
  « défaut N » affiché à côté d'une valeur modifiée ; « Revenir aux valeurs
  par défaut »). Zones, points et densité annoncés (lots M2-M3).
- **Musique d'origine** (demande de David : tout le contenu dans l'éditeur,
  appli allégée) : plus de piste de secours dans le code, plus de fichier
  dans l'appli (`construire.js` l'écarte). Éditeur › Sons et musiques ›
  Mappe : « Reprendre la musique d'origine » la copie dans l'espace public.
  Le fichier reste dans le dépôt (`jeu/medias/audio`) le temps de cette
  reprise. **Ordre** : reprendre + publier AVANT la prochaine APK, sinon
  elle est muette.

---

## 11/12/2026 — Musiques par écran ; page Publier en tuiles

**Accord de David** (lot S du plan « Monde », voir mémoire).

- **Jeu** (`src/base/musique.js`) : MUSIQUES_MOMENTS = mappe, qg, explorium,
  collection, carnet, intro. L'écran au premier plan est relevé toutes les
  0,6 s (classes `show` des écrans, cinématique) ; changement de piste =
  fondu (baisse, changement, remontée). Un écran sans musique garde celle
  de la mappe ; sans musique de mappe, la piste d'origine
  (`main/audio/ambient_bg_1.m4a`). Volume par écran (facteur), baisse
  pendant les voix du carnet et pause des médias conservées.
- **Éditeur** : l'onglet devient « Sons et musiques » (musiques en haut,
  importées par David ; sons en dessous, bibliothèque ou import). Garde-fou
  de construction étendu aux musiques (`musiquesMoments` de modeles.js).
- **Supabase** : `09-musiques.sql` (à exécuter) monte la limite de l'espace
  « images » à 15 Mo.
- **Écarté** : deux lecteurs audio en fondu croisé simultané (plus lourd ;
  le fondu baisse-puis-monte suffit pour des ambiances).
- **Page Publier** : trois tuiles d'état (chez les joueurs, dans l'éditeur,
  numéro affiché) et une phrase de circuit, à la place de trois blocs de
  texte.

---

## 11/12/2026 — Numéro affiché : v[appli].[contenu]

**Proposé par David.**

- **Quoi** : en haut de l'écran du jeu, « v22.6 » = appli de test n° 22
  (versionCode, `main/version-apk.json`) et contenu publié n° 6 ;
  « v22.b12 » avec l'interrupteur brouillon (révision 12). Calculé au
  démarrage (index.html), jamais saisi. Remplace « v1.9.106 », figé depuis
  test.html. Ce texte part avec les événements et les parties sauvegardées
  (comparaisons par version dans le tableau de bord).
- **Page Publier** : bloc « Numéro affiché dans le jeu » (dernière appli de
  test lue sur GitHub + dernière publication), pour que le numéro de
  l'appli ne soit plus invisible.
- **Hors APK** (navigateur) : appli n° 0, donc « v0.6 ».

---

## 11/12/2026 — Menu test : joystick sans GPS, ménage, périmètre levé complet

**Demandé par David.**

- **« Se déplacer au joystick (GPS coupé) »** (section « Caméra et
  déplacement ») : localisation désactivée, Android répond « position
  introuvable » (code 2), que le jeu traite comme passager : il cherchait
  sans fin, sans joystick. La case coupe le GPS pour de bon et affiche le
  joystick ; gardée d'un lancement à l'autre (`test_joystick_sans_gps`).
- **Retirés** (boutons et fonctions) : saisir le code de fin de session,
  réactiver les codes expirés, tenue au hasard / par défaut (le profil le
  fait), toutes les coupes, statistiques de lecture. Le relevé des
  lectures (`compterLecture`) reste.
- « +500 poussière » montre l'icône de la poussière ; un seul bouton
  « +3 pellicules, encres et cassettes ».
- **Lever le périmètre** fait réapparaître tous les marqueurs qu'il
  masquait (poussière, ressources, panneaux, échoppes…, repérés par
  `data-hors-perimetre`) et recalcule les POI de carte ; avant, panneaux
  et échoppes restaient cachés. Rétablir le périmètre les remasque.

---

## 11/12/2026 — Bruitages dans le jeu et onglet « Sons » de l'éditeur ; mise à jour proposée par l'APK

**Accord de David** (lots 1 et 2 ; lot 3 = nouveaux moments, à choisir).

- **Jeu** (`src/base/bruitages.js`) : 15 moments (BRUITAGES_MOMENTS) déclenchés
  par le code ; le son et son volume viennent du contenu (`BRUITAGES[moment]
  = { url, volume, source, nom }`). Web Audio (sons décodés une fois). Un
  moment sans son reste muet. « Verser la poussière » espacé de 140 ms ;
  « Bouton » seulement si l'action n'a pas son propre son ; panneaux branchés
  par-dessus leurs fonctions open*/close* (sans toucher à leur code).
  Paramètres › Son : interrupteur « Bruitages » + volume. L'écho, archivé,
  n'a pas de moment.
- **Éditeur** : entrée « Sons du jeu » en tête de liste. Bibliothèque
  (444 sons Mixkit, catalogue.json) importée une fois depuis
  `jeu/ecoute-sons` vers l'espace PRIVÉ « bibliotheque »
  (`supabase/08-bibliotheque-sons.sql`, à exécuter). Un son attribué est
  copié dans l'espace public « images » (`bruitages/`) ; « Importer mon
  son » y dépose un fichier (mp3, m4a, ogg, wav ; 8 Mo). « Coller mes
  choix » reprend le texte de la page d'écoute.
  - **Licence** : aucune bibliothèque publique ni fichier son dans le dépôt
    GitHub ; seuls les sons attribués (donc dans le jeu) sont publics. La
    construction de l'APK les embarque comme les images.
  - **Garde-fou** : `construire.js` échoue si les moments du jeu et de
    l'éditeur (`modeles.js`) divergent.
- **Mise à jour de l'APK de test** (`src/base/mise-a-jour-appli.js`) :
  l'appli compare son numéro (`main/version-apk.json`, écrit à la
  construction) à la dernière release GitHub ; si plus récente, la
  bannière propose « Mettre à jour » (téléchargement dans le navigateur,
  puis installation Android par-dessus). **Écarté** : installer depuis
  l'appli elle-même (permission d'installer des paquets, greffon natif) —
  inutile pour des APK de test ; le Play Store aura son propre système.

---

## 11/12/2026 — Bruitages : page d'écoute locale (Kenney, puis Mixkit)

- **Mise à jour (même jour)** : Kenney ne convenait pas à David. La page
  propose désormais 444 sons **Mixkit** (licence « Sound Effects Free » :
  gratuits, jeux vidéo explicitement autorisés, pas d'attribution ;
  interdit de redistribuer un son seul). 16 moments, dont un par type de
  point (poussière, orbe, écho, parchemin, butin, ressources), ouvrir et
  fermer séparés. 35 Mo, toujours hors dépôt.
- **À trancher à l'intégration** : les sons retenus seront visibles dans
  le dépôt public ; la licence interdit de les redistribuer seuls.

Ancienne version :


- **Quoi** : `jeu/ecoute-sons/index.html` (hors dépôt, dans `.gitignore`) :
  533 sons de 7 packs Kenney (licence CC0, aucune attribution exigée),
  présélectionnés par moment du jeu (ramasser, poussière gagnée/versée,
  cristallisation, niveau, récompense, bouton, panneau, carnet, erreur)
  d'après leur nom ; David écoute, choisit, copie ses choix.
- **Pourquoi hors dépôt** : 6 Mo de sons non triés. Seuls les sons
  retenus entreront dans le jeu (`jeu/`), avec la licence.
- **Écarté** : Freesound (compte requis, licences avec attribution
  fréquentes) ; services payants de génération (décision de David).
- **Limite** : Claude ne peut pas écouter ; la présélection est faite
  sur les noms.

---

## 11/12/2026 — Mappe : caméra et charte graphique de test2 portées dans la nouvelle base

**Décidé par David** (charte + caméra, lots 1 à 4 ; bâtiments, éveil, modèle
3D et contrôles : pas pour l'instant).

- **Comment** : les commits de test2 concernés (44d6032, 1421045, 41b6068,
  0a77dc1, 71513dc, 6f1d4a9, 96b93bc, 7ee3e3a) ont été rejoués, dans
  l'ordre, sur les fichiers de `jeu/` (même code d'origine, test.html) :
  192 morceaux appliqués tels quels, les autres repris à la main ou écartés.
- **Porté** :
  - caméra façon Pokémon GO : pincer/tourner, pas de glissement, zoom
    15,8-19,2 (départ 17,5), inclinaison 55-72°, joueur à 69 % de la
    hauteur (padding), rotation manuelle (la carte ne suit plus le cap du
    téléphone, le cône si), joystick relatif à la caméra ;
  - perspective : avatar et marqueurs à l'échelle de la profondeur, points
    masqués au-delà de l'horizon, ombre au sol, onde à portée ;
  - plongée vers le point touché et collecte en bascule d'écran ;
  - charte : tokens, couleurs d'univers (pigments --supertype-*), pastilles
    et glyphes d'univers (plus d'emoji), typographie, consoles sans styles
    en ligne, pastilles d'univers dans les vignettes de la Collection.
- **Écarté** : tout ce qui touche aux bâtiments (couches, contours,
  hachures, beige de la ville) — la nouvelle base n'a pas de couche de
  bâtiments ; l'essai d'avatar 3D (?avatar3d=1, three.js depuis Internet) ;
  les changements de couleur des raretés (test2 était revenu au vert, bleu
  et orange, déjà en place) ; la suppression de la rareté épique (aucune
  carte ne l'utilise, l'éditeur la cache déjà).
- **Vérifié** au navigateur : gestes (rotation, zoom), joueur à 69 %,
  jumelles aller-retour, plongée et bascule de collecte, aucune erreur.
  À juger au doigt sur téléphone (APK test-19).

---

## 11/12/2026 — Éditeur : « Phrase de la fiche » ; accroche retirée ; la partie toujours sauvegardée

**Décidé par David.**

- **Accroche (`incipit`) retirée de l'éditeur** : le jeu ne l'affiche plus
  depuis que la phase « incipit » de la collecte a été retirée. Les textes
  existants restent dans les données, intacts (l'éditeur ne les réécrit
  pas) ; une carte neuve n'en a plus.
- **« Phrase de la fiche » ajoutée** (champ `_phrase` de l'éditeur →
  `CARD_FLAVOR_TEXTS[id]`, avec sa traduction) : c'est la phrase affichée
  en bas de la fiche d'une carte. Elle manquait à l'éditeur, et l'aide de
  l'accroche la décrivait à tort. Vide : phrase par défaut du jeu.
- **Répliques génériques (`CARD_DIALOGUES._default`)** : pas dans
  l'éditeur (David). Chaque carte peut avoir les siennes (onglet Carnet).
- **La sauvegarde de la partie part pour tous les joueurs**, avec ou sans
  code, invité compris. Seul le journal des événements (mesures) reste
  réservé aux codes qui collectent.
  - **Pourquoi** : la sauvegarde est un service au joueur, pas une mesure.
    Avec TEST124, « Retrouver » rendait une vieille copie ; et sans code
    (futurs joueurs du Play Store), aucune partie n'aurait été sauvegardée.
  - **À revoir** : le rôle des codes dans l'appli (TEST124 servait à ne
    pas remplir le Sheet, que l'appli ne remplit pas) ; à repenser avec
    l'étape Play Store.

---

## 11/12/2026 — test2.html figé ; interrupteurs d'essai dans le menu test

**Accord de David.**

- **test2.html figé** : il est construit sur l'ancien fichier unique, rien
  de ce qu'on y change ne passe dans la nouvelle base. Il reste en place,
  jouable, comme réserve d'idées (comme test.html). Une idée retenue est
  recodée dans `jeu/`. Première : la mappe de test2 (parties à préciser
  par David).
- **Interrupteurs d'essai** (`src/base/essais.js`) : un changement incertain
  entre dans le code éteint et s'allume dans le menu test, section
  « Essais » (réglage par appareil, clé `essais`). Un essai tranché sort
  de la liste : son code devient la règle ou disparaît.
  - **Écarté** : une APK « essai » à part (autre identifiant, branche git)
    pour chaque essai. Gardée pour un gros chantier qui touche tout.
- **Premier essai : « Contenu : brouillon de l'éditeur »**. L'appli
  télécharge le brouillon (table `brouillon`, lisible par les seuls
  admins : il faut être connecté dans l'appli avec une adresse admin) et
  l'applique au lancement suivant, à la place de la version publiée. Le
  bouton « Charger le brouillon et relancer » fait les deux d'un coup.
  Un repère « BROUILLON rN » s'affiche en haut de l'écran. Même garde-fou
  que le contenu publié : une révision avec laquelle le jeu n'a pas
  démarré est écartée.
  - **Pourquoi** : publier envoie à tous les joueurs ; David doit pouvoir
    voir un changement sur son téléphone avant.
  - **Sécurité** : le code équipe est lisible dans l'appli ; la protection
    réelle est la règle Supabase (est_admin) sur le brouillon.
  - **Limite** : le brouillon n'est pas vérifié contre le format du code
    (le dépôt et l'éditeur l'écrivent dans le format courant).
  - **Connexion admin à part** (même jour, après l'essai de David) : son
    adresse admin avait un compte (créé par le tableau de bord) mais pas
    de partie, donc « Retrouver » la refusait et « Protéger » aussi
    (adresse déjà prise). Le menu test ouvre désormais une connexion
    admin séparée (second client Supabase, session `explore_admin`) qui
    ne sert qu'à lire le brouillon : compte et partie du joueur
    inchangés. **Écarté** : laisser « Retrouver » se connecter à un compte
    sans partie (change le parcours des joueurs pour un besoin d'admin).

---

## 07/12/2026 — Éditeur : zones à toucher, puis les quêtes

**Zones à toucher.** Une liste qui porte l'option `zones` (bulles de
`presse_bulles`, cartouches d'`image_citation`) montre son image, avec des
repères à glisser.
- Positions en % de l'image, repères centrés comme dans le jeu.
- Une poignée règle la taille des cartouches peints dans la photo (`w`, `h`).
- La géométrie est vérifiée sur la photo de l'Office du Tourisme : les
  rectangles tombent sur les cartouches peints.
- Prévu pour resservir aux entrées interactives.

**Moteur de formulaires générique.** Les formulaires générés travaillent sur
des « racines » `{ obj, champs, en, modif, dossier }`, plus seulement sur la
mise en page d'une ligne du carnet. Le même moteur sert aux quêtes.

**Sortes ajoutées** :
- couleur ;
- `fige` : identifiant affiché, jamais modifiable, car il sert de clé aux
  sauvegardes des joueurs. L'éditeur le fabrique lui-même à la création.
- `nombres` (liste fixe) ;
- `point` : lieu de la mappe, placé sur une carte en surimpression, avec
  rayon et alerte eau. On peut retirer le lieu : le jeu affiche alors
  « Lieu à découvrir ».
- choix dont les options viennent du contenu (cartes, cases de la BD,
  réponses saisies) ;
- choix `entier`, qui enregistre un nombre et non du texte.

Les listes de choix dépendantes se refont à la saisie, sans redessiner le
formulaire : on garde le focus, et le clic suivant n'est pas perdu.

**Quête locale** (`LOCAL_QUESTS[carte]`) : troisième onglet de la carte.
- Contenu : titre, introduction, reliques (nom, icône, indice, question,
  réponses, bonne réponse).
- On peut la créer ou la supprimer (deux clics).
- Elle n'est réécrite que si on l'a touchée.
- Vérifications : un titre, au moins une relique, deux réponses ou plus, et
  la bonne réponse non vide.

**Quêtes de grappe** (`GRAPPE_QUESTS`) : listées sous les cartes. Le
formulaire couvre :
- le nom et la couleur ;
- la quête : étapes avec titre, indice, lieu, cartes à posséder (niveau 0 à
  3, `MAX_LEVEL`), cases débloquées, Voix, chantier, et média (ambiance,
  écrans avec scène, pictogramme, textes, voix, fin de la voix) ;
- les cases de la BD ;
- les panneaux de la verrière.

Choix et limites :
- **Pas de nettoyage à l'enregistrement** : les vides des données existantes
  (texte `""`, audio `null`) gardent leur forme. Vérifié : une grappe
  enregistrée sans modification ressort identique.
- Les scènes et les pictogrammes viennent du code (`VR_SCENES`,
  `VR_PICTOS`). En ajouter un demande une APK.
- **Pas encore éditables** : les étages et les liens de la verrière, la
  création d'une nouvelle grappe, les rangs (`PLAYER_RANKS`).

## 07/12/2026 — Éditeur : les mises en page du carnet (lot B)

- **Les onze gabarits** de `JSB_TEMPLATES` sont décrits dans
  `tableau-de-bord/modeles.js` (`pages`), un modèle chacun, avec les seuls
  champs que le gabarit lit.
  - Dans une page du carnet, une liste déroulante choisit la mise en page
    (ou « Texte simple »). En changeant de gabarit, on garde les champs
    communs aux deux.
  - Le formulaire est fabriqué depuis le modèle. L'éditeur sait traiter
    ces sortes de champ : texte, image, son, nombre, case, choix, cases à
    cocher, groupe, liste d'éléments réordonnables, liste de phrases.
  - Une entrée interactive sera un modèle de plus. Une sorte nouvelle
    (zone à toucher, réponse attendue) s'ajoute une fois à l'éditeur.
- **Aperçu** : un cadre charge `src/carnet/entrees.js`, `pastilles.js`,
  `lecteur-audio.js` et `style/style.css` du dépôt, avec quelques
  remplaçants (`T`, `TF`, `openJsbDossier`).
  - C'est le code du jeu qui dessine la page. L'aperçu ne peut donc pas
    diverger du jeu.
  - Les chemins `./main/…` sont ramenés vers `medias/`.
  - L'aperçu est en français.
  - Écarté : réécrire les gabarits dans l'éditeur. Ce serait deux copies
    à tenir.
- **Traductions de la mise en page** : rangées par texte français.
  - Elles suivent l'élément quand on réordonne une liste.
  - Elles suivent aussi le texte quand on corrige le français.
- **Rien n'est réécrit sans modification.** Les anciennes frises
  (colonnes est/ouest) s'affichent en gauche/droite, mais ne sont
  réécrites que si on les touche (vérifié sur l'Office du Tourisme).
- **Enregistrement d'une page modifiée** : les champs vides, les listes
  vides et les cases décochées sont retirés.
- **Fichiers** : images et sons des mises en page vont dans
  `images/carnet/<carte>/`. Les images sont réduites à 1600 px et
  converties en WebP, transparence gardée. Les sons partent tels quels,
  8 Mo au plus.
  - `supabase/07-sons.sql` ouvre l'espace aux formats audio. **À exécuter
    par David.**
  - `construire.js` embarque déjà tout fichier de cet espace dans l'APK.
- **Ajout** : « Reprendre les images de la page » remplit un dossier
  photo avec les images de la mise en page, sans doublon.
- **Pas encore** : placer les bulles et les cartouches en cliquant sur
  l'image. Leurs positions se saisissent en %. Ce sera la sorte « zone à
  toucher », utile aussi aux entrées interactives.

## 07/12/2026 — Éditeur : le carnet des cartes (lot A, les textes)

- **Ce qui est fait** : un onglet « Carnet » à côté de la fiche, avec le
  même bouton d'enregistrement et la même protection contre deux
  enregistrements croisés.
  - Il édite `CARD_DIALOGUES[id]`, rangé par chapitre (niveau 0, 1, 2).
  - Les répliques libres ont leur seuil `minRevealed`.
  - Les pages (`heart`) ont leur réplique, leur titre d'arc, leur type
    (texte, visuel, audio) et leur texte, en français et en anglais.
  - Les lignes se montent, se descendent, changent de chapitre,
    s'ajoutent et se suppriment (deux clics si la ligne est remplie).
- **La mise en page** (`JSB_ENTRIES`) est repérée par niveau et rang. Dans
  l'éditeur, elle voyage avec sa page : réordonner les pages réécrit les
  rangs. Une mise en page sans page est gardée telle quelle.
- **Le carnet n'est réécrit que s'il a été touché.** Enregistrer la fiche
  seule laisse `CARD_DIALOGUES` et `JSB_ENTRIES` identiques (vérifié).
- **Traductions** : elles sont posées, jamais retirées. `I18N_EN` est rangé
  par phrase française, et un même titre d'arc ou une même phrase sert
  ailleurs (exemple : l'accroche de Dolet est aussi une de ses répliques).
- **Alertes, non bloquantes** :
  - le nombre de pages d'un chapitre diffère du nombre de paliers de la
    rareté (2, 3 ou 4) ;
  - une page n'a ni texte ni mise en page ;
  - un texte n'a pas d'anglais.
- **Erreur bloquante** : une réplique vide.
- **Pas encore** :
  - l'édition des mises en page (les dix gabarits), en lot B, un modèle
    par gabarit dans `modeles.js` ;
  - puis les entrées interactives ;
  - les images et les sons des pages (`photo` et `audio` sont gardés tels
    quels).

## 07/12/2026 — Éditeur : une image par niveau, plus de rareté « épique »

**Demande de David.** Une carte a trois niveaux, donc trois images.

- **Ce qui est fait** : le champ image de l'éditeur devient trois cases
  (niveaux 0, 1, 2).
  - Le niveau 0 s'écrit dans `art`.
  - Dès qu'un niveau 1 ou 2 a une image, la carte reçoit `artByLevel`,
    que le jeu sait déjà lire (`getCardArtForLevel`, rangée de pastilles
    de la fiche).
  - Sans image aux niveaux 1 et 2, pas d'`artByLevel` : le jeu garde
    ses trois états automatiques de l'image unique.
  - Un niveau vide entre deux images s'affiche « à venir » dans le jeu.
- **La rareté « epic »** reste dans `RARITY_CONFIG`, mais l'éditeur ne
  la propose plus : aucune carte ni aucun code ne s'en sert.
- **Écarté** : garder un `artByLevel` de cases vides quand on retire les
  images 1 et 2. Ça couperait les états automatiques sans rien montrer.
  La Clef de la ville, qui réserve ses niveaux « à venir », n'est pas
  dans la liste de l'éditeur.

## 07/12/2026 — Étape 3b : l'éditeur de cartes

**Plan validé par David.** Les cartes d'abord. Les images vont dans
Supabase. Tous les admins éditent : son associée utilise la même adresse.

- **Quoi** :
  - **Brouillon** : une ligne dans la table `brouillon`
    (`jeu/supabase/06-editeur.sql`), qui contient le contenu entier en
    cours d'édition. Seuls les admins le lisent et l'écrivent. Le numéro
    de `revision` empêche deux enregistrements simultanés de s'écraser
    sans le savoir.
  - **Éditeur** (`jeu/tableau-de-bord/editeur.html`, même connexion que le
    tableau de bord) :
    - une liste des cartes par paquet, avec une recherche ;
    - un formulaire par carte : identité, accroche, anglais à côté du
      français, image, classement, lieu sur une carte de Lyon avec un
      repère à glisser et le rayon de collecte ;
    - les vérifications : champ requis, nom et identifiant uniques,
      second univers différent du premier, lieu dans Lyon ;
    - des alertes à confirmer : repère dans l'eau (règle de David, ponts
      tolérés), pas d'image, pas d'anglais.
  - L'**identifiant** et la **sorte** (ancrée ou thématique) sont figés
    après la création. Les parties des joueurs s'appuient sur
    l'identifiant. Pour retirer une carte de la mappe, on désactive son
    lieu. On ne supprime pas de carte, pour la même raison.
  - **Modèles** (`modeles.js`) : le formulaire est fabriqué à partir de la
    description de la carte (champs, sorte, règles).
    - Les entrées du carnet, interactives comprises (objet à détacher,
      énigme, mini-jeu : chantier annoncé par David), seront des modèles
      de plus.
    - Une nouvelle sorte de champ s'ajoute une fois à l'éditeur et sert
      ensuite à tous les modèles.
  - **Images** :
    - à l'envoi, l'image est réduite à 1080 × 1920 au plus et convertie en
      WebP ;
    - elle est déposée dans l'espace public `images` de Supabase (2 Mo au
      plus par image, dépôt réservé aux admins) ;
    - la construction de l'APK la télécharge dans `main/img/en-ligne/`,
      et l'appli embarquée marche sans réseau.
  - **Publication** (`contenu.html`) : elle publie le brouillon. Sans
    brouillon, elle publie le dépôt comme en 3a. Les différences sont
    détaillées carte par carte.
  - **Import du dépôt** : quand Claude modifie les fichiers
    `jeu/contenu/*.jsonc`, la page propose de les importer dans le
    brouillon, par une **fusion à trois** :
    - ce qui n'a changé que dans le dépôt est pris ;
    - ce que l'éditeur a fait est gardé ;
    - ce qui a changé des deux côtés, différemment, est montré avec les
      deux versions, et David choisit.
  - **Construction** (`construire.js`) : l'APK embarque la **dernière
    version publiée**, et non plus le dépôt. `--depot` embarque le dépôt
    (pour les essais de Claude). Sans réseau ou sans publication, elle
    prend le dépôt et note la version 0.
- **Pourquoi un brouillon unique plutôt qu'un brouillon par carte** :
  publier, c'est figer tout le contenu d'un coup, cohérent. Un brouillon
  par carte aurait demandé de recoller les morceaux à chaque publication.
- **Écarté** :
  - Écrire depuis l'éditeur dans le dépôt GitHub : il aurait fallu une
    clé GitHub dans le navigateur.
  - Remplacer les fichiers du dépôt par le contenu publié : on aurait
    perdu les commentaires et l'historique git du contenu.
- **Limites** :
  - Les univers (Histoire, Arts…) sont définis dans le code : en ajouter
    un demande une APK.
  - Le carnet, les dialogues et les quêtes ne s'éditent pas encore.
  - La version publiée n'a pas les commentaires des fichiers.
- **Vérifié** (Chrome sans écran, maquette) :
  - modification de Dolet, avec l'anglais ;
  - nouvelle carte avec son lieu, image convertie ;
  - nom en double refusé ;
  - eau détectée dans la Saône, pas sur la colline ;
  - fusion du dépôt, avec un conflit présenté ;
  - jeu construit sur la version 3 publiée, démarré sans erreur.
  - Pas encore vérifié en vrai : l'envoi d'une image dans Supabase, et
    l'enregistrement par deux personnes en même temps.

## 07/12/2026 — Étape 3a : le contenu publié en ligne, sans nouvelle APK

**Suite de la feuille de route validée par David** (« enchaîne sur
l'étape 3 »). Claude a choisi la technique. David reste libre de revenir
sur les deux choix qu'un joueur peut ressentir : l'application au
lancement suivant, et le repli sur le contenu de l'appli.

- **Quoi** :
  - Table `contenu` dans Supabase (`jeu/supabase/04-contenu.sql`). Une
    ligne = une version entière du contenu : les 5 fichiers
    `jeu/contenu/*.jsonc` réunis, sans les réglages (`config/`).
  - Tout le monde lit ; seuls les admins publient. On ne modifie et on
    n'efface jamais une version. Revenir en arrière = republier une
    ancienne version, qui reçoit un nouveau numéro.
  - Page `jeu/tableau-de-bord/contenu.html`, sous la même connexion que le
    tableau de bord :
    - elle compare le contenu du dépôt, tel que poussé sur GitHub, à la
      version en ligne, bloc par bloc ;
    - elle refuse un fichier illisible, un bloc vide ou un bloc en double ;
    - elle publie en deux clics, avec une note ;
    - elle garde l'historique, avec un bouton « Republier ».
  - Le jeu (`src/base/en-ligne.js`) vérifie une fois par lancement, 8 s
    après le démarrage, puis toutes les 30 s s'il est hors ligne. Il
    télécharge la dernière version de son format si elle est plus récente
    que la sienne. Lecture publique sans compte, donc l'invité TEST124 la
    reçoit aussi : ce n'est pas une collecte.
  - `index.html` applique le contenu téléchargé au **lancement suivant**.
    Les réglages (CONFIG) restent toujours ceux de l'appli.
  - **Format** (`jeu/contenu/format.jsonc`) : à augmenter quand le code
    change la forme du contenu. Une appli ne prend que le contenu de son
    format, donc une vieille APK ne reçoit jamais un contenu qu'elle ne
    sait pas lire.
  - **Version embarquée** : la construction note dans
    `main/contenu/embarque.json` la dernière version publiée. Le contenu du
    dépôt est au moins aussi récent qu'elle, puisqu'on publie depuis le
    dépôt. Une APK neuve n'est donc pas écrasée par un vieux contenu en
    ligne.
  - **Garde-fou** : si le lancement avec une version téléchargée lève une
    erreur dans les 8 premières secondes, ou n'arrive pas au bout, cette
    version est écartée au lancement suivant. Le jeu reprend alors le
    contenu de l'appli et note l'événement `contenu_refuse`. Pour réparer,
    on publie une version corrigée (nouveau numéro).
    - Les promesses rejetées ne comptent pas : son ou GPS refusés en
      produisent d'anodines.
    - Vérifié : un démarrage normal ne lève aucune erreur.
- **Correctif (même jour)** : colonne `donnees` en `json` et non `jsonb`.
  `jsonb` réordonnait les clés : les collections ne sortaient plus dans
  l'ordre du dépôt, et la page voyait 20 blocs « modifiés ». La version 1 de
  test est retirée (`05-contenu-ordre.sql`).
- **Pourquoi au lancement suivant** : changer cartes et lieux en pleine
  partie risquerait des états incohérents (fiche ouverte, quête en cours).
- **Limites connues** :
  - Une nouvelle carte ne peut utiliser que des images déjà dans l'appli ;
    les images en ligne viendront avec l'éditeur (étape 3b).
  - Pour l'instant, la source reste le dépôt (JSONC, avec ses
    commentaires). Le contenu en ligne n'a pas les commentaires.
- **Écarté** :
  - Appliquer tout de suite, pour la raison donnée plus haut.
  - Télécharger seulement les blocs changés : 435 Ko une fois par
    publication suffisent.
  - Publier depuis un script en ligne de commande : il aurait demandé une
    connexion admin dans le terminal. La page réutilise celle du tableau
    de bord.
  - Garder le Google Sheet comme source : le contenu de l'APK ne passe
    plus par lui.
- **Vérifié** (Chrome sans écran, faux Supabase) :
  - une version publiée est téléchargée, puis appliquée au lancement
    suivant ;
  - une version cassée est appliquée une fois, puis écartée, et elle
    n'est plus téléchargée ;
  - la page fonctionne en maquette (publier, republier, accès refusé sans
    connexion).

## 06/12/2026 — Le code invité (TEST124) ne collecte rien, Supabase compris

**Décidé par David**, sur signalement de Claude : TEST124 avait été promis
« sans aucune collecte », et l'étape 2a l'incluait dans Supabase.

- **Quoi** : pour l'invité, aucun événement ni copie de partie ne part à
  Supabase ; la file d'avant la saisie est jetée. Pour tous, rien ne part
  avant la saisie d'un code (`collecteEnLigneAutorisee()`), puisqu'on ne
  sait pas encore si le joueur est invité.
- **Reste** : un compte anonyme vide est créé au lancement, invité ou non.
  Une partie invitée n'est pas copiée en ligne, donc « Retrouver » ne la
  retrouve pas.
- **Usage** : David teste les APK avec TEST124 sans salir les mesures.

## 06/12/2026 — Étape 2b : le tableau de bord

- **Quoi** : `jeu/tableau-de-bord/index.html`, une page seule (HTML + JS,
  sans outil de construction). Connexion par e-mail et code à 6 chiffres
  (compte créé au besoin), puis `est_admin()` ; lecture seule. Le client
  Supabase vient de jsdelivr (version figée 2.120.0) : la page ne sert
  qu'en ligne. `?maquette` : données fictives, sans connexion.
- **Contenu** : 4 chiffres clés, joueurs par jour, tutoriel section par
  section, découvertes libres, cartes collectées (noms lus dans
  `contenu/cartes.jsonc`), quêtes commencées/terminées, erreurs.
- **Tutoriel versionné** (demande de David : le découpage va changer) :
  chaque `tuto_step` porte `tuto: TUTO_VERSION`
  (`src/tutoriel/sections-01-11.js`), et les découvertes libres portent
  leur clé (`decouverte`), car la découverte « panorama » et la section
  Ricardo partageaient le numéro 19. Les titres sont dans
  `tableau-de-bord/tutoriel-sections.jsonc`, un bloc par version. On
  augmente la version quand les sections changent de sens, et l'ancien
  bloc reste pour relire les anciennes données.
- **Garde-fou** : `outils/construire.js` échoue si une section journalisée
  (`_tutoAtteindre(n)`, `tuto_step`) ou une découverte n'a pas de titre au
  bloc de la version en cours. Il a aussitôt trouvé la section 2 (« La
  nébuleuse des clefs de la ville », dans `collection/rituel-collecte.js`),
  que Claude avait crue absente.
- **Écarté** : un comptage cumulé (« a atteint au moins la section n ») :
  faux pour la 14, hors du fil.

## 06/12/2026 — Étape 2a : le journal des événements part dans Supabase

**Décidé par David** : tous les joueurs mesurés, événements de jeu
seulement, jamais de position GPS ; les codes restent au Sheet pour
l'instant ; tableau de bord = page à part dans le dépôt (lot 2b).

- **Quoi** : table `evenements` (`jeu/supabase/03-evenements.sql`, à
  exécuter par David). `journalEvenement` remplit une seconde file
  (`evenementsEnAttente`), pour tous les joueurs (sauf l'invité, voir plus haut) ;
  `EnLigne` la vide par lots de 500 toutes les 30 s et au passage en
  arrière-plan. Chaque ligne : heure du téléphone et du serveur, type,
  données, session (un identifiant par lancement), version, plateforme,
  code de test s'il y en a un.
- **Sécurité** : un joueur peut seulement ajouter ses événements, pas les
  relire. Une table `admins` et la fonction `est_admin()` réservent la
  lecture de tout (événements et parties) au compte de David.
- **Inchangé** : l'envoi au Sheet pour les sessions à code continue en
  parallèle, jusqu'à ce que le tableau de bord le remplace.
- **Limite connue** : quiconque possède la clé publique peut créer un
  compte anonyme et envoyer de faux événements. Acceptable pendant les
  tests ; à durcir avant le public (limite de débit côté serveur).

## 06/12/2026 — MapLibre embarqué : le jeu démarre sans réseau

**Feuille de route du 06/12, étape 1.**

- **Quoi** : MapLibre GL n'est plus chargé depuis le CDN jsdelivr. Il est
  installé par npm, version figée à 4.4.1 (la même qu'avant), et
  `outils/construire.js` le copie dans `dist/main/` (`maplibre-gl.js`,
  `maplibre-gl.css`, 0,9 Mo). `index.html` les appelle en local.
- **Pourquoi** : sans réseau, la bibliothèque ne se chargeait pas et le jeu
  s'arrêtait avant même l'écran de langue.
- **Vérifié** (Chrome, tout ce qui n'est pas local coupé) : écran de langue
  affiché, carte chargée sur le fond uni de secours (déjà présent), partie
  créée et sauvegardée. Le fond de carte OpenFreeMap reste en ligne : sans
  réseau, pas de rues, mais le jeu tourne, et le vrai fond revient seul
  avec le réseau (nouvel essai toutes les 30 s).
- **Écarté pour l'instant** : embarquer les tuiles de Lyon (plusieurs
  dizaines de Mo et une mise à jour à gérer). À reconsidérer si les tests
  terrain montrent des coupures fréquentes.

## 06/12/2026 — La page revient à sa place après le clavier

**Signalé par David** (test-8) : après avoir tapé un code dans les
Paramètres, une bande orange restait en bas de la carte. Pour montrer le
champ, le navigateur faisait défiler le cadre `#mainApp` (overflow: hidden)
de 60 px, que rien ne redescendait. test-9 ne remettait en place que la
page (html/body) : sans effet, bande toujours là. test-11 remet à zéro,
à la fermeture du clavier, tout conteneur décalé qui n'est pas une vraie
zone de défilement (`src/base/clavier.js`). Vérifié dans Chrome avec un
faux clavier d'appli.

## 06/12/2026 — Le clavier se pose par-dessus le jeu

**Signalé par David** : à la fermeture du clavier, une bande de fond (blanche,
puis violette) restait visible une fraction de seconde.

- **Cause** : Android rétrécissait la fenêtre du jeu à l'ouverture du
  clavier et l'agrandissait à la fermeture ; le jeu mettait un instant à
  redessiner la zone libérée.
- **Choix** : `windowSoftInputMode="adjustNothing"` (AndroidManifest) : le
  clavier passe par-dessus, la fenêtre ne change jamais de taille. Le
  module officiel `@capacitor/keyboard` (9.0) donne la hauteur du clavier :
  `src/base/clavier.js` la pose dans `--clavier` avec
  `body.clavier-ouvert`, et les trois écrans à champ de saisie se poussent
  au-dessus (fenêtres de code et d'e-mail, écran souvenir et sa note,
  Paramètres) ; le champ actif est ramené en vue s'il le faut. Rien ne
  change dans un navigateur.
- **Écarté** : garder le redimensionnement et masquer la bande (couleur de
  fond) : c'est ce qu'on avait fait, la bande restait perceptible.
- **À vérifier sur téléphone** (pas de clavier natif dans Chrome) : les
  quatre champs (code d'accès, e-mail et code de « Ma partie », note de
  l'écran souvenir).

## 06/12/2026 — Supabase, lot S3 : protéger et retrouver sa partie

**Écrans et textes validés par David** avant le code.

- **Paramètres › 💾 Ma partie** : « Protéger ma partie » (e-mail → code à 6
  chiffres → compte lié à l'e-mail) et « Retrouver une partie » (e-mail →
  code → résumé de la partie trouvée → « Remplacer » → le jeu redémarre).
  Fenêtre `#partieOverlay` dans l'habillage du code d'accès ; logique
  dans `src/base/en-ligne.js` ; textes anglais dans `contenu/en.jsonc`.
- **Code par e-mail plutôt que lien magique** : un lien devrait rouvrir
  l'appli (fragile) ; un code marche partout.
- **Sûretés** : pendant « Retrouver », plus aucun envoi de sauvegarde ;
  « Annuler » rend la session d'avant (la partie du téléphone n'est
  jamais écrite dans le compte retrouvé) ; « Remplacer » bloque
  `saveProgress` (`_resetting`) avant d'écrire la partie et de recharger.
  Une seule partie par appareil, pas de fusion (choix de David).
- **Limite** : seule la sauvegarde principale (`lyon_cards_progress`)
  voyage ; les réglages propres au téléphone (langue, code d'accès,
  points visités) restent ceux de l'appareil.
- **Envoi des e-mails par Brevo** (choix de David, option « Gmail dédiée ») :
  depuis 2025, Supabase n'autorise la modification des modèles d'e-mail
  qu'avec un service d'envoi branché (SMTP). Brevo (compte existant de
  David), expéditeur `ExpLore <explorestudiocontact@gmail.com>`. Écarté :
  `ExpLoreStudio@proton.me` (Proton impose la quarantaine aux e-mails
  envoyés par un autre serveur, vérifié dans son DMARC). Le blocage des
  « adresses IP inconnues » de Brevo a été désactivé : il refusait les
  envois de Supabase (« 525 5.7.1 Unauthorized IP address »). À revoir
  avec un nom de domaine avant le public (délivrabilité).
- **Réglages Supabase** (par David) : modèles d'e-mail « Change Email
  Address » et « Magic Link » qui affichent le code, longueur du code 6 :
  `jeu/supabase/emails.md`.
- **Vérifié** (Chrome) : ligne des Paramètres, fenêtre, e-mail invalide,
  e-mail inconnu (« Aucune partie n'est liée à cet e-mail », sans envoi
  d'e-mail), annulation. **Vérifié par David sur son téléphone** (06/12) :
  code reçu, partie protégée, puis retrouvée après effacement des données.
- **Corrigé** : une erreur du serveur (5xx) s'affichait « Pas de connexion »
  (le client Supabase les range parmi les erreurs réseau).

## 06/12/2026 — Barre de navigation du bas cachée

**Demandé par David.** La barre du bas (retour, accueil) est cachée pendant
le jeu ; un glissement depuis le bord du bas la fait réapparaître un
instant, par-dessus le jeu (mode « immersif » d'Android). Réglé dans
`android/.../MainActivity.java`, réappliqué à chaque retour dans l'appli.
La barre d'état du haut reste visible (heure, batterie).

## 06/12/2026 — Le jeu ne passe plus sous la barre d'état dans l'appli

**Signalé par David** (le numéro de version caché par la caméra) ; corrigé
par Claude.

- **Cause** : dans l'appli, Android dessine la page jusque sous la barre
  d'état et la caméra (« edge-to-edge »), et la page le demandait
  (`viewport-fit=cover`). L'interface a été pensée pour le navigateur, où
  cette bande est hors de la page : 6 règles de style seulement
  en tiennent compte (`env(safe-area-inset-top)`).
- **Choix** : retirer `viewport-fit=cover` de `jeu/index.html`. Capacitor
  pose alors la page entre la barre d'état et la barre de navigation,
  exactement comme le navigateur ; les bandes prennent le fond violet nuit
  de la fenêtre, icônes claires (`SystemBars.style = DARK`).
- **Écarté** : adapter chaque élément pour un affichage plein écran sous la
  caméra. Plus joli pour la mappe, mais long et risqué ; à reconsidérer
  avec l'iPhone, où la question se reposera.

## 05/12/2026 — Supabase, lots S1 et S2 : compte anonyme et copie de la partie

**Plan validé par David** (service externe, données de joueurs) ; projet
créé par lui (organisation « ExpLore Studio », projet `explore`, offre
gratuite, région Irlande eu-west-1, dans l'UE).

- **S1, la base** : `jeu/supabase/01-parties.sql` (table `parties` : une
  ligne par compte, la sauvegarde entière en JSON, la version qui l'a
  écrite, l'heure du serveur ; règles RLS : chacun ne lit et n'écrit que
  sa ligne, aucune suppression) et `02-acces-parties.sql` (droits de la
  table pour les joueurs connectés seulement ; les projets récents ne les
  donnent plus d'eux-mêmes). Exécutés par David dans le SQL Editor.
- **S2, l'appli** : `src/base/en-ligne.js`. Connexion anonyme silencieuse,
  puis copie de `lyon_cards_progress` au plus toutes les 30 s si elle a
  changé, et au passage en arrière-plan. Rien n'est relu du serveur : le
  téléphone reste la référence ; sans réseau, l'envoi réessaie plus tard.
  Le client Supabase (2.120, copié dans `dist/main/supabase.js`, pas de
  CDN : l'APK doit démarrer hors ligne) n'est chargé que si la version
  l'active : `CONFIG.supabase` dans `config/test.jsonc` ; `null` dans la
  démo.
- **Vérifié** (Chrome, téléphone simulé) : compte créé, partie envoyée
  (4 Ko en début de partie), relue côté serveur ; un second joueur ne voit
  pas la ligne du premier ; un visiteur non connecté est refusé.
- **Données de test** : mes essais ont laissé quelques comptes anonymes
  et 2 parties (« web v1.9.106 ») dans la base. Sans importance ; à vider
  avant l'ouverture au public.
- **Pas encore** : retrouver sa partie (S3, e-mail + code), journal des
  événements et codes de test (le Sheet reste en place).

## 05/12/2026 — APK de test publiées sur GitHub Releases

**Demandé par David** (beaucoup d'allers-retours prévus), réalisé par Claude.

- **Quoi** : `jeu/outils/publier-apk.js` (ou F5 « Jeu : publier l'APK de
  test », qui demande une phrase de description) augmente le numéro de
  version (`test-N`), construit l'APK et crée la release `apk-test-N` sur
  GitHub. Lien fixe, toujours vers la dernière :
  https://github.com/explorestudio/expLore-project/releases/latest/download/ExpLore-test.apk
- **Pourquoi** : une APK dans une release n'alourdit pas le dépôt (au
  contraire d'un fichier commité : 29 Mo à vie par version).
- **Outil** : GitHub CLI (`gh`) installé par winget, connecté au compte
  `explorestudio` par David.
- **À savoir** : l'APK « debug » est signée par une clé propre à ce PC
  (`~/.android/debug.keystore`). Une APK construite sur un autre PC ne
  s'installera pas par-dessus (il faudrait désinstaller, donc perdre la
  partie). Les releases sont publiques, comme le dépôt.

## 05/12/2026 — Premier essai de l'APK sur téléphone (retour de David)

GPS, carte, son, portraits et carnet fonctionnent. Deux défauts corrigés :

- **Blanc à la fermeture du clavier** : sur petit écran, le fond de la page
  était blanc (`body { background: white }`) et se voyait pendant le
  redimensionnement. Fond passé en violet nuit `#1a0f2e`, dans la page et
  dans la fenêtre Android (`windowBackground`). Vaut aussi pour la version
  web.
- **La mappe visible un instant avant l'intro** : le jeu attend
  volontairement 0,8 s avant de lancer l'intro animée, mappe à découvert.
  Le fond de l'intro s'affiche désormais tout de suite, l'animation part
  toujours à 0,8 s. Vérifié dans Chrome : l'intro couvre l'écran dès 50 ms.

## 05/12/2026 — Lot 2d : première APK, icône ExpLore, Echo sans icône

- **Icônes Echo retirées** (**décidé par David**) : le marqueur garde son
  socle coloré, sans image. Plus aucune erreur 404 au chargement.
- **Icône de l'application** (**demandée par David**, réalisation par
  Claude) : `jeu/outils/icones-android.js` dessine, à partir de
  `medias/icones-app/`, l'icône classique (le disque), l'icône adaptative
  d'Android 8+ (la spirale de l'icône maskable sur son fond violet nuit,
  cadrée sur sa zone sûre) et l'écran de démarrage (spirale au centre).
- **Construction de l'APK** (**Claude**) : `jeu/outils/apk.js` (ou F5
  « Jeu : construire l'APK Android ») trouve Java 21 et le SDK Android,
  construit le jeu, le copie dans le projet Android et compile. Sortie :
  `jeu/apk/ExpLore-test.apk` (29 Mo, non versionnée). Java 21 (Temurin)
  installé par winget avec l'accord de David ; Java 17 reste pour
  Bubblewrap.
- **APK « debug »** : signée avec une clé de test automatique, faite pour
  être installée à la main. La version pour le Play Store demandera une
  clé de signature à conserver précieusement : sujet à traiter avant la
  publication.

## 05/12/2026 — Lot 2c : projet Capacitor (Android)

**Décidé par Claude** (cercle « outils »), sauf l'identifiant (voir plus bas).

- **Quoi** : Capacitor 9.1 installé dans `jeu/` (`package.json`,
  `capacitor.config.json`), projet Android créé dans `jeu/android/`
  (versionné, comme le veut l'usage Capacitor : c'est un projet natif
  qu'on pourra retoucher). Il embarque `jeu/dist/`.
  - Permissions ajoutées : GPS précis et approximatif ; écran bloqué en
    portrait (comme le manifeste web).
  - Capacitor gère seul la demande de permission GPS quand la page appelle
    `navigator.geolocation` (vérifié dans son code).
  - Le Service Worker ne s'enregistre pas dans l'application : elle tourne
    à l'adresse `localhost`, que la page exclut déjà.
- **Identifiant provisoire** : `fr.explorestudio.explore`. Sur le Play
  Store, l'identifiant ne change plus après la première publication :
  **David le valide avant toute publication**. L'APK Bubblewrap actuelle
  (`io.github.explorestudio.twa`) n'est pas touchée.
- **Prérequis** : Capacitor 9 demande Java 21 (le PC a Java 17, celui de
  Bubblewrap) et la plateforme Android 37 (le SDK de Bubblewrap s'arrête à
  36 ; Gradle la télécharge au premier build).
- **Signalé** : `npm audit` relève des failles dans `tar`, utilisé par
  l'outil en ligne de commande de Capacitor pour déballer ses propres
  modèles. Aucun fichier extérieur n'est déballé : risque négligeable ici,
  à revoir à la prochaine mise à jour de Capacitor.
- **Reste à faire** : l'icône et l'écran de démarrage d'ExpLore (pour
  l'instant ceux de Capacitor).

## 05/12/2026 — Lot 2b : le jeu ne dépend plus de `app/assets`

**Décidé par Claude** (cercle « outils, organisation »).

- **Quoi** : sur les 110 fichiers de `app/assets` (110 Mo), le jeu n'en
  lisait plus que 16 ; les autres avaient déjà leur version allégée dans
  `medias/`. Ces 16 sont importés dans `jeu/medias/` et leurs chemins
  réécrits (3 fichiers de code, 2 de contenu) :
  - les 13 portraits du visual novel (Clara ×8, Mélanie, Samir, Aurèle,
    Ricardo, la Voix) passent en WebP : **13 Mo → 1,2 Mo**, même rendu ;
  - deux sons (Office du Tourisme, ambiance M2) et l'illustration détourée
    du cordier sont copiés tels quels.
  - Nouvel outil `jeu/outils/importer-medias.js` : c'est par lui qu'entre
    toute nouvelle image ou tout nouveau son (allégement automatique). Il
    refuse d'écraser un fichier existant différent.
- **Pourquoi** : l'application Capacitor embarque ses fichiers ; elle ne
  doit contenir que ce que le jeu utilise (24 Mo au lieu de 130).
- **Piège évité** : `anecdote_cordier` existe en deux images différentes
  (fond papier en .jpg, détourée en .webp), utilisées à deux endroits du
  carnet de Louise Labé. La détourée garde son nom :
  `anecdote_cordier-detoure.webp`.
- **Vérifié** : dans Chrome, chaque média importé se charge (200), le
  contenu chargé ne contient plus aucun `./assets/`. Le serveur de
  développement ne sert plus `app/assets` : un chemin oublié sortirait en
  erreur 404.
- **Laissé tel quel (déjà cassé avant)** : les 5 icônes « Echo »
  (`EchoHistoireIcon.png`…) sont rangées dans `app/assets/archives/`
  depuis le commit 54d32a5 et sortent en 404 dans test.html comme ici. À
  trancher par David : réimporter ou retirer l'affichage. Le portrait
  « Clara poussière » est désactivé dans le code (`CLARA_POUSSIERE_DISPO
  = false`), son chemin n'a pas été repris.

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
