        // ══════════════════════════════════════════════
        // PANNEAUX D'INFORMATION
        // complexity: 'simple' (1-2 slots), 'moyen' (3-4 slots, 1 spécial), 'important' (5 slots, 2 spéciaux)
        // slot.special: null | { type:'meteo', condition:'rain'|'night'|'fog'|'sun' }
        // ══════════════════════════════════════════════
        const PANNEAU_POINTS = CONTENU.PANNEAU_POINTS;

        let panneauState = {};

        // ── Statistiques de lecture (test 2) ──
        // Savoir si les gens lisent est une question ouverte du produit : on compte
        // les OUVERTURES (panneau, écoute, panorama, fiche info, parchemin) et, à
        // part, les validations (parchemin inséré, photo prise). Sauvegardé ; lisible
        // depuis le panneau de test (📊) et la console.
        // { ouvertures: { 'panneau:pan_merciere': { n, premiere, derniere } }, validations: {…} }
        let lectureStats = { ouvertures: {}, validations: {} };
        function compterLecture(genre, cle) {
            try {
                const t = lectureStats[genre] || (lectureStats[genre] = {});
                const e = t[cle] || (t[cle] = { n: 0, premiere: Date.now(), derniere: 0 });
                e.n++; e.derniere = Date.now();
            } catch (_) {}
        }
        function testAfficherLectures() {
            const lignes = [];
            ['ouvertures', 'validations'].forEach(g => Object.entries(lectureStats[g] || {})
                .forEach(([k, v]) => lignes.push({ genre: g, cle: k, n: v.n, premiere: new Date(v.premiere).toLocaleTimeString() })));
            console.table(lignes);
            const tot = g => Object.values(lectureStats[g] || {}).reduce((a, v) => a + v.n, 0);
            showToast('📊 ' + tot('ouvertures') + ' ouvertures · ' + tot('validations') + ' validations (détail en console)');
            return lignes;
        }
        const PANNEAU_RADIUS = 40;
        let currentNearbyPanneau = null;
        let panneauMarkers = [];
        let currentPanneauScreen = null;

