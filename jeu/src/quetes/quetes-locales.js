        // ══════════════════════════════════════════
        //  SYSTÈME DE QUÊTES LOCALES
        // ══════════════════════════════════════════

        // Quêtes associées aux cartes locales
        // Chaque quête a 2-3 sous-points, validés par une question d'observation
        // (David, 18/10) : plus de GPS, la réponse se trouve en regardant autour de soi.
        // Le joueur n'en voit JAMAIS les marqueurs sur la carte — seulement les indices textuels
        const LOCAL_QUESTS = CONTENU.LOCAL_QUESTS;

        // État des quêtes actives : { cardId: { steps: { stepId: validated }, started: timestamp } }
        let activeQuests = {};
        let currentQuestCard = null; // carte dont la quête est ouverte à l'écran


        // ── Démarrer une quête locale ──
        function startLocalQuest(card) {
            const quest = LOCAL_QUESTS[card.id];
            if (!quest) {
                // Pas de quête définie → collecte directe
                collectCardDirect(card);
                return;
            }
            currentQuestCard = card;
            const premiereFois = !activeQuests[card.id];
            if (premiereFois) {
                activeQuests[card.id] = { steps: {}, started: Date.now() };
                journalEvenement('quest_started', { quete_locale: card.id });
            }
            saveProgress();
            // Dialogue de départ (éditeur, 11/12) : la première fois seulement.
            const debut = premiereFois ? dialoguesEvenement('quete_debut', { quete: card.id }) : [];
            if (debut.length) { vnShow(debut, () => openQuestScreen(card)); return; }
            openQuestScreen(card);
        }

        // ── Ouvrir l'écran de quête ──
        function openQuestScreen(card) {
            // Masque la console « Interagir » (et les autres) : elle couvrait le texte
            // de la chasse. Rouvrir l'écran (validation d'une étape) ne compte qu'une fois.
            _hideAllNearbyConsoles('chasse');
            const quest = LOCAL_QUESTS[card.id];
            const state = activeQuests[card.id] || { steps: {} };
            const info = SUPERTYPES[card.supertype] || {};

            const screen = document.getElementById('questScreen');
            document.getElementById('questCardName').textContent = card.name;
            document.getElementById('questTitle').textContent = quest.title;
            document.getElementById('questIntro').textContent = quest.intro;

            // Render slots (reliques)
            const slotsEl = document.getElementById('questRelicSlots');
            slotsEl.innerHTML = quest.steps.map((step, i) => {
                const validated = !!state.steps[step.id];
                return `<div class="quest-relic-slot ${validated ? 'validated' : ''}" id="rslot_${step.id}">
                    <div class="quest-relic-icon">${validated ? step.relicIcon : '◌'}</div>
                    <div class="quest-relic-label">${step.label}</div>
                </div>`;
            }).join('');

            // Render steps
            const stepsEl = document.getElementById('questSteps');
            stepsEl.innerHTML = quest.steps.map((step, i) => {
                const validated = !!state.steps[step.id];
                return `<div class="quest-step ${validated ? 'quest-step--done' : ''}" id="qstep_${step.id}">
                    <div class="quest-step-num">${validated ? '✓' : (i + 1)}</div>
                    <div class="quest-step-body">
                        <div class="quest-step-label">${step.label}</div>
                        <div class="quest-step-clue">${validated ? 'Relique trouvée ✦' : step.clue}</div>
                        ${!validated ? `<button class="quest-validate-btn" onclick="tryValidateStep('${card.id}','${step.id}')">J'y suis →</button>` : ''}
                    </div>
                </div>`;
            }).join('');

            // Check if all done
            const allDone = quest.steps.every(s => !!state.steps[s.id]);
            const activateBtn = document.getElementById('questActivateBtn');
            activateBtn.style.display = allDone ? 'block' : 'none';

            // Color theming
            screen.style.setProperty('--quest-color', info.color || '#a78bfa');
            screen.classList.add('show');
        }

        // ── « J'y suis » : affiche la question d'observation du sous-point ──
        function tryValidateStep(cardId, stepId) {
            const quest = LOCAL_QUESTS[cardId];
            const step = quest.steps.find(s => s.id === stepId);
            if (!step) return;
            const btn = document.querySelector(`#qstep_${stepId} .quest-validate-btn`);
            if (!btn) return;
            const bloc = document.createElement('div');
            bloc.className = 'quest-question';
            bloc.innerHTML = `<div class="quest-question-texte">${step.question}</div>`
                + step.choix.map((c, i) => `<button class="quest-choix-btn" onclick="repondreRelique('${cardId}','${stepId}',${i},this)">${c}</button>`).join('');
            btn.replaceWith(bloc);
        }

        // ── Valider un sous-point par la bonne réponse ──
        function repondreRelique(cardId, stepId, i, btn) {
            const quest = LOCAL_QUESTS[cardId];
            const step = quest.steps.find(s => s.id === stepId);
            if (!step) return;

            if (i === step.bonne) {
                // Valider
                if (!activeQuests[cardId]) activeQuests[cardId] = { steps: {}, started: Date.now() };
                activeQuests[cardId].steps[stepId] = true;
                saveProgress();
                // Refresh screen ; B4 (David, 19/10) : les autres questions déjà
                // ouvertes le restent après le rafraîchissement.
                const ouvertes = quest.steps.filter(s => s.id !== stepId
                    && document.querySelector('#qstep_' + s.id + ' .quest-question')).map(s => s.id);
                const card = Object.values(COLLECTIONS).flatMap(c => c.cards).find(c => c.id === cardId);
                if (card) openQuestScreen(card);
                ouvertes.forEach(id => tryValidateStep(cardId, id));
                // Petit feedback haptique si dispo
                if (navigator.vibrate) navigator.vibrate([40, 20, 40]);
            } else {
                // Mauvaise réponse : aucune pénalité, le joueur regarde encore
                if (btn) {
                    const libelle = btn.textContent;
                    btn.textContent = T('Regarde encore…');
                    btn.disabled = true;
                    btn.style.opacity = '0.6';
                    setTimeout(() => { btn.textContent = libelle; btn.disabled = false; btn.style.opacity = '1'; }, 2000);
                }
                if (navigator.vibrate) navigator.vibrate(100);
            }
        }

        // ── Activer la carte (toutes reliques trouvées) ──
        function activateQuestCard() {
            const card = currentQuestCard;
            if (!card) return;
            journalEvenement('quest_completed', { quete_locale: card.id });
            Bruitages.jouer('recompense');
            document.getElementById('questScreen').classList.remove('show');
            currentQuestCard = null;
            // Dialogue de réussite (éditeur, 11/12), puis la cristallisation.
            const fin = dialoguesEvenement('quete_fin', { quete: card.id });
            const suite = () => {
                collectCardDirect(card);
                // Libéré APRÈS l'ouverture du rituel : la console ne réapparaît pas entre les deux.
                _showNearbyConsoles('chasse');
            };
            if (fin.length) vnShow(fin, suite); else suite();
        }

        function closeQuestScreen() {
            document.getElementById('questScreen').classList.remove('show');
            _showNearbyConsoles('chasse');
            // Chasse en cours : ses reliques sont DANS la zone du POI, le joueur n'en
            // sort jamais. Marquée « vue » comme les autres, la console ne revenait
            // plus et seul un tap sur le marqueur rouvrait la chasse. Elle revient
            // ici au premier pas.
            if (currentQuestCard && currentQuestCard.poiId) _poiDismissed.poi.delete(currentQuestCard.poiId);
        }

        // ── Collecte directe (sans quête, ou après quête complète) ──
        function collectCardDirect(card) {
            // Déjà collectée (double déclenchement) : rien ne se rejoue.
            if (collectedCards.includes(card.id)) {
                journalEvenement('collecte_doublon_evitee', { card: card.id });
                return;
            }
            const poi = POIS.find(p => p.localCardId === card.id) ||
                        POIS.find(p => p.id === card.poiId);
            collectedCards.push(card.id);
            if (!cardLevels[card.id]) cardLevels[card.id] = { level: 0, experience: 0, dustSpent: 0 };
            if (poi && poi.localCardId && card.id === poi.localCardId) {
                thematicState[poi.id] = { drawnCardId: null, drawnAt: Date.now(), collected: true };
            }
            updatePOIVisibility();
            checkNearbyPOI();
            // Encadré beige « Elle est là… » (première capture hors carte tutoriel) :
            // retiré à la demande de David (16/10), il recouvrait l'écran de
            // cristallisation. showOnboardingToast a été supprimée depuis.
            if (!playerStats._firstCaptureDone && card.id !== 'ob_tutorial_card') {
                playerStats._firstCaptureDone = true;
            }
            // v3 : capture d'une carte-lieu → point-souvenir + maj du % de la zone.
            markVisitedPoint('card', card.id);
            refreshZonesLayer();
            openCollectRitual(card);
            saveProgress();
        }

        function collectCard() {
            if (!currentNearbyPOI) return;
            saveProgress();
            const poi = currentNearbyPOI;
            const seen = new Set();
            const allCards = Object.values(COLLECTIONS).flatMap(c => c.cards).filter(c => seen.has(c.id) ? false : seen.add(c.id));
            const card = allCards.find(c => c.poiId === poi.id && !collectedCards.includes(c.id));
            if (!card) return;
            // Route vers la quête si elle existe, sinon collecte directe
            startLocalQuest(card);
        }

        // ── Switch vue isométrique : Zoom In ↔ Zoom Out ──
        const MAP_VIEW = {
            close: { pitch: 50, zoom: 17, label: '🔭', desc: 'Vue proche',   camOffset: 0.0012 },
            far:   { pitch: 0,  zoom: 13.5, label: '🗺️', desc: 'Vue ensemble', camOffset: 0 }
        };
        let _mapViewMode = 'close';

        // ── Panneau vitesse de marche ──
        let _speedPanelOpen = false;
        function toggleSpeedPanel(e) {
            if (e) e.preventDefault();
            // B10 (19/10) : outil de développement — réservé au mode test
            if (!_speedPanelOpen && !_modeTestAutorise()) return;
            _speedPanelOpen = !_speedPanelOpen;
            const panel = document.getElementById('walkSpeedPanel');
            if (panel) panel.classList.toggle('open', _speedPanelOpen);
        }

        function onWalkSpeedSlider(val) {
            _walkSpeed = parseFloat(val);
            _updateSpeedLabel();
        }

        function setWalkPreset(val, name) {
            _walkSpeed = val;
            const sl = document.getElementById('walkSpeedSlider');
            if (sl) sl.value = val;
            _updateSpeedLabel();
            // Mettre à jour les boutons preset
            document.querySelectorAll('.walk-speed-preset').forEach(b => {
                b.classList.toggle('active', b.textContent.includes(name));
            });
        }

        function _updateSpeedLabel() {
            const lbl = document.getElementById('walkSpeedLabel');
            if (!lbl) return;
            if (_walkSpeed <= 0.55)      lbl.textContent = 'Lente';
            else if (_walkSpeed <= 1.0)  lbl.textContent = 'Marche';
            else if (_walkSpeed <= 2.0)  lbl.textContent = 'Course';
            else                          lbl.textContent = 'Sprint';
        }

        function toggleMapView() {
            if (_mapViewMode === 'close') _camZoomProche = map.getZoom();   // retrouvé au retour
            _mapViewMode = _mapViewMode === 'close' ? 'far' : 'close';
            // La longue-vue a servi : plus de pulsation pour réclamer le retour,
            // se déplacer ramène aussi la vue proche. Démo assise (sans GPS) : en vue
            // éloignée, les jumelles pulsent pour inviter à revenir en vue proche.
            if (!CONFIG.gps && _mapViewMode === 'far') uiPulser('#viewToggleBtn', { garder: true });
            else uiArreterPulse('#viewToggleBtn');
            const v   = MAP_VIEW[_mapViewMode];
            const btn = document.getElementById('viewToggleBtn');
            // Cap de carte : en vue proche, celui du joueur si le GPS le fournit ; en vue
            // d'ensemble, la rotation en cours est gardée (David, 03/11 : le dézoom ne
            // tourne plus la carte). Le décalage « tiers bas » suit ce cap.
            // 16/11 : rotation manuelle gardée dans les deux sens ; la vue proche
            // retrouve le zoom (et l'inclinaison qui va avec) laissé au doigt.
            let capVue = map.getBearing();
            const zoomVue  = _mapViewMode === 'close' ? _camZoomProche : v.zoom;
            const pitchVue = _mapViewMode === 'close' ? _camPitch(zoomVue) : v.pitch;
            const centreVue = _geoCentreCamera(playerPos, capVue, zoomVue);
            if (_mapViewMode === 'close' && _geoSuiviCoupe) {
                _geoSuiviCoupe = false;
                const btnR = document.getElementById('geoRecentrerBtn');
                if (btnR) btnR.classList.remove('show');
            }
            // Premier dézoom du tutoriel (David, 23/10) : vol lent cadré sur le
            // périmètre, qui apparaît dès le départ ; Clara attend que le joueur ait
            // vu la vue (_tutoDezoomPret). Tous les dézooms gardent ce vol lent
            // (David, 24/10) ; seul le rezoom reste rapide.
            const premierDezoom = _mapViewMode === 'far' && _tutoActif() && !_tutoEtat.s14 && !_tutoEtat.dezoomLent;
            const DUREE_BASCULE = _mapViewMode === 'far' ? DUREE_PREMIER_DEZOOM : 600;
            let cadrage = { center: centreVue, zoom: zoomVue };
            if (premierDezoom) {
                _tutoEtat.dezoomLent = true;
                _tutoDezoomPret = Date.now() + DUREE_PREMIER_DEZOOM + DELAI_CLARA_DEZOOM;
                guideFocusFin();
                if (!_tutoEtat.terrain) { _tutoEtat.terrain = true; _tuto12Terrain(0); }
                _tutoSauver();
                const co = TEST_PERIMETER.geometry.coordinates[0];
                const lngs = co.map(c => c[0]), lats = co.map(c => c[1]);
                const cam = map.cameraForBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
                    { padding: { top: 130, bottom: 170, left: 30, right: 30 }, bearing: 0 });
                if (cam && cam.center) cadrage = { center: cam.center, zoom: cam.zoom };
                capVue = 0;   // exception validée : le premier dézoom du tutoriel cadre le périmètre nord en haut
            }
            // Le joystick et le GPS recentraient la caméra pendant le vol, ce qui
            // coupait l'animation net à chaque pas. Ils s'effacent le temps du trajet.
            _viewTransition = true;
            if (_viewTransitionTimer) { clearTimeout(_viewTransitionTimer); _viewTransitionTimer = null; }
            // Pendant la bascule, un voile transparent avale taps et clics
            // (David, 24/10) : rien ne se déclenche au milieu du vol.
            let voile = document.getElementById('basculeVoile');
            if (!voile) {
                voile = document.createElement('div');
                voile.id = 'basculeVoile';
                voile.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:none;touch-action:none;';
                document.body.appendChild(voile);
            }
            voile.style.display = 'block';
            map.easeTo({
                center:  cadrage.center,
                bearing: capVue,
                pitch:   pitchVue,
                zoom:    cadrage.zoom,
                padding: _camPadding(_mapViewMode),   // joueur bas en vue proche, centré en vue d'ensemble
                duration: DUREE_BASCULE,
                easing: t => t < 0.5 ? 2*t*t : -1+(4-2*t)*t
            });
            if (btn) {
                _jumellesMajIcone(btn);   // jumelles (vue proche) / personnage (vue d'ensemble)
                btn.classList.toggle('zoomed-out', _mapViewMode === 'far');
                btn.title = v.desc;
            }
            // Mode planification
            const isPlanning = _mapViewMode === 'far';
            // .planning-mode masque les ressources au sol (poussière, échos, orbes…).
            // On les cache dès le départ du dézoom, mais on ne les rend qu'à
            // l'arrivée du rezoom : les rendre au départ affichait toute la poussière
            // de la ville pendant les 600 ms où la caméra était encore au large.
            // Bénéfice au passage : bien moins de marqueurs à repositionner
            // pendant le vol, donc une bascule plus fluide dans les deux sens.
            if (isPlanning) {
                document.body.classList.add('planning-mode');
                try { checkNearbyPOI(); } catch (e) {}   // ressources masquées : leurs consoles se ferment
            }
            _viewTransitionTimer = setTimeout(() => {
                _viewTransitionTimer = null;
                _viewTransition = false;
                voile.style.display = 'none';
                if (!isPlanning) {
                    document.body.classList.remove('planning-mode');
                    try { checkNearbyPOI(); } catch (e) {}   // ressources de nouveau visibles
                }
            }, DUREE_BASCULE + 20);
            // Activer le pan & zoom en mode planning, les désactiver autrement
            if (isPlanning) {
                map.dragPan.enable();
                map.scrollZoom.enable();
                map.touchZoomRotate.enable();
                map.doubleClickZoom.enable();
            } else {
                map.dragPan.disable();
                map.scrollZoom.disable();
                map.touchZoomRotate.disable();
                map.doubleClickZoom.disable();
            }
            updateQuestMarkers();
            // Re-trigger l'animation du bandeau
            if (isPlanning) {
                const banner = document.getElementById('planningBanner');
                if (banner) {
                    banner.style.animation = 'none';
                    void banner.offsetWidth;
                    banner.style.animation = '';
                }
            }
            // Le guide attend ce geste à son étape « spyglass ». On ne signale que
            // le passage EN vue planification : c'est la hauteur qu'on lui montre.
            if (isPlanning && typeof _obGuideEvent === 'function') {
                try { _obGuideEvent('map_planning'); _obGuideRefresh(); } catch (e) {}
            }
        }
        // Démo assise : la pulsation des jumelles survit aux remises à zéro du guidage
        // (guideFocusFin, fin de tunnel) tant que dure la vue éloignée.
        if (!CONFIG.gps) setInterval(() => {
            if (typeof _mapViewMode === 'undefined' || _mapViewMode !== 'far' || _gf) return;
            const b = document.getElementById('viewToggleBtn');
            if (b && !b.classList.contains('ui-pulse') && !b.querySelector('.ui-pulse')) uiPulser(b, { garder: true });
        }, 1000);

        function collectCarnetResource() {
            if (!currentNearbyCarnetResource) return;
            const pt = currentNearbyCarnetResource;
            const type = _getCarnetResourceType(pt.id);
            // Ajout 1 ressource au sac
            bagInv[type.key] = (bagInv[type.key] || 0) + 1;
            Bruitages.jouer('ressource');
            // Marquer comme collecté
            if (!collectedCarnetResources.includes(pt.id)) collectedCarnetResources.push(pt.id);
            markPoiCollected(pt.id, 'carnet');
            // Retirer le marker visuel
            const idx = carnetResourceMarkers.findIndex(m => m.pt.id === pt.id);
            if (idx >= 0) {
                try { carnetResourceMarkers[idx].marker.remove(); } catch(e) {}
                carnetResourceMarkers.splice(idx, 1);
            }
            currentNearbyCarnetResource = null;
            document.getElementById('nearbyCarnetResource').classList.add('hidden');
            // Update HUD pellicules si nécessaire
            if (type.key === 'pellicules') updateCameraHUD();
            updateCarnetResourceVisibility();
            saveProgress();
            // Toast
            showToast(TF('%1 +1 %2', type.emoji, T(type.label)));
        }

        function collectDust() {
            if (!currentNearbyDust) return;
            // Le forçage de _obDone qui vivait ici terminait le tutoriel d'un coup :
            // il datait d'une époque où aucune poussière n'était ramassable avant la
            // fin du tuto. Le point de poussière du tutoriel se ramasse EN plein
            // tutoriel — le forcer ici couperait le parcours guidé net.
            const _dust = currentNearbyDust;
            collectedDustPoints.push(_dust.id);
            markPoiCollected(_dust.id, 'dust');
            // Rendement fixe pour le point du tutoriel (cf. _obSpawnTutorialDust) :
            // un tirage bas laisserait le joueur incapable de finir son chapitre.
            const amount = _dust.amount || (Math.floor(Math.random() * (MAX_DUST_DROP - MIN_DUST_DROP + 1)) + MIN_DUST_DROP);
            memorialDust += amount;
            Bruitages.jouer('poussiere');
            document.getElementById('dustCounter').textContent = memorialDust;
            updateDustVisibility();
            checkNearbyPOI();
            saveProgress();
            if (typeof _obGuide === 'object' && _obGuide.active) {
                setTimeout(() => { try { _obGuideEvent('dust_collected'); _obGuideRefresh(); } catch(e) {} }, 300);
            }
            if (typeof _tutoEvenement === 'function') _tutoEvenement('poussiere', _dust.id);
            // Toast poussière
            const ex = document.getElementById('dustCollectToast');
            if (ex) ex.remove();
            const toast = document.createElement('div');
            toast.id = 'dustCollectToast';
            toast.style.cssText = [
                'position:fixed','top:80px','left:50%','transform:translateX(-50%)',
                'background:linear-gradient(135deg,#3b0764,#581c87)',
                'color:#e9d5ff','padding:10px 20px','border-radius:20px',
                'font-size:14px','font-weight:700','z-index:9999',
                'border:1px solid rgba(168,85,247,0.5)',
                'box-shadow:0 4px 16px rgba(168,85,247,0.4)',
                'pointer-events:none',
                'display:flex','align-items:center','gap:8px',
                'animation:filmToastAnim 2.8s ease forwards'
            ].join(';');
            toast.innerHTML = `${dustIconHtml(20)}<span>${TF('+%1 poussière mémorielle', amount)}</span>`;
            document.body.appendChild(toast);
            setTimeout(() => { if (toast.parentNode) toast.remove(); }, 3000);
        }

        function collectEcho() {
            if (!currentNearbyEcho) return;

            const capturedSupertype = currentNearbyEcho.supertype;
            collectedEchoes.push(currentNearbyEcho.id);
            markPoiCollected(currentNearbyEcho.id, 'echoes');
            bagInv.echos[capturedSupertype] = (bagInv.echos[capturedSupertype] || 0) + 1;
            updateEchoVisibility();
            checkNearbyPOI();

            if (!hasSeenEchoTuto) hasSeenEchoTuto = true;
            saveProgress();

            // Toast à chaque collecte
            const supertypeInfo = SUPERTYPES[capturedSupertype] || {};
            setTimeout(() => {
                const allCardsFlat = Object.values(COLLECTIONS).flatMap(c => c.cards);

                // Chercher une carte possédée du bon supertype avec folder non encore débloqué
                const targetCard = allCardsFlat.find(c =>
                    collectedCards.includes(c.id) &&
                    (c.supertype === capturedSupertype || c.supertype2 === capturedSupertype) &&
                    c.echoFolder &&
                    !(bagInv.echoFoldersUnlocked && bagInv.echoFoldersUnlocked[c.id])
                );

                document.getElementById('echoTutoName').textContent =
                    TF('%1 Écho %2', '', T(supertypeInfo.name || '')).trim();   // la pastille est à côté
                document.getElementById('echoTutoIcon').innerHTML = supertypePastille(capturedSupertype, 36) || '✨';

                const descEl   = document.getElementById('echoTutoDesc');
                const targetEl = document.getElementById('echoTutoTarget');

                if (targetCard) {
                    descEl.textContent        = 'Un fragment t\'attend dans le carnet de :';
                    targetEl.style.display    = 'block';
                    targetEl.style.color      = 'white';   // pigment jamais en texte (charte)
                    targetEl.textContent      = '→ ' + targetCard.name;
                    targetEl.onclick = () => {
                        closeEchoTutoToast();
                    };
                } else {
                    descEl.textContent        = TF('Explore Lyon pour trouver une carte %1 à qui le confier.', T(supertypeInfo.name || ''));
                    targetEl.style.display    = 'none';
                }

                const toast = document.getElementById('echoTutoToast');
                toast.style.display = 'block';
                setTimeout(() => closeEchoTutoToast(), 7000);
            }, 500);
        }
        function collectOrb() {
            if (!currentNearbyOrb) return;
            // Même raison que dans collectDust : l'orbe du tutoriel se ramasse
            // pendant le tutoriel, forcer _obDone ici y mettrait fin.
            collectedOrbs.push(currentNearbyOrb.id);
            markPoiCollected(currentNearbyOrb.id, 'orbs');
            bagInv.orbes += 1;
            Bruitages.jouer('orbe');
            updateOrbVisibility();
            checkNearbyPOI();
            saveProgress();
            if (typeof _obGuide === 'object' && _obGuide.active) {
                setTimeout(() => { try { _obGuideEvent('orb_collected'); _obGuideRefresh(); } catch(e) {} }, 300);
            }
            if (typeof _tutoEvenement === 'function') _tutoEvenement('orbe');
            // Toast
            const toast = document.createElement('div');
            toast.style.cssText = 'position:fixed;top:80px;left:50%;transform:translateX(-50%);background:linear-gradient(135deg,#312E81,#1e1b4b);color:#A5B4FC;padding:10px 20px;border-radius:20px;font-size:14px;font-weight:700;z-index:9999;border:1px solid rgba(99,102,241,0.5);box-shadow:0 4px 16px rgba(99,102,241,0.4);pointer-events:none;';
            toast.textContent = '🔮 +1 Orbe de mémoire !';
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 2500);
        }

        function fermerConsoleScroll() {
            const el = document.getElementById('nearbyScroll');
            if (el) el.classList.add('hidden');
            if (currentNearbyScroll && typeof _poiDismissed === 'object' && _poiDismissed.scroll) {
                _poiDismissed.scroll.add(currentNearbyScroll.id);
            }
            if (typeof stackNearbyPanels === 'function') stackNearbyPanels();
        }

        function collectScroll() {
            if (!currentNearbyScroll) return;
            // Ancien forçage de fin de tutoriel : jamais pendant le tutoriel
            // Bellecour, dont le terrain s'ouvre dès la section 12.
            if (!_obDone && !_tutoActif()) { _obDone = true; _obAct2Done = true; _obAct3Done = true; }
            const scroll = currentNearbyScroll;
            // Console masquée d'emblée : si la suite échoue, elle ne reste pas à
            // l'écran, inerte. Un parchemin déjà ramassé ne compte pas deux fois.
            const _consoleScroll = document.getElementById('nearbyScroll');
            if (_consoleScroll) _consoleScroll.classList.add('hidden');
            if (collectedScrolls.includes(scroll.id)) { currentNearbyScroll = null; return; }
            compterLecture('ouvertures', 'parchemin:' + scroll.id);
            collectedScrolls.push(scroll.id);
            Bruitages.jouer('parchemin');
            markPoiCollected(scroll.id, 'scrolls');
            markVisitedPoint('scroll', scroll.id); // v3 : point-souvenir (n'affecte pas le % zone)
            if (typeof _obOnCollectScroll === 'function') _obOnCollectScroll();
            bagInv.parchemins.push({ id: scroll.id, name: 'Parchemin', desc: T("Trouvé lors de ton exploration.") });
            updateScrollVisibility();
            updateLootVisibility();
            setTimeout(() => {
                _capStart();
                const weather = getSimulatedWeather();
                const hour = getSimulatedHour();
                const condKey = weather || (hour >= 22 || hour < 6 ? 'night' : hour >= 6 && hour < 9 ? 'dawn' : hour >= 9 && hour < 19 ? 'day' : 'dusk');
                _applyCaptureLayers(condKey);
            }, 500);
            checkNearbyPOI();
            saveProgress();
            // Toast
            const toast = document.createElement('div');
            toast.style.cssText = 'position:fixed;top:80px;left:50%;transform:translateX(-50%);background:linear-gradient(135deg,#78350F,#451a03);color:#FCD34D;padding:10px 20px;border-radius:20px;font-size:14px;font-weight:700;z-index:9999;border:1px solid rgba(217,119,6,0.5);box-shadow:0 4px 16px rgba(217,119,6,0.4);pointer-events:none;';
            toast.textContent = T('📜 Parchemin collecté');
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 2500);
        }


        function closeCardPopup() {
            document.getElementById('cardPopup').classList.remove('show');
        }

        function openRevealedCard() {
            if (!lastRevealedCard) return;
            closeCardPopup();
            // Small delay so the toast closes cleanly before opening card
            setTimeout(() => openCardDetail(lastRevealedCard), 150);
        }

        // ==================== COLLECTIONS UI ====================

        let currentColTab = 'collections';

        // ==================== AVATAR MENU ====================

        function toggleAvatarMenu() {
            const menu = document.getElementById('avatarMenu');
            // Entrée « Mode test » : seulement avec le code équipe (ou déverrouillé)
            const itemTest = menu.querySelector('.avatar-menu-item--test');
            if (itemTest) itemTest.style.display = _modeTestAutorise() ? '' : 'none';
            const sep = menu.querySelector('.avatar-menu-divider');
            if (sep) sep.style.display = _modeTestAutorise() ? '' : 'none';
            menu.classList.toggle('hidden');
        }

        function closeAvatarMenu() {
            document.getElementById('avatarMenu').classList.add('hidden');
        }

        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            const wrap = document.getElementById('avatarBtn')?.closest('.hud-avatar-wrap');
            if (wrap && !wrap.contains(e.target)) closeAvatarMenu();
        });

        // ── Suivi cartes "new" (jamais consultées) ───────────────
        let _seenCardIds = new Set();

        function openCollections() {
            _hideAllNearbyConsoles('collection');
            _obOnOpenCollections();
            document.getElementById('collectionsPanel').classList.add('show');
            albSwitchTab(_albCurrentTab || 'cards');
        }

        function closeCollections() {
            _showNearbyConsoles('collection');
            document.getElementById('collectionsPanel').classList.remove('show');
            selectedCollectionId = null;
            if (typeof _obGuide === 'object' && _obGuide.active) setTimeout(() => _obGuideRefresh(), 120);
        }

        let _albCurrentTab = 'cards';
        // Lot 3.3 (playtest) : filtres cumulables (une carte s'affiche si elle
        // correspond à l'un d'eux), second tap = désactivation, « Toutes » vide
        // la sélection et est allumé quand aucun filtre n'est actif.
        const _albCardTypeFilter = new Set();

        function _albUpdateTypeButtons() {
            const buttons = document.querySelectorAll('.alb-type-btn');
            buttons.forEach(btn => {
                const type = btn.dataset.type;
                btn.classList.toggle('active', type ? _albCardTypeFilter.has(type) : _albCardTypeFilter.size === 0);
            });
            const strip = document.getElementById('albTypeStrip');
            if (strip) strip.style.display = _albCurrentTab === 'cards' ? 'flex' : 'none';
        }

        function _albSetCardTypeFilter(type) {
            if (!type) _albCardTypeFilter.clear();
            else if (_albCardTypeFilter.has(type)) _albCardTypeFilter.delete(type);
            else _albCardTypeFilter.add(type);
            _albUpdateTypeButtons();
            _albRenderCards();
        }

        function albSwitchTab(tab) {
            _albCurrentTab = tab;
            ['cards','collections','ville'].forEach(t => {
                const b = document.getElementById('albTab-' + t);
                if (b) b.classList.toggle('active', t === tab);
            });
            _albUpdateTypeButtons();
            if (tab === 'cards')            _albRenderCards();
            else if (tab === 'collections') _albRenderCollections();
            else if (tab === 'ville')       _albRenderVille();
        }

        function _albRenderCards() {
            const el = document.getElementById('albContent');
            if (!el) return;
            const all = getAllCards();
            // Onglet Cartes = toutes les cartes
            let thematic  = all;
            if (_albCardTypeFilter.size) {
                const types = [..._albCardTypeFilter].map(t => t.toLowerCase());
                thematic = thematic.filter(c => {
                    const cardType = (c.type || '').toLowerCase();
                    return types.some(t => cardType.includes(t));
                });
            }
            const collected = thematic.filter(c => collectedCards.includes(c.id));
            const locked    = thematic.filter(c => !collectedCards.includes(c.id));

            const isNew     = c => !_seenCardIds.has(c.id);
            const newCards  = collected.filter(isNew).sort((a,b) => a.name.localeCompare(b.name,'fr'));
            const seenCards = collected.filter(c => !isNew(c)).sort((a,b) => a.name.localeCompare(b.name,'fr'));

            let html = '';

            if (newCards.length) {
                html += '<div class="alb-section-title">Nouvelles</div>';
                html += '<div class="alb-cards-grid">';
                newCards.forEach(card => { html += _albCardThumb(card, true); });
                html += '</div>';
            }

            if (seenCards.length) {
                html += '<div class="alb-section-title">Ma collection</div>';
                html += '<div class="alb-cards-grid">';
                seenCards.forEach(card => { html += _albCardThumb(card, false); });
                html += '</div>';
            }

            if (locked.length) {
                html += '<div class="alb-section-title">Non découvertes</div>';
                html += '<div class="alb-cards-grid">';
                locked.forEach(() => {
                    html += '<div class="alb-card"><span class="alb-card-locked">?</span></div>';
                });
                html += '</div>';
            }

            el.innerHTML = html;
        }

        function _albCardThumb(card, showNew) {
            // Niveau réel de la carte (cardLevels), affiché comme sur la fiche.
            const _niv = (cardLevels[card.id] || {}).level || 0;
            const lvl = _niv >= MAX_LEVEL ? 'MAX' : _niv;
            const img = card.image
                ? `<img src="${card.image}" style="width:36px;height:36px;object-fit:cover;border-radius:50%;" onerror="this.style.display='none'">`
                : `<span style="font-size:18px;">🎴</span>`;
            // Univers en pastille dans le coin bas gauche (David, 17/11),
            // deux au plus ; l'image de la carte reste au centre.
            const sts = [card.supertype, card.supertype2].filter(s => s && SUPERTYPES[s]).slice(0, 2);
            const pastilles = sts.length
                ? `<span class="alb-st">${sts.map(s => supertypePastille(s, 16)).join('')}</span>` : '';
            return `<div class="alb-card alb-collected" onclick="_albOpenCard('${card.id}')">
                ${showNew ? '<span class="alb-new-badge">NEW</span>' : ''}
                <div class="alb-card-art">${img}</div>
                <div class="alb-card-name">${card.name}</div>
                <span class="alb-lv">Nv.${lvl}</span>
                ${pastilles}
            </div>`;
        }

        function _albOpenCard(cardId) {
            const card = getAllCards().find(c => c.id === cardId);
            if (!card) return;
            _seenCardIds.add(cardId);
            // Ne pas fermer la collection — elle sert de fond flouté
            // Juste désactiver les interactions pendant que la carte est ouverte
            const panel = document.getElementById('collectionsPanel');
            if (panel) panel.style.pointerEvents = 'none';
            _cardDetailSource = 'collections';
            setTimeout(() => openCardDetail(card), 80);
        }

        // Génère le path SVG d'un pentagone centré dans un viewBox 100x100
        function _pentaPath() {
            const cx = 50, cy = 52, r = 46;
            const pts = [];
            for (let i = 0; i < 5; i++) {
                const a = (i * 72 - 90) * Math.PI / 180;
                pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
            }
            return pts.map((p,i) => (i===0?'M':'L') + p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ') + ' Z';
        }

        function _pentaSVG(color, icon, size, opacity) {
            const p = _pentaPath();
            const s = size || 100;
            // Gradient de la couleur
            const id = 'pg' + Math.random().toString(36).slice(2,7);
            return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="${color}" stop-opacity="0.9"/>
                        <stop offset="100%" stop-color="${color}" stop-opacity="0.55"/>
                    </linearGradient>
                    <filter id="sh${id}"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="${color}" flood-opacity="0.4"/></filter>
                </defs>
                <path d="${p}" fill="url(#${id})" filter="url(#sh${id})" stroke="${color}" stroke-width="1.5" stroke-opacity="0.6"/>
                <text x="50" y="57" text-anchor="middle" font-size="30" dominant-baseline="middle">${icon}</text>
            </svg>`;
        }

        function _albRenderCollections() {
            const el = document.getElementById('albContent');
            if (!el) return;
            // David, 19/10 : les pentagones sont masqués, l'onglet reste avec ce seul message
            el.innerHTML = `<div class="alb-coll-a-venir alb-coll-a-venir--seul">${T('Collections à venir')}</div>`;
            return;
            const all = getAllCards();
            let html = '<div class="alb-coll-grid">';

            Object.entries(COLLECTION_DEFS).forEach(([colId, colDef]) => {
                const cards    = all.filter(c => (c.collections||[]).includes(colId));
                if (!cards.length) return;
                const colCards = cards.filter(c => collectedCards.includes(c.id));
                const color    = colDef.color || '#a78bfa';
                const svg      = _pentaSVG(color, colDef.icon);
                html += `<div class="alb-penta-cell" onclick="_albOpenCollection('${colId}')">
                    <div class="alb-penta-wrap">${svg}</div>
                    <div class="alb-penta-label">${colDef.name}</div>
                    <div class="alb-penta-count">${colCards.length}/${cards.length}</div>
                </div>`;
            });
            html += '</div>';
            el.innerHTML = html;
        }

        function _albOpenCollection(colId) {
            const colDef = COLLECTION_DEFS[colId];
            if (!colDef) return;
            const all      = getAllCards();
            const cards    = all.filter(c => (c.collections||[]).includes(colId));
            const color    = colDef.color || '#a78bfa';

            // Grand pentagone SVG avec cartes en dot à l'intérieur
            const dotRadius = 14;
            // Positions en grille centrée dans le pentagone
            const dots = cards.map(card => {
                const isColl = collectedCards.includes(card.id);
                const sym    = isColl ? (supertypePastille(card.supertype, 22) || '🎴') : '?';
                return `<div class="alb-penta-card-dot ${isColl?'collected':''}"
                    onclick="event.stopPropagation();${isColl?`_albOpenCard('${card.id}')`:''}"
                    title="${isColl?card.name:'???'}">${sym}</div>`;
            }).join('');

            const bigSvg = _pentaSVG(color, '', 200);
            const detail = document.getElementById('albCollDetail');
            detail.innerHTML = `
                <div class="alb-penta-big">
                    ${bigSvg}
                    <div class="alb-penta-cards-inside">${dots}</div>
                </div>
                <div class="alb-coll-detail-name">${colDef.name}</div>
                <div class="alb-coll-detail-count">${TF('%1 / %2 cartes', cards.filter(c=>collectedCards.includes(c.id)).length, cards.length)}</div>
                <div class="alb-coll-a-venir">${T('Collections à venir')}</div>
            `;

            const overlay = document.getElementById('albCollOverlay');
            overlay.classList.add('show');
        }

        function _albCloseOverlay(e) {
            if (e && e.target !== document.getElementById('albCollOverlay')) return;
            document.getElementById('albCollOverlay').classList.remove('show');
        }

        function _albRenderVille() {
            const el = document.getElementById('albContent');
            if (!el) return;
            const all   = getAllCards();
            const local = all.filter(c => c.cardKind === 'local');
            const collected = local.filter(c => collectedCards.includes(c.id));
            const locked    = local.filter(c => !collectedCards.includes(c.id));

            const isNew    = c => !_seenCardIds.has(c.id);
            const newCards = collected.filter(isNew).sort((a,b) => a.name.localeCompare(b.name,'fr'));
            const seenCards = collected.filter(c => !isNew(c)).sort((a,b) => a.name.localeCompare(b.name,'fr'));

            let html = '';
            if (newCards.length) {
                html += '<div class="alb-section-title">Nouvelles</div><div class="alb-cards-grid">';
                newCards.forEach(card => { html += _albCardThumb(card, true); });
                html += '</div>';
            }
            if (seenCards.length) {
                html += '<div class="alb-section-title">Découvertes</div><div class="alb-cards-grid">';
                seenCards.forEach(card => { html += _albCardThumb(card, false); });
                html += '</div>';
            }
            if (locked.length) {
                html += '<div class="alb-section-title">Non découvertes</div><div class="alb-cards-grid">';
                locked.forEach(() => { html += '<div class="alb-card"><span class="alb-card-locked">?</span></div>'; });
                html += '</div>';
            }
            if (!local.length) {
                html = '<div style="text-align:center;padding:40px 20px;color:rgba(255,255,255,0.25);font-size:13px;">Explorez Lyon pour découvrir des cartes locales.</div>';
            }
            el.innerHTML = html;
        }

        // Compat legacy : onglet lu par renderCollectionsList
        let currentColMainTab = 'collections';

        // Cherche une carte par id dans toutes les sources, y compris la carte tutoriel
        function getCardById(id) {
            if (id === 'ob_tutorial_card') return OB_TUTORIAL_CARD;
            return getAllCards().find(c => c.id === id) || null;
        }

        function renderCollectionsList() {
            const listDiv = document.getElementById('collectionsList');
            // L'album a remplacé #collectionsList : ce rendu legacy n'a plus de
            // conteneur et faisait planter addTestCards() (« Débloquer toutes les
            // cartes ») avant le refresh de l'UI. On délègue au shim album.
            if (!listDiv) { albSwitchTab(typeof _albCurrentTab !== 'undefined' ? (_albCurrentTab || 'cards') : 'cards'); return; }
            listDiv.innerHTML = '';

            const activeTab = currentColMainTab || 'collections';
            const allCards = getAllCards();

            if (activeTab === 'collections') {
                // Grouper par COLLECTION_DEFS
                Object.entries(COLLECTION_DEFS).forEach(([colId, colDef]) => {
                    const cards = allCards.filter(c => (c.collections || []).includes(colId));
                    if (cards.length === 0) return;
                    const collectedInCol = cards.filter(c => collectedCards.includes(c.id));

                    const div = document.createElement('div');
                    div.className = 'collection-item';

                    const cardsGrid = document.createElement('div');
                    cardsGrid.className = 'collection-cards-inline';
                    cards.forEach(card => {
                        const isCollected = collectedCards.includes(card.id);
                        const cardEl = document.createElement('div');
                        cardEl.className = `card-item ${isCollected ? 'collected' : 'locked'}`;
                        cardEl.style.position = 'relative';
                        if (isCollected) {
                            cardEl.dataset.cardId = card.id;
                            cardEl.onclick = (e) => { e.stopPropagation(); openCardDetail(card); };
                        }
                        const kindBadge = card.cardKind === 'thematic' ? '<span style="font-size:8px;color:#f59e0b;margin-top:2px;">⋆ thém.</span>' : '';
                        const hasNewTrivia = isCollected && (_cdState(card.id).newTriviaAvailable);
                        const trivDot = isCollected ? `<div class="trivia-dot" style="display:${hasNewTrivia ? 'block' : 'none'}"></div>` : '';
                        cardEl.innerHTML = `${trivDot}<div class="card-icon">${isCollected ? (supertypePastille(card.supertype, 48) || '🎴') : '❓'}</div><div class="card-name">${isCollected ? card.name : '???'}</div>${kindBadge}`;
                        cardsGrid.appendChild(cardEl);
                    });

                    const pct = cards.length > 0 ? (collectedInCol.length / cards.length) * 100 : 0;
                    div.innerHTML = `
                        <div class="collection-item-header">
                            <span style="font-size:22px;margin-right:10px;">${colDef.icon}</span>
                            <div style="flex:1;min-width:0;">
                                <h3 class="collection-item-title">${colDef.name}</h3>
                                <p class="collection-item-desc">${colDef.description}</p>
                            </div>
                            <span class="collection-badge">${collectedInCol.length}/${cards.length}</span>
                            <span class="collection-chevron">▾</span>
                        </div>
                        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;background:${colDef.color||'#c9913a'};"></div></div>`;
                    div.appendChild(cardsGrid);
                    div.onclick = (e) => { if (e.target.closest('.card-item')) return; div.classList.toggle('open'); };
                    listDiv.appendChild(div);
                });

            } else if (activeTab === 'locales') {
                const localCards = allCards.filter(c => c.cardKind === 'local');
                const collected = localCards.filter(c => collectedCards.includes(c.id));
                const summary = document.createElement('div');
                summary.style.cssText = 'text-align:center;padding:8px 0 16px;font-size:12px;color:rgba(255,255,255,0.4);';
                summary.textContent = TF('%1 / %2 cartes locales découvertes', collected.length, localCards.length);
                listDiv.appendChild(summary);

                const grid = document.createElement('div');
                grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:10px;';
                localCards.forEach(card => {
                    const isCollected = collectedCards.includes(card.id);
                    const el = document.createElement('div');
                    el.className = `card-item ${isCollected ? 'collected' : 'locked'}`;
                    el.style.cssText = 'padding:10px 6px;border-radius:10px;position:relative;';
                    if (isCollected) {
                        el.dataset.cardId = card.id;
                        el.onclick = () => openCardDetail(card);
                    }
                    const hasNewTrivia = isCollected && (_cdState(card.id).newTriviaAvailable);
                    const trivDot = isCollected ? `<div class="trivia-dot" style="display:${hasNewTrivia ? 'block' : 'none'}"></div>` : '';
                    el.innerHTML = `${trivDot}<div class="card-icon" style="font-size:20px;">${isCollected ? (supertypePastille(card.supertype, 26) || '🗺️') : '❓'}</div><div class="card-name" style="font-size:10px;">${isCollected ? card.name : '???'}</div>`;
                    grid.appendChild(el);
                });
                listDiv.appendChild(grid);

            } else { // thematiques
                const tutorialCard = collectedCards.includes('ob_tutorial_card') ? [OB_TUTORIAL_CARD] : [];
                const themCards = [...tutorialCard, ...allCards.filter(c => c.cardKind === 'thematic')];
                // Le Passant n'a pas de season — on l'inclut directement si collecté
                const s1Cards = [
                    ...tutorialCard,
                    ...themCards.filter(c => c.id !== 'ob_tutorial_card' && (c.seasons || []).includes(CURRENT_SEASON))
                ];
                const collected = s1Cards.filter(c => collectedCards.includes(c.id));

                const summary = document.createElement('div');
                summary.style.cssText = 'text-align:center;padding:8px 0 4px;font-size:12px;color:rgba(255,255,255,0.4);';
                summary.textContent = TF('Saison 1 · %1 / %2 cartes thématiques', collected.length, s1Cards.length);
                listDiv.appendChild(summary);

                const memNote = document.createElement('div');
                memNote.style.cssText = 'text-align:center;padding:0 16px 16px;font-size:10px;color:rgba(201,145,58,0.6);';
                memNote.textContent = '⋆ Les cartes marquées alimentent l\'Explorium';
                listDiv.appendChild(memNote);

                const grid = document.createElement('div');
                grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:10px;';
                s1Cards.forEach(card => {
                    const isCollected = collectedCards.includes(card.id);
                    const el = document.createElement('div');
                    el.className = `card-item ${isCollected ? 'collected' : 'locked'}`;
                    el.style.cssText = 'padding:10px 6px;border-radius:10px;position:relative;';
                    if (isCollected) {
                        el.dataset.cardId = card.id;
                        el.onclick = () => openCardDetail(card);
                    }
                    const memBadge = card.memorielEligible ? '<span style="position:absolute;top:4px;right:4px;font-size:8px;color:#f59e0b;">⋆</span>' : '';
                    const hasNewTrivia = isCollected && (_cdState(card.id).newTriviaAvailable);
                    const trivDot = isCollected ? `<div class="trivia-dot" style="display:${hasNewTrivia ? 'block' : 'none'};top:${card.memorielEligible ? '14px' : '5px'}"></div>` : '';
                    el.innerHTML = `${memBadge}${trivDot}<div class="card-icon" style="font-size:20px;">${isCollected ? (supertypePastille(card.supertype, 26) || '⋆') : '❓'}</div><div class="card-name" style="font-size:10px;">${isCollected ? card.name : '???'}</div>`;
                    grid.appendChild(el);
                });
                listDiv.appendChild(grid);
            }

            if (listDiv.querySelectorAll('.collection-item, .card-item').length === 0 && activeTab === 'collections') {
                const empty = document.createElement('div');
                empty.className = 'empty-state';
                empty.innerHTML = `<div class="empty-icon">📦</div><p>Collectez des cartes pour voir vos collections</p>`;
                listDiv.appendChild(empty);
            }
        }

        // Texte d'ambiance affiché dans le pied de chaque carte.
        // Ce sont des phrases génériques/poétiques, pas biographiques —
        // un peu comme les flavor text de LoR. Fallback générique si manquant.
        const CARD_FLAVOR_TEXTS = CONTENU.CARD_FLAVOR_TEXTS;
        const DEFAULT_FLAVOR = "Les cartes n'ont pas de voix — seulement des silences qui attendent.";

        // ==================== CARD DETAIL ====================

