        // ════════════════════════════════════════════════════════
        // STRUCTURE DE QUÊTES PAR GRAPPE
        // Une grappe = une planche BD + une quête à plusieurs étapes
        // Chaque étape a ses propres prérequis (cartes à un niveau donné)
        // Étape résolue = une ou plusieurs cases de BD débloquées
        // ════════════════════════════════════════════════════════
        const GRAPPE_QUESTS = CONTENU.GRAPPE_QUESTS;

        // État des quêtes par étape : 'locked' | 'available' | 'active' | 'completed'
        // Stocké dans grappeQuestState[grappeId][etapeId] = état
        let grappeQuestState = {};
        // Cases BD débloquées : grappeBDUnlocked[grappeId] = Set des caseIds
        let grappeBDUnlocked = {};

        // Brief « ville du livre » (1er nov.) : les sept médias ont de nouveaux
        // identifiants (vdl_m1…vdl_m7). Ce qui était obtenu à l'étage 1 est repris :
        // l'ancien vdl_1a (la presse, rue Mercière) devient le média 2, l'ancien
        // vdl_1b (Saint-Jean) le média 1. Les étages suivants n'étaient pas jouables :
        // leurs anciens états sont simplement effacés.
        function _vdlMigrerMedias() {
            const G = 'ville_du_livre';
            const ETAPES = { vdl_1a: 'vdl_m2', vdl_1b: 'vdl_m1' };
            const CASES = { vdl_case1: 'vdl_m2', vdl_case2: 'vdl_m1' };
            const ancien = k => /^vdl_(1[abc]|2_|3_|case\d)/.test(k);
            const st = grappeQuestState[G];
            if (st) Object.keys(st).forEach(k => {
                if (!ancien(k)) return;
                if (ETAPES[k] && !st[ETAPES[k]]) st[ETAPES[k]] = st[k];
                delete st[k];
            });
            const bd = grappeBDUnlocked[G];
            if (Array.isArray(bd)) grappeBDUnlocked[G] = [...new Set(bd.map(c => CASES[c] || c).filter(c => !ancien(c)))];
            const vues = verriereVues[G];
            if (Array.isArray(vues)) verriereVues[G] = [...new Set(vues.map(v => {
                const [p, k] = v.indexOf(':') > 0 ? v.split(':') : ['', v];
                const n = ETAPES[k] || CASES[k] || k;
                return p ? p + ':' + n : n;
            }).filter(v => !ancien(v.split(':').pop())))];
            const sel = window._selectedQuestKey;
            if (typeof sel === 'string' && sel.startsWith(G + ':')) {
                const k = sel.slice(G.length + 1);
                if (ancien(k)) window._selectedQuestKey = ETAPES[k] ? G + ':' + ETAPES[k] : null;
            }
        }

        // ── Helpers quête ──
        // Lot 4.2 (playtest 2, David 18/10) : un média d'un étage ne peut être ni
        // accepté ni obtenu tant que l'étage précédent n'est pas entièrement obtenu,
        // quel que soit le chemin (fiche, journal, console sur place, Explorium).
        function _etapeEtageOuvert(grappeId, etape) {
            if (!etape || typeof verriereEtageOuvert !== 'function') return true;
            const cas = (etape.rewardCases || [])[0];
            const n = cas ? _verriereEtageDeCase(grappeId, cas) : -1;
            return n <= 0 || verriereEtageOuvert(grappeId, n);
        }

        // Titre d'un média (sa « première de couverture ») : caché tant que sa
        // quête n'est pas validée (David, 1er nov.) ; on lit « Média n » à la place.
        // Ne vaut que pour les grappes à planche déclarée (verriere) : les quêtes
        // du tutoriel gardent leur nom.
        function etapeTitreVisible(etape) {
            if (!etape) return '';
            for (const [gid, g] of Object.entries(GRAPPE_QUESTS)) {
                const idx = ((g.quete || {}).etapes || []).indexOf(etape);
                if (idx < 0) continue;
                if (!g.verriere || (grappeQuestState[gid] || {})[etape.id] === 'completed') return T(etape.titre || '');
                const cas = (etape.rewardCases || [])[0];
                const pan = (g.verriere.panneaux || []).find(p => p.caseId === cas);
                return TF('Média %1', (pan && pan.n) || idx + 1);
            }
            return T(etape.titre || '');
        }

        function _getEtapeStatus(grappeId, etape) {
            // Média en chantier (David, 1er nov.) : jamais de quête, jamais obtenu.
            if (etape && etape.chantier) return 'locked';
            if (!grappeQuestState[grappeId]) grappeQuestState[grappeId] = {};
            const stored = grappeQuestState[grappeId][etape.id];
            if (stored === 'completed') return 'completed';
            // Verrou d'étage (planche déclarée en étages) : ne dépend QUE de
            // l'étage précédent, jamais des cartes de l'étape. Lot 4.2 (playtest 2) :
            // testé avant 'active', une étape d'un étage fermé ne se valide pas.
            if (!_etapeEtageOuvert(grappeId, etape)) return 'locked';
            if (stored === 'active') return 'active';
            // Vérifier prérequis
            const allMet = etape.prerequis.every(req => {
                if (!collectedCards.includes(req.cardId)) return false;
                const cl = cardLevels[req.cardId];
                return cl && cl.level >= req.minLevel;
            });
            return allMet ? 'available' : 'locked';
        }

        // Médias sans quête de la Voix mémorielle (David, 23/10) : ils se colorisent
        // dès que leurs prérequis (cartes et niveaux) sont réunis, sans déplacement.
        // L'allumage se joue à la prochaine ouverture de la planche.
        function _mediasSansVoixObtenir() {
            let total = 0, obtenu = true;
            while (obtenu) {   // un étage achevé peut en ouvrir un autre
                obtenu = false;
                Object.entries(GRAPPE_QUESTS).forEach(([gid, g]) => {
                    if (typeof v2GrappeVisible === 'function' && !v2GrappeVisible(gid)) return;
                    ((g.quete || {}).etapes || []).forEach(e => {
                        if (e.voix || _getEtapeStatus(gid, e) !== 'available') return;
                        grappeQuestState[gid][e.id] = 'completed';
                        if (!grappeBDUnlocked[gid]) grappeBDUnlocked[gid] = [];
                        (e.rewardCases || []).forEach(c => { if (!grappeBDUnlocked[gid].includes(c)) grappeBDUnlocked[gid].push(c); });
                        journalEvenement('quest_completed', { grappe: gid, etape: e.id, auto: true });
                        Bruitages.jouer('recompense');
                        obtenu = true; total++;
                    });
                });
            }
            if (!total) return;
            saveProgress();
            if (typeof showVaultNotification === 'function') showVaultNotification();
        }

        function _getCardLevelDisplay(cardId) {
            if (!collectedCards.includes(cardId)) return { has: false, level: 0 };
            const cl = cardLevels[cardId];
            return { has: true, level: (cl?.level || 0) };
        }

        // Règle des quêtes (David, 16/10) : une seule quête « se rendre à une
        // adresse » (objectifGeo) active à la fois ; l'accepter met la précédente
        // de côté (elle redevient disponible) et la fait suivre (pin + boussole).
        // opts.surPlace : acceptation-validation immédiate par la console de
        // proximité, sans toucher à la quête en cours.
        function _acceptQuestEtape(grappeId, etapeId, opts) {
            opts = opts || {};
            const cible = ((GRAPPE_QUESTS[grappeId] || {}).quete || {}).etapes || [];
            if (!_etapeEtageOuvert(grappeId, cible.find(e => e.id === etapeId))) return;   // lot 4.2
            // Une étape déjà obtenue ne repasse jamais « en cours » (rappel tardif d'un
            // dialogue de la Voix, par exemple) ; une étape en chantier n'a pas de quête.
            if ((grappeQuestState[grappeId] || {})[etapeId] === 'completed') return;
            if ((cible.find(e => e.id === etapeId) || {}).chantier) return;
            const aUnPin = !!(cible.find(e => e.id === etapeId) || {}).objectifGeo;
            // David, 24/10 : les autres quêtes en cours ne sont plus mises de côté.
            // Elles restent toutes au journal ; seule la suivie a son pin et la boussole.
            if (!grappeQuestState[grappeId]) grappeQuestState[grappeId] = {};
            grappeQuestState[grappeId][etapeId] = 'active';
            // Acceptée par le joueur : il vient de la lire, elle ne compte pas
            // dans la pastille du journal (quêtes en cours non consultées).
            const _cleVue = 'g:' + grappeId + ':' + etapeId;
            if (Array.isArray(qjQuetesVues) && !qjQuetesVues.includes(_cleVue)) qjQuetesVues.push(_cleVue);
            if (!opts.surPlace && aUnPin) window._selectedQuestKey = grappeId + ':' + etapeId;
            journalEvenement('quest_started', { grappe: grappeId, etape: etapeId });
            saveProgress();
            renderGrappeQuestModal(grappeId);
            updateQuestMarkers();
            try { updateQuestCompass(); } catch (e) {}
            // Dialogue à l'acceptation de l'étape (éditeur, 11/12).
            const debut = dialoguesEvenement('etape_debut', { grappe: grappeId, etape: etapeId });
            if (debut.length) setTimeout(() => vnShow(debut), 300);
            if (opts.surPlace) return;
            showToast('🗺️ Quête acceptée — direction le terrain');
        }
        // Quête suivie = son pin sur la mappe et la boussole (une au plus).
        function _queteSuivie(gid, etapeId) { return window._selectedQuestKey === gid + ':' + etapeId; }

        function _completeQuestEtape(grappeId, etapeId) {
            const grappe = GRAPPE_QUESTS[grappeId];
            if (!grappe) return;
            const etape = grappe.quete.etapes.find(e => e.id === etapeId);
            if (etape && grappeQuestState[grappeId]?.[etapeId] !== 'completed'
                && !_etapeEtageOuvert(grappeId, etape)) return;   // lot 4.2 : étage fermé
            journalEvenement('quest_completed', { grappe: grappeId, etape: etapeId });
            Bruitages.jouer('recompense');
            if (!etape) return;
            if (!grappeQuestState[grappeId]) grappeQuestState[grappeId] = {};
            const dejaFaite = grappeQuestState[grappeId][etapeId] === 'completed';
            grappeQuestState[grappeId][etapeId] = 'completed';
            // Dialogue de réussite de l'étape (éditeur, 11/12), une seule fois.
            const fin = dejaFaite ? [] : dialoguesEvenement('etape_fin', { grappe: grappeId, etape: etapeId });
            if (fin.length) setTimeout(() => vnShow(fin), 400);

            // Validation du rendez-vous Bellecour → ouverture du parcours "Lyon, ville
            // du livre" : les POI du parcours deviennent visibles et collectables.
            if (etapeId === 't_bellecour' && !_villeDuLivreUnlocked) {
                _villeDuLivreUnlocked = true;
                if (typeof updatePOIVisibility === 'function') updatePOIVisibility();
                // Place Bellecour est sous les pieds du joueur : proposer la collecte
                // tout de suite, sans attendre qu'il bouge (GPS immobile, joystick lâché).
                setTimeout(() => { try { checkNearbyPOI(); } catch (_) {} }, 600);
                showToast('📖 Un parcours s\'ouvre : Lyon, ville du livre');
            }

            // Grappe du tutoriel : absente de l'Explorium (cf. v2GrappeVisible).
            // L'étape se valide sans pastille, sans planche, sans ouvrir l'Explorium.
            if (grappeId === 'tutoriel') {
                saveProgress();
                closeGrappeQuestModal();
                if (window._selectedQuestKey === (grappeId + ':' + etapeId)) window._selectedQuestKey = null;
                updateQuestMarkers();
                updateQuestCompass();
                return;
            }

            // Pastille "nouveau" : l'étape change d'état → notification Explorium
            if (typeof showVaultNotification === 'function') showVaultNotification();

            // Marquer les cases BD comme "à animer" (mais pas encore débloquées)
            // Elles seront débloquées à la fin de l'animation de déplacement
            const newCaseIds = etape.rewardCases || [];
            window._pendingBDReveal = {
                grappeId,
                caseIds: newCaseIds,
                triggeredAt: Date.now()
            };

            // Déclencher le déplacement de l'acteur principal (premier prérequis avec moveTo)
            // ou faute de mieux, déplacer le premier acteur prérequis vers une position d'arrivée
            let actorMoved = false;
            (etape.prerequis || []).forEach(req => {
                const cfg = MM_ACTORS[req.cardId];
                if (!cfg || actorArrivedSet.has(req.cardId)) return;
                // Trouver baseX/baseY de la carte
                let baseX = null, baseY = null;
                for (const geo of GEO_ZONES) {
                    const slot = geo.cards.find(c => c.id === req.cardId);
                    if (slot) { baseX = slot.x * mmW; baseY = slot.y * mmH; break; }
                }
                if (baseX === null) return;
                // Définir une destination — soit le moveTo configuré, soit un déplacement local
                let toX, toY;
                if (cfg.moveTo) {
                    toX = cfg.moveTo.x * mmW;
                    toY = cfg.moveTo.y * mmH - 28;
                } else {
                    // Pas de moveTo défini : petit déplacement local lié à l'objectif géo
                    // On place l'acteur à une position relative au baseX/baseY
                    const angle = (etape.id.charCodeAt(etape.id.length-1) % 8) * Math.PI / 4;
                    toX = baseX + Math.cos(angle) * 70;
                    toY = baseY + Math.sin(angle) * 50 - 18;
                }
                if (!activeActorMoves.some(m => m.cardId === req.cardId)) {
                    activeActorMoves.push({
                        cardId: req.cardId,
                        fromX: baseX + 14, fromY: baseY - 18,
                        toX, toY,
                        startT: Date.now(), duration: 4000, done: false,
                        onComplete: () => {
                            // Débloquer les cases BD à l'arrivée
                            if (!grappeBDUnlocked[grappeId]) grappeBDUnlocked[grappeId] = [];
                            newCaseIds.forEach(caseId => {
                                if (!grappeBDUnlocked[grappeId].includes(caseId)) {
                                    grappeBDUnlocked[grappeId].push(caseId);
                                }
                            });
                            saveProgress();
                            // Validation sur place → le média s'ouvre immédiatement, en
                            // plein écran. Le joueur est devant le lieu : c'est le meilleur
                            // moment de lecture, et c'est la récompense. Une seule fois.
                            setTimeout(() => {
                                const etapeIdx = grappe.quete.etapes.findIndex(e => e.id === etapeId);
                                // Explorium scellé : la planche en fait partie, elle attend.
                                if (!_hubExploriumLocked()) verriereOuvrirSurMedia(grappeId, etapeIdx >= 0 ? etapeIdx : 0);
                            }, 400);
                        }
                    });
                    actorMoved = true;
                }
            });

            // Si aucun acteur n'a pu être déplacé, débloquer immédiatement
            if (!actorMoved) {
                if (!grappeBDUnlocked[grappeId]) grappeBDUnlocked[grappeId] = [];
                newCaseIds.forEach(caseId => {
                    if (!grappeBDUnlocked[grappeId].includes(caseId)) {
                        grappeBDUnlocked[grappeId].push(caseId);
                    }
                });
                saveProgress();
                // Même règle que ci-dessus : le média s'ouvre sur place, une seule fois.
                setTimeout(() => {
                    const etapeIdx = grappe.quete.etapes.findIndex(e => e.id === etapeId);
                    // Explorium scellé : la planche en fait partie, elle attend.
                    if (!_hubExploriumLocked()) verriereOuvrirSurMedia(grappeId, etapeIdx >= 0 ? etapeIdx : 0);
                }, 400);
            } else {
                saveProgress();
            }

            // Fermer la modale grappe pour laisser place à l'animation sur la voûte
            closeGrappeQuestModal();
            // Retirer le pin de la quête complétée et nettoyer la sélection si c'était cette quête
            if (window._selectedQuestKey === (grappeId + ':' + etapeId)) {
                window._selectedQuestKey = null;
            }
            updateQuestMarkers();
            updateQuestCompass();
            // S'assurer que l'Explorium est ouvert pour voir la fresque s'y poser
            // Flag : suppression de la séquence cinématique des lumens pour ne pas qu'elle se déclenche
            // pendant que la fresque s'ouvre. Elle sera jouée à la fermeture de la fresque.
            // Lot 3 (A6) : seulement si la planche peut s'ouvrir. Explorium scellé,
            // aucune planche ne viendrait lever la suspension : les séquences de
            // cartes et de lumens restaient bloquées à chaque ouverture suivante.
            if (!_hubExploriumLocked()) window._v2SuppressLumenSequence = true;
            const v2Screen = document.getElementById('voutV2Screen');
            if (!v2Screen || !v2Screen.classList.contains('show')) {
                // Explorium scellé (hub du QG) : on ne l'ouvre pas de force.
                if (typeof openVoutV2 === 'function' && !_hubExploriumLocked()) openVoutV2();
            }
            // Explorium scellé : ne pas renvoyer le joueur vers un écran fermé
            // (le RDV Bellecour a déjà son propre toast d'ouverture du parcours).
            if (!_hubExploriumLocked()) showToast('✨ Étape accomplie — regarde ton Explorium');
        }


        // ── État ──
        let mindmapState = {
            unlockedSubstories: new Set(),
            whisperedSubstories: new Set(),
            metaUnlocked: false,
            unlockAnim: null,
        };

        // Rayon de révélation par carte (px) — s'agrandit avec le niveau
        const REVEAL_BASE_RADIUS = 50;

        let mmCanvas = null, mmCtx = null;
        let mmW = 0, mmH = 0;           // logical world size
        let mmViewW = 0, mmViewH = 0;   // visible canvas size
        let mmOffsetX = 0, mmOffsetY = 0; // pan offset (world coord of top-left)
        let mmScale = 1.0;          // zoom (1.0 – 3.0) — 1.0 = vue complète, dézoom bloqué
        let mmPinchStartDist = 0, mmPinchStartScale = 1.0;
        let mmIsPanning = false;
        let mmPanStartX = 0, mmPanStartY = 0, mmPanStartOX = 0, mmPanStartOY = 0;
        let mmAnimId = null;
        let mmTime = 0;
        let mmTouchStartX = 0, mmTouchStartY = 0;
        let mmLumenMode = false;
        let dustBlocked = false; // bloqué pendant palier narratif
        let mmBrushMode = false;
        let mmBrushPoints = [];
        let mmLastBrushX = 0, mmLastBrushY = 0;
        let autoLumens = [];          // [{x,y,r,born}] — lumens placés automatiquement
        let pendingAutoLumens = 0;    // lumens à animer à la prochaine ouverture
        let mmLastOpenTime = 0;       // timestamp dernière ouverture la voûte
        // Points d'intérêt cachés dans le noir
        const HIDDEN_POINTS = [
            { id: 'hp1', x: 0.50, y: 0.55, icon: '📜', title: 'Le Manuscrit de Tolède', text: 'En 1085, Tolède tombe aux mains des chrétiens. Les traducteurs y découvrent des milliers de manuscrits arabes — Aristote, Avicenne, al-Khwarizmi. L\'Europe redécouvre la science grecque via l\'islam.' },
            { id: 'hp2', x: 0.18, y: 0.72, icon: '🧭', title: 'Le Passage du Nord-Ouest', text: 'Pendant trois siècles, les explorateurs cherchent une route maritime vers l\'Asie par le nord. En cherchant, ils cartographient un continent entier.' },
            { id: 'hp3', x: 0.72, y: 0.48, icon: '🌐', title: 'La Route de la Soie', text: 'Pendant mille ans, des caravanes relient Chang\'an à Rome. Elles transportent la soie — mais aussi les mathématiques, la poudre à canon, le papier.' },
            { id: 'hp4', x: 0.34, y: 0.82, icon: '⚗️', title: 'L\'Alchimie de Tombouctou', text: 'Au XVe siècle, Tombouctou abrite 25 000 étudiants et 180 écoles coraniques. Ses bibliothèques contiennent des traités de mathématiques et d\'astronomie inconnus en Europe.' },
            { id: 'hp5', x: 0.86, y: 0.22, icon: '🏯', title: 'L\'Imprimerie en Chine', text: 'Bi Sheng invente les caractères mobiles en argile vers 1040 — quatre siècles avant Gutenberg. La technique se perd, puis se réinvente indépendamment en Europe.' },
            { id: 'hp6', x: 0.08, y: 0.45, icon: '🔭', title: 'Observatoire de Chichén Itzá', text: 'Les astronomes mayas calculent le cycle de Vénus avec une précision de 14 secondes par an. Sans télescope. Sans algèbre. Avec du temps et de l\'observation.' },
        ];
        let revealedPoints = new Set(); // IDs des points révélés
        let placedLumens = []; // [{x, y}] ou [{points: [{x,y},...]}] pour traînées


        // ── Lumens automatiques ──────────────────────────────────────────
        let mmLumenSeq = null; // séquence en cours {lumens:[], idx, locked}

        function gainAutoLumen() {
            pendingAutoLumens++;
            saveProgress();
            // Sync immédiate vers Explorium : un lumen V1 → un lumen V2 en queue pending
            if (typeof v2SyncLumensFromV1 === 'function') {
                v2SyncLumensFromV1();
            }
            if (typeof v2RefreshIfOpen === 'function') {
                v2RefreshIfOpen();
            }
            // Pastille "nouveau" sur les boutons Explorium (action-bar, collections, journal)
            if (typeof showVaultNotification === 'function') {
                showVaultNotification();
            }
        }

        // Appelé à l'ouverture — place les positions puis lance la séquence animée
        function placeAutoLumens() {
            if (pendingAutoLumens <= 0) return;
            const count = pendingAutoLumens;
            pendingAutoLumens = 0;

            // Calculer toutes les positions d'abord
            const newLumens = [];
            for (let n = 0; n < count; n++) {
                const pos = findBestLumenPosition(newLumens);
                if (pos) newLumens.push({ x: pos.x, y: pos.y, r: 70, born: null, alpha: 0 });
            }
            if (!newLumens.length) return;

            // Lancer la séquence
            mmLumenSeq = { lumens: newLumens, idx: 0, locked: true };
            playNextLumenInSequence();
        }

        function playNextLumenInSequence() {
            if (!mmLumenSeq) return;
            const seq = mmLumenSeq;
            if (seq.idx >= seq.lumens.length) {
                // Séquence terminée
                seq.locked = false;
                hideLumenSequenceUI();
                saveProgress();
                return;
            }

            const l = seq.lumens[seq.idx];
            const total = seq.lumens.length;
            const current = seq.idx + 1;

            // Afficher indicateur "N/total"
            showLumenSequenceUI(current, total);

            // Centrer la vue sur ce lumen (animation douce)
            const targetX = l.x * mmW - mmViewW * 0.5;
            const targetY = l.y * mmH - mmViewH * 0.5;
            const clampX  = Math.max(0, Math.min(mmW - mmViewW, targetX));
            const clampY  = Math.max(0, Math.min(mmH - mmViewH, targetY));

            animatePanTo(clampX, clampY, 700, () => {
                // Pan terminé → marquer le lumen comme né → il s'anime
                l.born = Date.now();
                autoLumens.push(l);
                seq.idx++;

                // Attendre la fin de l'animation d'apparition (1.5s) + pause (0.8s)
                setTimeout(() => playNextLumenInSequence(), 2400);
            });
        }

        // Animation de pan fluide vers (tx, ty) en `duration` ms
        function animatePanTo(tx, ty, duration, onDone) {
            const startX = mmOffsetX, startY = mmOffsetY;
            const startT = performance.now();
            function step(now) {
                const t = Math.min(1, (now - startT) / duration);
                const ease = t < 0.5 ? 2*t*t : -1+(4-2*t)*t; // ease-in-out
                mmOffsetX = startX + (tx - startX) * ease;
                mmOffsetY = startY + (ty - startY) * ease;
                if (t < 1) { requestAnimationFrame(step); }
                else { mmOffsetX = tx; mmOffsetY = ty; if (onDone) onDone(); }
            }
            requestAnimationFrame(step);
        }

        function showLumenSequenceUI(current, total) {
            let el = document.getElementById('lumenSeqIndicator');
            if (!el) {
                el = document.createElement('div');
                el.id = 'lumenSeqIndicator';
                el.style.cssText = 'position:absolute;bottom:70px;left:50%;transform:translateX(-50%);' +
                    'background:rgba(10,8,20,0.85);border:1px solid rgba(255,200,80,0.4);' +
                    'color:rgba(255,200,80,0.9);padding:6px 18px;border-radius:20px;' +
                    'font-size:12px;font-weight:700;letter-spacing:1px;pointer-events:none;z-index:20;' +
                    'transition:opacity 0.3s;';
                document.getElementById('mindmapScreen').appendChild(el);
            }
            el.textContent = '🕯️ ' + current + ' / ' + total;
            el.style.opacity = '1';
        }

        function hideLumenSequenceUI() {
            const el = document.getElementById('lumenSeqIndicator');
            if (el) { el.style.opacity = '0'; setTimeout(() => el.remove(), 400); }
        }

        function findBestLumenPosition(alreadyPlaced) {
            // Construire la liste de toutes les sources lumineuses existantes
            const sources = [];
            GEO_ZONES.forEach(geo => geo.cards.forEach(slot => {
                if (!collectedCards.includes(slot.id)) return;
                sources.push({ x: slot.x, y: slot.y, r: 50 / Math.max(mmW, 1) });
            }));
            autoLumens.forEach(l => sources.push({ x: l.x, y: l.y, r: 70 / Math.max(mmW, 1) }));
            (alreadyPlaced || []).forEach(l => sources.push({ x: l.x, y: l.y, r: 70 / Math.max(mmW, 1) }));
            placedLumens.forEach(l => {
                if (l.points) l.points.forEach(pt => sources.push({ x: pt.x, y: pt.y, r: 50 / Math.max(mmW, 1) }));
                else sources.push({ x: l.x, y: l.y, r: 70 / Math.max(mmW, 1) });
            });

            // Grille de candidats couvrant toute la carte [0,1]×[0,1]
            const candidates = [];
            const gridStep = 0.1;
            for (let gx = gridStep * 0.5; gx <= 1.0; gx += gridStep) {
                for (let gy = gridStep * 0.5; gy <= 1.0; gy += gridStep) {
                    // Distance minimale aux sources existantes
                    let minDist = Infinity;
                    sources.forEach(s => {
                        const d = Math.hypot(gx - s.x, gy - s.y) - s.r;
                        if (d < minDist) minDist = d;
                    });
                    // Garder les positions qui ne sont pas déjà bien éclairées
                    if (minDist > 0.02) candidates.push({ x: gx, y: gy, score: minDist });
                }
            }

            if (!candidates.length) return { x: 0.5, y: 0.5 };
            // Retourner la position la plus éloignée de toute source (zone la plus sombre)
            candidates.sort((a, b) => b.score - a.score);
            const best = candidates[0];
            return { x: best.x, y: best.y };
        }

        // ── Dessiner les auto-lumens (appelé dans drawMindmap) ──
        function drawAutoLumens(lctx) {
            // Passe dans le masque de lumière — alpha TOUJOURS 1 pour percer le voile complètement
            const now = Date.now();
            autoLumens.forEach(l => {
                if (!l.born) return;
                const age = (now - l.born) / 1000;
                const appear = Math.min(1, age / 1.5);
                if (appear <= 0) return;
                const r = l.r * appear; // grossit progressivement à l'apparition
                const sx = l.x * mmW, sy = l.y * mmH;
                const grd = lctx.createRadialGradient(sx, sy, 0, sx, sy, r);
                grd.addColorStop(0, 'rgba(255,255,255,1)');
                grd.addColorStop(1, 'rgba(255,255,255,1)');
                lctx.fillStyle = grd;
                lctx.beginPath();
                lctx.arc(sx, sy, r, 0, Math.PI * 2);
                lctx.fill();
            });
        }

        // ── Transition d'entrée / de sortie de l'Explorium (David, 24/10) ──
        // Entrée (~0,9 s) : la vue se floute et se désature, un voile violet monte
        // avec la poussière, le symbole pulse une fois ; l'Explorium s'ouvre au
        // plus fort du voile, qui se retire. Sortie (~0,5 s) : le voile se dissipe,
        // la netteté revient. Un toucher passe ; mouvement réduit : rien.
        // La première entrée (section 17, accidentelle) garde sa propre scène.
        let _exploTransition = null;
        let _exploGen = 0;   // une transition plus récente l'emporte sur la fin d'une ancienne
        function _exploVoile() {
            let v = document.getElementById('exploTransition');
            if (v) return v;
            v = document.createElement('div');
            v.id = 'exploTransition';
            v.innerHTML = '<div class="explo-trans-poussiere"></div>'
                + '<svg class="explo-trans-symbole" viewBox="0 0 44 44" aria-hidden="true">'
                + '<g stroke="#c4b5fd" stroke-width="3" stroke-linecap="round"><line x1="22" y1="22" x2="6" y2="22"/><line x1="22" y1="22" x2="38" y2="22"/>'
                + '<line x1="22" y1="22" x2="14" y2="8"/><line x1="22" y1="22" x2="14" y2="36"/></g>'
                + '<g fill="#c4b5fd"><circle cx="6" cy="22" r="5"/><circle cx="38" cy="22" r="5"/><circle cx="14" cy="8" r="5"/><circle cx="14" cy="36" r="5"/><circle cx="22" cy="22" r="7"/></g></svg>';
            const p = v.firstChild;
            for (let i = 0; i < 26; i++) {
                const g = document.createElement('i');
                g.style.left = (Math.random() * 100).toFixed(1) + '%';
                g.style.top = (35 + Math.random() * 70).toFixed(1) + '%';
                g.style.animationDelay = (Math.random() * 0.5).toFixed(2) + 's';
                g.style.setProperty('--t', (0.6 + Math.random() * 1.2).toFixed(2));
                p.appendChild(g);
            }
            v.addEventListener('click', () => { if (_exploTransition) _exploTransition.passer(); });
            (document.getElementById('mainApp') || document.body).appendChild(v);
            return v;
        }
        function _exploMouvementReduit() {
            return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
        }
        function _exploTransitionEntree(ouvrir) {
            if (_exploTransition) _exploTransition.passer();
            if (_exploMouvementReduit() || typeof Element.prototype.animate !== 'function') { ouvrir(); return; }
            const v = _exploVoile();
            const sym = v.querySelector('.explo-trans-symbole');
            const gen = ++_exploGen;
            v.classList.remove('sortie');
            v.classList.add('actif');
            let ouvert = false, fini = false;
            const anims = [];
            const ouvrirUneFois = () => { if (!ouvert) { ouvert = true; try { ouvrir(); } catch (e) { console.warn('[Explorium] transition', e); } } };
            const terminer = () => {
                if (fini) return; fini = true; anims.forEach(a => a.cancel());
                if (gen === _exploGen) { v.classList.remove('actif'); _exploTransition = null; }
            };
            const monte = v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-in', fill: 'forwards' });
            anims.push(monte, sym.animate([
                { opacity: 0, transform: 'scale(0.7)' },
                { opacity: 1, transform: 'scale(1.05)' },
                { opacity: 0, transform: 'scale(1.25)' },
            ], { duration: 900, easing: 'ease-in-out', fill: 'forwards' }));
            monte.onfinish = () => {
                ouvrirUneFois();
                const retire = v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-out', fill: 'forwards' });
                anims.push(retire);
                retire.onfinish = terminer;
            };
            _exploTransition = {
                passer: () => {
                    ouvrirUneFois();
                    if (fini) return;
                    const o = parseFloat(getComputedStyle(v).opacity) || 0;
                    anims.forEach(a => a.cancel());
                    const vite = v.animate([{ opacity: o }, { opacity: 0 }], { duration: 150, fill: 'forwards' });
                    anims.push(vite);
                    vite.onfinish = terminer;
                },
            };
        }
        function _exploTransitionSortie() {
            if (_exploTransition) _exploTransition.passer();
            if (_exploMouvementReduit() || typeof Element.prototype.animate !== 'function') return;
            const v = _exploVoile();
            const gen = ++_exploGen;
            v.classList.add('actif', 'sortie');
            let fini = false;
            const a = v.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 500, easing: 'ease-out', fill: 'forwards' });
            const terminer = () => {
                if (fini) return; fini = true; a.cancel();
                if (gen === _exploGen) { v.classList.remove('actif', 'sortie'); _exploTransition = null; }
            };
            a.onfinish = terminer;
            _exploTransition = { passer: terminer };
        }

        // apres : appelée une fois l'Explorium ouvert (après la transition)
        function openMindmap(apres) {
            // Correctifs playtest (lot 1.1) : avant la section 17, le tap ne fait
            // rien (le cadenas suffit). L'ancienne fiche « Explorium scellé » et
            // son « Aller au QG » ne s'ouvrent plus.
            if (!_exploriumAccessible()) return;
            // Redirection vers Explorium (l'ancienne Voûte est désactivée)
            clearVaultNotification();
            _hideAllNearbyConsoles('explorium');
            _obOnOpenMindmap();
            refreshMindmapState();
            if (typeof openVoutV2 === 'function') {
                // David, 24/10 : on « part » dans l'Explorium (transition de concentration)
                _exploTransitionEntree(() => { openVoutV2(); if (typeof apres === 'function') apres(); });
                return;
            }
            // Fallback ancien comportement si Explorium pas dispo (ne devrait pas arriver)
            mmScale = 1.0;
            renderGrappeBar();
            document.getElementById('mindmapScreen').classList.add('show');
            requestAnimationFrame(() => {
                initMindmapCanvas();
                updateLumenBtn();
                setTimeout(() => {
                    if (pendingGrappeLumens.length > 0) {
                        playGrappeLumenSequence();
                    } else {
                        placeAutoLumens();
                    }
                }, 400);
            });
        }

        function closeMindmap() {
            // Si Explorium est ouvert, le fermer
            const v2 = document.getElementById('voutV2Screen');
            if (v2 && v2.classList.contains('show')) {
                if (typeof closeVoutV2 === 'function') closeVoutV2();
                _showNearbyConsoles('explorium');
                return;
            }
            _showNearbyConsoles('explorium');
            document.getElementById('mindmapScreen').classList.remove('show');
            if (mmAnimId) { cancelAnimationFrame(mmAnimId); mmAnimId = null; }
            closeFragmentPanel();
        }

        function refreshMindmapState() {
            MINDMAP_ZONES.forEach(zone => {
                if (zone.isMeta) return;
                const allCollected = zone.requiredCards.every(cid => collectedCards.includes(cid));
                if (allCollected) {
                    const isNew = !mindmapState.unlockedSubstories.has(zone.id);
                    mindmapState.unlockedSubstories.add(zone.id);
                    mindmapState.whisperedSubstories.delete(zone.id);
                    if (isNew && mmCanvas) triggerUnlockAnim(zone);
                } else if (!mindmapState.unlockedSubstories.has(zone.id)) {
                    // Whisper dès que le nœud central est collecté (ou toute carte si pas de nodeCard)
                    const nodeCollected = zone.nodeCard
                        ? collectedCards.includes(zone.nodeCard)
                        : zone.requiredCards.some(cid => collectedCards.includes(cid));
                    if (nodeCollected)
                        mindmapState.whisperedSubstories.add(zone.id);
                }
            });
            const subZones = MINDMAP_ZONES.filter(z => !z.isMeta);
            const done = subZones.filter(z => mindmapState.unlockedSubstories.has(z.id)).length;
            document.getElementById('mindmapProgressText').textContent = done + ' / ' + subZones.length;
            if (done === subZones.length && subZones.length > 0 && !mindmapState.metaUnlocked) {
                mindmapState.metaUnlocked = true;
                awardXP(100, 'Histoire complète débloquée !');
            }
            renderGrappeBar();
        }

        // ── Barre des grappes ──
