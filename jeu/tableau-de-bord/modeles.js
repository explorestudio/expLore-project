// ExpLore — modèles de l'éditeur de contenu (étape 3b, 07/12/2026).
//
// Un modèle décrit une sorte d'élément du contenu : ses champs, leur sorte,
// leurs règles. L'éditeur fabrique le formulaire à partir du modèle ; il ne
// connaît rien d'une carte en particulier.
//
// Sortes de champ comprises par l'éditeur :
//   texte, texteLong, emoji, identifiant, choix, multi, case, images, lieu
// Options d'un champ :
//   cle       clé dans l'objet du contenu (« _ » devant : géré par l'éditeur,
//             pas une clé de l'objet) ;
//   libelle, aide ;
//   requis    vide interdit à l'enregistrement ;
//   unique    deux éléments ne peuvent avoir la même valeur ;
//   traduire  une case « anglais » à côté (dictionnaire I18N_EN du jeu) ;
//   options   [[valeur, libellé], …] ou fonction (contenu) → liste ;
//   si        fonction (élément) → vrai si le champ s'affiche ; caché, il
//             est retiré de l'élément à l'enregistrement.
//
// ── À venir : les entrées du carnet ──
// Chaque modèle de page (bd_cases, id_card, presse_bulles…) et chaque
// entrée INTERACTIVE (objet à détacher, énigme, mini-jeu) sera un modèle
// de plus ici, avec ses champs propres. Une nouvelle sorte de champ
// (ex. « zone à toucher sur une image », « réponse attendue ») s'ajoute une
// fois à l'éditeur et sert ensuite à tous les modèles. Le jeu, lui, devra
// savoir faire vivre chaque nouveau modèle : ça, c'est du code.
'use strict';
window.MODELES = (function () {
    // Univers : définis dans le CODE du jeu (src/interface/jauge-perimetre.js,
    // SUPERTYPES). En ajouter un demande une nouvelle APK.
    const UNIVERS = [['histoire', '📜 Histoire'], ['nature', '🌿 Nature'], ['science', '⚗️ Science'], ['arts', '🎨 Arts'], ['societe', '🏛️ Société']];
    const local = (c) => c.cardKind === 'local';
    const thematique = (c) => c.cardKind === 'thematic';

    const carte = {
        nom: 'carte',
        titre: 'Carte',
        // Ordre des clés d'une carte neuve (celui des cartes existantes).
        ordre: ['id', 'cardKind', 'collections', 'seasons', 'memorielEligible', 'name', 'type', 'poiId', 'rarity', 'supertype', 'supertype2', 'art', 'artByLevel', 'clueIcon'],
        nouveau: () => ({ id: '', cardKind: 'local', collections: [], name: '', type: 'Personnage', rarity: 'common', supertype: 'histoire', clueIcon: '' }),
        sections: [
            { titre: 'Identité', champs: [
                { cle: 'name', libelle: 'Nom', sorte: 'texte', requis: true, unique: true, traduire: true,
                  aide: 'Unique : deux cartes ne portent jamais le même nom.' },
                { cle: 'id', libelle: 'Identifiant', sorte: 'identifiant', requis: true, unique: true,
                  aide: 'Choisi à la création, puis figé : les parties des joueurs s\'en servent.' },
                { cle: 'type', libelle: 'Type', sorte: 'choix', requis: true, options: [['Personnage', 'Personnage'], ['Objet', 'Objet'], ['Lieu', 'Lieu']] },
                { cle: 'rarity', libelle: 'Rareté', sorte: 'choix', requis: true,
                  // « epic » reste dans RARITY_CONFIG mais n'est plus une rareté du jeu (David, 07/12).
                  options: (C) => Object.entries(C.RARITY_CONFIG || {}).filter(([k]) => k !== 'epic').map(([k, v]) => [k, v.name || k]) },
                { cle: 'supertype', libelle: 'Univers', sorte: 'choix', requis: true, options: UNIVERS },
                { cle: 'supertype2', libelle: 'Second univers', sorte: 'choix', options: [['', '(aucun)'], ...UNIVERS] },
                { cle: 'clueIcon', libelle: 'Icône d\'indice', sorte: 'emoji', requis: true,
                  aide: 'Un emoji : il annonce la carte sur la mappe avant qu\'on la trouve.' }
            ] },
            { titre: 'Texte', champs: [
                // L'accroche (« incipit ») n'est plus affichée par le jeu : retirée
                // de l'éditeur le 11/12 (décision de David). Les textes existants
                // restent dans les données, intacts.
                { cle: '_phrase', libelle: 'Phrase de la fiche', sorte: 'texteLong', traduire: true,
                  aide: 'Affichée en bas de la fiche de la carte (CARD_FLAVOR_TEXTS). Vide : le jeu montre la phrase par défaut.' }
            ] },
            { titre: 'Visuel', champs: [
                // Une image par niveau de carte (0, 1, 2). Écrit `art` (niveau 0)
                // et, dès qu'un niveau 1 ou 2 est posé, `artByLevel` (le jeu montre
                // alors chaque image, et « à venir » pour un niveau vide).
                { cle: 'art', libelle: 'Images par niveau', sorte: 'images', niveaux: 3, dossier: 'cartes', largeur: 1080, hauteur: 1920,
                  aide: 'Portrait 9:16 (1080 × 1920), converti en WebP à l\'envoi. Avec la seule image du niveau 0, le jeu fait lui-même les trois états (voilé, à moitié, net). ' +
                        'Dès qu\'une image est posée au niveau 1 ou 2, chaque niveau montre la sienne ; un niveau resté vide affiche « à venir ». Sans aucune image, le jeu affiche l\'icône.' }
            ] },
            { titre: 'Classement', champs: [
                { cle: '_groupe', libelle: 'Paquet', sorte: 'choix', requis: true,
                  options: (C) => Object.entries(C.COLLECTIONS || {}).map(([k, v]) => [k, v.name || k]),
                  aide: 'Où la carte est rangée dans le contenu (Presqu\'île, Fourvière…).' },
                { cle: 'collections', libelle: 'Collections', sorte: 'multi',
                  options: (C) => Object.entries(C.COLLECTION_DEFS || {}).map(([k, v]) => [k, (v.icon ? v.icon + ' ' : '') + (v.name || k)]) },
                { cle: 'cardKind', libelle: 'Sorte', sorte: 'choix', requis: true,
                  options: [['local', 'Ancrée à un lieu de Lyon'], ['thematic', 'Thématique (tirée au hasard, sans lieu)']] },
                { cle: 'seasons', libelle: 'Saisons', sorte: 'multi', si: thematique, options: [['s1', 'Saison 1'], ['s2', 'Saison 2']] },
                { cle: 'memorielEligible', libelle: 'Peut sortir en mémoriel', sorte: 'case', si: thematique }
            ] },
            { titre: 'Lieu sur la mappe', si: local, champs: [
                { cle: '_lieu', libelle: 'Lieu', sorte: 'lieu', aide: 'Glisse le repère. Rayon de collecte : 60 m par défaut, 65 m dans les rues étroites.' }
            ] }
        ]
    };

    // ══════════ Mises en page des pages du carnet (JSB_ENTRIES) ══════════
    // Une par gabarit du jeu (src/carnet/pastilles.js, JSB_TEMPLATES). Les
    // champs suivent ce que le gabarit lit, rien de plus.
    // Sortes de champ propres aux mises en page (en plus de texte, texteLong,
    // case, choix, multi, emoji) :
    //   image   envoyée dans Supabase (WebP, transparence gardée) ;
    //   son     fichier audio envoyé tel quel ;
    //   nombre  (min, max, pas) ; lien (adresse web) ;
    //   objet   un groupe de champs (champs) ;
    //   liste   des éléments répétés (champs ; unite = nom d'un élément) ;
    //   textes  une liste de phrases (nb = nombre fixe).
    // Option `zones` d'une liste : ZONES À TOUCHER. L'éditeur montre l'image
    // (`image` = chemin dans la mise en page) et, pour chaque élément, des
    // repères à glisser : `points` (x, y en % de l'image ; `image` = vignette
    // du repère), `taille` (w, h en % : rectangle centré sur le 1er point,
    // poignée dans son coin). Prévu aussi pour les entrées interactives.
    // `traduire` : case anglaise (I18N_EN, clé = texte français).
    // Une ENTRÉE INTERACTIVE (objet à détacher, énigme, mini-jeu) s'ajoutera
    // ici comme un gabarit de plus ; une sorte nouvelle (zone à toucher sur
    // une image, réponse attendue…) s'ajoute une fois à l'éditeur.
    const TITRE = { cle: 'title', libelle: 'Titre de la page', sorte: 'texte', traduire: true };
    const CORPS = { cle: 'body', libelle: 'Texte propre à la mise en page', sorte: 'texteLong', traduire: true,
                    aide: 'Vide : la page reprend son texte (champ « Texte de la page » plus haut). À remplir seulement pour s\'en écarter.' };
    const DECOS = { cle: 'decorations', libelle: 'Décorations', sorte: 'multi', options: [
        ['tape_top', 'Scotch en haut'], ['tape_corner', 'Scotch en coin'], ['corner_fold', 'Coin corné'], ['paperclip_top', 'Trombone'],
        ['nebula_edge', 'Nébuleuse en marge'], ['nebula_corner', 'Nébuleuse en coin'], ['stamp_date', 'Tampon daté (millésime)'],
        ['stamp_lyon_patrimoine', 'Tampon « Lyon Patrimoine »'], ['stamp_onlylyon', 'Tampon ONLYLYON']] };
    const MILLESIME = { cle: 'stampDate', libelle: 'Millésime du tampon daté', sorte: 'texte', aide: 'Ex. 1856. Il faut aussi cocher la décoration « Tampon daté ».' };
    const CITATION = { cle: 'quote', libelle: 'Citation en pied de page', sorte: 'texte', traduire: true, aide: 'Affichée entre guillemets.' };
    const IMG = (cle, libelle, aide) => ({ cle, libelle, sorte: 'image', largeur: 1600, hauteur: 1600, aide });
    const DOSSIER = (cle, libelle) => ({ cle: cle || 'dossier', libelle: libelle || 'Dossier photo', sorte: 'objet',
        aide: 'Les vues qui s\'ouvrent en grand quand on touche l\'image. Sans vue, l\'image ne s\'ouvre pas.',
        champs: [
            { cle: 'title', libelle: 'Titre du dossier', sorte: 'texte', traduire: true },
            { cle: 'photos', libelle: 'Vues', sorte: 'liste', unite: 'Vue', reprendre: true, champs: [
                IMG('src', 'Image'), { cle: 'caption', libelle: 'Légende', sorte: 'texte', traduire: true }] }] });
    const POSTIT = { cle: 'postit', libelle: 'Post-it', sorte: 'objet', champs: [
        { cle: 'text', libelle: 'Texte du post-it', sorte: 'texteLong', traduire: true },
        { cle: 'color', libelle: 'Couleur', sorte: 'choix', options: [['yellow', 'Jaune'], ['pink', 'Rose'], ['blue', 'Bleu']] }] };
    const CASE_FRISE = (cle, libelle) => ({ cle, libelle, sorte: 'objet', champs: [
        { cle: 'icon', libelle: 'Icône', sorte: 'emoji' }, { cle: 'text', libelle: 'Événement', sorte: 'texte', traduire: true }] });

    const pages = {
        image_citation: { titre: 'Image et citation', description: 'Une photo scotchée, sa légende, le texte, une citation. Une seconde photo peut suivre le texte, avec des cartouches à toucher.',
            champs: [TITRE, IMG('image', 'Photo'), { cle: 'imageAVenir', libelle: 'Sans photo : montrer le cadre « Image à venir »', sorte: 'case' },
                { cle: 'imageCaption', libelle: 'Légende de la photo', sorte: 'texte', traduire: true }, CORPS,
                IMG('imageBelow', 'Seconde photo, sous le texte'), { cle: 'imageBelowCaption', libelle: 'Légende de la seconde photo', sorte: 'texte', traduire: true },
                { cle: 'imageBelowHotspots', libelle: 'Cartouches sur la seconde photo', sorte: 'liste', unite: 'Cartouche',
                  aide: 'Glisse les repères sur la photo, ou saisis les positions en % (0 = bord gauche ou haut, 100 = bord droit ou bas).',
                  zones: { image: 'imageBelow', points: [{ x: 'lx', y: 'ly', nom: 'Plaque' }, { x: 'x', y: 'y', nom: 'Point visé', petit: true }], taille: { w: 'w', h: 'h' } },
                  champs: [
                    { cle: 'label', libelle: 'Nom', sorte: 'texte', traduire: true }, { cle: 'text', libelle: 'Ce que dit le cartouche', sorte: 'texte', traduire: true },
                    { cle: 'lx', libelle: 'Plaque x %', sorte: 'nombre', min: 0, max: 100 }, { cle: 'ly', libelle: 'Plaque y %', sorte: 'nombre', min: 0, max: 100 },
                    { cle: 'x', libelle: 'Point visé x %', sorte: 'nombre', min: 0, max: 100 }, { cle: 'y', libelle: 'Point visé y %', sorte: 'nombre', min: 0, max: 100 },
                    { cle: 'w', libelle: 'Largeur % (plaque peinte dans la photo)', sorte: 'nombre', min: 0, max: 100 }, { cle: 'h', libelle: 'Hauteur %', sorte: 'nombre', min: 0, max: 100 }] },
                CITATION, MILLESIME, { cle: 'framesOpenDossier', libelle: 'Les photos s\'affichent en grand et ouvrent chacune sa vue (au lieu d\'une pile)', sorte: 'case' },
                DOSSIER(), DECOS] },
        image_anecdote_postit: { titre: 'Anecdote et post-it', description: 'Une image collée sur le côté, le texte qui l\'entoure, un post-it.',
            champs: [TITRE, IMG('image', 'Image'), { cle: 'imageDetoure', libelle: 'Image détourée (fond transparent, posée sans cadre)', sorte: 'case' },
                { cle: 'imageSide', libelle: 'Côté de l\'image', sorte: 'choix', options: [['', 'Droite'], ['left', 'Gauche']] }, CORPS, POSTIT, DOSSIER(), DECOS] },
        illustration_list: { titre: 'Illustration et liste', description: 'Une illustration, une liste « À observer » à côté, le texte, un post-it.',
            champs: [TITRE, IMG('image', 'Illustration'), { cle: 'listTitle', libelle: 'Titre de la liste', sorte: 'texte', traduire: true, aide: 'Vide : « À observer ».' },
                { cle: 'list', libelle: 'Éléments de la liste', sorte: 'textes', unite: 'Élément', traduire: true }, CORPS, POSTIT, DECOS] },
        two_images_compare: { titre: 'Deux images comparées', description: 'Deux images côte à côte, chacune avec son étiquette ; chaque côté peut avoir son dossier, qui défile tout seul.',
            champs: [TITRE, IMG('imageLeft', 'Image de gauche'), { cle: 'imageLeftLabel', libelle: 'Étiquette de gauche', sorte: 'texte', traduire: true },
                IMG('imageRight', 'Image de droite'), { cle: 'imageRightLabel', libelle: 'Étiquette de droite', sorte: 'texte', traduire: true },
                CORPS, CITATION, MILLESIME, DOSSIER('dossierLeft', 'Dossier de gauche'), DOSSIER('dossierRight', 'Dossier de droite'), DECOS] },
        audio_entry: { titre: 'Enregistrement audio', description: 'Une cassette à écouter (lecture au toucher), le texte, une note.',
            champs: [TITRE, CORPS, { cle: 'audio', libelle: 'Enregistrement', sorte: 'objet', champs: [
                    { cle: 'src', libelle: 'Fichier son', sorte: 'son', aide: 'MP3 ou M4A, 8 Mo au plus.' },
                    { cle: 'label', libelle: 'Étiquette de la cassette', sorte: 'texte', traduire: true }] },
                { cle: 'audioNote', libelle: 'Note sous la cassette', sorte: 'texte', traduire: true }, DECOS] },
        links_screen: { titre: 'Liens', description: 'Des liens vers un site ou une appli, qui s\'ouvrent hors du jeu.',
            champs: [TITRE, CORPS, { cle: 'bodyVoice', libelle: 'Voix du texte', sorte: 'choix', options: [['', 'Le scribe (manuscrit)'], ['org', 'Une note rapportée (police des dialogues)']] },
                { cle: 'links', libelle: 'Liens', sorte: 'liste', unite: 'Lien', champs: [
                    { cle: 'icon', libelle: 'Emoji', sorte: 'emoji' }, IMG('iconImage', 'Logo (remplace l\'emoji)'),
                    { cle: 'label', libelle: 'Libellé', sorte: 'texte', traduire: true }, { cle: 'caption', libelle: 'Sous-titre', sorte: 'texte', traduire: true },
                    { cle: 'href', libelle: 'Adresse', sorte: 'lien', aide: 'Vide : « lien à venir ».' }] },
                { cle: 'linksNote', libelle: 'Note sous les liens', sorte: 'texte', traduire: true }, DECOS] },
        timeline_page: { titre: 'Frise en deux colonnes', description: 'Une frise datée en deux colonnes ; un repère peut couvrir les deux.',
            champs: [TITRE, CORPS, CITATION, { cle: 'columns', libelle: 'Titres des deux colonnes', sorte: 'textes', nb: 2, traduire: true },
                { cle: 'timeline', libelle: 'Repères', sorte: 'liste', unite: 'Repère', champs: [
                    { cle: 'when', libelle: 'Quand', sorte: 'texte', traduire: true },
                    CASE_FRISE('left', 'Colonne de gauche'), CASE_FRISE('right', 'Colonne de droite'),
                    CASE_FRISE('both', 'Les deux colonnes à la fois (remplace les deux cases)')] },
                { cle: 'timelineNote', libelle: 'Note sous la frise', sorte: 'texte', traduire: true }, DECOS],
            // Les premières frises nommaient leurs colonnes est / ouest : même chose que left / right.
            normaliser: (e) => { for (const r of e.timeline || []) { if (r.est && !r.left) r.left = r.est; if (r.ouest && !r.right) r.right = r.ouest; delete r.est; delete r.ouest; } } },
        id_card: { titre: 'Carte d\'identité', description: 'Une carte d\'identité : timbre, nom, surnom, puis une rubrique par ligne du texte.',
            champs: [TITRE, { cle: 'idHeader', libelle: 'En-tête', sorte: 'texte', traduire: true, aide: 'Vide : « Carte d\'identité ».' },
                { cle: 'idName', libelle: 'Nom', sorte: 'texte' }, { cle: 'idAlias', libelle: 'Surnom', sorte: 'texte', traduire: true },
                IMG('stamp', 'Timbre', 'Sans image : « Timbre à venir ».'),
                { cle: 'body', libelle: 'Rubriques propres à la mise en page', sorte: 'texteLong', traduire: true,
                  aide: 'Une rubrique par ligne, « Libellé : valeur ». Vide : les lignes du texte de la page.' }, DECOS] },
        presse_bulles: { titre: 'Objet et bulles', description: 'Un objet détouré ; des bulles (photo ronde et légende) éclosent une à une, reliées à un point de l\'objet.',
            champs: [TITRE, IMG('image', 'Objet détouré (fond transparent)'), { cle: 'imageRatio', libelle: 'Proportion de l\'objet (largeur / hauteur)', sorte: 'nombre', min: 0.2, max: 5, pas: 0.01, aide: 'Calculée à l\'envoi de l\'image.' },
                { cle: 'bulles', libelle: 'Bulles', sorte: 'liste', unite: 'Bulle', aide: 'Glisse les repères sur l\'objet, ou saisis les positions en %.',
                  zones: { image: 'image', points: [{ x: 'x', y: 'y', nom: 'Bulle', image: 'src' }, { x: 'vx', y: 'vy', nom: 'Point visé', petit: true }] },
                  champs: [
                    IMG('src', 'Photo de la bulle'), { cle: 'label', libelle: 'Légende', sorte: 'texte', traduire: true },
                    { cle: 'x', libelle: 'Bulle x %', sorte: 'nombre', min: 0, max: 100 }, { cle: 'y', libelle: 'Bulle y %', sorte: 'nombre', min: 0, max: 100 },
                    { cle: 'vx', libelle: 'Point visé x %', sorte: 'nombre', min: 0, max: 100 }, { cle: 'vy', libelle: 'Point visé y %', sorte: 'nombre', min: 0, max: 100 }] },
                CORPS, IMG('portrait', 'Portrait détouré sous le texte'), { cle: 'portraitCaption', libelle: 'Légende du portrait', sorte: 'texte', traduire: true },
                DOSSIER(), DECOS] },
        portrait_detoure: { titre: 'Portrait détouré', description: 'Un portrait détouré en grand, sa légende, le texte, une note.',
            champs: [TITRE, IMG('portrait', 'Portrait détouré (fond transparent)'), { cle: 'portraitCaption', libelle: 'Légende', sorte: 'texte', traduire: true },
                CORPS, { cle: 'note', libelle: 'Note', sorte: 'texte', traduire: true }, DOSSIER(), DECOS] },
        bd_cases: { titre: 'BD qui défile', description: 'Des cases montrées une à une en grand, qui se rangent en vignettes sous la scène.',
            champs: [TITRE, { cle: 'cases', libelle: 'Cases', sorte: 'liste', unite: 'Case', champs: [
                    IMG('src', 'Image de la case'), { cle: 'legende', libelle: 'Légende (lue en anglais sous la case)', sorte: 'texte', traduire: true }] },
                CORPS, DOSSIER(), DECOS] }
    };

    // ══════════ Quêtes ══════════
    // Sortes en plus : couleur ; fige (valeur affichée, jamais modifiée : les
    // identifiants servent de clés aux sauvegardes des joueurs) ; point (lieu
    // sur la mappe : lat, lng, rayon, nom, placé sur une carte).
    // `options` peut être une fonction (contenu, objet édité) → liste.
    // `nouveau` (liste) : fabrique un élément neuf (identifiant compris).
    const ident = (prefixe) => prefixe + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const NIVEAUX = [[0, 'Niveau 0 (carte possédée)'], [1, 'Niveau 1'], [2, 'Niveau 2'], [3, 'Niveau 3 (max)']];   // MAX_LEVEL = 3
    // Scènes animées du lecteur de médias et pictogrammes de la verrière :
    // dessinés dans le CODE (src/explorium/fresque.js, VR_SCENES et VR_PICTOS).
    const SCENES = ['vitrine', 'copiste', 'cloitre', 'documents', 'rayonnages', 'quai', 'atelier', 'pile', 'routes'];
    const PICTOS = ['copiste', 'supports', 'armoire', 'presse', 'maison', 'colophon', 'rue', 'atelier', 'contrat', 'presse_arret', 'supplique', 'echafaudage', 'enclume', 'cloitre'];
    const toutesCartes = (C) => Object.values(C.COLLECTIONS || {}).flatMap(g => g.cards || []);

    // Quête locale d'une carte (LOCAL_QUESTS[id]) : des reliques à trouver sur
    // place, chacune validée par une question à choix.
    // ── Dialogues (QG, quêtes) — 11/12/2026 ──
    // Une réplique = { pnj, texte }. Mots-clés colorés : [[clé|mot]] ou
    // [[clé|mot|icone]] (clés de VN_MOTS_CLES).
    const AIDE_MOTS = 'Mot-clé coloré : [[qg|QG]] (avec son icône : [[qg|QG|icone]]). Clés : poussiere, echoppe, nebuleuse, panorama, info, parchemin, carnet, encre, pellicule, cassette, orbe, sac, qg, explorium.';
    const optionsPnj = (C) => Object.entries(C.PNJ || {}).map(([id, p]) => [id, p.nom || id]);
    const REPLIQUES = (cle, libelle, aide) => ({ cle, libelle, sorte: 'liste', unite: 'Réplique', aide,
        titreElement: (e) => e.texte, nouveau: (racine) => ({ pnj: (racine && racine.PNJ && Object.keys(racine.PNJ)[0]) || 'jeune_fille', texte: '' }), champs: [
            { cle: 'pnj', libelle: 'Qui parle', sorte: 'choix', options: optionsPnj },
            { cle: 'texte', libelle: 'Réplique', sorte: 'texteLong', traduire: true, aide: AIDE_MOTS }] });

    const queteLocale = {
        nouveau: () => ({ title: '', intro: '', steps: [] }),
        champs: [
            { cle: 'title', libelle: 'Titre de la quête', sorte: 'texte', traduire: true },
            { cle: 'intro', libelle: 'Introduction', sorte: 'texteLong', traduire: true },
            { cle: 'steps', libelle: 'Reliques à trouver', sorte: 'liste', unite: 'Relique', titreElement: (e) => e.label,
              nouveau: () => ({ id: ident('rel'), label: '', clue: '', relicIcon: '', question: '', choix: ['', '', ''], bonne: 0 }),
              champs: [
                { cle: 'label', libelle: 'Nom de la relique', sorte: 'texte', traduire: true },
                { cle: 'relicIcon', libelle: 'Icône', sorte: 'emoji' },
                { cle: 'clue', libelle: 'Indice (où chercher)', sorte: 'texteLong', traduire: true },
                { cle: 'question', libelle: 'Question posée sur place', sorte: 'texte', traduire: true },
                { cle: 'choix', libelle: 'Réponses proposées', sorte: 'textes', unite: 'Réponse', traduire: true, redessiner: true },
                { cle: 'bonne', libelle: 'Bonne réponse', sorte: 'choix', entier: true,
                  options: (C, q, el) => (el.choix || []).map((c, i) => [i, (i + 1) + '. ' + (c || '(vide)')]) }] }]
    };

    // Quête de grappe (GRAPPE_QUESTS[id]) : la BD (cases), la quête (étapes
    // géolocalisées qui débloquent des cases), la verrière de l'Explorium.
    const queteGrappe = {
        champs: [
            { cle: 'title', libelle: 'Nom de la grappe', sorte: 'texte', traduire: true },
            { cle: 'color', libelle: 'Couleur', sorte: 'couleur' },
            { cle: 'quete', libelle: 'La quête', sorte: 'objet', champs: [
                { cle: 'titre', libelle: 'Titre de la quête', sorte: 'texte', traduire: true },
                { cle: 'etapes', libelle: 'Étapes', sorte: 'liste', unite: 'Étape', titreElement: (e) => e.titre,
                  nouveau: (g) => ({ id: ident('et'), titre: '', indice: '', prerequis: [], objectifGeo: { lat: 45.7578, lng: 4.832, rayon: 80, nom: '' }, rewardCases: [] }),
                  champs: [
                    { cle: 'id', libelle: 'Identifiant', sorte: 'fige' },
                    { cle: 'titre', libelle: 'Titre', sorte: 'texte', traduire: true },
                    { cle: 'indice', libelle: 'Indice donné au joueur', sorte: 'texteLong', traduire: true },
                    { cle: 'objectifGeo', libelle: 'Où aller', sorte: 'point', aide: 'Sans lieu, le jeu affiche « Lieu à découvrir » (étapes en chantier).' },
                    { cle: 'prerequis', libelle: 'Cartes à posséder avant', sorte: 'liste', unite: 'Carte',
                      nouveau: () => ({ cardId: '', minLevel: 0 }), champs: [
                        { cle: 'cardId', libelle: 'Carte', sorte: 'choix',
                          options: (C) => [['', '(choisir)'], ['__tuto_lock__', '(fin du tutoriel)'], ...toutesCartes(C).map(c => [c.id, c.name || c.id])] },
                        { cle: 'minLevel', libelle: 'Niveau minimum', sorte: 'choix', entier: true, options: NIVEAUX }] },
                    { cle: 'rewardCases', libelle: 'Cases de BD débloquées', sorte: 'multi',
                      options: (C, g) => ((g.bd || {}).cases || []).map(c => [c.id, c.title || c.id]) },
                    { cle: 'voix', libelle: 'La Voix donne cette étape (elle reste cachée tant qu\'elle n\'a pas parlé)', sorte: 'case' },
                    { cle: 'chantier', libelle: 'En chantier (case montrée en construction, média fermé)', sorte: 'case' },
                    { cle: 'media', libelle: 'Média de l\'étape (lecteur de la verrière)', sorte: 'objet', champs: [
                        { cle: 'texteValide', libelle: 'Texte validé : le média est lisible', sorte: 'case' },
                        { cle: 'ambiance', libelle: 'Ambiance sonore (en boucle)', sorte: 'son' },
                        { cle: 'ecrans', libelle: 'Écrans', sorte: 'liste', unite: 'Écran', titreElement: (e) => e.d, champs: [
                            { cle: 's', libelle: 'Scène animée', sorte: 'choix', options: [['', '(pictogramme)'], ...SCENES.map(s => [s, s])] },
                            { cle: 'a', libelle: 'Pictogramme (sans scène)', sorte: 'choix', options: [['', '(aucun)'], ...PICTOS.map(s => [s, s])] },
                            { cle: 'd', libelle: 'Titre de l\'écran', sorte: 'texte', traduire: true },
                            { cle: 'b', libelle: 'Bandeau', sorte: 'texte', traduire: true },
                            { cle: 't', libelle: 'Texte', sorte: 'texteLong', traduire: true },
                            { cle: 'audio', libelle: 'Voix de l\'écran', sorte: 'son' },
                            { cle: 'audioFin', libelle: 'Fin de la voix (secondes)', sorte: 'nombre', min: 0, pas: 0.01,
                              aide: 'L\'écran suivant vient à cet instant.' }] }] }] }] },
            { cle: 'bd', libelle: 'La BD de la grappe', sorte: 'objet', champs: [
                { cle: 'totalCases', libelle: 'Nombre de cases prévues', sorte: 'nombre', min: 1, pas: 1 },
                { cle: 'cases', libelle: 'Cases', sorte: 'liste', unite: 'Case', titreElement: (e) => e.title,
                  nouveau: () => ({ id: ident('case'), title: '', text: '' }), champs: [
                    { cle: 'id', libelle: 'Identifiant', sorte: 'fige' },
                    { cle: 'title', libelle: 'Titre', sorte: 'texte', traduire: true },
                    { cle: 'text', libelle: 'Texte', sorte: 'texteLong', traduire: true }] }] },
            { cle: 'verriere', libelle: 'Verrière de l\'Explorium (panneaux)', sorte: 'objet',
              aide: 'Un panneau par case. Les étages et les liens entre panneaux ne s\'éditent pas encore ici.', champs: [
                { cle: 'panneaux', libelle: 'Panneaux', sorte: 'liste', unite: 'Panneau', titreElement: (e) => e.caseId, champs: [
                    { cle: 'caseId', libelle: 'Case', sorte: 'choix', options: (C, g) => [['', '(choisir)'], ...((g.bd || {}).cases || []).map(c => [c.id, c.title || c.id])] },
                    { cle: 'n', libelle: 'Numéro', sorte: 'nombre', min: 1, pas: 1 },
                    { cle: 'coul', libelle: 'Couleur', sorte: 'couleur' },
                    { cle: 'pic', libelle: 'Pictogramme', sorte: 'choix', options: [['', '(automatique)'], ...PICTOS.map(s => [s, s])] },
                    { cle: 'box', libelle: 'Cadre (x, y, largeur, hauteur)', sorte: 'nombres', nb: 4 }] }] }
        ]
    };

    // Moments du jeu qui ont un son (onglet Sons). COPIE de BRUITAGES_MOMENTS
    // dans src/base/bruitages.js : la construction du jeu échoue si elles
    // divergent. Un moment nouveau demande du code (et une APK).
    const bruitagesMoments = [
        { id: 'cristallisation',  titre: 'Carte cristallisée' },
        { id: 'niveau',           titre: 'Montée de niveau d\'une carte' },
        { id: 'poussiere',        titre: 'Ramasser : poussière' },
        { id: 'orbe',             titre: 'Ramasser : orbe' },
        { id: 'parchemin',        titre: 'Ramasser : parchemin' },
        { id: 'butin',            titre: 'Ramasser : butin' },
        { id: 'ressource',        titre: 'Ramasser : encre, pellicule, cassette' },
        { id: 'poussiere_gain',   titre: 'Poussière gagnée' },
        { id: 'poussiere_verser', titre: 'Verser la poussière' },
        { id: 'recompense',       titre: 'Récompense (quête terminée)' },
        { id: 'ouvrir',           titre: 'Ouvrir un panneau' },
        { id: 'fermer',           titre: 'Fermer un panneau' },
        { id: 'bouton',           titre: 'Bouton' },
        { id: 'carnet',           titre: 'Carnet : page ouverte' },
        { id: 'erreur',           titre: 'Impossible / erreur' },
    ];

    // Écrans qui ont une musique. COPIE de MUSIQUES_MOMENTS (src/base/musique.js).
    const musiquesMoments = [
        { id: 'mappe',      titre: 'Mappe (musique de base)' },
        { id: 'qg',         titre: 'QG' },
        { id: 'explorium',  titre: 'Explorium' },
        { id: 'collection', titre: 'Collection' },
        { id: 'carnet',     titre: 'Carnet' },
        { id: 'intro',      titre: 'Intro (cinématique)' },
    ];

    // Personnages d'origine : leur place au QG est dans le code (le QG grandira plus tard).
    const PNJ_ORIGINE = ['odile', 'samir', 'aurele', 'scientifique', 'jeune_fille'];

    // Conditions et événements des dialogues. COPIES de CONDITIONS_DIALOGUE et
    // EVENEMENTS_DIALOGUE (src/base/dialogues.js) : la construction échoue si elles
    // divergent. « valeur » : sorte du paramètre à choisir.
    const conditionsDialogue = [
        { id: 'tutoriel_termine', titre: 'Tutoriel terminé' },
        { id: 'cle_explorium',    titre: 'Clé de l\'Explorium obtenue' },
        { id: 'explorium_ouvert', titre: 'Explorium ouvert' },
        { id: 'clara_au_qg',      titre: 'Clara est au QG' },
        { id: 'scene_ricardo',    titre: 'Scène de Ricardo vue (Clara a parlé du guéridon)' },
        { id: 'grade_min',        titre: 'Grade du joueur, au moins', valeur: 'grade' },
        { id: 'carte',            titre: 'Carte collectée', valeur: 'carte' },
        { id: 'quete_terminee',   titre: 'Quête locale terminée', valeur: 'quete' },
        { id: 'etape_terminee',   titre: 'Étape de quête de grappe terminée', valeur: 'etape' },
    ];
    const evenementsDialogue = [
        { id: 'qg_accueil',             titre: 'QG : premier passage (tutoriel terminé)' },
        { id: 'qg_fauteuil_verrouille', titre: 'QG : fauteuil de l\'Explorium encore verrouillé' },
        { id: 'qg_dormeur',             titre: 'QG : on touche un dormeur' },
        { id: 'qg_sphere',              titre: 'QG : on touche l\'objet du guéridon' },
        { id: 'explorium_ouverture',    titre: 'Ouverture de l\'Explorium (devant la nébuleuse)' },
        { id: 'quete_debut',            titre: 'Quête locale : départ', valeur: 'quete' },
        { id: 'quete_fin',              titre: 'Quête locale : réussite', valeur: 'quete' },
        { id: 'etape_debut',            titre: 'Étape de grappe : acceptée', valeur: 'etape' },
        { id: 'etape_fin',              titre: 'Étape de grappe : réussie', valeur: 'etape' },
    ];
    const optionsParam = (sorte, C) => {
        if (sorte === 'grade') return (C.PLAYER_RANKS || []).map(r => [r.level, r.icon + ' ' + r.name + ' (grade ' + r.level + ')']);
        if (sorte === 'carte') return toutesCartes(C).map(c => [c.id, c.name || c.id]);
        if (sorte === 'quete') return Object.entries(C.LOCAL_QUESTS || {}).map(([id, q]) => [id, (q.title || id) + ' — ' + ((toutesCartes(C).find(c => c.id === id) || {}).name || id)]);
        if (sorte === 'etape') return Object.entries(C.GRAPPE_QUESTS || {}).flatMap(([g, gr]) => (((gr.quete || {}).etapes) || []).map(e => [g + ':' + e.id, (gr.title || g) + ' · ' + (e.titre || e.id)]));
        return [];
    };
    const sorteDe = (liste, id) => (liste.find(x => x.id === id) || {}).valeur;
    const CONDITIONS = (aide) => ({ cle: 'conditions', libelle: 'Conditions', sorte: 'liste', unite: 'Condition', aide,
        titreElement: (e) => ((conditionsDialogue.find(c => c.id === e.type) || {}).titre || e.type) + (e.inverse ? ' — pas encore' : ''),
        nouveau: () => ({ type: 'tutoriel_termine' }), champs: [
            { cle: 'type', libelle: 'Condition', sorte: 'choix', options: conditionsDialogue.map(c => [c.id, c.titre]) },
            { cle: 'valeur', libelle: 'Laquelle', sorte: 'choix', si: (r, el) => !!sorteDe(conditionsDialogue, el.type),
              entier: false, options: (C, r, el) => [['', '(choisir)'], ...optionsParam(sorteDe(conditionsDialogue, el.type), C)] },
            { cle: 'inverse', libelle: 'Inverser : vraie tant que ce n\'est PAS encore le cas', sorte: 'case' }] });

    // Fiche d'un personnage.
    const pnjFiche = { champs: [
        { cle: 'nom', libelle: 'Nom affiché', sorte: 'texte', traduire: true },
        { cle: 'role', libelle: 'Rôle (plaque)', sorte: 'texte', traduire: true },
        { cle: 'couleur', libelle: 'Couleur (plaque, fond et bordure du dialogue)', sorte: 'couleur' },
        { cle: 'couleurDialogue', libelle: 'Couleur du nom dans le dialogue', sorte: 'couleur' },
        { cle: 'portrait', libelle: 'Portrait', sorte: 'image', largeur: 1200, hauteur: 1600, aide: 'En pied, fond transparent. Pour Clara, vide = ses expressions du tutoriel.' },
        { cle: 'presence', libelle: 'Présence dans le jeu', sorte: 'objet', champs: [
            { cle: 'ville', libelle: 'À un point précis de la ville', sorte: 'objet', champs: [
                { cle: 'actif', libelle: 'Oui, il se tient à un endroit', sorte: 'case' },
                { cle: 'point', libelle: 'Où', sorte: 'point', si: (r, el) => !!el.actif, aide: 'Le rayon est la distance d\'où le joueur peut lui parler (40 m conseillés).' },
                CONDITIONS('Il n\'est là que si toutes ces conditions sont remplies.')].map(ch => ch.cle === 'conditions' ? Object.assign({}, ch, { si: (r, el) => !!el.actif }) : ch) },
            { cle: 'apparition', libelle: 'Il apparaît près du joueur', sorte: 'objet', champs: [
                { cle: 'actif', libelle: 'Oui, il surgit près du joueur quand ses conditions deviennent vraies', sorte: 'case' },
                { cle: 'distance', libelle: 'À quelle distance du joueur', sorte: 'choix', entier: true, si: (r, el) => !!el.actif,
                  options: [[20, '20 m'], [30, '30 m'], [40, '40 m'], [60, '60 m'], [80, '80 m'], [120, '120 m']] },
                { cle: 'uneFois', libelle: 'Une seule fois (plus jamais après lui avoir parlé)', sorte: 'case', si: (r, el) => !!el.actif },
                CONDITIONS('Il apparaît (une fois par session) dès que toutes ces conditions sont remplies ; il repart au bout de 15 min.')].map(ch => ch.cle === 'conditions' ? Object.assign({}, ch, { si: (r, el) => !!el.actif }) : ch) },
        ] },
    ] };
    const pnjNouveau = () => ({ nom: 'Nouveau personnage', role: '', couleur: '#c9a45c', couleurDialogue: '#e0b25a', portrait: '',
        presence: { qg: false, ville: { actif: false, point: null, conditions: [{ type: 'tutoriel_termine' }] },
                    apparition: { actif: false, conditions: [{ type: 'tutoriel_termine' }], distance: 40, uneFois: true } } });

    // Un dialogue.
    const dialogue = { champs: [
        { cle: 'titre', libelle: 'Titre (pour toi, jamais affiché au joueur)', sorte: 'texte' },
        { cle: 'declencheur', libelle: 'Quand est-il joué ?', sorte: 'objet', champs: [
            { cle: 'type', libelle: 'Déclencheur', sorte: 'choix', options: [['routine', 'Routine : quand le joueur parle à un personnage'], ['evenement', 'Événement : un moment du jeu']] },
            { cle: 'lieu', libelle: 'Où', sorte: 'choix', si: (r, el) => el.type === 'routine', options: [['qg', 'Au QG'], ['ville', 'En ville']] },
            { cle: 'pnj', libelle: 'À qui le joueur parle', sorte: 'choix', si: (r, el) => el.type === 'routine', options: optionsPnj },
            { cle: 'evenement', libelle: 'Quel moment', sorte: 'choix', si: (r, el) => el.type === 'evenement', options: evenementsDialogue.map(e => [e.id, e.titre]) },
            { cle: 'quete', libelle: 'Quelle quête', sorte: 'choix', si: (r, el) => el.type === 'evenement' && sorteDe(evenementsDialogue, el.evenement) === 'quete',
              options: (C) => [['', '(choisir)'], ...optionsParam('quete', C)] },
            { cle: 'etape', libelle: 'Quelle étape', sorte: 'choix', si: (r, el) => el.type === 'evenement' && sorteDe(evenementsDialogue, el.evenement) === 'etape',
              options: (C) => [['', '(choisir)'], ...optionsParam('etape', C)] },
        ] },
        CONDITIONS('Le dialogue n\'est joué que si toutes ces conditions sont remplies. Pour une routine, c\'est le premier dialogue valable (dans l\'ordre de la liste) qui est joué.'),
        { cle: 'mode', libelle: 'Façon de jouer', sorte: 'choix', si: (r) => (r.declencheur || {}).type === 'routine',
          options: [['suite', 'Toutes les répliques d\'un coup'], ['une_par_une', 'Une réplique à chaque fois, en boucle']] },
        REPLIQUES('repliques', 'Répliques', 'Chaque réplique peut être dite par un personnage différent (échanges).'),
    ] };

    return { carte, UNIVERS, pages, queteLocale, queteGrappe, bruitagesMoments, musiquesMoments, REPLIQUES,
             conditionsDialogue, evenementsDialogue, pnjFiche, pnjNouveau, dialogue, PNJ_ORIGINE };
})();
