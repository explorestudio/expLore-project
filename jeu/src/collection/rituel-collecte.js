        // ══════════════════════════════════════════════════════════
        // RITUEL DE COLLECTE
        // ══════════════════════════════════════════════════════════

        let _ritualCard = null;
        let _ritualEngraveAnimId = null;
        let _ritualHoldActive = false;
        let _ritualHoldProgress = 0;
        const RITUAL_HOLD_DURATION = 2800;

        // ── Plongée vers la nébuleuse (test2, 16/11, façon Pokémon GO) ──
        // Au lieu de changer d'écran sans transition : la caméra se rapproche et se
        // couche jusqu'à l'horizon vers la nébuleuse (0,9 s) pendant que son visuel
        // grossit vers le centre ; l'écran de cristallisation (vu de face) se redresse
        // alors depuis le bas, comme une bascule. À la fermeture, il se rabat et la
        // caméra revient au joueur.
        // Pas de plongée pour la carte du tutoriel (son enchaînement est minuté)
        // ni en vue d'ensemble.
        let _plongee = null;   // { zoom, bearing } à retrouver au retour
        function _plongerVers(card, suite) {
            if (!map || !card || card.id === 'ob_tutorial_card' || _mapViewMode !== 'close' || _viewTransition) return false;
            // Carte thématique : pas de lien direct au POI, c'est celui de la console.
            const poi = POIS.find(p => p.localCardId === card.id) || POIS.find(p => p.id === card.poiId)
                || (typeof currentNearbyThematic !== 'undefined' && currentNearbyThematic) || null;
            if (!poi) return false;
            _hideAllNearbyConsoles('rituel');
            _plongee = { zoom: map.getZoom(), bearing: map.getBearing() };
            _viewTransition = true;
            document.body.classList.add('en-plongee');
            // Le marqueur vient d'être masqué par la collecte : on anime une copie
            // de son visuel, de sa place à l'écran jusqu'au centre.
            const m = (typeof poiMarkers !== 'undefined') && poiMarkers.find(x => x.poi && x.poi.id === poi.id);
            const r = map.getContainer().getBoundingClientRect();
            const pt = map.project([poi.lng, poi.lat]);
            let copie = null;
            if (m && m.inner) {
                copie = document.createElement('div');
                copie.style.cssText = 'position:fixed;width:0;height:0;z-index:299;pointer-events:none;'
                    + 'left:' + (r.left + pt.x) + 'px;top:' + (r.top + pt.y) + 'px;'
                    + 'transition:left .9s cubic-bezier(.5,0,.3,1),top .9s cubic-bezier(.5,0,.3,1),scale .9s ease-in,opacity .35s ease .6s;';
                copie.appendChild(m.inner.cloneNode(true));
                document.body.appendChild(copie);
                requestAnimationFrame(() => requestAnimationFrame(() => {
                    copie.style.left = (window.innerWidth / 2) + 'px';
                    copie.style.top = (window.innerHeight * 0.47) + 'px';   // centre de la nébuleuse à l'écran
                    copie.style.scale = '3.4';
                    copie.style.opacity = '0';
                }));
            }
            // Voile : rien ne se déclenche pendant le vol.
            const voile = document.createElement('div');
            voile.style.cssText = 'position:fixed;inset:0;z-index:2147483000;touch-action:none;';
            document.body.appendChild(voile);
            // Bascule (David, 16/11) : la caméra se couche jusqu'à l'horizon (85°, au-delà
            // du plafond de jeu de 75°, rétabli au retour) ; puis l'écran de
            // cristallisation se redresse depuis le bas (#ritualEngrave.bascule).
            map.setMaxPitch(85);
            map.easeTo({
                center: [poi.lng, poi.lat], zoom: Math.min(20.6, map.getZoom() + 1.8), pitch: 85,
                bearing: map.getBearing(), padding: { top: 0, bottom: 0, left: 0, right: 0 },
                duration: 900, easing: t => t * t * (3 - 2 * t)
            });
            setTimeout(() => {
                voile.remove();
                document.getElementById('ritualEngrave').classList.add('bascule');
                suite();
            }, 600);
            setTimeout(() => { if (copie) copie.remove(); }, 1300);
            return true;
        }
        function _plongeeRetour() {
            if (!_plongee || !map) { _plongee = null; return; }
            const p = _plongee;
            _plongee = null;
            const ll = (gpsActive && GeoEngine.getDisplay()) || playerPos;
            _camZoomProche = p.zoom;
            map.easeTo({
                center: [ll.lng, ll.lat], zoom: p.zoom, pitch: _camPitch(p.zoom), bearing: p.bearing,
                padding: _camPadding('close'), duration: 800, easing: t => t * t * (3 - 2 * t)
            });
            setTimeout(() => {
                _viewTransition = false;
                document.body.classList.remove('en-plongee');
                document.getElementById('ritualEngrave').classList.remove('bascule');
                try { map.setMaxPitch(75); } catch (e) {}
            }, 820);
        }

        function openCollectRitual(card, opts) {
            if (!(opts && opts.apresPlongee) && _plongerVers(card, () => openCollectRitual(card, { apresPlongee: true }))) return;
            _hideAllNearbyConsoles('rituel');
            _ritualCard = card;
            _ritualHoldProgress = 0;
            _ritualHoldActive = false;

            const info    = SUPERTYPES[card.supertype] || {};
            const color   = info.color || '#ffffff';
            const incipit = card.incipit || '';

            // Injecter la couleur narrative comme variable CSS
            document.getElementById('ritualHunt').style.setProperty('--ritual-color', color);

            // Remplir les champs
            const stEl = document.getElementById('ritualSupertype');
            stEl.textContent = `✦ ${T(info.name || card.supertype)} · ${T(card.type)}`;
            stEl.style.color = color;

            document.getElementById('ritualCardName').textContent = card.name;

            const btn = document.getElementById('ritualHuntBtn');
            btn.style.borderColor = `rgba(${_hexToRgb(color)},0.5)`;
            btn.style.color = color;

            // L'écran « J'ai trouvé ✦ » est supprimé (brief Bellecour, section 1) :
            // la nébuleuse s'affiche directement.
            if (typeof journalLog === 'function') journalLog('nebula_open', { card: card.id });
            ritualAfterHunt();
        }

        function _ritualShowPhase(id) {
            ['ritualHunt','ritualEngrave','ritualReveal'].forEach(pid => {
                const el = document.getElementById(pid);
                el.style.display = 'none';
                el.classList.remove('show','dark');
            });
            const el = document.getElementById(id);
            el.style.display = 'flex';
            requestAnimationFrame(() => requestAnimationFrame(() => {
                el.classList.add('show');
                if (id === 'ritualHunt') setTimeout(() => el.classList.add('dark'), 30);
            }));
        }

        // Routage après « J'ai trouvé ✦ ».
        // La phase incipit a été retirée du parcours : toutes les cartes passent
        // directement à la stabilisation. Les textes `incipit` restent dans les
        // données des cartes, mais ne sont plus affichés nulle part.
        function ritualAfterHunt() {
            if (!_ritualCard) return;
            ritualGoEngrave();
            // Seule la carte tutoriel porte l'ouverture parlée.
            if (_ritualCard.id !== 'ob_tutorial_card') return;
            // La nébuleuse est montrée D'ABORD, le dialogue vient par-dessus : la
            // jeune fille commente ce que le joueur a sous les yeux. Le fond du VN
            // est allégé (vn-over-scene) sans quoi il l'éteindrait à 82 %.
            // Couleurs : nébuleuse #B98CE8, présences #E09AC0, carte #F5B841,
            // types #5FC9E8.
            const ov = document.getElementById('vnOverlay');
            ov.classList.add('vn-over-scene');
            // La consigne de geste se chevauchait avec la boîte de dialogue : on la
            // tient éteinte tant qu'elle parle, elle se rallume à la fermeture — au
            // moment où le joueur doit agir. Opacité forcée en inline : la phase
            // vient d'être affichée, et la transition CSS de .hidden-instr restait
            // bloquée sur sa valeur d'avant.
            const _instr = document.getElementById('ritualInstruction');
            if (_instr) _instr.style.opacity = '0';
            // Section 2 (« La nébuleuse des clefs de la ville ») : répliques du
            // document de dialogues, à la place des anciennes.
            if (typeof _tutoAtteindre === 'function') _tutoAtteindre(2);
            vnShow(_TUTO_LIGNES_S2, () => {
                ov.classList.remove('vn-over-scene');
                if (_instr) _instr.style.opacity = '';
            });
        }

        function ritualGoEngrave() {
            _ritualShowPhase('ritualEngrave');
            _ritualCristalInit();   // moteur de l'artefact (l'ancien, _ritualInitEngrave, est retiré)
        }

        function _ritualGoReveal() {
            if (_ritualEngraveAnimId) {
                cancelAnimationFrame(_ritualEngraveAnimId);
                _ritualEngraveAnimId = null;
            }
            const card  = _ritualCard;
            const info  = SUPERTYPES[card.supertype] || {};
            const color = info.color || '#ffffff';

            // Mettre à jour le contenu de la phase 4
            document.getElementById('ritualReveal').style.setProperty('--ritual-color', color);
            // Nébuleuse révélation
            document.getElementById('ritualReveal').querySelectorAll('.ritual-nebula-layer').forEach(el => {
                el.classList.add(el.classList.contains('ritual-nebula-l3') ? 'vis3' : el.classList.contains('ritual-nebula-l2') ? 'vis2' : 'vis1');
            });
            document.getElementById('ritualRevealGlow').style.background =
                `radial-gradient(ellipse at 50% 45%, ${color}2e 0%, transparent 65%)`;
            document.getElementById('ritualBigCardArt').style.background =
                `linear-gradient(160deg, ${color}44 0%, ${color}14 55%, rgba(8,6,15,0.9) 100%)`;
            if (card.clueIcon || !SUPERTYPES[card.supertype]) document.getElementById('ritualBigIcon').textContent = card.clueIcon || '✦';
            else document.getElementById('ritualBigIcon').innerHTML = supertypePastille(card.supertype, 72);

            // La carte est révélée à son tout premier visuel (niveau 0), quel
            // que soit le niveau qu'elle atteindra ensuite. Repli sur l'icône
            // si la carte n'a pas d'illustration.
            const _revealArt = getCardArtForLevel(card, 0);
            const _revealImg = document.getElementById('ritualBigCardImg');
            const _revealIcon = document.getElementById('ritualBigIcon');
            if (_revealImg) {
                if (_revealArt) {
                    _revealImg.src = _revealArt;
                    _revealImg.style.display = 'block';
                    if (_revealIcon) _revealIcon.style.display = 'none';
                } else {
                    _revealImg.removeAttribute('src');
                    _revealImg.style.display = 'none';
                    if (_revealIcon) _revealIcon.style.display = '';
                }
            }
            document.getElementById('ritualRevealSupertype').textContent = T(info.name || '');   // couleur seule, sans icône
            // Nom sur la plaque et gemme sertie, comme sur la fiche (David, 24/10)
            const _nomPlaque = document.getElementById('ritualRevealCardName');
            _nomPlaque.textContent = card.name;
            _nomPlaque.classList.toggle('title-long', card.name.length > 20);
            _nomPlaque.classList.toggle('title-medium', card.name.length > 12 && card.name.length <= 20);
            _ficheTypeIcone('#ritualReveal', card);
            const _gemRevel = document.getElementById('ritualRevealGem');
            if (_gemRevel) {
                _gemRevel.innerHTML = getRarityGemHTML(card.rarity);
                _gemRevel.style.color = (RARITY_CONFIG[card.rarity] || RARITY_CONFIG.common).color;
            }
            // Lot 4 : rareté par son nom (« Rare »). Collections non affichées : elles
            // sont « à venir » (David, 22/10).
            const _rar = (RARITY_CONFIG[card.rarity] || {}).name || card.rarity || '';
            document.getElementById('ritualRevealCardType').textContent  = [T(card.type || ''), T(_rar)].filter(Boolean).join(' · ');
            document.getElementById('ritualRevealCollections').textContent = '';
            document.getElementById('ritualBigCard').style.boxShadow     =
                `0 0 0 1px ${color}50, 0 0 40px ${color}30, 0 20px 60px rgba(0,0,0,0.7)`;

            // Grappe narrative : plus affichée à la collecte (David, 22/10).
            document.getElementById('ritualNarrativeTag').style.display = 'none';

            _ritualShowPhase('ritualReveal');
            _plaqueAjuster(_nomPlaque);
            setTimeout(_ritualSpawnParticles, 200);
            // L'écran reste affiché jusqu'au prochain tap (cf. _ritualRevealTap).
            _ritualRevealDepuis = Date.now();
        }

        function _ritualSpawnParticles() {
            const container = document.getElementById('ritualCardParticles');
            const color     = SUPERTYPES[_ritualCard?.supertype]?.color || '#ffffff';
            container.innerHTML = '';
            container.style.setProperty('--ritual-color', color);
            for (let i = 0; i < 22; i++) {
                const p     = document.createElement('div');
                p.className = 'ritual-particle';
                const angle = Math.random() * Math.PI * 2;
                const dist  = 55 + Math.random() * 85;
                p.style.setProperty('--px',  `${50 + Math.cos(angle) * 12}%`);
                p.style.setProperty('--py',  `${50 + Math.sin(angle) * 12}%`);
                p.style.setProperty('--tx',  `${Math.cos(angle) * dist}px`);
                p.style.setProperty('--ty',  `${Math.sin(angle) * dist}px`);
                p.style.setProperty('--dur', `${0.5 + Math.random() * 0.8}s`);
                p.style.background    = color;
                p.style.animationDelay = `${Math.random() * 0.25}s`;
                container.appendChild(p);
            }
        }

        function ritualClose() {
            _plongeeRetour();   // test2 (16/11) : la caméra revient au joueur
            _showNearbyConsoles('rituel');
            const card = _ritualCard;
            _ritualCard = null;
            // David (19/10) : carte des clefs recueillie → plus aucun clic possible
            // jusqu'à l'ouverture de sa fiche (section 4, qui pose son propre tunnel).
            if (card && card.id === OB_TUTORIAL_CARD.id && !_obAct2Done) _tutoBloquerTout();
            if (card) setTimeout(() => _obCheckAfterCollect(card), 400);
            ['ritualHunt','ritualEngrave','ritualReveal'].forEach(id => {
                const el = document.getElementById(id);
                el.classList.remove('show','dark');
                setTimeout(() => { el.style.display = 'none'; }, 350);
            });
            // Console d'obtention de la carte supprimée (brief Bellecour, global) :
            // plus de toast « Carte révélée », plus d'accès à la carte par lui.
            // Test Bellecour : la clé donnée par la carte Place Bellecour est
            // retirée (décision du 13/10) ; l'Explorium s'ouvre à la 5e carte
            // (section 17, cf. _tutoSection17).
            // Refresh Explorium : la nouvelle carte = nouvelle source de lumière à sa position
            if (typeof v2RefreshIfOpen === 'function') v2RefreshIfOpen();
            // Pastille "nouveau" si la carte est positionnée dans l'Explorium (apporte un halo)
            if (card && typeof V2_POSITIONS !== 'undefined' && V2_POSITIONS[card.id]
                && typeof showVaultNotification === 'function') {
                showVaultNotification();
            }
        }

        // Helpers
        function _hexToRgb(hex) {
            if (!hex || hex[0] !== '#') return '255,255,255';
            const r = parseInt(hex.slice(1,3),16);
            const g = parseInt(hex.slice(3,5),16);
            const b = parseInt(hex.slice(5,7),16);
            return `${r},${g},${b}`;
        }


