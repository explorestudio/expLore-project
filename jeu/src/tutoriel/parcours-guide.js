        // ════════════════════════════════════════════════════════════════
        // PARCOURS GUIDÉ POST-COLLECTE — la jeune fille guide le joueur à
        // travers Collection → poussière → carnet (triplet encre/pellicule/
        // cassette) → énergie qui infuse → orbe → passage de niveau → adieu.
        // Machine à états pilotée par _obGuideEvent(event).
        // ════════════════════════════════════════════════════════════════
        // `outro` : le guide est entré dans sa séquence de sortie (longue-vue →
        // progression → chute). Sans ce drapeau, _obGuideSync rappellerait
        // _obGuideFinish à chaque tick, la carte étant déjà montée de niveau.
        let _obGuide = { active: false, step: null, outro: false, cible: null };   // cible : carte au chapitre plein

        // ════════════════════════════════════════════════════════════════
        // RÈGLE D'OR — une réplique ne tombe QUE dans l'interface dont elle parle
        // ════════════════════════════════════════════════════════════════
        // La jeune fille désignait la longue-vue de la mappe alors que le joueur
        // était encore dans la fiche carte, et l'échoppe alors qu'il lisait le
        // carnet : il entendait une consigne pour un écran qu'il n'avait pas sous
        // les yeux, et l'avait oubliée en y arrivant. Chaque réplique du parcours
        // guidé déclare désormais son écran ; si le joueur n'y est pas, elle
        // attend qu'il y entre. Une seule attente à la fois : le parcours est
        // séquentiel, la dernière demandée remplace la précédente.
        let _obPendingSay = null;   // { screen, lines, cb }
        let _obSayTimer   = null;

        // Interfaces reconnues, de la plus haute à la plus basse dans la pile.
        const _OB_SCREENS = [
            ['progression', 'progressionScreen'],
            ['journal',     'journalScreen'],
            ['carddetail',  'cardDetailView'],
            ['collections', 'collectionsPanel'],
            ['bag',         'bagScreen'],
            ['mindmap',     'mindmapScreen'],
        ];

        // Où le joueur se trouve-t-il réellement ? 'map' n'est renvoyé que si
        // AUCUN écran n'est ouvert — rituel de collecte et échoppe compris. Ces
        // deux-là ne portent pas la classe .show, d'où le repli sur
        // _isAnyScreenOpen(), qui suit body.dataset.screenOpen.
        function _obCurrentScreen() {
            for (let i = 0; i < _OB_SCREENS.length; i++) {
                const el = document.getElementById(_OB_SCREENS[i][1]);
                if (el && el.classList.contains('show')) return _OB_SCREENS[i][0];
            }
            if (typeof _isAnyScreenOpen === 'function' && _isAnyScreenOpen()) return 'other';
            return 'map';
        }

        // Dit `lines` dans l'écran `screen`, maintenant s'il y est, sinon dès
        // qu'il y entre. screen === 'any' : sans ancrage (comportement d'avant).
        function _obSay(screen, lines, cb) {
            if (!screen || screen === 'any') { vnShow(lines, cb || null); return; }
            _obPendingSay = { screen: screen, lines: lines, cb: cb || null };
            if (!_obSayTimer) _obSayTimer = setInterval(_obFlushSay, 150);
            _obFlushSay();
        }

        function _obFlushSay() {
            if (!_obPendingSay) {
                if (_obSayTimer) { clearInterval(_obSayTimer); _obSayTimer = null; }
                return;
            }
            if (_obCurrentScreen() !== _obPendingSay.screen) return;
            // Ne jamais se superposer à un dialogue déjà à l'écran.
            const vn = document.getElementById('vnOverlay');
            if (vn && vn.classList.contains('show')) return;
            const p = _obPendingSay;
            _obPendingSay = null;
            if (_obSayTimer) { clearInterval(_obSayTimer); _obSayTimer = null; }
            vnShow(p.lines, p.cb);
        }

        // Annule une réplique en attente (sortie de tutoriel, passage, reset).
        function _obClearPendingSay() {
            _obPendingSay = null;
            if (_obSayTimer) { clearInterval(_obSayTimer); _obSayTimer = null; }
        }

        // ── Bouton « Passer le tutoriel » : sur la mappe, et nulle part ailleurs ──
        // Il flottait au-dessus de la Collection, du carnet et de la fiche carte,
        // où il n'a rien à faire : c'est une sortie de la mappe. _obSkipWanted dit
        // « le tutoriel est en cours » ; l'affichage réel se décide à chaque tick.
        let _obSkipWanted = false;
        let _obSkipTimer  = null;
        // 22/11 : le bouton flottant n'est plus jamais affiché (des testeurs
        // passaient le tutoriel par mégarde, sections 9-18 jamais journalisées).
        // « Passer le tutoriel » ne se fait plus que depuis le menu test.
        function _obSkipBtnSync() {
            const btn = document.getElementById('obSkipBtn');
            if (!btn) return;
            btn.classList.remove('visible');
        }
        function _obSkipBtnShow(on) {
            _obSkipWanted = !!on;
            if (_obSkipWanted && !_obSkipTimer) _obSkipTimer = setInterval(_obSkipBtnSync, 250);
            if (!_obSkipWanted && _obSkipTimer) { clearInterval(_obSkipTimer); _obSkipTimer = null; }
            _obSkipBtnSync();
        }

        // ── État du carnet ──────────────────────────────────────────────────
        // Le carnet se présente à sa PREMIÈRE ouverture, quel qu'en soit le
        // moment : le bouton 📖 est cliquable dès la fiche carte ouverte, et un
        // joueur curieux y entrait avant d'avoir donné la moindre dose. Il tombait
        // alors sur des pages qu'on ne lui avait jamais présentées, puis
        // s'entendait dire, une étape plus tard, « tiens, voici un carnet » —
        // alors qu'il l'avait déjà lu. Cf. _obJournalHint.
        let _obJournalSeen         = false;   // le carnet a-t-il été présenté ?
        let _obJournalBackSeen     = false;   // le joueur en est-il ressorti une fois ?
        let _obJournalSuppliesSaid = false;   // l'économie encre/pellicule/cassette a-t-elle été dite ?

        // ── Deux cartes, un seul tutoriel ───────────────────────────────────
        // Le joueur tient deux cartes pendant le tutoriel : les clefs de la ville,
        // et l'Office du Tourisme s'il est allé la chercher. Aucune n'est « la »
        // carte du tuto : chaque explication de la jeune fille tombe à la première
        // rencontre du joueur avec la fonction (carnet, orbe, sceau…), sur
        // l'une ou l'autre, et une seule fois (cf. _obGuideVu). Le tutoriel se
        // termine au premier chapitre scellé, quelle que soit la carte.
        // La carte « courante » est celle qu'il a en main (fiche ou carnet
        // ouverts), sinon la dernière des deux qu'il a ouverte.
        const OB_GUIDE_CARD_IDS = ['ob_tutorial_card', 'card_office_tourisme'];
        let _obGuideDerniere = null;   // dernière carte éligible ouverte
        let _obGuideVu = {};           // explications déjà données (sauvegardé)
        function _obUneFois(cle) {
            if (_obGuideVu[cle]) return false;
            _obGuideVu[cle] = true;
            try { saveProgress(); } catch (e) {}
            return true;
        }
        function _obGuideCarteId() {
            if (selectedCard && OB_GUIDE_CARD_IDS.includes(selectedCard.id)) return selectedCard.id;
            return _obGuideDerniere || OB_TUTORIAL_CARD.id;
        }
        function _obGuideCarte() {
            return getCardById(_obGuideCarteId()) || OB_TUTORIAL_CARD;
        }
        // Un geste sur cette carte fait-il avancer le guide ?
        function _obEstCarteGuide(id) {
            return OB_GUIDE_CARD_IDS.includes(id);
        }
        // Vignette de la carte du guide dans la Collection.
        function _obGuideVignetteSelector() {
            // Au moment du sceau, l'anneau suit la carte dont le chapitre est plein.
            const id = (['seal', 'reveal_rest'].includes(_obGuide.step) && _obGuide.cible) || _obGuideCarteId();
            return '.alb-card.alb-collected[onclick*="\'' + id + '\'"]';
        }

        // ── Découvertes à la curiosité ──────────────────────────────────────
        // Distinct de _obContextualHint, qui ne vaut QUE pendant le tutoriel
        // (il se tait dès _obDone). Ici : les explications que la jeune fille
        // donne la première fois que le joueur touche un objet du terrain —
        // un panorama, un point d'information, un parchemin, un badge de
        // quartier. Le tutoriel ne les présente pas : ils sont laissés à la
        // curiosité, et c'est leur découverte qui déclenche l'explication.
        // Conséquences : jamais gaté par _obDone, et persisté — un joueur qui
        // trouve son premier panorama trois semaines plus tard doit encore
        // l'obtenir, et ne pas le revoir à la quatrième photo.
        let _obDiscovered = {};
        // Découverte → section du document de dialogues (journal utilisateur)
        const _OB_DECOUVERTE_SECTION = { panorama: 19, panneau: 20, scroll: 21, energie: 22 };

        // Clara se présente à la section 12 : ce drapeau (sauvegardé) est posé
        // par le lot des sections 12-18. Avant, elle reste « La jeune fille ».
        let _claraPresentee = false;
        function nomClara() { return _claraPresentee ? 'Clara' : 'La jeune fille'; }
        // Le joueur est « Toi » dans le visual novel jusqu'à la saisie de son
        // pseudo au QG (section 15, 12 caractères au plus), puis son pseudo.
        // Sauvegardé ; jamais envoyé au journal utilisateur.
        let _joueurPseudo = '';
        function nomJoueur() { return _joueurPseudo || 'Toi'; }

        // Icône d'objet insérée dans une réplique (rendu `html` du visual novel).
        // Classe vn-ch : _vnStartTyping la compte comme un caractère, elle
        // apparaît donc au moment où l'écriture progressive arrive au mot.
        function _vnIcone(src) {
            return '<img class="vn-ico vn-ch" src="' + src + '" alt="" draggable="false">';
        }

        // ecran : id de l'interface dont parle la réplique, ou 'map'. Si le joueur
        // l'a quittée pendant le délai, la découverte n'est pas consommée.
        function _obDiscover(key, lines, ecran) {
            if (_obDiscovered[key]) return;
            // Pendant le tutoriel guidé on se tait : le guide a la parole et deux
            // dialogues qui se recouvrent perdent le joueur. La découverte n'est
            // pas consommée — elle retombera à la prochaine visite, hors tutoriel.
            if (typeof _obGuide === 'object' && _obGuide.active) return;
            // Test Bellecour (sections 19-22) : muettes tant que le tutoriel guidé
            // n'est pas terminé. Non consommée : elle attend la rencontre suivante.
            // Lot 2.1 (playtest 2) : parchemin et point d'information parlent dès
            // la fin du tunnel (section 12), sans attendre l'Explorium.
            const _horsTuto = (key === 'scroll' || key === 'panneau') && !_tutoTunnelActif();
            if (!_obDone && !_horsTuto) return;
            const vn = document.getElementById('vnOverlay');
            if (vn && vn.classList.contains('show')) return;
            // Petit délai pour laisser l'écran s'ouvrir visuellement.
            setTimeout(() => {
                if (_obDiscovered[key]) return;
                if (vn && vn.classList.contains('show')) return;
                const el = ecran === 'map' ? null : document.getElementById(ecran);
                const ici = ecran === 'map' ? _obCurrentScreen() === 'map' : !!(el && el.classList.contains('show'));
                if (!ici) return;
                _obDiscovered[key] = true;
                try { saveProgress(); } catch (e) {}
                // Répliques construites au moment de parler (nomClara() peut avoir changé)
                if (typeof lines === 'function') lines = lines();
                if (typeof journalLog === 'function' && _OB_DECOUVERTE_SECTION[key]) {
                    try { journalLog('tuto_step', { section: _OB_DECOUVERTE_SECTION[key], decouverte: key, tuto: TUTO_VERSION }); } catch (e) {}
                }
                try { vnShow(lines, null); } catch (e) {}
            }, 600);
        }

        function _obGuideRing(selector) {
            setTimeout(() => { try { _obRingOnly(selector); } catch(e) {} }, 60);
        }
        function _obGuideClearRing() { try { _obRemoveHighlight(); } catch(e) {} }

        // ── Anneau de guidage : boucle de réconciliation continue ────────
        // Un seul anneau, recalé en permanence sur la cible vivante de l'étape
        // courante. Il n'existe QUE si cette cible est réellement visible et au
        // premier plan ; il disparaît dès qu'un autre écran passe devant, que la
        // cible sort du champ, ou que l'étape change. Aucune logique d'écran à
        // énumérer : on se fie à la visibilité réelle du DOM.

        // Étape → sélecteur unique de la cible à entourer (null = aucun anneau).
        // Valeur = sélecteur CSS, OU fonction renvoyant un sélecteur (cible
        // dynamique : la bonne cible dépend alors de l'état du sac ou de l'écran
        // ouvert). Sentinelle '@exit-hint' : pas d'anneau mais les deux marges de
        // sortie de la fiche carte (cf. _obExitHint).
        const _OB_STEP_RING = {
            go_collections: '#btnCollections',
            go_card:        () => _obGuideVignetteSelector(),
            feed1:          () => _obFeedRing(),
            journal1:       '#journalTabBtn',
            lesson:         null,
            feed2:          () => _obFeedRing(),
            // Étape « gather » : le joueur sort chercher ce qui lui manque. Tant
            // qu'il est dans un écran on lui montre la sortie ; sur la mappe,
            // l'orbe posée pour lui — jusqu'à ce qu'il l'ait ramassée.
            gather:         () => {
                const back = _obBackToMapSelector();
                if (back) return back;
                if ((bagInv.orbes || 0) <= 0) return _obTutoOrbSelector();
                return null;
            },
            // Ces étapes se jouent devant la carte, mais le joueur en revient
            // (mappe, carnet) : l'anneau lui montre le chemin du retour plutôt
            // qu'un bouton hors champ.
            orb:            () => ((bagInv.orbes || 0) > 0 ? _obPathToCardSelector() : _obOutOfStockRing('orb')),
            feed3:          () => _obFeedRing(),
            // Le joueur doit retourner au carnet pour dévoiler les pages qui
            // restent : sans anneau, personne ne lui montrait où.
            reveal_rest:    '#journalTabBtn',
            seal:           () => _obPathToCardSelector(),
            // Deux dernières étapes du tuto : la longue-vue puis la progression.
            // Toutes deux vivent sur le HUD de la mappe — l'anneau ne s'allume donc
            // que si le joueur y est revenu, ce que _obElementVisible garantit.
            // Les deux étapes de sortie visent le HUD de la mappe — or le joueur
            // vient de sceller depuis la fiche carte : il est DANS un écran quand
            // l'adieu tombe. Tant qu'il n'en est pas sorti, l'anneau désigne la
            // sortie, pas une cible hors champ (sans quoi il n'y avait aucun
            // signal du tout et le tutoriel semblait s'arrêter là).
            spyglass:       () => {
                const btn = document.getElementById('viewToggleBtn');
                if (btn && _obElementVisible(btn)) return '#viewToggleBtn';
                return _obBackToMapSelector();
            },
            // Même règle, plus un relais : la Progression est au fond du menu de
            // l'avatar. Tant qu'il est fermé on désigne le portrait, une fois
            // ouvert la ligne elle-même — sinon l'anneau restait sur un bouton
            // déjà pressé pendant que le joueur cherchait quoi toucher.
            progression:    () => {
                const menu = document.getElementById('avatarMenu');
                if (menu && !menu.classList.contains('hidden')) {
                    return '.avatar-menu-item[onclick*="openProgressionScreen"]';
                }
                const btn = document.getElementById('avatarBtn');
                if (btn && _obElementVisible(btn)) return '#avatarBtn';
                return _obBackToMapSelector();
            },
        };

        // ── Montrer la sortie de l'écran courant ────────────────────────────
        // Carnet et Collection ont un vrai bouton retour : on l'entoure. La fiche
        // carte n'en a pas — elle se ferme en touchant le fond de part et d'autre
        // de la carte : on renvoie la sentinelle '@exit-hint', que _obGuideTick
        // traduit en surlignage des deux marges plutôt qu'en anneau.
        function _obBackToMapSelector() {
            const cands = ['.journal-screen-back', '.alb-back'];
            for (let i = 0; i < cands.length; i++) {
                const el = document.querySelector(cands[i]);
                if (el && _obElementVisible(el)) return cands[i];
            }
            const cd = document.getElementById('cardDetailView');
            if (cd && cd.classList.contains('show')) return '@exit-hint';
            return null;
        }

        // ── Nourrir la carte, ou sortir en chercher de quoi le faire ────────
        // Le bouton de dose n'a de sens que si le joueur a de quoi s'en servir.
        // À sec — plus de poussière, ou la carte épuisée sans orbe en poche —
        // l'anneau désignait quand même un bouton mort : personne ne montrait
        // au joueur qu'il fallait ressortir. On lui montre la sortie à la place
        // (les deux marges de la fiche carte, cf. _obExitHint), puis, une fois
        // dehors, la ressource qui lui manque.
        function _obFeedRing() {
            let _en = 1;
            try { _en = getCardEnergyState(_obGuideCarteId()).value; } catch (e) {}
            if (_en <= 0) {
                return (bagInv.orbes || 0) > 0 ? _obPathToCardSelector() : _obOutOfStockRing('orb');
            }
            return (memorialDust || 0) >= _obDoseCost() ? _obPathToCardSelector() : _obOutOfStockRing('dust');
        }

        // Coût d'une dose : celui qu'applique réellement addExperience(), et non
        // un chiffre recopié qui se démentirait au premier réglage de rareté.
        function _obDoseCost() {
            try {
                const cfg = RARITY_CONFIG[_obGuideCarte().rarity] || RARITY_CONFIG.common;
                return cfg.increment || 20;
            } catch (e) { return 50; }
        }

        // Il manque quelque chose et ça se ramasse dehors : dans un écran, on
        // montre la sortie ; sur la mappe, l'orbe posée pour le tutoriel — et elle
        // seule. Rien ne dit d'elle-même qu'une orbe ranime une carte épuisée,
        // alors qu'un amas de poussière se remarque tout seul : un anneau par-dessus
        // n'apprendrait rien et encombrerait l'écran. Un mot de la jeune fille y
        // suffit, dit une fois (cf. _obDustSpotTick).
        // want : 'orb' quand c'est l'énergie qui manque, sinon la poussière.
        function _obOutOfStockRing(want) {
            const back = _obBackToMapSelector();
            if (back) return back;
            if (want !== 'orb' || (bagInv.orbes || 0) > 0) return null;
            return _obTutoOrbSelector();
        }

        // Chemin de retour vers la fiche carte, depuis n'importe où : le bouton de
        // dose s'il est déjà à l'écran, sinon la vignette de la carte dans la
        // Collection, sinon le bouton Collection du HUD, sinon la sortie de
        // l'écran courant. Sans ça, une étape qui vise #addExpBtn n'affichait
        // aucun anneau tant que le joueur n'était pas revenu de lui-même.
        function _obPathToCardSelector() {
            const add = document.getElementById('addExpBtn');
            if (add && _obElementVisible(add) && selectedCard && _obEstCarteGuide(selectedCard.id)) return '#addExpBtn';
            const card = document.querySelector(_obGuideVignetteSelector());
            if (card && _obElementVisible(card)) return _obGuideVignetteSelector();
            const col = document.getElementById('btnCollections');
            if (col && _obElementVisible(col)) return '#btnCollections';
            return _obBackToMapSelector();
        }

        // Montre / éteint le chemin de la mappe depuis la fiche carte. Depuis le
        // bouton « mappe » (David, 24/10), c'est lui qui pulse ; les repères
        // des côtés ne disent plus que « retour à l'écran précédent ».
        function _obExitHint(on) {
            const btn = document.querySelector('#cardDetailView .card-detail-mappe');
            if (btn) btn.classList.toggle('ob-guide-pulse', !!on);
        }

        let _obRingSelector = null;   // sélecteur actuellement entouré
        let _obGuideTimer   = null;   // handle de la boucle

        // L'élément est-il réellement visible ET au premier plan (non recouvert) ?
        function _obElementVisible(el) {
            if (!el || !el.getBoundingClientRect) return false;
            if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') return false;
            const r = el.getBoundingClientRect();
            if (r.width < 3 || r.height < 3) return false;
            if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return false;
            // Au-dessus de la pile ? (l'anneau est pointer-events:none, il n'interfère pas)
            const cx = Math.round(r.left + r.width / 2);
            const cy = Math.round(r.top + r.height / 2);
            let top = document.elementFromPoint(cx, cy);
            while (top) { if (top === el) return true; top = top.parentElement; }
            return false;
        }

        // Fait pulser la cible elle-même (.ob-guide-pulse) : l'encadré violet qui
        // l'entourait a été retiré. Sur un marqueur de la mappe, c'est son visuel
        // qui pulse, pas l'élément porteur : celui-ci tient déjà un transform
        // de positionnement, que l'échelle déplacerait.
        let _obPulseEl = null;
        function _obRingPlace(el) {
            let cible = (el.closest('.maplibregl-marker') && el.firstElementChild) || el;
            // Enveloppe de perspective (16/11) : le visuel est son premier enfant.
            if (cible.classList.contains('prof-env') && cible.firstElementChild) cible = cible.firstElementChild;
            if (_obPulseEl === cible && cible.classList.contains('ob-guide-pulse')) return;
            _obPulseClear();
            // Les grandes cibles (vignette, image de la carte) pulsent plus discrètement.
            const r = cible.getBoundingClientRect();
            cible.style.setProperty('--ob-pulse-scale', Math.max(r.width, r.height) > 90 ? '1.05' : '1.14');
            cible.classList.add('ob-guide-pulse');
            _obPulseEl = cible;
        }
        function _obPulseClear() {
            document.querySelectorAll('.ob-guide-pulse').forEach(e => e.classList.remove('ob-guide-pulse'));
            _obPulseEl = null;
        }

        // Filet de sécurité : aligne le guide sur l'état réel du jeu, pour qu'il
        // ne puisse jamais rester bloqué derrière le joueur (qui peut tout faire
        // dans n'importe quel ordre). Tourne à chaque tick.
        function _obGuideSync() {
            if (!_obGuide.active || typeof cardLevels !== 'object') return;
            // Ne pas agir tant qu'un overlay bloquant est affiché (dialogue VN ou
            // synthèse de scellement) : on laisse l'événement 'sealed' faire la
            // transition propre une fois la synthèse fermée.
            const vn = document.getElementById('vnOverlay');
            const synth = document.getElementById('orbSynthOverlay');
            const blocked = (vn && vn.classList.contains('show')) || (synth && synth.classList.contains('show'))
                || _niveauAnimEnCours;   // passage de niveau animé sur la fiche (remplace la synthèse)
            // 1) Un chapitre I scellé, sur l'une OU l'autre carte → fin du tuto
            //    (backstop si l'événement 'sealed' n'a pas été capté).
            if (OB_GUIDE_CARD_IDS.some(id => cardLevels[id] && cardLevels[id].level >= 1)) {
                if (blocked) return;
                _obGuideFinish();
                return;
            }
            if (blocked) return;
            // 2) Un chapitre plein sans que la jeune fille l'ait dit (événement
            //    manqué) → « dévoiler / sceller », sur cette carte-là.
            //    Une carte pleine ET dévoilée appelle le sceau, même si « dévoile tes
            //    pages » a déjà été dit sur l'autre carte.
            if (!_obGuideVu.xp_full || !_obGuideVu.all_revealed) {
                const pleines = OB_GUIDE_CARD_IDS.filter(id => {
                    const cl = cardLevels[id], c = getCardById(id);
                    return cl && c && collectedCards.includes(id) && cl.experience >= getExpNeeded(c, cl.level);
                });
                const prete = pleines.find(id => _obAllTutorialEntriesRevealed(id));
                if (prete && !_obGuideVu.all_revealed) _obAfterXpFull(prete);
                else if (pleines.length && !_obGuideVu.xp_full) _obAfterXpFull(pleines[0]);
            }
        }

        // Un tick de réconciliation : décide s'il faut un anneau, où, et le recale.
        function _obGuideTick() {
            if (!_obGuide.active) { _obGuideClearRing(); _obExitHint(false); _obRingSelector = null; return; }
            _obGuideSync();
            if (!_obGuide.active) { _obGuideClearRing(); _obExitHint(false); _obRingSelector = null; return; }
            _obDustSpotTick();
            // Override prioritaire, valable à toutes les étapes et une seule fois :
            // pendant la première visite du carnet, l'anneau désigne la vignette de
            // la carte — celle que la jeune fille vient de nommer (« touche son
            // image »). Le joueur peut ouvrir le carnet quand il veut, y compris
            // avant d'avoir nourri quoi que ce soit : l'anneau de l'étape courante
            // pointerait alors un bouton hors écran, et personne ne lui montrerait
            // la sortie. Dès qu'il en est ressorti une fois, l'arbitrage normal
            // reprend la main.
            const _jrn   = document.getElementById('journalScreen');
            const _jrnUp = _jrn && _jrn.classList.contains('show');
            const rawSel = (_jrnUp && _obJournalSeen && !_obJournalBackSeen)
                ? '#journalScreenCardImage'
                : _OB_STEP_RING[_obGuide.step];
            const selector = (typeof rawSel === 'function' ? rawSel() : rawSel) || null;
            // Pas d'anneau pendant un dialogue VN.
            const vn = document.getElementById('vnOverlay');
            const vnUp = vn && vn.classList.contains('show');
            // Sortie de la fiche carte : pas d'anneau (aucun bouton à entourer),
            // on allume les deux marges du fond à la place.
            if (selector === '@exit-hint') {
                if (_obRingSelector !== null) { _obGuideClearRing(); _obRingSelector = null; }
                _obExitHint(!vnUp);
                return;
            }
            _obExitHint(false);
            let el = (selector && !vnUp) ? document.querySelector(selector) : null;
            if (el && !_obElementVisible(el)) el = null;
            if (!el) {
                if (_obRingSelector !== null) { _obGuideClearRing(); _obRingSelector = null; }
                return;
            }
            _obRingPlace(el);
            _obRingSelector = selector;
        }

        // Rafraîchissement immédiat (appelé après chaque transition / ouverture d'écran).
        function _obGuideRefresh() { _obGuideTick(); }

        // Démarre / arrête la boucle continue.
        function _obGuideStartLoop() {
            if (_obGuideTimer) return;
            _obGuideTimer = setInterval(_obGuideTick, 220);
        }
        function _obGuideStopLoop() {
            if (_obGuideTimer) { clearInterval(_obGuideTimer); _obGuideTimer = null; }
            _obGuideClearRing();
            _obExitHint(false);
            _obRingSelector = null;
        }

        // Révèle une entrée carnet gratuitement (cadeau de la jeune fille — aucun coût d'encre)
        function _obRevealEntryFree(cardId, entryId) {
            const entries = cardJournalEntries[cardId];
            if (!entries) return;
            const entry = entries.find(e => e.id === entryId);
            if (!entry || entry._revealed) return;
            entry._revealed = true;
            entry._isNew = true;
            saveProgress();
            if (document.getElementById('journalScreen').classList.contains('show')) {
                renderJournalBio();
                setTimeout(() => { try { animateLastJournalEntry(); } catch(e) {} }, 250);
            }
            if (typeof updateJournalBlink === 'function') updateJournalBlink();
            if (selectedCard && selectedCard.id === cardId && typeof updateCardLevelDisplay === 'function') updateCardLevelDisplay();
        }

        // Toutes les entrées du niveau courant de cette carte sont-elles révélées ?
        function _obAllTutorialEntriesRevealed(id) {
            id = id || _obGuideCarteId();
            const cl = cardLevels[id];
            const lvl = cl ? cl.level : 0;
            const entries = (cardJournalEntries[id] || []).filter(e => e.level === lvl);
            return entries.length > 0 && entries.every(e => e._revealed);
        }

        // ── Le carnet, présenté à sa première ouverture ─────────────────────
        // Entrées encore voilées de la carte tutoriel, et ce qu'il manque pour
        // toutes les révéler. Le stock brut du sac ne suffit pas à répondre :
        // une pellicule n'ouvre qu'une entrée visuelle, l'encre ne remplace pas
        // la cassette — d'où des « tu en as déjà » trompeurs si l'on se
        // contentait de compter _obSuppliesTotal().
        function _obVeiledEntries(id) {
            return (cardJournalEntries[id || _obGuideCarteId()] || []).filter(e => !e._revealed);
        }
        function _obMissingSupplies() {
            const need = { visual: 0, audio: 0, text: 0 };
            _obVeiledEntries().forEach(e => { need[e._type || 'text'] = (need[e._type || 'text'] || 0) + 1; });
            return Math.max(0, need.visual - (bagInv.pellicules || 0))
                 + Math.max(0, need.audio  - (bagInv.cassettes  || 0))
                 + Math.max(0, need.text   - (bagInv.encre      || 0));
        }

        // La présentation du carnet vit ICI, et plus dans l'étape « journal1 » du
        // guide : le bouton 📖 est cliquable dès la fiche carte ouverte, et un
        // joueur curieux y entrait avant d'avoir donné la moindre dose. Il tombait
        // alors sur des pages qu'on ne lui avait jamais présentées, puis
        // s'entendait dire, une étape plus tard, « tiens, voici un carnet » —
        // alors qu'il l'avait déjà lu.
        //
        // On ne fait qu'inviter à lire : l'envoi à l'échoppe attend que le joueur
        // referme le carnet de lui-même (cf. _obJournalExitHint). Enchaîner les
        // deux ne lui laissait jamais l'occasion de parcourir ce qui venait
        // d'être dévoilé.
        function _obJournalHint() {
            const manque  = _obMissingSupplies();
            // Les entrées de la carte tutoriel sont voilées dès le départ : un joueur
            // qui ouvre le carnet par curiosité, avant d'avoir nourri la carte, en
            // voit donc tout de suite. Mais l'étape « lesson » du guide enseigne
            // encore les trois fournitures un peu plus tard — l'annoncer ici serait
            // la dire deux fois. Tant que le guide n'a pas franchi cette étape, on
            // le laisse faire : la présentation du carnet se tient, sans la leçon.
            const _guideVaEnseigner = _obGuide.active
                && !_obGuideVu.lesson;   // la leçon (cf. _obGuideEvent 'journal') tombe juste après
            const voilees = _guideVaEnseigner ? 0 : _obVeiledEntries().length;
            // Emoji des fournitures repris de CARNET_RESOURCE_TYPES, pour que la
            // réplique et l'inventaire montrent le même signe.
            const REPLIQUE_FOURNITURES = { speaker: 'La jeune fille', html: 'Les pages voilées demandent autre chose que de la poussière : une <span style="color:#FCD34D;font-weight:600">pellicule 🎞️</span> pour une image, une <span style="color:#FCD34D;font-weight:600">cassette 📼</span> pour une voix, de l\'<span style="color:#FCD34D;font-weight:600">encre 🖋️</span> pour un texte.' };

            if (!_obJournalSeen) {
                _obJournalSeen = true;
                // Il vient de L'Organisation, il appartient au joueur (« garde
                // celui-ci »), et l'oubli du joueur le relie à l'Oubli.
                const rep = [
                    { speaker: 'La jeune fille', html: 'Ah, tu l\'as trouvé. C\'est le <span style="font-weight:600">carnet 📖</span> de la carte — j\'y ai noté tout ce qu\'elle m\'a déjà raconté.' },
                    { speaker: 'Toi', line: 'Le carnet ?' },
                    { speaker: 'La jeune fille', expr: 'enjouee', line: 'Toi aussi, tu aurais bien besoin d\'un peu de poussière mémorielle ! L\'Organisation nous avait donné ce livret pour noter tout ce dont une carte pourrait se souvenir ! Tu l\'as encore oublié, j\'imagine… Bon, garde celui-ci, j\'en ai plein.' },
                    { speaker: 'La jeune fille', expr: 'enjouee', line: 'Elle est un peu bavarde, en tout cas elle a encore des choses à dire.' },
                    { speaker: 'La jeune fille', line: 'Prends le temps de lire ce qu\'elle a déjà retrouvé. Le reste viendra après.' },
                ];
                // L'économie des fournitures n'a de sens que devant une page voilée :
                // inutile d'annoncer une contrainte que le joueur ne peut pas encore
                // voir — elle attend l'ouverture où elle deviendra vraie (plus bas).
                if (voilees > 0) {
                    _obJournalSuppliesSaid = true;
                    rep.push(REPLIQUE_FOURNITURES);
                    // S'il a déjà tout en poche, il peut agir sans sortir : on le lui
                    // dit tout de suite. Sinon on ne dit rien de plus ici — l'échoppe
                    // attend qu'il ait fini de lire.
                    if (manque === 0) {
                        rep.push({ speaker: 'La jeune fille', line: 'Tu en as déjà sur toi. Touche une page voilée pour la révéler.' });
                    }
                }
                // Toujours en dernier, quel que soit l'état des fournitures : c'est
                // la seule chose que le joueur ne peut pas deviner. Le carnet ne se
                // referme pas d'office, donc personne ne lui a jamais montré la
                // sortie. « Son image » = la vignette de la carte en haut de l'écran
                // (#journalScreenCardImage), qui ramène à la carte — l'anneau se pose
                // dessus pendant toute cette première visite (cf. _obGuideTick).
                rep.push({ speaker: 'La jeune fille', line: 'Pour revenir en arrière, touche son image en haut : tu quitteras ce carnet dès que tu le souhaites.' });
                try { saveProgress(); } catch (e) {}
                // Enchaînement : la présentation finie, on rend la main au guide.
                // S'il attendait cette ouverture (étape « journal1 »), c'est
                // maintenant que sa leçon sur les trois sortes de traces tombe —
                // après la présentation, jamais avant.
                _obSay('journal', rep, () => {
                    _obGuideRefresh();
                    if (typeof _obGuide === 'object' && _obGuide.active) _obGuideEvent('journal');
                });
                return;
            }

            // Première ouverture où des pages sont enfin voilées : c'est maintenant
            // que la consigne des fournitures devient lisible.
            if (voilees > 0 && !_obJournalSuppliesSaid) {
                _obJournalSuppliesSaid = true;
                try { saveProgress(); } catch (e) {}
                const rep = [REPLIQUE_FOURNITURES];
                if (manque === 0) {
                    rep.push({ speaker: 'La jeune fille', line: 'Tu en as déjà sur toi. Touche une page voilée pour la révéler.' });
                }
                _obSay('journal', rep, () => _obGuideRefresh());
                return;
            }

            // Ne relancer que s'il reste des pages voilées ET de quoi manquer.
            if (manque > 0 && voilees > 0) {
                const _shop = _obTutoBazarNear();
                _obSay('journal', [
                    _shop
                        ? { speaker: 'La jeune fille', line: TF('Ces pages resteront voilées tant que tu n\'auras rien pour les révéler. Une échoppe en tient, à %1 mètres d\'ici.', _shop.dist) }
                        : { speaker: 'La jeune fille', line: 'Ces pages resteront voilées tant que tu n\'auras rien pour les révéler. Les échoppes de la ville en tiennent — cherche-les sur la mappe.' },
                ], () => _obGuideRefresh());
            }
        }

        // Second temps du carnet : l'envoi à l'échoppe. Il ne tombe qu'une fois, à
        // la SORTIE de la première consultation où des pages manquent réellement de
        // fournitures, quand le joueur a eu le loisir de parcourir ce qui venait
        // d'être dévoilé. Tant que le carnet suffit à lui seul, elle se tait.
        let _obJournalExitSaid = false;
        function _obJournalExitHint() {
            if (!_obGuide.active || !_obJournalSeen || _obJournalExitSaid) return;
            if (_obMissingSupplies() <= 0) return;
            _obJournalExitSaid = true;
            const _shop = _obTutoBazarNear();
            // Dehors : la réplique attend donc que le joueur y soit vraiment.
            _obSay('map', [
                _shop
                    ? { speaker: 'La jeune fille', line: TF('D\'ailleurs, n\'hésite pas à aller te fournir à l\'échoppe, à %1 mètres d\'ici. Profites-en pour collecter de la poussière ou une orbe si tu en trouves sur ton chemin.', _shop.dist) }
                    : { speaker: 'La jeune fille', line: 'D\'ailleurs, n\'hésite pas à aller te fournir dans une échoppe. Profites-en pour collecter de la poussière ou une orbe si tu en trouves sur ton chemin.' },
            ], () => _obGuideRefresh());
        }

        // Ce que la jeune fille envoie chercher dehors à l'étape « gather » :
        // seulement ce qui manque réellement, jamais un scénario supposé.
        // Dites sur la mappe : l'orbe, la poussière et l'échoppe y sont. Le
        // constat d'épuisement, lui, tombe avant, dans la fiche carte.
        function _obGatherLines() {
            const shop = _obTutoBazarNear();
            const lines = [
                { speaker: 'La jeune fille', expr: 'prete', html: 'Il y a une <span style="color:#67E8F9;font-weight:600">orbe mémorielle 🔮</span> près d\'ici : elle rend à la carte toute son énergie d\'un coup. Va la chercher.' },
            ];
            if ((memorialDust || 0) < 40) {
                lines.push({ speaker: 'La jeune fille', html: 'Ta réserve de <span style="color:#C084FC;font-weight:600">poussière</span> est à sec, aussi. Il y en a dehors — ramasses-en en chemin.' });
            }
            lines.push(shop
                ? { speaker: 'La jeune fille', expr: 'enjouee', line: 'Et l\'échoppe n\'est pas loin, va voir ce que tu peux y trouver !' }
                : { speaker: 'La jeune fille', line: 'Et passe par une échoppe : c\'est là qu\'on trouve l\'encre, la pellicule et les cassettes. Tes pages voilées en réclameront.' });
            return lines;
        }

        // Réserve de poussière vide en plein parcours guidé. Le toast tombe dans
        // l'écran où le joueur vient d'appuyer ; la consigne, elle, attend la
        // mappe — c'est là qu'il y a de la poussière à ramasser. Dite une seule fois.
        let _obDustEmptySaid = false;
        function _obDustEmptyHint() {
            try { showToast(T('Plus de poussière mémorielle')); } catch (e) {}
            if (_obDustEmptySaid) return;
            _obDustEmptySaid = true;
            _obSay('map', [
                { speaker: 'La jeune fille', html: 'Ta réserve de <span style="color:#C084FC;font-weight:600">poussière mémorielle</span> est vide. Il y en a dehors, en petits amas violets. Ramasses-en, puis reviens à la carte.' },
            ], () => _obGuideRefresh());
        }

        // ── Les amas de poussière, remarqués d'eux-mêmes ───────────────────────
        // Ils ne portent aucun anneau (cf. _obOutOfStockRing) : posés en pleine
        // mappe, ils se repèrent seuls. Reste à dire une fois que ça se ramasse,
        // la première fois que le joueur ressort de ses écrans et en a un sous
        // les yeux. Jamais par-dessus une réplique en cours ou en attente : le
        // parcours guidé garde la priorité. Comme _obDustEmptySaid, le drapeau
        // ne vit que le temps de la session — un tutoriel repris depuis une
        // sauvegarde redira la phrase, ce qui vaut mieux que de la taire.
        let _obDustSpotSaid = false;
        function _obDustSpotTick() {
            if (_obDustSpotSaid || !_obGuide.active || _obPendingSay) return;
            // 'go_collections' : le joueur n'a pas encore quitté la mappe, la
            // réplique d'ouverture vient à peine de tomber. On attend son retour.
            if (_obGuide.step === 'go_collections') return;
            if (_obCurrentScreen() !== 'map') return;
            const vn = document.getElementById('vnOverlay');
            if (vn && vn.classList.contains('show')) return;
            if (!DUST_POINTS.some(d => d.tuto && !collectedDustPoints.includes(d.id))) return;
            const mk = document.getElementById('obTutoDustMarker');
            if (!mk || !_obElementVisible(mk)) return;
            _obDustSpotSaid = true;
            _obSay('map', [
                { speaker: 'La jeune fille', html: 'Tu vois ces petits amas violets, sur la mappe ? C\'est de la <span style="color:#C084FC;font-weight:600">poussière mémorielle</span>. Ramasse-la en passant : les cartes en réclament sans cesse.' },
            ], () => _obGuideRefresh());
        }

        // Démarrage — appelé à la fermeture du rituel de collecte
        function _obGuideStart() {
            // Test Bellecour : ce parcours guidé (Collection → poussière → carnet →
            // orbe → sceau → longue-vue → progression) est remplacé par le
            // tutoriel des sections 1 à 11 (_tuto*). Tout appel est redirigé ;
            // le reste de la machine _obGuide* reste en place, en sommeil
            // (_obGuide.active ne passe plus à true).
            if (typeof _tutoReprendre === 'function') { _tutoReprendre(); return; }
            _obGuide.active = true;
            _obGuide.step = 'go_collections';
            // Un tuto relancé (reset, mode test) ne doit pas hériter du drapeau de
            // sortie de la partie précédente : _obGuideFinish refuserait d'entrer.
            _obGuide.outro = false;
            _obGuide.cible = null;
            _obGuideVu = {};   // un tuto relancé réexplique tout
            _obSkipBtnShow(true);
            _obGuideStartLoop();
            _obSay('map', [
                { speaker: 'La jeune fille', line: 'Tu l\'as recueillie. Mais une carte qu\'on vient de réveiller a presque tout oublié — il faut lui rendre sa mémoire.' },
                { speaker: 'La jeune fille', line: 'Ouvre ta Collection. Elle t\'y attend, désormais.' },
            ], () => _obGuideRefresh());
        }

        // Transition partagée : on vient d'ouvrir la fiche carte → invite à la nourrir.
        function _obGuideEnterFeed1() {
            _obGuide.step = 'feed1';
            _obSay('carddetail', [
                { speaker: 'La jeune fille', line: 'Pour qu\'une carte se souvienne, il lui faut de la poussière mémorielle. Donne-lui-en — et regarde ce qui remonte.' },
            ], () => _obGuideRefresh());
        }

        // Fin du tuto : adieu de la jeune fille + activation du RDV Bellecour.
        // Appelable depuis n'importe quelle étape (scellement), idempotent.
        // Le chapitre est scellé : c'est ICI que se joue la conclusion écrite pour
        // app/demo.html — la chute de la méprise (elle réalise qu'il n'est pas de
        // l'Organisation), le pacte (il stabilise, elle note) et l'accroche de
        // suite. Elle salue le chapitre, pas le carnet entier : un seul est scellé
        // dans le proto. Elle nomme ensuite ce qui attend dehors, puis
        // montre les deux outils du HUD avant de partir. Elle NE nomme que les
        // points d'intérêt — comment ils s'utilisent est laissé à la curiosité du
        // joueur : c'est sa première rencontre avec chacun qui déclenchera
        // l'explication (cf. _obDiscover). Deux étapes suivent encore : la
        // longue-vue puis la progression, chacune avec son anneau sur le HUD.
        // Le guide reste donc actif jusqu'à _obGuideOutro().
        //
        // Appelable depuis n'importe quelle étape (scellement) et à chaque tick de
        // _obGuideSync : _obGuide.outro garantit qu'on n'entre qu'une fois.
        function _obGuideFinish() {
            if (!_obGuide.active || _obGuide.outro) return;
            _obGuide.outro = true;
            _obGuide.step = 'spyglass';
            // Deux temps. Le chapitre se salue là où il vient d'être scellé (la
            // fiche carte, d'ordinaire) ; ce qui attend dehors et la longue-vue du
            // HUD, sur la mappe seulement — l'anneau désigne la sortie entre-temps.
            const _ici = _obCurrentScreen();
            _obSay(_ici === 'other' ? 'map' : _ici, [
                { speaker: 'La jeune fille', expr: 'evidence', line: 'Voilà. Ce chapitre ne s\'oubliera plus. C\'est ça, être explorateur de la mémoire.' },
                // La chute de la méprise et le pacte tiennent ici, au scellement :
                // « Et voilà le chapitre complet ! » salue le geste que le joueur
                // vient de poser. Ces répliques étaient jusqu'ici dans
                // _obGuideOutro, deux étapes de HUD plus loin — elles y félicitaient
                // le joueur pour un chapitre scellé depuis longtemps.
                { speaker: 'La jeune fille', expr: 'enjouee', line: 'Et voilà le chapitre complet ! Tu t\'en sors drôlement bien, pour quelqu\'un qui oublie tout.' },
                { speaker: 'La jeune fille', expr: 'admirative', line: 'Quand je te vois faire, ça semble si facile, je ne sais pas où tu en es du quartier que tu dois couvrir mais moi j\'ai à peine commencé… Tant de cartes et leur mémoire à réunir et si peu de temps, pfiou' },
                { speaker: 'La jeune fille', expr: 'interloquee', line: 'Pourquoi tu me regardes comme ça ? Cette expression, mais… C\'est de l\'incompréhension ! Tu n\'es pas de l\'Organisation, toi, hein ?' },
                { speaker: 'La jeune fille', expr: 'excitee', line: 'Oh la boulette… Oh. Oh, mais c\'est encore mieux ! Un don pareil, et sans même le savoir !' },
                { speaker: 'La jeune fille', expr: 'evidence', line: 'Allez, c\'est officiel : tu es mon tout premier disciple. Un explorateur de la mémoire, un vrai.' },
                { speaker: 'La jeune fille', expr: 'prete', line: 'Toi tu as la ville, moi j\'ai le carnet. Dénichons ces mémoires une par une, et tu stabilises, je note. Ça me sauverait, franchement !' },
                { speaker: 'La jeune fille', expr: 'enjouee', line: 'Dès qu\'on a tout réuni, tu viens avec moi le rendre à l\'Organisation ? Ça va leur faire tout drôle !' },
            ], () => { _obGuideRefresh(); _obSay('map', [
                // Nommer sans expliquer : le joueur doit savoir que ces choses
                // existent pour avoir envie de s'en approcher, pas savoir s'en
                // servir avant de les avoir vues.
                { speaker: 'La jeune fille', html: 'Trois choses t\'attendent en marchant : des <span style="color:#B98CE8;font-weight:600">nébuleuses</span> comme celle-ci, des <span style="color:#5FC9E8;font-weight:600">panoramas</span>, des <span style="color:#7BD88F;font-weight:600">points d\'information</span>. Tu verras bien ce qu\'ils te veulent.' },
                // 🔭 : l'emoji que porte réellement #viewToggleBtn sur la mappe.
                { speaker: 'La jeune fille', html: 'Une dernière chose. Cette <span style="font-weight:600">🔭 longue-vue</span>, sur la mappe — touche-la.' },
            ], () => _obGuideRefresh()); });
        }

        // Étape « spyglass » franchie : le joueur vient de basculer en vue
        // planification. On lui dit ce qu'il a sous les yeux, puis on désigne la
        // progression. Séparée de _obGuideEvent pour rester appelable directement.
        function _obGuideEnterProgression() {
            _obGuide.step = 'progression';
            _obSay('map', [
                { speaker: 'La jeune fille', expr: 'evidence', html: 'Voilà. On prend de la hauteur, et la ville se laisse lire. Les <span style="color:#C89039;font-weight:600">quartiers</span> montrent ici leur avancement — ce qu\'il te reste à y trouver.' },
                { speaker: 'La jeune fille', expr: 'enjouee', line: 'C\'est comme ça qu\'on décide où aller. Moi, je commence toujours ma journée par là.' },
                // ⭐ : la ligne « Progression » du menu de l'avatar.
                { speaker: 'La jeune fille', html: 'Et sous ton portrait, il y a ta <span style="font-weight:600">⭐ progression</span> : ce que la marche te rapporte, et ce qu\'elle débloquera. Jette-y un œil.' },
            ], () => _obGuideRefresh());
        }

        // Vraie fin du guide : la conclusion (méprise, pacte, accroche de suite) a
        // été dite au scellement, dans _obGuideFinish. Ne reste ici que la dernière
        // note — les traces que le joueur laisse derrière lui — et l'extinction.
        // C'est ici, et seulement ici, que _obDone bascule — plus à la sortie
        // du scellement.
        function _obGuideOutro() {
            if (!_obGuide.active) return;
            _obGuide.active = false;
            _obGuide.step   = null;
            _obGuide.outro  = false;
            _obGuideStopLoop();
            // Sur la mappe, et nulle part ailleurs : elle y désigne un repère, et
            // c'est là que la ville se peuple à la fermeture du dialogue.
            _obSay('map', [
                // RDV Bellecour (réactivé pour le test 2) : les deux répliques de
                // direction reviennent avec lui, après la note sur les traces.
                { speaker: 'La jeune fille', line: 'Et là où tu passes, la carte en garde trace — chaque geste que tu poses laisse un petit signe, discret, à sa place exacte. À toi de reconnaître, plus tard, le dessin de ton exploration.' },
                // Test 2 — scène 1, la remise des clefs (PLAN_test_bellecour, 4.2) :
                // nommer le manque, refuser d'ouvrir l'Explorium, sans le nommer.
                { speaker: 'La jeune fille', expr: 'evidence', line: 'Voilà. Tu sais regarder, tu sais ramasser, tu sais ranger.' },
                { speaker: 'La jeune fille', line: 'Ce que tu vas trouver ici, ce ne sont pas des objets isolés. Ces choses-là se répondent entre elles. Il y a un endroit où on lit ces réponses.' },
                { speaker: 'La jeune fille', expr: 'enjouee', line: 'Mais pas tout de suite. Un atlas où rien n\'est écrit, ça s\'appelle une page blanche, et je n\'ai pas le temps de t\'apprendre à lire une page blanche.' },
                { speaker: 'La jeune fille', expr: 'prete', line: 'Commence par en remplir une ligne.' },
                { speaker: 'La jeune fille', line: 'Avant que je parte : on t\'a donné rendez-vous. Des voix s\'y cherchent. Quand tu en croiseras une, quelque chose s\'ouvrira.' },
                { speaker: 'La jeune fille', expr: 'salutation', line: 'Tu retrouveras ce rendez-vous dans ton journal, et un repère t\'attend sur la carte. À toi, désormais.' },
            ], () => {
                _obDone = true;
                _obAct3Done = true;
                _obSkipBtnShow(false);
                // Le terrain s'ouvre ICI, et nulle part avant : c'est le seul moment
                // où le tutoriel est réellement allé à son terme. La ville se peuple
                // d'un coup, au lieu d'être là depuis la collecte de la première carte.
                _obRestoreAllPOI();
                // Filet de sécurité : garantir que la carte tutoriel est bien possédée
                // (présente, consultable, améliorable), quel que soit le chemin suivi.
                if (typeof OB_TUTORIAL_CARD === 'object' && OB_TUTORIAL_CARD) {
                    if (!cardLevels[OB_TUTORIAL_CARD.id]) {
                        cardLevels[OB_TUTORIAL_CARD.id] = { level: 0, experience: 0, dustSpent: 0, heartsDone: {0:[],1:[],2:[]} };
                    }
                    if (!collectedCards.includes(OB_TUTORIAL_CARD.id)) collectedCards.push(OB_TUTORIAL_CARD.id);
                }
                // RDV Bellecour (réactivé pour le test 2)
                _obActivateBellecourQuest();
                saveProgress();
            });
        }

        // XP au max : router vers "dévoiler les pages restantes" ou directement "sceller".
        // Deux consignes indépendantes, chacune dite une fois, quelle que soit la
        // carte : « dévoile tes pages » (xp_full) et « scelle-le » (all_revealed).
        // Le joueur peut entendre la première sur l'OT et la seconde sur les clefs.
        // L'anneau suit la carte concernée (_obGuide.cible).
        function _obAfterXpFull(id) {
            id = id || _obGuideCarteId();
            if (_obAllTutorialEntriesRevealed(id)) {
                if (!_obUneFois('all_revealed')) return;
                _obGuideVu.xp_full = true;   // plus rien à dévoiler : la première consigne n'a plus lieu d'être
                _obGuide.cible = id;
                _obGuide.step = 'seal';
                _obSay('carddetail', [
                    { speaker: 'La jeune fille', expr: 'prete', line: 'Le chapitre est plein, et toutes ses pages dévoilées. Clôture-le — qu\'il prenne racine.' },
                ], () => _obGuideRefresh());
            } else {
                if (!_obUneFois('xp_full')) return;
                _obGuide.cible = id;
                _obGuide.step = 'reveal_rest';
                // Répliques des clefs (une image, un son) seulement si c'est bien
                // ce qui reste voilé : le chapitre I de l'Office du Tourisme
                // compte deux textes et une image.
                const _voilees = _obVeiledEntries(id).map(e => e._type || 'text').sort().join(',');
                _obSay('carddetail', _voilees === 'audio,visual' ? [
                    { speaker: 'La jeune fille', line: 'Le chapitre est plein — mais des pages restent voilées : une image, un son.' },
                    { speaker: 'La jeune fille', line: 'Ouvre le carnet et dévoile-les toi-même, à la pellicule et à la cassette. Ensuite seulement tu pourras clôturer.' },
                ] : [
                    { speaker: 'La jeune fille', line: 'Le chapitre est plein — mais des pages restent voilées.' },
                    { speaker: 'La jeune fille', line: 'Ouvre le carnet et dévoile-les toi-même, avec ce qu\'il faut pour chacune. Ensuite seulement tu pourras clôturer.' },
                ], () => _obGuideRefresh());
            }
        }

        // Dispatcher d'événements du parcours guidé
        function _obGuideEvent(ev) {
            if (!_obGuide.active) return;

            // Scellement = fin du tuto, quelle que soit l'étape où le guide se trouve.
            // (Le joueur peut sceller par un chemin que le guide n'a pas anticipé.)
            if (ev === 'sealed') { _obGuideFinish(); return; }

            // Avant la sortie, le guide n'impose plus d'ordre : chaque
            // explication tombe à la PREMIÈRE rencontre du joueur avec la
            // fonction, sur l'une ou l'autre carte, et une seule fois
            // (_obUneFois). _obGuide.step ne sert plus qu'à placer l'anneau.
            const _etape = _obGuide.outro ? _obGuide.step : ev;

            switch (_etape) {

                case 'collections':
                    // Déjà entré dans une carte (via le toast) : plus rien à montrer ici.
                    if (_obGuideVu.carddetail || !_obUneFois('collections')) break;
                    _obGuide.step = 'go_card';
                    _obSay('collections', [
                        { speaker: 'La jeune fille', line: 'La voilà. Muette, pour l\'instant. Ouvre-la.' },
                    ], () => _obGuideRefresh());
                    break;

                case 'carddetail':
                    if (_obUneFois('carddetail')) _obGuideEnterFeed1();
                    break;

                case 'entry_unlocked':
                    if (_obUneFois('entry_unlocked')) {
                        if (!_obGuideVu.lesson) _obGuide.step = 'journal1';
                        // La remise du carnet (« Le carnet ? » / « garde celui-ci »)
                        // ne se dit plus ici : elle a migré dans _obJournalHint, à la
                        // première ouverture réelle du carnet. Un joueur curieux peut
                        // y être entré avant cette étape — on ne lui présente pas un
                        // objet qu'il a déjà lu. Ne reste ici que l'appel : la page
                        // vient de s'inscrire, il faut aller la voir.
                        _obSay('carddetail', [
                            // 📖 : l'icône que porte le bouton du carnet sur la fiche
                            // carte (cardCarnetIcon) — le joueur cherche ce signe-là.
                            { speaker: 'La jeune fille', expr: 'excitee', html: 'Tu l\'as réveillée. Une page s\'est inscrite dans son <span style="font-weight:600">carnet 📖</span> — il t\'appelle.' },
                        ], () => _obGuideRefresh());
                    }
                    break;

                // La leçon des trois traces, et la page offerte : au premier carnet
                // ouvert qui a une page voilée — celui des clefs ou celui de l'OT.
                case 'journal': {
                    const _id = _obGuideCarteId();
                    const _page = _obVeiledEntries(_id)[0];
                    if (!_page || !_obUneFois('lesson')) break;
                    {
                        _obGuide.step = 'lesson';
                        _obGuideClearRing();
                        _obSay('journal', [
                            { speaker: 'La jeune fille', expr: 'admirative', line: 'Cette première page est voilée. Cette fois, c\'est moi qui l\'écris pour toi.' },
                        ], () => {
                            _obRevealEntryFree(_id, _page.id);
                            setTimeout(() => {
                                // Répliques bâties sur l'état réel du sac : ne jamais
                                // dire au joueur qu'il a de quoi dévoiler s'il n'a rien,
                                // ni l'envoyer à l'échoppe s'il est déjà fourni.
                                const _sup  = _obSuppliesTotal();
                                const _shop = _obTutoBazarNear();
                                const _lines = [
                                    { speaker: 'La jeune fille', line: 'Les voix laissent trois sortes de traces : des mots, des images, des sons.' },
                                    // Emoji des fournitures repris de CARNET_RESOURCE_TYPES, pour
                                    // que la réplique et l'inventaire montrent le même signe.
                                    { speaker: 'La jeune fille', html: 'L\'<span style="color:#FCD34D;font-weight:600">encre 🖋️</span> révèle les mots. La <span style="color:#FCD34D;font-weight:600">pellicule 🎞️</span>, les images. La <span style="color:#FCD34D;font-weight:600">cassette 📼</span>, les sons.' },
                                ];
                                if (_sup > 0) {
                                    _lines.push({ speaker: 'La jeune fille', line: 'Tu en as déjà sur toi — sers-t\'en. Quand tu n\'en auras plus, une échoppe en ville en tient toujours.' });
                                } else if (_shop) {
                                    _lines.push({ speaker: 'La jeune fille', line: TF('Il ne t\'en reste aucune. Une échoppe en tient, à %1 mètres d\'ici — va t\'y fournir, puis reviens.', _shop.dist) });
                                } else {
                                    _lines.push({ speaker: 'La jeune fille', line: 'Il ne t\'en reste aucune. Les échoppes de la ville en tiennent — cherche-les sur la mappe.' });
                                }
                                _lines.push({ speaker: 'La jeune fille', line: 'Reviens à la carte et continue à la nourrir, puis dévoile toi-même les pages qui s\'ouvriront.' });
                                _obSay('journal', _lines, () => {
                                    if (_obGuide.step === 'lesson') _obGuide.step = 'feed2';
                                    _obGuideRefresh();
                                });
                            }, 700);
                        });
                    }
                    break;
                }

                // L'orbe s'explique la première fois qu'une carte s'épuise, n'importe laquelle.
                case 'energy_empty':
                    if (_obUneFois('energie')) {
                        // Section 22 : dite ici, elle ne se redira pas en découverte.
                        _obDiscovered.energie = true;
                        // L'orbe ne se donne plus : elle se ramasse. Une orbe posée
                        // dans la main n'apprend rien ; une orbe qu'on va chercher
                        // apprend où en trouver d'autres. Elle attend sur la mappe
                        // depuis la collecte de la carte, avec un point de poussière et
                        // l'échoppe (cf. _obSpawnTutorialResources).
                        if ((bagInv.orbes || 0) > 0) {
                            _obGuide.step = 'orb';
                            if (typeof updateCardLevelDisplay === 'function') updateCardLevelDisplay();
                            _obSay('carddetail', _obLignesEnergie(true), () => _obGuideRefresh());
                        } else {
                            _obGuide.step = 'gather';
                            _obGuideVu.orbe_a_chercher = true;   // elle l'a envoyé dehors
                            // Le constat dans la fiche carte, la marche à suivre sur la mappe.
                            _obSay('carddetail', _obLignesEnergie(false), () => {
                                _obGuideRefresh();
                                _obSay('map', _obGatherLines(), () => _obGuideRefresh());
                            });
                        }
                    }
                    break;

                // Le joueur est sorti chercher l'orbe qu'elle vient de lui décrire.
                // Hors de ce moment (orbe ramassée en passant), elle se tait.
                case 'orb_collected':
                    // Seulement si elle l'a envoyé la chercher, et tant qu'elle n'a pas servi —
                    // quelle que soit l'étape où le guide se trouve entre-temps.
                    if (_obGuideVu.orbe_a_chercher && !_obGuideVu.orbe_utilisee && _obUneFois('orbe_ramassee')) {
                        _obGuide.step = 'orb';
                        _obSay('map', [
                            { speaker: 'La jeune fille', line: 'Tu l\'as. Retourne à la carte et pose-la dessus : elle lui rendra toute son énergie d\'un coup.' },
                        ], () => _obGuideRefresh());
                    }
                    break;

                case 'orb_used':
                    if (_obUneFois('orbe_utilisee')) {
                        _obGuide.step = 'feed3';
                        _obSay('carddetail', [
                            { speaker: 'La jeune fille', expr: 'excitee', line: 'Elle revit. Continue — mène ce premier chapitre à son terme.' },
                        ], () => _obGuideRefresh());
                    }
                    break;

                case 'xp_full':
                    _obAfterXpFull(_obGuideCarteId());
                    break;

                // Toutes les pages dévoilées : n'appelle le sceau que si le chapitre
                // de CETTE carte est aussi plein (sinon il reste à la nourrir).
                case 'all_revealed': {
                    const _id = _obGuideCarteId(), _cl = cardLevels[_id], _c = getCardById(_id);
                    if (!_cl || !_c || _cl.experience < getExpNeeded(_c, _cl.level)) break;
                    if (!_obUneFois('all_revealed')) break;
                    _obGuide.cible = _id;
                    _obGuide.step = 'seal';
                    _obSay('journal', [
                        { speaker: 'La jeune fille', expr: 'prete', line: 'Toutes les pages sont dévoilées. Reviens à la carte : le chapitre est complet, clôture-le.' },
                    ], () => _obGuideRefresh());
                    break;
                }

                // 'seal' : le scellement est géré en tête de fonction (ev === 'sealed').

                // ── Séquence de sortie ──────────────────────────────────────
                // Deux gestes, deux anneaux : la longue-vue puis la progression.
                // Le joueur peut les ignorer (le bouton « Passer » reste offert),
                // mais l'anneau ne le lâche pas tant qu'il n'a pas touché.
                case 'spyglass':
                    // Émis par toggleMapView() au passage en vue planification —
                    // pas au retour en vue rapprochée : c'est la hauteur qu'on
                    // lui montre, et il vient de l'atteindre.
                    if (_obGuide.outro && ev === 'map_planning') { _obGuideEnterProgression(); }
                    break;

                case 'progression':
                    // Émis par openProgressionScreen(). Hors séquence de sortie,
                    // ouvrir la progression ne termine rien.
                    if (_obGuide.outro && ev === 'progression') { _obGuideOutro(); }
                    break;
            }
        }

