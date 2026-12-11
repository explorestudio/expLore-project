        // ══════════════════════════════════════════════════════════════
        // JAUGE DE PROGRESSION DU PÉRIMÈTRE (test Bellecour, section 13)
        // ══════════════════════════════════════════════════════════════
        // Même logique que les jauges de quartier : 100 % = tout ce que contient
        // le périmètre. Le testeur ne l'atteindra pas en une heure, et ce n'est
        // pas le but : la jauge doit bouger de façon visible sans se remplir.
        //
        // Inventaire du périmètre (TEST_PERIMETER, listes fixes ; les ressources
        // du tutoriel, posées autour du joueur, sont exclues) :
        //   cartes     12 : 1 légendaire (card6), 8 rares, 3 communes
        //   visites     6 : 4 panoramas, 1 point d'information, 1 échoppe
        //   ressources 42 : 22 poussières, 3 orbes, 5 parchemins,
        //                   7 ressources de carnet, 5 mystères
        //                   (échos exclus : non collectables, ECHOES_DISABLED)
        //
        // Refonte du 16/10 (demande de David) : les pages de carnet ne comptent
        // plus. La jauge mesure l'exploration du terrain : cartes, lieux,
        // ressources. Poids : carte 10, visite 3, ressource 1
        //   total = 120 + 18 + 42 = 180
        //
        // Session type (1 h, 1,5 à 2 km avec arrêts) :
        //   4 cartes (40) + 4 visites (12) + 10 ressources (10) = 62 → 34 %
        //   basse : 3 / 3 / 8 → 47 → 26 % · haute : 5 / 5 / 12 → 79 → 44 %
        //
        // Recalibrer après le test : l'événement perimeter_progress du journal
        // donne le détail (cartes, visites, ressources) à chaque palier.
        //
        // Une ressource ou une visite comptée le reste : les listes de collecte
        // se vident à la réapparition (3 min), d'où le registre _jaugeVus, relevé
        // toutes les 5 s et à chaque jaugePerimetreMaj().
        const JAUGE_POIDS = { carte: 10, visite: 3, ressource: 1 };
        const JAUGE_VUS_KEY = 'explore_jauge_vus';
        let _jaugeInventaire = null;
        let _jaugeVus = { ressources: {}, visites: {} };
        let _jaugeDernierPct = null;
        try {
            const raw = localStorage.getItem(JAUGE_VUS_KEY);
            if (raw) _jaugeVus = Object.assign({ ressources: {}, visites: {} }, JSON.parse(raw));
        } catch (e) {}

        function _jaugeConstruireInventaire() {
            const dans = o => o && typeof o.lat === 'number' && !o.tuto && !/tuto/.test(o.id || '')
                && dansPerimetreTest(o.lat, o.lng);
            const ids = arr => (arr || []).filter(dans).map(o => o.id);
            const cartes = POIS.filter(p => !p.disabled && dans(p)).map(p => p.localCardId).filter(Boolean);
            return {
                cartes,
                visites: [...ids(INFO_POINTS), ...ids(PANNEAU_POINTS), ...ids(BAZAR_POINTS)],
                ressources: [...ids(DUST_POINTS), ...ids(ORB_POINTS), ...ids(SCROLL_POINTS),
                             ...ids(CARNET_RESOURCE_POINTS), ...ids(LOOT_POINTS),
                             ...(ECHOES_DISABLED ? [] : ids(ECHO_POINTS))]
            };
        }
        function _jaugeInv() {
            if (!_jaugeInventaire) _jaugeInventaire = _jaugeConstruireInventaire();
            return _jaugeInventaire;
        }

        // Note ce qui est ramassé ou visité en ce moment, avant que la réapparition ne l'efface.
        function _jaugeRelever() {
            const inv = _jaugeInv();
            let neuf = false;
            const ramasses = new Set([
                ...Object.keys(typeof poiCollectedAt === 'object' ? poiCollectedAt : {}),
                ...Object.values(POI_KIND_ARRAYS).flatMap(get => { try { return get() || []; } catch (e) { return []; } })
            ]);
            inv.ressources.forEach(id => {
                if (!_jaugeVus.ressources[id] && ramasses.has(id)) {
                    _jaugeVus.ressources[id] = Date.now(); neuf = true;
                    // Compteur « ressources ramassées » de l'onglet sessions du Sheet
                    if (typeof journalLog === 'function') journalLog('resource_collected', { ressource: id });
                }
            });
            const echoppeOuverte = (() => {
                const el = document.getElementById('bazarScreen');
                return el && /translateY\(0/.test(el.style.transform) && currentNearbyBazar ? currentNearbyBazar.id : null;
            })();
            const infoVus = new Set((visitedPoints || []).filter(v => v.type === 'info' || v.type === 'panorama').map(v => v.ref));
            inv.visites.forEach(id => {
                if (_jaugeVus.visites[id]) return;
                if (infoVus.has(id) || isPanoramaTaken(id) || isPanneauCompleted(id) || echoppeOuverte === id) {
                    _jaugeVus.visites[id] = Date.now(); neuf = true;
                }
            });
            if (neuf) { try { localStorage.setItem(JAUGE_VUS_KEY, JSON.stringify(_jaugeVus)); } catch (e) {} }
        }

        // Détail du calcul : { pct, faits, total, cartes, visites, ressources }.
        function jaugePerimetreDetail() {
            const inv = _jaugeInv();
            const P = JAUGE_POIDS;
            const cartes     = inv.cartes.filter(id => collectedCards.includes(id)).length;
            const visites    = inv.visites.filter(id => _jaugeVus.visites[id]).length;
            const ressources = inv.ressources.filter(id => _jaugeVus.ressources[id]).length;
            const total = inv.cartes.length * P.carte + inv.visites.length * P.visite + inv.ressources.length * P.ressource;
            const faits = cartes * P.carte + visites * P.visite + ressources * P.ressource;
            return { pct: total ? Math.round(100 * faits / total) : 0, faits, total, cartes, visites, ressources };
        }

        // Relève, recalcule et met l'affichage à jour. À appeler après un gain.
        function jaugePerimetreMaj() {
            if (typeof POIS === 'undefined' || typeof collectedCards === 'undefined') return null;
            _jaugeRelever();
            const d = jaugePerimetreDetail();
            if (_perimetreLibelle) {
                const el = _perimetreLibelle.getElement();
                let jauge = el.querySelector('.perimetre-jauge');
                if (!jauge) {
                    jauge = document.createElement('div');
                    jauge.className = 'perimetre-jauge';
                    jauge.innerHTML = '<div class="perimetre-jauge-barre"><div class="perimetre-jauge-rempli"></div></div>'
                        + '<div class="perimetre-jauge-pct">0%</div>';
                    el.appendChild(jauge);
                }
                jauge.querySelector('.perimetre-jauge-rempli').style.width = d.pct + '%';
                jauge.querySelector('.perimetre-jauge-pct').textContent = d.pct + '%';
            }
            if (_jaugeDernierPct !== null && d.pct !== _jaugeDernierPct && typeof journalLog === 'function') {
                journalLog('perimeter_progress', { pct: d.pct, cartes: d.cartes, visites: d.visites, ressources: d.ressources });
            }
            _jaugeDernierPct = d.pct;
            return d.pct;
        }
        setInterval(jaugePerimetreMaj, 5000);

        // Menu test : détail du calcul.
        function testJaugePerimetre() {
            const d = jaugePerimetreMaj() === null ? null : jaugePerimetreDetail();
            if (!d) return;
            const inv = _jaugeInv();
            console.table({
                cartes:     { faits: d.cartes,     total: inv.cartes.length,     poids: JAUGE_POIDS.carte },
                visites:    { faits: d.visites,    total: inv.visites.length,    poids: JAUGE_POIDS.visite },
                ressources: { faits: d.ressources, total: inv.ressources.length, poids: JAUGE_POIDS.ressource }
            });
            showToast('📏 Périmètre ' + d.pct + ' % · ' + d.cartes + ' cartes · ' + d.visites + ' visites · '
                + d.ressources + ' ressources');
        }

        // Détail de la progression du périmètre, au toucher du libellé « Zone du test ».
        // Même panneau que les badges de quartier (zoneDetailPanel). La marche du jour
        // est donnée à titre indicatif : elle ne pèse pas dans le pourcentage.
        function openPerimetreDetail() {
            if (document.body.classList.contains('ui-masque-jumelles')) return;   // jauge pas encore révélée
            const vn = document.getElementById('vnOverlay');
            if (vn && vn.classList.contains('show')) return;
            if (jaugePerimetreMaj() === null) return;
            const d = jaugePerimetreDetail();
            const inv = _jaugeInv();
            _injectZoneDetailCSS();
            let panel = document.getElementById('zoneDetailPanel');
            if (!panel) {
                panel = document.createElement('div');
                panel.id = 'zoneDetailPanel';
                panel.addEventListener('click', e => { if (e.target === panel) closeZoneDetail(); });
                document.body.appendChild(panel);
            }
            const m = Math.round((playerStats && playerStats.distance_today) || 0);
            const marche = m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : m + ' m';
            const row = (label, val) => '<div class="zd-row"><span>' + T(label) + '</span><span>' + val + '</span></div>';
            panel.innerHTML =
                '<div class="zd-card">'
              + '<button class="zd-close" onclick="closeZoneDetail()">✕</button>'
              + '<div class="zd-title">' + T('Zone du test') + '</div>'
              + '<div class="zd-pct">' + d.pct + '%</div>'
              + '<div class="zd-bar"><div class="zd-bar-fill" style="width:' + d.pct + '%"></div></div>'
              + row('Cartes collectées', d.cartes + '/' + inv.cartes.length)
              + row('Lieux visités', d.visites + '/' + inv.visites.length)
              + row('Ressources ramassées', d.ressources + '/' + inv.ressources.length)
              + row("Marche aujourd'hui", marche)
              + '<div style="margin-top:10px;font-size:11px;opacity:0.7;text-align:center;">' + T('Panoramas, points d’information et échoppe comptent comme lieux visités. La marche ne compte pas dans le pourcentage.') + '</div>'
              + '</div>';
            panel.classList.add('show');
            if (typeof journalLog === 'function') journalLog('perimeter_detail', { pct: d.pct });
        }

        const _PERIMETRE_COUCHES = ['perimeter-fill', 'perimeter-halo', 'perimeter-casing', 'perimeter-line'];
        // Aligne l'affichage sur l'état sauvegardé (au chargement de la carte et
        // après loadProgress, dont l'ordre n'est pas garanti).
        function _perimetreAppliquer() {
            if (typeof map === 'undefined' || !map || !map.getLayer || !map.getLayer('perimeter-line')) return;
            // Caché aussi pendant le tutoriel : il n'apparaît qu'une fois le terrain
            // ouvert (section 12, cf. _obFieldOpen). Sa jauge, elle, attend les
            // jumelles (section 13 : body.ui-masque-jumelles .perimetre-jauge).
            const cache = _perimetreLeve || !_obFieldOpen();
            // Section 12 : les zones de progression par quartier ne s'affichent
            // pas tant que le périmètre du test est en vigueur.
            try { applyZonesLayerVisibility(); } catch (e) {}
            if (_perimetreLeve && typeof _perimetreRestaurerMarqueurs === 'function') _perimetreRestaurerMarqueurs();
            const vis = cache ? 'none' : 'visible';
            _PERIMETRE_COUCHES.forEach(id => { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis); });
            if (_perimetreLibelle) _perimetreLibelle.getElement().style.display = cache ? 'none' : '';
        }

        // Lève le périmètre : la limite s'élargit, pâlit et se dissout (≈ 2,6 s),
        // puis la ville entière redevient disponible. Idempotent.
        function leverPerimetreTest(anime = true) {
            if (_perimetreLeve) return;
            _perimetreLeve = true;
            try { saveProgress(); } catch (_) {}
            try { renderQuestJournal(); } catch (_) {}
            if (!anime || typeof map === 'undefined' || !map || !map.getLayer('perimeter-line')) { _perimetreAppliquer(); return; }
            const D = 2600, t0 = performance.now();
            const lib = _perimetreLibelle && _perimetreLibelle.getElement();
            if (lib) { lib.style.transition = 'opacity 1.2s ease, transform 1.2s ease'; lib.style.opacity = '0'; lib.style.transform = 'translateY(-10px)'; }
            (function pas(now) {
                const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3);
                try {
                    map.setPaintProperty('perimeter-halo', 'line-width', 18 + 46 * e);
                    map.setPaintProperty('perimeter-halo', 'line-opacity', 0.5 * (1 - e));
                    map.setPaintProperty('perimeter-casing', 'line-opacity', 0.7 * (1 - e));
                    map.setPaintProperty('perimeter-line', 'line-opacity', 0.95 * (1 - e));
                    map.setPaintProperty('perimeter-fill', 'fill-opacity', 0.07 * (1 - e));
                } catch (_) {}
                if (k < 1) requestAnimationFrame(pas);
                else _perimetreAppliquer();
            })(t0);
        }

        // Mode test : rétablit le périmètre
        function testRetablirPerimetre() {
            _perimetreLeve = false;
            try {
                map.setPaintProperty('perimeter-halo', 'line-width', 18);
                map.setPaintProperty('perimeter-halo', 'line-opacity', 0.5);
                map.setPaintProperty('perimeter-casing', 'line-opacity', 0.7);
                map.setPaintProperty('perimeter-line', 'line-opacity', 0.95);
                map.setPaintProperty('perimeter-fill', 'fill-opacity', 0.07);
            } catch (_) {}
            const lib = _perimetreLibelle && _perimetreLibelle.getElement();
            if (lib) { lib.style.opacity = '1'; lib.style.transform = ''; }
            _perimetreAppliquer();
            try { updatePOIVisibility(); _perimetreFiltrerMarqueurs(); checkNearbyPOI(); } catch (_) {}
            saveProgress();
            try { renderQuestJournal(); } catch (_) {}
            showToast('🗺️ Périmètre du test rétabli');
        }

        const POIS = CONTENU.POIS;

        // ── Bazars — points d'obtention de fournitures ──
        const BAZAR_POINTS = [
            // Un seul nom pour toutes les échoppes : « Échoppe » (brief Bellecour, section 10).
            { id: 'bazar_terreaux',    name: 'Échoppe', lat: 45.7680, lng: 4.8330, icon: '🛖', stock: { pellicules: 3, encre: 3, cassettes: 3 } },
            { id: 'bazar_vieux_lyon',  name: 'Échoppe', lat: 45.7635, lng: 4.8275, icon: '🛖', stock: { pellicules: 3, encre: 3, cassettes: 3 } },
            { id: 'bazar_croix_rousse',name: 'Échoppe', lat: 45.7730, lng: 4.8280, icon: '🛖', stock: { pellicules: 3, encre: 3, cassettes: 3 } },
            { id: 'bazar_confluence',  name: 'Échoppe', lat: 45.7330, lng: 4.8188, icon: '🛖', stock: { pellicules: 3, encre: 3, cassettes: 3 } },
        ];

        const DUST_POINTS = CONTENU.DUST_POINTS;

        // Charte graphique (17/11, reprise de test2 le 11/12) : le pigment vient du
        // token CSS --supertype-*. `color` reste un hex à 6 chiffres, résolu une fois
        // au démarrage : les appelants y collent un suffixe d'opacité (`${color}20`)
        // et MapLibre exige une couleur littérale. Pas de changement de thème en session.
        const _st = (cle, suffixe) => getComputedStyle(document.documentElement)
            .getPropertyValue('--supertype-' + cle + (suffixe || '')).trim();
        const SUPERTYPES = {
            nature:   { name: 'Nature',   token: '--supertype-nature',   glyphe: 'feuille', color: _st('nature') },
            societe:  { name: 'Société',  token: '--supertype-societe',  glyphe: 'fronton', color: _st('societe') },
            histoire: { name: 'Histoire', token: '--supertype-histoire', glyphe: 'rouleau', color: _st('histoire') },
            science:  { name: 'Science',  token: '--supertype-science',  glyphe: 'fiole',   color: _st('science') },
            arts:     { name: 'Arts',     token: '--supertype-arts',     glyphe: 'lyre',    color: _st('arts') }
        };
        const SUPERTYPE_GLYPHES = {
          feuille: '<path d="M5 19C5 10 11 5 19 5c0 8-6 14-14 14zM5 19L17 7"/>',
          fronton: '<path d="M3 10l9-6 9 6zM3 20h18M6 10v9M12 10v9M18 10v9"/>',
          rouleau: '<path d="M8 4h9v16H7M8 4a2 2 0 1 0 0 4h3M17 20a2 2 0 1 0 0-4h-3"/>',
          fiole:   '<path d="M10 3h4v5l4 9a3 3 0 0 1-3 4H9a3 3 0 0 1-3-4l4-9zM10 8h4"/>',
          lyre:    '<path d="M8 20C5 14 6 7 9 4M16 20c3-6 2-13-1-16M7 9h10M7 20h10"/>'
        };
        function supertypePastille(cle, taille) {
          const st = SUPERTYPES[cle];
          if (!st) return '';
          const d = taille || 32;
          return `<span class="st-pastille" style="--st-pigment: var(${st.token}); width:${d}px; height:${d}px">`
               + `<svg viewBox="0 0 24 24" aria-label="${st.name}">${SUPERTYPE_GLYPHES[st.glyphe]}</svg></span>`;
        }
        // Glyphe seul, pour un conteneur qui porte déjà le pigment (badge de la
        // fiche, orbe et emplacement d'écho) : pas de pastille dans la pastille.
        function supertypeGlyphe(cle) {
          const st = SUPERTYPES[cle];
          if (!st) return '';
          return `<svg class="st-glyphe" viewBox="0 0 24 24" aria-label="${st.name}">${SUPERTYPE_GLYPHES[st.glyphe]}</svg>`;
        }


        // Shared echo SVG icon — used on map markers, orbs, panels
        // Unified echo icon: symmetric wave on a square viewbox
        // Same shape used on map markers, orbs, panels, slots
        function echoSvg(color, size) {
            size = size || 28;
            return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <circle cx="7" cy="12" r="3" fill="${color}"/>
              <path d="M13,6 Q19,12 13,18" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>
              <path d="M17,3 Q25,12 17,21" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" opacity="0.55"/>
            </svg>`;
        }
        const ORB_POINTS = CONTENU.ORB_POINTS;

        // ── Points ressources carnet (cassette / pellicule / encre) ──
        // Le type est attribué à la collecte (aléatoire à chaque respawn)
        const CARNET_RESOURCE_POINTS = CONTENU.CARNET_RESOURCE_POINTS;
        const CARNET_RESOURCE_RADIUS = 25;
        // Types possibles ; à chaque collecte on tire au sort
        const CARNET_RESOURCE_TYPES = [
            { key: 'pellicules', label: 'pellicule', emoji: '🎞️', image: './main/img/icones/icon-pellicule.webp', color: { top: 'rgba(252,211,77,0.95)', mid: 'rgba(217,119,6,0.55)', bot: 'rgba(180,83,9,0.85)', glow: 'rgba(252,211,77,0.8)', disk: 'rgba(254,243,199,0.7)', stroke: 'rgba(255,237,170,0.9)' } },
            { key: 'cassettes',  label: 'cassette',  emoji: '📼', image: './main/img/icones/icon-cassette.webp',  color: { top: 'rgba(252,211,77,0.95)', mid: 'rgba(217,119,6,0.55)', bot: 'rgba(180,83,9,0.85)', glow: 'rgba(252,211,77,0.8)', disk: 'rgba(254,243,199,0.7)', stroke: 'rgba(255,237,170,0.9)' } },
            { key: 'encre',      label: 'encre',     emoji: '🖋️', image: './main/img/icones/icon-encre.webp',     color: { top: 'rgba(252,211,77,0.95)', mid: 'rgba(217,119,6,0.55)', bot: 'rgba(180,83,9,0.85)', glow: 'rgba(252,211,77,0.8)', disk: 'rgba(254,243,199,0.7)', stroke: 'rgba(255,237,170,0.9)' } },
        ];
        // Mémorise les ressources collectées (pour respawn ou pas)
        let collectedCarnetResources = []; // ids déjà collectées
        // Mémorise le type tiré pour chaque point (pour cohérence visuelle entre frames)
        let _carnetResourceTypeMap = {};
        function _getCarnetResourceType(id) {
            if (!_carnetResourceTypeMap[id]) {
                const t = CARNET_RESOURCE_TYPES[Math.floor(Math.random() * CARNET_RESOURCE_TYPES.length)];
                _carnetResourceTypeMap[id] = t.key;
            }
            return CARNET_RESOURCE_TYPES.find(t => t.key === _carnetResourceTypeMap[id]);
        }

        const SCROLL_POINTS = CONTENU.SCROLL_POINTS;

        // ── Points mystère — contenu révélé à la collecte ──
        const LOOT_POINTS = CONTENU.LOOT_POINTS;

        const ECHO_POINTS = CONTENU.ECHO_POINTS;

        // Textes narratifs par carte × supertype
        // La carte "parle" d'un sujet universel à travers ce qu'elle est
        const ECHO_TEXTS = CONTENU.ECHO_TEXTS;


        // ── Points d'information culturels ──────────────────────
        const INFO_POINTS = CONTENU.INFO_POINTS;

