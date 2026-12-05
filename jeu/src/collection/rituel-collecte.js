        // ══════════════════════════════════════════════════════════
        // RITUEL DE COLLECTE
        // ══════════════════════════════════════════════════════════

        let _ritualCard = null;
        let _ritualEngraveAnimId = null;
        let _ritualHoldActive = false;
        let _ritualHoldProgress = 0;
        const RITUAL_HOLD_DURATION = 2800;

        function openCollectRitual(card) {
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
            document.getElementById('ritualBigIcon').textContent         = card.clueIcon || info.symbol || '✦';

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


