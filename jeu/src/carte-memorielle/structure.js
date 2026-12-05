        // ══════════════════════════════════════════════════════════════
        // CARTE MÉMORIELLE v4
        // - 4 zones géographiques de Lyon
        // - Grappes narratives qui traversent les zones
        // - Couleur = grappe narrative, pas type de carte
        // ══════════════════════════════════════════════════════════════

        // ── Grappes narratives (histoires) ──
        const MINDMAP_ZONES = [
            {
                id: 'mesure_monde',
                color: '#38bdf8',
                // Nœud central: tc_microscope | Satellites: tc_darwin, tc_linne, tc_marie_curie, card15, tc_herbier
                requiredCards: ['tc_microscope', 'tc_darwin', 'tc_linne', 'tc_marie_curie', 'card15', 'tc_herbier'],
                nodeCard: 'tc_microscope',
                title: 'La mesure du monde',
                icon: '🔬',
                artBg: 'linear-gradient(135deg, #001a2e 0%, #003a5c 100%)',
                mediaTypes: ['🔬 Science', '🌿 Vivant'],
                whisper: 'Un instrument, et soudain l\'invisible devient visible...',
                text: "Linné a nommé le vivant. Darwin a compris qu'il évoluait. Marie Curie a vu à l'intérieur de la matière. L'horloge astronomique de Saint-Jean mesure le ciel. Et partout, le microscope — cette lunette tournée vers l'infiniment petit — a rendu visible ce que l'œil ne peut voir. Observer, mesurer, classer : trois gestes qui ont construit la science moderne.",
                fragments: [
                    { cardId: 'tc_microscope', text: 'L\'invisible devient visible...' },
                    { cardId: 'tc_linne',      text: 'le vivant reçoit un nom.' },
                    { cardId: 'tc_darwin',     text: 'Il change selon le temps.' },
                    { cardId: 'tc_marie_curie',text: 'La matière révèle ses secrets.' },
                    { cardId: 'card15',        text: 'Lyon mesure les étoiles.' },
                    { cardId: 'tc_herbier',    text: 'La plante survit en devenant papier.' },
                ],
            },
            {
                id: 'memoire_formes',
                color: '#f472b6',
                // Nœud central: tc_masque | Satellites: tc_commedia, card4, tc_moliere, card2, tc_imprimerie
                requiredCards: ['tc_masque', 'tc_commedia', 'card4', 'tc_moliere', 'card2', 'tc_imprimerie'],
                nodeCard: 'tc_masque',
                title: 'La mémoire des formes',
                icon: '🎭',
                artBg: 'linear-gradient(135deg, #1a0020 0%, #4a0060 100%)',
                mediaTypes: ['🎨 Arts', '📽️ Image'],
                whisper: 'Un masque pour jouer mille vies, une image pour fixer l\'instant...',
                text: "La Commedia dell'arte a engendré Guignol à Lyon et Punch à Londres. Molière a fait du théâtre une arme contre le pouvoir. Les Frères Lumière ont capturé le mouvement en image. Et partout, le masque — ce visage en bois qui cache un visage pour en révéler cent autres. Représenter, fixer, transmettre la forme des choses : c'est ainsi que l'humanité s'est souvenue d'elle-même.",
                fragments: [
                    { cardId: 'tc_masque',    text: 'Un visage en bois...' },
                    { cardId: 'tc_commedia',  text: 'devient mille personnages.' },
                    { cardId: 'card4',        text: 'Lyon invente le sien.' },
                    { cardId: 'tc_moliere',   text: 'Le théâtre défie le pouvoir.' },
                    { cardId: 'card2',        text: 'L\'image se met en mouvement.' },
                    { cardId: 'tc_imprimerie',text: 'La forme devient multiple.' },
                ],
            },
            {
                id: 'pouvoir_lieux',
                color: '#fb923c',
                // Nœud central: tc_cabinet | Satellites: tc_bibliotheque, tc_academie, card17, card21, card12
                requiredCards: ['tc_cabinet', 'tc_bibliotheque', 'tc_academie', 'card17', 'card21', 'card12'],
                nodeCard: 'tc_cabinet',
                title: 'Le pouvoir des lieux',
                icon: '🗄️',
                artBg: 'linear-gradient(135deg, #1a0800 0%, #4a2000 100%)',
                mediaTypes: ['🏛️ Patrimoine', '🌍 Savoir'],
                whisper: 'Avant les musées, un prince rassemblait le monde dans une salle...',
                text: "Les cabinets de curiosités rassemblaient cornes de licorne et mâchoires de géant — tout était vrai. Alexandrie brûla, mais ses livres survécurent dans d'autres bibliothèques. L'Académie des Sciences de Colbert décida de mesurer la Terre — et se trompa, puis se corrigea. Le Jardin des Curiosités de Lyon, le Musée des Confluences : ces lieux sont les héritiers de cette obsession — construire un espace pour que le savoir ne meure pas.",
                fragments: [
                    { cardId: 'tc_cabinet',     text: 'Un prince rassemble le monde...' },
                    { cardId: 'tc_bibliotheque',text: 'La mémoire cherche un abri.' },
                    { cardId: 'tc_academie',    text: 'L\'institution mesure et corrige.' },
                    { cardId: 'card17',         text: 'Lyon cultive sa curiosité.' },
                    { cardId: 'card21',         text: 'Les confluences se rencontrent.' },
                    { cardId: 'card12',         text: 'La pierre se souvient de Rome.' },
                ],
            },
            {
                id: 'meta',
                color: '#fbbf24',
                requiredCards: [],
                isMeta: true,
                title: 'Ce que nous transmettons',
                icon: '✨',
                artBg: 'linear-gradient(135deg, #0a0a1a 0%, #1a0a2e 40%, #0a1a0a 70%, #1a0800 100%)',
                mediaTypes: ['📖 Histoire complète', '🏆 Saison 1'],
                whisper: 'Quatre gestes humains. Une seule ambition.',
                text: "Observer le monde. Le représenter. Bâtir des lieux pour le garder. Trouver des passeurs pour le transmettre. Depuis des millénaires, l'humanité répète ces quatre gestes — à Lyon comme partout ailleurs. L'horloge de Saint-Jean mesure le même ciel que Linné décrivait. Guignol porte le même masque que la Commedia dell'arte. Les Frères Lumière ont fait pour l'image ce que Gutenberg avait fait pour le texte. Et chaque bibliothèque brûlée a été reconstruite ailleurs. Ce que nous transmettons n'est pas un objet — c'est le geste même de transmettre.",
                cinematique: true,
            },
        ];
        // Couleur narrative d'une carte (prend la première grappe trouvée)
        function getCardNarrativeColor(cardId) {
            for (const zone of MINDMAP_ZONES) {
                if (zone.isMeta) continue;
                if (zone.requiredCards.includes(cardId)) return zone.color;
            }
            return '#6b7280';
        }
        function isZoneWhispered(zone) {
            if (mindmapState.unlockedSubstories.has(zone.id)) return false;
            if (zone.nodeCard) return collectedCards.includes(zone.nodeCard);
            return zone.requiredCards.some(c => collectedCards.includes(c));
        }


        // Toutes les grappes auxquelles appartient une carte (pour card11 partagée)
        function getCardZones(cardId) {
            return MINDMAP_ZONES.filter(z => !z.isMeta && z.requiredCards.includes(cardId));
        }

        // ── Zones géographiques ──
        // Formes polygonales inspirées de la vraie géographie lyonnaise
        // Les cartes sont positionnées selon leur vrai emplacement dans la ville
        const GEO_ZONES = CONTENU.GEO_ZONES;


        const MM_ACTORS = {
            // ── Grappe passeurs (vert) ──
            tc_gutenberg:    { idleEntryIndex: 0, triggerHiddenPoint: 'hp1', moveTo: { x: 0.50, y: 0.55 } },
            tc_bibliotheque: { idleEntryIndex: 0, triggerHiddenPoint: 'hp5', moveTo: { x: 0.86, y: 0.22 } },
            tc_ibn_battuta:  { idleEntryIndex: 0, triggerHiddenPoint: 'hp3', moveTo: { x: 0.72, y: 0.48 } },
            tc_imprimerie:   { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
            card18:          { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
            card1:           { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },

            // ── Grappe mesure_monde (bleu) ──
            tc_microscope:   { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
            tc_linne:        { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
            tc_darwin:       { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
            tc_marie_curie:  { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
            tc_herbier:      { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
            card15:          { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },

            // ── Grappe memoire_formes (rose) ──
            tc_masque:       { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
            tc_commedia:     { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
            tc_moliere:      { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
            card4:           { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
            card2:           { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },

            // ── Grappe pouvoir_lieux (orange) ──
            tc_cabinet:      { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
            tc_academie:     { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
            card17:          { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
            card21:          { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
            card12:          { idleEntryIndex: 0, triggerHiddenPoint: null,  moveTo: null },
        };
        let actorArrivedSet  = new Set();
        let activeActorMoves = [];
        let pendingGrappeLumens = [];

        // ── Griffarins (acteur non-carte, grappe "ville du livre") ──
        // Pas une carte : pas de slot dans COLLECTIONS. Ils s'éclairent dans
        // l'Explorium par accumulation — dès que ≥2 cartes de la grappe sont
        // stabilisées à C1 ou plus (doc "grappe_lyon_ville_du_livre", section 4).
        // Place Bellecour sortie de la grappe (brief « ville du livre », 1er nov.).
        const VDL_CARD_IDS = ['card_louise_labe', 'card_gryphe', 'card13', 'card_dolet', 'card_presse_gutenberg', 'card_palais_st_jean'];
        function griffarinsUnlocked() {
            const stabilized = VDL_CARD_IDS.filter(id => {
                const cl = cardLevels[id];
                return cl && cl.level >= 1;
            });
            return stabilized.length >= 2;
        }

