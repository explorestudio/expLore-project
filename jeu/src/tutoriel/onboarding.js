        // ══════════════════════════════════════
        //  ONBOARDING
        // ══════════════════════════════════════

        // ── Carte tutoriel ──
        const OB_TUTORIAL_CARD = CONTENU.OB_TUTORIAL_CARD

        // ════════════════════════════════════════════════════════════════
        // Visuels multi-niveaux
        // Une carte peut déclarer `artByLevel` : un visuel par niveau, révélé
        // à mesure qu'elle progresse. Aucune ne le fait pour l'instant —
        // toutes retombent sur `card.art`, sans changement de comportement.
        // ════════════════════════════════════════════════════════════════
        // Lot 4 (playtest) : ratio des visuels de cartes, portrait, 9 de large pour
        // 16 de haut (production : 1080 × 1920). Seul réglage à modifier : le CSS
        // le lit dans --card-ratio (écran « Carte obtenue », .ritual-cadre).
        const CARD_VISUAL_RATIO = 9 / 16;
        try { document.documentElement.style.setProperty('--card-ratio', String(CARD_VISUAL_RATIO)); } catch (e) {}

        // Icône du type « Objet » (David, 19/10) : un cube générique, faces grises
        // et contour sombre comme 👤 et 🏛️ (le carton 📦 ne convenait pas).
        const TYPE_ICONE_OBJET = '<svg class="type-cube" viewBox="0 0 24 24" aria-hidden="true">'
            + '<path d="M12 2.8 20.5 7.4 12 12 3.5 7.4Z" fill="#e5e7eb"/>'
            + '<path d="M3.5 7.4 12 12v9.2l-8.5-4.6Z" fill="#9ca3af"/>'
            + '<path d="M20.5 7.4 12 12v9.2l8.5-4.6Z" fill="#6b7280"/>'
            + '<path d="M12 2.8 20.5 7.4v9.2L12 21.2 3.5 16.6V7.4ZM3.5 7.4 12 12l8.5-4.6M12 12v9.2" fill="none" stroke="#1f2937" stroke-width="1.3" stroke-linejoin="round"/></svg>';
        // Icône du type « Personnage » dans le cadre (David, 24/10) : 👤 est trop
        // sombre sur la plaque ; même facture que le cube, faces claires, contour sombre.
        const TYPE_ICONE_PERSONNAGE = '<svg class="type-cube" viewBox="0 0 24 24" aria-hidden="true">'
            + '<path d="M4.2 21.2c0-4.9 3.5-8 7.8-8s7.8 3.1 7.8 8Z" fill="#cbd5e1" stroke="#1f2937" stroke-width="1.3" stroke-linejoin="round"/>'
            + '<circle cx="12" cy="7.6" r="4.3" fill="#f1f5f9" stroke="#1f2937" stroke-width="1.3"/></svg>';
        function _typeIcone(card) {
            return { 'Personnage': TYPE_ICONE_PERSONNAGE, 'Objet': TYPE_ICONE_OBJET, 'Lieu': '🏛️' }[card && card.type] || '❖';
        }
        // Type de la carte dans le carré du haut du cadre (fiche et Carte obtenue, 24/10)
        function _ficheTypeIcone(racine, card) {
            const el = document.querySelector(racine + ' .fiche-type-icone');
            if (el) el.innerHTML = _typeIcone(card);
        }

        function getCardArtForLevel(card, level) {
            if (!card) return null;
            const byLevel = card.artByLevel;
            if (Array.isArray(byLevel) && byLevel[level]) return byLevel[level];
            return card.art || null;
        }

        // Niveau courant de la carte (0 si inconnue / non collectée)
        function _otCardLevel(card) {
            if (!card) return 0;
            const cl = (typeof cardLevels === 'object') ? cardLevels[card.id] : null;
            return cl ? (cl.level || 0) : 0;
        }

        // Nombre de visuels débloqués : un visuel l'est si son index ≤ niveau courant.
        // 0 si la carte n'a pas de visuels multiples (→ pas de rangée du tout).
        function _otVisualCount(card) {
            if (!card) return 0;
            const total = Array.isArray(card.artByLevel) ? card.artByLevel.length : OT_NIVEAUX_AUTO;
            return Math.min(total, _otCardLevel(card) + 1);
        }

        // ── Trois niveaux pour toutes les cartes (demande de David, 14/10) ──
        // Une carte sans `artByLevel` reçoit trois états automatiques de son visuel
        // unique (illustration ou, à défaut, emoji) : voilé, à moitié, net. Ils se
        // débloquent comme les visuels des clefs de la ville (même rangée de
        // pastilles). Déclarer `artByLevel` sur la carte les remplace par ses images.
        const OT_NIVEAUX_AUTO = 3;
        function _otNiveauxAuto(card) { return !!card && !Array.isArray(card.artByLevel); }
        // Pose l'état idx sur l'illustration de la fiche (classe .ot-auto-N, cf. CSS).
        function _otAppliquerEtatAuto(card, idx) {
            const holder = document.getElementById('cardArtContainer');
            if (!holder) return;
            for (let i = 0; i < OT_NIVEAUX_AUTO; i++) holder.classList.remove('ot-auto-' + i);
            if (_otNiveauxAuto(card)) holder.classList.add('ot-auto-' + Math.max(0, Math.min(OT_NIVEAUX_AUTO - 1, idx)));
            const aVenir = _otAVenir(card, idx);
            holder.classList.toggle('ot-a-venir', aVenir);
            const cadre = document.getElementById('cardArtAVenir');
            if (cadre) {
                const n = Math.max(0, Math.min(OT_NIVEAUX_AUTO - 1, idx));
                for (let i = 0; i < OT_NIVEAUX_AUTO; i++) cadre.classList.toggle('neb-' + i, aVenir && i === n);
                const niv = document.getElementById('cardArtAVenirNiv');
                if (niv) niv.textContent = aVenir ? TF('Niveau %1', n) : '';
            }
        }
        // Niveau sans image propre : au-delà du niveau 0 pour une carte à visuel
        // unique, une case vide (null) de artByLevel, ou un niveau 0 sans illustration.
        function _otAVenir(card, idx) {
            if (!card) return false;
            if (idx <= 0) return !getCardArtForLevel(card, 0);
            return Array.isArray(card.artByLevel) ? !card.artByLevel[idx] : true;
        }
        let _obDone        = false;
        let _villeDuLivreUnlocked = false;  // true quand le rendez-vous Bellecour est validé → POI du parcours visibles
        // ── Hub du QG (indextest) : clé et porte de l'Explorium ──
        let _hubExploriumKey      = false;  // clé obtenue
        let _hubExploriumOpened   = false;  // porte ouverte depuis le QG, cadenas levé
        let _hubPadlockPopPending = false;  // animation de chute du cadenas à jouer
        let _hubWelcomeSeen       = false;  // accueil d'Odile déjà joué
        let _hubJfSceneVue        = false;  // la jeune fille a parlé de l'Explorium au QG
        let _hubVaultNotifPending = false;  // pastille Explorium retenue pendant le verrouillage
        function _hubExploriumLocked() { return !_hubExploriumOpened; }
        // Explorium ouvert ET révélé par le tutoriel (section 17, ou tutoriel fini).
        function _exploriumAccessible() { return !_hubExploriumLocked() && uiEstRevele('explorium'); }
        let _obAct2Done    = false;
        let _obAct3Done    = false;
        // La mappe doit se réveiller dès la collecte de la carte tutoriel, pas à la fin du
        // tutoriel : le joueur a besoin des zones de capture, des bannières de collecte et
        // des marqueurs actifs avant le dernier dialogue. _obDone ne passe à true qu'à ce
        // dernier dialogue — trop tard. _obAct2Done marque le bon moment.
        function _obMapActive() { return _obDone || _obAct2Done; }

        // ── Verrou du terrain ────────────────────────────────────────────────
        // Rien de ramassable ni de consultable n'existe sur la mappe tant que le
        // tutoriel n'est pas allé à son terme OU n'a pas été passé. _obMapActive()
        // ne suffisait pas : il bascule dès la collecte de la carte tutoriel, donc
        // en plein parcours guidé — la ville se peuplait pendant que la jeune fille
        // demandait au joueur de s'occuper d'une seule carte.
        //
        // Seule exception, volontaire : l'échoppe du tutoriel (bazar_tuto, posée
        // avec alwaysVisible), sans laquelle l'étape des fournitures serait bloquée.
        // Le joueur a de la poussière en réserve dès le départ : rien d'autre ne lui
        // manque pendant le guide.
        // Test Bellecour, section 12 : le terrain s'ouvre dès le retour sur la
        // mappe après la section 11 (« La mappe affiche désormais tous les points
        // d'intérêt »), avant la fin du tutoriel (section 18). Le périmètre du
        // test en limite l'affichage (cf. _perimetreFiltrerMarqueurs).
        // A3 (David, 19/10) : le terrain (périmètre + POI) n'apparaît qu'au bout du
        // tunnel de fin de section 12 — journal de quête, puis jumelles — à la
        // première vue haute (_tutoSection14, `_tutoEtat.terrain`). Avant, la
        // mappe est vide. Parties déjà plus loin : s14 dite, ou section 15+.
        function _obFieldOpen() {
            if (_obDone) return true;
            try {   // déclarés plus bas
                return _tutoSection >= 15
                    || (_tutoSection >= 12 && !!(_tutoEtat && (_tutoEtat.terrain || _tutoEtat.s14)));
            } catch (e) { return false; }
        }

        // Seconde exception : l'Office du Tourisme. Il paraît avec les ressources du
        // tutoriel (à la collecte des clefs de la ville), seul POI de la ville
        // visible avant la fin du tuto — un joueur curieux peut aller le chercher.
        const OB_POI_TUTO = 'office_tourisme';
        // Brief Bellecour (global) : l'Office du Tourisme est RETIRÉ du tutoriel.
        // Il redevient un point d'intérêt ordinaire une fois le tutoriel fini
        // (_obDone) : plus d'exception pendant le guide.
        // Section 4 : pendant le tutoriel, une seule exception — « l'autre carte
        // non collectée » (cf. _tutoAutrePoi), visible et collectable dès la
        // première ouverture de la carte des clefs.
        function _obPoiOuvert(poi) {
            if (_obFieldOpen()) return true;
            const autre = (typeof _tutoAutrePoi === 'function') ? _tutoAutrePoi() : null;
            return !!(autre && poi && poi.id === autre.id);
        }
        // Tant que le tutoriel dure, le marqueur de l'Office du Tourisme reste
        // caché ; celui de « l'autre carte » s'affiche tant qu'elle n'est pas
        // collectée.
        function _obMontrerPoiTuto() {
            if (_obFieldOpen() || typeof poiMarkers === 'undefined') return;
            const m = poiMarkers.find(({ poi }) => poi.id === OB_POI_TUTO);
            if (m) m.el.style.display = 'none';
            const autre = (typeof _tutoAutrePoi === 'function') ? _tutoAutrePoi() : null;
            if (!autre) return;
            const ma = poiMarkers.find(({ poi }) => poi.id === autre.id);
            if (ma) {
                const montrer = !collectedCards.includes(autre.localCardId);
                ma.el.style.display = montrer ? 'block' : 'none';
                if (montrer) ma.el.removeAttribute('data-ob-hidden');
            }
        }

