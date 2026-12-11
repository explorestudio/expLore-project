        // ══════════════════════════════════════════════════════════════
        // HUB DU QG (indextest) — PNJ, porte scellée, verrou de l'Explorium
        // L'état (clé, porte, accueil) est déclaré près de _villeDuLivreUnlocked
        // et sauvegardé ; HUB_NPCS est déclaré avant VN_SPEAKERS.
        // ══════════════════════════════════════════════════════════════
        // Réplique contenant du html (mots-clés de VN_MOTS_CLES) : rendu `html`.
        const _hubSay = (id, line) => /</.test(line) ? { speaker: HUB_NPCS[id].nom, html: line } : { speaker: HUB_NPCS[id].nom, line };
        // Répliques à mots-clés (couleur) : la chaîne sert aussi de clé de traduction.
        const _HUB_HTML = {
            qg:        "Ne me demande pas où se trouve le " + vnMot('qg', 'QG') + ". Le Professeur Ricardo t'expliquera, si tu as une heure devant toi.",
            explorium: "À gauche, tes quartiers. Ici, le hall. Au fond, la salle de l'" + vnMot('explorium', 'Explorium') + ". On ne l'ouvre pas à tout le monde.",
            nebuleuses: 'Ce que sont les ' + vnMot('nebuleuse', 'nébuleuses') + ' ? Va en parler au Professeur Ricardo, c’est le spécialiste en la matière',
            porte:     "Derrière cette porte, l'" + vnMot('explorium', 'Explorium') + ". Toutes les mémoires extraites, remises à leur place d'origine.",
            dedans:    "Tu te demandes où tu es ? À l'intérieur d'une " + vnMot('nebuleuse', 'nébuleuse') + ". Le " + vnMot('qg', 'QG') + " tout entier n'existe que là-dedans.",
            // David, 24/10 : le QG n'est pas dans une nébuleuse, on n'apprend pas à y entrer.
            science:   "Longtemps, on s'est contentés d'étudier les " + vnMot('nebuleuse', 'nébuleuses') + " de loin. Puis on a appris à les cristalliser. Ici, tout le monde s'y entraîne, des mois durant.",
            fauteuil:  "Ces fauteuils ne sont pas pour les visiteurs. Il faut d'abord savoir se concentrer… Tu es encore Novice. Ça viendra.",
            dormeur:   "Chut… Ne les réveille pas. Ils sont dans l'" + vnMot('explorium', 'Explorium') + ", ils reviendront d'eux-mêmes.",
            clara:     'J’en reviens pas, tu étais si rapide quand tu cristallisais les ' + vnMot('nebuleuse', 'nébuleuses') + ' ! Ça m’a pris un temps fou d’y arriver sur un artefact lors de ma préparation.',
        };
        const HUB_LINES = {
            accueil: [
                _hubSay('odile', 'Ah, te voilà. La nouvelle recrue.'),
                _hubSay('odile', _HUB_HTML.qg),
                _hubSay('odile', _HUB_HTML.explorium),
            ],
            odile: [
                // Annexe B du document de dialogues v0.83 (Odile, l'Archiviste)
                _hubSay('odile', _HUB_HTML.nebuleuses),
                _hubSay('odile', "Chaque carte que tu rapportes, je la classe. Personnage, lieu ou objet, puis un domaine. C'est comme ça qu'on s'y retrouve."),
                _hubSay('odile', "Samir te dira qu'on range trop. Samir n'a jamais retrouvé un dossier de sa vie."),
            ],
            samir: [
                _hubSay('samir', "J'aime traîner sur les berges parfois. J'espère que je t'y croiserai."),
                _hubSay('samir', "Les parcs, les jardins, les quais. La ville a une mémoire verte, et on la collecte trop peu."),
                _hubSay('samir', "Mélanie veut tout mettre en tiroirs. Moi je dis qu'un arbre ne tient pas dans un tiroir."),
            ],
            aureleSansCle: [
                // [AJOUT] 20/10, à valider par David : la porte a disparu, les fauteuils la remplacent.
                _hubSay('aurele', "Ces fauteuils, c'est moi qui les entretiens. On y part plus loin que n'importe quelle porte, sans bouger d'un pouce."),
                _hubSay('aurele', "Comment il marche ? Il tourne. C'est tout ce qu'on a besoin de savoir, ici."),
            ],
            aureleCle: [
                _hubSay('aurele', "Tu as la clé. Pose la main sur le sceau, il te reconnaîtra."),
            ],
            aureleOuverture: [
                _hubSay('aurele', "Voilà. Il est à toi, maintenant. Enfin, à nous tous."),
            ],
            aureleApres: [
                _hubSay('aurele', "Il tourne bien, aujourd'hui."),
                _hubSay('aurele', "Il y a des jours où on l'entend presque. Comme un murmure. Ne fais pas attention."),
            ],
            // Fauteuils de l'Explorium (David, 20/10). « dormeur » : [AJOUT] à valider.
            fauteuilVerrou: [
                _hubSay('scientifique', _HUB_HTML.fauteuil),
            ],
            dormeur: [
                _hubSay('scientifique', _HUB_HTML.dormeur),
            ],
            // L'objet du guéridon (David, 24/10) : jamais nommé. La 2e réplique
            // attend que Clara ait parlé du « ça » (section 18).
            sphere: [
                _hubSay('scientifique', "Ne touche pas à ça ! … Enfin. Il aide à se concentrer, à lâcher prise. Les novices en ont tous besoin, au début."),
            ],
            sphereApresClara: [
                _hubSay('scientifique', "Toujours pas besoin de ça ? Les autres vont finir par être jaloux."),
            ],
            scientifique: [
                // David, 20/10 : « Tu te demandes où tu es ?… » et « Celle-ci, on l'a stabilisée… » retirées.
                _hubSay('scientifique', _HUB_HTML.science),
            ],
        };

        // Index cyclique par jeu de répliques : mémoire de session, non sauvegardé.
        const _hubLineIdx = {};
        function _hubSayNext(cle) {
            const lignes = HUB_LINES[cle];
            const i = _hubLineIdx[cle] || 0;
            _hubLineIdx[cle] = (i + 1) % lignes.length;
            vnShow([lignes[i]]);
        }
        function _hubVnOpen() {
            const ov = document.getElementById('vnOverlay');
            return !!(ov && ov.classList.contains('show'));
        }

        let _hubOpening   = false;   // séquence d'ouverture de la porte en cours
        let _hubPopRunning = false;  // chute du cadenas en cours

        function hubTalkTo(id) {
            if (_hubVnOpen() || _hubOpening) return;
            if (id === 'jeune_fille') {
                // Clara au QG (section 15, Annexe B) : ses deux répliques, à tour de rôle.
                const lignes = HUB_JF_LIGNES.qg();
                const i = _hubLineIdx.jeune_fille || 0;
                _hubLineIdx.jeune_fille = (i + 1) % lignes.length;
                vnShow([lignes[i]]);
                return;
            }
            if (id === 'scientifique' && _tutoScene19()) return;
            if (id !== 'aurele') { _hubSayNext(id); return; }
            if (_hubExploriumOpened)   _hubSayNext('aureleApres');
            else if (_hubExploriumKey) vnShow(HUB_LINES.aureleCle);
            else                       _hubSayNext('aureleSansCle');
        }

        // À chaque ouverture du QG : plaques, état de la porte, pastille, accueil.
        function _hubOnOpenQG() {
            _hubInitNpcs();
            _hubRefreshDoor();
            const dot = document.getElementById('hubNotifDot');
            if (dot) dot.style.display = 'none';
            // Accueil d'Odile : une seule fois, et seulement tutoriel terminé.
            // Pendant le tutoriel, la jeune fille découvre que le joueur n'est
            // pas de l'Organisation : « la nouvelle recrue » viendrait trop tôt.
            // Seulement à une arrivée dans le hall (« Ici, le hall ») : venu par
            // « Aller au QG », le joueur est dans la salle, l'accueil attend.
            if (!_hubWelcomeSeen && _obDone && _studioNextZone == null && !_hubVnOpen()) {
                _hubWelcomeSeen = true;   // posé tout de suite : pas de double accueil
                setTimeout(() => vnShow(HUB_LINES.accueil, () => saveProgress()), 500);
            }
        }

        // Plaques de nom : texte tiré de HUB_NPCS, cadre ajusté au texte.
        // « ! » au-dessus de Ricardo tant que la quête « Rencontrer le Professeur
        // Ricardo » est en cours (section 19).
        function _hubMajAlerteRicardo() {
            const el = document.getElementById('hubRicardoAlerte');
            if (!el) return;
            let actif = false;
            try { const q = _tutoQuetes().ricardo; actif = !_obDone && !!q && q.etat === 'active'; } catch (e) {}
            el.style.display = actif ? '' : 'none';
        }
        function _hubInitNpcs() {
            _hubMajAlerteRicardo();
            document.querySelectorAll('[data-hub-npc]').forEach(g => {
                const npc   = HUB_NPCS[g.dataset.hubNpc];
                const txt   = g.querySelector('.hub-npc-plate text');
                const cadre = g.querySelector('.hub-npc-plate rect');
                if (!npc || !txt || !cadre) return;
                // La jeune fille : « Clara » une fois présentée (section 12).
                const nom = g.dataset.hubNpc === 'jeune_fille' ? nomClara() : npc.nom;
                txt.textContent = npc.role ? nom + ' · ' + T(npc.role) : T(nom);
                let w = 0;
                try { w = txt.getComputedTextLength(); } catch (e) {}
                if (w > 0) {
                    cadre.setAttribute('width', (w + 12).toFixed(1));
                    cadre.setAttribute('x', (-(w + 12) / 2).toFixed(1));
                }
            });
        }

        // ── Porte scellée ──
        function _hubRefreshDoor() {
            // Clara au QG (section 15) : elle accompagne le joueur dans le hall,
            // entre Odile et Samir (son dessin vit dans la salle de l'Explorium :
            // on le déplace une fois dans le SVG du hall, même repère 400×370).
            // Placée avant le test de la porte : la porte est retirée (20/10) et
            // ce retour anticipé la laissait cachée.
            const jf = document.getElementById('hubNpc-jeune_fille');
            const hall = document.getElementById('hubHallSvg');
            if (jf && hall && jf.parentNode !== hall) {
                hall.appendChild(jf);
                jf.setAttribute('transform', 'translate(192,262)');
            }
            if (jf) jf.style.display = _hubJfPresente() ? '' : 'none';
            // Fauteuils (24/10) : halo dès l'Explorium ouvert
            const salle = document.getElementById('hubExploriumSvg');
            if (salle) salle.classList.toggle('hub-explo-ouvert', _exploriumAccessible());
            const porte = document.getElementById('hubDoor');
            if (!porte || _hubOpening) return;
            porte.classList.toggle('door--sealed', !_hubExploriumKey && !_hubExploriumOpened);
            porte.classList.toggle('door--ready',   _hubExploriumKey && !_hubExploriumOpened);
            porte.classList.toggle('door--open',    _hubExploriumOpened);
        }

        // ── La jeune fille au QG ──
        // Elle a donné la clé sur la mappe (« Je t'y attends ») : le joueur la
        // retrouve devant la porte de la salle. C'est ici, et plus dans
        // l'Explorium, qu'elle en parle explicitement. [AJOUT] : répliques à
        // valider par David, hormis celle devant la nébuleuse (demandée).
        // Test Bellecour (décision du 13/10) : la clé, la porte à ouvrir et la
        // scène d'arrivée devant la porte sont retirées. Clara est au QG à partir
        // de la section 15 (_hubJfPresente) ; ses répliques sont celles de
        // l'Annexe B du document de dialogues v0.83.
        const HUB_JF_LIGNES = {
            qg: () => [
                { speaker: nomClara(), line: 'Ça y est, tu as fait le tour ? N’hésite pas à retourner parler à tout le monde quand tu le souhaites !' },
                { speaker: nomClara(), html: _HUB_HTML.clara },
            ],
            nebuleuse: [
                { speaker: 'La jeune fille', line: 'Ferme les yeux. Concentre-toi, et pense à tes cartes.' },
                { speaker: 'La jeune fille', line: 'Certaines permettent d\'en apprendre encore plus dans l\'Explorium.' },
            ],
        };
        // Présente au QG dès que le joueur y arrive avec elle (section 15).
        function _hubJfPresente() {
            if (typeof _tutoEtat !== 'object' || !_tutoEtat) return false;
            return !!_tutoEtat.s15 && _tutoEtat.s15 !== 'dialogue';
        }

        // Arrivée dans la salle de l'Explorium : ancienne scène devant la porte,
        // retirée (décision du 13/10). Laissée sans effet ; appelée par
        // _updateStudioZone.
        function _hubJfArrivee() {
            // Section 15 : « Accompagne-le dans ses quartiers sur la gauche » —
            // la flèche des quartiers pulse jusqu'à ce que le joueur y entre.
            if (_studioZone === 0) uiArreterPulse('#studioNavLeft');
        }

        // ── Fauteuils de l'Explorium (David, 20/10) ──
        // Explorium débloqué : un fauteuil libre l'ouvre. Sinon Ricardo explique.
        function hubFauteuilTap(el) {
            if (_hubVnOpen() || _hubOpening) return;
            if (!_exploriumAccessible()) { vnShow(HUB_LINES.fauteuilVerrou); return; }
            if (el && el.dataset.libre !== '1') { hubDormeurTap(); return; }
            _hubVersExplorium();
        }
        // Entrée dans l'Explorium depuis le QG : le bouton retour y ramènera,
        // dans la salle de l'Explorium (David, 24/10 ; v2Retour).
        let _exploriumDepuisQG = false;
        function _hubVersExplorium() {
            // Le QG reste à l'écran pendant la transition, il se ferme une fois parti
            openMindmap(() => closeStudioScreen());
            _exploriumDepuisQG = true;
        }
        function hubDormeurTap() {
            if (_hubVnOpen() || _hubOpening) return;
            vnShow(HUB_LINES.dormeur);
        }
        function hubSphereTap() {
            if (_hubVnOpen() || _hubOpening) return;
            const claraEnAParle = typeof _tutoEtat === 'object' && _tutoEtat && !!_tutoEtat.s19;   // après la scène de Ricardo (section 19)
            vnShow(claraEnAParle ? HUB_LINES.sphere.concat(HUB_LINES.sphereApresClara) : HUB_LINES.sphere);
        }

        function hubDoorTap() {
            if (_hubVnOpen() || _hubOpening) return;
            if (_hubExploriumOpened) { _hubVersExplorium(); return; }
            // Lot 1.1 : sans clé (parcours joueur avant la section 17), porte inerte ;
            // la réplique « Scellée… la clé de l'Organisation » n'est plus jouée.
            if (!_hubExploriumKey) return;
            _hubOpenDoor();
        }

        function _hubOpenDoor() {
            const porte = document.getElementById('hubDoor');
            _hubOpening = true;
            porte.classList.add('door--breaking');                  // 1. le sceau se brise (500 ms)
            setTimeout(() => {
                porte.classList.remove('door--breaking', 'door--ready');
                porte.classList.add('door--open');                    // 2. la porte s'ouvre, la lumière monte (400 ms)
                setTimeout(() => {
                    _hubExploriumOpened   = true;                     // 3. état, sauvegarde, verrous
                    _hubPadlockPopPending = true;
                    const dot = document.getElementById('hubNotifDot');
                    if (dot) dot.style.display = 'none';
                    saveProgress();
                    _hubRefreshLockUI();
                    _hubRefreshNavHint();
                    // 4. réplique devant la nébuleuse (la jeune fille si elle est là,
                    //    sinon Aurèle), puis l'Explorium
                    const _jfLa = !!document.getElementById('hubNpc-jeune_fille')
                        && document.getElementById('hubNpc-jeune_fille').style.display !== 'none';
                    vnShow(_jfLa ? HUB_JF_LIGNES.nebuleuse : HUB_LINES.aureleOuverture, () => {
                        _hubOpening = false;
                        _hubVersExplorium();
                        // (Ancienne scène 2 — explications de la jeune fille après
                        // l'ouverture de la porte — retirée, décision du 13/10.)
                    });
                }, 400);
            }, 500);
        }

        // Clé en main, porte fermée : la flèche vers la salle pulse depuis le hall.
        function _hubRefreshNavHint() {
            const btnR = document.getElementById('studioNavRight');
            if (btnR) btnR.classList.toggle('hub-nav-pulse',
                _studioZone === 1 && _hubExploriumKey && !_hubExploriumOpened);
        }

        // ── Verrou de l'Explorium ──
        // Apparence verrouillée des trois boutons Explorium. Le cadenas reste
        // affiché tant que sa chute n'a pas été jouée, même porte ouverte.
        function _hubRefreshLockUI() {
            const verrou = _hubExploriumLocked() || _hubPadlockPopPending;
            document.querySelectorAll('#btnMemorial, .alb-memorial-btn, .journal-screen-memorial-btn')
                .forEach(b => b.classList.toggle('is-locked', verrou));
        }

        // Chute du cadenas : à la fermeture de l'Explorium qui suit l'ouverture
        // de la porte (closeVoutV2), ou au démarrage si elle est restée en attente.
        function _hubPlayPadlockPop() {
            if (!_hubPadlockPopPending || _hubPopRunning) return;
            _hubPopRunning = true;
            const badge = document.querySelector('#btnMemorial .hub-lock-badge');
            if (badge) badge.classList.add('hub-lock-badge--fall');    // 1. grossit, pivote, tombe (700 ms)
            setTimeout(() => {
                if (badge) badge.classList.remove('hub-lock-badge--fall');
                _hubPadlockPopPending = false;
                _hubRefreshLockUI();                                     // 2. l'icône retrouve sa couleur
                showToast("L'Explorium est ouvert. Il est désormais accessible depuis la barre.");
                if (_hubVaultNotifPending) {                             // pastille retenue pendant le verrou
                    showVaultNotification();
                    _hubVaultNotifPending = false;
                }
                saveProgress();
                _hubPopRunning = false;
            }, 700);
        }

        // Anciennes scènes 2 et 3 de la jeune fille (test 2, Bellecour) : retirées
        // (code mort depuis la refonte du 13/10). Les deux drapeaux restent, ils
        // sont lus et écrits par la sauvegarde.
        let _bellecourScene2bVue   = false;   // explications dans l'Explorium jouées
        let _bellecourFinaleJouee  = false;   // scène 3 jouée jusqu'au bout

        // Dès le chargement du script, sans attendre loadProgress (qui suit le
        // 'load' de la carte) : l'apparence reste alignée sur la garde
        // d'openMindmap, qui lit le même état. initApp la rafraîchit ensuite.
        _hubRefreshLockUI();

        // ==================== ECHOES ====================

        // Touch drag state
        let touchDragSupertype = null;
        let touchDragGhost = null;

        function createTouchGhost(supertype, info) {
            const ghost = document.createElement('div');
            ghost.style.cssText = `
                position: fixed; z-index: 9999; pointer-events: none;
                width: 48px; height: 48px; border-radius: 50%;
                background: ${info.color}; border: 3px solid white;
                display: flex; align-items: center; justify-content: center;
                font-size: 22px; opacity: 0.85;
                box-shadow: 0 6px 20px rgba(0,0,0,0.4);
                transform: translate(-50%, -50%) scale(1.15);
                transition: transform 0.05s;
            `;
            ghost.innerHTML = supertypeGlyphe(supertype);
            document.body.appendChild(ghost);
            return ghost;
        }

        function getSlotAtPoint(x, y) {
            const slots = document.querySelectorAll('.echo-slot:not(.filled)');
            for (const slot of slots) {
                const r = slot.getBoundingClientRect();
                if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return slot;
            }
            return null;
        }

        function renderEchoInventory() {
            if (!selectedCard) return;
            const div = document.getElementById('echoInventory');
            if (!div) return; // élément absent (footer carnet supprimé)
            div.innerHTML = '';

            // Collect valid supertypes for this card
            const validTypes = [selectedCard.supertype];
            if (selectedCard.supertype2) validTypes.push(selectedCard.supertype2);

            const anyEcho = validTypes.some(st => (bagInv.echos[st] || 0) > 0);
            if (!anyEcho) {
                const label = validTypes.map(st => T(SUPERTYPES[st].name)).join(' / ');
                div.innerHTML = `<div style="color:#9ca3af;text-align:center;width:100%;padding:20px;">${TF('Aucun écho %1', label)}</div>`;
                return;
            }

            validTypes.forEach(function(st) {
                const count = bagInv.echos[st] || 0;
                if (count === 0) return;
                const info = SUPERTYPES[st];

                const item = document.createElement('div');
                item.className = 'echo-inventory-item';

                const orb = document.createElement('div');
                orb.className = 'echo-orb supertype-' + st;
                orb.draggable = true;
                orb.innerHTML = supertypeGlyphe(st);
                orb.dataset.supertype = st;

                // ── Mouse drag (desktop) ──
                orb.ondragstart = function(e) { e.dataTransfer.setData('supertype', st); orb.classList.add('dragging'); };
                orb.ondragend = function() { orb.classList.remove('dragging'); };

                // ── Touch drag (mobile) ──
                orb.addEventListener('touchstart', function(e) {
                    e.preventDefault();
                    touchDragSupertype = st;
                    const t = e.touches[0];
                    touchDragGhost = createTouchGhost(st, info);
                    touchDragGhost.style.left = t.clientX + 'px';
                    touchDragGhost.style.top  = t.clientY + 'px';
                    orb.classList.add('dragging');
                }, { passive: false });

                orb.addEventListener('touchmove', function(e) {
                    e.preventDefault();
                    if (!touchDragGhost) return;
                    const t = e.touches[0];
                    touchDragGhost.style.left = t.clientX + 'px';
                    touchDragGhost.style.top  = t.clientY + 'px';
                    document.querySelectorAll('.echo-slot').forEach(function(s) { s.classList.remove('drag-over'); });
                    const slot = getSlotAtPoint(t.clientX, t.clientY);
                    if (slot && !slot.classList.contains('filled')) slot.classList.add('drag-over');
                }, { passive: false });

                orb.addEventListener('touchend', function(e) {
                    e.preventDefault();
                    if (!touchDragGhost) return;
                    const t = e.changedTouches[0];
                    const slot = getSlotAtPoint(t.clientX, t.clientY);
                    document.querySelectorAll('.echo-slot').forEach(function(s) { s.classList.remove('drag-over'); });
                    touchDragGhost.remove(); touchDragGhost = null;
                    orb.classList.remove('dragging');
                    if (slot && !slot.classList.contains('filled') && touchDragSupertype) {
                        const slotId = slot.dataset.slotId;
                        if (validTypes.includes(touchDragSupertype)) {
                            placeEchoInSlot(slotId, touchDragSupertype);
                            bagInv.echos[touchDragSupertype]--;
                            renderEchoInventory();
                        }
                    }
                    touchDragSupertype = null;
                }, { passive: false });

                if (count > 1) {
                    const badge = document.createElement('div');
                    badge.className = 'echo-count';
                    badge.textContent = count;
                    item.appendChild(badge);
                }
                item.appendChild(orb);
                div.appendChild(item);
            });
        }

        function placeEchoInSlot(slotId, supertype) {
            const slotNum = slotId.replace('slot', '');
            const slot = document.getElementById(`echoSlot${slotNum}`);
            const content = slot.querySelector('.echo-slot-content');
            const info = SUPERTYPES[supertype];
            content.innerHTML = supertypeGlyphe(supertype);
            content.style.background = info.color;
            slot.classList.add('filled', `supertype-${supertype}`);
            // Save per-card
            if (selectedCard) {
                if (!cardJournals[selectedCard.id]) cardJournals[selectedCard.id] = {};
                cardJournals[selectedCard.id][slotId] = supertype;
            }
            placedEchoes[slotId] = supertype; // kept for compat
            const contentDiv = document.getElementById(`unlockedContent${slotNum}`);
            if (contentDiv) {
                contentDiv.querySelector('.unlocked-content-text').textContent = ECHO_UNLOCKS[slotId];
                contentDiv.classList.remove('hidden');
            }
        }

        // ==================== DISTANCE TRACKER (GPS Haversine + filtres) ====================
        // Suit la distance parcourue par le joueur via le watchPosition existant.
        // Filtres : 5m min, 15 km/h max par tronçon, accuracy < 50m. Détection mode véhicule.
        const _DIST = {
            MIN_MOVE_M: 10,                 // plancher : ignore tout déplacement < 10m (couvre la dérive GPS à l'arrêt, y compris quand la précision rapportée est "bonne")
            ACCURACY_MOVE_FACTOR: 1,        // zone morte = max(MIN_MOVE_M, précision GPS brute × ce facteur)
            MAX_SEGMENT_KMH: 15,            // tronçon individuel : marche rapide / vélo cool
            MAX_ACCURACY_M: 25,             // précision GPS brute au-delà : rien n'est compté (intérieur / Wi-Fi = souvent 20-50 m,
                                            // et sans vitesse capteur le filtre y dérive lentement : distance fantôme téléphone posé)
            // Détection véhicule (moyenne mobile)
            VEHICLE_AVG_KMH_TRIGGER: 12,    // si moy 60s > 12 km/h soutenu → véhicule
            VEHICLE_RECOVER_KMH: 8,         // si moy 30s < 8 km/h → on reprend
            VEHICLE_TRIGGER_WINDOW_MS: 60000,
            VEHICLE_RECOVER_WINDOW_MS: 30000,
            // Fenêtre des segments récents pour calculer la moyenne mobile
            HISTORY_WINDOW_MS: 60000
        };
        // État du tracker (en mémoire uniquement, pas persisté)
        let _distLastLat = null;        let _distLastLng = null;
        let _distLastTs = null;
        let _distVehicleMode = false;
        let _distVehicleToastShown = false;
        // Historique des derniers segments : { ts, distM, dtMs, kmh }
        let _distHistory = [];

        // Distance entre deux points GPS (formule de Haversine, en mètres)
        function _haversineMeters(lat1, lng1, lat2, lng2) {
            const R = 6371000;
            const toRad = d => d * Math.PI / 180;
            const dLat = toRad(lat2 - lat1);
            const dLng = toRad(lng2 - lng1);
            const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng/2)**2;
            return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
        }

        // Clé de semaine ISO (lundi = début) : "2025-W18"
        function _isoWeekKey(date) {
            const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
            const dayNum = d.getUTCDay() || 7;
            d.setUTCDate(d.getUTCDate() + 4 - dayNum);
            const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
            const weekNum = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
            return d.getUTCFullYear() + '-W' + String(weekNum).padStart(2, '0');
        }

        // Reset des compteurs quotidien/hebdo si on a changé de jour ou de semaine
        function _resetDistanceCountersIfNewPeriod() {
            // Ne rien faire tant que la sauvegarde n'est pas chargée : sinon on risque
            // de remettre les compteurs à zéro sur l'objet par défaut, avant que
            // loadProgress() ait restauré les vraies valeurs (ordre non déterministe
            // entre startGPS et map 'load'). C'était la cause des compteurs qui
            // chutaient (50 → 13 → 0) à la réouverture de l'app.
            if (!_progressLoaded) return false;
            const now = new Date();
            const today = now.toISOString().slice(0, 10); // "YYYY-MM-DD"
            const weekKey = _isoWeekKey(now);
            let changed = false;
            if (playerStats._lastDistDay !== today) {
                playerStats.distance_today = 0;
                playerStats._lastDistDay = today;
                changed = true;
            }
            if (playerStats._lastDistWeekKey !== weekKey) {
                playerStats.distance_week = 0;
                playerStats._lastDistWeekKey = weekKey;
                changed = true;
            }
            return changed;
        }

        // Marque que le joueur est sorti aujourd'hui (pour achievement "Nomade")
        function _markOutingDay() {
            const today = new Date().toISOString().slice(0, 10);
            if (!playerStats._outingsDays) playerStats._outingsDays = [];
            if (playerStats._outingsDays.indexOf(today) === -1) {
                playerStats._outingsDays.push(today);
                // On garde max 30 jours pour éviter que le tableau grossisse
                if (playerStats._outingsDays.length > 30) {
                    playerStats._outingsDays = playerStats._outingsDays.slice(-30);
                }
                playerStats.outings_days = playerStats._outingsDays.length;
            }
        }

        // Calcule la vitesse moyenne (km/h) sur les derniers `windowMs` millisecondes
        function _avgSpeedKmh(windowMs) {
            const now = Date.now();
            const recent = _distHistory.filter(s => (now - s.ts) <= windowMs);
            if (!recent.length) return 0;
            const totalDist = recent.reduce((acc, s) => acc + s.distM, 0);
            const totalDt = recent.reduce((acc, s) => acc + s.dtMs, 0);
            if (totalDt <= 0) return 0;
            return (totalDist / 1000) / (totalDt / 3600000);
        }

        // Affiche un toast discret quand le mode véhicule est détecté/levé
        function _showVehicleToast(activated) {
            if (typeof showToast === 'function') {
                showToast(activated ? '🚗 Mode véhicule détecté — distance non comptée' : '🚶 Mode marche repris — distance comptée');
            }
        }

        // Point d'entrée appelé depuis le watchPosition
        function _trackDistanceFromGps(position) {
            try {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                const acc = position.coords.accuracy;
                const ts = position.timestamp || Date.now();

                // Reset périodes (jour/semaine) si nécessaire
                _resetDistanceCountersIfNewPeriod();

                // Filtre 1 : GPS fiable et joueur en mouvement. La précision lue est celle
                // du GPS (brute), pas celle du filtre (2-3 m, flatteuse). Immobile, précision
                // dégradée ou signal perdu : rien n'est compté, et l'ancre se recale pour que
                // la dérive ne s'accumule pas puis ne soit comptée d'un coup plus tard.
                const brut = GeoEngine.getRaw();
                const accBrute = brut ? brut.accuracy : acc;
                const etatGps = GeoEngine.getState();
                if ((accBrute != null && accBrute > _DIST.MAX_ACCURACY_M)
                    || etatGps === 'still' || etatGps === 'degraded' || etatGps === 'lost') {
                    _distLastLat = lat;
                    _distLastLng = lng;
                    _distLastTs = ts;
                    return;
                }

                // Premier point : on initialise et on sort
                if (_distLastLat === null) {
                    _distLastLat = lat;
                    _distLastLng = lng;
                    _distLastTs = ts;
                    return;
                }

                const distM = _haversineMeters(_distLastLat, _distLastLng, lat, lng);
                const dtMs = Math.max(1, ts - _distLastTs);
                const kmh = (distM / 1000) / (dtMs / 3600000);

                // Filtre 2 : mouvement minimum (anti-bruit GPS quand on est immobile),
                // au moins égal à la précision du GPS
                if (distM < Math.max(_DIST.MIN_MOVE_M, (accBrute || 0) * _DIST.ACCURACY_MOVE_FACTOR)) {
                    // On ne met à jour NI la position NI l'heure de l'ancre : la vitesse du
                    // tronçon se calcule sur le temps réellement mis à parcourir ces 10 m.
                    // (Avant : l'heure avançait à chaque point, et 10 m « en 1 s » donnaient
                    // 36 km/h → tronçon rejeté par le filtre 3. En marche, presque rien
                    // n'était compté.) L'immobilité est gérée par GeoEngine (étage 3).
                    return;
                }

                // Filtre 3 : vitesse instantanée max (anti-saut GPS / anti-cheat tronçon)
                if (kmh > _DIST.MAX_SEGMENT_KMH) {
                    // Tronçon trop rapide : on resync sur la nouvelle position SANS compter
                    _distLastLat = lat;
                    _distLastLng = lng;
                    _distLastTs = ts;
                    return;
                }

                // Ajout à l'historique pour calcul de moyennes mobiles
                _distHistory.push({ ts, distM, dtMs, kmh });
                // Purge l'historique > fenêtre
                const cutoff = ts - _DIST.HISTORY_WINDOW_MS;
                _distHistory = _distHistory.filter(s => s.ts >= cutoff);

                // Détection mode véhicule (moyennes mobiles)
                const avg60 = _avgSpeedKmh(_DIST.VEHICLE_TRIGGER_WINDOW_MS);
                const avg30 = _avgSpeedKmh(_DIST.VEHICLE_RECOVER_WINDOW_MS);
                if (!_distVehicleMode && avg60 > _DIST.VEHICLE_AVG_KMH_TRIGGER) {
                    _distVehicleMode = true;
                    if (!_distVehicleToastShown) { _showVehicleToast(true); _distVehicleToastShown = true; }
                } else if (_distVehicleMode && avg30 < _DIST.VEHICLE_RECOVER_KMH) {
                    _distVehicleMode = false;
                    _distVehicleToastShown = false;
                    _showVehicleToast(false);
                }

                // Si on est en mode véhicule, on resync sans compter
                if (_distVehicleMode) {
                    _distLastLat = lat;
                    _distLastLng = lng;
                    _distLastTs = ts;
                    return;
                }

                // ✓ Tronçon valide : on incrémente les compteurs
                playerStats.distance_total = (playerStats.distance_total || 0) + distM;
                playerStats.distance_today = (playerStats.distance_today || 0) + distM;
                playerStats.distance_week  = (playerStats.distance_week  || 0) + distM;

                // Marquer le jour de sortie
                _markOutingDay();

                // v3 : créditer la marche à la zone courante.
                addZoneDistance(lat, lng, distM);
                if (typeof refreshZonesLayer === 'function') refreshZonesLayer();

                // Mise à jour de la position de référence
                _distLastLat = lat;
                _distLastLng = lng;
                _distLastTs = ts;

                // Notifier les achievements (utilise updateStat existant)
                if (typeof updateStat === 'function') {
                    // Update des stats Distance — total en MÈTRES (pour les seuils 1000, 10000, 50000…)
                    updateStat('distance_total', playerStats.distance_total);
                    updateStat('outings_days', playerStats.outings_days);
                }

                // Sauvegarde occasionnelle (tous les 50m parcourus environ)
                if (!_DIST._saveCounter) _DIST._saveCounter = 0;
                _DIST._saveCounter += distM;
                if (_DIST._saveCounter >= 50) {
                    _DIST._saveCounter = 0;
                    if (typeof saveProgress === 'function') saveProgress();
                }

                // Mise à jour de l'affichage si l'écran de progression est ouvert
                if (typeof refreshProgDistanceUI === 'function') refreshProgDistanceUI();
            } catch(e) {
                console.error('[distance] erreur tracker:', e);
            }
        }

        // Format helper : mètres → "X m" ou "X.YY km"
        function formatDistance(m) {
            if (!m || m < 1) return '0 m';
            if (m < 1000) return Math.round(m) + ' m';
            return (m / 1000).toFixed(2).replace('.', ',') + ' km';
        }

        // ==================== GEOENGINE ====================
        // Moteur de géolocalisation du test terrain (brief géoloc, oct. 2026).
        // Seul endroit du fichier qui parle à navigator.geolocation.
        //   watchPosition (~1 Hz) → étage 1 rejet → étage 2 Kalman
        //   → étage 3 immobilité → étage 4 rendu rAF
        // Règle : l'affichage lit getDisplay(), le jeu lit getFiltered().
        // Aucune décision de capture ne se prend sur la position affichée.
        // Lots A-F : étages 0 à 5, robustesse terrain, journal, panneau debug.
        // L'hystérésis de capture vit côté jeu (_zoneOk), réglée par ce CONFIG.
        const GeoEngine = (function () {
            // Réglages terrain : tout se règle ici, sans toucher à la logique.
            const CONFIG = {
                // Étage 0 — acquisition
                WATCH_TIMEOUT_MS: 10000,        // délai max d'un fix avant une erreur TIMEOUT
                // Étage 1 — rejet
                ENABLE_REJECT: true,
                ACCURACY_MAX_M: 50,             // point plus imprécis : rejeté
                SPEED_MAX_MS: 12,               // vitesse implicite max depuis le dernier point accepté
                SPEED_ACCURACY_MARGIN: true,    // distance diminuée des deux précisions avant le calcul :
                                                // sans ça, le seul bruit GPS fait rejeter 16 % des bons points à 6 m de précision
                REJECT_MAX_CONSECUTIVE: 4,      // au-delà, le point suivant passe de force (état degraded)
                // Robustesse terrain
                FIX_TIMEOUT_MS: 15000,          // sans point accepté au-delà : état lost, marqueur figé, bandeau
                DEGRADED_MEDIAN_ACC_M: 30,      // précision médiane au-dessus de ce seuil…
                DEGRADED_WINDOW_MS: 30000,      // …sur cette fenêtre : état degraded affiché au joueur
                // Étage 2 — Kalman
                ENABLE_KALMAN: true,
                KALMAN_Q_MS2: 0.8,              // accélération typique d'un piéton (écart-type) : ↑ réactif, ↓ lisse
                KALMAN_SENSOR_SPEED: true,      // la vitesse Doppler de la puce GPS entre dans le filtre (ajout au brief) :
                                                // sans elle, le filtre cherche un mouvement dans le bruit et le marqueur danse à l'arrêt
                SENSOR_SPEED_SIGMA_MS: 0.3,     // précision supposée de cette vitesse
                // Étage 3 — immobilité (état détecté sur fenêtre glissante, jamais point par point)
                ENABLE_STILL: true,
                STILL_WINDOW_MS: 5000,          // fenêtre d'analyse
                STILL_FACTOR: 1.5,              // seuil de déplacement = STILL_FACTOR × précision moyenne…
                STILL_MAX_M: 3,                 // …plafonné : sans ce plafond, la marche lente passait pour de l'arrêt
                STILL_SPEED_MS: 0.3,            // vitesse max pour entrer en still (capteur si dispo, sinon Kalman)
                STILL_EXIT_SPEED_MS: 0.5,       // vitesse capteur qui fait sortir de l'arrêt (un seul point suffit :
                                                // au repos, le Doppler dépasse rarement 0,2 m/s)
                STILL_EXIT_SIGMA: 3,            // sans vitesse capteur : sortie si la moyenne des 4 derniers points s'écarte de 3 σ
                KALMAN_Q_STILL_MS2: 0,          // à l'arrêt, le filtre moyenne les points (vitesse forcée à 0)
                // Étage 4 — rendu
                ENABLE_RENDER: true,
                RENDER_TAU_MS: 400,             // constante de temps du lissage d'affichage (position et halo)
                RENDER_EXTRAPOLATE_MAX_MS: 1500, // l'affichage prolonge la vitesse estimée, jamais plus longtemps
                // Étage 5 — cap et caméra (la caméra est appliquée par le jeu, qui lit ces valeurs)
                ENABLE_HEADING: true,
                HEADING_MIN_SPEED_MS: 0.8,      // au-dessus : cap GPS ; en dessous : boussole
                HEADING_TAU_MS: 250,            // lissage angulaire (composantes sin/cos)
                CAMERA_DEADZONE_PX: 15,         // la caméra ne bouge pas tant que le joueur reste dans ce rayon
                                                // (brief : 60 px, soit 25 m de marche au zoom 17 ; 15 px ≈ 6 m, validé le 05/10)
                CAMERA_BEARING_TAU_MS: 600,     // rotation de la caméra vers le cap (ajout : évite les à-coups de bascule)
                CAMERA_BEARING_DEADBAND_DEG: 15, // la caméra ne tourne qu'au-delà de cet écart de cap, puis se cale et
                                                // s'arrête : la boussole tremble de quelques degrés en permanence
                CAMERA_RECENTER_MS: 800,        // durée de l'animation du bouton « recentrer »
                // Hystérésis de capture (appliquée par le jeu, cf. _zoneOk). Les rayons d'entrée
                // restent ceux de chaque type de point (décision du 05/10, pas de rayon unique de 18 m).
                CAPTURE_EXIT_FACTOR: 1.25,      // sortie de zone au-delà de rayon × facteur
                CAPTURE_DWELL_MS: 1500,         // présence continue avant activation
                CAPTURE_ACCURACY_MAX_M: 25,     // précision exigée pour capturer…
                CAPTURE_ACCURACY_MAX_LARGE_M: 35, // …sauf POI à rayon élargi (façades : Mercière, Vieux-Lyon)
                // Journal de session
                JOURNAL_MAX: 15000,             // entrées gardées (2 h à 1 Hz, avec de la marge)
                JOURNAL_SAVE_MS: 30000,         // recopie dans IndexedDB
                JOURNAL_KEEP_MS: 12 * 3600000,  // au chargement, on oublie ce qui a plus de 12 h
            };
            // ?debug=1 (ou l'ancien ?gpsdebug) : panneau de diagnostic + injection de points.
            const DEBUG = /[?&](debug=1|gpsdebug)(&|=|$)/.test(location.search);

            let _watchId = null;
            let _state = 'acquiring';
            let _raw = null;            // dernier point accepté, brut
            let _filtered = null;       // sortie de la chaîne : seule base des décisions de jeu
            let _rejectStreak = 0;
            const _stats = { rejects: 0, fixes: 0, lastRecvT: 0, intervalSum: 0, intervalN: 0, lastRawAcc: null, lastError: null };
            const _listeners = { fix: [], statechange: [], reject: [], error: [] };

            function on(ev, cb) { if (_listeners[ev]) _listeners[ev].push(cb); }
            function _emit(ev, data) {
                (_listeners[ev] || []).forEach(cb => {
                    try { cb(data); } catch (e) { console.error('[geo] écouteur « ' + ev + ' » en échec', e); }
                });
            }
            function _setState(s) {
                if (s === _state) return;
                const prev = _state;
                _state = s;
                _log({ k: 'state', from: prev, to: s });
                _emit('statechange', { from: prev, to: s });
                _debugRender();
            }
            // État publié : lost > degraded > still/moving. Le mouvement (_motion) est
            // suivi à part : une précision faible ne doit pas défaire le gel à l'arrêt.
            let _motion = 'moving';     // moving | still (étage 3)
            let _forced = false;        // dernier point accepté de force (étage 1)
            let _lowAcc = false;        // précision médiane trop faible sur la fenêtre
            let _lost = false;          // pas de point frais depuis FIX_TIMEOUT_MS, ou reprise en cours
            let _lastAcceptT = 0;
            const _accRecues = [];      // { t, acc } des points reçus, pour la médiane
            function _publish() {
                _setState(_lost ? 'lost' : (_forced || _lowAcc) ? 'degraded' : (_raw ? _motion : 'acquiring'));
            }
            // Signal perdu : affichage figé (étage 4) ; l'arrêt est levé, le joueur a
            // pu marcher entre-temps. Le filtre repartira du prochain point.
            function _marquerPerdu(raison) {
                if (_lost) return;
                _lost = true;
                if (_motion === 'still') { _motion = 'moving'; _stillAt = null; }
                _log({ k: 'perdu', raison: raison });
                _publish();
            }

            // Distance en mètres, approximation équirectangulaire : exacte au
            // centimètre près à l'échelle d'une place, et sans dépendance au jeu.
            function _distM(a, b) {
                const R = 6371000, k = Math.PI / 180;
                const x = (b.lng - a.lng) * k * Math.cos((a.lat + b.lat) / 2 * k);
                const y = (b.lat - a.lat) * k;
                return Math.sqrt(x * x + y * y) * R;
            }

            // ── Journal de session ──────────────────────────────────────────
            // Tampon circulaire en mémoire, recopié dans IndexedDB toutes les 30 s
            // pour survivre à un rechargement (bannière de mise à jour, onglet
            // tué par le téléphone, plantage).
            let _journal = [];
            let _journalDirty = false;
            let _journalLoaded = false;     // pas de recopie avant la relecture : elle écraserait l'ancien journal
            let _dbP = null;

            function _log(entry) {
                _journal.push(Object.assign({ t: Date.now() }, entry));
                if (_journal.length > CONFIG.JOURNAL_MAX) _journal.splice(0, _journal.length - CONFIG.JOURNAL_MAX);
                _journalDirty = true;
            }
            function _db() {
                if (!_dbP) _dbP = new Promise((res, rej) => {
                    const rq = indexedDB.open('explore_geo_journal', 1);
                    rq.onupgradeneeded = () => rq.result.createObjectStore('journal');
                    rq.onsuccess = () => res(rq.result);
                    rq.onerror = () => rej(rq.error);
                });
                return _dbP;
            }
            function _journalSave() {
                if (!_journalLoaded || !_journalDirty || typeof indexedDB === 'undefined') return;
                _journalDirty = false;
                _db().then(db => {
                    db.transaction('journal', 'readwrite').objectStore('journal').put(_journal, 'session');
                }).catch(e => { _journalDirty = true; console.warn('[geo] journal non recopié', e); });
            }
            function _journalLoad() {
                if (typeof indexedDB === 'undefined') { _journalLoaded = true; return; }
                _db().then(db => {
                    const rq = db.transaction('journal').objectStore('journal').get('session');
                    rq.onsuccess = () => {
                        const seuil = Date.now() - CONFIG.JOURNAL_KEEP_MS;
                        const anciens = (rq.result || []).filter(e => e && e.t >= seuil);
                        // Le watch a pu écrire avant la fin de la relecture : on garde les deux, dans l'ordre.
                        _journal = anciens.concat(_journal).slice(-CONFIG.JOURNAL_MAX);
                        _journalLoaded = true;
                    };
                    rq.onerror = () => { _journalLoaded = true; };
                }).catch(e => { _journalLoaded = true; console.warn('[geo] journal illisible', e); });
            }
            function getJournalExport(testeur, version) {
                const d = new Date();
                const pad = n => String(n).padStart(2, '0');
                const stamp = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
                            + '_' + pad(d.getHours()) + pad(d.getMinutes());
                const contenu = {
                    meta: {
                        testeur: testeur, version: version || '', exporte: d.toISOString(),
                        page: location.pathname, ua: navigator.userAgent,
                        config: CONFIG, stats: Object.assign({}, _stats)
                    },
                    entrees: _journal
                };
                return { nom: 'journal_' + testeur + '_' + stamp, json: JSON.stringify(contenu) };
            }

            // ── Étage 0 : acquisition ───────────────────────────────────────
            // Un seul watch actif. La cadence (~1 Hz) est celle du matériel : la
            // fluidité viendra de l'étage 4, jamais d'un polling.
            function start() {
                if (_watchId !== null) return true;
                if (!('geolocation' in navigator)) {
                    _log({ k: 'error', code: 0, msg: 'geolocation absente' });
                    _debugRender();
                    return false;
                }
                _log({ k: 'start' });
                _lost = false;
                _lastAcceptT = performance.now();   // le délai lost court dès le démarrage
                _publish();
                // Sans autorisation à demander (Android, ordinateur), la boussole se branche d'office.
                if (!(window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function')) _brancherBoussole();
                _lancerWatch();
                requestWakeLock();
                _debugRender();
                return true;
            }
            function _lancerWatch() {
                _watchId = navigator.geolocation.watchPosition(_onRaw, _onError, {
                    enableHighAccuracy: true, maximumAge: 0, timeout: CONFIG.WATCH_TIMEOUT_MS
                });
            }
            function stop() {
                if (_watchId !== null) { navigator.geolocation.clearWatch(_watchId); _watchId = null; }
                if (_rafId !== null) { cancelAnimationFrame(_rafId); _rafId = null; }
                _libererEveil();
                _log({ k: 'stop' });
                _journalSave();
            }

            // ── Robustesse : écran allumé, reprise, perte de fix ────────────
            // Wake Lock : l'écran ne se met pas en veille pendant la session. Le
            // navigateur le relâche à chaque passage en arrière-plan : on le redemande
            // au retour. API absente (vieux iOS…) : journalisé, rien de plus.
            let _wakeLock = null;
            function requestWakeLock() {
                if (!('wakeLock' in navigator)) { _log({ k: 'eveil', ok: false, msg: 'API absente' }); return; }
                if (_wakeLock || _watchId === null || document.visibilityState !== 'visible') return;
                navigator.wakeLock.request('screen').then(w => {
                    _wakeLock = w;
                    _log({ k: 'eveil', ok: true });
                    w.addEventListener('release', () => { _wakeLock = null; });
                }).catch(e => _log({ k: 'eveil', ok: false, msg: String((e && e.message) || e) }));
            }
            function _libererEveil() {
                if (_wakeLock) { _wakeLock.release().catch(() => {}); _wakeLock = null; }
            }
            // Retour au premier plan : sur iOS, le watch s'est arrêté avec l'écran
            // verrouillé. On en relance un neuf ; lost tant qu'aucun point frais n'arrive.
            function _reprendre() {
                if (_watchId === null) return;
                navigator.geolocation.clearWatch(_watchId);
                _marquerPerdu('reprise');
                _lancerWatch();
                requestWakeLock();
            }
            // Perte de fix : au-delà de FIX_TIMEOUT_MS sans point accepté. Jamais silencieux.
            setInterval(() => {
                if (_watchId !== null && !_lost && performance.now() - _lastAcceptT > CONFIG.FIX_TIMEOUT_MS) _marquerPerdu('délai');
            }, 1000);

            function _onRaw(pos) {
                const c = pos.coords;
                const now = performance.now();
                if (_stats.lastRecvT) { _stats.intervalSum += now - _stats.lastRecvT; _stats.intervalN++; }
                _stats.lastRecvT = now;
                _stats.lastRawAcc = c.accuracy;
                const p = {
                    lat: c.latitude, lng: c.longitude, accuracy: c.accuracy, ts: pos.timestamp,
                    speed:   (c.speed   == null || isNaN(c.speed))   ? null : c.speed,
                    heading: (c.heading == null || isNaN(c.heading)) ? null : c.heading
                };
                _log({ k: 'raw', lat: p.lat, lng: p.lng, acc: p.accuracy, ts: p.ts, spd: p.speed, hdg: p.heading });

                // Mode dégradé : précision médiane des points reçus (rejetés compris) sur
                // la fenêtre. Affiché au joueur, jamais compensé en élargissant les rayons.
                _accRecues.push({ t: now, acc: p.accuracy });
                while (_accRecues.length && _accRecues[0].t < now - CONFIG.DEGRADED_WINDOW_MS) _accRecues.shift();
                if (_accRecues.length >= 3) {
                    const tri = _accRecues.map(a => a.acc).sort((a, b) => a - b);
                    _lowAcc = tri[Math.floor(tri.length / 2)] > CONFIG.DEGRADED_MEDIAN_ACC_M;
                }
                _publish();

                // ── Étage 1 : rejet ──
                const why = CONFIG.ENABLE_REJECT ? _motifRejet(p) : null;
                if (why) {
                    // Un horodatage rejoué ne compte pas dans la série : forcer un point
                    // périmé ferait reculer le joueur, et un point frais finit toujours par venir.
                    if (why !== 'horodatage') _rejectStreak++;
                    if (why === 'horodatage' || _rejectStreak <= CONFIG.REJECT_MAX_CONSECUTIVE) {
                        _stats.rejects++;
                        _log({ k: 'reject', why: why });
                        _emit('reject', { why: why, point: p, streak: _rejectStreak });
                        _debugRender();
                        return;
                    }
                    // Déblocage : sans lui, un joueur peut rester collé à une position fantôme.
                    _log({ k: 'force', why: why });
                    _accept(p, true);
                    return;
                }
                _accept(p, false);
            }

            function _motifRejet(p) {
                if (_raw && !(p.ts > _raw.ts)) return 'horodatage';
                if (!(p.accuracy <= CONFIG.ACCURACY_MAX_M)) return 'precision';
                if (_raw) {
                    let d = _distM(_raw, p);
                    if (CONFIG.SPEED_ACCURACY_MARGIN) d = Math.max(0, d - _raw.accuracy - p.accuracy);
                    if (d / ((p.ts - _raw.ts) / 1000) > CONFIG.SPEED_MAX_MS) return 'vitesse';
                }
                return null;
            }

            // ── Étage 2 : filtre de Kalman ──────────────────────────────────
            // Lat/lng projetés en mètres autour d'une origine fixée au premier fix
            // (équirectangulaire). Un filtre 1D indépendant par axe, état position
            // + vitesse. Bruit de mesure = accuracy², bruit de process = KALMAN_Q_MS2².
            const _M_PER_DEG = 6371000 * Math.PI / 180;
            let _origin = null;
            let _kTs = null;                // horodatage du dernier point filtré
            let _kRecvT = 0;                // instant de sa réception (horloge d'affichage)
            const _kx = { x: 0, v: 0, p00: 0, p01: 0, p11: 0 };   // axe est
            const _ky = { x: 0, v: 0, p00: 0, p01: 0, p11: 0 };   // axe nord

            function _toM(lat, lng) {
                return { x: (lng - _origin.lng) * _M_PER_DEG * _origin.cos, y: (lat - _origin.lat) * _M_PER_DEG };
            }
            function _toLL(x, y) {
                return { lat: _origin.lat + y / _M_PER_DEG, lng: _origin.lng + x / (_M_PER_DEG * _origin.cos) };
            }
            // Vitesse initiale inconnue : variance de 4 (± 2 m/s, un pas pressé).
            function _kReset(k, z, r) { k.x = z; k.v = 0; k.p00 = r; k.p01 = 0; k.p11 = 4; }
            function _kPredict(k, dt, q) {
                k.x += k.v * dt;
                const dt2 = dt * dt;
                const p00 = k.p00 + 2 * dt * k.p01 + dt2 * k.p11 + q * dt2 * dt2 / 4;
                const p01 = k.p01 + dt * k.p11 + q * dt2 * dt / 2;
                k.p11 += q * dt2;
                k.p00 = p00; k.p01 = p01;
            }
            function _kUpdate(k, z, r) {
                const s = k.p00 + r, k0 = k.p00 / s, k1 = k.p01 / s, y = z - k.x;
                k.x += k0 * y; k.v += k1 * y;
                const p11 = k.p11 - k1 * k.p01;
                k.p00 *= (1 - k0); k.p01 *= (1 - k0); k.p11 = p11;
            }
            // Mesure de vitesse (H = [0, 1]) : la vitesse Doppler du capteur.
            function _kUpdateV(k, zv, rv) {
                const s = k.p11 + rv, k0 = k.p01 / s, k1 = k.p11 / s, y = zv - k.v;
                k.x += k0 * y; k.v += k1 * y;
                const p00 = k.p00 - k0 * k.p01;
                k.p01 *= (1 - k1); k.p11 *= (1 - k1); k.p00 = p00;
            }
            // Vitesse franche avec cap : vecteur vitesse complet. Vitesse faible (le
            // cap n'est alors pas fourni) : on observe une vitesse nulle, avec une
            // incertitude qui grandit avec la vitesse lue.
            function _kSensorSpeed(p) {
                if (!CONFIG.KALMAN_SENSOR_SPEED || p.speed == null) return;
                const rv = CONFIG.SENSOR_SPEED_SIGMA_MS * CONFIG.SENSOR_SPEED_SIGMA_MS;
                if (p.heading != null && p.speed >= CONFIG.STILL_EXIT_SPEED_MS) {
                    const h = p.heading * Math.PI / 180;
                    _kUpdateV(_kx, p.speed * Math.sin(h), rv);
                    _kUpdateV(_ky, p.speed * Math.cos(h), rv);
                } else if (p.speed < CONFIG.STILL_EXIT_SPEED_MS) {
                    _kUpdateV(_kx, 0, rv + p.speed * p.speed);
                    _kUpdateV(_ky, 0, rv + p.speed * p.speed);
                }
            }
            // reset : point forcé après une série de rejets. Le joueur est
            // vraisemblablement ailleurs : on repart du point plutôt que d'y ramper.
            function _kalmanStep(p, reset) {
                if (!_origin) _origin = { lat: p.lat, lng: p.lng, cos: Math.cos(p.lat * Math.PI / 180) };
                const m = _toM(p.lat, p.lng), r = Math.max(1, p.accuracy) ** 2;
                if (reset || _kTs === null) {
                    _kReset(_kx, m.x, r); _kReset(_ky, m.y, r);
                } else {
                    const dt = Math.min(Math.max(0, (p.ts - _kTs) / 1000), 30);
                    const arret = _motion === 'still' && CONFIG.ENABLE_STILL;
                    const qa = arret ? CONFIG.KALMAN_Q_STILL_MS2 : CONFIG.KALMAN_Q_MS2;
                    // À l'arrêt (étage 3), vitesse nulle : le filtre devient une moyenne
                    // pondérée des points, au lieu de chercher un mouvement dans le bruit.
                    if (arret) [_kx, _ky].forEach(k => { k.v = 0; k.p01 = 0; k.p11 = 0; });
                    _kPredict(_kx, dt, qa * qa); _kPredict(_ky, dt, qa * qa);
                    _kUpdate(_kx, m.x, r); _kUpdate(_ky, m.y, r);
                    if (!arret) _kSensorSpeed(p);
                }
                _kTs = p.ts;
                _kRecvT = performance.now();
                const ll = _toLL(_kx.x, _ky.x);
                return {
                    lat: ll.lat, lng: ll.lng,
                    accuracy: Math.sqrt(Math.max(_kx.p00, _ky.p00)),
                    speed: Math.hypot(_kx.v, _ky.v),
                    ts: p.ts
                };
            }

            // ── Étage 3 : immobilité ────────────────────────────────────────
            // Entrée : sur la fenêtre STILL_WINDOW_MS, déplacement filtré sous
            // min(STILL_FACTOR × précision moyenne, STILL_MAX_M) ET vitesse sous
            // STILL_SPEED_MS (vitesse du capteur si fournie, sinon celle du Kalman).
            // Sortie : vitesse capteur franche, ou moyenne des derniers points qui
            // s'écarte de la position d'arrêt. Jamais de seuil point par point.
            const _hist = [];           // points acceptés récents : { ts, f, r, acc, dop }
            let _stillAt = null;        // position affichée, gelée pendant l'arrêt

            function _histPush(p, f) {
                _hist.push({ ts: p.ts, f: { lat: f.lat, lng: f.lng }, r: { lat: p.lat, lng: p.lng }, acc: p.accuracy, dop: p.speed });
                const limite = p.ts - CONFIG.STILL_WINDOW_MS;
                while (_hist.length > 4 && _hist[0].ts < limite) _hist.shift();
            }
            function _moyenne(liste) {
                const n = liste.length;
                return {
                    lat: liste.reduce((s, h) => s + h.r.lat, 0) / n,
                    lng: liste.reduce((s, h) => s + h.r.lng, 0) / n,
                    acc: liste.reduce((s, h) => s + h.acc, 0) / n
                };
            }
            function _entreStill() {
                const dernier = _hist[_hist.length - 1];
                const win = _hist.filter(h => h.ts >= dernier.ts - CONFIG.STILL_WINDOW_MS);
                if (win.length < 3 || dernier.ts - win[0].ts < CONFIG.STILL_WINDOW_MS * 0.8) return false;
                const seuil = Math.min(CONFIG.STILL_FACTOR * _moyenne(win).acc, CONFIG.STILL_MAX_M);
                if (win.some(h => _distM(h.f, dernier.f) >= seuil)) return false;
                const vitesse = win.every(h => h.dop != null)
                    ? win.reduce((s, h) => s + h.dop, 0) / win.length
                    : _filtered.speed;
                return vitesse < CONFIG.STILL_SPEED_MS;
            }
            function _sortStill(p) {
                if (p.speed != null && p.speed > CONFIG.STILL_EXIT_SPEED_MS) return true;
                const der = _hist.slice(-4);
                if (der.length < 4) return false;
                const m = _moyenne(der);
                // Bruit de la moyenne de 4 points par axe ≈ (précision / √2) / 2
                const seuil = Math.max(CONFIG.STILL_MAX_M, CONFIG.STILL_EXIT_SIGMA * m.acc / Math.SQRT2 / 2);
                return _distM(m, _filtered) > seuil;
            }
            // Entrée en arrêt : l'affichage se fige là où est le marqueur (aucun
            // saut), et le filtre passe en moyenne des points (vitesse nulle).
            function _gelerStill() {
                const d = _disp || _cible();
                _stillAt = { lat: d.lat, lng: d.lng };
                if (CONFIG.ENABLE_KALMAN) {
                    [_kx, _ky].forEach(k => { k.v = 0; k.p01 = 0; k.p11 = 0; });
                    _filtered = Object.assign({}, _filtered, { speed: 0 });
                }
            }
            // Sortie : le filtre retrouve sa vitesse. Si le capteur donne vitesse et
            // cap, on l'amorce avec : le marqueur décolle sans attendre le point suivant.
            function _degelerStill(p) {
                _stillAt = null;
                const amorce = p.speed != null && p.heading != null;
                const h = amorce ? p.heading * Math.PI / 180 : 0;
                _kx.v = amorce ? p.speed * Math.sin(h) : 0;
                _ky.v = amorce ? p.speed * Math.cos(h) : 0;
                _kx.p01 = _ky.p01 = 0;
                _kx.p11 = _ky.p11 = 4;
            }

            function _accept(p, force) {
                // Vitesse sans Kalman : celle du capteur si elle existe, sinon la vitesse implicite.
                let speed = p.speed;
                if (speed == null && _raw && p.ts > _raw.ts) speed = _distM(_raw, p) / ((p.ts - _raw.ts) / 1000);
                _rejectStreak = 0;
                _raw = p;
                _stats.fixes++;
                if (CONFIG.ENABLE_KALMAN) {
                    // Après une coupure, le joueur a pu marcher : le filtre repart du point.
                    _filtered = _kalmanStep(p, force || _lost);
                } else {
                    _kTs = null;   // le filtre repartira propre s'il est réactivé
                    _filtered = { lat: p.lat, lng: p.lng, accuracy: p.accuracy, speed: speed == null ? 0 : speed, ts: p.ts };
                }
                _histPush(p, _filtered);
                _forced = force;
                _lost = false;
                _lastAcceptT = performance.now();
                let mouvement = 'moving';
                if (!force && CONFIG.ENABLE_STILL) {
                    if (_motion === 'still') mouvement = _sortStill(p) ? 'moving' : 'still';
                    else if (_entreStill()) mouvement = 'still';
                }
                if (mouvement === 'still' && _motion !== 'still') _gelerStill();
                else if (mouvement !== 'still' && _motion === 'still') _degelerStill(p);
                _motion = mouvement;
                _publish();
                _hdgFromFix(p);
                if (_rafId === null) _rafId = requestAnimationFrame(_renderTick);
                _emit('fix', getFiltered());
                _debugRender();
            }

            function _onError(err) {
                _stats.lastError = err.code;
                _log({ k: 'error', code: err.code, msg: err.message || '' });
                // Autorisation refusée : le watch ne reviendra pas, inutile de le garder
                // (ni d'annoncer un « signal perdu » trompeur : le jeu passe au joystick).
                if (err.code === 1 && _watchId !== null) {
                    navigator.geolocation.clearWatch(_watchId);
                    _watchId = null;
                    _libererEveil();
                }
                _emit('error', err);
                _debugRender();
            }

            // ── Étage 5 : cap ───────────────────────────────────────────────
            // En marche (vitesse filtrée ≥ HEADING_MIN_SPEED_MS) : cap GPS du capteur,
            // sinon direction de la vitesse du Kalman. Plus lent ou à l'arrêt :
            // boussole. Lissage sur les composantes sin/cos : pas de saut 359 → 0.
            let _hdgS = 0, _hdgC = 0, _hdgOk = false, _hdgT = 0, _hdgSource = 'aucun';
            let _boussoleBranchee = false;

            function _enMarche() {
                return !!_filtered && _motion !== 'still' && _filtered.speed >= CONFIG.HEADING_MIN_SPEED_MS;
            }
            function _hdgFeed(deg, source) {
                const now = performance.now(), r = deg * Math.PI / 180;
                if (!_hdgOk) {
                    _hdgS = Math.sin(r); _hdgC = Math.cos(r); _hdgOk = true;
                } else {
                    const a = 1 - Math.exp(-Math.max(0, now - _hdgT) / CONFIG.HEADING_TAU_MS);
                    _hdgS += (Math.sin(r) - _hdgS) * a;
                    _hdgC += (Math.cos(r) - _hdgC) * a;
                }
                _hdgT = now;
                if (source !== _hdgSource) { _hdgSource = source; _log({ k: 'cap', src: source }); }
            }
            function _hdgFromFix(p) {
                if (!CONFIG.ENABLE_HEADING || !_enMarche()) return;
                if (p.heading != null) _hdgFeed(p.heading, 'gps');
                else if (CONFIG.ENABLE_KALMAN && _kTs !== null) _hdgFeed(Math.atan2(_kx.v, _ky.v) * 180 / Math.PI, 'gps');
            }
            function _onOrientation(e) {
                if (!CONFIG.ENABLE_HEADING || _enMarche()) return;
                const angle = (screen.orientation && screen.orientation.angle) || 0;
                let h = null;
                if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) h = e.webkitCompassHeading;   // iOS
                else if (e.absolute && e.alpha != null) h = 360 - e.alpha;                                                       // Android : alpha absolu, sens trigonométrique
                if (h == null) return;
                _hdgFeed((h + angle) % 360, 'boussole');
            }
            // Android : 'deviceorientationabsolute' (le 'deviceorientation' y est relatif,
            // inutilisable comme boussole). iOS : 'deviceorientation' + webkitCompassHeading.
            function _brancherBoussole() {
                if (_boussoleBranchee) return;
                _boussoleBranchee = true;
                if ('ondeviceorientationabsolute' in window) window.addEventListener('deviceorientationabsolute', _onOrientation);
                else window.addEventListener('deviceorientation', _onOrientation);
            }
            // iOS exige une autorisation demandée depuis un geste du joueur (le jeu
            // l'appelle au premier tap). Refusée : cap GPS seul, carte fixe à l'arrêt.
            function requestCompass() {
                const D = window.DeviceOrientationEvent;
                if (D && typeof D.requestPermission === 'function') {
                    D.requestPermission().then(r => {
                        _log({ k: 'boussole', permission: r });
                        if (r === 'granted') _brancherBoussole();
                    }).catch(e => _log({ k: 'boussole', permission: 'erreur', msg: String(e) }));
                } else {
                    _brancherBoussole();
                }
            }
            function getHeading() {
                if (!CONFIG.ENABLE_HEADING || !_hdgOk) return null;
                return (Math.atan2(_hdgS, _hdgC) * 180 / Math.PI + 360) % 360;
            }

            // ── Lecture ─────────────────────────────────────────────────────
            function getFiltered() { return _filtered ? Object.assign({}, _filtered) : null; }
            // ── Étage 4 : rendu découplé ────────────────────────────────────
            // Cible : position gelée à l'arrêt ; sinon position filtrée prolongée
            // par la vitesse estimée (plafonnée si le GPS tarde). Une boucle rAF
            // rapproche l'affichage de la cible avec une constante de temps
            // RENDER_TAU_MS, halo compris : le marqueur bouge à la cadence de
            // l'écran alors que la donnée arrive à 1 Hz.
            let _disp = null, _dispT = 0, _rafId = null;
            // Le halo montre la précision annoncée par le GPS (comme Google Maps), pas
            // celle du filtre : moyennée à l'arrêt, elle tombe vers 1 m et le halo
            // promettrait une précision que le joueur n'a pas.
            function _cible() {
                if (!_filtered) return null;
                if (_lost && _disp) return Object.assign({}, _disp);   // signal perdu : marqueur figé
                const acc = _raw ? _raw.accuracy : _filtered.accuracy;
                if (_motion === 'still' && _stillAt) {
                    return { lat: _stillAt.lat, lng: _stillAt.lng, accuracy: acc };
                }
                if (!CONFIG.ENABLE_KALMAN || _kTs === null) {
                    return { lat: _filtered.lat, lng: _filtered.lng, accuracy: acc };
                }
                const dt = Math.min(performance.now() - _kRecvT, CONFIG.RENDER_EXTRAPOLATE_MAX_MS) / 1000;
                const ll = _toLL(_kx.x + _kx.v * dt, _ky.x + _ky.v * dt);
                return { lat: ll.lat, lng: ll.lng, accuracy: acc };
            }
            function _renderTick(now) {
                const c = _cible();
                if (c) {
                    if (!_disp || !CONFIG.ENABLE_RENDER) {
                        _disp = c;
                    } else {
                        // Retour d'arrière-plan : dt énorme, a → 1, l'affichage rejoint la cible d'un coup.
                        const a = 1 - Math.exp(-Math.max(0, now - _dispT) / CONFIG.RENDER_TAU_MS);
                        _disp = {
                            lat: _disp.lat + (c.lat - _disp.lat) * a,
                            lng: _disp.lng + (c.lng - _disp.lng) * a,
                            accuracy: _disp.accuracy + (c.accuracy - _disp.accuracy) * a
                        };
                    }
                }
                _dispT = now;
                _rafId = requestAnimationFrame(_renderTick);
            }
            function getDisplay() { return _disp ? Object.assign({}, _disp) : _cible(); }
            function getRaw() { return _raw ? Object.assign({}, _raw) : null; }
            function getState() { return _state; }

            // Tests au bureau (V2-V4) : injecte un point comme s'il venait du GPS.
            // Sans effet hors du mode debug.
            function _inject(o) {
                if (!DEBUG) return false;
                _onRaw({
                    coords: {
                        latitude: o.lat, longitude: o.lng, accuracy: o.accuracy == null ? 5 : o.accuracy,
                        speed: o.speed == null ? null : o.speed, heading: o.heading == null ? null : o.heading
                    },
                    timestamp: o.ts == null ? Date.now() : o.ts
                });
                return true;
            }

            // ── Panneau debug ───────────────────────────────────────────────
            let _panel = null;
            function _debugRender() {
                if (!DEBUG) return;
                if (!_panel) {
                    _panel = document.createElement('div');
                    _panel.id = 'gpsDebugPanel';
                    _panel.style.cssText = [
                        'position:fixed', 'left:8px', 'bottom:8px', 'z-index:99999',
                        'background:rgba(0,0,0,0.82)', 'color:#0f0', 'font:11px/1.4 monospace',
                        'padding:8px 10px', 'border-radius:8px', 'max-width:90vw',
                        'pointer-events:none', 'white-space:pre'
                    ].join(';');
                    document.body.appendChild(_panel);
                }
                const f = _filtered, r = _raw;
                const m = v => v == null ? '–' : Math.round(v) + ' m';
                const moy = _stats.intervalN ? (_stats.intervalSum / _stats.intervalN / 1000).toFixed(2) + ' s' : '–';
                const lignes = [
                    'état ' + _state + (_watchId === null ? '  (watch arrêté)' : ''),
                    'acc brute ' + m(_stats.lastRawAcc) + '  ·  filtrée ' + m(f && f.accuracy),
                    'vitesse ' + (f ? f.speed.toFixed(2) + ' m/s' : '–') + '  ·  écart brut/filtré ' + (f && r ? _distM(f, r).toFixed(1) + ' m' : '–'),
                    'rejets ' + _stats.rejects + ' (série ' + _rejectStreak + ')  ·  fixes ' + _stats.fixes,
                    'intervalle moyen ' + moy + '  ·  cap ' + (getHeading() == null ? 'aucun' : _hdgSource + ' ' + Math.round(getHeading()) + '°'),
                    'journal ' + _journal.length + ' entrées' + (_stats.lastError ? '  ·  dernière erreur ' + _stats.lastError : '')
                ];
                if (typeof api.debugExtra === 'function') {
                    try { lignes.push(api.debugExtra()); } catch (e) {}
                }
                _panel.textContent = lignes.join('\n');
            }

            _journalLoad();
            setInterval(_journalSave, CONFIG.JOURNAL_SAVE_MS);
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'hidden') _journalSave();
                else _reprendre();
            });
            window.addEventListener('pagehide', _journalSave);

            const api = {
                CONFIG, start, stop, on,
                getDisplay, getFiltered, getRaw, getHeading, getState, requestCompass, requestWakeLock,
                getJournalExport, journalSize: () => _journal.length,
                journal: (k, data) => _log(Object.assign({ k: k }, data)),   // entrées du jeu (zones, captures)
                _inject,
                debugExtra: null    // fonction facultative : une ligne de plus dans le panneau
            };
            return api;
        })();

        // Bouton « Envoyer mon journal GPS » (Paramètres, David 1er nov.) : un clic,
        // le journal part directement au point de collecte (onglet « gps » du Sheet,
        // découpé en morceaux, cf. journal_endpoint.gs). Plus de téléchargement
        // ni de menu de partage ; le code d'accès sert d'identifiant.
        // mode no-cors : la réponse n'est pas lisible ; seule une panne réseau se voit.
        let _geoEnvoiEnCours = false;
        async function geoEnvoyerJournal() {
            if (_geoEnvoiEnCours || accesEstInvite()) return;   // invité : rien ne part (lot D)
            const points = GeoEngine.journalSize();
            if (!points) {
                showToast(T("📍 Journal vide : aucun point GPS enregistré pour l'instant."));
                return;
            }
            if (!JOURNAL_ENDPOINT) { showToast(T('📍 Envoi impossible : aucun point de collecte.')); return; }
            const a = _acces || _accesLire() || {};
            const version = ((document.getElementById('hudVersion') || {}).textContent || '').trim();
            const exp = GeoEngine.getJournalExport(a.code || 'sans_code', version);
            const btn = document.getElementById('geoJournalBtn');
            const libelle = btn ? btn.textContent : '';
            _geoEnvoiEnCours = true;
            if (btn) { btn.disabled = true; btn.textContent = T('Envoi…'); }
            try {
                await fetch(JOURNAL_ENDPOINT, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify({
                        kind: 'gps', session_id: journalSessionId(), code: a.code || '', team: !!a.team,
                        plateforme: _jrnPlateforme(), navigateur: _jrnNavigateur(), app_version: version,
                        points, nom: exp.nom, journal: exp.json
                    })
                });
                journalEvenement('gps_journal_envoye', { points });
                showToast(T('📍 Journal GPS envoyé. Merci !'));
            } catch (e) {
                console.warn('[geo] envoi du journal GPS en échec', e);
                showToast(T('📍 Envoi impossible : vérifie ta connexion, puis réessaie.'));
            } finally {
                _geoEnvoiEnCours = false;
                if (btn) { btn.disabled = false; btn.textContent = libelle; }
            }
        }

        // ==================== GPS ====================

        let _gpsEstablished = false;

        // Joystick (David, 05/11) : affiché quand la géolocalisation est désactivée
        // (autorisation refusée, API absente, ou GPS non lancé : ordinateur), caché
        // dès qu'un fix GPS arrive. Tant que le GPS est simplement en attente de
        // son premier point, il reste caché.
        let _geoDesactivee = false;
        function _updateJoystickVisibility() {
            const jc = document.querySelector('.joystick-container');
            if (jc) jc.style.display = (_geoDesactivee && !gpsActive) ? '' : 'none';
        }
        // Menu test : le joystick peut être rendu transparent (invisible mais
        // toujours manipulable), par ex. pour des captures d'écran.
        let _joystickTransparent = false;
        function testToggleJoystickTransparent() {
            _joystickTransparent = !_joystickTransparent;
            const jc = document.querySelector('.joystick-container');
            if (jc) jc.style.opacity = _joystickTransparent ? '0' : '';
            const btn = document.getElementById('btnTestJoystick');
            if (btn) btn.textContent = _joystickTransparent ? '🕹️ Rendre le joystick visible' : '🕹️ Rendre le joystick transparent';
            showToast(_joystickTransparent ? '🕹️ Joystick transparent' : '🕹️ Joystick visible');
        }

        // Traite un point GPS, tel que GeoEngine le sort (getFiltered()).
        function _onGpsFix(position) {
            const newLat = position.coords.latitude;
            const newLng = position.coords.longitude;
            const acc = position.coords.accuracy;
            // Ignore un point strictement identique au précédent (évite double comptage
            // quand plusieurs requêtes livrent la même position).
            if (_lastFixLat === newLat && _lastFixLng === newLng) return;

            // NB : pas de zone morte ici. La dérive à l'arrêt est absorbée par
            // GeoEngine (étage 3 : gel de l'affichage, moyenne des points), et la
            // DISTANCE est filtrée séparément dans _trackDistanceFromGps
            // (ancre + seuil + vitesse) → pas de distance fantôme.

            _lastFixLat = newLat;
            _lastFixLng = newLng;
            _lastFixAccuracy = (acc != null ? acc : 15);
            playerPos = { lat: newLat, lng: newLng };
            if (!gpsActive) {
                gpsActive = true;
                _gpsEstablished = true;
                _updateJoystickVisibility();
                if (map) { try { map.jumpTo({ center: _geoCentreCamera(playerPos, map.getBearing()) }); } catch(e) {} }   // cadrage du suivi, pas de saut ensuite
            }
            _cameraMoving = false;
            if (playerMarker && map) updatePlayerOnMapSmooth();
            checkNearbyPOI();
            _geoBandeau(GeoEngine.getState());   // retire le message « précision insuffisante » s'il n'a plus lieu d'être
            _trackDistanceFromGps(position);
        }

        // Un message par cause, au plus une fois par minute : le watch renvoie
        // TIMEOUT en boucle tant que le ciel reste masqué.
        const _GPS_ERR_MSG = {
            1: '📍 Localisation refusée. Pour jouer, autorise-la dans les réglages du navigateur (Paramètres du site › Position), puis recharge la page.',
            2: "📍 Position introuvable pour l'instant. Reste à découvert : le signal revient en général vite.",
            3: '📍 Le GPS tarde à répondre. Patiente un instant…'
        };
        const _gpsErrToastT = {};
        function _onGpsError(error) {
            console.error('Erreur GPS:', error);
            const msg = _GPS_ERR_MSG[error.code];
            const now = Date.now();
            if (msg && (!_gpsErrToastT[error.code] || now - _gpsErrToastT[error.code] > 60000)) {
                _gpsErrToastT[error.code] = now;
                showToast(T(msg));
            }
            // On ne repasse en joystick QUE si la permission est explicitement refusée.
            // Un timeout (code 3) ou une position indisponible (code 2) sont transitoires
            // — fréquents en TWA/intérieur — et ne doivent pas désactiver le GPS.
            if (error.code === error.PERMISSION_DENIED) {
                gpsActive = false;
                _geoDesactivee = true;
                _updateJoystickVisibility();
            }
        }

        let _lastFixLat = null, _lastFixLng = null;
        let _lastFixAccuracy = 15;
        let _gpsBranche = false;

        // Bandeau d'état GPS : signal perdu (marqueur figé) ou précision faible.
        // Jamais d'échec silencieux. Masqué si la localisation est refusée (le
        // joueur est passé au joystick, le message d'erreur a déjà été donné).
        const _GEO_BANDEAU = {
            lost: '📡 Signal GPS perdu : ta position est figée. Reste à découvert, il revient en général vite.',
            degraded: '📡 Précision GPS faible : ta position peut dériver de quelques dizaines de mètres.',
            precision: '📡 Précision GPS insuffisante pour capturer, patiente…'
        };
        function _geoBandeau(etat) {
            let el = document.getElementById('geoBandeau');
            // Priorité : perte du signal et mode dégradé, puis capture bloquée (lot F).
            const msg = _GEO_BANDEAU[etat] || (Date.now() - _zonePrecisionT < 2500 ? _GEO_BANDEAU.precision : null);
            if (!msg || _gpsErrToastT[1] || _joystickSansGps()) { if (el) el.style.display = 'none'; return; }
            if (!el) {
                el = document.createElement('div');
                el.id = 'geoBandeau';
                el.setAttribute('role', 'status');
                el.style.cssText = [
                    'position:absolute', 'top:64px', 'left:50%', 'transform:translateX(-50%)', 'z-index:600',
                    'max-width:86%', 'padding:8px 14px', 'border-radius:12px', 'background:rgba(17,24,39,0.88)',
                    'color:#fff', 'font-size:13px', 'line-height:1.4', 'text-align:center',
                    'box-shadow:0 2px 10px rgba(0,0,0,0.25)', 'pointer-events:none'
                ].join(';');
                (document.querySelector('.app-container') || document.body).appendChild(el);
            }
            el.textContent = T(msg);
            el.style.display = 'block';
        }

        // Le jeu reçoit la sortie filtrée de GeoEngine (règle : décisions de jeu sur
        // getFiltered()). Le polling getCurrentPosition et son repli en basse
        // précision (points vieux de 60 s) ont disparu avec le passage au watch.
        function startGPS() {
            // Initialise la période courante (jour/semaine) au démarrage
            _resetDistanceCountersIfNewPeriod();
            if (!_gpsBranche) {
                _gpsBranche = true;
                GeoEngine.on('fix', f => _onGpsFix({
                    coords: { latitude: f.lat, longitude: f.lng, accuracy: f.accuracy },
                    timestamp: f.ts
                }));
                GeoEngine.on('error', _onGpsError);
                GeoEngine.debugExtra = () => 'dist_today ' + Math.round(playerStats.distance_today || 0) + ' m'
                    + '  ·  veh ' + (_distVehicleMode ? 'oui' : 'non');
                // Boussole : iOS n'accorde l'autorisation que sur un geste du joueur.
                // On la demande au premier tap (« click » : touchstart ne compte pas).
                // L'écran allumé se redemande au même geste (certains navigateurs l'exigent).
                document.addEventListener('click', () => { GeoEngine.requestCompass(); GeoEngine.requestWakeLock(); }, { once: true, capture: true });
                // Journal : chaque capture tentée depuis une console de ramassage.
                document.addEventListener('click', e => {
                    const console_ = e.target.closest && e.target.closest('#nearbyPOI, #nearbyDust, #nearbyEcho, #nearbyOrb, #nearbyScroll, #nearbyLoot, #nearbyCarnetResource, #nearbyInfo');
                    if (!console_ || !e.target.closest('button')) return;
                    const f = GeoEngine.getFiltered(), r = GeoEngine.getRaw();
                    GeoEngine.journal('capture', { console: console_.id, lat: f && f.lat, lng: f && f.lng, acc: r && r.accuracy });
                }, true);
                GeoEngine.on('statechange', s => _geoBandeau(s.to));
            }
            if (_joystickSansGps()) { _geoDesactivee = true; _updateJoystickVisibility(); return; }
            if (GeoEngine.start() === false) { _geoDesactivee = true; _updateJoystickVisibility(); }
        }

        // Menu test (11/12/2026) : « Se déplacer au joystick (GPS coupé) ». Sans
        // localisation activée, Android répond « position introuvable » (code 2),
        // que le jeu traite comme passager : il cherche sans fin et le joystick
        // n'apparaît jamais. Ce réglage coupe le GPS pour de bon (par appareil).
        const _JOYSTICK_SANS_GPS = 'test_joystick_sans_gps';
        function _joystickSansGps() { try { return localStorage.getItem(_JOYSTICK_SANS_GPS) === '1'; } catch (e) { return false; } }
        function testJoystickSansGps(oui) {
            try { if (oui) localStorage.setItem(_JOYSTICK_SANS_GPS, '1'); else localStorage.removeItem(_JOYSTICK_SANS_GPS); } catch (e) {}
            if (oui) {
                try { GeoEngine.stop(); } catch (e) {}
                gpsActive = false;
                _geoDesactivee = true;
                const b = document.getElementById('geoBandeau'); if (b) b.style.display = 'none';
                showToast('🕹️ GPS coupé : déplacement au joystick');
            } else {
                _geoDesactivee = false;
                if (GeoEngine.start() === false) _geoDesactivee = true;
                showToast('📍 GPS rétabli');
            }
            _updateJoystickVisibility();
        }

        // Diagnostic GPS : le panneau vit désormais dans GeoEngine (?debug=1,
        // l'ancien ?gpsdebug reste accepté).

        // ==================== PROGRESSION SYSTEM ====================

        const PLAYER_RANKS = CONTENU.PLAYER_RANKS;

