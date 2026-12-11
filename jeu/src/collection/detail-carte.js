        // ════════════════════════════════════════════════════════════════
        // Timeline des visuels dans le détail carte
        // Une seule illustration à la fois, qui se transforme sur place.
        // La rangée montre TOUS les états de la carte, y compris ceux qui
        // restent à révéler (pastille en contour) : le joueur sait qu'il y
        // a une suite, sans savoir laquelle.
        // Inerte tant qu'aucune carte ne déclare `artByLevel`.
        // ════════════════════════════════════════════════════════════════
        let _otTlIndex  = -1;    // visuel affiché (-1 = pas encore initialisé)
        let _otTlCardId = '';    // carte à laquelle _otTlIndex se rapporte
        let _otTlPendingReveal = -1;   // état fraîchement débloqué, à animer au prochain build

        // Nombre total d'états de la carte (débloqués ou non)
        function _otTlTotal(card) {
            if (!card) return 0;
            return Array.isArray(card.artByLevel) ? card.artByLevel.length : OT_NIVEAUX_AUTO;
        }

        function _otTlBuild(card, opts) {
            opts = opts || {};
            const holder  = document.getElementById('cardArtContainer');
            const artArea = document.querySelector('.card-art-area');
            if (!holder || !artArea) return;

            const total = _otTlTotal(card);
            if (total < 2) {                       // carte à visuel unique → pas de rangée
                artArea.querySelectorAll('.ot-tl').forEach(el => el.remove());
                holder.querySelectorAll('.ot-morph').forEach(el => el.remove());
                _otTlPendingReveal = -1;
                _otAppliquerEtatAuto(card, 0);
                return;
            }

            // Dernier état débloqué : le visuel i l'est si le niveau l'a atteint
            const maxUnlocked = Math.min(total, _otVisualCount(card)) - 1;

            // Nouvelle carte → on se cale sur son état courant. Sinon on garde le
            // visuel que le joueur consultait.
            if (_otTlCardId !== card.id || _otTlIndex < 0) {
                _otTlCardId = card.id;
                _otTlIndex  = maxUnlocked;
            }
            if (_otTlIndex > maxUnlocked) _otTlIndex = maxUnlocked;
            if (_otTlIndex < 0) _otTlIndex = 0;

            const revealIdx = _otTlPendingReveal;
            _otTlPendingReveal = -1;

            // ── Rangée : pastille, trait, pastille, trait, pastille…
            // Elle vit dans la boîte de dialogue, sous le texte.
            const flavor = document.getElementById('cardFlavorZone');
            let tl = artArea.querySelector('.ot-tl');
            if (!tl) {
                tl = document.createElement('div');
                tl.className = 'ot-tl';
            }
            const tlHost = flavor || artArea;
            if (tl.parentElement !== tlHost) tlHost.appendChild(tl);

            if (tl.children.length !== total * 2 - 1) {
                tl.innerHTML = '';
                for (let i = 0; i < total; i++) {
                    if (i > 0) {
                        const seg = document.createElement('span');
                        seg.className = 'ot-tl-seg';
                        seg.dataset.seg = String(i);      // segment menant à la pastille i
                        tl.appendChild(seg);
                    }
                    const node = document.createElement('button');
                    node.className = 'ot-tl-node';
                    node.type = 'button';
                    node.dataset.idx = String(i);
                    node.addEventListener('click', (e) => { e.stopPropagation(); _otTlSelect(i); });
                    tl.appendChild(node);
                }
            }

            // ── État de chaque pastille et de chaque trait
            tl.querySelectorAll('.ot-tl-node').forEach(node => {
                const i = Number(node.dataset.idx);
                const unlocked = i <= maxUnlocked;
                node.classList.toggle('locked', !unlocked);
                node.classList.toggle('active', unlocked && i === _otTlIndex);
                node.setAttribute('aria-label', unlocked
                    ? TF('Voir le visuel %1', i + 1)
                    : TF('Visuel %1 — pas encore révélé', i + 1));
                node.setAttribute('aria-disabled', unlocked ? 'false' : 'true');
                if (i === revealIdx) {
                    node.classList.remove('unlocking');
                    void node.offsetWidth;                 // relance l'animation
                    node.classList.add('unlocking');
                    node.addEventListener('animationend', () => node.classList.remove('unlocking'), { once: true });
                }
            });
            tl.querySelectorAll('.ot-tl-seg').forEach(seg => {
                seg.classList.toggle('dim', Number(seg.dataset.seg) > maxUnlocked);
            });

            // ── Illustration affichée
            const artImg = document.getElementById('cardArtImg');
            const src    = getCardArtForLevel(card, _otTlIndex);
            if (artImg && src) {
                if (opts.morph) _otTlMorph(holder, artImg, src);
                else { artImg.src = src; artImg.style.opacity = '1'; artImg.style.display = 'block'; }
            }
            // États automatiques : le changement de classe fait la transition (filtre).
            _otAppliquerEtatAuto(card, _otTlIndex);
        }

        // Tap sur une pastille
        function _otTlSelect(i) {
            if (!selectedCard) return;
            const maxUnlocked = Math.min(_otTlTotal(selectedCard), _otVisualCount(selectedCard)) - 1;

            if (i > maxUnlocked) {
                // État pas encore révélé : on le signale sans rien changer.
                // Le refus est porté par l'animation de la pastille ; le toast
                // n'apparaît que si un afficheur générique existe.
                const node = document.querySelector('.ot-tl .ot-tl-node[data-idx="' + i + '"]');
                if (node) {
                    node.classList.remove('refused');
                    void node.offsetWidth;
                    node.classList.add('refused');
                    node.addEventListener('animationend', () => node.classList.remove('refused'), { once: true });
                }
                if (typeof showToast === 'function') showToast("Cette version n'est pas encore révélée.");
                return;
            }
            if (i === _otTlIndex || i < 0) return;
            _otTlIndex = i;
            _otTlBuild(selectedCard, { morph: true });
        }

        // Transformation sur place : le nouveau visuel se substitue à l'ancien
        function _otTlMorph(holder, artImg, src) {
            if (!holder || !artImg || !src) return;
            if (artImg.getAttribute('src') === src) return;
            holder.querySelectorAll('.ot-morph').forEach(el => el.remove());

            const layer = document.createElement('div');
            layer.className = 'ot-morph';
            layer.style.backgroundImage = 'url("' + src + '")';
            holder.appendChild(layer);
            requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('in')));

            setTimeout(() => {
                artImg.src = src;
                artImg.style.opacity = '1';
                artImg.style.display = 'block';
                // Retrait à la frame suivante : la couche masque le remplacement
                requestAnimationFrame(() => requestAnimationFrame(() => layer.remove()));
            }, 320);
        }

        // Passage de niveau : si un état se débloque, on le note pour l'animer au
        // prochain build. La carte affichée ne change pas — c'est au joueur d'aller
        // voir ce qui vient d'apparaître.
        function _otTlOnLevelUp(card, levelBefore) {
            if (!card) return;
            const newIdx = levelBefore + 1;
            if (newIdx < _otTlTotal(card)) _otTlPendingReveal = newIdx;
        }

        function openCardDetail(card) {
            if (card) journalEvenement('card_opened', { carte: card.id });
            // David, 19/10 : une carte consultée, d'où que ce soit, n'est plus
            // « NEW » ni dans la Collection ni dans l'Explorium.
            if (card && collectedCards.includes(card.id)) {
                _seenCardIds.add(card.id);
                if (!v2CartesVues[card.id]) {
                    v2CartesVues[card.id] = true;
                    try { rafraichirPastilleExplorium(); } catch (e) {}
                    try { if (document.getElementById('voutV2Screen')?.classList.contains('show')) { v2RenderNodes(); v2RenderGrappesStrip(); } } catch (e) {}
                }
                try { saveProgress(); } catch (e) {}
            }
            _cacherConsoles();   // cf. _isAnyScreenOpen
            _obOnOpenCardDetail();
            selectedCard = card;
            _obVerifierOrbe();   // carte vide + orbe au sac : Clara présente l'orbe
            cardDetailOpenedFromBag = false;
            if (!_cardDetailSource) _cardDetailSource = null; // conserve si setté avant l'appel
            if (!cardLevels[card.id]) {
                cardLevels[card.id] = { level: 0, experience: 0, dustSpent: 0, heartsDone: {0:[],1:[],2:[]} };
            }
            // Visuel affiché : le dernier état débloqué à la première ouverture,
            // puis celui que le joueur consultait. _otTlBuild refait le même
            // calcul juste après ; on le pose ici pour éviter un flash.
            const _otMax = Math.max(0, _otVisualCount(card) - 1);
            const _otIdx = (_otTlCardId === card.id && _otTlIndex >= 0)
                ? Math.min(_otTlIndex, _otMax)
                : _otMax;
            const artImg = document.getElementById('cardArtImg');
            const artEmoji = document.getElementById('cardArtEmoji');
            if (artImg && artEmoji) {
                const artSrc = getCardArtForLevel(card, _otIdx);
                if (artSrc) { artImg.src = artSrc; artImg.style.opacity = '1'; artImg.style.display = 'block'; artEmoji.style.display = 'none'; }
                else { artImg.style.display = 'none'; artEmoji.style.display = 'block'; }
            }
            _otAppliquerEtatAuto(card, _otIdx);   // états automatiques, sans flash
            const typeIcon = _typeIcone(card);
            _ficheTypeIcone('#cardDetailView', card);
            const typePin = document.getElementById('cardTypePin');
            if (typePin) {
                typePin.innerHTML = typeIcon;
                // Fond de l'épingle : couleur du supertype de la carte (David, 19/10).
                const _st = card.supertype && SUPERTYPES[card.supertype];
                typePin.style.background = _st
                    ? 'linear-gradient(135deg, rgba(255,255,255,0.14) 0%, rgba(0,0,0,0.16) 100%), ' + _st.color
                    : '';
                typePin.setAttribute('aria-label', TF('Type de carte : %1', T(card.type)));
            }
            if (!cardLevels[card.id]) cardLevels[card.id] = { level: 0, experience: 0, dustSpent: 0 };
            const _hdrTitle = document.getElementById('cardDetailHeaderTitle');
            if (_hdrTitle) _hdrTitle.textContent = card.name;
            const _acq = document.getElementById('cardAcquisDate');
            if (_acq) {
                const t = cardAcquisDates[card.id] || (collectedCards.includes(card.id) && !(card.id in cardAcquisDates) ? Date.now() : 0);
                _acq.textContent = TF("Date d'acquisition : %1", t
                    ? new Date(t).toLocaleDateString(CURRENT_LANG === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
                    : T('inconnue'));
            }
            const nameEl = document.getElementById('cardDetailName');
            nameEl.textContent = card.name;
            nameEl.classList.remove('title-long', 'title-medium');
            if (card.name.length > 20) nameEl.classList.add('title-long');
            else if (card.name.length > 12) nameEl.classList.add('title-medium');
            _plaqueAjuster(nameEl);
            document.getElementById('cardCategory').textContent = card.type;
            if (card.supertype) {
                const info = SUPERTYPES[card.supertype];
                const badge = document.getElementById('cardSupertypeBadge');
                if (badge) {
                    badge.innerHTML = supertypeGlyphe(card.supertype);
                    badge.className = `card-supertype-badge supertype-${card.supertype}`;
                }
                const badge2 = document.getElementById('cardSupertypeBadge2');
                const artArea = document.querySelector('.card-art-area');
                const frame = document.querySelector('.card-frame');
                if (card.supertype2) {
                    const info2 = SUPERTYPES[card.supertype2];
                    if (badge2) {
                        badge2.innerHTML = supertypeGlyphe(card.supertype2);
                        badge2.className = `card-supertype-badge2 supertype-${card.supertype2}`;
                        badge2.classList.remove('hidden');
                    }
                } else {
                    if (badge2) badge2.classList.add('hidden');
                }
                // Couleur supertype sur le frame (contour) — jamais modifiée par le skin
                if (frame) {
                    if (card.supertype2) {
                        const info2 = SUPERTYPES[card.supertype2];
                        frame.style.background = `linear-gradient(to right, ${info.color}55 50%, ${info2.color}55 50%)`;
                    } else {
                        frame.style.background = `linear-gradient(135deg, ${info.color}44 0%, ${info.color}77 100%)`;
                    }
                }
                // Skin appliqué à l'intérieur (zone d'art uniquement)
                applyCurrentSkinToFrame();
            }
            document.getElementById('cardDetailDustCounter').textContent = memorialDust;
            const _orbesEl1 = document.getElementById('cardDetailOrbesCounter');
            if (_orbesEl1) _orbesEl1.textContent = (bagInv.orbes || 0);
            // Lien histoire dans le détail
            const cardStoryEl = document.getElementById('cardStoryLink');
            if (cardStoryEl) {
                const linkedSub = MINDMAP_ZONES.find(sub => sub.requiredCards.includes(card.id));
                if (linkedSub) {
                    const isUnlocked = linkedSub.requiredCards.every(cid => collectedCards.includes(cid));
                    cardStoryEl.style.display = 'flex';
                    cardStoryEl.innerHTML = isUnlocked
                        ? '<span style="color:#fbbf24">✦</span><span>Fragment de <em>' + linkedSub.title + '</em> — <span style="color:#fbbf24">Débloqué</span></span>'
                        : '<span style="color:rgba(196,181,253,0.8)">🗺️</span><span>Contribue à <em>' + linkedSub.title + '</em></span>';
                } else {
                    cardStoryEl.style.display = 'none';
                }
            }
            updateCardLevelDisplay();
            // Recaler l'index du carrousel skins sur le skin actif de la nouvelle carte
            try { _skinCarouselIndex = _findActiveSkinIndex(); } catch(e) { _skinCarouselIndex = 0; }
            switchTabProgrammatically('card');
            // Relancer l'animation d'entrée
            const inner = document.querySelector('.card-detail-inner');
            if (inner) {
                inner.classList.remove('animate-in');
                void inner.offsetWidth; // reflow
                inner.classList.add('animate-in');
            }
            document.getElementById('cardDetailView').classList.add('show');
            document.getElementById('cardDetailView').classList.toggle('fiche-seule',
                !collectedCards.includes(card.id) || _ficheCartesVoisines().length < 2
                || (typeof _obGuide === 'object' && _obGuide.active));
            // Injecter le flavor text d'ambiance dans la zone basse de la carte
            setCardFlavorText(CARD_FLAVOR_TEXTS[card.id] || DEFAULT_FLAVOR);
            // Rangée des visuels : construite après le flavor text, dans lequel
            // elle vient se loger.
            requestAnimationFrame(() => _otTlBuild(card));
            updateJournalBlink();
            // Couche 4 — déclencheur passif
            setTimeout(() => _triggerPassiveDialogue(card), 600);
            // Rafraîchir périodiquement la jauge d'énergie / le timer de repos
            if (window._cardEnergyTimer) { clearInterval(window._cardEnergyTimer); }
            window._cardEnergyTimer = setInterval(() => {
                if (document.getElementById('cardDetailView').classList.contains('show')) {
                    updateCardLevelDisplay();
                } else {
                    clearInterval(window._cardEnergyTimer); window._cardEnergyTimer = null;
                }
            }, 30000); // toutes les 30s suffit
        }

        function handleCardDetailBackdropClick(e) {
            // Fermer si clic sur le backdrop (pas sur le contenu intérieur)
            if (e.target !== document.getElementById('cardDetailView')) return;
            // Les côtés ramènent toujours à l'écran précédent ; la mappe a son
            // bouton (David, 24/10).
            closeCardDetail();
        }

        // Flèches de part et d'autre de la fiche (David, 21/11) : carte précédente
        // / suivante parmi les cartes collectées, par ordre alphabétique (celui
        // de la Collection, sans le tri « Nouvelles » qui bougerait à chaque
        // carte consultée). On boucle aux extrémités.
        function _ficheCartesVoisines() {
            const vues = new Set();
            const liste = getAllCards().filter(c => collectedCards.includes(c.id) && !vues.has(c.id) && vues.add(c.id));
            if (typeof OB_TUTORIAL_CARD === 'object' && collectedCards.includes(OB_TUTORIAL_CARD.id) && !vues.has(OB_TUTORIAL_CARD.id)) liste.push(OB_TUTORIAL_CARD);
            return liste.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
        }
        function ficheCarteVoisine(sens) {
            if (!selectedCard) return;
            if (typeof _obGuide === 'object' && _obGuide.active) return;
            const liste = _ficheCartesVoisines();
            if (liste.length < 2) return;
            const i = Math.max(0, liste.findIndex(c => c.id === selectedCard.id));
            openCardDetail(liste[(i + sens + liste.length) % liste.length]);
        }

        // Ferme tous les écrans empilés et rend la mappe.
        function retourMappe() {
            const carnet = document.getElementById('journalScreen');
            if (carnet && carnet.classList.contains('show')) closeJournalScreen();
            closeCardDetail();
            // Fiche ouverte depuis la planche : closeCardDetail vient de la rouvrir.
            const planche = document.getElementById('verriereScreen');
            if (planche && planche.classList.contains('show')) fermerVerriere();
            const sac = document.getElementById('bagScreen');
            if (sac && sac.classList.contains('show')) closeBagScreen();
            closeCollections();
            closeMindmap();
        }

        // Bouton Collection de la fiche carte : on referme tout comme pour la
        // mappe, puis on ouvre la Collection (onglet en cours).
        function allerCollection() {
            retourMappe();
            openCollections();
        }

        function closeCardDetail() {
            // Annuler tout preview de skin non validé avant de quitter
            try { _cancelSkinPreviewIfAny(); } catch(e) {}
            document.getElementById('cardDetailView').classList.remove('show');
            if (typeof _obGuide === 'object' && _obGuide.active) setTimeout(() => _obGuideRefresh(), 120);
            // Si on était venu depuis une modale grappe, la rouvrir au retour
            if (window._reopenGrappeQuestModalId) {
                const id = window._reopenGrappeQuestModalId;
                window._reopenGrappeQuestModalId = null;
                _cardDetailSource = null;
                selectedCard = null;
                setTimeout(() => openGrappeQuestModal(id), 80);
                return;
            }
            const src = _cardDetailSource;
            _cardDetailSource = null;
            selectedCard = null;

            // Restauration inconditionnelle. Ces deux écrans sont neutralisés à
            // l'ouverture de la fiche (ils servent de fond) et n'étaient rendus
            // qu'à la branche correspondante : si la source changeait entre
            // temps, la Collection restait visible mais morte au toucher.
            const _cp = document.getElementById('collectionsPanel');
            if (_cp) _cp.style.pointerEvents = '';
            const _mm = document.getElementById('mindmapScreen');
            if (_mm) _mm.style.pointerEvents = '';

            if (src === 'bag' || cardDetailOpenedFromBag) {
                cardDetailOpenedFromBag = false;
                document.getElementById('bagScreen').classList.add('show');
            } else if (src === 'mindmap') {
                // Rétablir les interactions sur la mindmap (toujours visible en fond)
                const ms = document.getElementById('mindmapScreen');
                if (ms) ms.style.pointerEvents = '';
            } else if (src === 'voutV2') {
                // V2 reste visible derrière, refresh au cas où l'état a changé
                if (typeof v2RefreshIfOpen === 'function') v2RefreshIfOpen();
                // Si des lumens ont été gagnés (level up de carte), lancer la séquence cinématique
                if (typeof v2OnReturnToExplorium === 'function') v2OnReturnToExplorium();
            } else if (src === 'verriere') {
                // Prérequis ouvert depuis le volet de la planche : on y revient
                _verriereRetourDeCarte();
            } else if (src === 'collections') {
                // Rétablir les interactions sur la collection (toujours visible en fond)
                const panel = document.getElementById('collectionsPanel');
                if (panel) panel.style.pointerEvents = '';
            }
            // 'reveal' et null : on reste sur la mappe, rien à restaurer
        }

        // Plaque du nom (fiche et Carte obtenue) : le palier de taille ne suffit
        // pas toujours à tenir sur une ligne ; la police descend alors par demi-pixel
        // jusqu'à 72 % du palier, jamais sous 11 px. Au-delà seulement, le nom passe
        // sur deux lignes et la plaque s'allonge vers le bas.
        function _plaqueAjuster(el) {
            if (!el) return;
            el.style.fontSize = '';
            el.style.whiteSpace = 'nowrap';
            const cs = getComputedStyle(el);
            // Largeur du texte mesurée par un Range (scrollWidth ne compte pas la
            // marge intérieure d'un conteneur flex), ramenée hors transformation :
            // le cadre de Carte obtenue est encore en scale() quand on l'appelle.
            const k = el.getBoundingClientRect().width / (el.offsetWidth || 1) || 1;
            const dispo = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
            const rg = document.createRange();
            rg.selectNodeContents(el);
            const trop = () => rg.getBoundingClientRect().width / k > dispo + 0.5;
            let taille = parseFloat(cs.fontSize);
            const mini = Math.max(taille * 0.72, 11);
            while (trop() && taille > mini) {
                taille -= 0.5;
                el.style.fontSize = taille + 'px';
            }
            if (trop()) el.style.whiteSpace = '';
        }

        function getRarityGemHTML(rarity) {
            const cfg = RARITY_CONFIG[rarity] || RARITY_CONFIG.common;
            if (cfg.shape === 'triangle') {
                // SVG triangle sans contour
                return `<svg width="28" height="24" viewBox="0 0 28 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <polygon points="14,1 27,23 1,23" fill="${cfg.color}"/>
                </svg>`;
            }
            return `<div class="gem-${cfg.shape}" style="background: ${cfg.color};"></div>`;
        }

        function getExpNeeded(card, level) {
            const rarity = card.rarity || 'common';
            const cfg = RARITY_CONFIG[rarity] || RARITY_CONFIG['common'];
            return cfg.exp[level] || 0;
        }

        // Met à jour le clignotement du bouton Carnet :
        // clignote UNIQUEMENT si la carte sélectionnée a des entrées non révélées
        function updateCardDetailOrbesDisplay() {
            const el = document.getElementById('cardDetailOrbesCounter');
            if (el) el.textContent = (bagInv.orbes || 0);
        }

        // Précharge le PNG du carnet une seule fois ; si dispo, on bascule en background-image
        (function _preloadCarnetIcon(){
            try {
                const img = new Image();
                img.onload = function() {
                    const btn = document.getElementById('journalTabBtn');
                    if (btn) btn.classList.add('has-png');
                };
                img.onerror = function() { /* silencieux : on garde l'emoji */ };
                img.src = './main/img/Cards/Carnet.webp';
            } catch(e) { /* fallback emoji par défaut, rien à faire */ }
        })();

        /* ══ Œil « observer » : la carte en plein écran, sans aucun élément d'UI ══
           On réutilise l'illustration déjà résolue dans #cardArtImg (niveau, skin,
           morph OT compris) pour rester en phase avec ce que le joueur voit. */
        function openCardFullscreen(event) {
            if (event) event.stopPropagation();
            const view = document.getElementById('cardFullscreenView');
            if (!view) return;
            // Sécurité : un ancêtre transformé casserait le position:fixed
            if (view.parentElement !== document.body) document.body.appendChild(view);

            const img      = document.getElementById('cardFullscreenImg');
            const emoji    = document.getElementById('cardFullscreenEmoji');
            const artImg   = document.getElementById('cardArtImg');
            const artEmoji = document.getElementById('cardArtEmoji');
            const src = artImg ? artImg.getAttribute('src') : '';
            const artVisible = !!(artImg && src && getComputedStyle(artImg).display !== 'none');

            if (artVisible) {
                img.src = src;
                img.style.display = '';
                emoji.style.display = 'none';
            } else {
                // Pas d'illustration : on reprend l'emoji de la carte
                img.removeAttribute('src');
                img.style.display = 'none';
                emoji.textContent = artEmoji ? artEmoji.textContent : '👤';
                emoji.style.display = '';
            }
            view.classList.add('show');
        }

        function closeCardFullscreen() {
            const view = document.getElementById('cardFullscreenView');
            if (view) view.classList.remove('show');
        }

        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            const view = document.getElementById('cardFullscreenView');
            if (view && view.classList.contains('show')) {
                closeCardFullscreen();
                e.stopPropagation();
            }
        }, true);

        function updateJournalBlink() {
            const btn = document.getElementById('journalTabBtn');
            if (!btn) return;
            const cardId = selectedCard ? selectedCard.id : null;
            const entries = cardId ? (cardJournalEntries[cardId] || []) : [];
            const hasUnrevealed = entries.some(e => e._revealed === false && e._available !== false);
            // Nouveau bouton PNG : classe 'has-new' (legacy : 'journal-tab-blink' conservée pour compat)
            btn.classList.toggle('has-new', hasUnrevealed);
            btn.classList.toggle('journal-tab-blink', hasUnrevealed);
        }

        function updateCardLevelDisplay() {
            if (!selectedCard) return;
            updateCardDetailOrbesDisplay();   // lot 1.4 : même lecture que le bouton d'orbe
            const cl = cardLevels[selectedCard.id] || { level: 0, experience: 0 };
            // David, 19/10 : pas de « Niveau 3 » affiché, le dernier palier s'appelle MAX
            document.getElementById('cardLevelDisplay').textContent = cl.level >= MAX_LEVEL ? T('Niveau MAX') : TF('Niveau %1', cl.level);
            document.getElementById('cardRarityGemFlavor').innerHTML = getRarityGemHTML(selectedCard.rarity);
            const gemEl = document.getElementById('cardRarityGemFlavor');
            gemEl.style.color = (RARITY_CONFIG[selectedCard.rarity] || RARITY_CONFIG.common).color;   // halo
            if (cl.level >= MAX_LEVEL) gemEl.classList.add('gem-max');
            else gemEl.classList.remove('gem-max');

            // ── Mise à jour de la jauge d'énergie ──
            const energyState = getCardEnergyState(selectedCard.id);
            const energyMax = getCardEnergyMax(selectedCard.id);
            const energyRow = document.getElementById('cardEnergyRow');
            const restHint = document.getElementById('cardRestHint');
            if (energyRow) {
                const smiley = document.getElementById('cardEnergySmiley');
                const label = document.getElementById('cardEnergyLabel');
                const barsContainer = document.getElementById('cardEnergyBars');
                if (smiley) smiley.textContent = getEnergySmiley(energyState.value, energyMax);
                if (label) label.textContent = getEnergyLabel(energyState.value, energyMax);
                // Re-créer les barres si le nombre a changé (changement de niveau de carte)
                if (barsContainer && barsContainer.children.length !== energyMax) {
                    barsContainer.innerHTML = '';
                    for (let i = 0; i < energyMax; i++) {
                        const bar = document.createElement('div');
                        bar.className = 'card-energy-bar';
                        barsContainer.appendChild(bar);
                    }
                }
                // Mettre à jour l'état "filled / tired" de chaque barre
                if (barsContainer) {
                    const bars = barsContainer.querySelectorAll('.card-energy-bar');
                    const ratio = energyMax > 0 ? energyState.value / energyMax : 0;
                    bars.forEach((bar, i) => {
                        bar.classList.remove('filled', 'tired');
                        if (i < energyState.value) {
                            // Rouge/jaune quand presque épuisée (ratio < 0.3)
                            bar.classList.add(ratio < 0.3 ? 'tired' : 'filled');
                        }
                    });
                }
            }

            const btn = document.getElementById('addExpBtn');
            btn.classList.remove('btn-rest', 'btn-orb');
            // Hint caché par défaut
            if (restHint) { restHint.style.display = 'none'; restHint.innerHTML = ''; }

            if (cl.level >= MAX_LEVEL) {
                document.getElementById('cardExpDisplay').textContent = 'MAX';
                document.getElementById('cardExpBar').style.width = '100%';
                btn.disabled = true;
                btn.textContent = '✨ Niveau maximum atteint';
                return;
            }
            const needed = getExpNeeded(selectedCard, cl.level);
            const xpFull = cl.experience >= needed;
            // Section 5 : l'icône de la poussière remplace l'ancien cœur 💜.
            document.getElementById('cardExpDisplay').innerHTML = `${cl.experience}/${needed} ${_CARTE_ICONE_POUSSIERE}`;
            document.getElementById('cardExpBar').style.width = `${Math.min(1, cl.experience / needed) * 100}%`;
            if (xpFull) {
                const cardEntries = cardJournalEntries[selectedCard.id] || [];
                const levelEntries = cardEntries.filter(e => e.level === cl.level);
                const allRevealed = levelEntries.length === 0 || levelEntries.every(e => e._revealed);

                if (!allRevealed) {
                    btn.disabled = true;
                    btn.onclick = null;
                    const unrevealed = levelEntries.filter(e => !e._revealed).length;
                    // i18n : le pluriel est porté par la chaîne entière (le « (s) »
                // français n'a pas d'équivalent anglais).
                btn.textContent = `📖 ${unrevealed} ` + T(unrevealed > 1
                    ? 'entrées à dévoiler avant de progresser'
                    : 'entrée à dévoiler avant de progresser');
                } else {
                    btn.disabled = false;
                    btn.onclick = () => { placeOrbe(); };
                    btn.textContent = '✨ Clôturer le chapitre';
                    _chapPleinParler(selectedCard, cl.level);   // section 23
                }
            } else {
                const cfg = RARITY_CONFIG[selectedCard.rarity] || RARITY_CONFIG.common;
                const increment = cfg.increment || 20;
                const canAdd = memorialDust >= increment;

                // Si la carte est épuisée → mode orbe + invitation discrète
                if (energyState.value <= 0) {
                    const hasOrb = bagInv.orbes > 0;
                    const timeLeft = getCardEnergyTimeLeft(selectedCard.id);

                    // Texte d'invitation discret au lieu d'un mur temporel
                    if (restHint) {
                        restHint.style.display = 'block';
                        if (hasOrb) {
                            restHint.innerHTML = 'La mémoire infuse. Ravive-la avec une orbe.<span class="card-rest-timer">' + TF('elle reviendra à elle dans %1', formatTimeLeft(timeLeft)) + '</span>';
                        } else {
                            restHint.innerHTML = 'La mémoire infuse. Explore ailleurs en attendant.<span class="card-rest-timer">' + TF('elle reviendra à elle dans %1', formatTimeLeft(timeLeft)) + '</span>';
                        }
                    }

                    // Bouton : si orbe disponible, on l'utilise. Sinon, désactivé mais pas culpabilisant
                    if (hasOrb) {
                        btn.disabled = false;
                        btn.onclick = useOrbOnCard;
                        btn.classList.add('btn-orb');
                        btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" style="display:inline-block;vertical-align:middle;margin-right:6px;" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="orbBtnGrad" cx="35%" cy="35%" r="65%"><stop offset="0%" stop-color="#cffafe"/><stop offset="55%" stop-color="#06b6d4"/><stop offset="100%" stop-color="#164e63"/></radialGradient></defs><circle cx="12" cy="12" r="9" fill="url(#orbBtnGrad)"/><circle cx="9" cy="9" r="2.5" fill="rgba(255,255,255,0.6)"/></svg>Utiliser une orbe';
                    } else {
                        btn.disabled = true;
                        btn.onclick = null;
                        btn.classList.add('btn-rest');
                        btn.textContent = '✨ Aucune orbe disponible';
                    }
                } else {
                    btn.disabled = !canAdd;
                    btn.onclick = canAdd ? addExperience : null;
                    // Section 5 : icône de la poussière au lieu du cœur 💜 (le libellé
                    // reste un nœud texte à part, traduit par la table).
                    btn.innerHTML = _CARTE_ICONE_POUSSIERE + '<span></span>';
                    btn.lastChild.textContent = canAdd
                        ? T('Donner de la poussière')
                        : TF('Poussière insuffisante (%1/%2)', memorialDust, increment);
                }
            }
        }

        // ── État interne dialogue ──
        // dustGivenThisLevel[cardId] = nb de fois qu'on a donné de la poussière au niveau courant
        // heartUnlocked[cardId][level][heartIdx] = true si cette ligne cœur est débloquée
        const dustGivenThisLevel = {};
        const heartUnlocked = {};

        // ── Simulation temporelle pour les tests ──
        // _timeOffset simule une absence : on soustrait du lastVisit pour le faire paraître plus vieux
        let _timeOffset = 0;

        function simulateTimeOffset(ms) {
            _timeOffset = ms;
            const label = document.getElementById('timeOffsetLabel');
            if (label) {
                if (ms === 0) label.textContent = 'Décalage actuel : aucun';
                else if (ms < 3600000) label.textContent = `Décalage actuel : −${Math.round(ms/60000)} min`;
                else label.textContent = `Décalage actuel : −${Math.round(ms/3600000)}h`;
            }
            showToast('⏱ ' + (ms === 0 ? 'Temps réel rétabli' : label.textContent));
        }
        // { cardId: { lastVisit: timestamp, revealedCount: n, newTriviaAvailable: bool } }
        let _cardDialogueState = {};

        function _cdState(cardId) {
            if (!_cardDialogueState[cardId]) _cardDialogueState[cardId] = { lastVisit: 0, revealedCount: 0, newTriviaAvailable: false };
            return _cardDialogueState[cardId];
        }

        // Rafraîchit le point violet sur la vignette d'une carte dans la collection
        function _refreshCardDot(cardId) {
            const dots = document.querySelectorAll(`.card-item[data-card-id="${cardId}"] .trivia-dot`);
            const state = _cdState(cardId);
            dots.forEach(dot => { dot.style.display = state.newTriviaAvailable ? 'block' : 'none'; });
        }

        function getCardDialogueLines(cardId, level) {
            // Compatibilité ascendante — retourne les lignes du niveau donné
            const lines = CARD_DIALOGUES[cardId] || CARD_DIALOGUES['_default'];
            return Array.isArray(lines) ? lines.filter(l => l.level === level) : [];
        }

        function getHeartLines(cardId, level) {
            return getCardDialogueLines(cardId, level).filter(l => l.heart);
        }

        // Pool trivia actif selon progression — s'accumule avec le niveau et les révélations
        function getTriviaPool(cardId) {
            const lines   = CARD_DIALOGUES[cardId] || CARD_DIALOGUES['_default'];
            if (!Array.isArray(lines)) return [];
            const cl       = cardLevels[cardId] || { level: 0 };
            const curLevel = Math.min(cl.level, 2);
            const revealed = (cardJournalEntries[cardId] || []).filter(e => e._revealed).length;
            return lines.filter(l =>
                !l.heart &&
                (l.minLevel === undefined || l.minLevel <= curLevel) &&
                (l.minRevealed === undefined || l.minRevealed <= revealed)
            );
        }

        // ── Couche 1 — Clic sur l'illustration (trivia libre, organique) ──
        function showClickDialogue() {
            if (!selectedCard) return;
            const cardId = selectedCard.id;

            const pool = getTriviaPool(cardId);
            if (!pool.length) return;

            if (!cardDialogueIndex[cardId]) cardDialogueIndex[cardId] = {};
            const key = 'triviaPool';
            const idx = cardDialogueIndex[cardId][key] || 0;
            const line = pool[idx % pool.length];
            cardDialogueIndex[cardId][key] = (idx + 1) % pool.length;

            // Marquer les nouvelles trivias comme vues → efface le point sur la vignette
            _cdState(cardId).newTriviaAvailable = false;
            _refreshCardDot(cardId);

            showBubble(line.text, 'trivia');
            saveProgress();
        }

        // ── Couche 2 — Poussière franchit un seuil (bulle automatique) ──
        // Appelée depuis showDustDialogue quand une entrée devient disponible
        function _triggerLayer2(cardId, entryType) {
            if (!selectedCard || selectedCard.id !== cardId) return;
            const lines = _getLayer2Lines(cardId, entryType);
            const text  = lines[Math.floor(Math.random() * lines.length)];
            setTimeout(() => showBubble(text, 'heart'), 500);
        }

        // ── Couche 3 — Retour du carnet (bulle automatique selon delta) ──
        // Appelée depuis closeJournalScreen
        function _triggerLayer3(cardId, delta, totalRevealed, totalEntries) {
            if (!selectedCard || selectedCard.id !== cardId) return;
            let text;
            if (delta === 0) return;
            if (totalRevealed >= totalEntries && totalEntries > 0) {
                // Chapitre complet
                const lines = [
                    "Tu as tout vu. Je ne sais pas quoi penser de ça.",
                    "C'est tout. Tu connais tout ce que j'ai accepté de montrer.",
                    "Voilà. Tu as tout. Est-ce que ça te suffit ?"
                ];
                text = lines[Math.floor(Math.random() * lines.length)];
            } else if (delta >= 2) {
                // Session intensive
                const lines = [
                    "Tu as passé du temps avec moi ce soir.",
                    "Tu as regardé. Vraiment regardé.",
                    "Plusieurs choses à la fois. Tu es curieux, toi."
                ];
                text = lines[Math.floor(Math.random() * lines.length)];
            } else {
                // Delta = 1 — fallback générique, les lignes spécifiques viennent des données
                const fallbacks = {
                    visual: ["Cette image... oui. Je reconnais ça.", "Tu l'as vue, maintenant."],
                    audio:  ["Ce son. Je ne pensais pas le réentendre.", "Tu as libéré quelque chose là."],
                    text:   ["Oui. C'est bien ce que j'ai dit.", "Ces mots... je les reconnais."]
                };
                const type = window._lastRevealedType || 'text';
                const pool = fallbacks[type] || fallbacks.text;
                text = pool[Math.floor(Math.random() * pool.length)];
            }
            // Marquer les nouvelles trivias dispo (le milestone génère du nouveau contenu)
            _cdState(cardId).newTriviaAvailable = true;
            _refreshCardDot(cardId);
            setTimeout(() => showBubble(text, 'heart'), 600);
        }

        // ── Couche 4 — Ouverture passive de la fiche ──
        function _triggerPassiveDialogue(card) {
            if (!card) return;
            const cardId = card.id;
            const state  = _cdState(cardId);
            const now    = Date.now();
            const revealed = (cardJournalEntries[cardId] || []).filter(e => e._revealed).length;
            const firstVisitEver = state.lastVisit === 0;

            // _timeOffset simule une absence pour les tests
            const effectiveLastVisit = state.lastVisit - _timeOffset;
            const longAbsence = !firstVisitEver && (now - effectiveLastVisit) > 3 * 60 * 60 * 1000;

            state.lastVisit     = now;
            state.revealedCount = revealed;

            // Pas de dialogue à la toute première ouverture d'une carte jamais visitée
            if (firstVisitEver) return;

            if (longAbsence) {
                const lines = revealed > 0
                    ? ["Tu as mis du temps.", "Te revoilà.", "Je me demandais si tu reviendrais."]
                    : ["Encore toi.", "Tu repasses.", "Tu ne sais pas quoi faire de moi, c'est ça ?"];
                setTimeout(() => showBubble(lines[Math.floor(Math.random() * lines.length)], 'trivia'), 800);
            }
        }

        // Poussière → seuil franchi → entrée disponible (dialogue supprimé de la poussière)
        function showDustDialogue(cardId, level, xpBefore, xpAfter) {
            const card = collectedCards.find(c => c.id === cardId) || selectedCard;
            const rarity = card ? (card.rarity || 'common') : 'common';
            const heartsPerLevel = rarity === 'legendary' ? 4 : rarity === 'rare' ? 3 : 2;

            const cl = cardLevels[cardId];
            if (!cl) return;
            const needed = getExpNeeded(card, level);
            const cfg = RARITY_CONFIG[rarity] || RARITY_CONFIG.common;
            const increment = cfg.increment || 20;
            // Instantanés d'XP fournis par addExperience. Auparavant on relisait
            // cl.experience ici : un second clic rapide l'avait déjà fait avancer,
            // le seuil du premier clic était enjambé et son entrée carnet perdue.
            const xpTo   = (xpAfter  !== undefined) ? xpAfter  : cl.experience;
            const xpFrom = (xpBefore !== undefined) ? xpBefore : (xpTo - increment);

            const thresholds = [];
            for (let i = 1; i <= heartsPerLevel; i++) {
                thresholds.push(Math.floor(needed * i / (heartsPerLevel + 1)));
            }

            if (!cl.heartsDone) cl.heartsDone = {};
            if (!cl.heartsDone[level]) cl.heartsDone[level] = [];

            // Tous les seuils franchis, pas seulement le dernier : un incrément
            // large pouvait en enjamber deux, et seul le dernier donnait une entrée
            // alors que les deux étaient marqués comme faits.
            const paliersFranchis = [];
            thresholds.forEach((seuil, i) => {
                if (xpFrom < seuil && xpTo >= seuil && !cl.heartsDone[level].includes(i)) {
                    cl.heartsDone[level].push(i);
                    paliersFranchis.push(i);
                }
            });

            paliersFranchis.forEach((palierIdx, rang) => {
                const cardName = card ? card.name : 'cette carte';
                const LEVEL_LABELS = ['Chapitre I', 'Chapitre II', 'Chapitre III'];
                const label = LEVEL_LABELS[level] || 'Chapitre';
                const entryId = cardId + '_' + level + '_' + palierIdx;

                const heartLines = getHeartLines(cardId, level);
                const heartLine = heartLines[palierIdx] || heartLines[heartLines.length - 1];

                const cardDef = getCardById(cardId);
                const echoContent = cardDef && cardDef.echoEntries && cardDef.echoEntries[entryId]
                    ? cardDef.echoEntries[entryId] : null;

                const types = ['text', 'visual', 'audio'];
                const globalIdx = level * heartsPerLevel + palierIdx;
                // Le `_type` déclaré sur l'entrée prime : une page dont le contenu
                // impose sa nature — une frise à regarder, une bande son — ne doit
                // pas dépendre de son rang dans le chapitre. La rotation par
                // position ne sert plus que de repli.
                const forcedType = (heartLine && heartLine.entry && heartLine.entry._type)
                    || types[globalIdx % 3];

                const entry = heartLine && heartLine.entry
                    ? { id: entryId, ...heartLine.entry, echoContent, _type: forcedType }
                    : (() => {
                        const base = { id: entryId, date: TF('%1 · Palier %2', T(label), palierIdx + 1), echoContent, _type: forcedType };
                        if (forcedType === 'visual') return { ...base, photo: 'placeholder_visual', text: '' };
                        if (forcedType === 'audio')  return { ...base, audio: 'placeholder_audio', text: '' };
                        return { ...base, text: TF('[Entrée carnet %1 — %2, %3]', palierIdx + 1, T(cardName), T(label)) };
                    })();

                // Déblocage SYNCHRONE de l'entrée : updateCardLevelDisplay, appelé
                // juste après par addExperience, doit déjà la voir. Sinon le bouton
                // affiche « Sceller le chapitre » pendant la fenêtre d'attente et un
                // clic rapide scelle le chapitre avec une entrée en moins.
                unlockJournalEntry(cardId, level, entry);
                gainAutoLumen();
                dustBlocked = true;
                const dernier = (rang === paliersFranchis.length - 1);
                // Seuls les effets restent différés (350 ms = l'ancien 150 + 200).
                setTimeout(() => {
                    showMilestoneEffect();
                    if (dernier) dustBlocked = false;
                    _triggerLayer2(cardId, entry._type || 'text');
                    if (typeof _obGuide === 'object' && _obGuide.active && _obEstCarteGuide(cardId)) {
                        setTimeout(() => _obGuideEvent('entry_unlocked'), 300);
                    }
                    // Tutoriel Bellecour, section 6 : première page inscrite
                    if (typeof _tutoEvenement === 'function') setTimeout(() => _tutoEvenement('entree_debloquee', cardId), 300);
                }, 350 + rang * 900);
            });
        }

        // Flavor text par défaut affiché dans la carte, remplacé temporairement par les dialogues
        let _currentFlavorText = '';
        let _flavorRestoreTimer = null;

        function setCardFlavorText(text) {
            _currentFlavorText = text || '';
            const zone = document.getElementById('cardFlavorZone');
            const textEl = document.getElementById('cardFlavorText');
            if (!zone || !textEl) return;
            // Si on n'est pas en train d'afficher un dialogue, mettre à jour l'affichage
            if (!zone.classList.contains('dialogue-mode')) {
                textEl.textContent = _currentFlavorText;
            }
        }

        function showBubble(text, type, onAfter) {
            const zone = document.getElementById('cardFlavorZone');
            const textEl = document.getElementById('cardFlavorText');
            if (!zone || !textEl) {
                if (onAfter) setTimeout(onAfter, 200);
                return;
            }

            // Annuler tout retour programmé de flavor text
            if (_flavorRestoreTimer) { clearTimeout(_flavorRestoreTimer); _flavorRestoreTimer = null; }

            // Retirer une éventuelle badge existante puis la reposer
            let badge = zone.querySelector('.card-flavor-badge');
            if (!badge) {
                badge = document.createElement('div');
                badge.className = 'card-flavor-badge';
                zone.appendChild(badge);
            }
            badge.textContent = type === 'heart' ? '❤' : type === 'memory' ? '✦' : '💬';

            // Appliquer mode dialogue avec variante
            zone.classList.remove('memory', 'heart');
            zone.classList.add('dialogue-mode');
            if (type === 'memory') zone.classList.add('memory');
            if (type === 'heart')  zone.classList.add('heart');

            // Transition douce : fade out → texte → fade in
            textEl.style.opacity = '0';
            setTimeout(() => {
                textEl.textContent = text;
                textEl.style.opacity = '1';
            }, 150);

            const delay = type === 'heart' ? 4500 : type === 'chapitre' ? 5000 : 7000;   // chapitre : section 23
            _flavorRestoreTimer = setTimeout(() => {
                // Retour au flavor text d'ambiance
                textEl.style.opacity = '0';
                setTimeout(() => {
                    zone.classList.remove('dialogue-mode', 'memory', 'heart');
                    textEl.textContent = _currentFlavorText;
                    textEl.style.opacity = '1';
                    if (onAfter) setTimeout(onAfter, 150);
                }, 250);
                _flavorRestoreTimer = null;
            }, delay);
        }

        // Remet les entrées sauvegardées d'une carte en accord avec CARD_DIALOGUES :
        // retire les paliers au-delà de `parNiveau` (rareté abaissée) et recopie le
        // texte actuel de chaque page encore décrite. Les états (révélée, nouvelle…)
        // sont conservés. Identifiant d'entrée : <carte>_<niveau>_<palier>.
        function _carnetResync(cardId, parNiveau) {
            const liste = cardJournalEntries[cardId];
            if (!liste) return;
            cardJournalEntries[cardId] = liste.filter(e => {
                const m = /_(\d)_(\d+)$/.exec(e.id || '');
                if (!m) return true;
                const niv = +m[1], pal = +m[2];
                if (pal >= parNiveau) return false;
                const hl = getHeartLines(cardId, niv)[pal];
                if (hl && hl.entry) Object.assign(e, hl.entry, { _type: hl.entry._type || e._type });
                return true;
            });
        }

        function unlockJournalEntry(cardId, level, entry) {
            if (!cardJournalEntries[cardId]) cardJournalEntries[cardId] = [];
            const alreadyAdded = cardJournalEntries[cardId].some(e => e.id === entry.id);
            if (alreadyAdded) return;
            journalEvenement('journal_entry_unlocked', { carte: cardId, chapitre: level + 1, index: cardJournalEntries[cardId].filter(e => e.level === level).length + 1, entree: entry.id });
            // _type forcé depuis showDustDialogue en priorité, sinon inférence de secours
            const entryType = entry._type || (
                entry.photo === 'placeholder_visual' ? 'visual' :
                entry.audio === 'placeholder_audio' ? 'audio' :
                entry.photo && (entry.photo.startsWith('data:') || entry.photo.startsWith('http')) ? 'visual' :
                entry.audio && (entry.audio.startsWith('data:') || entry.audio.startsWith('http')) ? 'audio' : 'text'
            );
            cardJournalEntries[cardId].push({ ...entry, level, _isNew: true, _available: true, _revealed: entry._revealed === true, _type: entryType });
            saveProgress();
            // Badge carnet
            updateJournalBlink();
            if (document.getElementById('journalScreen').classList.contains('show')) {
                renderJournalBio();
                setTimeout(() => animateLastJournalEntry(), 250);
            }
        }

        function revealJournalEntry(cardId, entryId) {
            const entries = cardJournalEntries[cardId];
            if (!entries) return;
            const entry = entries.find(e => e.id === entryId);
            if (!entry || entry._revealed) return;
            // Tutoriel Bellecour, section 7 : sans la fourniture, le toucher de
            // l'entrée fait parler la jeune fille au lieu du message d'erreur.
            if (typeof _tutoRevelationInterceptee === 'function' && _tutoRevelationInterceptee(cardId, entry)) return;
            // Vérifier et consommer l'objet requis
            const type = entry._type || 'text';
            if (type === 'visual') {
                if (!bagInv.pellicules || bagInv.pellicules <= 0) { showToast('❌ Aucune pellicule disponible'); return; }
                bagInv.pellicules--;
            } else if (type === 'audio') {
                if (!bagInv.cassettes || bagInv.cassettes <= 0) { showToast('❌ Aucune cassette disponible'); return; }
                bagInv.cassettes--;
            } else {
                if (!bagInv.encre || bagInv.encre <= 0) { showToast('❌ Aucune encre disponible'); return; }
                bagInv.encre--;
            }
            entry._revealed = true;
            entry._isNew = true;
            saveProgress();
            renderJournalBio();
            setTimeout(() => animateLastJournalEntry(), 250);

            // Mettre à jour le bouton de la fiche carte si ouverte
            if (selectedCard && selectedCard.id === cardId) updateCardLevelDisplay();

            // Mémoriser le type pour la couche 3
            window._lastRevealedType = entry._type || 'text';
            // Incrémenter le delta de session carnet
            window._journalSessionDelta = (window._journalSessionDelta || 0) + 1;

            // Mettre à jour l'état
            _cdState(cardId).revealedCount = (cardJournalEntries[cardId] || []).filter(e => e._revealed).length;
            // Retirer le blink si plus d'entrées non révélées
            updateJournalBlink();

            // ── Accroche parcours guidé : toutes les entrées tuto révélées ? ──
            if (typeof _obGuide === 'object' && _obGuide.active && _obEstCarteGuide(cardId) && _obAllTutorialEntriesRevealed()) {
                setTimeout(() => _obGuideEvent('all_revealed'), 450);
            }
            // Tutoriel Bellecour, section 10 : première entrée dévoilée
            if (typeof _tutoEvenement === 'function') setTimeout(() => _tutoEvenement('entree_revelee', cardId), 450);
        }

        // Lignes de couche 2 — réaction au souvenir selon type d'entrée
        function _getLayer2Lines(cardId, entryType) {
            const card = getCardById(cardId);
            // Lignes spécifiques à la carte si définies
            if (card && card.layer2 && card.layer2[entryType]) return card.layer2[entryType];
            // Fallback génériques par type
            const defaults = {
                visual: [
                    "Oh. Cette image. Je pensais qu'elle était perdue.",
                    "Je me souviens de ce moment. C'était... différent de ce que j'imaginais.",
                    "Tu l'as retrouvée."
                ],
                audio: [
                    "Ce son. Il y a longtemps que je ne l'avais pas entendu.",
                    "Écoute. Tu entends ça ? C'est exactement comme je m'en souvenais.",
                    "Je ne savais pas qu'il en restait une trace."
                ],
                text: [
                    "Oui. C'est bien ça. Mot pour mot.",
                    "Je me souviens d'avoir écrit ça. Ou pensé ça. Ça revient.",
                    "Tu as trouvé quelque chose que j'avais presque oublié."
                ]
            };
            return defaults[entryType] || defaults.text;
        }

        function animateLastJournalEntry() {
            const entries = document.querySelectorAll('#journalPage0 .journal-entry-new');
            if (!entries.length) return;
            const last = entries[entries.length - 1];

            if (last.classList.contains('scrap-n1')) {
                // Collage N1
                last.classList.add('scrap-n1-new');
                setTimeout(() => last.classList.remove('scrap-n1-new'), 600);
            } else {
                // Écriture N0 — lettre par lettre
                last.classList.add('scrap-n0-new');
                const textEl = last.querySelector('.journal-text, .scrap-hand');
                if (textEl) {
                    const full = textEl.textContent;
                    textEl.textContent = '';
                    let i = 0;
                    function writeChar() {
                        if (i < full.length) {
                            textEl.textContent += full[i++];
                            setTimeout(writeChar, 22);
                        } else {
                            last.classList.remove('scrap-n0-new');
                        }
                    }
                    setTimeout(writeChar, 150);
                }
            }
        }


        // Don de poussière : 14 grains partent du haut du bouton « Donner de la
        // poussière » et se dissipent sur le point de remplissage de la jauge de
        // niveau (d'après l'artefact de référence, fonction burst).
        // xpRatio : 0→1, progression dans le palier courant APRÈS le don.
        // Couche fixe au-dessus de la fiche carte et du voile du mode guidé
        // (9050), sous le visual novel (9100).
        function showDustParticles(xpRatio) {
            if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            const btn = document.getElementById('addExpBtn');
            const fill = document.getElementById('cardExpBar');
            const track = fill && fill.parentElement;
            if (!btn || !track || typeof Element.prototype.animate !== 'function') return;
            let couche = document.getElementById('vfxPoussiereCouche');
            if (!couche) {
                couche = document.createElement('div');
                couche.id = 'vfxPoussiereCouche';
                couche.setAttribute('aria-hidden', 'true');
                document.body.appendChild(couche);
            }
            const b = btn.getBoundingClientRect(), t = track.getBoundingClientRect();
            const sy = b.top + 10;
            const tx = t.left + t.width * Math.max(0, Math.min(1, xpRatio || 0)), ty = t.top + 4;
            for (let i = 0; i < 14; i++) {
                const g = document.createElement('span');
                g.className = 'vfx-grain-poussiere';
                const x0 = b.left + b.width / 2 + (Math.random() - 0.5) * b.width * 0.6;
                g.style.left = x0 + 'px';
                g.style.top = sy + 'px';
                couche.appendChild(g);
                const a = g.animate([
                    { transform: 'translate(0,0) scale(1)', opacity: 0 },
                    { opacity: 1, offset: 0.15 },
                    { transform: 'translate(' + (tx - x0 + (Math.random() - 0.5) * 16) + 'px,' + (ty - sy) + 'px) scale(0.5)', opacity: 0.1 }
                ], { duration: 620 + Math.random() * 420, delay: i * 28, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'forwards' });
                a.onfinish = () => g.remove();
                a.oncancel = () => g.remove();
            }
        }

        // ─────────────────────────────────────────────────────────────
        // SYSTÈME D'ÉNERGIE / MATURATION DES CARTES
        // La capacité d'énergie dépend du niveau de la carte :
        //   Niveau 0 : 9 doses (les couches superficielles s'éveillent vite)
        //   Niveau 1 : 6 doses (la mémoire commence à résister)
        //   Niveau 2 : 3 doses (les couches profondes demandent de la patience)
        //   Niveau 3 : MAX, plus de progression possible
        // Récupération : 1 cran toutes les 2h. L'orbe peut bypasser
        // le repos pour restaurer l'énergie complètement.
        // ─────────────────────────────────────────────────────────────
        const CARD_ENERGY_BY_LEVEL = [9, 6, 3, 3]; // index = niveau (0..3)
        const CARD_ENERGY_RECOVERY_MS = 2 * 60 * 60 * 1000; // 2h par cran
        // En mémoire, indexé par cardId : { value: 0..max, lastTickAt: timestamp }
        let cardEnergy = {};

        // Capacité max d'une carte selon son niveau actuel
        function getCardEnergyMax(cardId) {
            const cl = cardLevels[cardId];
            const lvl = cl ? cl.level : 0;
            return CARD_ENERGY_BY_LEVEL[Math.min(lvl, CARD_ENERGY_BY_LEVEL.length - 1)];
        }

        // Calcule l'énergie réelle d'une carte (en intégrant la régénération depuis lastTickAt)
        function getCardEnergyState(cardId) {
            const max = getCardEnergyMax(cardId);
            if (!cardEnergy[cardId]) {
                cardEnergy[cardId] = { value: max, lastTickAt: Date.now() };
            }
            const e = cardEnergy[cardId];
            // Si la capacité a augmenté (level-up), on restaure au max
            // Si elle a diminué (cas anormal), on cap au max
            if (e.value > max) e.value = max;
            // Régénération depuis lastTickAt
            const now = Date.now();
            if (e.value < max) {
                const elapsed = now - e.lastTickAt;
                const ticks = Math.floor(elapsed / CARD_ENERGY_RECOVERY_MS);
                if (ticks > 0) {
                    e.value = Math.min(max, e.value + ticks);
                    e.lastTickAt = e.lastTickAt + ticks * CARD_ENERGY_RECOVERY_MS;
                    if (e.value >= max) {
                        e.lastTickAt = now;
                    }
                }
            } else {
                e.lastTickAt = now;
            }
            return e;
        }

        // Consomme 1 cran d'énergie (appelé après chaque dépense de poussière)
        function consumeCardEnergy(cardId) {
            const e = getCardEnergyState(cardId);
            const max = getCardEnergyMax(cardId);
            if (e.value <= 0) return false;
            // Si on était plein avant : on commence le cycle de repos maintenant
            if (e.value === max) e.lastTickAt = Date.now();
            e.value -= 1;
            return true;
        }

        // Restaure l'énergie complètement (utilisation d'une orbe)
        function restoreCardEnergy(cardId) {
            const max = getCardEnergyMax(cardId);
            cardEnergy[cardId] = { value: max, lastTickAt: Date.now() };
        }

        // Renvoie le temps restant en ms avant le prochain cran de récupération
        function getCardEnergyTimeLeft(cardId) {
            const e = getCardEnergyState(cardId);
            const max = getCardEnergyMax(cardId);
            if (e.value >= max) return 0;
            const elapsed = Date.now() - e.lastTickAt;
            return Math.max(0, CARD_ENERGY_RECOVERY_MS - elapsed);
        }

        // Format "1h 23min" lisible
        function formatTimeLeft(ms) {
            if (ms <= 0) return '';
            const totalMin = Math.ceil(ms / 60000);
            const h = Math.floor(totalMin / 60);
            const m = totalMin % 60;
            if (h === 0) return m + ' min';
            if (m === 0) return h + 'h';
            return h + 'h ' + m + 'min';
        }

        // Smileys par palier (proportion 0..1 de l'énergie restante)
        function getEnergySmiley(value, max) {
            const ratio = max > 0 ? value / max : 0;
            if (ratio >= 0.85) return '😊'; // disposée
            if (ratio >= 0.55) return '🙂'; // attentive
            if (ratio >= 0.20) return '😐'; // fatiguée
            if (value > 0)     return '😪'; // presque épuisée
            return '😴'; // infuse
        }
        function getEnergyLabel(value, max) {
            const ratio = max > 0 ? value / max : 0;
            if (ratio >= 0.85) return 'disposée';
            if (ratio >= 0.55) return 'attentive';
            if (ratio >= 0.20) return 'fatiguée';
            if (value > 0)     return 'somnolente';
            return 'infuse';
        }

        function addExperience() {
            if (!selectedCard || dustBlocked) return;
            const cl = cardLevels[selectedCard.id];
            if (cl.level >= MAX_LEVEL) return;
            const needed = getExpNeeded(selectedCard, cl.level);
            if (cl.experience >= needed) return;

            // Vérifier l'énergie de la carte
            const energy = getCardEnergyState(selectedCard.id);
            if (energy.value <= 0) {
                showToast('😴 Cette carte a besoin de repos');
                Bruitages.jouer('erreur', { espacement: 600 });
                return;
            }

            // Incrément selon rareté
            const cfg = RARITY_CONFIG[selectedCard.rarity] || RARITY_CONFIG.common;
            const increment = cfg.increment || 20;
            if (memorialDust < increment) {
                // Filet du parcours guidé : sans un mot, le bouton cessait de
                // répondre et rien ne disait pourquoi. Le toast tombe ici, dans la
                // fiche carte ; la consigne d'aller ramasser attend la mappe.
                if (typeof _obGuide === 'object' && _obGuide.active
                    && _obEstCarteGuide(selectedCard.id)) _obDustEmptyHint();
                Bruitages.jouer('erreur', { espacement: 600 });
                return;
            }

            memorialDust -= increment;
            journalEvenement('dust_given', { carte: selectedCard.id, quantite: increment, niveau: cl.level });
            Bruitages.jouer('poussiere_verser', { espacement: 140 });
            // Consommer 1 cran d'énergie
            consumeCardEnergy(selectedCard.id);
            document.getElementById('dustCounter').textContent = memorialDust;
            document.getElementById('cardDetailDustCounter').textContent = memorialDust;
            cl.dustSpent = (cl.dustSpent || 0) + increment;
            const xpBefore = cl.experience;
            cl.experience = Math.min(needed, cl.experience + increment);
            const xpAfter = cl.experience;

            const level = cl.level;
            const cardId = selectedCard.id;
            const xpRatio = cl.experience / needed; // progression dans le palier courant

            // Animation particules (pas de texte intermédiaire)
            showDustParticles(xpRatio);

            // Palier franchi ? Détection SYNCHRONE, sur des instantanés d'XP figés :
            // rien n'est relu d'un état global qu'un clic rapide aurait déjà modifié,
            // et l'entrée carnet existe avant que le bouton ne soit recalculé.
            showDustDialogue(cardId, level, xpBefore, xpAfter);

            updateCardLevelDisplay();
            saveProgress();

            // Première carte vidée : orbe verrouillée jusqu'à la fin de la réplique
            // qui l'explique (les joueurs enchaînent les clics, cf. _orbeVerrouiller).
            if (getCardEnergyState(selectedCard.id).value <= 0 && !_obDiscovered.orbe && (bagInv.orbes || 0) > 0) {
                _orbeVerrouiller();
            }
            _obVerifierOrbe();

            // ── Accroches parcours guidé (carte tuto) ──
            if (typeof _obGuide === 'object' && _obGuide.active && _obEstCarteGuide(selectedCard.id)) {
                const _needed = getExpNeeded(selectedCard, cl.level);
                const _en = getCardEnergyState(selectedCard.id);
                if (cl.experience >= _needed) {
                    setTimeout(() => _obGuideEvent('xp_full'), 550);
                } else if (_en.value <= 0) {
                    setTimeout(() => _obGuideEvent('energy_empty'), 550);
                }
            } else if (getCardEnergyState(selectedCard.id).value <= 0) {
                _obOnEnergieVide();   // section 22, hors tutoriel guidé
            }
        }

        // Verrou de l'orbe à la première carte vidée : posé dès que la jauge tombe
        // à zéro, levé 0,5 s après la fermeture du dialogue de la jeune fille. Si
        // aucun dialogue ne s'ouvre dans les 3 s (découverte muette), il se lève seul.
        let _orbeVerrou = false;
        function _orbeVerrouiller() {
            if (_orbeVerrou) return;
            _orbeVerrou = true;
            const t0 = Date.now();
            let vu = false;
            const id = setInterval(() => {
                const vn = document.getElementById('vnOverlay');
                if (vn && vn.classList.contains('show')) { vu = true; return; }
                if (vu || Date.now() - t0 > 3000) {
                    clearInterval(id);
                    setTimeout(() => { _orbeVerrou = false; }, 500);
                }
            }, 150);
        }

        // Utiliser une orbe pour restaurer l'énergie de la carte sélectionnée
        function useOrbOnCard() {
            if (!selectedCard) return;
            if (_orbeVerrou) return;   // dialogue de la carte vidée pas encore refermé
            if (!bagInv.orbes || bagInv.orbes <= 0) {
                showToast('Aucune orbe disponible');
                return;
            }
            const energy = getCardEnergyState(selectedCard.id);
            const max = getCardEnergyMax(selectedCard.id);
            if (energy.value >= max) {
                showToast('La carte est déjà disposée');
                return;
            }
            bagInv.orbes -= 1;
            journalEvenement('orb_used', { carte: selectedCard.id });
            restoreCardEnergy(selectedCard.id);
            saveProgress();

            // ── Animation visuelle : barres qui se remplissent en cascade ──
            const energyRow = document.getElementById('cardEnergyRow');
            const bars = document.getElementById('cardEnergyBars').querySelectorAll('.card-energy-bar');
            const smiley = document.getElementById('cardEnergySmiley');
            const label = document.getElementById('cardEnergyLabel');
            const btn = document.getElementById('addExpBtn');
            const restHint = document.getElementById('cardRestHint');

            // Reset visuel des barres
            bars.forEach(bar => bar.classList.remove('filled', 'tired'));
            // Désactiver le bouton pendant l'animation
            if (btn) { btn.disabled = true; btn.style.pointerEvents = 'none'; }
            // Cacher le hint pendant l'anim
            if (restHint) restHint.style.display = 'none';

            // Halo sur la ligne d'énergie
            if (energyRow) {
                energyRow.classList.remove('energy-burst');
                void energyRow.offsetWidth; // reflow
                energyRow.classList.add('energy-burst');
            }

            // Petite particule lumineuse au-dessus de la jauge
            _spawnOrbBurstParticle(energyRow);

            // Remplir les barres en cascade — délai par barre adapté au nombre
            const barCount = bars.length;
            const stepDelay = Math.max(60, Math.min(220, 600 / barCount)); // entre 60 et 220ms par barre
            bars.forEach((bar, i) => {
                setTimeout(() => {
                    bar.classList.add('filled');
                    bar.classList.add('energy-bar-pop');
                    setTimeout(() => bar.classList.remove('energy-bar-pop'), 500);
                }, 120 + i * stepDelay);
            });

            // À la fin, mettre à jour smiley/label/bouton via update normal
            const totalAnim = 120 + barCount * stepDelay + 200;
            setTimeout(() => {
                if (smiley) smiley.textContent = getEnergySmiley(max, max);
                if (label) label.textContent = getEnergyLabel(max, max);
                if (energyRow) energyRow.classList.remove('energy-burst');
                if (btn) btn.style.pointerEvents = '';
                updateCardLevelDisplay();
                updateCardDetailOrbesDisplay();
                showToast('✨ Orbe utilisée — la carte se ravive');
                if (typeof _obGuide === 'object' && _obGuide.active && selectedCard && _obEstCarteGuide(selectedCard.id)) {
                    _obGuideEvent('orb_used');
                }
            }, totalAnim);
        }

        // Petite particule lumineuse qui jaillit lors de l'utilisation d'une orbe
        function _spawnOrbBurstParticle(anchorEl) {
            if (!anchorEl) return;
            const rect = anchorEl.getBoundingClientRect();
            const particle = document.createElement('div');
            particle.className = 'orb-burst-particle';
            particle.style.left = (rect.left + rect.width / 2) + 'px';
            particle.style.top = (rect.top + rect.height / 2) + 'px';
            document.body.appendChild(particle);
            setTimeout(() => { try { particle.remove(); } catch(e){} }, 1100);
        }
        function showMilestoneEffect() {
            // Effet visuel "réplique bleue" - animation subtile
            const cardFrame = document.querySelector('.card-frame');
            if (!cardFrame) return;
            
            cardFrame.style.animation = 'none';
            setTimeout(() => {
                cardFrame.style.animation = 'milestoneFlash 0.8s ease';
            }, 10);
        }

        function placeOrbe() {
            // ── Sceller le chapitre : ne consomme plus d'orbe.
            // L'orbe est désormais réservée au bypass de la maturation des cartes.
            if (!selectedCard) return;
            // Section 23 : le chapitre se clôture depuis la fiche carte, plus depuis le carnet.
            if (document.getElementById('journalScreen')?.classList.contains('show')) return;
            const cl = cardLevels[selectedCard.id];
            if (cl.level >= MAX_LEVEL) return;
            const needed = getExpNeeded(selectedCard, cl.level);
            if (cl.experience < needed) return;   // XP pas encore au max

            // Garde-fou : le bouton est censé être désactivé tant qu'il reste une
            // entrée à dévoiler. On revalide ici pour qu'aucun clic ne puisse
            // sceller un chapitre incomplet.
            const _entriesNiv = (cardJournalEntries[selectedCard.id] || []).filter(e => e.level === cl.level);
            if (_entriesNiv.length && !_entriesNiv.every(e => e._revealed)) {
                updateCardLevelDisplay();
                return;
            }

            const levelBefore = cl.level;

            // Level up
            cl.level += 1;
            cl.experience = 0;
            Bruitages.jouer('niveau');
            _otTlOnLevelUp(selectedCard, levelBefore); // nouvel état de carte à révéler ?

            // Reset dialogue pour le nouveau niveau
            const dustKey = selectedCard.id + '_' + cl.level;
            if (dustGivenThisLevel) delete dustGivenThisLevel[dustKey];

            saveProgress();
            updateCardLevelDisplay();

            // Level up = nouvelles trivias du niveau supérieur → point sur la vignette
            _cdState(selectedCard.id).newTriviaAvailable = true;
            _refreshCardDot(selectedCard.id);

            // Plus de parchemin au level up : le gain n'a pas de sens ici. Les parchemins
            // se ramassent sur le terrain et servent aux panneaux d'information.
            // Récompense fourniture au level up
            const orbRewards = ['pellicules', 'encre', 'cassettes'];
            const orbReward = orbRewards[levelBefore % 3];
            bagInv[orbReward] = (bagInv[orbReward] || 0) + 1;
            if (orbReward === 'pellicules') updateCameraHUD();

            // Plus d'écran de clôture (David, 24/10) : le libellé de niveau de la
            // fiche passe au niveau suivant sur place, puis la suite habituelle
            // (nouveau visuel, guide, carnet) comme à la fermeture de l'ancien écran.
            _animerNiveauCarte(levelBefore, orbSynthClose);
        }

        // Passage de niveau sur la fiche (David, 24/10), ~2,2 s, sans écran :
        // 1. la poussière quitte la barre pleine et monte dans la carte ;
        // 2. le cadre s'éveille : un trait de lumière en fait le tour, la gemme
        //    et le type s'éclairent, le halo gonfle ;
        // 3. « Niveau 1 » s'efface vers le haut, « Niveau 2 » arrive grossi et
        //    lumineux, la carte respire. Mouvement réduit : suite immédiate.
        let _niveauAnimEnCours = false;
        function _animerNiveauCarte(niveauAvant, ensuite) {
            const lab = document.getElementById('cardLevelDisplay');
            const fin = () => { _niveauAnimEnCours = false; if (typeof ensuite === 'function') ensuite(); };
            if (!lab || !lab.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { fin(); return; }
            _niveauAnimEnCours = true;
            const cadre = document.querySelector('#cardDetailView .card-frame');
            const barre = document.getElementById('cardExpBar');
            // 1 — La barre, déjà remise à zéro par updateCardLevelDisplay, repart
            // pleine et se vide à mesure que la poussière s'envole.
            if (barre && cadre) {
                barre.animate([{ width: '100%' }, { width: '100%', offset: 0.3 }, { width: '0%' }], { duration: 700, easing: 'ease-in' });
                _niveauPoussiere(barre.getBoundingClientRect(), cadre.getBoundingClientRect());
            }
            // 2 — Éveil du cadre, quand la poussière y arrive.
            if (cadre) setTimeout(() => _niveauEveilCadre(cadre), 650);
            const texteApres = lab.textContent;   // déjà mis à jour par updateCardLevelDisplay
            lab.textContent = TF('Niveau %1', niveauAvant);
            lab.classList.add('niveau-monte');
            // 3 — Le niveau change au cœur de l'éveil ; la carte respire avec lui.
            const sortie = lab.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-8px)', opacity: 0 }],
                { duration: 260, delay: 900, easing: 'ease-in', fill: 'forwards' });
            if (cadre) cadre.animate([{ scale: '1' }, { scale: '1.025' }, { scale: '1' }],
                { duration: 700, delay: 1100, easing: 'ease-in-out' });
            sortie.onfinish = () => {
                lab.textContent = texteApres;
                sortie.cancel();
                const entree = lab.animate([
                    { transform: 'translateY(8px) scale(1.3)', opacity: 0 },
                    { transform: 'translateY(0) scale(1.3)', opacity: 1, offset: 0.4 },
                    { transform: 'none', opacity: 1 }
                ], { duration: 700, easing: 'cubic-bezier(.3,1.4,.6,1)' });
                entree.onfinish = () => setTimeout(() => { lab.classList.remove('niveau-monte'); fin(); }, 350);
            };
        }
        // Grains violets de la barre vers le cœur de la carte, en léger désordre.
        function _niveauPoussiere(de, vers) {
            const N = 22;
            for (let i = 0; i < N; i++) {
                const g = document.createElement('div');
                g.className = 'niveau-grain';
                const x0 = de.left + de.width * (i + 0.5) / N, y0 = de.top + de.height / 2;
                const x1 = vers.left + vers.width * (0.3 + Math.random() * 0.4);
                const y1 = vers.top + vers.height * (0.35 + Math.random() * 0.3);
                // Point de contrôle écarté : les grains montent en courbe, pas en ligne droite.
                const cx = (x0 + x1) / 2 + (Math.random() - 0.5) * 120, cy = Math.min(y0, y1) + (y0 - y1) * 0.35;
                g.style.left = x0 + 'px'; g.style.top = y0 + 'px';
                document.body.appendChild(g);
                const a = g.animate([
                    { transform: 'translate(0,0) scale(0.6)', opacity: 0 },
                    { transform: `translate(${cx - x0}px,${cy - y0}px) scale(1.2)`, opacity: 1, offset: 0.45 },
                    { transform: `translate(${x1 - x0}px,${y1 - y0}px) scale(0.4)`, opacity: 0 }
                ], { duration: 650 + Math.random() * 200, delay: 120 + i * 18, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'backwards' });
                a.onfinish = a.oncancel = () => g.remove();
            }
        }
        // Trait de lumière qui fait le tour du cadre, gemme et type qui s'éclairent, halo qui gonfle.
        function _niveauEveilCadre(cadre) {
            const trait = document.createElement('div');
            trait.className = 'niveau-trait';
            cadre.appendChild(trait);
            const t = trait.animate([{ '--niveau-a': '0deg', opacity: 0 }, { opacity: 1, offset: 0.15 },
                { opacity: 1, offset: 0.8 }, { '--niveau-a': '360deg', opacity: 0 }], { duration: 750, easing: 'ease-in-out' });
            t.onfinish = t.oncancel = () => trait.remove();
            const halo = getComputedStyle(cadre).filter;
            cadre.animate([{ filter: halo }, { filter: 'drop-shadow(0 0 34px rgba(196,181,253,0.85))' }, { filter: halo }],
                { duration: 1000, easing: 'ease-in-out' });
            cadre.querySelectorAll('.fiche-gemme-siege .rarity-gem, .fiche-ornement').forEach((el, i) => {
                el.animate([{ filter: 'none' }, { filter: 'brightness(1.8) drop-shadow(0 0 8px rgba(237,233,254,0.95))' }, { filter: 'none' }],
                    { duration: 600, delay: i ? 350 : 0, easing: 'ease-in-out' });   // type en haut, puis gemme en bas
            });
        }

        function orbSynthClose() {
            const overlay = document.getElementById('orbSynthOverlay');
            overlay.classList.remove('show');

            // L'overlay de synthèse levé, le détail carte redevient visible :
            // c'est le moment d'allumer la pastille fraîchement débloquée.
            // Section 23 : le nouveau visuel est introduit sur place, et sa pastille
            // se remplit (cf. _chapIntroVisuel) ; le carnet ne s'ouvre pas par-dessus.
            let _introVisuel = false;
            if (_otTlPendingReveal >= 0 && selectedCard
                && document.getElementById('cardDetailView')?.classList.contains('show')) {
                const _tlCard = selectedCard;
                _introVisuel = true;
                setTimeout(() => _chapIntroVisuel(_tlCard), 420);
            }

            // ── Accroche parcours guidé : chapitre scellé → adieu de la jeune fille ──
            if (typeof _obGuide === 'object' && _obGuide.active && selectedCard && _obEstCarteGuide(selectedCard.id)) {
                setTimeout(() => _obGuideEvent('sealed'), 350);
                return;
            }
            if (_introVisuel) return;

            const sealedLvl = selectedCard ? (cardLevels[selectedCard.id].level - 1) : undefined;
            const journalEl = document.getElementById('journalScreen');

            if (!journalEl.classList.contains('show')) {
                journalOpenedFromCollections = document.getElementById('collectionsPanel')?.classList.contains('show') ?? false;
                journalOpenedFromBag = document.getElementById('bagScreen')?.classList.contains('show') ?? false;
                journalOpenedFromCardDetail = false;
                document.getElementById('journalScreenCardName').textContent = selectedCard.name;
                document.getElementById('journalScreenCardType').textContent = selectedCard.type;
                const bhn = document.getElementById('journalBioHeaderName');
                const bht = document.getElementById('journalBioHeaderType');
                if (bhn) bhn.textContent = selectedCard.name;
                if (bht) bht.textContent = selectedCard.type;
                document.getElementById('journalTabBtn').classList.remove('journal-tab-blink', 'has-new');
                journalEl.classList.add('show');
                renderEchoInventory();
            }

            // Afficher les entrées non-vues en premier, puis sceller
            const cardId = selectedCard?.id;
            const entries = cardJournalEntries[cardId] || [];
            const hasNew = entries.some(e => e._isNew);

            // Rendre sans la couleur finale sur le niveau scellé
            renderJournalBio(undefined, sealedLvl);

            if (hasNew) {
                // Animer les nouvelles entrées d'abord
                setTimeout(() => {
                    animateLastJournalEntry();
                    entries.forEach(e => { delete e._isNew; });
                    saveProgress();
                    // Puis lancer le scellement après l'animation des entrées
                    setTimeout(() => {
                        requestAnimationFrame(() => requestAnimationFrame(() => animateSealLevel()));
                    }, 1200);
                }, 300);
            } else {
                // Pas de nouvelles entrées — sceller directement
                requestAnimationFrame(() => requestAnimationFrame(() => animateSealLevel()));
            }
        }

        function animateSealLevel() {
            if (!selectedCard) return;
            const cl = cardLevels[selectedCard.id];
            if (!cl) return;

            const sealedLvl = cl.level - 1;
            const LEVEL_COLORS = ['#10B981', '#3B82F6', '#F59E0B'];
            const color = LEVEL_COLORS[sealedLvl] || '#10B981';

            const group = document.getElementById('journalGroup_' + sealedLvl);
            if (!group) return;

            // Préparer le groupe comme conteneur
            group.style.position = 'relative';
            group.style.overflow = 'hidden';

            // Div qui monte de bas en haut comme une jauge
            var fill = document.createElement('div');
            fill.style.cssText = [
                'position:absolute',
                'left:0', 'right:0', 'top:0',
                'height:0',
                'background:' + color + '30',
                'pointer-events:none',
                'z-index:0',
                'transition:height 2.5s cubic-bezier(0.4,0,0.2,1)'
            ].join(';');
            group.appendChild(fill);

            void fill.offsetHeight;

            fill.style.height = '100%';

            // Une fois rempli, stabiliser le fond sur le groupe et retirer le fill
            setTimeout(function() {
                fill.remove();
            }, 2600);
        }

        let animatingN2CardId = null;

        // ── Carnets en construction (David, 04/11) ──
        // Cartes accessibles dans test.html (nébuleuses du périmètre de test et
        // leurs cartes thématiques) dont le carnet n'est pas encore écrit : leur
        // première entrée est un texte provisoire. Juste après, un feuillet animé
        // annonce que les autres entrées sont en construction. Retirer une carte
        // de la liste dès que son carnet est configuré.
        const CARNETS_EN_CONSTRUCTION = [
            'card6', 'card1', 'card4', 'card13', 'card20', 'card_gryphe', 'card_palais_st_jean',
            'tc_moliere', 'tc_masque', 'tc_commedia', 'tc_imprimerie', 'tc_gutenberg',
            'tc_microscope', 'tc_academie', 'tc_bibliotheque', 'tc_cabinet',
        ];
        function _jsbChantierHtml() {
            return '<div class="jsb-chantier" aria-live="off">'
                 +   '<svg viewBox="0 0 150 64" aria-hidden="true">'
                 +     '<path class="jsb-chantier-ligne jsb-chantier-l1" pathLength="100" d="M12 14 H112"/>'
                 +     '<path class="jsb-chantier-ligne jsb-chantier-l2" pathLength="100" d="M12 30 H128"/>'
                 +     '<path class="jsb-chantier-ligne jsb-chantier-l3" pathLength="100" d="M12 46 H82"/>'
                 +     '<g class="jsb-chantier-plume">'
                 +       '<g transform="rotate(18)">'
                 +         '<path d="M0 0 L3 -6 C8 -22 16 -34 26 -42 C22 -30 16 -18 6 -6 Z" fill="#a3402a" opacity=".9"/>'
                 +         '<path d="M0 0 L22 -38" stroke="#2c1e0f" stroke-width="0.9" fill="none"/>'
                 +       '</g>'
                 +     '</g>'
                 +   '</svg>'
                 +   '<div class="jsb-chantier-titre">' + T('Entrées du carnet en construction')
                 +     '<span class="jsb-chantier-points"><span>.</span><span>.</span><span>.</span></span></div>'
                 +   '<div class="jsb-chantier-sous">' + T('Les prochaines pages de cette carte s\'écrivent encore.') + '</div>'
                 + '</div>';
        }

        function renderJournalBio(animateLevel, skipColorLevel) {
            if (!selectedCard) return;
            const cardId = selectedCard.id;
            const cl = cardLevels[cardId] || { level: 0 };
            const entries = cardJournalEntries[cardId] || [];
            const notebook = document.querySelector('#journalPage0 .journal-notebook');
            if (!notebook) return;

            const LEVEL_LABELS = ['Chapitre I', 'Chapitre II', 'Chapitre III'];

            // Teinte des nébuleuses de page : toujours le violet de la poussière
            // mémorielle, quel que soit le supertype de la carte (David, 04/11).
            notebook.style.setProperty('--jsb-nebula', '#8B5CF6');

            // Carte OT : note de l'équipe sur l'incident du 17 octobre 2026, toujours en
            // tête du carnet. Style volontairement hors carnet (sombre, sans-serif, droit)
            // pour qu'on ne la confonde pas avec une entrée. Démo : l'OT est la carte du tutoriel.
            const bandeauOT = (cardId === 'card_office_tourisme' || (cardId === 'ob_tutorial_card' && CONFIG.carteTutoriel === 'card_office_tourisme'))
                ? '<div style="margin:0 0 16px;padding:12px 14px;border-radius:10px;background:#1b1636;border:1px solid rgba(245,184,65,0.35);'
                  + 'box-shadow:0 4px 14px rgba(0,0,0,0.25);transform:none;font-family:system-ui,-apple-system,\'Segoe UI\',Roboto,sans-serif;'
                  + 'font-style:normal;font-size:12.5px;line-height:1.55;color:#EDE9FE;text-align:left;">'
                  + '<div style="font-size:11.5px;font-weight:700;letter-spacing:0.4px;color:#F5B841;margin-bottom:6px;">'
                  + _jsbEsc(T("Note de l'équipe ExpLore")) + '</div>' + _jsbEsc(T("Cette carte a été conçue avec l'Office du Tourisme, avant l'incident du 17 octobre 2026 qui a gravement endommagé le Pavillon. Nos pensées vont à ses équipes.")) + '</div>'
                : '';

            if (entries.length === 0) {
                notebook.innerHTML = bandeauOT + '<div class="journal-quote">Offre de la poussière à cette carte pour qu\'elle te raconte son histoire...</div>';
                return;
            }

            const byLevel = { 0: [], 1: [], 2: [] };
            entries.forEach(e => { if (byLevel[e.level] !== undefined) byLevel[e.level].push(e); });

            // Variations de layout pour le désordre scrapbook
            // ── Variations de layout scrapbook ──
            // width, alignement, rotation, chevauchement, scotch
            const LAYOUTS = [
                { w: '88%', ml: '0',    mt: '0px',   rotate: '-1.8deg', tapeL: '28%', tapeW: '52px', tapeC: 'rgba(212,160,23,0.32)'  },
                { w: '78%', ml: 'auto', mt: '-6px',  rotate: '1.2deg',  tapeL: '50%', tapeW: '44px', tapeC: 'rgba(180,83,9,0.26)'    },
                { w: '92%', ml: '4%',   mt: '4px',   rotate: '-0.6deg', tapeL: '18%', tapeW: '60px', tapeC: 'rgba(146,64,14,0.22)'   },
                { w: '72%', ml: '0',    mt: '-4px',  rotate: '2.1deg',  tapeL: '60%', tapeW: '40px', tapeC: 'rgba(217,119,6,0.28)'   },
                { w: '85%', ml: '8%',   mt: '2px',   rotate: '-1.1deg', tapeL: '38%', tapeW: '56px', tapeC: 'rgba(212,160,23,0.24)'  },
                { w: '80%', ml: 'auto', mt: '-8px',  rotate: '0.7deg',  tapeL: '22%', tapeW: '48px', tapeC: 'rgba(180,83,9,0.3)'     },
                { w: '95%', ml: '0',    mt: '6px',   rotate: '-0.4deg', tapeL: '70%', tapeW: '36px', tapeC: 'rgba(146,64,14,0.2)'    },
            ];

            // ── Templates de contenu hétérogènes ──
            // Chaque template génère une mise en page différente pour la même entrée
            const TEMPLATES = [
                // Helper : génère le HTML photo adapté (img si url/base64, texte sinon)
                // (utilisé en-dessous via photoHtml())

                // 0 — Grande polaroid + texte court
                function(entry) {
                    const ph = entry.photo && (entry.photo.startsWith('data:') || entry.photo.startsWith('http'))
                        ? '<img src="' + entry.photo + '" style="width:100%;height:auto;display:block;border-radius:2px;">'
                        : (entry.photo || '');
                    return '<div class="scrap-polaroid scrap-polaroid-lg">' + ph + '</div>'
                         + '<div class="scrap-hand">' + entry.text + '</div>'
                         + (entry.audio ? '<div class="scrap-audio">♪ ' + entry.audio + '</div>' : '');
                },
                // 1 — Étiquette kraft + texte seul (pas de polaroid)
                function(entry) {
                    return '<div class="scrap-label">📍 ' + (entry.date || 'Note') + '</div>'
                         + '<div class="scrap-hand">' + entry.text + '</div>'
                         + (entry.audio ? '<div class="scrap-audio">♪ ' + entry.audio + '</div>' : '');
                },
                // 2 — Petite polaroid à gauche + texte à droite (flex)
                function(entry) {
                    const ph = entry.photo && (entry.photo.startsWith('data:') || entry.photo.startsWith('http'))
                        ? '<img src="' + entry.photo + '" style="width:100%;height:auto;display:block;border-radius:2px;">'
                        : (entry.photo || '');
                    return '<div style="display:flex;gap:10px;align-items:flex-start;">'
                         +   '<div class="scrap-polaroid scrap-polaroid-sm" style="width:72px;flex-shrink:0;">' + ph + '</div>'
                         +   '<div style="flex:1;"><div class="scrap-hand-sm" style="font-family: var(--font-corps);font-style:italic;font-size:11px;color:#5c3a1e;line-height:1.7;">' + entry.text + '</div>'
                         +   (entry.audio ? '<div class="scrap-audio">♪ ' + entry.audio + '</div>' : '')
                         +   '</div>'
                         + '</div>';
                },
                // 3 — Texte pur, légèrement plus grand, pas d'image
                function(entry) {
                    return '<div class="scrap-hand" style="font-size:13px;line-height:1.8;">' + entry.text + '</div>'
                         + (entry.audio ? '<div class="scrap-audio" style="margin-top:10px;">♪ ' + entry.audio + '</div>' : '');
                },
                // 4 — Grande polaroid seule (photo dominante)
                function(entry) {
                    const ph = entry.photo && (entry.photo.startsWith('data:') || entry.photo.startsWith('http'))
                        ? '<img src="' + entry.photo + '" style="width:100%;height:auto;display:block;border-radius:2px;">'
                        : (entry.photo || '');
                    return '<div class="scrap-polaroid scrap-polaroid-lg" style="min-height:96px;">' + ph + '</div>'
                         + '<div class="scrap-hand-sm" style="font-family: var(--font-corps);font-style:italic;font-size:10px;color:#5c3a1e;opacity:0.7;margin-top:4px;text-align:center;">' + (entry.date || '') + '</div>';
                },
            ];

            let html2 = bandeauOT;
            let globalIdx = 0;

            [0,1,2].forEach(lvl => {
                const lvlEntries = byLevel[lvl];
                if (!lvlEntries.length) return;

                const isClosed  = cl.level > lvl;
                const isAnimate = (animateLevel === lvl + 1);

                const SEAL_COLORS = ['#10B981', '#3B82F6', '#F59E0B'];
                const sealColor = SEAL_COLORS[lvl] || '#10B981';
                const sealStyle = isClosed
                    ? 'border-left:3px solid ' + sealColor + ';background:' + sealColor + '18;'
                    : '';
                html2 += '<div class="journal-level-group' + (isAnimate ? ' animating' : '') + '" id="journalGroup_' + lvl + '" style="' + sealStyle + '">';
                // Le titre d'arc est porté par les entrées (« Arc I · … ») : on le
                // remonte ici, une fois, au lieu de le répéter en tête de chaque page.
                const arcTitle = _jrnArcTitle(lvlEntries);
                html2 += '<div class="journal-level-group-label">'
                       +   '<span>' + LEVEL_LABELS[lvl] + '</span>'
                       +   (arcTitle ? '<span class="journal-level-arc">' + _jsbEsc(arcTitle) + '</span>' : '')
                       + '</div>';

                // Carnet en construction : feuillet animé juste après la 1re entrée.
                const chantier = lvl === 0 && CARNETS_EN_CONSTRUCTION.includes(cardId);
                lvlEntries.forEach(function(entry, i) {
                    if (chantier && i === 1) html2 += _jsbChantierHtml();
                    const isNew  = !isClosed && !!entry._isNew;
                    const delay  = isNew ? 'animation-delay:' + (i * 0.12) + 's;' : '';
                    const lay  = LAYOUTS[globalIdx % LAYOUTS.length];

                    // CARNET SCRAPBOOK : une entrée révélée d'une carte qui
                    // déclare des gabarits passe par le rendu scrapbook. Les
                    // entrées non révélées gardent le rendu « à dévoiler »
                    // existant : la mécanique de fournitures est inchangée.
                    if (entry._revealed) {
                        let jsbTpl = _jsbTemplateFor(cardId, lvl, i);
                        if (jsbTpl) {
                            // Le texte de l'entrée vit dans CARD_DIALOGUES et nulle part
                            // ailleurs : le gabarit ne redéclare un `body` que s'il veut
                            // s'en écarter. Évite de tenir la même prose à deux endroits.
                            if (jsbTpl.body === undefined) {
                                jsbTpl = Object.assign({}, jsbTpl, { body: entry.text || '' });
                            }
                            // Filet : un gabarit qui casse ne doit pas emporter tout
                            // le carnet. Sans ça, `notebook.innerHTML` plus bas n'est
                            // jamais réassigné et les chapitres suivants disparaissent
                            // sans un mot — le carnet reste figé sur le rendu précédent.
                            try {
                                html2 += JSB_TEMPLATES[jsbTpl.template](jsbTpl, {
                                    key: cardId + '_' + lvl + '_' + i,
                                    date: entry.date || '',
                                    type: entry._type || '',
                                });
                            } catch (err) {
                                console.error('[carnet] gabarit « ' + jsbTpl.template + ' » en échec — niveau '
                                    + lvl + ', index ' + i, err);
                            }
                            globalIdx++;
                            return;
                        }
                    }

                    // ── Entrée disponible non révélée ──
                    if (entry._available && !entry._revealed) {
                        const type = entry._type || (
                        entry.photo && (entry.photo === 'placeholder_visual' || entry.photo.startsWith('data:') || entry.photo.startsWith('http')) ? 'visual'
                        : entry.audio && (entry.audio === 'placeholder_audio' || entry.audio.startsWith('data:') || entry.audio.startsWith('http')) ? 'audio'
                        : 'text'
                    );
                        const itemMap = { visual: { icon: '🎞️', label: 'Pellicule requise', key: 'pellicules', color: 'rgba(212,160,23,0.9)' },
                                          audio:  { icon: '📼', label: 'Cassette requise',  key: 'cassettes',  color: 'rgba(139,92,246,0.9)' },
                                          text:   { icon: '🖋️', label: 'Encre requise',     key: 'encre',      color: '#7c4b1e' } };
                        const item = itemMap[type];
                        const hasItem = (bagInv[item.key] || 0) > 0;
                        const qty = bagInv[item.key] || 0;

                        let innerAvail = '';
                        if (type === 'visual') {
                            innerAvail = '<div class="scrap-available-visual">'
                                + '<div class="avail-icon">' + item.icon + '</div>'
                                + '<div class="avail-label">Fragment visuel · non développé</div>'
                                + '<div class="avail-cost">' + item.icon + ' ' + (hasItem ? TF(qty > 1 ? '%1 pellicules' : '%1 pellicule', qty) : T('Aucune pellicule')) + '</div>'
                                + '</div>';
                        } else if (type === 'audio') {
                            const bars = [10,16,8,20,12,18,7,14,9,17,11,15].map(h =>
                                '<span style="height:' + h + 'px;"></span>').join('');
                            innerAvail = '<div class="scrap-available-audio">'
                                + '<div class="avail-icon">' + item.icon + '</div>'
                                + '<div class="avail-wave">' + bars + '</div>'
                                + '<div class="avail-cost">' + item.icon + ' ' + (hasItem ? TF(qty > 1 ? '%1 cassettes' : '%1 cassette', qty) : T('Aucune cassette')) + '</div>'
                                + '</div>';
                        } else {
                            const lines = [90,75,85,60,80].map(w =>
                                '<span style="width:' + w + '%;"></span>').join('');
                            innerAvail = '<div class="scrap-available-text">'
                                + '<div class="avail-lines">' + lines + '</div>'
                                + '<div class="avail-cost">' + item.icon + ' ' + (hasItem ? qty + ' encre' : 'Aucune encre') + '</div>'
                                + '</div>';
                        }

                        html2 += '<div class="scrap-available ' + (type === 'visual' ? 'scrap-available-visual-wrap' : '') + (hasItem ? ' has-item' : '') + '" '
                               + 'style="'
                               +   '--scrap-rot:' + lay.rotate + ';'
                               +   'width:' + lay.w + ';'
                               +   'margin-left:' + lay.ml + ';'
                               +   'margin-top:' + lay.mt + ';'
                               +   'margin-bottom:18px;'
                               +   'transform:rotate(' + lay.rotate + ');'
                               + '"'
                               // Cliquable même sans la ressource : revealJournalEntry
                               // affiche alors un message d'erreur au lieu de rien faire.
                               + ' onclick="revealJournalEntry(\'' + (selectedCard ? selectedCard.id : '') + '\',\'' + entry.id + '\')"'
                               + '>'
                               + innerAvail
                               + '</div>';
                        globalIdx++;
                        return;
                    }

                    // ── Entrée révélée — affichage normal ──
                    const isClickable = (globalIdx % 3 === 1);
                    const cls  = isClickable ? 'scrap-n1' : 'scrap-n0';
                    const newCls = isNew ? ' journal-entry-new' : '';
                    const entryId = 'scrap_' + cardId + '_' + lvl + '_' + i;

                    // Tronquer le texte pour les éléments cliquables
                    const displayEntry = isClickable
                        ? Object.assign({}, entry, { text: entry.text.length > 75 ? entry.text.substring(0, 75) + '…' : entry.text })
                        : entry;

                    // Choisir le template : cliquable → template varié, non-cliquable → pool différent
                    const tplIdx = isClickable
                        ? (globalIdx % 3)          // templates 0,1,2 pour les folders
                        : (globalIdx % 2) + 3;     // templates 3,4 pour la contemplation

                    const innerHtml = TEMPLATES[tplIdx](displayEntry);
                    const hasEcho   = !!entry.echoContent;
                    const isEchoUnlocked = hasEcho && bagInv.echoFoldersUnlocked && bagInv.echoFoldersUnlocked[entry.id];

                    html2 += '<div class="' + cls + newCls + '" '
                           + 'style="'
                           +   '--scrap-rot:' + lay.rotate + ';'
                           +   'width:' + lay.w + ';'
                           +   'margin-left:' + lay.ml + ';'
                           +   'margin-top:' + lay.mt + ';'
                           +   'margin-bottom:18px;'
                           +   'transform:rotate(' + lay.rotate + ');'
                           +   delay
                           + '"';

                    if (isClickable) {
                        html2 += ' onclick="openScrapLightbox(\'' + entryId + '\')"';
                        html2 += ' data-entry-id="' + entryId + '"';
                    }
                    html2 += '>';

                    // Pastille de type — même repère que sur les gabarits scrapbook.
                    html2 += _jrnTypeBadge(entry._type);

                    // Scotch sur N1 et N2 uniquement (pas sur N0)
                    if (isClickable || entry.echoContent) {
                        html2 += '<div class="scrap-tape" style="left:' + lay.tapeL + ';width:' + lay.tapeW + ';background:' + lay.tapeC + ';"></div>';
                    }

                    // Contenu selon template
                    html2 += innerHtml;

                    // Coin corné si cliquable
                    if (isClickable) html2 += '<div class="scrap-corner"></div>';

                    // Données lightbox
                    html2 += '<script type="application/json" id="' + entryId + '" style="display:none">'
                           + JSON.stringify({ id: entry.id, date: entry.date, text: entry.text, photo: entry.photo, audio: entry.audio, echoContent: entry.echoContent || null })
                           + '<\/script>';

                    // Pastille discrète si echoContent présent
                    if (hasEcho) {
                        const stEcho = SUPERTYPES[selectedCard.supertype] || {};
                        html2 += '<div class="scrap-echo-dot" style="background:'
                               + stEcho.color + (isEchoUnlocked ? '55' : '22')
                               + ';border:1px solid ' + stEcho.color + ';">'
                               + echoSvg(stEcho.color, 9)
                               + '</div>';
                    }

                    html2 += '</div>';
                    globalIdx++;
                });
                if (chantier && lvlEntries.length === 1) html2 += _jsbChantierHtml();

                // Chapitre scellé — cachet de cire
                if (isClosed) {
                    html2 += '<div class="chapter-seal" style="transform:rotate(-0.6deg);">';
                    html2 += '<div class="chapter-seal-wax">✦</div>';
                    html2 += '<div class="chapter-seal-text">Chapitre clôturé.<br><span style="opacity:0.6;font-size:10px;">La mémoire a pris racine.</span></div>';
                    html2 += '</div>';
                }

                // Slot orbe — chapitre en cours
                if (!isClosed) {
                    var needed2 = getExpNeeded(selectedCard, cl.level);
                    var xpFull  = cl.experience >= needed2;
                    var hasOrb  = bagInv.orbes > 0;
                    var lvlEntries2 = (cardJournalEntries[selectedCard.id] || []).filter(e => e.level === cl.level);
                    var allRevealed2 = lvlEntries2.length === 0 || lvlEntries2.every(e => e._revealed);
                    var slotCls, orbIco, slotTitle, slotSub;
                    if (xpFull && !allRevealed2) {
                        slotCls = 'no-orb'; orbIco = '📖';
                        var unrevealed2 = lvlEntries2.filter(e => !e._revealed).length;
                        slotTitle = unrevealed2 + ' ' + T(unrevealed2 > 1 ? 'entrées à dévoiler' : 'entrée à dévoiler');
                        slotSub = 'Révèle toutes les entrées du chapitre pour progresser';
                    } else if (xpFull) {
                        // Section 23 : plus de passage de niveau depuis le carnet.
                        slotCls = 'no-orb'; orbIco = '✨';
                        slotTitle = 'Chapitre prêt à être clôturé';
                        slotSub = 'Clôture-le depuis la fiche de la carte';
                    } else {
                        slotCls = 'no-orb'; orbIco = '○';
                        slotTitle = 'XP insuffisante';
                        slotSub = "Atteins le maximum d'XP pour placer un orbe";
                    }
                    html2 += '<div class="orb-slot ' + slotCls + '" onclick="placeOrbe()">';
                    html2 += '<div class="orb-slot-icon">' + orbIco + '</div>';
                    html2 += '<div class="orb-slot-text">';
                    html2 += '<div class="orb-slot-title">' + slotTitle + '</div>';
                    html2 += '<div class="orb-slot-sub">' + slotSub + '</div>';
                    html2 += '</div></div>';
                }

                html2 += '</div>';
            });

            notebook.innerHTML = html2;
            _jsbInitAudio(notebook);   // lecteurs audio des entrées scrapbook
            _jsbAnimerBulles(notebook); // bulles qui éclosent (gabarit presse_bulles)
            _jsbBdDefiler(notebook);    // BD qui défile (gabarit bd_cases)
        }

        function switchTab(tabName, e) {
            // Si on quitte l'onglet skins sans avoir validé, on annule le preview
            if (currentTab === 'skins' && tabName !== 'skins') {
                _cancelSkinPreviewIfAny();
            }
            currentTab = tabName;
            // Onglets verticaux gauche
            document.querySelectorAll('.card-vtab').forEach(t => t.classList.remove('active'));
            const vtabMap = { card: 'vtabCarte', skins: 'vtabSkins', general: 'vtabGeneral' };
            const vtabId = vtabMap[tabName];
            if (vtabId) {
                const vtab = document.getElementById(vtabId);
                if (vtab) vtab.classList.add('active');
            }
            // Panes
            document.querySelectorAll('.card-vtab-pane').forEach(c => c.classList.remove('active'));
            const paneMap = { card: 'cardPaneCard', skins: 'cardPaneSkins', general: 'cardPaneGeneral' };
            const paneId = paneMap[tabName];
            if (paneId) {
                const pane = document.getElementById(paneId);
                if (pane) pane.classList.add('active');
            }
            // Compatibilité legacy (anciens IDs)
            const legacyMap = { general: 'generalTab', skins: 'skinsTab' };
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            if (legacyMap[tabName]) {
                const el = document.getElementById(legacyMap[tabName]);
                if (el) el.classList.add('active');
            }
            if (tabName === 'skins') renderSkinsTab();
        }

        function switchTabProgrammatically(tabName) {
            currentTab = tabName;
            document.querySelectorAll('.card-vtab').forEach(t => t.classList.remove('active'));
            const vtabMap = { card: 'vtabCarte', skins: 'vtabSkins', general: 'vtabGeneral' };
            const vtabId = vtabMap[tabName] || 'vtabCarte';
            const vtab = document.getElementById(vtabId);
            if (vtab) vtab.classList.add('active');
            document.querySelectorAll('.card-vtab-pane').forEach(c => c.classList.remove('active'));
            const paneMap = { card: 'cardPaneCard', skins: 'cardPaneSkins', general: 'cardPaneGeneral' };
            const paneId = paneMap[tabName] || 'cardPaneCard';
            const pane = document.getElementById(paneId);
            if (pane) pane.classList.add('active');
            // Compat legacy
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            const legacyMap = { general: 'generalTab', skins: 'skinsTab' };
            if (legacyMap[tabName]) {
                const el = document.getElementById(legacyMap[tabName]);
                if (el) el.classList.add('active');
            }
        }

