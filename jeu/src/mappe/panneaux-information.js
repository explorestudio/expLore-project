        // ══════════════════════════════════════════════
        // PANNEAUX D'INFORMATION — logique complète
        // ══════════════════════════════════════════════

        function getPanneauState(panId) {
            if (!panneauState[panId]) {
                const pan = PANNEAU_POINTS.find(p => p.id === panId);
                panneauState[panId] = { slots: new Array(pan.slots.length).fill(null), unlocked: [] };
            }
            return panneauState[panId];
        }

        function getPanneauProgress(panId) {
            const state = getPanneauState(panId);
            const pan   = PANNEAU_POINTS.find(p => p.id === panId);
            return { filled: state.slots.filter(s => s !== null).length, total: pan.slots.length };
        }

        function initPanneauMarkers() {
            PANNEAU_POINTS.forEach(pan => {
                // Wrapper 0×0 — même pattern que tous les autres marqueurs
                const el = document.createElement('div');
                el.style.cssText = 'width:0;height:0;overflow:visible;cursor:pointer;';

                const inner = document.createElement('div');
                inner.className = 'panneau-marker';
                inner.style.cssText = 'position:absolute;transform:translate(-50%,-50%);';

                // Prompt TAP à portée
                const tapPrompt = document.createElement('div');
                tapPrompt.className = 'tap-prompt';
                tapPrompt.textContent = 'TAP ›';
                inner.appendChild(tapPrompt);

                // Icône stèle avec léger balancement
                const span = document.createElement('div');
                span.style.cssText = 'display:flex;align-items:center;justify-content:center;';
                span.innerHTML = '<img src="./main/img/icones/panelinfoicon.webp" style="width:48px;height:48px;object-fit:contain;pointer-events:none;filter:drop-shadow(0 4px 6px rgba(0,0,0,0.5));" draggable="false"/>';
                inner.appendChild(span);

                // Plus de halo au sol ni d'anneau de progression autour du panneau
                // (demande de David) : le « TAP › » signale la portée, et
                // l'avancement se lit dans l'écran du panneau.

                // Nom du lieu
                const nameLabel = document.createElement('div');
                nameLabel.style.cssText = 'margin-top:3px;font-size:9px;font-weight:700;color:rgba(255,255,255,0.9);text-shadow:0 1px 3px rgba(0,0,0,0.8);letter-spacing:0.3px;white-space:nowrap;pointer-events:none;';
                nameLabel.textContent = pan.name || pan.title || '';
                inner.appendChild(nameLabel);

                el.appendChild(inner);

                el.addEventListener('click', () => {
                    const dist = getDistance(playerPos.lat, playerPos.lng, pan.lat, pan.lng);
                    if (!_aPortee(dist, PANNEAU_RADIUS)) {
                        showToast(TF('Approche-toi de %1', T(pan.title)));
                        return;
                    }
                    currentPanneauScreen = pan;
                    openPanneauScreen();
                });

                if (!_obDone) { el.dataset.obHidden = 'true'; el.style.display = 'none'; }

                new maplibregl.Marker({ element: el, anchor: 'center' })
                    .setLngLat([pan.lng, pan.lat])
                    .addTo(map);

                panneauMarkers.push({ el, inner, svg: null, pan });
                updatePanneauRing(pan.id);
            });
        }

        function updatePanneauRing(panId) {
            const entry = panneauMarkers.find(m => m.pan.id === panId);
            if (!entry || !entry.svg) return;   // anneau retiré de la mappe
            const { filled, total } = getPanneauProgress(panId);
            const fill = entry.svg.querySelector('.panneau-ring-fill');
            if (!fill) return;
            const perim  = 119.4;
            const offset = perim - (filled / total) * perim;
            fill.setAttribute('stroke-dashoffset', String(offset));
            if (filled === total) fill.setAttribute('stroke', '#F59E0B');
        }

        function checkNearbyPanneau() {
            currentNearbyPanneau = null;
            // Verrou du terrain : les panneaux n'existent qu'après le tutoriel.
            if (!_obFieldOpen()) { const _d = document.getElementById('nearbyPanneau'); if (_d) _d.classList.add('hidden'); return; }
            const nearbyDiv = document.getElementById('nearbyPanneau');
            panneauMarkers.forEach(({ inner, pan }) => {
                const dist = getDistance(playerPos.lat, playerPos.lng, pan.lat, pan.lng);
                const inZone = _aPortee(dist, PANNEAU_RADIUS) && !horsZoneDuJour(pan.lat, pan.lng)
                    && _marqueurAffiche(panneauMarkers, 'pan', pan.id);   // cf. checkNearbyPOI
                const halo = inner.querySelector('.interact-halo');
                const prompt = inner.querySelector('.tap-prompt');
                if (inZone) {
                    currentNearbyPanneau = pan;
                    inner.classList.add('in-range');
                    if (halo) { halo.style.borderColor = 'rgba(52,211,153,0.9)'; halo.style.boxShadow = '0 0 6px 2px rgba(52,211,153,0.4)'; halo.style.background = 'transparent'; }
                    if (prompt) prompt.classList.add('show');
                } else {
                    inner.classList.remove('in-range');
                    if (halo) { halo.style.borderColor = 'rgba(165,180,252,0.7)'; halo.style.boxShadow = ''; halo.style.background = 'transparent'; }
                    if (prompt) prompt.classList.remove('show');
                }
            });
            if (currentNearbyPanneau) {
                document.getElementById('panneauNearbyName').textContent = currentNearbyPanneau.title;
                const { filled, total } = getPanneauProgress(currentNearbyPanneau.id);
                document.getElementById('panneauNearbySlots').textContent =
                    filled === total ? '✓ Complété' : TF('%1/%2 parchemins insérés', filled, total);
                // Même edge-trigger que les autres consoles : on n'apparaît qu'à
                // l'entrée dans la zone, et pas au retour d'un écran (le joueur
                // doit avoir bougé). Le « else if » plutôt qu'un « else » : hors
                // écran ouvert, une console déjà posée n'a pas à se refermer.
                const _blocked = typeof _isAnyScreenOpen === 'function' && _isAnyScreenOpen();
                const _show = _shouldShowPoiConsole('panneau', currentNearbyPanneau.id) && !_blocked;
                if (_show) nearbyDiv.classList.remove('hidden');
                else if (_blocked) nearbyDiv.classList.add('hidden');
            } else {
                nearbyDiv.classList.add('hidden');
                _shouldShowPoiConsole('panneau', null);
            }
        }

        function openPanneauScreen() {
            if (!currentNearbyPanneau) return;
            // Verrou posé APRÈS la garde : sinon un écran jamais ouvert le gardait.
            _hideAllNearbyConsoles('panneau');
            if (typeof _obOnOpenPanneau === 'function') _obOnOpenPanneau();
            const pan   = currentNearbyPanneau;
            compterLecture('ouvertures', 'panneau:' + pan.id);
            const state = getPanneauState(pan.id);
            const CLABELS = { simple: 'Point simple', moyen: 'Point moyen', important: 'Point important' };
            // B9 (19/10) : aube, jour et crépuscule manquaient (affichés « Spécial »).
            const SLABELS = { rain: '🌧 Pluie', night: '🌙 Nuit', fog: '🌫 Brouillard', sun: '☀️ Soleil', dawn: '🌅 Aube', day: '🌤 Jour', dusk: '🌇 Crépuscule' };

            document.getElementById('panneauScreenTitle').textContent = pan.title;
            document.getElementById('panneauScreenSub').textContent   = CLABELS[pan.complexity] || '';

            let html = '';

            // ── Slots ──
            html += `<div style="margin-bottom:8px;font-size:11px;font-weight:700;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:1px;">Emplacements parchemins</div>`;
            html += `<div class="panneau-slots">`;
            pan.slots.forEach((slot, i) => {
                const filled    = state.slots[i] !== null;
                const isSpecial = slot.special !== null;
                const cls = 'panneau-slot' + (isSpecial ? ' special' : '') + (filled ? ' filled' : '');
                const icon  = filled ? '📜' : (isSpecial ? '✦' : '+');
                // Compter les parchemins d'exploration disponibles
                const exploCount = bagInv.parchemins.filter(p => !p.typed && !p.supertype).length;
                const anyCount   = bagInv.parchemins.length;
                const canFill    = filled ? false : (isSpecial ? exploCount > 0 : anyCount > 0);
                const label = filled ? 'Inséré'
                    : (isSpecial
                        ? T(SLABELS[slot.special.condition] || 'Spécial') + (exploCount === 0 ? ' 🔒' : '')
                        : T('Libre') + (anyCount === 0 ? ' 🔒' : ''));
                html += `<div class="${cls}" onclick="insertScrollInSlot('${pan.id}',${i})">`;
                html += `<div class="panneau-slot-icon">${icon}</div>`;
                html += `<div class="panneau-slot-label">${label}</div></div>`;
            });
            html += `</div>`;

            // ── Mémoires ──
            html += `<div style="margin-bottom:8px;margin-top:4px;font-size:11px;font-weight:700;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:1px;">Mémoires du lieu</div>`;
            pan.contents.forEach((c, i) => {
                if (state.unlocked.includes(i)) {
                    html += `<div class="panneau-entry">`;
                    html += `<div class="panneau-entry-title">🔊 ${c.title}</div>`;
                    html += `<div class="panneau-entry-audio">`;
                    html += `<button class="panneau-audio-btn" onclick="playPanneauAudio('${pan.id}',${i},this)">▶</button>`;
                    html += `<div class="panneau-audio-text" id="pat_${pan.id}_${i}">${c.audio}</div>`;
                    html += `</div></div>`;
                } else {
                    html += `<div class="panneau-locked-entry">🔒 <span>${TF('Mémoire %1 — insérez un parchemin pour révéler', i+1)}</span></div>`;
                }
            });

            // ── Lootbox si complet ──
            const { filled, total } = getPanneauProgress(pan.id);
            if (filled === total && !state.lootboxOpened) {
                html += `<div class="panneau-complete-banner" onclick="openPanneauLootbox('${pan.id}')">`;
                html += `<div class="panneau-complete-title">🎁 Panneau complété !</div>`;
                html += `<div class="panneau-complete-sub">Touche pour révéler ta récompense</div></div>`;
            }

            document.getElementById('panneauScreenBody').innerHTML = html;
            document.getElementById('panneauScreen').classList.add('show');
        }

        function closePanneauScreen() {
            _showNearbyConsoles('panneau');
            document.getElementById('panneauScreen').classList.remove('show');
        }

        function insertScrollInSlot(panId, slotIdx) {
            const state  = getPanneauState(panId);
            const pan    = PANNEAU_POINTS.find(p => p.id === panId);
            const slot   = pan.slots[slotIdx];

            if (state.slots[slotIdx] !== null) { showToast('Ce slot est déjà rempli'); return; }
            if (!bagInv.parchemins || bagInv.parchemins.length === 0) {
                showToast('❌ Tu ne possèdes aucun parchemin');
                return;
            }

            const isSpecial = slot.special !== null;
            const condition = slot.special ? slot.special.condition : null;

            // Slots horaires : vérifier l'heure actuelle
            if (isSpecial && condition) {
                const hour = getSimulatedHour();
                const TIME_WINDOWS = {
                    night: h => h >= 22 || h < 6,
                    dawn:  h => h >= 6  && h < 9,
                    day:   h => h >= 9  && h < 19,
                    dusk:  h => h >= 19 && h < 22,
                    // Météo : vérifier la condition simulée (ou réelle à venir)
                    rain: () => { const w = getSimulatedWeather(); return w === 'rain'; },
                    sun:  () => { const w = getSimulatedWeather(); return w === 'clear'; },
                    fog:  () => { const w = getSimulatedWeather(); return w === 'fog'; }
                };
                const check = TIME_WINDOWS[condition];
                if (check && !check(hour)) {
                    const COND_LABELS = {
                        night: 'la nuit (22h–6h)', dawn: "à l'aube (6h–9h)",
                        day:   'en journée (9h–19h)', dusk: 'au crépuscule (19h–22h)',
                        rain:  'sous la pluie', sun: 'par temps ensoleillé', fog: 'par temps de brouillard'
                    };
                    showToast(TF('Ce slot s\'ouvre %1', T(COND_LABELS[condition] || 'à certaines heures')));
                    return;
                }
            }

            // B9 (19/10) : un emplacement spécial n'accepte qu'un parchemin d'exploration
            // (le cadenas l'annonçait, mais n'importe quel parchemin passait).
            const idx = isSpecial ? bagInv.parchemins.findIndex(p => !p.typed && !p.supertype) : 0;
            if (idx < 0) { showToast(T("Il faut un parchemin d'exploration")); return; }
            const used = bagInv.parchemins.splice(idx, 1)[0];
            state.slots[slotIdx] = used.id || 'parchemin';
            compterLecture('validations', 'insertion:' + panId + ':' + slotIdx);
            if (!state.unlocked.includes(slotIdx)) state.unlocked.push(slotIdx);
            updatePanneauRing(panId);
            openPanneauScreen();
        }
        function playPanneauAudio(panId, idx, btn) {
            const pan    = PANNEAU_POINTS.find(p => p.id === panId);
            const textEl = document.getElementById('pat_' + panId + '_' + idx);
            if (!textEl) return;
            // B9 (19/10) : ■ arrête vraiment la frappe (sinon ▶ ■ ▶ en lançait une
            // seconde, entrelacée avec la première).
            clearTimeout(btn._frappe);
            if (btn.classList.contains('playing')) {
                btn.classList.remove('playing'); btn.textContent = '▶';
                textEl.textContent = pan.contents[idx].audio;
                return;
            }
            btn.classList.add('playing'); btn.textContent = '■';
            compterLecture('ouvertures', 'ecoute:' + panId + ':' + idx);
            const full = pan.contents[idx].audio;
            textEl.textContent = '';
            let i = 0;
            const speed = Math.max(18, Math.min(45, 3800 / full.length));
            function type() {
                if (i >= full.length) { btn.classList.remove('playing'); btn.textContent = '▶'; return; }
                textEl.textContent += full[i++];
                btn._frappe = setTimeout(type, speed);
            }
            type();
        }

        function openPanneauLootbox(panId) {
            const pan   = PANNEAU_POINTS.find(p => p.id === panId);
            const state = getPanneauState(panId);
            if (state.lootboxOpened) return;
            state.lootboxOpened = true;

            const rewards = {
                1: [{ icon: ICONE_POUSSIERE, label: '50 poussière',  fn: () => { memorialDust += 50;  document.getElementById('dustCounter').textContent = memorialDust; } }],
                2: [{ icon: ICONE_POUSSIERE, label: '100 poussière', fn: () => { memorialDust += 100; document.getElementById('dustCounter').textContent = memorialDust; } },
                    { icon: '✨', label: '1 Lumen',    fn: () => gainAutoLumen() }],
                3: [{ icon: ICONE_POUSSIERE, label: '200 poussière', fn: () => { memorialDust += 200; document.getElementById('dustCounter').textContent = memorialDust; } },
                    { icon: '✨', label: '2 Lumens',   fn: () => { gainAutoLumen(); gainAutoLumen(); } },
                    { icon: '🔮', label: '1 Orbe',     fn: () => { bagInv.orbes += 1; } }]
            };
            (rewards[pan.rewardTier] || rewards[1]).forEach(r => r.fn());

            // v3 : compléter un point d'info → point-souvenir + maj du % de la zone.
            markVisitedPoint('info', pan.id);
            refreshZonesLayer();

            const rewardHtml = (rewards[pan.rewardTier] || rewards[1]).map(r =>
                `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
                    <div style="font-size:32px;">${r.icon}</div>
                    <div style="font-size:11px;color:rgba(255,255,255,0.8);">${r.label}</div>
                </div>`).join('');

            const ov = document.createElement('div');
            ov.style.cssText = 'position:fixed;inset:0;z-index:600;background:rgba(0,0,0,0.88);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;';
            ov.innerHTML =
                `<div style="font-size:40px;">🎁</div>
                 <div style="font-size:18px;font-weight:800;color:#D97706;">Récompense débloquée !</div>
                 <div style="font-size:13px;color:rgba(255,255,255,0.6);">${pan.title}</div>
                 <div style="display:flex;gap:24px;">${rewardHtml}</div>
                 <button onclick="this.parentElement.remove()" style="margin-top:8px;padding:12px 32px;border-radius:24px;background:#D97706;border:none;color:white;font-size:14px;font-weight:700;cursor:pointer;">Continuer ›</button>`;
            document.body.appendChild(ov);
            openPanneauScreen();
        }

        // Crée le marqueur d'une échoppe et l'enregistre. Extrait de la boucle
        // d'init pour qu'une échoppe puisse aussi être posée en cours de partie
        // (échoppe du tutoriel, cf. _obSpawnTutorialBazar).
        function _createBazarMarker(bazar, opts) {
            opts = opts || {};
            const BAZAR_RADIUS = 30;   // aligné sur la poussière et les orbes (30 m)
                const el = document.createElement('div');
                el.style.cssText = 'width:0;height:0;overflow:visible;cursor:pointer;';
                el.title = bazar.name;
                if (!opts.alwaysVisible && !_obDone) { el.dataset.obHidden = 'true'; el.style.display = 'none'; }

                const inner = document.createElement('div');
                inner.style.cssText = 'position:absolute;transform:translate(-50%,-90%);display:flex;flex-direction:column;align-items:center;cursor:pointer;pointer-events:auto;';
                inner.innerHTML = `
                    <div class="tap-prompt">TAP ›</div>
                    <img src="./main/img/icones/bazaricon.webp"
                        style="width:44px;height:44px;object-fit:contain;filter:drop-shadow(0 3px 5px rgba(0,0,0,0.4));pointer-events:none;"
                        draggable="false"/>
                    <div class="interact-halo" style="
                        position:absolute;bottom:-4px;left:50%;
                        width:52px;height:52px;
                        border:1.5px solid rgba(251,146,60,0.7);
                        border-radius:50%;
                        transform:translateX(-50%) scaleY(0.38);
                        pointer-events:none;
                        background:transparent;
                    "></div>
                    <div style="margin-top:3px;font-size:9px;font-weight:700;color:rgba(255,255,255,0.9);text-shadow:0 1px 3px rgba(0,0,0,0.8);letter-spacing:0.3px;white-space:nowrap;pointer-events:none;">${bazar.name}</div>
                `;
                el.appendChild(inner);

                el.addEventListener('click', () => {
                    const dist = getDistance(playerPos.lat, playerPos.lng, bazar.lat, bazar.lng);
                    if (!_aPortee(dist, BAZAR_RADIUS)) { showToast(TF('🛖 %1 — trop loin', T(bazar.name))); return; }
                    currentNearbyBazar = bazar;
                    openBazarScreen(bazar);
                });

                const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
                    .setLngLat([bazar.lng, bazar.lat])
                    .addTo(map);
                bazarMarkers.push({ marker, el, inner, bazar });
        }

        function initBazarMarkers() {
            BAZAR_POINTS.forEach(bazar => _createBazarMarker(bazar));

            // Vérifier la proximité en continu pour la bannière nearby
            setInterval(() => {
                if (!playerPos || !_obMapActive()) return;
                const BAZAR_RADIUS = 30;   // aligné sur la poussière et les orbes (30 m)
                let nearest = null;
                let nearestDist = Infinity;
                BAZAR_POINTS.forEach(bazar => {
                    // Verrou du terrain : seule l'échoppe du tutoriel compte tant que
                    // le tutoriel dure — les autres sont posées mais invisibles, et
                    // proposer d'entrer dans une échoppe qu'on ne voit pas n'a pas de sens.
                    if (!_obFieldOpen() && bazar.id !== 'bazar_tuto') return;
                    // Hors du périmètre du test : marqueur masqué, échoppe non proposée.
                    if (bazar.id !== 'bazar_tuto' && horsZoneDuJour(bazar.lat, bazar.lng)) return;
                    const dist = getDistance(playerPos.lat, playerPos.lng, bazar.lat, bazar.lng);
                    if (_aPortee(dist, BAZAR_RADIUS) && dist < nearestDist) {
                        nearest = bazar;
                        nearestDist = dist;
                    }
                });
                // Mettre à jour halos + prompts des bazars
                bazarMarkers.forEach(({ inner, bazar }) => {
                    const d = getDistance(playerPos.lat, playerPos.lng, bazar.lat, bazar.lng);
                    const inZone = _aPortee(d, BAZAR_RADIUS);
                    const halo = inner.querySelector('.interact-halo');
                    const prompt = inner.querySelector('.tap-prompt');
                    if (inZone) {
                        if (halo) {
                            halo.style.borderColor = 'rgba(251,146,60,0.95)';
                            halo.style.boxShadow = '0 0 6px 2px rgba(251,146,60,0.45)';
                            halo.style.animation = '';
                        }
                        if (prompt) prompt.classList.add('show');
                    } else {
                        if (halo) {
                            halo.style.borderColor = 'rgba(251,146,60,0.7)';
                            halo.style.boxShadow = '';
                            halo.style.animation = '';
                        }
                        if (prompt) prompt.classList.remove('show');
                    }
                });
                const nearbyDiv = document.getElementById('nearbyBazar');
                // Le navigateur écrit « translateY(0px) » : includes('translateY(0)') ne le
                // voyait jamais ouvert, et l'échoppe était oubliée hors de sa zone.
                const bazarScreenOpen = /translateY\(0/.test(document.getElementById('bazarScreen').style.transform);
                if (nearest) {
                    currentNearbyBazar = nearest;
                    document.getElementById('bazarName').textContent = nearest.name;
                    _echoppeMajConsole(nearest);   // « Échoppe vide » quand il n'y a plus rien
                    // Edge-trigger : afficher la console seulement à l'entrée dans la zone
                    const show = _shouldShowPoiConsole('bazar', nearest.id) && !bazarScreenOpen && !_isAnyScreenOpen();
                    if (show) { nearbyDiv.classList.remove('hidden'); stackNearbyPanels(); }
                    else if (_isAnyScreenOpen() || bazarScreenOpen) nearbyDiv.classList.add('hidden');
                } else {
                    nearbyDiv.classList.add('hidden');
                    _shouldShowPoiConsole('bazar', null);
                    if (!bazarScreenOpen) currentNearbyBazar = null;
                }
            }, 800);
        }

        // Stock des échoppes (M4, 11/12) : les achats sont mémorisés (sauvegarde) et
        // le stock revient à sa valeur du contenu au bout de MONDE.echoppes.rechargeHeures
        // après le premier achat de la période. Avant : stock remis à 3 à chaque lancement.
        // L'échoppe du tutoriel garde sa propre règle.
        // (bazarAchats : déclaré avec les états de réapparition, src/tutoriel/sections-12-18.js)
        function _bazarStockActuel(bazar) {
            const base = _BAZAR_STOCK_BASE[bazar.id];
            if (!base || bazar.id === 'bazar_tuto') return;
            const a = bazarAchats[bazar.id];
            if (a && Date.now() - a.t0 >= MONDE.echoppes.rechargeHeures * 3600 * 1000) delete bazarAchats[bazar.id];
            const n = (bazarAchats[bazar.id] || {}).n || {};
            bazar.stock = {};
            for (const k of Object.keys(base)) bazar.stock[k] = Math.max(0, base[k] - (n[k] || 0));
        }
        function openBazarScreen(bazar) {
            currentNearbyBazar = bazar || currentNearbyBazar;
            if (!currentNearbyBazar) return;
            // Verrou posé APRÈS la garde : sinon un écran jamais ouvert le gardait.
            _hideAllNearbyConsoles('echoppe');
            _bazarStockActuel(currentNearbyBazar);
            if (!currentNearbyBazar.stock) currentNearbyBazar.stock = { pellicules: 3, encre: 3, cassettes: 3 };
            document.getElementById('bazarScreenTitle').textContent = currentNearbyBazar.name;
            // Pièce de tenue (David, 23/10) : une chance sur trois, tirée une fois par
            // échoppe et par session ; chaque échoppe n'en donne qu'une (tuto exclu).
            const bz = currentNearbyBazar;
            if (bz._piece === undefined)
                bz._piece = (bz.id !== ECHOPPE_TUTO_ID && !avEchoppesDonnees.includes(bz.id) && Math.random() < 1 / 3) ? avTirerPiece() : null;
            _bazarRefreshStock();
            const el = document.getElementById('bazarScreen');
            el.style.transform    = 'translateY(0)';
            el.style.pointerEvents = 'all';
            document.getElementById('nearbyBazar').classList.add('hidden');
        }

        function _bazarRefreshStock() {
            if (!currentNearbyBazar) return;
            const s = currentNearbyBazar.stock;
            document.getElementById('bazarPellicules').textContent  = s.pellicules  || 0;
            document.getElementById('bazarEncre').textContent       = s.encre       || 0;
            document.getElementById('bazarCassettes').textContent   = s.cassettes   || 0;
            // Griser les boutons épuisés
            ['pellicules','encre','cassettes'].forEach(item => {
                const btn = document.getElementById('bazarBtn_' + item);
                if (btn) {
                    const empty = (s[item] || 0) <= 0;
                    btn.disabled = empty;
                    btn.style.opacity = empty ? '0.35' : '1';
                    btn.textContent = empty ? 'Épuisé' : 'Prendre +1';
                }
            });
            const zone = document.getElementById('bazarPiece');
            const id = currentNearbyBazar._piece;
            const p = id && !avPiecesObtenues.includes(id) ? avPieceInfo(id) : null;
            zone.innerHTML = p
                ? '<div style="background:rgba(214,163,23,0.1);border:1px solid rgba(214,163,23,0.35);border-radius:14px;padding:16px;display:flex;align-items:center;gap:14px;">'
                    + '<div style="width:52px;flex-shrink:0;">' + avPieceIcone(id).replace('width:84px;height:84px;', 'width:52px;height:52px;') + '</div>'
                    + '<div style="flex:1;"><div style="font-size:14px;font-weight:700;color:#FCD34D;">' + T(p.o.n) + '</div>'
                    + '<div style="font-size:11px;color:rgba(255,255,255,0.5);margin-top:2px;">' + T('Pièce de tenue · une seule en stock') + '</div></div>'
                    + '<button onclick="bazarTakePiece()" style="background:linear-gradient(135deg,#D97706,#B45309);border:none;border-radius:10px;padding:10px 14px;color:white;font-size:13px;font-weight:700;cursor:pointer;">' + T('Prendre') + '</button></div>'
                : '';
        }

        function bazarTakePiece() {
            const bz = currentNearbyBazar;
            if (!bz || !bz._piece) return;
            if (!avEchoppesDonnees.includes(bz.id)) avEchoppesDonnees.push(bz.id);
            const p = avDonnerPiece(bz._piece);
            bz._piece = null;
            _bazarRefreshStock();
            if (p) showToast(TF('👕 Tenue : %1', T(p.o.n)));
        }

        function closeBazarScreen() {
            _showNearbyConsoles('echoppe');
            // Le joueur vient de fermer l'échoppe : sa console ne doit pas se
            // rouvrir dans la seconde. C'est désormais la règle générale —
            // _showNearbyConsoles() marque comme vues toutes les zones où le
            // joueur se trouve encore — mais on garde ce marquage explicite : il
            // vaut aussi quand la console a été fermée sans écran ouvert.
            // Elle ne reviendra qu'après être sorti de la zone puis y être
            // revenu ; entre-temps, le marqueur sur la mappe reste le chemin de retour.
            if (currentNearbyBazar) {
                _poiEntered.bazar = currentNearbyBazar.id;
                window._dismissPoiConsole('bazar', currentNearbyBazar.id);
                // Échoppe du tutoriel : forcément vide à la sortie (cf. echoppeTutoVider).
                _echoppeALaSortie(currentNearbyBazar);
            }
            const el = document.getElementById('bazarScreen');
            el.style.transform    = 'translateY(100%)';
            el.style.pointerEvents = 'none';
        }

        function bazarTake(item) {
            if (!currentNearbyBazar || !currentNearbyBazar.stock) return;
            if ((currentNearbyBazar.stock[item] || 0) <= 0) { showToast('Stock épuisé'); return; }
            currentNearbyBazar.stock[item]--;
            if (_BAZAR_STOCK_BASE[currentNearbyBazar.id] && currentNearbyBazar.id !== 'bazar_tuto') {
                const a = bazarAchats[currentNearbyBazar.id] || (bazarAchats[currentNearbyBazar.id] = { t0: Date.now(), n: {} });
                a.n[item] = (a.n[item] || 0) + 1;
            }
            bagInv[item] = (bagInv[item] || 0) + 1;
            if (item === 'pellicules') updateCameraHUD();
            saveProgress();
            _bazarRefreshStock();
            const labels = { pellicules: '🎞️ +1 pellicule', encre: '🖋️ +1 encre', cassettes: '📼 +1 cassette' };
            showToast(labels[item] || '+1');
        }

        function collectBazar() {
            if (!currentNearbyBazar) return;
            openBazarScreen(currentNearbyBazar);
        }

        function initInfoMarkers() {
            INFO_POINTS.forEach(info => {
                const el = document.createElement('div');
                el.style.cssText = 'width:0;height:0;overflow:visible;cursor:pointer;';
                el.title = info.title;
                if (!_obDone) { el.dataset.obHidden = 'true'; el.style.display = 'none'; }

                const inner = document.createElement('div');
                inner.style.cssText = 'position:absolute;transform:translate(-50%,-90%);display:flex;flex-direction:column;align-items:center;cursor:pointer;pointer-events:auto;';
                inner.innerHTML = `
                    <div class="tap-prompt">TAP ›</div>
                    <img src="./main/img/icones/panoramaicon.webp"
                        style="width:44px;height:44px;object-fit:contain;filter:drop-shadow(0 3px 5px rgba(0,0,0,0.4));pointer-events:none;"
                        draggable="false"/>
                    <div class="interact-halo" style="
                        position:absolute;bottom:-4px;left:50%;
                        width:52px;height:52px;
                        border:1.5px solid rgba(96,165,250,0.7);
                        border-radius:50%;
                        transform:translateX(-50%) scaleY(0.38);
                        pointer-events:none;
                        background:transparent;
                    "></div>
                    <div style="margin-top:3px;font-size:9px;font-weight:700;color:rgba(255,255,255,0.9);text-shadow:0 1px 3px rgba(0,0,0,0.8);letter-spacing:0.3px;white-space:nowrap;pointer-events:none;">${info.title}</div>
                `;
                el.appendChild(inner);

                el.addEventListener('click', () => {
                    const dist = getDistance(playerPos.lat, playerPos.lng, info.lat, info.lng);
                    if (!_aPortee(dist, INFO_RADIUS)) {
                        showInfoTooFarToast(info.title);
                        return;
                    }
                    openViewfinder(info);
                });

                const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
                    .setLngLat([info.lng, info.lat])
                    .addTo(map);

                infoMarkers.push({ marker, el, inner, info });
            });
        }

        function showInfoTooFarToast(title) {
            const ex = document.getElementById('infoTooFarToast');
            if (ex) ex.remove();
            const t = document.createElement('div');
            t.id = 'infoTooFarToast';
            t.style.cssText = [
                'position:absolute','bottom:160px','left:50%','transform:translateX(-50%)',
                'background:rgba(15,12,28,0.92)','backdrop-filter:blur(8px)',
                'border:1px solid rgba(59,130,246,0.4)','border-radius:24px',
                'padding:10px 20px','display:flex','align-items:center','gap:8px',
                'font-size:12px','font-weight:700','color:white','z-index:400',
                'box-shadow:0 4px 20px rgba(0,0,0,0.5)','white-space:nowrap',
                'animation:filmToastAnim 2.8s ease forwards'
            ].join(';');
            t.innerHTML = `📍 Approche-toi de <span style="color:#60a5fa;margin:0 4px">${title}</span> pour photographier`;
            document.getElementById('mainApp').appendChild(t);
            setTimeout(() => { if (t.parentNode) t.remove(); }, 3000);
        }

        // ==================== VIEWFINDER ====================

        // Textes contemplatifs par lieu (phrases poétiques, invitations à observer)
        const VF_CONTEMPLATIONS = CONTENU.VF_CONTEMPLATIONS;

        let currentViewfinderInfo = null;
        let vfZoom = 1;           // niveau de zoom actuel
        const VF_ZOOM_MIN = 1;
        const VF_ZOOM_MAX = 4;
        let vfZoomHideTimer = null;

        function openViewfinderFromNearby() {
            if (currentNearbyInfo) openViewfinder(currentNearbyInfo);
        }

        // Le parcours d'un panorama (viseur → souvenir → fiche info) tient UN
        // verrou d'écran, « viseur », pris à l'ouverture du viseur — qu'on y
        // entre par la console ou en touchant le marqueur — et rendu seulement
        // quand plus aucun de ses trois écrans n'est affiché. Avant, la photo
        // fermait le viseur sans rendre le verrou : plus aucune console ne
        // s'ouvrait de la partie après le premier panorama photographié.
        function _panoramaLibererVerrou() {
            const ouvert = id => { const el = document.getElementById(id); return !!(el && el.classList.contains('show')); };
            if (ouvert('viewfinderScreen') || ouvert('infoScreen') || ouvert('memoryScreen')) return;
            _showNearbyConsoles('viseur');
        }

        // ── Caméra du téléphone dans le viseur ──
        // L'illustration SVG est posée d'abord ; si la caméra arrière répond,
        // son flux la remplace. Refus, absence de caméra (PC) ou navigateur
        // sans getUserMedia : l'illustration reste, le parcours ne change pas.
        let _vfStream = null;
        let _vfCamDemande = 0;          // jeton : un viseur fermé avant la réponse ne garde pas la caméra

        function _vfStartCamera() {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
            const jeton = ++_vfCamDemande;
            navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
                audio: false
            }).then(stream => {
                const vf = document.getElementById('viewfinderScreen');
                if (jeton !== _vfCamDemande || !vf.classList.contains('show')) {
                    stream.getTracks().forEach(t => t.stop());
                    return;
                }
                _vfStream = stream;
                const video = document.createElement('video');
                video.setAttribute('playsinline', '');   // iOS : sinon plein écran natif
                video.muted = true;
                video.autoplay = true;
                video.srcObject = stream;
                // Relu ici : initVFZoomGestures clone le viewport, l'ancien nœud n'est plus dans la page
                const scene = document.getElementById('vfScene');
                scene.innerHTML = '';
                scene.appendChild(video);
                video.play().catch(() => {});
            }).catch(e => {
                console.log('[viseur] caméra indisponible, illustration conservée :', e && e.name);
            });
        }

        function _vfStopCamera() {
            _vfCamDemande++;
            if (_vfStream) { _vfStream.getTracks().forEach(t => t.stop()); _vfStream = null; }
            const v = document.querySelector('#vfScene video');
            if (v) v.srcObject = null;
        }

        // Application en arrière-plan : on rend la caméra, on la reprend au retour.
        document.addEventListener('visibilitychange', () => {
            const vf = document.getElementById('viewfinderScreen');
            if (!vf || !vf.classList.contains('show')) return;
            if (document.hidden) _vfStopCamera();
            else if (!_vfStream) _vfStartCamera();
        });

        // Capture ce que montre le viseur : recadrage object-fit:cover + zoom
        // (le zoom CSS agrandit la scène autour de son centre).
        function _vfGrabFrame(callback) {
            const video = document.querySelector('#vfScene video');
            if (!_vfStream || !video || !video.videoWidth) { callback(null); return; }
            const vp = document.getElementById('vfViewport');
            const W = vp.clientWidth || video.videoWidth;
            const H = vp.clientHeight || video.videoHeight;
            const vw = video.videoWidth, vh = video.videoHeight;
            const s  = Math.max(W / vw, H / vh) * vfZoom;
            const sw = Math.min(vw, W / s), sh = Math.min(vh, H / s);
            const sx = (vw - sw) / 2,       sy = (vh - sh) / 2;
            // 1280 px sur le grand côté : ~150-300 Ko en JPEG, assez pour l'écran
            const k  = Math.min(1, 1280 / Math.max(sw, sh));
            const canvas = document.createElement('canvas');
            canvas.width  = Math.round(sw * k);
            canvas.height = Math.round(sh * k);
            canvas.getContext('2d').drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
            canvas.toBlob(blob => callback(blob), 'image/jpeg', 0.82);
        }

        // ── Stockage des photos : IndexedDB (le localStorage saturerait vite) ──
        // museumCollection (sauvegardé avec la progression) ne garde que photoId.
        let _photoDbP = null;
        function _photoDb() {
            if (!_photoDbP) _photoDbP = new Promise((res, rej) => {
                const rq = indexedDB.open('explore_photos', 1);
                rq.onupgradeneeded = () => rq.result.createObjectStore('photos');
                rq.onsuccess = () => res(rq.result);
                rq.onerror = () => rej(rq.error);
            });
            return _photoDbP;
        }
        function _photoPut(id, blob) {
            return _photoDb().then(db => new Promise((res, rej) => {
                const tx = db.transaction('photos', 'readwrite');
                tx.objectStore('photos').put(blob, id);
                tx.oncomplete = () => res();
                tx.onerror = () => rej(tx.error);
            }));
        }
        function _photoGet(id) {
            return _photoDb().then(db => new Promise((res, rej) => {
                const rq = db.transaction('photos').objectStore('photos').get(id);
                rq.onsuccess = () => res(rq.result || null);
                rq.onerror = () => rej(rq.error);
            }));
        }

        function openViewfinder(info) {
            _hideAllNearbyConsoles('viseur');
            currentViewfinderInfo = info;
            compterLecture('ouvertures', 'panorama:' + info.id);
            vfZoom = 1;
            if (typeof _obOnOpenViewfinder === 'function') _obOnOpenViewfinder();

            // Illustration
            const illus = INFO_ILLUSTRATIONS[info.id] || getFallbackIllustration(info.icon);
            document.getElementById('vfScene').innerHTML = illus;
            applyVFZoom(1, false);

            // Texte
            document.getElementById('vfPlaceName').textContent = info.title;
            document.getElementById('vfContemplation').textContent =
                VF_CONTEMPLATIONS[info.id] || 'Observe ce lieu. Laisse-le te parler.';

            // Pellicules
            updateVFFilmBadge();

            // Init zoom gestures
            initVFZoomGestures();

            document.getElementById('viewfinderScreen').classList.add('show');
            _vfStartCamera();
        }

        function applyVFZoom(z, animate) {
            vfZoom = Math.min(VF_ZOOM_MAX, Math.max(VF_ZOOM_MIN, z));
            const scene = document.getElementById('vfScene');
            scene.style.transition = animate ? 'transform 0.18s ease' : 'none';
            scene.style.transformOrigin = 'center center';
            scene.style.transform = `scale(${vfZoom})`;
            showVFZoomIndicator();
        }

        function vfZoomBy(delta) {
            applyVFZoom(vfZoom + delta, true);
        }

        function showVFZoomIndicator() {
            const ind  = document.getElementById('vfZoomIndicator');
            const fill = document.getElementById('vfZoomBarFill');
            const txt  = document.getElementById('vfZoomText');
            const pct  = ((vfZoom - VF_ZOOM_MIN) / (VF_ZOOM_MAX - VF_ZOOM_MIN)) * 100;
            fill.style.width = pct + '%';
            txt.textContent  = vfZoom.toFixed(1).replace('.0','') + '×';
            ind.classList.add('visible');
            clearTimeout(vfZoomHideTimer);
            vfZoomHideTimer = setTimeout(() => ind.classList.remove('visible'), 1600);
        }

        // Pinch-to-zoom + wheel
        function initVFZoomGestures() {
            const vp = document.getElementById('vfViewport');
            // Remove old listeners by cloning (clean slate)
            const vp2 = vp.cloneNode(true);
            vp.parentNode.replaceChild(vp2, vp);
            // Re-attach static onclick buttons (they survive the clone via HTML)

            // Wheel (desktop)
            vp2.addEventListener('wheel', (e) => {
                e.preventDefault();
                const delta = e.deltaY > 0 ? -0.15 : 0.15;
                applyVFZoom(vfZoom + delta, false);
            }, { passive: false });

            // Pinch (touch)
            let initDist = null;
            let initZoom = 1;
            vp2.addEventListener('touchstart', (e) => {
                if (e.touches.length === 2) {
                    initDist = Math.hypot(
                        e.touches[0].clientX - e.touches[1].clientX,
                        e.touches[0].clientY - e.touches[1].clientY
                    );
                    initZoom = vfZoom;
                }
            }, { passive: true });
            vp2.addEventListener('touchmove', (e) => {
                if (e.touches.length === 2 && initDist) {
                    e.preventDefault();
                    const dist = Math.hypot(
                        e.touches[0].clientX - e.touches[1].clientX,
                        e.touches[0].clientY - e.touches[1].clientY
                    );
                    applyVFZoom(initZoom * (dist / initDist), false);
                }
            }, { passive: false });
            vp2.addEventListener('touchend', () => { initDist = null; });

            // Re-bind boutons +/- (ils ont perdu leur onclick par cloneNode)
            const btnIn  = vp2.querySelector('#vfZoomIn');
            const btnOut = vp2.querySelector('#vfZoomOut');
            if (btnIn)  btnIn.addEventListener('click',  () => vfZoomBy(0.25));
            if (btnOut) btnOut.addEventListener('click', () => vfZoomBy(-0.25));

            // Re-bind bouton retour et bouton info
            const backBtn = vp2.querySelector('.viewfinder-back');
            if (backBtn) backBtn.addEventListener('click', closeViewfinder);
        }

        function updateVFFilmBadge() {
            const badge   = document.getElementById('vfFilmBadge');
            const count   = document.getElementById('vfFilmCount');
            const label   = document.getElementById('vfFilmLabel');
            const shutter = document.getElementById('vfShutter');

            // B2 : plus de pellicule au viseur (photo gratuite) ; badge masqué.
            if (badge) badge.style.display = 'none';
            if (shutter) shutter.classList.remove('no-film');
            if (badge) return;
            const n = filmCount;
            count.textContent = n;
            label.textContent = n <= 1 ? 'pellicule' : 'pellicules';

            if (n <= 0) {
                badge.classList.add('no-film');
                shutter.classList.add('no-film');
            } else {
                badge.classList.remove('no-film');
                shutter.classList.remove('no-film');
            }
        }

        function closeViewfinder() {
            _vfStopCamera();
            document.getElementById('viewfinderScreen').classList.remove('show');
            currentViewfinderInfo = null;
            _panoramaLibererVerrou();
        }

        function openInfoFromViewfinder() {
            // Ouvre la fiche info depuis le viewfinder (sans fermer le viewfinder)
            if (currentViewfinderInfo) openInfoScreen(currentViewfinderInfo);
        }

        // B2 (David, 19/10) : photographier un panorama ne coûte plus de pellicule —
        // les pellicules servent aux entrées visuelles du carnet, pas de double usage.
        function capturePhoto() {
            if (!currentViewfinderInfo) return;
            compterLecture('validations', 'photo:' + currentViewfinderInfo.id);

            // Flash
            const flash = document.getElementById('vfFlash');
            flash.classList.remove('trigger');
            void flash.offsetWidth;
            flash.classList.add('trigger');

            // Capturer le SVG comme image PNG via canvas
            const info = currentViewfinderInfo;
            captureSVGasPhoto(info, (capture) => {
                _vfStopCamera();
                document.getElementById('viewfinderScreen').classList.remove('show');
                currentInfoPoint = info;
                currentViewfinderInfo = null;
                window._pendingPhotoZoom = capture ? capture.zoom : 1;
                // Blob JPEG si la caméra tournait, sinon null : le sac ré-affiche l'illustration
                openMemoryWithPhoto(capture ? capture.blob : null);
            });
        }

        function captureSVGasPhoto(info, callback) {
            // Caméra active : on prend l'image réelle. Sinon on garde l'infoId et
            // le zoom, et le sac ré-affiche le SVG.
            _vfGrabFrame(blob => callback({ infoId: info.id, zoom: vfZoom, blob }));
        }

        function openMemoryWithPhoto(photoData) {
            if (!currentInfoPoint) return;
            const already = museumCollection.some(m => m.infoId === currentInfoPoint.id);
            if (already) {
                // Déjà sauvegardé : ouvrir quand même la fiche info
                openInfoScreen(currentInfoPoint);
                return;
            }

            // Stocker la photo temporairement
            window._pendingPhotoData = photoData;
            _memoryPreview(photoData);

            const now = new Date();
            const dateStr = now.toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
            document.getElementById('memoryPlaceName').textContent = currentInfoPoint.title;
            document.getElementById('memoryDateDisplay').textContent = dateStr;
            document.getElementById('memoryNote').value = '';
            document.querySelectorAll('.memory-weather-btn, .memory-mood-btn').forEach(b => b.classList.remove('selected'));
            document.getElementById('memoryScreen').classList.add('show');
        }

        function openInfoScreen(info) {
            currentInfoPoint = info;
            compterLecture('ouvertures', 'fiche:' + info.id);
            document.getElementById('infoCardIcon').textContent = info.icon;
            document.getElementById('infoCardTitle').textContent = info.title;
            document.getElementById('infoCardText').textContent = info.text;

            const btn = document.getElementById('infoCardSaveBtn');
            const alreadySaved = museumCollection.some(m => m.infoId === info.id);
            if (alreadySaved) {
                btn.innerHTML = '✅ Déjà dans le musée';
                btn.classList.add('saved');
            } else {
                btn.innerHTML = '🏛️ Ajouter au musée';
                btn.classList.remove('saved');
            }

            document.getElementById('infoScreen').classList.add('show');
        }

        function closeInfoScreen() {
            document.getElementById('infoScreen').classList.remove('show');
            currentInfoPoint = null;
            _panoramaLibererVerrou();
        }

        function saveToMuseum() {
            if (!currentInfoPoint) return;
            const already = museumCollection.some(m => m.infoId === currentInfoPoint.id);
            if (already) return;
            const now = new Date();
            const dateStr = now.toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
            document.getElementById('memoryPlaceName').textContent = currentInfoPoint.title;
            document.getElementById('memoryDateDisplay').textContent = dateStr;
            document.getElementById('memoryNote').value = '';
            document.querySelectorAll('.memory-weather-btn, .memory-mood-btn').forEach(b => b.classList.remove('selected'));
            _memoryPreview(window._pendingPhotoData || null);
            document.getElementById('memoryScreen').classList.add('show');
        }

        function selectWeather(btn) {
            document.querySelectorAll('.memory-weather-btn').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        }
        function selectMood(btn) {
            document.querySelectorAll('.memory-mood-btn').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        }

        // Aperçu de la photo réelle dans le formulaire souvenir (null = masqué).
        let _memoryPreviewUrl = null;
        function _memoryPreview(blob) {
            const img = document.getElementById('memoryPhotoPreview');
            if (_memoryPreviewUrl) { URL.revokeObjectURL(_memoryPreviewUrl); _memoryPreviewUrl = null; }
            if (blob instanceof Blob) {
                _memoryPreviewUrl = URL.createObjectURL(blob);
                img.src = _memoryPreviewUrl;
                img.style.display = 'block';
            } else {
                img.removeAttribute('src');
                img.style.display = 'none';
            }
        }

        function closeMemoryScreen() {
            document.getElementById('memoryScreen').classList.remove('show');
            window._pendingPhotoData = null;
            _memoryPreview(null);
            _panoramaLibererVerrou();
        }

        function confirmMemory() {
            if (!currentInfoPoint) return;

            const weatherBtn = document.querySelector('.memory-weather-btn.selected');
            const moodBtn    = document.querySelector('.memory-mood-btn.selected');
            const note       = document.getElementById('memoryNote').value.trim();
            const now        = new Date();

            // Récupérer la photo capturée (peut être null si ouvert depuis la fiche info)
            const photoBlob = window._pendingPhotoData || null;
            window._pendingPhotoData = null;
            _memoryPreview(null);

            // Photo réelle : rangée dans IndexedDB, l'entrée ne garde que sa clé
            // (un JPEG en base64 dans le localStorage le saturerait en ~15 photos).
            let photoId = null;
            if (photoBlob instanceof Blob && typeof indexedDB !== 'undefined') {
                photoId = 'photo_' + currentInfoPoint.id + '_' + now.getTime();
                // Stockage « persistant » : le navigateur ne l'efface plus de lui-même
                // quand l'espace manque. Chrome accorde sans boîte de dialogue
                // (app installée) ; un refus laisse le stockage ordinaire.
                if (navigator.storage && navigator.storage.persist) {
                    navigator.storage.persist().then(ok => console.log('[photos] stockage persistant :', ok)).catch(() => {});
                }
                _photoPut(photoId, photoBlob).catch(e => {
                    console.warn('[photos] photo non enregistrée', e);
                    showToast(T('📷 Photo non enregistrée (stockage plein ?)'));
                });
            }

            museumCollection.push({
                infoId:   currentInfoPoint.id,
                title:    currentInfoPoint.title,
                icon:     currentInfoPoint.icon,
                text:     currentInfoPoint.text,
                photoData: null, // héritage : dataURL, plus utilisé
                photoId,         // clé IndexedDB 'explore_photos', ou null (illustration)
                tookPhoto: window._pendingPhotoZoom != null, // true si pris avec l'appareil
                photoZoom: window._pendingPhotoZoom || 1, // zoom au moment de la capture
                weather:  weatherBtn ? weatherBtn.dataset.weather : null,
                mood:     moodBtn    ? moodBtn.dataset.mood       : null,
                note:     note || null,
                visitDate: now.toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long', year:'numeric' }),
                visitTime: now.toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit' }),
                savedAt:   now.toLocaleDateString('fr-FR', { day:'numeric', month:'long', year:'numeric' })
            });
            window._pendingPhotoZoom = null;

            // v3 : accomplir un panorama → point-souvenir + maj du % de la zone.
            if (currentInfoPoint) { markVisitedPoint('panorama', currentInfoPoint.id); refreshZonesLayer(); }

            // Fermer formulaire et fiche info
            document.getElementById('memoryScreen').classList.remove('show');
            document.getElementById('infoScreen').classList.remove('show');
            currentInfoPoint = null;
            _panoramaLibererVerrou();

            // Mettre à jour le bouton save
            const btn = document.getElementById('infoCardSaveBtn');
            btn.innerHTML = '✅ Photo enregistrée';
            btn.classList.add('saved');

            // Rafraîchir le marqueur (reste visible, atténué "déjà photographié")
            updateInfoVisibility();
            currentNearbyInfo = null;

            // Récompense XP + fourniture aléatoire
            awardXP(15);
            const infoRewards = ['encre', 'cassettes'];
            const infoReward = infoRewards[Math.floor(Math.random() * infoRewards.length)];
            bagInv[infoReward] = (bagInv[infoReward] || 0) + 1;
            saveProgress();
            showToast(infoReward === 'encre' ? '🖋️ +1 encre obtenue' : '📼 +1 cassette obtenue');
        }

        // ==================== MUSÉE CULTUREL ====================

        // Illustrations SVG par lieu (paysage illustratif)
        const INFO_ILLUSTRATIONS = {
            info_bellecour: `
              <svg viewBox="0 0 390 260" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="sky_bc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#1a2a4a"/>
                    <stop offset="100%" stop-color="#3d5a8a"/>
                  </linearGradient>
                </defs>
                <!-- Ciel -->
                <rect width="390" height="260" fill="url(#sky_bc)"/>
                <!-- Sol / place -->
                <rect x="0" y="185" width="390" height="75" fill="#b8a882"/>
                <rect x="0" y="183" width="390" height="4" fill="#a09070"/>
                <!-- Pavés perspective -->
                <line x1="195" y1="183" x2="0" y2="260" stroke="rgba(0,0,0,0.08)" stroke-width="1"/>
                <line x1="195" y1="183" x2="390" y2="260" stroke="rgba(0,0,0,0.08)" stroke-width="1"/>
                <line x1="195" y1="183" x2="80" y2="260" stroke="rgba(0,0,0,0.06)" stroke-width="1"/>
                <line x1="195" y1="183" x2="310" y2="260" stroke="rgba(0,0,0,0.06)" stroke-width="1"/>
                <line x1="0" y1="210" x2="390" y2="210" stroke="rgba(0,0,0,0.07)" stroke-width="1"/>
                <line x1="0" y1="235" x2="390" y2="235" stroke="rgba(0,0,0,0.07)" stroke-width="1"/>
                <!-- Immeubles fond gauche -->
                <rect x="0" y="110" width="55" height="75" fill="#2a3a55" opacity="0.9"/>
                <rect x="8" y="120" width="12" height="16" fill="rgba(255,220,100,0.35)"/>
                <rect x="28" y="125" width="12" height="16" fill="rgba(255,220,100,0.2)"/>
                <rect x="60" y="120" width="45" height="65" fill="#243050" opacity="0.9"/>
                <rect x="68" y="130" width="10" height="14" fill="rgba(255,220,100,0.3)"/>
                <rect x="86" y="128" width="10" height="14" fill="rgba(255,220,100,0.25)"/>
                <!-- Immeubles fond droite -->
                <rect x="280" y="115" width="50" height="70" fill="#2a3a55" opacity="0.9"/>
                <rect x="290" y="127" width="10" height="14" fill="rgba(255,220,100,0.3)"/>
                <rect x="308" y="122" width="10" height="14" fill="rgba(255,220,100,0.2)"/>
                <rect x="335" y="108" width="55" height="77" fill="#1e2e48" opacity="0.9"/>
                <rect x="345" y="118" width="10" height="14" fill="rgba(255,220,100,0.25)"/>
                <rect x="363" y="124" width="10" height="14" fill="rgba(255,220,100,0.3)"/>
                <!-- Statue équestre Louis XIV (centre) -->
                <rect x="183" y="155" width="24" height="30" fill="#c8a84a"/>
                <polygon points="183,155 207,155 200,145 190,145" fill="#b89030"/>
                <!-- Cheval silhouette -->
                <ellipse cx="195" cy="145" rx="20" ry="12" fill="#8a7230"/>
                <rect x="180" y="132" width="8" height="18" fill="#8a7230"/>
                <rect x="196" y="130" width="7" height="20" fill="#7a6220"/>
                <!-- Cavalier -->
                <ellipse cx="193" cy="128" rx="6" ry="8" fill="#6a5218"/>
                <ellipse cx="193" cy="120" rx="5" ry="5" fill="#8a7230"/>
                <!-- Halo lampadaires -->
                <circle cx="120" cy="175" r="12" fill="rgba(255,200,80,0.08)"/>
                <circle cx="270" cy="175" r="12" fill="rgba(255,200,80,0.08)"/>
                <line x1="120" y1="183" x2="120" y2="155" stroke="#8a7a50" stroke-width="2"/>
                <line x1="270" y1="183" x2="270" y2="155" stroke="#8a7a50" stroke-width="2"/>
                <!-- Foule silhouettes -->
                <ellipse cx="100" cy="190" rx="6" ry="9" fill="rgba(0,0,0,0.3)"/>
                <ellipse cx="140" cy="188" rx="5" ry="8" fill="rgba(0,0,0,0.25)"/>
                <ellipse cx="240" cy="189" rx="5" ry="8" fill="rgba(0,0,0,0.25)"/>
                <ellipse cx="290" cy="191" rx="6" ry="9" fill="rgba(0,0,0,0.3)"/>
                <!-- Étoiles -->
                <circle cx="60" cy="40" r="1" fill="white" opacity="0.7"/>
                <circle cx="130" cy="25" r="1.2" fill="white" opacity="0.6"/>
                <circle cx="310" cy="35" r="1" fill="white" opacity="0.7"/>
                <circle cx="350" cy="55" r="0.8" fill="white" opacity="0.5"/>
                <circle cx="80" cy="70" r="0.8" fill="white" opacity="0.5"/>
                <!-- Reflets sol -->
                <ellipse cx="195" cy="200" rx="40" ry="5" fill="rgba(255,200,80,0.05)"/>
              </svg>`,

            info_fourviere: `
              <svg viewBox="0 0 390 260" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="sky_fv" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#0d1a35"/>
                    <stop offset="70%" stop-color="#1a2e5a"/>
                    <stop offset="100%" stop-color="#2a4a7a"/>
                  </linearGradient>
                  <linearGradient id="hill_fv" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#1a3020"/>
                    <stop offset="100%" stop-color="#0d1a10"/>
                  </linearGradient>
                </defs>
                <rect width="390" height="260" fill="url(#sky_fv)"/>
                <!-- Colline -->
                <path d="M0,260 L0,160 Q100,120 195,115 Q290,110 390,150 L390,260 Z" fill="url(#hill_fv)"/>
                <!-- Basilique corps principal -->
                <rect x="140" y="75" width="110" height="80" fill="#d4c8a8" opacity="0.95"/>
                <!-- Nef centrale plus haute -->
                <rect x="165" y="50" width="60" height="55" fill="#e0d4b4" opacity="0.95"/>
                <!-- Tours carrées -->
                <rect x="140" y="55" width="28" height="65" fill="#ccc0a0" opacity="0.95"/>
                <rect x="222" y="55" width="28" height="65" fill="#bbb095" opacity="0.9"/>
                <!-- Toits en bulbe byzantine -->
                <ellipse cx="154" cy="55" rx="16" ry="10" fill="#e8dcc0"/>
                <polygon points="148,55 154,30 160,55" fill="#e8dcc0"/>
                <ellipse cx="236" cy="55" rx="16" ry="10" fill="#d8cc9a"/>
                <polygon points="230,55 236,30 242,55" fill="#d8cc9a"/>
                <!-- Tour centrale haute -->
                <rect x="180" y="30" width="30" height="35" fill="#f0e4c4" opacity="0.95"/>
                <ellipse cx="195" cy="30" rx="18" ry="11" fill="#f0e4c4"/>
                <polygon points="188,30 195,5 202,30" fill="#f0e4c4"/>
                <!-- Croix au sommet -->
                <line x1="195" y1="5" x2="195" y2="-5" stroke="#f0e4c4" stroke-width="2"/>
                <line x1="192" y1="0" x2="198" y2="0" stroke="#f0e4c4" stroke-width="2"/>
                <!-- Fenêtres -->
                <rect x="147" y="70" width="8" height="12" rx="4" fill="rgba(255,220,100,0.4)"/>
                <rect x="162" y="70" width="8" height="12" rx="4" fill="rgba(255,220,100,0.35)"/>
                <rect x="229" y="70" width="8" height="12" rx="4" fill="rgba(255,220,100,0.3)"/>
                <rect x="186" y="60" width="8" height="12" rx="4" fill="rgba(255,220,100,0.45)"/>
                <rect x="198" y="60" width="8" height="12" rx="4" fill="rgba(255,220,100,0.4)"/>
                <!-- Lumière dorée basilique -->
                <ellipse cx="195" cy="95" rx="70" ry="20" fill="rgba(255,200,80,0.07)"/>
                <!-- Lyon en bas, lumières de la ville -->
                <rect x="0" y="190" width="390" height="70" fill="#060e18" opacity="0.85"/>
                <circle cx="80" cy="205" r="2" fill="rgba(255,200,80,0.7)"/>
                <circle cx="110" cy="210" r="1.5" fill="rgba(255,200,80,0.6)"/>
                <circle cx="145" cy="207" r="2" fill="rgba(255,200,80,0.65)"/>
                <circle cx="170" cy="203" r="1.5" fill="rgba(255,200,80,0.5)"/>
                <circle cx="200" cy="208" r="2" fill="rgba(255,200,80,0.7)"/>
                <circle cx="230" cy="205" r="1.5" fill="rgba(255,200,80,0.55)"/>
                <circle cx="260" cy="210" r="2" fill="rgba(255,200,80,0.65)"/>
                <circle cx="300" cy="207" r="1.5" fill="rgba(255,200,80,0.6)"/>
                <circle cx="330" cy="203" r="2" fill="rgba(255,200,80,0.5)"/>
                <!-- Étoiles -->
                <circle cx="40" cy="30" r="1" fill="white" opacity="0.6"/>
                <circle cx="90" cy="18" r="1.2" fill="white" opacity="0.7"/>
                <circle cx="320" cy="22" r="1" fill="white" opacity="0.6"/>
                <circle cx="360" cy="40" r="0.8" fill="white" opacity="0.5"/>
                <circle cx="280" cy="55" r="1" fill="white" opacity="0.5"/>
              </svg>`,

            info_vieux_lyon: `
              <svg viewBox="0 0 390 260" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="sky_vl" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#1a3a6a"/>
                    <stop offset="100%" stop-color="#4a7aaa"/>
                  </linearGradient>
                </defs>
                <rect width="390" height="260" fill="url(#sky_vl)"/>
                <!-- Rue pavée -->
                <rect x="100" y="160" width="190" height="100" fill="#8a7a60"/>
                <rect x="0" y="195" width="390" height="65" fill="#7a6a50"/>
                <!-- Pavés -->
                <line x1="100" y1="175" x2="290" y2="175" stroke="rgba(0,0,0,0.12)" stroke-width="1"/>
                <line x1="100" y1="190" x2="290" y2="190" stroke="rgba(0,0,0,0.12)" stroke-width="1"/>
                <line x1="100" y1="207" x2="290" y2="207" stroke="rgba(0,0,0,0.1)" stroke-width="1"/>
                <!-- Immeuble gauche Renaissance -->
                <rect x="0" y="60" width="110" height="200" fill="#c8a870"/>
                <rect x="0" y="55" width="110" height="10" fill="#d4b480"/>
                <!-- Fenêtres gauche -->
                <rect x="10" y="75" width="20" height="28" rx="3" fill="#1a2a3a" stroke="#b89050" stroke-width="1.5"/>
                <rect x="40" y="75" width="20" height="28" rx="3" fill="rgba(255,200,80,0.5)" stroke="#b89050" stroke-width="1.5"/>
                <rect x="70" y="75" width="20" height="28" rx="3" fill="#1a2a3a" stroke="#b89050" stroke-width="1.5"/>
                <rect x="10" y="115" width="20" height="28" rx="3" fill="rgba(255,200,80,0.4)" stroke="#b89050" stroke-width="1.5"/>
                <rect x="40" y="115" width="20" height="28" rx="3" fill="#1a2a3a" stroke="#b89050" stroke-width="1.5"/>
                <rect x="70" y="115" width="20" height="28" rx="3" fill="rgba(255,200,80,0.35)" stroke="#b89050" stroke-width="1.5"/>
                <rect x="10" y="155" width="20" height="28" rx="3" fill="rgba(255,200,80,0.3)" stroke="#b89050" stroke-width="1.5"/>
                <rect x="40" y="155" width="20" height="28" rx="3" fill="#1a2a3a" stroke="#b89050" stroke-width="1.5"/>
                <!-- Immeuble droite -->
                <rect x="280" y="75" width="110" height="185" fill="#b89860"/>
                <rect x="280" y="70" width="110" height="10" fill="#c8a870"/>
                <!-- Fenêtres droite -->
                <rect x="290" y="88" width="20" height="28" rx="3" fill="rgba(255,200,80,0.45)" stroke="#a88040" stroke-width="1.5"/>
                <rect x="320" y="88" width="20" height="28" rx="3" fill="#1a2a3a" stroke="#a88040" stroke-width="1.5"/>
                <rect x="350" y="88" width="20" height="28" rx="3" fill="rgba(255,200,80,0.3)" stroke="#a88040" stroke-width="1.5"/>
                <rect x="290" y="128" width="20" height="28" rx="3" fill="#1a2a3a" stroke="#a88040" stroke-width="1.5"/>
                <rect x="320" y="128" width="20" height="28" rx="3" fill="rgba(255,200,80,0.4)" stroke="#a88040" stroke-width="1.5"/>
                <rect x="350" y="128" width="20" height="28" rx="3" fill="#1a2a3a" stroke="#a88040" stroke-width="1.5"/>
                <!-- Traboule (passage sombre au centre) -->
                <rect x="115" y="100" width="55" height="160" fill="#0d1520" opacity="0.9"/>
                <rect x="115" y="96" width="55" height="10" fill="#1a3050" opacity="0.8"/>
                <!-- Arc de la traboule -->
                <path d="M115,106 Q142,88 170,106" fill="#0d1520" opacity="0.9"/>
                <!-- Lumière dans le passage -->
                <rect x="135" y="150" width="15" height="8" fill="rgba(255,200,80,0.15)"/>
                <!-- Traboule droite -->
                <rect x="220" y="120" width="50" height="140" fill="#0a1218" opacity="0.85"/>
                <path d="M220,128 Q245,110 270,128" fill="#0a1218" opacity="0.85"/>
                <!-- Lanterne -->
                <rect x="135" y="100" width="6" height="12" fill="#c8a840" opacity="0.8"/>
                <ellipse cx="138" cy="98" rx="5" ry="4" fill="rgba(255,200,80,0.5)"/>
                <circle cx="138" cy="96" r="6" fill="rgba(255,200,80,0.1)"/>
                <!-- Personnage silhouette -->
                <ellipse cx="190" cy="210" rx="7" ry="12" fill="rgba(0,0,0,0.4)"/>
                <!-- Colline Fourvière en fond -->
                <path d="M80,60 Q195,30 310,50 L390,60 L390,0 L0,0 Z" fill="#0d1a30" opacity="0.6"/>
              </svg>`,

            info_terreaux: `
              <svg viewBox="0 0 390 260" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="sky_tr" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#0d1a30"/>
                    <stop offset="100%" stop-color="#2a4060"/>
                  </linearGradient>
                  <radialGradient id="glow_tr" cx="50%" cy="80%" r="40%">
                    <stop offset="0%" stop-color="rgba(255,200,80,0.2)"/>
                    <stop offset="100%" stop-color="transparent"/>
                  </radialGradient>
                </defs>
                <rect width="390" height="260" fill="url(#sky_tr)"/>
                <rect width="390" height="260" fill="url(#glow_tr)"/>
                <!-- Sol place -->
                <rect x="0" y="200" width="390" height="60" fill="#a09070"/>
                <rect x="0" y="196" width="390" height="6" fill="#908060"/>
                <!-- Bassin fontaine -->
                <ellipse cx="195" cy="215" rx="95" ry="20" fill="#1a3060"/>
                <ellipse cx="195" cy="213" rx="92" ry="17" fill="#1e3870" opacity="0.8"/>
                <!-- Reflets eau -->
                <ellipse cx="195" cy="213" rx="80" ry="10" fill="rgba(100,150,255,0.15)"/>
                <!-- Fontaine Bartholdi — socle -->
                <rect x="172" y="165" width="46" height="45" fill="#8a7850"/>
                <rect x="168" y="160" width="54" height="8" fill="#a09060"/>
                <!-- Groupe sculptural (4 chevaux) -->
                <!-- Cheval gauche -->
                <ellipse cx="168" cy="155" rx="15" ry="9" fill="#d4c090"/>
                <rect x="155" y="143" width="8" height="18" fill="#c8b080"/>
                <rect x="170" y="141" width="7" height="20" fill="#bca070"/>
                <ellipse cx="163" cy="138" rx="8" ry="7" fill="#c8b080"/>
                <!-- Cheval droit -->
                <ellipse cx="222" cy="155" rx="15" ry="9" fill="#c8b080"/>
                <rect x="226" y="143" width="8" height="18" fill="#c0a870"/>
                <rect x="212" y="141" width="7" height="20" fill="#b49860"/>
                <ellipse cx="227" cy="138" rx="8" ry="7" fill="#c8b080"/>
                <!-- Figures centrales (femmes / allégories) -->
                <rect x="185" y="130" width="20" height="38" fill="#d4c090"/>
                <ellipse cx="195" cy="126" rx="9" ry="10" fill="#d4c090"/>
                <!-- Jet d'eau central -->
                <line x1="195" y1="125" x2="195" y2="80" stroke="rgba(100,180,255,0.4)" stroke-width="2"/>
                <line x1="195" y1="90" x2="185" y2="110" stroke="rgba(100,180,255,0.2)" stroke-width="1.5"/>
                <line x1="195" y1="90" x2="205" y2="110" stroke="rgba(100,180,255,0.2)" stroke-width="1.5"/>
                <ellipse cx="195" cy="80" rx="5" ry="3" fill="rgba(100,180,255,0.3)"/>
                <!-- Hôtel de Ville gauche -->
                <rect x="0" y="80" width="130" height="130" fill="#c8b888" opacity="0.9"/>
                <rect x="0" y="74" width="130" height="10" fill="#d8c898"/>
                <!-- Toiture HdV -->
                <polygon points="0,74 65,40 130,74" fill="#b0a060"/>
                <!-- Horloge -->
                <circle cx="65" cy="65" r="10" fill="#e8d890" stroke="#c8a840" stroke-width="1.5"/>
                <line x1="65" y1="65" x2="65" y2="57" stroke="#5a4a10" stroke-width="1.5"/>
                <line x1="65" y1="65" x2="71" y2="65" stroke="#5a4a10" stroke-width="1.5"/>
                <!-- Fenêtres HdV -->
                <rect x="15" y="95" width="16" height="22" rx="8" 8 fill="rgba(255,200,80,0.4)" stroke="#b89040" stroke-width="1"/>
                <rect x="40" y="95" width="16" height="22" rx="8" fill="#1a2a3a" stroke="#b89040" stroke-width="1"/>
                <rect x="65" y="95" width="16" height="22" rx="8" fill="rgba(255,200,80,0.35)" stroke="#b89040" stroke-width="1"/>
                <rect x="90" y="95" width="16" height="22" rx="8" fill="#1a2a3a" stroke="#b89040" stroke-width="1"/>
                <!-- Opéra droit -->
                <rect x="265" y="90" width="125" height="120" fill="#c0b080" opacity="0.9"/>
                <!-- Verrière Opéra Jean Nouvel (cylindre rouge) -->
                <rect x="280" y="55" width="95" height="40" rx="20" fill="#c0302a" opacity="0.85"/>
                <rect x="285" y="60" width="85" height="30" rx="15" fill="#e04040" opacity="0.6"/>
                <!-- Fenêtres Opéra -->
                <rect x="275" y="105" width="15" height="20" rx="2" fill="#1a2a3a" stroke="#a09050" stroke-width="1"/>
                <rect x="298" y="105" width="15" height="20" rx="2" fill="rgba(255,200,80,0.3)" stroke="#a09050" stroke-width="1"/>
                <rect x="321" y="105" width="15" height="20" rx="2" fill="#1a2a3a" stroke="#a09050" stroke-width="1"/>
                <rect x="344" y="105" width="15" height="20" rx="2" fill="rgba(255,200,80,0.35)" stroke="#a09050" stroke-width="1"/>
                <!-- Halo fontaine -->
                <ellipse cx="195" cy="200" rx="80" ry="12" fill="rgba(255,200,80,0.08)"/>
                <!-- Étoiles -->
                <circle cx="50" cy="30" r="1" fill="white" opacity="0.6"/>
                <circle cx="180" cy="20" r="1.2" fill="white" opacity="0.7"/>
                <circle cx="340" cy="35" r="1" fill="white" opacity="0.6"/>
              </svg>`,

            info_opera: `
              <svg viewBox="0 0 390 260" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="sky_op" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#0a0f1a"/>
                    <stop offset="100%" stop-color="#1a2540"/>
                  </linearGradient>
                  <radialGradient id="glow_op" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="rgba(200,40,40,0.25)"/>
                    <stop offset="100%" stop-color="transparent"/>
                  </radialGradient>
                </defs>
                <rect width="390" height="260" fill="url(#sky_op)"/>
                <!-- Halo rouge de la verrière -->
                <ellipse cx="195" cy="90" rx="160" ry="80" fill="url(#glow_op)"/>
                <!-- Sol -->
                <rect x="0" y="210" width="390" height="50" fill="#1a1810"/>
                <!-- Corps néoclassique de l'Opéra -->
                <rect x="55" y="130" width="280" height="130" fill="#d4c898" opacity="0.95"/>
                <!-- Colonnes -->
                <rect x="75" y="130" width="14" height="100" fill="#c8bc8a" opacity="0.9"/>
                <rect x="110" y="130" width="14" height="100" fill="#d0c490" opacity="0.9"/>
                <rect x="145" y="130" width="14" height="100" fill="#c8bc8a" opacity="0.9"/>
                <rect x="220" y="130" width="14" height="100" fill="#c8bc8a" opacity="0.9"/>
                <rect x="255" y="130" width="14" height="100" fill="#d0c490" opacity="0.9"/>
                <rect x="290" y="130" width="14" height="100" fill="#c8bc8a" opacity="0.9"/>
                <!-- Entablement -->
                <rect x="55" y="124" width="280" height="10" fill="#e0d4a8"/>
                <!-- Verrière cylindrique Jean Nouvel (rouge illuminé) -->
                <rect x="75" y="40" width="240" height="90" rx="45" fill="#b02820" opacity="0.9"/>
                <rect x="82" y="48" width="226" height="75" rx="38" fill="#c83030" opacity="0.7"/>
                <rect x="90" y="56" width="210" height="60" rx="30" fill="#e04040" opacity="0.4"/>
                <!-- Lumière rouge sur façade -->
                <rect x="55" y="125" width="280" height="20" fill="rgba(200,40,40,0.15)"/>
                <!-- Portes et fenêtres -->
                <rect x="170" y="180" width="50" height="60" rx="25" 25 fill="#0a1020"/>
                <rect x="85" y="155" width="30" height="38" rx="3" fill="rgba(255,200,100,0.2)" stroke="#c0a860" stroke-width="1"/>
                <rect x="130" y="155" width="30" height="38" rx="3" fill="#0a1020" stroke="#c0a860" stroke-width="1"/>
                <rect x="228" y="155" width="30" height="38" rx="3" fill="rgba(255,200,100,0.25)" stroke="#c0a860" stroke-width="1"/>
                <rect x="272" y="155" width="30" height="38" rx="3" fill="#0a1020" stroke="#c0a860" stroke-width="1"/>
                <!-- Reflet au sol -->
                <ellipse cx="195" cy="218" rx="150" ry="8" fill="rgba(200,40,40,0.1)"/>
                <!-- Quelques personnes -->
                <ellipse cx="130" cy="222" rx="5" ry="8" fill="rgba(0,0,0,0.4)"/>
                <ellipse cx="260" cy="220" rx="5" ry="8" fill="rgba(0,0,0,0.35)"/>
              </svg>`,

            info_confluence: `
              <svg viewBox="0 0 390 260" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="sky_cf" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#1a3050"/>
                    <stop offset="100%" stop-color="#2a5080"/>
                  </linearGradient>
                  <linearGradient id="river" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#1e4a7a"/>
                    <stop offset="100%" stop-color="#0d2040"/>
                  </linearGradient>
                </defs>
                <rect width="390" height="260" fill="url(#sky_cf)"/>
                <!-- Rivières -->
                <path d="M0,190 Q130,175 195,200 Q260,225 390,205 L390,260 L0,260 Z" fill="url(#river)"/>
                <path d="M0,215 Q80,200 150,210 Q195,220 240,208 L240,260 L0,260 Z" fill="rgba(20,50,100,0.5)"/>
                <!-- Reflets sur l'eau -->
                <line x1="60" y1="220" x2="100" y2="218" stroke="rgba(100,180,255,0.2)" stroke-width="1.5"/>
                <line x1="200" y1="215" x2="260" y2="212" stroke="rgba(100,180,255,0.2)" stroke-width="1.5"/>
                <line x1="300" y1="218" x2="360" y2="216" stroke="rgba(100,180,255,0.18)" stroke-width="1.5"/>
                <!-- Musée des Confluences (forme architecturale déconstructiviste) -->
                <!-- Masse principale -->
                <polygon points="80,110 310,80 330,175 60,190" fill="#a8a0b0" opacity="0.95"/>
                <!-- Facettes brillantes -->
                <polygon points="80,110 180,75 200,110 90,140" fill="#c0b8c8" opacity="0.8"/>
                <polygon points="180,75 310,80 300,120 195,105" fill="#b0a8b8" opacity="0.85"/>
                <polygon points="90,140 200,110 210,160 85,175" fill="#a09898" opacity="0.9"/>
                <polygon points="200,110 300,120 310,165 210,160" fill="#988890" opacity="0.85"/>
                <!-- Partie en verre (cristal) -->
                <polygon points="150,80 250,65 260,100 145,108" fill="#d0e8f0" opacity="0.6"/>
                <polygon points="155,82 248,68 255,98 152,104" fill="rgba(200,230,255,0.3)"/>
                <!-- Reflets acier -->
                <line x1="80" y1="110" x2="200" y2="75" stroke="rgba(255,255,255,0.15)" stroke-width="2"/>
                <line x1="200" y1="75" x2="310" y2="80" stroke="rgba(255,255,255,0.1)" stroke-width="1.5"/>
                <!-- Nuages -->
                <ellipse cx="100" cy="55" rx="40" ry="15" fill="rgba(255,255,255,0.08)"/>
                <ellipse cx="300" cy="40" rx="50" ry="12" fill="rgba(255,255,255,0.06)"/>
                <!-- Reflet du musée dans l'eau -->
                <polygon points="100,205 290,195 295,230 95,235" fill="rgba(168,160,176,0.15)"/>
              </svg>`,

            info_saint_jean: `
              <svg viewBox="0 0 390 260" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="sky_sj" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#0f1a30"/>
                    <stop offset="100%" stop-color="#2a3a5a"/>
                  </linearGradient>
                </defs>
                <rect width="390" height="260" fill="url(#sky_sj)"/>
                <!-- Sol rue pavée -->
                <rect x="0" y="210" width="390" height="50" fill="#7a6a50"/>
                <!-- Immeubles contexte vieux-Lyon -->
                <rect x="0" y="100" width="85" height="160" fill="#c0a870" opacity="0.8"/>
                <rect x="305" y="115" width="85" height="145" fill="#b09860" opacity="0.8"/>
                <!-- Cathédrale Saint-Jean corps -->
                <rect x="100" y="100" width="190" height="155" fill="#c8b888" opacity="0.95"/>
                <!-- Rose des vents (grande rosace) -->
                <circle cx="195" cy="130" r="28" fill="#1a2a3a" stroke="#c8a850" stroke-width="3"/>
                <circle cx="195" cy="130" r="22" fill="rgba(255,200,80,0.08)" stroke="#b89040" stroke-width="1.5"/>
                <circle cx="195" cy="130" r="8" fill="rgba(255,200,80,0.2)"/>
                <!-- Rayons rosace -->
                <line x1="195" y1="103" x2="195" y2="157" stroke="#c8a850" stroke-width="1.5" opacity="0.6"/>
                <line x1="168" y1="116" x2="222" y2="144" stroke="#c8a850" stroke-width="1.5" opacity="0.6"/>
                <line x1="168" y1="144" x2="222" y2="116" stroke="#c8a850" stroke-width="1.5" opacity="0.6"/>
                <line x1="167" y1="130" x2="223" y2="130" stroke="#c8a850" stroke-width="1.5" opacity="0.6"/>
                <!-- Tours latérales -->
                <rect x="100" y="65" width="50" height="90" fill="#c0b080" opacity="0.95"/>
                <rect x="240" y="65" width="50" height="90" fill="#b8a870" opacity="0.9"/>
                <!-- Toits tours -->
                <polygon points="100,65 125,30 150,65" fill="#a09058"/>
                <polygon points="240,65 265,30 290,65" fill="#a09058"/>
                <!-- Croix tours -->
                <line x1="125" y1="30" x2="125" y2="12" stroke="#d0b870" stroke-width="2"/>
                <line x1="121" y1="20" x2="129" y2="20" stroke="#d0b870" stroke-width="2"/>
                <line x1="265" y1="30" x2="265" y2="12" stroke="#d0b870" stroke-width="2"/>
                <line x1="261" y1="20" x2="269" y2="20" stroke="#d0b870" stroke-width="2"/>
                <!-- Portail ogival -->
                <path d="M170,210 L170,160 Q195,140 220,160 L220,210 Z" fill="#1a2a3a"/>
                <!-- Lumières vitraux -->
                <rect x="115" y="120" width="20" height="35" rx="10" fill="rgba(255,150,50,0.3)"/>
                <rect x="255" y="120" width="20" height="35" rx="10" fill="rgba(100,150,255,0.3)"/>
                <!-- Horloge astronomique (discrète à gauche) -->
                <rect x="108" y="158" width="28" height="35" fill="#2a1a08" stroke="#c8a840" stroke-width="1"/>
                <circle cx="122" cy="168" r="9" fill="#1a3060" stroke="#c8a840" stroke-width="1"/>
                <circle cx="122" cy="168" r="6" fill="rgba(255,180,40,0.15)"/>
                <!-- Étoiles -->
                <circle cx="60" cy="35" r="1" fill="white" opacity="0.6"/>
                <circle cx="320" cy="28" r="1.2" fill="white" opacity="0.7"/>
                <circle cx="155" cy="20" r="0.8" fill="white" opacity="0.5"/>
              </svg>`,

            info_institut_lumiere: `
              <svg viewBox="0 0 390 260" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="sky_il" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#0a0a14"/>
                    <stop offset="100%" stop-color="#1a1a2a"/>
                  </linearGradient>
                  <radialGradient id="projector" cx="40%" cy="60%" r="50%">
                    <stop offset="0%" stop-color="rgba(255,240,180,0.4)"/>
                    <stop offset="100%" stop-color="transparent"/>
                  </radialGradient>
                </defs>
                <rect width="390" height="260" fill="url(#sky_il)"/>
                <!-- Halo projecteur -->
                <rect width="390" height="260" fill="url(#projector)" opacity="0.5"/>
                <!-- Jardin / sol -->
                <rect x="0" y="200" width="390" height="60" fill="#1a2410"/>
                <rect x="0" y="196" width="390" height="6" fill="#243010"/>
                <!-- Villa Lumière (bourgeoise fin XIXe) -->
                <rect x="60" y="90" width="270" height="160" fill="#d4c49a" opacity="0.95"/>
                <!-- Soubassement -->
                <rect x="60" y="180" width="270" height="20" fill="#c0b080"/>
                <!-- Toit mansardé -->
                <polygon points="60,90 195,40 330,90" fill="#8a6a40" opacity="0.95"/>
                <!-- Lucarnes dans le toit -->
                <rect x="130" y="65" width="22" height="22" rx="11" fill="rgba(255,200,100,0.4)" stroke="#a08040" stroke-width="1.5"/>
                <rect x="238" y="62" width="22" height="22" rx="11" fill="rgba(255,200,100,0.35)" stroke="#a08040" stroke-width="1.5"/>
                <!-- Faîtage -->
                <line x1="60" y1="90" x2="330" y2="90" stroke="#9a7a50" stroke-width="2"/>
                <!-- Volets et fenêtres -->
                <rect x="80" y="105" width="35" height="45" rx="3" fill="rgba(255,200,80,0.45)" stroke="#b09050" stroke-width="1.5"/>
                <line x1="97" y1="105" x2="97" y2="150" stroke="#b09050" stroke-width="1"/>
                <rect x="130" y="105" width="35" height="45" rx="3" fill="#1a1a2a" stroke="#b09050" stroke-width="1.5"/>
                <rect x="220" y="105" width="35" height="45" rx="3" fill="rgba(255,200,80,0.4)" stroke="#b09050" stroke-width="1.5"/>
                <line x1="237" y1="105" x2="237" y2="150" stroke="#b09050" stroke-width="1"/>
                <rect x="270" y="105" width="35" height="45" rx="3" fill="#1a1a2a" stroke="#b09050" stroke-width="1.5"/>
                <rect x="80" y="158" width="35" height="30" rx="3" fill="#1a1a2a" stroke="#b09050" stroke-width="1"/>
                <rect x="270" y="158" width="35" height="30" rx="3" fill="rgba(255,200,80,0.3)" stroke="#b09050" stroke-width="1"/>
                <!-- Porte d'entrée -->
                <rect x="173" y="165" width="44" height="55" rx="22" 22 fill="#1a1420" stroke="#b09050" stroke-width="2"/>
                <!-- Plaque cinématographe -->
                <rect x="155" y="155" width="20" height="8" rx="2" fill="#d4aa40" opacity="0.9"/>
                <!-- "Pellicule" décorative côtés -->
                <rect x="0" y="100" width="55" height="90" fill="#0a0a14"/>
                <rect x="5" y="108" width="8" height="6" rx="1" fill="#252525"/>
                <rect x="5" y="122" width="8" height="6" rx="1" fill="#252525"/>
                <rect x="5" y="136" width="8" height="6" rx="1" fill="#252525"/>
                <rect x="5" y="150" width="8" height="6" rx="1" fill="#252525"/>
                <rect x="5" y="164" width="8" height="6" rx="1" fill="#252525"/>
                <rect x="18" y="108" width="8" height="6" rx="1" fill="rgba(255,200,80,0.3)"/>
                <rect x="18" y="122" width="8" height="6" rx="1" fill="rgba(255,200,80,0.2)"/>
                <rect x="18" y="136" width="8" height="6" rx="1" fill="rgba(100,180,255,0.3)"/>
                <rect x="18" y="150" width="8" height="6" rx="1" fill="rgba(255,200,80,0.25)"/>
                <rect x="18" y="164" width="8" height="6" rx="1" fill="rgba(200,100,50,0.3)"/>
                <!-- Pellicule droite -->
                <rect x="335" y="100" width="55" height="90" fill="#0a0a14"/>
                <rect x="340" y="108" width="8" height="6" rx="1" fill="#252525"/>
                <rect x="340" y="122" width="8" height="6" rx="1" fill="#252525"/>
                <rect x="340" y="136" width="8" height="6" rx="1" fill="#252525"/>
                <rect x="340" y="150" width="8" height="6" rx="1" fill="#252525"/>
                <rect x="340" y="164" width="8" height="6" rx="1" fill="#252525"/>
                <rect x="353" y="108" width="8" height="6" rx="1" fill="rgba(100,180,255,0.3)"/>
                <rect x="353" y="122" width="8" height="6" rx="1" fill="rgba(255,200,80,0.25)"/>
                <rect x="353" y="136" width="8" height="6" rx="1" fill="rgba(200,100,50,0.3)"/>
                <rect x="353" y="150" width="8" height="6" rx="1" fill="rgba(255,200,80,0.2)"/>
                <rect x="353" y="164" width="8" height="6" rx="1" fill="rgba(100,255,100,0.2)"/>
              </svg>`,
        };

        // Fallback illustration générique
        function getFallbackIllustration(icon) {
            return `<svg viewBox="0 0 390 260" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="sky_fb" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#0d1a35"/>
                  <stop offset="100%" stop-color="#2a3a5a"/>
                </linearGradient>
              </defs>
              <rect width="390" height="260" fill="url(#sky_fb)"/>
              <text x="195" y="145" font-size="72" text-anchor="middle" dominant-baseline="middle" opacity="0.4">${icon}</text>
            </svg>`;
        }


                // ==================== CARTE MENTALE ====================

        // ── Données : positions des cartes sur la toile (0–1 normalisé) ──
        // Positions des cartes narratives sur la toile (0-1 normalisé)

