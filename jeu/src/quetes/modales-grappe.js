        // ════════════════════════════════════════════════════════
        // MODALES QUÊTE GRAPPE & BD
        // ════════════════════════════════════════════════════════

        let _currentGrappeQuestId = null;

        // ════════════════════════════════════════════════════════
        // JOURNAL DE QUÊTE & NOTIFICATIONS VOÛTE
        // ════════════════════════════════════════════════════════

        // Récupère toutes les quêtes actives ou disponibles, triées par grappe
        function _getActiveQuests() {
            const list = [];
            Object.entries(GRAPPE_QUESTS).forEach(([gid, grappe]) => {
                grappe.quete.etapes.forEach(etape => {
                    const status = _getEtapeStatus(gid, etape);
                    // Le journal n'affiche que les quêtes ACCEPTÉES (active)
                    if (status === 'active') {
                        list.push({ grappeId: gid, grappe, etape, status });
                    }
                });
            });
            return list;
        }

        function openQuestJournal() {
            const panel = document.getElementById('questJournalPanel');
            renderQuestJournal();
            // Verrou d'écran : les consoles restaient affichées par-dessus le journal.
            _hideAllNearbyConsoles('journal_quetes');
            panel.classList.add('show');
            _qjBornerHauteur();
            // Section 12 finie : la feuille de route consultée débloque la section 13.
            try { if (_tutoEtat.s12 === 'fini' && !_tutoEtat.feuilleVue) { _tutoEtat.feuilleVue = true; _tutoSauver(); } } catch (e) {}
            // Effacer la pastille notif sur le bouton journal (vu)
            _qjMarquerVues();
            document.getElementById('hudQjCount').style.display = 'none';
        }

        // La carte du journal s'arrête au-dessus de la longue-vue (jumelles), quel
        // que soit le nombre de quêtes : le reste défile dans le corps (.qj-body).
        function _qjBornerHauteur() {
            const card = document.querySelector('#questJournalPanel .qj-card');
            const lv = document.getElementById('viewToggleBtn');
            if (!card) return;
            card.style.maxHeight = '';
            if (!lv) return;
            const rl = lv.getBoundingClientRect(), rc = card.getBoundingClientRect();
            if (!rl.height || !rc.height) return;
            const max = Math.round(rl.top - rc.top - 12);
            if (max > 160) card.style.maxHeight = max + 'px';
        }
        function closeQuestJournal() {
            document.getElementById('questJournalPanel').classList.remove('show');
            _showNearbyConsoles('journal_quetes');
            _tutoFeuilleFermeeT = Date.now();
        }

        function handleQuestJournalBackdrop(e) {
            if (e.target.id === 'questJournalPanel') closeQuestJournal();
        }

        // Symbole de l'Explorium (bouton #btnMemorial), en tête des quêtes de médias.
        const _QJ_ICO_EXPLORIUM = '<svg width="12" height="12" viewBox="0 0 44 44" fill="none" aria-hidden="true" style="vertical-align:-2px;margin-right:5px;">'
            + '<g stroke="#38BDF8" stroke-width="3" stroke-linecap="round"><line x1="22" y1="22" x2="6" y2="22"/><line x1="22" y1="22" x2="38" y2="22"/>'
            + '<line x1="22" y1="22" x2="14" y2="8"/><line x1="22" y1="22" x2="14" y2="36"/></g>'
            + '<g fill="#38BDF8"><circle cx="6" cy="22" r="5"/><circle cx="38" cy="22" r="5"/><circle cx="14" cy="8" r="5"/><circle cx="14" cy="36" r="5"/><circle cx="22" cy="22" r="7"/></g></svg>';

        function renderQuestJournal() {
            const body = document.getElementById('qjBody');
            const subtitle = document.getElementById('qjSubtitle');
            const list = _getActiveQuests();

            if (list.length === 0 && !_finaleQuetesNb() && !_tutoQuetesNb()) {
                subtitle.textContent = 'Aucune quête en cours pour le moment';
                body.innerHTML = '<div class="qj-empty">📜<br><br>Approfondis tes cartes dans l\'Explorium pour débloquer de nouvelles quêtes.</div>';
                return;
            }

            const activeCount = list.filter(q => q.status === 'active').length;
            subtitle.textContent = TF('%1 quête(s) — %2 en cours', list.length, activeCount);

            body.innerHTML = '';
            // Quête suivie disparue (terminée) : plus rien de suivi.
            // Plus de sélection automatique : « ne plus suivre » est respecté.
            const activeList = list.filter(q => q.status === 'active');
            const currentSelected = window._selectedQuestKey;
            if (currentSelected && !(typeof _finaleCibleSuivie === 'function' && _finaleCibleSuivie())
                && !activeList.some(q => (q.grappeId + ':' + q.etape.id) === currentSelected)) {
                window._selectedQuestKey = null;
                updateQuestMarkers();
                try { updateQuestCompass(); } catch (e) {}
            }
            list.forEach(({ grappeId, grappe, etape, status }) => {
                const questKey = grappeId + ':' + etape.id;
                const isSelected = (window._selectedQuestKey === questKey) && status === 'active';
                const el = document.createElement('div');
                el.className = 'qj-quest' + (isSelected ? ' selected' : '');
                el.style.setProperty('--qj-color', grappe.color);
                const selectedBadge = isSelected ? '<span class="qj-selected-badge">▸ suivie</span>' : '';
                // Test 2 : objectif hors du périmètre du jour → marqué, jamais masqué
                const geoQ = etape.objectifGeo;
                const horsZone = geoQ && horsZoneDuJour(geoQ.lat, geoQ.lng)
                    ? '<span class="qj-hors-zone">' + T('hors zone du jour') + '</span>' : '';
                if (horsZone) el.classList.add('qj-quest--hors-zone');
                el.innerHTML = `
                    <div class="qj-quest-grappe">${grappeId !== 'tutoriel' ? _QJ_ICO_EXPLORIUM : ''}${grappe.title}${selectedBadge}</div>
                    <div class="qj-quest-title">${etapeTitreVisible(etape)}</div>
                    <div class="qj-quest-indice">${etape.indice}</div>
                    <div class="qj-quest-place">📍 ${T(etape.objectifGeo?.nom || 'Lieu à découvrir')}${horsZone}</div>
                    <div class="qj-quest-action"></div>
                `;
                const actions = el.querySelector('.qj-quest-action');
                if (status === 'available') {
                    const btn = document.createElement('button');
                    btn.className = 'qj-quest-btn primary';
                    btn.textContent = 'Accepter';
                    btn.onclick = (e) => {
                        e.stopPropagation();
                        _acceptQuestEtape(grappeId, etape.id);
                        renderQuestJournal();
                    };
                    actions.appendChild(btn);
                }
                if (status === 'active') {
                    let onSite = false;
                    if (playerPos && etape.objectifGeo) {
                        const dist = getDistance(playerPos.lat, playerPos.lng, etape.objectifGeo.lat, etape.objectifGeo.lng);
                        const radius = etape.objectifGeo.rayon || 80;
                        onSite = dist <= radius;
                    }
                    const btn = document.createElement('button');
                    btn.className = 'qj-quest-btn primary';
                    if (onSite) {
                        btn.textContent = 'Valider ✓';
                        btn.onclick = (e) => {
                            e.stopPropagation();
                            closeQuestJournal();
                            _completeQuestEtape(grappeId, etape.id);
                        };
                    } else {
                        btn.textContent = 'Va sur place';
                        btn.disabled = true;
                        btn.style.opacity = '0.55';
                        btn.style.cursor = 'not-allowed';
                    }
                    actions.appendChild(btn);
                }
                // Bouton "Suivre cette quête" si active et pas déjà sélectionnée
                if (status === 'active' && !isSelected) {
                    const followBtn = document.createElement('button');
                    followBtn.className = 'qj-quest-btn';
                    followBtn.textContent = '▸ Suivre';
                    followBtn.onclick = (e) => {
                        e.stopPropagation();
                        window._selectedQuestKey = questKey;
                        saveProgress();
                        updateQuestMarkers();
                        updateQuestCompass();
                        renderQuestJournal();
                    };
                    actions.appendChild(followBtn);
                }
                // « Ne plus suivre » : la quête reste active, pin et boussole s'éteignent.
                if (status === 'active' && isSelected) {
                    const unfollowBtn = document.createElement('button');
                    unfollowBtn.className = 'qj-quest-btn';
                    unfollowBtn.textContent = 'Ne plus suivre';
                    unfollowBtn.onclick = (e) => {
                        e.stopPropagation();
                        window._selectedQuestKey = null;
                        saveProgress();
                        updateQuestMarkers();
                        updateQuestCompass();
                        renderQuestJournal();
                    };
                    actions.appendChild(unfollowBtn);
                }
                // B3 (David, 19/10) : « Voir l'histoire ». David, 24/10 : ouvre directement
                // la planche de la grappe, zoomée sur le média de la quête (volet ouvert).
                // Absent tant que l'Explorium n'est pas découvert, et pour la grappe du
                // tutoriel (absente de l'Explorium).
                if (_exploriumAccessible() && v2GrappeVisible(grappeId)) {
                    const detailBtn = document.createElement('button');
                    detailBtn.className = 'qj-quest-btn';
                    detailBtn.textContent = T("Voir l'histoire");
                    detailBtn.onclick = (e) => {
                        e.stopPropagation();
                        closeQuestJournal();
                        v2SelectedGrappeId = grappeId;   // l'Explorium, s'il est ouvert ensuite, est sur cette grappe
                        ouvrirVerriere(grappeId, grappe.quete.etapes.indexOf(etape));
                    };
                    actions.appendChild(detailBtn);
                }

                body.appendChild(el);
            });
            _finaleQuetesRendre(body, subtitle, list.length, activeCount);   // scène finale du test Bellecour
            _tutoQuetesRendre(body, subtitle, list.length, activeCount);     // quêtes du tutoriel (sections 12 à 18)
        }

        // Set des étapes déjà notifiées (pour ne pas redéclencher la notif voûte)
        let _notifiedAvailable = new Set();

        // Clés des quêtes en cours (grappes, tutoriel, scène finale)
        function _qjClesEnCours() {
            const cles = _getActiveQuests().map(q => 'g:' + q.grappeId + ':' + q.etape.id);
            const fq = (_finale && _finale.quetes) || {};
            Object.keys(fq).forEach(k => { if (fq[k] !== 'completed') cles.push('f:' + k); });
            const tq = _tutoQuetes();
            Object.keys(tq).forEach(k => { if (tq[k].etat !== 'completed') cles.push('t:' + k); });
            return cles;
        }
        // Journal consulté : toutes les quêtes en cours deviennent « vues »
        function _qjMarquerVues() {
            const vues = new Set(qjQuetesVues || []);
            _qjClesEnCours().forEach(k => vues.add(k));
            qjQuetesVues = [...vues];
            try { saveProgress(); } catch (e) {}
        }

        // Met à jour la pastille du bouton journal et la notif voûte.
        // David, 19/10 : la pastille compte les quêtes NOUVELLES, jusqu'à ce que
        // le journal soit consulté (plus de pulsation hors première apparition).
        function updateQuestJournalBadge() {
            try { _mediasSansVoixObtenir(); } catch (e) { console.warn('[Médias] colorisation directe', e); }
            const list = _getActiveQuests();
            if (qjQuetesVues === null || document.getElementById('questJournalPanel')?.classList.contains('show')) _qjMarquerVues();
            const vues = new Set(qjQuetesVues);
            const count = _qjClesEnCours().filter(k => !vues.has(k)).length;
            const btn = document.getElementById('hudQuestJournal');
            const cnt = document.getElementById('hudQjCount');
            if (!btn || !cnt) return;
            btn.classList.remove('hidden');
            if (count > 0) {
                cnt.textContent = count;
                cnt.style.display = 'flex';
            } else {
                cnt.style.display = 'none';
            }
            // Détecter les nouvelles étapes "available" et déclencher la notif voûte
            list.forEach(q => {
                if (q.status === 'available') {
                    const key = q.grappeId + ':' + q.etape.id;
                    if (!_notifiedAvailable.has(key)) {
                        _notifiedAvailable.add(key);
                        showVaultNotification();
                    }
                }
            });
        }

