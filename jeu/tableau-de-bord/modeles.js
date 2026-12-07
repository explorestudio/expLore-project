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
        ordre: ['id', 'cardKind', 'collections', 'seasons', 'memorielEligible', 'name', 'type', 'poiId', 'rarity', 'supertype', 'supertype2', 'art', 'artByLevel', 'clueIcon', 'incipit'],
        nouveau: () => ({ id: '', cardKind: 'local', collections: [], name: '', type: 'Personnage', rarity: 'common', supertype: 'histoire', clueIcon: '', incipit: '' }),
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
                { cle: 'incipit', libelle: 'Accroche', sorte: 'texteLong', requis: true, traduire: true,
                  aide: 'La phrase de la carte, entre guillemets dans le jeu.' }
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

    return { carte, UNIVERS };
})();
