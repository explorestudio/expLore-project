        // ════════════════════════════════════════════════════════
        // CINÉMATIQUE BD D'INTRODUCTION
        // ════════════════════════════════════════════════════════

        // Définition des étapes : à chaque tap, l'écran évolue
        // Chaque case a une position en % (top, left, width, height)
        // ainsi qu'un contenu (image, narration, bulle de dialogue)
        const INTRO_BD_STEPS = CONTENU.INTRO_BD_STEPS;



        let _introBDStep = 0;
        let _introBDCaseEls = {}; // id -> élément DOM (réutilisé entre étapes pour transitions fluides)
        // Sauvegardé : évite de rejouer la cinématique après un rechargement en
        // plein tutoriel (bascule de langue, cf. toggleLanguage).
        let _introBDSeen = false;
        let _introVariant = 'anim';   // 'bd' = cinématique BD, 'anim' = intro animée

        function startIntroBD() {
            // La musique démarre avec l'animation d'onboarding (demande de David, 16/10).
            if (typeof BgMusic !== 'undefined') BgMusic.start();
            if (_introVariant === 'anim') {
                document.getElementById('introBDCinematic').classList.add('hidden');
                Intro2.start();
                return;
            }
            // Bascule depuis le panneau de test : l'intro animée peut tourner,
            // on l'arrête (boucle, minuteurs, écouteurs) avant de lancer la BD.
            Intro2.stop();
            _introBDStep = 0;
            _introBDCaseEls = {};
            const cinema = document.getElementById('introBDCinematic');
            cinema.classList.remove('hidden');
            const stage = document.getElementById('introBDStage');
            stage.innerHTML = '';
            // Tap sur l'écran (sauf bouton skip et bouton start) = avancer
            cinema.onclick = (e) => {
                if (e.target.classList.contains('intro-bd-skip')) return;
                if (e.target.classList.contains('intro-bd-start')) return;
                advanceIntroBD();
            };
            renderIntroBDStep();
        }

        function advanceIntroBD() {
            if (_introBDStep >= INTRO_BD_STEPS.length - 1) {
                // Si on est à la dernière étape avec bouton, ne rien faire au tap (le joueur doit cliquer "Commencer")
                return;
            }
            _introBDStep++;
            renderIntroBDStep();
        }

        function renderIntroBDStep() {
            const step = INTRO_BD_STEPS[_introBDStep];
            const stage = document.getElementById('introBDStage');
            const startBtn = document.getElementById('introBDStart');
            const tapHint = document.getElementById('introBDTapHint');

            // Bouton "Commencer" sur la dernière étape, sinon hint
            if (step.showStartBtn) {
                startBtn.style.display = 'block';
                tapHint.style.display = 'none';
            } else {
                startBtn.style.display = 'none';
                tapHint.style.display = 'block';
            }

            // Caches précédents : ceux qui ne sont plus dans la nouvelle étape sont retirés en fade
            const newIds = new Set(step.cases.map(c => c.id));
            Object.keys(_introBDCaseEls).forEach(id => {
                if (!newIds.has(id)) {
                    const el = _introBDCaseEls[id];
                    el.style.opacity = '0';
                    setTimeout(() => { try { el.remove(); } catch(e){} }, 600);
                    delete _introBDCaseEls[id];
                }
            });

            // Pour chaque case de la nouvelle étape : créer ou mettre à jour
            step.cases.forEach(caseDef => {
                let el = _introBDCaseEls[caseDef.id];
                const isNew = !el;
                if (isNew) {
                    el = document.createElement('div');
                    el.className = 'ibd-case';
                    el.dataset.id = caseDef.id;
                    stage.appendChild(el);
                    _introBDCaseEls[caseDef.id] = el;
                }

                // Position
                el.style.top    = caseDef.pos.top;
                el.style.left   = caseDef.pos.left;
                el.style.width  = caseDef.pos.width;
                el.style.height = caseDef.pos.height;

                // Contenu
                let html = '<img src="' + caseDef.img + '" alt="">';
                if (caseDef.narration) {
                    let cls = 'ibd-narration';
                    if (caseDef.narrationPos === 'bottom') cls += ' bottom';
                    let style = '';
                    if (caseDef.narrationSize === 'tiny')  style = 'font-size:8.5px;padding:3px 5px;line-height:1.2;';
                    if (caseDef.narrationSize === 'micro') style = 'font-size:7px;padding:2px 4px;line-height:1.15;';
                    html += '<div class="' + cls + '" style="' + style + '">' + T(caseDef.narration) + '</div>';
                }
                if (caseDef.bubble) {
                    const bp = caseDef.bubble.pos || { top: '10%', left: '10%' };
                    // T() AVANT la conversion \n → <br> : une fois la bulle scindée
                    // en deux nœuds texte, la clé multi-ligne ne peut plus mordre.
                    html += '<div class="ibd-bubble" style="top:' + bp.top + ';left:' + bp.left + ';">' + T(caseDef.bubble.text).replace(/\n/g, '<br>') + '</div>';
                }
                el.innerHTML = html;

                if (isNew) {
                    el.classList.add('appearing');
                    setTimeout(() => el.classList.remove('appearing'), 900);
                }
            });
        }

        function skipIntroBD() {
            finishIntroBD();
        }

        function finishIntroBD() {
            if (_introVariant === 'anim') { _intro2Finish(); return; }
            // Sortie de la cinématique — « Commencer l'aventure » ou « Passer ».
            // C'est le geste qui autorise la lecture audio : la musique
            // d'ambiance démarre ici, et nulle part avant.
            if (typeof BgMusic !== 'undefined') BgMusic.start();
            _introBDSeen = true;
            if (typeof saveProgress === 'function') saveProgress();
            const cinema = document.getElementById('introBDCinematic');
            cinema.style.transition = 'opacity 0.6s ease';
            cinema.style.opacity = '0';
            setTimeout(() => {
                cinema.classList.add('hidden');
                cinema.style.opacity = '';
                cinema.style.transition = '';
                // Lancer l'onboarding habituel après la BD
                startOnboarding();
            }, 600);
        }

        function _intro2Finish() {
            // Même contrat que finishIntroBD : musique, drapeau, sauvegarde,
            // fondu de l'overlay seul, puis enchaînement sur le tutoriel.
            if (typeof BgMusic !== 'undefined') BgMusic.start();
            _introBDSeen = true;
            if (typeof saveProgress === 'function') saveProgress();
            const ov = document.getElementById('intro2Overlay');
            ov.style.transition = 'opacity 0.8s ease';
            ov.style.opacity = '0';
            setTimeout(() => {
                Intro2.stop();
                ov.classList.add('hidden');
                ov.style.opacity = '';
                ov.style.transition = '';
                startOnboarding();
            }, 800);
        }

        function startOnboarding() {
            if (_obDone) return;
            // L'ancien acte I a été remplacé par la cinématique BD.
            // Plus de lettre manuscrite : le joueur n'a rien "reçu". On enchaîne directement
            // sur le marqueur tutoriel, la jeune fille oriente le joueur en voix vive.
            _obSkipBtnShow(true);
            // Test Bellecour, section 3 : la dotation de départ (180 poussières)
            // devient le don de la jeune fille (« Je te donne ma poussière »). Le
            // joueur commence donc à zéro, compteur caché ; cf. TUTO_DON_POUSSIERE.
            if (!_tutoEtat.don) {
                memorialDust = 0;
                const _dc = document.getElementById('dustCounter');
                if (_dc) _dc.textContent = memorialDust;
            }
            _obHideAllMarkers();
            _obSpawnTutorialMarker();
        }

        function _obSkipTutorial() {
            // Nettoyer tous les états onboarding en cours
            _obClearPendingSay();
            if (window._obProximityCheck) { clearInterval(window._obProximityCheck); window._obProximityCheck = null; }
            if (window._obTutorialMarker) { window._obTutorialMarker.remove(); window._obTutorialMarker = null; }
            _obRemoveHighlight();

            // Masquer tous les overlays onboarding
            document.getElementById('vnOverlay').classList.remove('show');
            _obSkipBtnShow(false);

            // Fermer fiche carte si ouverte par l'onboarding
            document.getElementById('cardDetailView').classList.remove('show');
            document.getElementById('journalScreen').classList.remove('show');

            // Restaurer les POIs et terminer
            // Donner la carte tutoriel même si elle n'a pas été collectée pendant le
            // tuto passé : elle doit être présente dans la collection, consultable et
            // améliorable (même état que si elle avait été cristallisée).
            if (typeof OB_TUTORIAL_CARD === 'object' && OB_TUTORIAL_CARD) {
                if (!cardLevels[OB_TUTORIAL_CARD.id]) {
                    cardLevels[OB_TUTORIAL_CARD.id] = { level: 0, experience: 0, dustSpent: 0, heartsDone: {0:[],1:[],2:[]} };
                }
                if (!collectedCards.includes(OB_TUTORIAL_CARD.id)) collectedCards.push(OB_TUTORIAL_CARD.id);
            }
            // Tutoriel Bellecour : voile du mode guidé, pulsations et boucle arrêtés ;
            // le don de la jeune fille (section 3) est versé s'il ne l'a pas été.
            if (typeof _tutoArreter === 'function') _tutoArreter();
            if (!_tutoEtat.don) {
                _tutoEtat.don = true;
                memorialDust += TUTO_DON_POUSSIERE;
                const _dc = document.getElementById('dustCounter');
                if (_dc) _dc.textContent = memorialDust;
            }
            _obDone = true;
            _obAct2Done = true;
            _obAct3Done = true;
            if (typeof _obGuide === 'object') { _obGuide.active = false; }
            if (typeof _obGuideStopLoop === 'function') _obGuideStopLoop();
            try { _obRemoveHighlight(); } catch(e) {}
            // Test Bellecour : le rendez-vous de Bellecour n'existe plus. Passer le
            // tutoriel mène au même état que sa fin (sections 12, 17 et 18) :
            // parcours « Lyon, ville du livre » ouvert, Explorium ouvert (sinon il
            // resterait verrouillé, la 5e carte n'ouvrant la salle que pendant le
            // tutoriel), quête « Finaliser… » donnée. « Faire ses preuves », si
            // elle était en cours, se clôt d'elle-même (_tutoCompagnonTick).
            _villeDuLivreUnlocked = true;
            _hubExploriumKey = true;
            _hubExploriumOpened = true;
            _hubPadlockPopPending = false;
            try { _hubRefreshLockUI(); _hubRefreshDoor(); } catch (e) {}
            _tutoQueteDemarrer('vdl');
            _uiAppliquer();
            // Marquer tous les écrans comme déjà vus pour éviter tout hint contextuel a posteriori
            if (typeof _obScreenSeen === 'object') {
                ['collections','bag','journal','mindmap','carddetail'].forEach(k => { _obScreenSeen[k] = true; });
            }
            // Le carnet ne se présentera plus : celui qui passe le tutoriel n'a pas
            // à s'entendre remettre un objet trois écrans plus loin. Les découvertes
            // de terrain (_obDiscovered), elles, restent ouvertes — un panorama ou un
            // point d'information croisé plus tard mérite toujours son explication.
            _obJournalSeen         = true;
            _obJournalBackSeen     = true;
            _obJournalSuppliesSaid = true;
            saveProgress();
            _obRestoreAllPOI();
        }

        // Active la quête "RDV Bellecour" : entrée dans le journal de quête,
        // épingle sur la carte et boussole HUD. Idempotent.
        function _obActivateBellecourQuest() {
            try {
                if (typeof grappeQuestState !== 'object') return;
                if (!grappeQuestState.tutoriel) grappeQuestState.tutoriel = {};
                grappeQuestState.tutoriel.t_bellecour = 'active';
                window._selectedQuestKey = 'tutoriel:t_bellecour';
                if (typeof updateQuestMarkers === 'function') updateQuestMarkers();
                if (typeof updateQuestCompass === 'function') updateQuestCompass();
                if (typeof updateQuestJournalBadge === 'function') updateQuestJournalBadge();
            } catch (e) { console.warn('[expLore] activation RDV Bellecour échouée', e); }
        }

        // ── Masquer TOUT ──
        function _obHideAllMarkers() {
            poiMarkers.forEach(({ el }) => { el.dataset.obHidden = 'true'; el.style.display = 'none'; });
            dustMarkers.forEach(({ el }) => { el.dataset.obHidden = 'true'; el.style.display = 'none'; });
            echoMarkers.forEach(({ el }) => { el.dataset.obHidden = 'true'; el.style.display = 'none'; });
            orbMarkers.forEach(({ el }) => { el.dataset.obHidden = 'true'; el.style.display = 'none'; });
            scrollMarkers.forEach(({ el }) => { el.dataset.obHidden = 'true'; el.style.display = 'none'; });
            lootMarkers.forEach(({ el }) => { el.dataset.obHidden = 'true'; el.style.display = 'none'; });
            infoMarkers.forEach(({ el }) => { el.dataset.obHidden = 'true'; el.style.display = 'none'; });
            panneauMarkers.forEach(({ el }) => { el.dataset.obHidden = 'true'; el.style.display = 'none'; });
            bazarMarkers.forEach(({ el }) => { el.dataset.obHidden = 'true'; el.style.display = 'none'; });
            (typeof carnetResourceMarkers !== 'undefined' ? carnetResourceMarkers : []).forEach(({ el }) => { if(el) { el.dataset.obHidden = 'true'; el.style.display = 'none'; } });
            ['nearbyPOI','nearbyDust','nearbyEcho','nearbyOrb','nearbyScroll',
             'nearbyInfo','nearbyPanneau','nearbyBazar','nearbyCarnetResource'].forEach(id => {
                const el = document.getElementById(id);
                if (el) { el.dataset.obHidden = 'true'; el.classList.add('hidden'); }
            });
            if (map) {
                ['poi-capture-circles','poi-capture-circles-stroke','poi-dot-fill','poi-dot-stroke','dust-capture-circles','dust-capture-circles-stroke','echo-capture-circles','echo-capture-circles-stroke',
                 'orb-circles','orb-circles-stroke','scroll-circles','scroll-circles-stroke','loot-circles','loot-circles-stroke','info-capture-circles','carnet-resource-circles','carnet-resource-circles-stroke'].forEach(id => {
                    try { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', 'none'); } catch(e) {}
                });
            }
        }

        // ── Spawn marqueur tutoriel près du joueur ──
        function _obSpawnTutorialMarker() {
            _obSpawnLat = playerPos.lat + 0.00045;
            _obSpawnLng = playerPos.lng + 0.00030;

            if (!document.getElementById('obMarkerStyle')) {
                const s = document.createElement('style');
                s.id = 'obMarkerStyle';
                // obMarkerPulse est partagé (anneaux du guide) : ne pas y toucher.
                // Le marqueur tutoriel porte désormais une image détourée : un
                // box-shadow y dessinerait un halo rectangulaire. D'où une
                // animation propre, sur l'échelle et la lueur portée.
                s.textContent = '@keyframes obMarkerPulse{0%,100%{box-shadow:0 0 0 6px rgba(139,92,246,0.3)}50%{box-shadow:0 0 0 14px rgba(139,92,246,0.1)}}'
                    + '@keyframes obTutoCardPulse{'
                    + '0%,100%{transform:scale(1);filter:drop-shadow(0 0 0 rgba(167,139,250,0)) drop-shadow(0 2px 4px rgba(0,0,0,0.55))}'
                    + '50%{transform:scale(1.14);filter:drop-shadow(0 0 8px rgba(167,139,250,0.95)) drop-shadow(0 2px 4px rgba(0,0,0,0.55))}}';
                document.head.appendChild(s);
            }

            // Visuel du point : la carte-spirale (RVBA détourée). Pas de pastille
            // ronde ni de bordure : elles rogneraient le cadre de la carte.
            //
            // L'élément RACINE reste nu. MapLibre le positionne en écrivant un
            // `transform` inline ; une animation CSS posée sur ce même élément
            // gagne sur l'inline dans la cascade et écrase donc ce positionnement.
            // Le marqueur se collait au coin haut-gauche de la mappe, hors champ :
            // on voyait la zone de capture au centre, mais jamais la carte.
            // Le pouls vit donc sur un enfant, comme pour les marqueurs de POI.
            const el = document.createElement('div');
            el.id = 'obTutorialMarker';
            el.style.cssText = 'width:52px;height:52px;cursor:pointer;';

            const elPulse = document.createElement('div');
            elPulse.style.cssText = [
                'width:100%','height:100%',
                // Minuscule : c'est la casse suivie par git. Windows ne fait pas
                // la différence, GitHub Pages si : une majuscule ici passe en
                // local et donne un 404 en production.
                'background-image:url(./main/img/icones/nebuleuse.webp)',
                'background-size:contain',
                'background-repeat:no-repeat',
                'background-position:center',
                'animation:obTutoCardPulse 1.3s ease-in-out infinite'
            ].join(';');
            el.appendChild(elPulse);

            if (map) {
                const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
                    .setLngLat([_obSpawnLng, _obSpawnLat])
                    .addTo(map);
                window._obTutorialMarker = marker;
            }

            // Zone de capture visible en permanence dès l'apparition du marqueur
            // (et non plus seulement quand le joueur s'approche).
            if (map && map.getSource('poi-circles')) {
                map.getSource('poi-circles').setData({
                    type: 'FeatureCollection',
                    features: [{ type: 'Feature', properties: { id: 'ob_tutorial', status: 'local', lng: _obSpawnLng, lat: _obSpawnLat }, geometry: { type: 'Polygon', coordinates: [_geoEllipse(_obSpawnLng, _obSpawnLat, 50, ISOMETRIC_TILT)] } }]
                });
                try { map.setLayoutProperty('poi-capture-circles', 'visibility', 'visible'); } catch(e) {}
            }

            // Dialogue initial — ancré à la mappe : le repère qu'elle désigne y est.
            // Section 1 (« Le repère sur la mappe ») : répliques du document de
            // dialogues, dites une seule fois (cf. _tutoSection1).
            setTimeout(_tutoSection1, 1200);

            // Surveiller la proximité — afficher la bannière quand dans la zone,
            // la MASQUER si le joueur en ressort sans avoir collecté. La
            // surveillance ne s'arrête qu'à la collecte : sans ça, une bannière
            // proposant de ramasser restait à l'écran une fois le joueur reparti.
            window._obProximityCheck = setInterval(() => {
                if (!playerPos) return;
                if (_obCollectTriggered) { clearInterval(window._obProximityCheck); window._obProximityCheck = null; return; }
                const dist = getDistance(playerPos.lat, playerPos.lng, _obSpawnLat, _obSpawnLng);
                const nearbyDiv = document.getElementById('nearbyPOI');
                const isShown = nearbyDiv && !nearbyDiv.classList.contains('hidden');
                if (_aPortee(dist, COLLECTION_RADIUS)) {
                    if (!isShown) _obShowTutorialNearby();
                } else if (isShown) {
                    nearbyDiv.classList.add('hidden');
                }
            }, 800);
        }

        // Afficher la bannière nearby du marqueur tutoriel
        function _obShowTutorialNearby() {
            const nearbyDiv = document.getElementById('nearbyPOI');
            document.getElementById('poiName').textContent = T('Nébuleuse');   // pas le nom de la carte, comme les autres consoles
            const badge = document.getElementById('poiThematicBadge');
            if (badge) badge.style.display = 'none';
            const sub = nearbyDiv.querySelector('.nearby-poi-distance');
            if (sub) sub.textContent = 'Quelque chose t\'attend ici';
            const btn = nearbyDiv.querySelector('.collect-btn');
            if (btn) {
                btn.textContent = 'Interagir';
                btn.onclick = () => {
                    btn.onclick = null;
                    nearbyDiv.classList.add('hidden');
                    _obTriggerTutorialCollect();
                };
            }
            nearbyDiv.classList.remove('hidden');
            // Cercle de capture visible pour le marqueur tutoriel uniquement
            if (map && map.getSource('poi-circles')) {
                map.getSource('poi-circles').setData({
                    type: 'FeatureCollection',
                    features: [{ type: 'Feature', properties: { id: 'ob_tutorial', status: 'local', lng: _obSpawnLng, lat: _obSpawnLat }, geometry: { type: 'Polygon', coordinates: [_geoEllipse(_obSpawnLng, _obSpawnLat, 50, ISOMETRIC_TILT)] } }]
                });
                try { map.setLayoutProperty('poi-capture-circles', 'visibility', 'visible'); } catch(e) {}
            }
        }

        // ── Restaurer tous les POIs ──
        function _obRestoreAllPOI() {
            if (window._obTutorialMarker) { window._obTutorialMarker.remove(); window._obTutorialMarker = null; }
            if (window._obProximityCheck) { clearInterval(window._obProximityCheck); window._obProximityCheck = null; }
            // Cacher la bannière du marqueur tutoriel si encore visible
            document.getElementById('nearbyPOI').classList.add('hidden');
            // Le nettoyage ci-dessus doit avoir lieu dès la collecte de la carte
            // tutoriel. Le dévoilement du terrain, lui, attend la fin réelle du
            // tutoriel (cf. _obFieldOpen) : cette fonction est appelée aux deux
            // moments, elle s'arrête ici tant que le verrou tient.
            if (!_obFieldOpen()) return;
            // Le périmètre du test apparaît avec le reste du terrain.
            try { _perimetreAppliquer(); } catch (e) {}
            document.querySelectorAll('[data-ob-hidden="true"]').forEach(el => {
                el.removeAttribute('data-ob-hidden');
                el.style.display = '';
            });
            // Filet de sécurité : forcer la visibilité des markers carnet ressource
            // (au cas où ils auraient été cachés sans le flag data-ob-hidden dans une vieille build)
            if (typeof carnetResourceMarkers !== 'undefined') {
                carnetResourceMarkers.forEach(({ el }) => {
                    if (el && el.style.display === 'none') {
                        el.style.display = '';
                    }
                });
            }
            if (map) {
                // Zones de capture gérées par captureCanvas — info-capture-circles reste caché
            }
            updatePOIVisibility();
            updateDustVisibility();
            updateEchoVisibility();
            updateOrbVisibility();
            if (typeof _capUpdate === 'function') _capUpdate();
            updateScrollVisibility();
            updateLootVisibility();
            setTimeout(() => {
                _capStart();
                const weather = getSimulatedWeather();
                const hour = getSimulatedHour();
                const condKey = weather || (hour >= 22 || hour < 6 ? 'night' : hour >= 6 && hour < 9 ? 'dawn' : hour >= 9 && hour < 19 ? 'day' : 'dusk');
                _applyCaptureLayers(condKey);
            }, 500);
        }

        // ── Déclenchement collecte tutoriel ──
        let _obCollectTriggered = false;
        function _obTriggerTutorialCollect() {
            if (_obCollectTriggered) return;
            _obCollectTriggered = true;
            if (window._obTutorialMarker) { window._obTutorialMarker.remove(); window._obTutorialMarker = null; }
            if (window._obProximityCheck) { clearInterval(window._obProximityCheck); window._obProximityCheck = null; }
            // Masquer le cercle du marqueur tutoriel
            if (map && map.getSource('poi-circles')) {
                map.getSource('poi-circles').setData({ type: 'FeatureCollection', features: [] });
                try { map.setLayoutProperty('poi-capture-circles', 'visibility', 'none'); } catch(e) {}
            }
            // L'ouverture (nébuleuse / présences / carte) ne se joue plus ici : elle
            // a été déplacée sur l'écran de stabilisation, où la nébuleuse est
            // réellement à l'écran — cf. ritualAfterHunt(). Sur la mappe, la jeune
            // fille parlait d'une nébuleuse que le joueur ne voyait pas encore.
            if (!cardLevels[OB_TUTORIAL_CARD.id]) {
                cardLevels[OB_TUTORIAL_CARD.id] = { level: 0, experience: 0, dustSpent: 0, heartsDone: {0:[],1:[],2:[]} };
            }
            if (!collectedCards.includes(OB_TUTORIAL_CARD.id)) collectedCards.push(OB_TUTORIAL_CARD.id);
            openCollectRitual(OB_TUTORIAL_CARD);
        }

        // ── Hook ritualClose ──
        function _obCheckAfterCollect(card) {
            if (!card) return;

            if (!_obAct2Done && card.id === OB_TUTORIAL_CARD.id) {
                _obAct2Done = true;
                saveProgress();
                _obRestoreAllPOI();
                // Test Bellecour : l'ancien parcours guidé (_obGuideStart) est
                // remplacé par les sections 3 à 11 du document de dialogues. Les
                // ressources du tutoriel (échoppe, poussière, orbe) ne sont plus
                // posées ici : la section 4 veut une mappe vide, elles arrivent à
                // la section 8 (cf. _tutoSection8).
                setTimeout(_tutoSection3, 400);
            }
        }

        // ── Helper partagé : visuel d'un POI collectable ────────────────────
        // Il vivait DANS createMap(), donc invisible depuis le reste du script :
        // _obSpawnTutorialDust / _obSpawnTutorialOrb levaient un ReferenceError,
        // l'orbe et la poussière du tutoriel n'étaient jamais posées et le parcours
        // guidé mourait au même appel (plus aucune réplique de la jeune fille).
        // Remonté ici, au premier niveau, pour être visible partout.
        // Cylindre/faisceau supprimé — icône centrée directement sur le point géo.
        function _buildPoiVisual(pid, colors, iconEl, iconSize, cylHeight) {
            const sz = iconSize || 52;

            const wrap = document.createElement('div');
            wrap.style.cssText = 'display:flex;align-items:center;justify-content:center;position:relative;';

            iconEl.style.width  = sz + 'px';
            iconEl.style.height = sz + 'px';
            iconEl.style.position = 'relative';
            iconEl.style.zIndex = '2';
            iconEl.style.display = 'flex';
            iconEl.style.alignItems = 'center';
            iconEl.style.justifyContent = 'center';
            const _child = iconEl.firstElementChild;
            if (_child) {
                _child.style.width  = '100%';
                _child.style.height = '100%';
                _child.style.display = 'block';
            }

            const iconFloat = document.createElement('div');
            iconFloat.className = 'poi-icon-float';
            iconFloat.style.cssText = 'display:flex;align-items:center;justify-content:center;';
            iconFloat.appendChild(iconEl);
            wrap.appendChild(iconFloat);

            return wrap;
        }

