        // ══════════════════════════════════════════════════════════════
        // TEST BELLECOUR — SCÈNE FINALE (section 24 du PDF)
        // ══════════════════════════════════════════════════════════════
        // 1 h après t0 (hors code équipe, filtré par _accesVerifierEcheances),
        // Canelle et David apparaissent à quelques mètres du joueur sur la mappe,
        // puis disent leurs deux répliques dans le visual novel. Le PDF : « Clic
        // sur Canelle et David génère les quêtes » → les quêtes naissent au tap
        // sur l'un des deux PNJ, pas à la fin du dialogue ; les PNJ pulsent
        // jusque-là. Toucher les PNJ ensuite rejoue simplement le dialogue.
        //
        // Les deux quêtes vivent hors de GRAPPE_QUESTS (ni carte, ni lieu à
        // valider) : renderQuestJournal et updateQuestJournalBadge les ajoutent
        // à la liste. État dans sa propre clé (PNJ, dialogue vu, quêtes) : un
        // rechargement remet PNJ et quêtes sans rejouer la scène (le drapeau
        // finaleDeclenchee d'explore_acces empêche un second déclenchement).
        const FINALE_KEY = 'explore_finale';
        // Visuel commun des deux PNJ (David à gauche, Canelle à droite, fond noir).
        // Sur la mappe, chaque médaillon en montre un recadrage (FINALE_PNJ_CADRAGE :
        // taille et position du fond, pour un médaillon de 46 px) ; dans le visual
        // novel, l'image entière en buste rond. Image absente ou illisible :
        // silhouette générique en SVG.
        const FINALE_PNJ_IMG = './main/img/PNJs/DavidEtCanelle.webp';
        const FINALE_PNJ_CADRAGE = {
            david:   { taille: '111px 83px', pos: '-13px -12px' },
            canelle: { taille: '111px 83px', pos: '-46px -14px' },
        };
        const FINALE_LOCUTEUR = 'Canelle et David';
        const FINALE_COULEUR  = '#2dd4bf';
        // Répliques recopiées du PDF (le saut de ligne de la première est rendu par <br>).
        const FINALE_REPLIQUES = [
            { speaker: FINALE_LOCUTEUR, html: 'Chers testeurs, votre session touche à sa fin. Sa fin ? Non, pas vraiment, mais pour l’instant, nous vous attendons à l’adresse communiquée sur votre feuille de route papier !<br>En chemin ou juste après, vous pourrez nous donner vos retours !' },
            { speaker: FINALE_LOCUTEUR, line: 'Eeeeet on vous attend avec impatience pour l’after, pour rigoler et discuter tous ensemble ! À très vite ! (Les premiers arrivés ont un p’tit badge)' },
        ];
        const FINALE_QUETES = [
            { id: 'posttest_form', titre: 'Remplir le Google Form',
              ambiance: 'Aide les développeurs d’ExpLore à faire de ton expérience une pierre à l’édifice de ce jeu !' },
            { id: 'after', titre: 'Se rendre à l’after',
              ambiance: 'Viens partager un bon moment avec nous, hâte de vraiment pouvoir te rencontrer.',
              // Point de rendez-vous (15/11) : parvis, devant la façade ouest.
              objectifGeo: { lat: 45.7607, lng: 4.8265, nom: 'Parvis de la cathédrale Saint-Jean, place Saint-Jean' } },
        ];
        // Quête « after » suivie : pin sur la mappe et boussole, comme une étape de grappe.
        const FINALE_CLE_SUIVIE = 'finale:after';
        function _finaleCibleSuivie() {
            if (window._selectedQuestKey !== FINALE_CLE_SUIVIE) return null;
            if (!_finale || !_finale.quetes || _finale.quetes.after !== 'active') return null;
            const q = FINALE_QUETES.find(x => x.id === 'after');
            return { grappeId: 'finale', grappe: { color: FINALE_COULEUR }, etape: q, titre: T(q.titre) };
        }
        // Locuteur : buste rond tiré du visuel commun, posé seulement s'il se charge
        // (sinon locuteur sobre, sans buste — cf. _finaleVisuel).
        VN_SPEAKERS[FINALE_LOCUTEUR] = { color: '#5eead4', bg: 'rgba(45,212,191,0.15)', border: 'rgba(45,212,191,0.5)' };
        let _finaleVisuelOk = null;    // null : pas encore testé ; true / false ensuite
        function _finaleVisuel(suite) {
            if (_finaleVisuelOk !== null) { suite(_finaleVisuelOk); return; }
            const img = new Image();
            img.onload  = () => { _finaleVisuelOk = true; VN_SPEAKERS[FINALE_LOCUTEUR].img = FINALE_PNJ_IMG; suite(true); };
            img.onerror = () => { _finaleVisuelOk = false; console.warn('[finale] visuel des PNJ absent → silhouettes'); suite(false); };
            img.src = FINALE_PNJ_IMG;
        }

        let _finale = null;            // { pnj: [{ id, nom, lat, lng }], dialogueVu, quetes: { id: 'active'|'completed' } }
        let _finaleMarqueurs = [];

        function _finaleLire() {
            try { _finale = JSON.parse(localStorage.getItem(FINALE_KEY) || 'null'); } catch (e) { _finale = null; }
            return _finale;
        }
        function _finaleEcrire() {
            try { localStorage.setItem(FINALE_KEY, JSON.stringify(_finale)); } catch (e) {}
        }
        _finaleLire();

        // Nombre de quêtes de la scène finale (enCours : sans celles accomplies).
        function _finaleQuetesNb(enCours) {
            const q = (_finale && _finale.quetes) || {};
            return Object.keys(q).filter(k => !enCours || q[k] !== 'completed').length;
        }

        // Peut-on lancer la scène maintenant ? Non si la mappe n'est pas prête ou
        // si quelque chose occupe l'écran : le minuteur retentera 30 s plus tard.
        function _finaleBloquee() {
            if (typeof map === 'undefined' || !map || !_progressLoaded) return 'mappe';
            const montre = id => { const el = document.getElementById(id); return !!(el && el.classList.contains('show')); };
            if (montre('vnOverlay') || montre('codeAccesOverlay') || montre('langSelectOverlay')) return 'dialogue';
            // Cinématique d'intro (deux variantes) : masquée par la classe hidden.
            if (['introBDCinematic', 'intro2Overlay'].some(id => {
                const el = document.getElementById(id); return !!(el && !el.classList.contains('hidden'));
            })) return 'intro';
            if (document.getElementById('obHighlightOverlay')) return 'tutoriel';
            if (typeof _isAnyScreenOpen === 'function' && _isAnyScreenOpen()) return 'ecran';
            return null;
        }

        // Appelée par le minuteur du code d'accès : true si la scène part.
        function declencherSceneFinaleTest() {
            const raison = _finaleBloquee();
            if (raison) {
                console.log('[finale] reportée :', raison);
                // Mappe pas encore chargée (ouverture de l'app) : on n'attend pas les 30 s du minuteur.
                if (raison === 'mappe') setTimeout(_accesVerifierEcheances, 2000);
                return false;
            }
            jouerSceneFinaleTest();
            return true;
        }

        // La scène elle-même (aussi appelée par le menu test, sans condition de t0).
        function jouerSceneFinaleTest() {
            const tp = document.getElementById('testPanel');
            if (tp) tp.style.display = 'none';   // panneau de dev : jamais bloquant
            _finaleLire();
            if (!_finale) _finale = { quetes: {} };
            _finale.pnj = _finalePositions();
            _finale.dialogueVu = false;
            _finaleEcrire();
            if (typeof journalLog === 'function') journalLog('final_scene_shown', {});
            _finalePlacerPnj();
            try { map.easeTo({ center: [playerPos.lng, playerPos.lat], duration: 800 }); } catch (e) {}
            // Un instant pour voir les PNJ arriver avant que le dialogue ne voile la mappe.
            setTimeout(() => _finaleDialogue(), 1300);
        }

        // Deux points de part et d'autre du joueur, un peu au-dessus de lui à
        // l'écran (décalage en pixels, donc lisible quel que soit le zoom),
        // ramenés à 20 m au plus pour rester « à quelques mètres ».
        function _finalePositions() {
            const p = { lat: playerPos.lat, lng: playerPos.lng };
            const pos = (dx, dy) => {
                let ll = null;
                try {
                    const c = map.project([p.lng, p.lat]);
                    ll = map.unproject([c.x + dx, c.y + dy]);
                } catch (e) {}
                if (!ll) ll = { lat: p.lat + dy * -0.000004, lng: p.lng + dx * 0.000006 };
                const d = getDistance(p.lat, p.lng, ll.lat, ll.lng);
                const k = d > 20 ? 20 / d : 1;
                return { lat: p.lat + (ll.lat - p.lat) * k, lng: p.lng + (ll.lng - p.lng) * k };
            };
            return [
                Object.assign({ id: 'canelle', nom: 'Canelle' }, pos(-62, -38)),
                Object.assign({ id: 'david',   nom: 'David'   }, pos( 62, -38)),
            ];
        }

        function _finaleStyle() {
            if (document.getElementById('finalePnjStyle')) return;
            const st = document.createElement('style');
            st.id = 'finalePnjStyle';
            st.textContent = '.finale-pnj{display:flex;flex-direction:column;align-items:center;cursor:pointer;'
                + '-webkit-tap-highlight-color:transparent;}'
                + '.finale-pnj-corps{width:46px;height:46px;border-radius:50%;overflow:hidden;background:#123b38;'
                + 'border:3px solid ' + FINALE_COULEUR + ';box-shadow:0 3px 10px rgba(0,0,0,0.35);'
                + 'display:flex;align-items:flex-end;justify-content:center;}'
                + '.finale-pnj-corps svg{width:100%;height:100%;display:block;}'
                + '.finale-pnj-nom{margin-top:3px;padding:1px 8px;border-radius:9px;background:rgba(15,12,28,0.85);'
                + 'color:#fff;font-size:11px;font-weight:700;white-space:nowrap;}';
            document.head.appendChild(st);
        }

        // Silhouette générique (tête + buste), en attendant les visuels.
        function _finaleSilhouette(id) {
            const teinte = id === 'canelle' ? '#99f6e4' : '#5eead4';
            return '<svg viewBox="0 0 46 46" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
                + '<circle cx="23" cy="17" r="8" fill="' + teinte + '"/>'
                + '<path d="M7 46c0-10 7-17 16-17s16 7 16 17z" fill="' + teinte + '"/></svg>';
        }

        function _finaleRetirerPnj() {
            _finaleMarqueurs.forEach(m => { try { m.remove(); } catch (e) {} });
            _finaleMarqueurs = [];
        }

        function _finalePlacerPnj() {
            _finaleRetirerPnj();
            if (!map || !_finale || !Array.isArray(_finale.pnj)) return;
            _finaleStyle();
            const aGenerer = !_finaleQuetesNb();
            _finale.pnj.forEach(n => {
                const el = document.createElement('div');
                el.className = 'finale-pnj';
                el.dataset.pnj = n.id;
                const corps = document.createElement('div');
                corps.className = 'finale-pnj-corps';
                corps.innerHTML = _finaleSilhouette(n.id);
                _finaleVisuel(ok => {
                    const c = FINALE_PNJ_CADRAGE[n.id];
                    if (!ok || !c) return;
                    corps.innerHTML = '';
                    corps.style.background = '#000 url("' + FINALE_PNJ_IMG + '") no-repeat';
                    corps.style.backgroundSize = c.taille;
                    corps.style.backgroundPosition = c.pos;
                });
                const nom = document.createElement('div');
                nom.className = 'finale-pnj-nom';
                nom.textContent = n.nom;
                el.appendChild(corps);
                el.appendChild(nom);
                el.addEventListener('click', e => { e.stopPropagation(); _finaleToucherPnj(); });
                // Quêtes pas encore générées : on invite au tap.
                if (aGenerer) uiPulser(corps, { garder: true });
                const m = new maplibregl.Marker({ element: el, anchor: 'bottom' })
                    .setLngLat([n.lng, n.lat]).addTo(map);
                try { m.getElement().style.zIndex = '3'; } catch (e) {}
                _finaleMarqueurs.push(m);
            });
        }

        function _finaleDialogue(suite) {
            _finaleVisuel(() => vnShow(FINALE_REPLIQUES, () => {
                if (_finale && !_finale.dialogueVu) { _finale.dialogueVu = true; _finaleEcrire(); }
                if (suite) suite();
            }));
        }

        function _finaleToucherPnj() {
            if (document.getElementById('vnOverlay').classList.contains('show')) return;
            if (_finaleQuetesNb()) { _finaleDialogue(); return; }
            // Dialogue interrompu (app fermée) : on le joue avant de donner les quêtes.
            if (_finale && !_finale.dialogueVu) _finaleDialogue(_finaleGenererQuetes);
            else _finaleGenererQuetes();
        }

        function _finaleGenererQuetes() {
            if (!_finale) _finale = { quetes: {} };
            if (!_finale.quetes) _finale.quetes = {};
            FINALE_QUETES.forEach(q => {
                if (_finale.quetes[q.id]) return;
                _finale.quetes[q.id] = 'active';
                if (typeof journalLog === 'function') journalLog('quest_started', { quete_finale: q.id });
            });
            _finaleEcrire();
            // L'after est suivie d'office : pin au parvis Saint-Jean et boussole.
            window._selectedQuestKey = FINALE_CLE_SUIVIE;
            saveProgress();
            try { updateQuestMarkers(); updateQuestCompass(); } catch (e) {}
            _finaleMarqueurs.forEach(m => uiArreterPulse(m.getElement().querySelector('.finale-pnj-corps')));
            if (typeof uiEstRevele === 'function' && !uiEstRevele('journal_quetes')) uiReveler('journal_quetes', { pulse: true });
            updateQuestJournalBadge();
            showToast(T('📜 Deux nouvelles quêtes dans ton journal'), 3200);
        }

        // TEST123 et invité TEST124 : ni PNJ, ni dialogue, ni quête de l'after ; seul le
        // Google Form entre au journal. false tant que la partie n'est pas chargée.
        function _finaleQueteFormInvite() {
            if (!_progressLoaded) return false;
            _finaleLire();
            if (!_finale) _finale = { quetes: {} };
            if (!_finale.quetes) _finale.quetes = {};
            if (_finale.quetes.posttest_form) return true;
            _finale.quetes.posttest_form = 'active';
            _finaleEcrire();
            if (typeof uiEstRevele === 'function' && !uiEstRevele('journal_quetes')) uiReveler('journal_quetes', { pulse: true });
            updateQuestJournalBadge();
            showToast(T('📜 Nouvelle quête dans ton journal'), 3200);
            return true;
        }

        // Quête Google Form : ouvre le formulaire post-test dans un panneau du jeu,
        // puis la marque accomplie. Le formulaire compte 13 sections : chaque
        // « Suivant » recharge le cadre, l'envoi réel n'est donc pas détectable.
        // Le cadre n'est chargé qu'une fois : fermer puis rouvrir garde les réponses.
        function _finaleOuvrirFormulaire() {
            const corps = document.getElementById('formFinCorps');
            if (!corps.querySelector('iframe')) {
                const f = document.createElement('iframe');
                f.title = T('Questionnaire de fin');
                f.onload = () => { const att = corps.querySelector('.form-fin-attente'); if (att) att.remove(); };
                f.src = POSTTEST_FORM_URL + '?embedded=true';
                corps.appendChild(f);
            }
            document.getElementById('formFinLien').href = POSTTEST_FORM_URL;
            document.getElementById('formFinPortrait').style.backgroundImage = 'url("' + FINALE_PNJ_IMG + '")';
            _hideAllNearbyConsoles('formulaire_fin');
            document.getElementById('formFinPanel').classList.add('show');
            if (_finale && _finale.quetes && _finale.quetes.posttest_form !== 'completed') {
                _finale.quetes.posttest_form = 'completed';
                _finaleEcrire();
                if (typeof journalLog === 'function') journalLog('quest_completed', { quete_finale: 'posttest_form' });
                updateQuestJournalBadge();
            }
            renderQuestJournal();
        }
        function fermerFormulaireFin() {
            document.getElementById('formFinPanel').classList.remove('show');
            _showNearbyConsoles('formulaire_fin');
        }

        // Ajoute les quêtes de la scène finale en tête du journal (appelée par renderQuestJournal).
        function _finaleQuetesRendre(body, subtitle, nbGrappe, nbGrappeActives) {
            const n = _finaleQuetesNb();
            if (!n) return;
            subtitle.textContent = TF('%1 quête(s) — %2 en cours', nbGrappe + n, nbGrappeActives + _finaleQuetesNb(true));
            const premier = body.firstChild;
            FINALE_QUETES.forEach(q => {
                const etat = _finale.quetes[q.id];
                if (!etat) return;
                const el = document.createElement('div');
                el.className = 'qj-quest qj-quest--finale';
                el.style.setProperty('--qj-color', FINALE_COULEUR);
                if (etat === 'completed') el.style.opacity = '0.72';
                el.innerHTML = `
                    <div class="qj-quest-grappe">${T(FINALE_LOCUTEUR)}</div>
                    <div class="qj-quest-title"></div>
                    <div class="qj-quest-indice"></div>
                    <div class="qj-quest-place"></div>
                    <div class="qj-quest-action"></div>
                `;
                el.querySelector('.qj-quest-title').textContent = T(q.titre) + (etat === 'completed' ? ' ✓' : '');
                el.querySelector('.qj-quest-indice').textContent = T(q.ambiance);
                const lieu = el.querySelector('.qj-quest-place');
                if (q.objectifGeo) lieu.textContent = '📍 ' + T(q.objectifGeo.nom);
                else lieu.remove();
                const actions = el.querySelector('.qj-quest-action');
                if (q.id === 'posttest_form') {
                    const btn = document.createElement('button');
                    btn.className = 'qj-quest-btn' + (etat === 'completed' ? '' : ' primary');
                    btn.textContent = T(etat === 'completed' ? 'Rouvrir le formulaire' : 'Ouvrir le formulaire');
                    btn.onclick = (e) => { e.stopPropagation(); _finaleOuvrirFormulaire(); };
                    actions.appendChild(btn);
                } else if (q.objectifGeo && etat === 'active') {
                    // Suivre / Ne plus suivre, comme les quêtes de grappe.
                    const suivie = window._selectedQuestKey === FINALE_CLE_SUIVIE;
                    const btn = document.createElement('button');
                    btn.className = 'qj-quest-btn';
                    btn.textContent = T(suivie ? 'Ne plus suivre' : '▸ Suivre');
                    btn.onclick = (e) => {
                        e.stopPropagation();
                        window._selectedQuestKey = suivie ? null : FINALE_CLE_SUIVIE;
                        saveProgress();
                        updateQuestMarkers();
                        updateQuestCompass();
                        renderQuestJournal();
                    };
                    actions.appendChild(btn);
                } else actions.remove();
                body.insertBefore(el, premier);
            });
        }

        // Rechargement : PNJ remis à leur place (la scène, elle, ne se rejoue pas).
        function _finaleRestaurer() {
            if (!_finale || !Array.isArray(_finale.pnj)) return;
            if (typeof map === 'undefined' || !map || !_progressLoaded) { setTimeout(_finaleRestaurer, 1000); return; }
            _finalePlacerPnj();
            updateQuestJournalBadge();
        }
        setTimeout(_finaleRestaurer, 0);

        // Menu test : joue la scène tout de suite, quel que soit t0 ou le code.
        function testJouerSceneFinale() {
            const raison = _finaleBloquee();
            if (raison && raison !== 'ecran') { showToast('Scène finale impossible : ' + raison); return; }
            jouerSceneFinaleTest();
        }

        // Tag les markers DOM avec une classe pour pouvoir les masquer en mode planning
        function _tagMarkerClasses() {
            (dustMarkers || []).forEach(m => { if (m.el) m.el.classList.add('dust-marker'); });
            (echoMarkers || []).forEach(m => { if (m.el) m.el.classList.add('echo-marker'); });
            (orbMarkers || []).forEach(m => { if (m.el) m.el.classList.add('orb-marker'); });
            (scrollMarkers || []).forEach(m => { if (m.el) m.el.classList.add('scroll-marker'); });
            (lootMarkers || []).forEach(m => { if (m.el) m.el.classList.add('loot-marker'); });
            (typeof carnetResourceMarkers !== 'undefined' ? carnetResourceMarkers : []).forEach(m => { if (m.el) m.el.classList.add('carnet-resource-marker'); });
        }

        // Crée/met à jour les épingles de quêtes actives sur la mappe
        let _questPinMarkers = [];
        // Peuple la source 'quest-circles' avec les zones iso des étapes actives
        function updateQuestZones() {
            if (!map || !map.getSource) return;
            const src = map.getSource('quest-circles');
            if (!src) return;
            const features = [];
            const dotFeatures = [];
            Object.entries(GRAPPE_QUESTS).forEach(([gid, grappe]) => {
                grappe.quete.etapes.forEach(etape => {
                    const status = _getEtapeStatus(gid, etape);
                    // Zone au sol : quête suivie seulement (comme son pin)
                    if (status === 'active' && etape.objectifGeo && _queteSuivie(gid, etape.id)) {
                        const r = etape.objectifGeo.rayon || 50;
                        const color = grappe.color || '#F59E0B';
                        features.push({
                            type: 'Feature',
                            properties: { id: gid + ':' + etape.id, color },
                            geometry: { type: 'Polygon', coordinates: [_geoEllipse(etape.objectifGeo.lng, etape.objectifGeo.lat, r, ISOMETRIC_TILT)] }
                        });
                        // Disque central ~8m pour matérialiser le centre exact
                        dotFeatures.push({
                            type: 'Feature',
                            properties: { id: gid + ':' + etape.id, color },
                            geometry: { type: 'Polygon', coordinates: [_geoEllipse(etape.objectifGeo.lng, etape.objectifGeo.lat, 8, ISOMETRIC_TILT)] }
                        });
                    }
                });
            });
            try { src.setData({ type: 'FeatureCollection', features }); } catch(e) {}
            const dotSrc = map.getSource('quest-dot');
            if (dotSrc) { try { dotSrc.setData({ type: 'FeatureCollection', features: dotFeatures }); } catch(e) {} }
        }

        function updateQuestMarkers() {
            // Mettre à jour les zones iso au sol en parallèle des épingles
            updateQuestZones();
            // Supprimer les anciens
            _questPinMarkers.forEach(m => { try { m.marker.remove(); } catch(e){} });
            _questPinMarkers = [];

            // Tag les markers de ressources si pas encore fait
            _tagMarkerClasses();

            if (!map) return;

            // Les pins sont affichés dans les deux modes (zoom et planning)
            // Style plus discret en mode zoom (close), plus visible en mode planning (far)
            const isPlanning = (_mapViewMode === 'far');

            // Seule la quête SUIVIE a son pin (règle du 16/10) : une quête active
            // non suivie n'apparaît pas sur la mappe.
            const list = [];
            Object.entries(GRAPPE_QUESTS).forEach(([gid, grappe]) => {
                grappe.quete.etapes.forEach(etape => {
                    const status = _getEtapeStatus(gid, etape);
                    if (status === 'active' && etape.objectifGeo && _queteSuivie(gid, etape.id)) {
                        list.push({ grappeId: gid, grappe, etape });
                    }
                });
            });
            const _cibleFinale = (typeof _finaleCibleSuivie === 'function') ? _finaleCibleSuivie() : null;
            if (_cibleFinale) list.push(_cibleFinale);

            // Créer une épingle pour chaque
            list.forEach(({ grappeId, grappe, etape }) => {
                const el = document.createElement('div');
                el.className = 'quest-pin' + (isPlanning ? ' large' : ' small');
                // Marquer la quête sélectionnée pour que le compass la pointe
                const isSelected = (window._selectedQuestKey === (grappeId + ':' + etape.id));
                if (isSelected) el.classList.add('selected');
                el.style.setProperty('--qp-color', grappe.color);
                el.style.setProperty('--qp-glow', grappe.color + 'cc');
                if (isPlanning) {
                    el.innerHTML = `
                        <div class="quest-pin-marker"></div>
                        <div class="quest-pin-label">${grappeId === 'finale' ? T(etape.titre) : etapeTitreVisible(etape)}</div>
                    `;
                } else {
                    // Mode zoom : juste l'épingle, sans label (pour ne pas encombrer)
                    el.innerHTML = `<div class="quest-pin-marker"></div>`;
                }
                el.addEventListener('click', () => {
                    showToast(TF('📍 %1 — %2', T(etape.objectifGeo.nom), grappeId === 'finale' ? T(etape.titre) : etapeTitreVisible(etape)));
                });
                const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
                    .setLngLat([etape.objectifGeo.lng, etape.objectifGeo.lat])
                    .addTo(map);
                // Au-dessus des autres marqueurs, mais DANS la mappe.
                // Avant : z-index 500 sur le marqueur (il se comparait aux
                // écrans et passait par-dessus) et sur son parent — ce dernier
                // sans effet, .maplibregl-canvas-container étant en position
                // static. #map isole désormais son empilement : un petit
                // z-index suffit et ne peut plus déborder.
                try {
                    const wrap = marker.getElement();
                    if (wrap) wrap.style.zIndex = '2';
                } catch(e){}
                _questPinMarkers.push({ marker, el, grappeId, etapeId: etape.id });
            });
            // Si un écran est ouvert, cacher les pins
            // Verrous nommés seulement : seule leur libération rallume les pins
            // (cf. _showNearbyConsoles), la fiche carte et le carnet n'en ont pas.
            if (typeof _ecrans === 'function' && _ecrans().size > 0) {
                _questPinMarkers.forEach(m => { if (m.el) m.el.style.display = 'none'; });
            }
        }

        // Helpers pour cacher/montrer les pins de quête en synchro avec les écrans
        function _hideQuestPins() {
            if (typeof _questPinMarkers === 'undefined') return;
            _questPinMarkers.forEach(m => { if (m.el) m.el.style.display = 'none'; });
        }
        function _showQuestPins() {
            if (typeof _questPinMarkers === 'undefined') return;
            _questPinMarkers.forEach(m => { if (m.el) m.el.style.display = ''; });
        }

        // Vérifie si le joueur est sur un objectif de quête active
        // Si oui, déclenche _completeQuestEtape automatiquement
        function checkActiveQuestGeofencing() {
            if (!playerPos) {
                _hideNearbyQuestConsole();
                return;
            }
            // Chercher l'étape active la plus proche dans laquelle le joueur se trouve
            let inZone = null;
            Object.entries(GRAPPE_QUESTS).forEach(([gid, grappe]) => {
                grappe.quete.etapes.forEach(etape => {
                    const status = _getEtapeStatus(gid, etape);
                    // Une étape « disponible » (prérequis remplis, pas encore acceptée)
                    // ouvre aussi la console : arriver sur place suffit, le joueur n'a
                    // plus à repasser par l'Explorium pour accepter avant de valider.
                    if (status !== 'active' && status !== 'available') return;
                    if (status === 'available' && etape.voix) return;   // la Voix n'a pas encore donné la quête
                    if (!etape.objectifGeo) return;
                    const dist = getDistance(
                        playerPos.lat, playerPos.lng,
                        etape.objectifGeo.lat, etape.objectifGeo.lng
                    );
                    // Même rayon que le bouton « tu es sur place » de l'Explorium.
                    const radius = etape.objectifGeo.rayon || 80;
                    if (dist > radius) return;
                    // Une quête acceptée passe devant une simple disponible.
                    const better = !inZone
                        || (status === 'active' && inZone.status !== 'active')
                        || (status === inZone.status && dist < inZone.dist);
                    if (better) inZone = { gid, grappe, etape, dist, status };
                });
            });

            if (inZone && !(_isAnyScreenOpen && _isAnyScreenOpen())) {
                // Ouvrir la console de validation (au lieu de valider automatiquement)
                _showNearbyQuestConsole(inZone.gid, inZone.grappe, inZone.etape, inZone.status);
            } else {
                _hideNearbyQuestConsole();
            }
        }

        let _currentNearbyQuest = null;
        function _showNearbyQuestConsole(gid, grappe, etape, status) {
            _currentNearbyQuest = { gid, etapeId: etape.id, status: status || 'active' };
            const div = document.getElementById('nearbyQuest');
            if (!div) return;
            const nameEl = document.getElementById('nearbyQuestName');
            const descEl = document.getElementById('nearbyQuestDesc');
            const btn = document.getElementById('nearbyQuestBtn');
            if (nameEl) nameEl.textContent = '✦ ' + (etapeTitreVisible(etape) || T('Quête'));
            if (descEl) descEl.textContent = etape.objectifGeo?.nom || 'Tu es à l\'endroit recherché';
            // Étape jamais acceptée : le bouton fait accepter ET valider d'un geste.
            if (btn) btn.textContent = (status === 'available')
                ? T('Accepter et valider')
                : T('Valider la quête');
            // Couleur de la grappe sur le bouton + bordure
            if (btn) btn.style.background = grappe.color || '#d9a441';
            div.style.borderColor = grappe.color || '#d9a441';
            div.classList.remove('hidden');
            if (typeof stackNearbyPanels === 'function') stackNearbyPanels();
        }
        function _hideNearbyQuestConsole() {
            _currentNearbyQuest = null;
            const div = document.getElementById('nearbyQuest');
            if (div) div.classList.add('hidden');
        }
        function validateNearbyQuest() {
            if (!_currentNearbyQuest) return;
            const { gid, etapeId, status } = _currentNearbyQuest;
            _hideNearbyQuestConsole();
            // Étape pas encore acceptée : on l'accepte sur place avant de la valider.
            if (status === 'available' && typeof _acceptQuestEtape === 'function') {
                _acceptQuestEtape(gid, etapeId, { surPlace: true });   // la quête en cours reste suivie
            }
            // Flux habituel : complétion → Explorium + fresque
            _completeQuestEtape(gid, etapeId);
        }

        // Met à jour la boussole : pointe vers la quête active la plus proche
        function updateQuestCompass() {
            const compass = document.getElementById('hudQuestCompass');
            if (!compass) return;
            if (!playerPos) { compass.style.display = 'none'; return; }

            // Si une quête est sélectionnée, on pointe vers elle
            // Sinon, on pointe vers la plus proche
            let target = null;
            const selectedKey = window._selectedQuestKey;

            if (selectedKey) {
                const [gid, eid] = selectedKey.split(':');
                const grappe = GRAPPE_QUESTS[gid];
                const etape = grappe?.quete?.etapes?.find(e => e.id === eid);
                if (grappe && etape && etape.objectifGeo && _getEtapeStatus(gid, etape) === 'active') {
                    const dist = getDistance(playerPos.lat, playerPos.lng, etape.objectifGeo.lat, etape.objectifGeo.lng);
                    target = { grappe, etape, dist };
                }
            }

            // Plus de repli sur la quête active la plus proche : la boussole ne
            // guide que vers la quête suivie (« ne plus suivre » l'éteint).
            // Quête « after » de la scène finale (parvis Saint-Jean).
            if (!target && typeof _finaleCibleSuivie === 'function') {
                const f = _finaleCibleSuivie();
                if (f) target = Object.assign(f, { dist: getDistance(playerPos.lat, playerPos.lng, f.etape.objectifGeo.lat, f.etape.objectifGeo.lng) });
            }
            const nearest = target;
            if (!nearest) { compass.style.display = 'none'; return; }
            compass.style.display = 'flex';
            compass.style.setProperty('--hqc-color', nearest.grappe.color);

            document.getElementById('hqcTitle').textContent = nearest.titre || etapeTitreVisible(nearest.etape);

            let distStr;
            if (nearest.dist < 1000) {
                distStr = Math.round(nearest.dist) + ' m';
            } else {
                distStr = (nearest.dist / 1000).toFixed(1) + ' km';
            }
            document.getElementById('hqcDistance').textContent = distStr;

            // Bearing
            const lat1 = playerPos.lat * Math.PI / 180;
            const lat2 = nearest.etape.objectifGeo.lat * Math.PI / 180;
            const dLng = (nearest.etape.objectifGeo.lng - playerPos.lng) * Math.PI / 180;
            const y = Math.sin(dLng) * Math.cos(lat2);
            const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
            const bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;

            let displayAngle = bearing;
            if (map && typeof map.getBearing === 'function') {
                displayAngle = bearing - map.getBearing();
            }
            document.getElementById('hqcArrow').style.transform = 'rotate(' + displayAngle + 'deg)';
        }

        // Lot 3.7 (playtest) : la pastille de l'Explorium (barre, collection, carnet)
        // = un événement pas encore vu (étape, lumen, panneau… : éteint à l'entrée)
        // OU une nouveauté réelle encore présente (média jamais ouvert, carte jamais
        // consultée dans l'Explorium : éteinte seulement quand tout a été vu).
        // Tout est sauvegardé : la pastille survit à un redémarrage.
        let _vaultEvenement = false;
        function showVaultNotification() {
            // Explorium scellé : la pastille est retenue, rendue après la chute du cadenas.
            if (_hubExploriumLocked()) { _hubVaultNotifPending = true; return; }
            _vaultEvenement = true;
            rafraichirPastilleExplorium();
        }

        function clearVaultNotification() {
            _vaultEvenement = false;
            rafraichirPastilleExplorium();
        }

        function rafraichirPastilleExplorium() {
            let on = false;
            try { on = _exploriumAccessible() && (_vaultEvenement || v2ExploriumANouveau()); } catch (e) {}
            document.querySelectorAll('.vault-notif-dot').forEach(d => { d.style.display = on ? 'block' : 'none'; });
        }

        function openGrappeQuestModal(grappeId) {
            const grappe = GRAPPE_QUESTS[grappeId];
            if (!grappe) {
                showToast('Cette grappe n\'a pas encore de quête');
                return;
            }
            const modal = document.getElementById('grappeQuestModal');
            // Anti double-open
            if (modal.classList.contains('show') && _currentGrappeQuestId === grappeId) return;
            _currentGrappeQuestId = grappeId;
            const card = modal.querySelector('.grappe-quest-card');
            const body = document.getElementById('grappeQuestBody');
            card.style.setProperty('--gq-color', grappe.color);
            // Reset scroll du body (le seul scrollable)
            body.scrollTop = 0;
            modal.classList.add('show');
            renderGrappeQuestModal(grappeId);
            // Garantir scroll=0 après render ; s'il y a du nouveau, le premier
            // chapitre signalé est amené à l'écran (16/10).
            body.scrollTop = 0;
            requestAnimationFrame(() => {
                body.scrollTop = 0;
                const nouveau = body.querySelector('.gq-etape--nouveau');
                if (nouveau) {
                    // Défilement de la fiche seule (scrollIntoView ferait défiler les parents)
                    const nb = nouveau.getBoundingClientRect(), bb = body.getBoundingClientRect();
                    if (nb.bottom > bb.bottom) body.scrollTop += Math.min(nb.top - bb.top - 12, nb.bottom - bb.bottom + 12);
                }
            });
        }

        function closeGrappeQuestModal() {
            document.getElementById('grappeQuestModal').classList.remove('show');
            _currentGrappeQuestId = null;
        }

        function handleGrappeQuestBackdrop(e) {
            if (e.target.id === 'grappeQuestModal') closeGrappeQuestModal();
        }

        function renderGrappeQuestModal(grappeId) {
            const grappe = GRAPPE_QUESTS[grappeId];
            if (!grappe) return;

            document.getElementById('grappeQuestTitle').textContent = grappe.title;
            const totalEtapes = grappe.quete.etapes.length;
            const completedCount = grappe.quete.etapes.filter(e => _getEtapeStatus(grappeId, e) === 'completed').length;
            document.getElementById('grappeQuestSubtitle').textContent = TF('%1 · %2/%3 étapes', T(grappe.quete.titre), completedCount, totalEtapes);

            const body = document.getElementById('grappeQuestBody');
            body.innerHTML = '';
            // Nouveautés montrées par cette fiche (16/10) : prérequis montés de stade,
            // médias jamais ouverts. Elles comptent comme vues une fois affichées.
            let _mediasNouveaux = new Set();
            try { if (v2PrereqVus) _mediasNouveaux = v2EtapesMediasNouveaux(grappeId); } catch (e) {}

            grappe.quete.etapes.forEach((etape, idx) => {
                const status = _getEtapeStatus(grappeId, etape);
                const etapeEl = document.createElement('div');
                etapeEl.className = 'gq-etape ' + status;
                const _nouveau = !!v2PrereqVus && (_mediasNouveaux.has(etape.id) || v2EtapeAPrereqNouveau(grappeId, etape));
                if (_nouveau) etapeEl.classList.add('gq-etape--nouveau');

                // Header : titre + statut
                const head = document.createElement('div');
                head.className = 'gq-etape-head';
                const title = document.createElement('div');
                title.className = 'gq-etape-title';
                title.textContent = (idx + 1) + '. ' + etapeTitreVisible(etape);
                if (_nouveau) {
                    const badge = document.createElement('span');
                    badge.className = 'gq-etape-nouveau';
                    badge.textContent = T('NOUVEAU');
                    title.appendChild(badge);
                }
                const statusEl = document.createElement('div');
                statusEl.className = 'gq-etape-status gq-status-' + status;
                statusEl.textContent = ({
                    locked: '🔒 Verrouillé',
                    available: '✓ Disponible',
                    active: '⚡ En cours',
                    completed: '✓ Terminé'
                })[status];
                head.appendChild(title);
                head.appendChild(statusEl);
                etapeEl.appendChild(head);

                // Prérequis
                const prereqLabel = document.createElement('div');
                prereqLabel.className = 'gq-section-label';
                prereqLabel.textContent = 'Prérequis';
                etapeEl.appendChild(prereqLabel);

                const prereqList = document.createElement('div');
                prereqList.className = 'gq-prereq-list';
                const _allCardsLocal = Object.values(COLLECTIONS).flatMap(c => c.cards);
                // David, 20/10 : les cartes que le joueur n'a pas ne sont pas montrées
                // (plus de « ??? ») ; une ligne dit qu'il en reste à découvrir.
                const _manquent = etape.prerequis.some(req => !_getCardLevelDisplay(req.cardId).has);
                etape.prerequis.forEach(req => {
                    const card = _allCardsLocal.find(c => c.id === req.cardId);
                    const cardName = card ? card.name : req.cardId;
                    const cardState = _getCardLevelDisplay(req.cardId);
                    if (!cardState.has) return;
                    const isMet = cardState.has && cardState.level >= req.minLevel;

                    const reqEl = document.createElement('div');
                    reqEl.className = 'gq-prereq';
                    if (isMet) reqEl.classList.add('met');
                    if (!cardState.has) reqEl.classList.add('missing-card');

                    const icon = document.createElement('div');
                    icon.className = 'gq-prereq-icon';
                    if (card) {
                        icon.style.background = card.imageUrl ? `url(${card.imageUrl}) center/cover` : '#666';
                    }
                    reqEl.appendChild(icon);

                    const name = document.createElement('span');
                    name.className = 'gq-prereq-name';
                    name.textContent = cardState.has ? cardName : '???';
                    reqEl.appendChild(name);

                    const lvl = document.createElement('span');
                    lvl.className = 'gq-prereq-level';
                    lvl.textContent = 'LV' + req.minLevel + (cardState.has ? ' (' + cardState.level + ')' : '');
                    reqEl.appendChild(lvl);
                    // Deux niveaux de nouveauté (16/10) : 1. carte obtenue → le « ??? »
                    // se révèle ; 2. niveau requis atteint → le cadenas du badge se brise.
                    if (v2PrereqVus) {
                        const stade = v2PrereqStade(req), vu = v2PrereqVu(grappeId, etape.id, req);
                        if (stade >= 1 && vu < 1) reqEl.classList.add('gq-prereq--revele');
                        if (stade === 2 && vu < 2) {
                            reqEl.classList.add('gq-prereq--brise');
                            const cad = document.createElement('span');
                            cad.className = 'gq-cadenas';
                            cad.textContent = '🔒';
                            lvl.insertBefore(cad, lvl.firstChild);
                            const coche = document.createElement('span');
                            coche.className = 'gq-coche';
                            coche.textContent = '✓';
                            lvl.appendChild(coche);
                        }
                    }

                    if (cardState.has) {
                        reqEl.addEventListener('click', () => {
                            const c = Object.values(COLLECTIONS).flatMap(cc => cc.cards).find(c => c.id === req.cardId);
                            if (c) {
                                window._reopenGrappeQuestModalId = grappeId;
                                document.getElementById('grappeQuestModal').classList.remove('show');
                                openCardDetail(c, 'mindmap');
                            }
                        });
                    }
                    prereqList.appendChild(reqEl);
                });
                if (_manquent) {
                    const reste = document.createElement('div');
                    reste.className = 'gq-prereq-reste';
                    reste.textContent = T('D’autres cartes restent à découvrir.');
                    prereqList.appendChild(reste);
                }
                etapeEl.appendChild(prereqList);

                // Objectif (si available, active ou completed)
                if (status !== 'locked') {
                    const objLabel = document.createElement('div');
                    objLabel.className = 'gq-section-label';
                    objLabel.textContent = 'Objectif sur le terrain';
                    etapeEl.appendChild(objLabel);

                    const obj = document.createElement('div');
                    obj.className = 'gq-objectif';
                    obj.textContent = etape.indice;
                    if (etape.objectifGeo?.nom) {
                        const place = document.createElement('div');
                        place.className = 'gq-objectif-place';
                        place.textContent = '📍 ' + etape.objectifGeo.nom;
                        obj.appendChild(place);
                    }
                    etapeEl.appendChild(obj);
                }

                // Reward
                const rewardLabel = document.createElement('div');
                rewardLabel.className = 'gq-section-label';
                rewardLabel.textContent = 'Récompense';
                etapeEl.appendChild(rewardLabel);

                const rewardEl = document.createElement('div');
                rewardEl.className = 'gq-reward';
                (etape.rewardCases || []).forEach(caseId => {
                    const isUnlocked = (grappeBDUnlocked[grappeId] || []).includes(caseId);
                    const caseEl = document.createElement('div');
                    caseEl.className = 'gq-reward-case' + (isUnlocked ? ' unlocked' : '');
                    caseEl.textContent = isUnlocked ? '✓' : 'BD';
                    rewardEl.appendChild(caseEl);
                });
                etapeEl.appendChild(rewardEl);

                // Bouton d'action
                if (status === 'available') {
                    const btn = document.createElement('button');
                    btn.className = 'gq-action-btn';
                    btn.textContent = 'Accepter la quête';
                    btn.onclick = () => _acceptQuestEtape(grappeId, etape.id);
                    etapeEl.appendChild(btn);
                } else if (status === 'active') {
                    // Vérifier si le joueur est dans la zone de l'objectif
                    let onSite = false;
                    if (playerPos && etape.objectifGeo) {
                        const dist = getDistance(playerPos.lat, playerPos.lng, etape.objectifGeo.lat, etape.objectifGeo.lng);
                        const radius = etape.objectifGeo.rayon || 80;
                        onSite = dist <= radius;
                    }

                    // Bouton de sélection / suivi (boussole + pin doré)
                    const questKey = grappeId + ':' + etape.id;
                    const isSelected = (window._selectedQuestKey === questKey);
                    const followBtn = document.createElement('button');
                    followBtn.className = 'gq-action-btn' + (isSelected ? ' selected' : ' secondary');
                    followBtn.style.marginBottom = '8px';
                    followBtn.textContent = isSelected ? '★ Quête suivie' : '▸ Suivre cette quête';
                    followBtn.onclick = () => {
                        if (isSelected) {
                            window._selectedQuestKey = null;
                        } else {
                            window._selectedQuestKey = questKey;
                        }
                        try { saveProgress(); } catch(e){}
                        renderGrappeQuestModal(grappeId);
                        try { updateQuestMarkers(); } catch(e){}
                        try { updateQuestCompass(); } catch(e){}
                        try { renderQuestJournal(); } catch(e){}
                    };
                    etapeEl.appendChild(followBtn);

                    const btn = document.createElement('button');
                    btn.className = 'gq-action-btn complete';
                    if (onSite) {
                        btn.textContent = 'Valider — tu es sur place ✓';
                        btn.onclick = () => _completeQuestEtape(grappeId, etape.id);
                    } else {
                        btn.textContent = 'Va sur place pour valider';
                        btn.disabled = true;
                        btn.style.opacity = '0.55';
                        btn.style.cursor = 'not-allowed';
                    }
                    etapeEl.appendChild(btn);
                }

                body.appendChild(etapeEl);
            });

            // Griffarins : acteur non-carte de la grappe "ville du livre",
            // s'éclaire par accumulation (≥2 cartes de la grappe stabilisées à C1+)
            if (grappeId === 'ville_du_livre' && typeof griffarinsUnlocked === 'function' && griffarinsUnlocked()) {
                const griffarinsNote = document.createElement('div');
                griffarinsNote.className = 'gq-section-label';
                griffarinsNote.style.cssText = 'margin-top:12px;color:#b45309;';
                griffarinsNote.textContent = '👥 Les Griffarins s\'éclairent dans l\'Explorium — la confrérie des compagnons-imprimeurs.';
                body.appendChild(griffarinsNote);
            }

            // Bouton Fresque globale (remplace l'ancien bouton BD)
            const fresqueBtn = document.createElement('button');
            fresqueBtn.className = 'gq-bd-btn';
            const fresqueCompletedCount = grappe.quete.etapes.filter(et => {
                return grappeQuestState[grappeId]?.[et.id] === 'completed';
            }).length;
            const fresqueTotalEtapes = grappe.quete.etapes.length;
            fresqueBtn.textContent = TF('🖼 Voir la fresque (%1/%2)', fresqueCompletedCount, fresqueTotalEtapes);
            fresqueBtn.onclick = () => openFresqueModal(grappeId);
            // test.html : la fresque est retirée de l'Explorium, la planche la remplace

            // Verrière — vouée à remplacer la fresque. Les deux coexistent le temps
            // de la comparaison (lot 6 du brief).
            const verriereBtn = document.createElement('button');
            verriereBtn.className = 'gq-bd-btn';
            verriereBtn.style.marginTop = '8px';
            verriereBtn.textContent = TF('🪟 Voir les médias (%1/%2)', fresqueCompletedCount, fresqueTotalEtapes);
            verriereBtn.onclick = () => ouvrirVerriere(grappeId);
            body.appendChild(verriereBtn);

            // ── Mise en page : la planche d'abord, les médias repliés dessous ──
            // Avant, il fallait défiler tout en bas de la fiche pour atteindre la
            // planche. Chaque média tient maintenant sur une ligne (titre, état,
            // lieu) et se déplie au toucher ; une quête en cours reste dépliée.
            const _tete = document.createElement('div');
            _tete.className = 'gq-planche-tete';
            body.querySelectorAll(':scope > .gq-bd-btn').forEach(b => { b.style.marginTop = ''; _tete.appendChild(b); });
            if (_tete.children.length) body.insertBefore(_tete, body.firstChild);
            body.querySelectorAll(':scope > .gq-etape').forEach((el, i) => {
                const etape = grappe.quete.etapes[i];
                const head = el.querySelector('.gq-etape-head');
                if (!etape || !head) return;
                // Le lieu n'est pas dévoilé tant que l'étape est verrouillée
                if (!el.classList.contains('locked') && etape.objectifGeo && etape.objectifGeo.nom) {
                    const lieu = document.createElement('div');
                    lieu.className = 'gq-etape-lieu';
                    lieu.textContent = '📍 ' + T(etape.objectifGeo.nom);
                    head.insertAdjacentElement('afterend', lieu);
                }
                // David, 20/10 : un chapitre qui a du nouveau reste REPLIÉ, signalé en
                // orange ; c'est le déplier qui le marque vu (_gqChapitreVu).
                if (!el.classList.contains('active') || el.classList.contains('gq-etape--nouveau')) el.classList.add('gq-etape--replie');
                head.style.cursor = 'pointer';
                head.addEventListener('click', () => {
                    el.classList.toggle('gq-etape--replie');
                    if (!el.classList.contains('gq-etape--replie') && el.classList.contains('gq-etape--nouveau')) {
                        el.classList.remove('gq-etape--nouveau');
                        el.querySelectorAll('.gq-etape-nouveau').forEach(b => b.remove());
                        _gqChapitreVu(grappeId, etape);
                    }
                });
            });

        }

        // Chapitre déplié (David, 20/10) : son nouveau compte comme vu — stades de
        // prérequis et média. Compteur de grappe et pastille de l'Explorium suivent.
        function _gqChapitreVu(grappeId, etape) {
            if (!v2PrereqVus) return;
            let change = false;
            if (v2EtapeAPrereqNouveau(grappeId, etape)) { v2MarquerPrereqVus(grappeId, etape); change = true; }
            const m = v2GetAllEtapes().find(x => x.etape.id === etape.id);
            if (m && v2MediaIsVisible(m) && v2MediaEstNouveau(m)) { v2ConsultedMedias[etape.id] = v2GetEtapeStatusV2(m.grappeId, m); change = true; }
            if (!change) return;
            try { saveProgress(); } catch (e) {}
            try { rafraichirPastilleExplorium(); } catch (e) {}
            try { v2RefreshIfOpen(); } catch (e) {}
        }

        function renderGrappeBar() {
            const bar = document.getElementById('grappeBar');
            if (!bar) return;
            bar.innerHTML = '';

            // Grappes sub (4 chips)
            MINDMAP_ZONES.filter(z => !z.isMeta).forEach(zone => {
                const isUnlocked  = mindmapState.unlockedSubstories.has(zone.id);
                const isWhispered = isZoneWhispered(zone);

                const chip = document.createElement('div');
                chip.className = 'grappe-chip ' + (isUnlocked ? 'unlocked' : isWhispered ? 'whispered' : 'locked');
                chip.style.setProperty('--gc', zone.color);

                // Parchemin SVG coloré inline
                const scrollIcon = document.createElement('div');
                scrollIcon.className = 'grappe-chip-scroll';
                scrollIcon.innerHTML = buildScrollSVG(zone.color, isUnlocked, isWhispered);

                const label = document.createElement('div');
                label.className = 'grappe-chip-label';
                label.textContent = isUnlocked ? zone.title : (isWhispered ? '...' : '???');

                const badge = document.createElement('div');
                badge.className = 'grappe-chip-new';

                chip.appendChild(scrollIcon);
                chip.appendChild(label);
                chip.appendChild(badge);

                // Tap : si une quête de grappe existe, ouvrir la nouvelle modale
                // Sinon retomber sur l'ancien comportement (fragments)
                chip.addEventListener('click', () => {
                    if (GRAPPE_QUESTS[zone.id]) {
                        ouvrirVerriere(zone.id);   // fiche de grappe retirée (23/10)
                    } else if (isUnlocked || isWhispered) {
                        showFragmentForZone(zone);
                    } else {
                        showToast('Cette grappe n\'est pas encore débloquée');
                    }
                });
                bar.appendChild(chip);
            });

            // Séparateur
            const sep = document.createElement('div');
            sep.style.cssText = 'width:1px;height:48px;background:rgba(255,255,255,0.10);flex-shrink:0;';
            bar.appendChild(sep);

            // Chip méta
            const metaZone = MINDMAP_ZONES.find(z => z.isMeta);
            const metaChip = document.createElement('div');
            metaChip.className = 'grappe-chip meta ' + (mindmapState.metaUnlocked ? 'unlocked' : 'locked');
            metaChip.style.setProperty('--gc', '#fbbf24');

            const metaScroll = document.createElement('div');
            metaScroll.className = 'grappe-chip-scroll';
            metaScroll.innerHTML = buildScrollSVG('#fbbf24', mindmapState.metaUnlocked, false, true);

            const metaLabel = document.createElement('div');
            metaLabel.className = 'grappe-chip-label';
            metaLabel.textContent = mindmapState.metaUnlocked ? metaZone.title : '???';

            metaChip.appendChild(metaScroll);
            metaChip.appendChild(metaLabel);

            if (mindmapState.metaUnlocked) {
                metaChip.addEventListener('click', () => openSubstory(metaZone));
            }
            bar.appendChild(metaChip);
        }

        // Parchemin SVG coloré selon état
        function buildScrollSVG(color, unlocked, whispered, isMeta) {
            const alpha = unlocked ? '1' : whispered ? '0.55' : '0.28';
            const size = isMeta ? 36 : 30;
            const hex = color;
            // Couleur remplie si débloqué, sinon gris
            const fill  = unlocked ? hex : (whispered ? hex : '#888');
            const glow  = unlocked ? 'filter:drop-shadow(0 0 5px ' + hex + '88)' : '';
            return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" style="opacity:${alpha};${glow}" xmlns="http://www.w3.org/2000/svg">
  <!-- Corps parchemin -->
  <rect x="6" y="5" width="20" height="22" rx="3" fill="${fill}" opacity="0.85"/>
  <!-- Enroulement haut -->
  <ellipse cx="16" cy="5" rx="10" ry="3" fill="${fill}"/>
  <ellipse cx="16" cy="5" rx="7" ry="1.8" fill="rgba(255,255,255,0.25)"/>
  <!-- Enroulement bas -->
  <ellipse cx="16" cy="27" rx="10" ry="3" fill="${fill}"/>
  <ellipse cx="16" cy="27" rx="7" ry="1.8" fill="rgba(0,0,0,0.15)"/>
  <!-- Lignes de texte -->
  ${unlocked ? `
  <rect x="10" y="10" width="12" height="1.5" rx="0.75" fill="rgba(255,255,255,0.55)"/>
  <rect x="10" y="13.5" width="9" height="1.5" rx="0.75" fill="rgba(255,255,255,0.45)"/>
  <rect x="10" y="17" width="11" height="1.5" rx="0.75" fill="rgba(255,255,255,0.45)"/>
  <rect x="10" y="20.5" width="7" height="1.5" rx="0.75" fill="rgba(255,255,255,0.35)"/>
  ` : `<text x="16" y="18" text-anchor="middle" font-size="9" fill="rgba(255,255,255,0.5)" font-family="system-ui">?</text>`}
  ${isMeta ? `<text x="16" y="18" text-anchor="middle" font-size="11" fill="rgba(255,220,0,0.9)" font-family="system-ui">✨</text>` : ''}
</svg>`;
        }

        

        let mmOnWheel = function(e) {
            e.preventDefault();
            const rect = mmCanvas.getBoundingClientRect();
            const pivotX = e.clientX - rect.left;
            const pivotY = e.clientY - rect.top;
            const factor = e.deltaY < 0 ? 1.12 : 0.89;
            mmApplyZoom(mmScale * factor, pivotX, pivotY);
        };

        function mmClampPan() {
            const maxX = mmW - mmViewW / mmScale;
            const maxY = mmH - mmViewH / mmScale;
            mmOffsetX = Math.max(0, Math.min(mmOffsetX, maxX));
            mmOffsetY = Math.max(0, Math.min(mmOffsetY, maxY));
        }

        function mmApplyZoom(newScale, pivotX, pivotY) {
            // pivotX/Y en coordonnées écran (pixels)
            // Point monde sous le pivot : worldX = mmOffsetX + pivotX / mmScale
            const worldX = mmOffsetX + pivotX / mmScale;
            const worldY = mmOffsetY + pivotY / mmScale;
            mmScale = Math.max(1.0, Math.min(3.0, newScale));
            // Après zoom, recalculer l'offset pour que worldX reste sous le pivot
            mmOffsetX = worldX - pivotX / mmScale;
            mmOffsetY = worldY - pivotY / mmScale;
            mmClampPan();
        }

        function initMindmapCanvas() {
            mmCanvas = document.getElementById('mindmapCanvas');
            mmCtx = mmCanvas.getContext('2d');
            const wrap = document.getElementById('mindmapCanvasWrap');
            mmViewW = wrap.offsetWidth;
            mmViewH = wrap.offsetHeight;
            mmW = mmViewW;
            mmH = mmViewH;
            mmCanvas.width = mmViewW;
            mmCanvas.height = mmViewH;
            mmCanvas.style.width = mmViewW + 'px';
            mmCanvas.style.height = mmViewH + 'px';
            mmOffsetX = 0;
            mmOffsetY = 0;

            // Listeners navigation
            mmCanvas.removeEventListener('click', mmOnClick);
            mmCanvas.removeEventListener('mousedown', mmMouseDown);
            mmCanvas.removeEventListener('mousemove', mmOnHover);
            mmCanvas.removeEventListener('touchstart', mmOnTouchStart);
            mmCanvas.removeEventListener('touchmove', mmOnTouchMove);
            mmCanvas.removeEventListener('touchend', mmOnTouchEnd);
            mmCanvas.addEventListener('click', mmOnClick);
            mmCanvas.addEventListener('mousedown', mmMouseDown);
            mmCanvas.addEventListener('mousemove', mmOnHover);
            mmCanvas.addEventListener('touchstart', mmOnTouchStart, { passive: false });
            mmCanvas.addEventListener('touchmove', mmOnTouchMove, { passive: false });
            mmCanvas.addEventListener('touchend', mmOnTouchEnd);
            mmCanvas.removeEventListener('wheel', mmOnWheel);
            mmCanvas.addEventListener('wheel', mmOnWheel, { passive: false });
            mmCanvas.style.cursor = 'grab';

            if (mmAnimId) cancelAnimationFrame(mmAnimId);
            mmLoop();
        }

        function mmLoop() {
            mmTime += 0.016;
            drawMindmap();
            mmAnimId = requestAnimationFrame(mmLoop);
        }

