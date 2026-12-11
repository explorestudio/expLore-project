        // ══════════════════════════════════════════
        //  MODE TEST
        // ══════════════════════════════════════════
        let _testHour    = null;   // null = heure réelle
        let _testWeather = null;   // null = météo réelle

        // Surcharge de getHours pour les slots horaires
        function getSimulatedHour() {
            return _testHour !== null ? _testHour : new Date().getHours();
        }

        function getSimulatedWeather() {
            return _testWeather; // null = pas de simulation
        }

        // Mode test (David, 19/10) : direct avec le code équipe ; avec un autre
        // code, Paramètres → Mode test demande le code équipe (valable pour la session).
        let _modeTestDeverrouille = false;
        function _modeTestAutorise() { return _modeTestDeverrouille || !!(_acces && _acces.team); }
        function ouvrirModeTest() {
            if (_modeTestAutorise()) { closeSettings(); openTestPanel(); return; }
            const zone = document.getElementById('modeTestCode');
            const input = document.getElementById('modeTestCodeInput');
            zone.style.display = 'flex';
            input.placeholder = T('Code équipe');   // attribut : hors MutationObserver
            input.value = '';
            input.classList.remove('erreur');
            document.getElementById('modeTestCodeMsg').textContent = '';
            setTimeout(() => { try { input.focus(); } catch (e) {} }, 50);
        }
        function validerCodeModeTest() {
            const input = document.getElementById('modeTestCodeInput');
            if (_accesNormaliser(input.value) !== TEST_CODE_EQUIPE) {
                input.classList.add('erreur');
                document.getElementById('modeTestCodeMsg').textContent = T('Code incorrect.');
                return;
            }
            _modeTestDeverrouille = true;
            document.getElementById('modeTestCode').style.display = 'none';
            closeSettings();
            openTestPanel();
        }

        // Fait défiler les onze coupes (une par seconde), puis rend la coupe d'origine.
        function testToutesLesCoupes() {
            const depart = tenueAvatar.coupe;
            AV_COUPES.forEach((c, i) => setTimeout(() => {
                tenueAvatar = Object.assign({}, tenueAvatar, { coupe: c.id });
                rafraichirAvatars();
                showToast('👕 ' + c.n);
            }, i * 1000));
            setTimeout(() => avChangerTenue(Object.assign({}, tenueAvatar, { coupe: depart })), AV_COUPES.length * 1000);
        }

        function openTestPanel() {
            if (!_modeTestAutorise()) return;
            document.getElementById('testPanel').style.display = 'flex';
            updateTestHour(document.getElementById('testHourSlider').value);
            refreshTestState();
            essaisAfficher();
        }

        function closeTestPanel() {
            document.getElementById('testPanel').style.display = 'none';
        }

        function updateTestHour(val) {
            const h = parseInt(val);
            document.getElementById('testHourSlider').value = h;
            const label = h + 'h00';
            const slot = h >= 22 || h < 6 ? '🌙 Nuit'
                       : h >= 6 && h < 9  ? '🌅 Aube'
                       : h >= 9 && h < 19 ? '☀️ Journée'
                       : '🌆 Crépuscule';
            document.getElementById('testHourLabel').textContent = label;
            _testHour = h;
            applyMapCondition();
            refreshTestState();
        }

        function setTestHour(val) {
            if (val === null) {
                _testHour = null;
                const real = new Date().getHours();
                document.getElementById('testHourSlider').value = real;
                document.getElementById('testHourLabel').textContent = 'Réelle (' + real + 'h)';
            } else {
                updateTestHour(val);
            }
            applyMapCondition();
            refreshTestState();
        }

        function setTestWeather(val) {
            _testWeather = val;
            document.querySelectorAll('.test-weather-btn').forEach(btn => {
                btn.classList.toggle('test-weather-btn--active',
                    (val === null && btn.dataset.w === 'null') || btn.dataset.w === val);
            });
            applyWeatherEffect(val);
            applyMapCondition();
            refreshTestState();
        }

        function addTestScrolls(n) {
            for (let i = 0; i < n; i++) {
                bagInv.parchemins.push({ id: 'test_scroll_' + Date.now() + '_' + i, name: 'Parchemin', desc: 'Parchemin de test.' });
            }
            saveProgress();
            refreshTestState();
            showToast('📜 +' + n + ' parchemins ajoutés');
        }

        function addTestOrbes(n) {
            bagInv.orbes = (bagInv.orbes || 0) + n;
            saveProgress();
            refreshTestState();
            showToast('🔮 +' + n + ' orbes ajoutés');
        }

        function addTestDust(n) {
            // La réserve du joueur vit dans memorialDust, pas dans bagInv : le bouton
            // alimentait une clé fantôme et « Donner de la poussière » restait grisé.
            memorialDust += n;
            const _hud = document.getElementById('dustCounter');
            if (_hud) _hud.textContent = memorialDust;
            saveProgress();
            if (typeof selectedCard !== 'undefined' && selectedCard
                && typeof updateCardLevelDisplay === 'function') updateCardLevelDisplay();
            refreshTestState();
            showToast('✨ +' + n + ' poussière ajoutée');
        }

        function testRefillCardEnergy() {
            cardEnergy = {};
            saveProgress();
            if (selectedCard) updateCardLevelDisplay();
            showToast('⚡ Énergie restaurée pour toutes les cartes');
        }

        function testFastForwardCardEnergy() {
            // Avance le lastTickAt de 2h pour toutes les cartes (simule 2h écoulées)
            const shift = 2 * 60 * 60 * 1000;
            Object.keys(cardEnergy).forEach(id => {
                if (cardEnergy[id] && cardEnergy[id].lastTickAt) {
                    cardEnergy[id].lastTickAt -= shift;
                }
            });
            saveProgress();
            if (selectedCard) updateCardLevelDisplay();
            showToast('⏩ +2h écoulées sur l\'énergie des cartes');
        }

        // Place suffisamment de lumens pour éclairer toute la la voûte
        function testPlaceAllLumens() {
            const step = 0.10;
            placedLumens = [];
            for (let x = step * 0.5; x <= 1.0; x += step) {
                for (let y = step * 0.5; y <= 1.0; y += step) {
                    placedLumens.push({ x, y });
                }
            }
            // ── Pareil pour la V2 (mais sur la carte de Lyon) ──
            if (typeof v2PlacedLumens !== 'undefined') {
                v2PlacedLumens = [];
                // Grille plus serrée pour assurer 0 zone noire (chevauchement des halos)
                const v2step = 0.08;
                for (let x = v2step * 0.5; x <= 1.0; x += v2step) {
                    for (let y = v2step * 0.5; y <= 1.0; y += v2step) {
                        v2PlacedLumens.push({ x, y });
                    }
                }
                if (typeof v2RefreshIfOpen === 'function') v2RefreshIfOpen();
            }
            saveProgress();
            showToast('🕯️ ' + placedLumens.length + ' lumens — carte entièrement éclairée');
        }

        // Force la validation de la première quête active trouvée (test sans GPS)
        function testForceCompleteCurrentQuest() {
            for (const [gid, grappe] of Object.entries(GRAPPE_QUESTS)) {
                for (const etape of grappe.quete.etapes) {
                    const status = _getEtapeStatus(gid, etape);
                    if (status === 'active') {
                        _completeQuestEtape(gid, etape.id);
                        return;
                    }
                }
            }
            showToast('Aucune quête active à valider');
        }

        function testQueueGrappeLumens() {
            pendingGrappeLumens = [
                { x: 0.50, y: 0.55 },
                { x: 0.72, y: 0.48 },
                { x: 0.86, y: 0.22 },
            ];
            saveProgress();
            showToast('✨ Lumens en attente — ouvre l\'Explorium');
        }

        // ── Mode test : verrière ────────────────────────────────────
        const TEST_VERRIERE_GRAPPE = 'ville_du_livre';

        function testOuvrirVerriere() {
            ouvrirVerriere(TEST_VERRIERE_GRAPPE);
        }

        // Brief « médias du socle », lot 5 : ouvre un média directement (la planche
        // s'ouvre dessous, le lecteur y vit), sans avoir à l'obtenir.
        function testOuvrirMedia(caseId, ecran) {
            closeTestPanel();
            ouvrirVerriere(TEST_VERRIERE_GRAPPE);
            const i = verriereState.geo.panneaux.findIndex(p => p.caseId === caseId);
            if (i < 0) { showToast('🎞️ Média introuvable : ' + caseId); return; }
            vrLecteurOuvrir(i);
            if (ecran) { _vrLect.e = ecran; _vrLecteurRendre(); }
        }
        // Les dix scènes à la suite, une toutes les trois secondes. S'arrête à la fin,
        // ou dès que le lecteur se ferme (vrLecteurFermer → _testScenesArreter).
        let _testScenesTimer = 0;
        function _testScenesArreter() { clearTimeout(_testScenesTimer); _testScenesTimer = 0; }
        function testToutesLesScenes() {
            const suite = [];
            ['vdl_m1', 'vdl_m2'].forEach(c => { for (let e = 0; e < 5; e++) suite.push([c, e]); });
            let k = 0;
            const pas = () => {
                if (k > 0 && !vrLecteurOuvert()) return;      // fermé à la main : on arrête
                if (k >= suite.length) { showToast('🎞️ Dix scènes passées'); return; }
                const [c, e] = suite[k];
                const i = verriereState.geo ? verriereState.geo.panneaux.findIndex(p => p.caseId === c) : -1;
                if (k === 0 || _vrLect.i !== i) testOuvrirMedia(c, e);
                else { _vrLect.e = e; _vrLecteurRendre(); }
                k++;
                _testScenesTimer = setTimeout(pas, 3000);
            };
            pas();
        }

        // Accorde le média suivant, dans l'ordre (les médias en chantier ne
        // s'obtiennent pas : seuls les médias 1 et 2 peuvent l'être).
        function _testAccorderMedia(gid, etape) {
            if (!grappeQuestState[gid]) grappeQuestState[gid] = {};
            if (!grappeBDUnlocked[gid]) grappeBDUnlocked[gid] = [];
            grappeQuestState[gid][etape.id] = 'completed';
            (etape.rewardCases || []).forEach(cid => {
                if (!grappeBDUnlocked[gid].includes(cid)) grappeBDUnlocked[gid].push(cid);
            });
        }
        function _testApresPlanche(gid) {
            saveProgress();
            try { updateQuestMarkers(); updateQuestCompass(); } catch (_) {}
            if (verriereState.grappeId === gid) verriereRafraichirEtats();
        }
        function testDebloquerPanneau() {
            const gid = TEST_VERRIERE_GRAPPE;
            const suivant = (GRAPPE_QUESTS[gid].quete.etapes || []).find(e =>
                !e.chantier && (grappeQuestState[gid] || {})[e.id] !== 'completed');
            if (!suivant) { showToast('📖 Médias lisibles tous obtenus · les autres sont en chantier'); return; }
            _testAccorderMedia(gid, suivant);
            _testApresPlanche(gid);
            if (typeof showVaultNotification === 'function') showVaultNotification();
            showToast('📖 Média accordé — ' + T(suivant.titre));
        }

        // Planche complète : médias lisibles obtenus, et les six cartes de la
        // grappe au niveau 3 (tous les chantiers passent à la forge).
        function testPlancheComplete() {
            const gid = TEST_VERRIERE_GRAPPE;
            (GRAPPE_QUESTS[gid].quete.etapes || []).forEach(e => { if (!e.chantier) _testAccorderMedia(gid, e); });
            _testNiveauxGrappe(3);
            _testApresPlanche(gid);
            showToast('📖 Planche complète · chantiers à la forge');
        }

        // Règle les six cartes de la grappe à un niveau. Chaque appui passe au
        // suivant : absentes → 0 → 1 → 2 → 3 → absentes (pour voir les stades du
        // chantier et les ronds de prérequis sans jouer).
        const _TEST_NIVEAUX = [null, 0, 1, 2, 3];
        let _testNiveauIdx = 0;
        function _testNiveauxGrappe(niv) {
            VDL_CARD_IDS.forEach(id => {
                if (niv === null) {
                    collectedCards = collectedCards.filter(c => c !== id);
                    return;
                }
                if (!collectedCards.includes(id)) collectedCards.push(id);
                cardLevels[id] = Object.assign({ experience: 0, dustSpent: 0 }, cardLevels[id] || {}, { level: niv });
            });
        }
        function testForcerNiveauxGrappe() {
            _testNiveauIdx = (_testNiveauIdx + 1) % _TEST_NIVEAUX.length;
            const niv = _TEST_NIVEAUX[_testNiveauIdx];
            _testNiveauxGrappe(niv);
            _testApresPlanche(TEST_VERRIERE_GRAPPE);
            try { updatePOIVisibility(); } catch (_) {}
            const lib = niv === null ? 'absentes' : 'niveau ' + niv;
            const btn = document.getElementById('btnTestNiveauxGrappe');
            if (btn) btn.textContent = '📖 Forcer les niveaux de cartes (' + lib + ')';
            showToast('📖 Cartes de la grappe : ' + lib);
        }

        // Remet toutes les cases de la grappe à zéro : l'état du premier jour
        function testVerriereVierge() {
            const gid = TEST_VERRIERE_GRAPPE;
            delete grappeQuestState[gid];
            delete grappeBDUnlocked[gid];
            delete verriereVues[gid];
            delete verriereEclatVu[gid];
            delete _vrForcage[gid];
            if (window._selectedQuestKey && window._selectedQuestKey.startsWith(gid + ':')) {
                window._selectedQuestKey = null;
            }
            _testApresPlanche(gid);
            showToast('📖 Planche remise à zéro');
        }

        async function resetProgress() {
            if (!confirm('Réinitialiser toute la progression ?\n(Effacera : sauvegarde, cache, service worker)')) return;
            // Bloque immédiatement toute sauvegarde (autosave 3s, ticks, handlers) :
            // sinon l'état encore en mémoire (cartes, niveaux…) serait réécrit dans le
            // localStorage juste après l'effacement, et le reset semblerait sans effet.
            _resetting = true;
            try {
                // 1. Clear localStorage (toutes les clés possibles)
                try { localStorage.clear(); } catch(e) { console.warn('localStorage.clear', e); }

                // 2. Clear sessionStorage
                try { sessionStorage.clear(); } catch(e) { console.warn('sessionStorage.clear', e); }

                // 3. Désinscrire tous les service workers
                if ('serviceWorker' in navigator) {
                    try {
                        const regs = await navigator.serviceWorker.getRegistrations();
                        for (const r of regs) { await r.unregister(); }
                        console.log('[reset] Service workers unregistered:', regs.length);
                    } catch(e) { console.warn('SW unregister', e); }
                }

                // 4. Vider tous les caches (Cache API)
                if ('caches' in window) {
                    try {
                        const keys = await caches.keys();
                        for (const k of keys) { await caches.delete(k); }
                        console.log('[reset] Caches cleared:', keys.length);
                    } catch(e) { console.warn('caches.delete', e); }
                }

                // 5. IndexedDB (au cas où)
                if (window.indexedDB && indexedDB.databases) {
                    try {
                        const dbs = await indexedDB.databases();
                        for (const db of dbs) { try { indexedDB.deleteDatabase(db.name); } catch(e){} }
                    } catch(e) {}
                }

                console.log('[reset] Reset complet terminé — rechargement...');
            } catch(err) {
                console.error('[reset] Erreur pendant le reset:', err);
            }
            // 6. Hard reload (force le serveur à renvoyer une nouvelle copie, pas le cache)
            setTimeout(() => {
                // Astuce : ajouter un timestamp pour casser le cache HTTP
                const url = new URL(location.href);
                url.searchParams.set('_reset', Date.now());
                location.replace(url.toString());
            }, 200);
        }

        function refreshTestState() {
            const el = document.getElementById('testStateDisplay');
            if (!el) return;
            const hour = getSimulatedHour();
            const slot = hour >= 22 || hour < 6 ? 'Nuit'
                       : hour >= 6 && hour < 9  ? 'Aube'
                       : hour >= 9 && hour < 19 ? 'Journée'
                       : 'Crépuscule';
            el.innerHTML = [
                'Heure : ' + hour + 'h → <b>' + slot + '</b>' + (_testHour !== null ? ' (simulée)' : ' (réelle)'),
                'Météo : ' + (_testWeather || 'réelle'),
                'Parchemins : ' + (bagInv.parchemins ? bagInv.parchemins.length : 0),
                'Orbes : ' + (bagInv.orbes || 0),
                'Poussière : ' + memorialDust,
                'Lumens : ' + (bagInv.lumens || 0),
                'Cartes collectées : ' + collectedCards.length,
            ].join('<br>');
        }


        // ══ Effets visuels météo ══
        function applyWeatherEffect(weather) {
            const overlay = document.getElementById('weatherOverlay');
            if (!overlay) return;

            // Vider
            overlay.innerHTML = '';
            overlay.style.opacity = '0';
            overlay.style.background = '';

            if (!weather) return; // météo réelle = pas d'effet simulé

            setTimeout(() => {
                if (weather === 'rain') {
                    // 60 gouttes réparties aléatoirement
                    for (let i = 0; i < 60; i++) {
                        const drop = document.createElement('div');
                        drop.className = 'weather-raindrop';
                        const height = 12 + Math.random() * 18;
                        drop.style.cssText = [
                            'left:' + (Math.random() * 105) + '%',
                            'top:' + (-Math.random() * 20) + '%',
                            'height:' + height + 'px',
                            'opacity:' + (0.4 + Math.random() * 0.5),
                            'animation-duration:' + (0.6 + Math.random() * 0.8) + 's',
                            'animation-delay:' + (-Math.random() * 2) + 's'
                        ].join(';');
                        overlay.appendChild(drop);
                    }
                    overlay.style.background = 'linear-gradient(to bottom, rgba(30,50,80,0.18) 0%, transparent 60%)';

                } else if (weather === 'clear') {
                    // Rayons de soleil obliques
                    for (let i = 0; i < 7; i++) {
                        const ray = document.createElement('div');
                        ray.className = 'weather-sun-ray';
                        ray.style.cssText = [
                            'left:' + (5 + i * 14) + '%',
                            'transform:rotate(' + (-15 + i * 5) + 'deg)',
                            'animation-duration:' + (3 + i * 0.7) + 's',
                            'animation-delay:' + (-i * 0.4) + 's'
                        ].join(';');
                        overlay.appendChild(ray);
                    }
                    overlay.style.background = 'radial-gradient(ellipse at 70% 10%, rgba(255,220,60,0.12) 0%, transparent 60%)';

                } else if (weather === 'fog') {
                    // Deux couches de brouillard qui dérivent
                    for (let i = 0; i < 2; i++) {
                        const fog = document.createElement('div');
                        fog.className = 'weather-fog-layer';
                        overlay.appendChild(fog);
                    }
                    overlay.style.background = 'rgba(180,195,210,0.06)';
                }

                overlay.style.opacity = '1';
            }, 50);
        }


