        // ════════════════════════════════════════════════════════════════
        // TUTORIEL BELLECOUR — SECTIONS 1 À 11 (document de dialogues v0.83)
        // ════════════════════════════════════════════════════════════════
        // Remplace l'ancien parcours guidé (_obGuide*, laissé en sommeil :
        // _obGuide.active ne passe plus à true). Déroulé linéaire :
        //  1  repère sur la mappe, 1,2 s après la cinématique (_tutoSection1)
        //  2  nébuleuse des clefs, répliques par-dessus le rituel (ritualAfterHunt)
        //  3  carte recueillie → don de poussière animé (_tutoSection3)
        //  4  première ouverture de la carte ; la mappe ne montre plus que
        //     « l'autre carte » (_tutoSection4, _tutoAutrePoi)
        //  5  première dose : mode guidé sur le bouton (_tutoSection5)
        //  6  première page inscrite → bouton du carnet (_tutoSection6)
        //  7  présentation du carnet, puis envoi à l'échoppe (_tutoSection7)
        //  8  retour sur la mappe : 2 poussières, 1 orbe, 1 échoppe (_tutoSection8)
        //  9  orbe ramassée (journalisée seulement si elle l'est avant l'échoppe)
        // 10  sortie de l'échoppe (cas A/B/C), guidage mappe → collection →
        //     fiche → carnet, puis lecture (cas A/B/C selon les entrées)
        // 11  retour à l'interface carte (cas A : mappe refusée ; cas B : miniature)
        //  → _tutoSection12() au retour sur la mappe : point de raccord du lot
        //    des sections 12 à 18.
        // Chaque section atteinte est journalisée une fois, dans l'ordre
        // (tuto_step) ; chaque réplique n'est dite qu'une fois (_tutoDire).
        // Tant que _tutoActif(), les anciens commentaires d'écran (_obOnOpen*,
        // _obContextualHint, _obJournalHint) se taisent.
        // Locutrice : « La jeune fille » partout ici (elle se présente en 12).

        // Don de la jeune fille (section 3) : l'ancienne dotation de départ du
        // tutoriel (180 = les 9 doses d'énergie d'une carte de niveau 0), qui
        // n'est plus versée au lancement (cf. startOnboarding).
        const TUTO_DON_POUSSIERE   = 180;
        // Points de poussière du tutoriel (section 8) : deux points qui se
        // partagent les 300 de l'ancien point unique (dust_tuto).
        const TUTO_POUSSIERE_POINT = 150;
        // Icône de la poussière (section 5 : remplace le cœur 💜 de la fiche carte)
        const _CARTE_ICONE_POUSSIERE = '<img class="card-dust-ico" src="./main/img/icones/powder.webp" alt="" draggable="false">';
        // « L'autre carte » de la section 4 : retirée (lot 2.1, 16/10) avec
        // _tutoChoisirAutreCarte. _tutoAutrePoiId reste lu par la sauvegarde.
        let _tutoSection    = 0;     // dernière section atteinte (sauvegardé)
        let _tutoEtat       = {};    // { don, ressources, s7, s10, cas10, s11 } (sauvegardé)
        let _tutoAutrePoiId = null;  // POI de « l'autre carte » (sauvegardé)
        let _tutoTimer      = null;
        const _tutoEnCours  = {};    // répliques demandées, pas encore finies (anti-doublon)
        const _tutoPulses   = new Set();   // pulsations posées hors mode guidé (section 11)

        // Gras du document de dialogues
        const _tutoG = t => '<span style="font-weight:600">' + t + '</span>';
        const _TUTO_JF = 'La jeune fille';

        // ── Répliques (mot pour mot, document de dialogues v0.83) ──────────
        // Mots-clés (VN_MOTS_CLES) : icône à la première mention, couleur ensuite.
        const _TUTO_HTML_S1 = 'Je n’avais jamais vu une ' + vnMot('nebuleuse', 'nébuleuse', true) + ' pareille ! Je me demande ce que l’on trouvera à l’intérieur ! Un '
            + _tutoG('personnage') + ', un ' + _tutoG('lieu') + ' ou un ' + _tutoG('objet') + ' ?';
        const _TUTO_LIGNES_S1 = [
            { speaker: _TUTO_JF, air: 'fasciné',   html: _TUTO_HTML_S1 },
            { speaker: _TUTO_JF, air: 'déterminé', line: 'Allons nous en occuper ! Approchons-nous…' },
        ];
        const _TUTO_LIGNES_S2 = [
            { speaker: _TUTO_JF, air: 'fasciné', line: 'Tu ne trouves pas ça fascinant, toi, que plusieurs potentiels de mémoire puissent coexister à l’intérieur ?' },
            { speaker: _TUTO_JF, air: 'ému',     line: 'Je suis trop émue… Je n’arriverai pas à me concentrer, je te laisse la cristalliser.' },
        ];
        const _TUTO_HTML_S3 = 'Tu l\'as eue ! Ne range pas cette carte tout de suite s’il te plaît. Je te donne ma '
            + vnMot('poussiere', 'poussière', true) + ' si tu veux, j’ai si hâte de savoir ce qu’elle a à nous dire.';
        // expr 'poussiere' : la jeune fille tient de la poussière (asset à venir,
        // cf. CLARA_POUSSIERE_DISPO) ; bouton « Consulter » (section 4 : « Clic
        // dans la boîte de dialogue sur consulter plutôt que continuer »).
        const _TUTO_LIGNES_S3 = [
            { speaker: _TUTO_JF, air: 'enthousiaste', expr: 'poussiere', bouton: 'Consulter', html: _TUTO_HTML_S3 },
        ];
        // Première « poussière mémorielle » : icône et violet (demande de David).
        const _TUTO_HTML_S4 = 'Comme disait le Professeur Ricardo, “elle s’éveille si on s’y attarde un peu. Pour qu’une carte retrouve ses souvenirs il faut lui donner de la '
            + vnMot('poussiere', 'poussière mémorielle', true) + '”.';
        const _TUTO_LIGNES_S4 = [
            { speaker: _TUTO_JF, air: 'petit doigt en l’air', line: 'Ce sont les Clés de la Ville ! Elles semblent vidées de toute substance.' },
            { speaker: _TUTO_JF, air: 'petit doigt en l’air', html: _TUTO_HTML_S4 },
        ];
        const _TUTO_HTML_S6 = 'Ça marche ! Regardons ce qui a émergé dans le ' + vnMot('carnet', 'carnet', true) + '.';
        const _TUTO_LIGNES_S6 = [ { speaker: _TUTO_JF, air: 'enjoué', html: _TUTO_HTML_S6 } ];
        const _TUTO_HTML_S7A = 'C’est fascinant ! Le ' + vnMot('carnet', 'carnet') + ' réagit vraiment au réveil de la carte ! Je t’avais dit qu’il suffisait d’un peu de ' + vnMot('poussiere', 'poussière') + ', son histoire commence à se dévoiler, je suis si contente.';
        // Dialogues aérés (David, 23/10) : une idée par bulle.
        const _TUTO_HTML_S7A2 = 'Regarde, il nous faut de l’' + vnMot('encre', 'encre', true);
        // Première « échoppe » : icône et orange (demande de David).
        const _TUTO_HTML_S7B = 'Ils avaient pourtant insisté sur ça au ' + vnMot('qg', 'QG') + ' : ' + vnMot('encre', 'encre', true) + ', ' + vnMot('pellicule', 'pellicule', true) + ' et ' + vnMot('cassette', 'cassette', true)
            + '. Tu aurais bien besoin d\'un peu de ' + vnMot('poussiere', 'poussière mémorielle') + ' toi aussi !';
        const _TUTO_HTML_S7B2 = 'Bon, suis-moi, on va faire le plein. Trouvons une ' + vnMot('echoppe', 'échoppe', true) + ', il paraît qu’il y en a un peu partout en ville.';
        const _TUTO_LIGNES_S7A = [ { speaker: _TUTO_JF, air: 'enjoué',       html: _TUTO_HTML_S7A },
                                   { speaker: _TUTO_JF, air: 'enjoué',       html: _TUTO_HTML_S7A2 } ];
        const _TUTO_LIGNES_S7B = [ { speaker: _TUTO_JF, air: 'enthousiaste', line: 'Tu n’en as pas ?' },
                                   { speaker: _TUTO_JF, air: 'enthousiaste', html: _TUTO_HTML_S7B },
                                   { speaker: _TUTO_JF, air: 'enthousiaste', html: _TUTO_HTML_S7B2 } ];
        // Section 10 — « Monsieur » : le marchand de l'échoppe.
        const _TUTO_HTML_S10 = {
            A: 'Il faut tout prendre quand on nous le propose, ce ne sera pas toujours le cas d’après l’Organisation. Je range le tout dans ton ' + vnMot('sac', 'sac', true) + ', jette un œil !',
            B: 'Ce sont des ressources rares, mieux vaut faire un stock, comme l’a dit l’Organisation. Je range le reste dans ton ' + vnMot('sac', 'sac', true) + ', jette un œil !',
            C: 'T’as bien fait, l’Organisation nous a prévenus d’en faire un stock. Tout est dans ton ' + vnMot('sac', 'sac', true) + ', jettes-y un œil !',
        };
        // Seconde partie (David, 19/10), dite à la sortie du sac, avant la Collection.
        const _TUTO_HTML_S10_ENCRE = 'Bon, maintenant, allons lui donner son ' + vnMot('encre', 'encre', true) + ' ! J’ai trop hâte d’en savoir plus sur la carte, moi !';
        const _TUTO_LIGNES_S10_ENCRE = [ { speaker: _TUTO_JF, air: 'enthousiaste', html: _TUTO_HTML_S10_ENCRE } ];
        const _TUTO_LIGNES_S10 = {
            // CAS A : le joueur n'a rien pris
            A: [ { speaker: _TUTO_JF, air: 'renfrogné', line: 'Je dois vraiment tout faire ! Merci Monsieur, cet énergumène ne semble pas être réveillé aujourd’hui.' },
                 { speaker: _TUTO_JF, air: 'renfrogné', html: _TUTO_HTML_S10.A } ],
            // CAS B : le joueur a pris des ressources de façon partielle
            B: [ { speaker: _TUTO_JF, air: 'exalté', line: 'Il fallait tout prendre, je m’en suis chargée ! Merci Monsieur.' },
                 { speaker: _TUTO_JF, air: 'exalté', html: _TUTO_HTML_S10.B } ],
            // CAS C : le joueur a pris toutes les ressources
            C: [ { speaker: _TUTO_JF, air: 'neutre', line: 'Merci Monsieur.' },
                 { speaker: _TUTO_JF, air: 'neutre', html: _TUTO_HTML_S10.C } ],
        };
        // Section 10, après la première entrée dévoilée : selon le nombre
        // d'entrées carnet débloquées sur la carte (1, 2 ou 3).
        const _TUTO_LIGNE_MINIATURE = { speaker: _TUTO_JF, air: 'neutre', line: 'Lorsque tu auras fini de considérer ce qu’elle a réussi à se remémorer, tu pourras la retrouver via sa miniature.' };
        const _TUTO_LIGNES_LECTURE = {
            A: [ { speaker: _TUTO_JF, air: 'confus', line: 'Wouah ! Elle a une histoire si intéressante. Je te laisse le temps de lire tranquillement.' }, _TUTO_LIGNE_MINIATURE ],
            B: [ { speaker: _TUTO_JF, air: 'confus', line: 'Wouah ! Elle a une histoire si intéressante, continue. Je te laisse le temps de lire tranquillement.' }, _TUTO_LIGNE_MINIATURE ],
            C: [ { speaker: _TUTO_JF, air: 'confus', line: 'Wouah ! Elle a une histoire si intéressante, nous pouvons découvrir encore 2 entrées. Je te laisse le temps de lire tranquillement.' }, _TUTO_LIGNE_MINIATURE ],
        };
        // Section 11
        const _TUTO_LIGNES_S11A = [
            { speaker: _TUTO_JF, air: 'suppliant', line: 'Allez s’il te plaît, prenons quelques secondes pour la regarder.' },
        ];
        // TODO (document) : « [emoji de la feuille de route à définir] » après
        // « la Mission ? » — à insérer quand l'emoji sera choisi.
        const _TUTO_HTML_S11B = 'Aujourd’hui le ' + vnMot('qg', 'QG') + ' nous a donné rendez-vous devant le Parvis de la Cathédrale St-Jean et ce n’est pas pour rien ! Tu te souviens de la Mission ?';
        const _TUTO_LIGNES_S11B = [
            { speaker: _TUTO_JF, air: 'inquisiteur', line: 'Je suis tellement émue d’avoir partagé ça avec toi, mais on doit se reprendre !' },
            { speaker: _TUTO_JF, air: 'inquisiteur', html: _TUTO_HTML_S11B },
        ];

        // ── Moteur ─────────────────────────────────────────────────────────
        // Le tutoriel des sections du document est-il en cours ?
        function _tutoActif() { return !_obDone && _tutoSection >= 1; }
        // Tunnel guidé = sections 1 à 11 (décision de David, 18/10) : aucun
        // dialogue extérieur au tutoriel tant qu'il dure. Il s'achève au retour
        // sur la mappe après la section 11 (_tutoVersSection12).
        function _tutoTunnelActif() { return _tutoActif() && !(_tutoEtat && _tutoEtat.s11 === 'fini'); }

        // Section n atteinte : journalisée une fois, dans l'ordre. Faux si déjà
        // atteinte (ou dépassée) : les fonctions de section restent rejouables
        // telles quelles à la reprise d'une partie.
        // sansJournal : l'événement est journalisé ailleurs (section 17 :
        // jouerArriveeExplorium le fait elle-même).
        // Version du découpage du tutoriel, jointe à chaque événement tuto_step.
        // À AUGMENTER dès que les sections changent de sens (ajout, retrait,
        // renumérotation), avec un nouveau bloc de titres dans
        // tableau-de-bord/tutoriel-sections.jsonc : le tableau de bord ne mélange
        // alors jamais deux tutoriels différents sous un même numéro.
        const TUTO_VERSION = 1;
        function _tutoAtteindre(n, sansJournal) {
            if (_obDone || n <= _tutoSection) return false;
            _tutoSection = n;
            if (!sansJournal && typeof journalLog === 'function') { try { journalLog('tuto_step', { section: n, tuto: TUTO_VERSION }); } catch (e) {} }
            try { saveProgress(); } catch (e) {}
            _tutoDemarrerTick();
            return true;
        }
        function _tutoSauver() { try { saveProgress(); } catch (e) {} }

        // Dit des répliques dans l'écran donné (cf. _obSay : elles attendent que
        // le joueur y soit), une seule fois. La réplique n'est comptée « dite »
        // qu'une fois lue jusqu'au bout : un rechargement pendant qu'elle est à
        // l'écran la rejoue. Déjà dite : cb est appelé tout de suite.
        function _tutoDire(cle, ecran, lignes, cb) {
            const k = 'tuto_' + cle;
            if (_obGuideVu[k]) { if (cb) cb(); return; }
            if (_tutoEnCours[k]) return;
            _tutoEnCours[k] = true;
            _obSay(ecran, _versionRepliques(lignes), () => {
                delete _tutoEnCours[k];
                _obGuideVu[k] = true;
                _tutoSauver();
                if (cb) cb();
            });
        }

        function _tutoDemarrerTick() {
            if (!_tutoTimer && _tutoActif()) _tutoTimer = setInterval(_tutoTick, 250);
        }
        // Arrêt complet (tutoriel passé) : boucle, mode guidé, pulsations, marges.
        function _tutoArreter() {
            if (_tutoTimer) { clearInterval(_tutoTimer); _tutoTimer = null; }
            guideFocusFin();
            _tutoPulsesFin();
            try { _obExitHint(false); } catch (e) {}
        }
        function _tutoPulser(sel) {
            const el = document.querySelector(sel);
            if (!el || _tutoPulses.has(el)) return;
            _tutoPulses.add(el);
            uiPulser(el, { garder: true });
        }
        function _tutoPulsesFin() {
            _tutoPulses.forEach(el => uiArreterPulse(el));
            _tutoPulses.clear();
        }

        // Carte des clefs à l'écran (fiche ouverte), sinon on l'ouvre.
        function _tutoOuvrirCarteTuto() {
            const cd = document.getElementById('cardDetailView');
            if (cd && cd.classList.contains('show') && selectedCard && selectedCard.id === OB_TUTORIAL_CARD.id) return;
            openCardDetail(getCardById(OB_TUTORIAL_CARD.id) || OB_TUTORIAL_CARD);
        }

        // POI de l'autre carte, visible à partir de la section 4 (sinon null).
        // Lot 2.1 (playtest, décision de David du 16/10) : plus d'« autre carte »
        // pendant le tutoriel. Aucune nébuleuse hors étape avant la section 12 ;
        // les autres arrivent avec le terrain (_tuto12Terrain).
        function _tutoAutrePoi() {
            return null;
        }
        function _tutoMajMappe() {
            try { updatePOIVisibility(); } catch (e) {}
            if (typeof _capUpdate === 'function') { try { _capUpdate(); } catch (e) {} }
        }

        // ── Sections ───────────────────────────────────────────────────────
        // 1 — Le repère sur la mappe (appelée 1,2 s après la cinématique,
        // cf. _obSpawnTutorialMarker). La barre du bas est déjà grisée sauf
        // Collection et Sac (état initial de uiReveler).
        function _tutoSection1() {
            if (_obDone || _obCollectTriggered) return;
            _tutoAtteindre(1);
            _tutoDire('s1', 'map', _TUTO_LIGNES_S1);
        }

        // 3 — Carte recueillie : la réplique (bouton « Consulter »), puis la
        // poussière vole de la main de la jeune fille au compteur, qu'elle
        // révèle ; à la fin de l'animation, la carte s'ouvre (section 4).
        // Bloqueur plein écran, sans voile visible (cf. ritualClose, section 3).
        function _tutoBloquerTout() { guideFocus([], { opacite: 0, toutBloquer: true }); }
        function _tutoSection3() {
            if (_obDone) return;
            _tutoBloquerTout();
            _tutoAtteindre(3);
            _tutoDemarrerTick();
            if (_tutoEtat.don) { _tutoSection4(); return; }
            _tutoDire('s3', 'map', _TUTO_LIGNES_S3, () => {
                if (_tutoEtat.don) return;
                // VN fermé (sinon le compteur resterait sous son voile). Point de
                // départ : la main de la jeune fille, estimée sur son dernier
                // portrait affiché. TODO : recaler sur la main de clara_poussiere.png.
                const r = _vnDernierBust;
                const depuis = r ? { x: r.left + r.width * 0.62, y: r.top + r.height * 0.7 } : null;
                // B8 (19/10) : le don est noté AVANT l'animation, qui crédite aussitôt :
                // une app tuée pendant le vol de la poussière ne la reverse plus.
                _tutoEtat.don = true;
                animerGainPoussiere(depuis, TUTO_DON_POUSSIERE, () => {
                    _tutoSection4();
                });
                _tutoSauver();   // crédit (synchrone) et don enregistrés ensemble
            });
        }

        // Lot 3.1 (playtest) : dans les tunnels des sections 4 à 6, seules les
        // zones de lecture de la fiche restent claires ; onglets (Carte, Skins,
        // Général), carnet et « Donner de la poussière », s'ils ne sont pas
        // l'action attendue, passent sous le voile.
        // Pas les réserves (poussière, orbes) : sur la ligne des boutons, _gfFusion
        // les fondrait avec la jauge en un bloc qui recouvre les deux boutons et
        // inverserait l'assombrissement (parcours 1-13 du 16/10).
        const _TUTO_FICHE_LECTURE = ['#cardInfoPanel .card-level-row', '#cardInfoPanel .card-exp-bar',
            '#cardEnergyRow'];
        // Retour de David (16/10) : sur l'écran carte, toute la colonne blanche reste
        // claire, sauf les onglets (Carte, Skins, Général). Le carnet reste dans
        // l'ombre (masque) jusqu'à ce que la jeune fille le mentionne (section 6) ;
        // le bouton de poussière y passe alors à son tour.
        const _TUTO_FICHE_COLONNE = ['#cardInfoPanel .card-vtab-content'];

        // 4 — Première ouverture de la carte. La mappe ne montre plus rien
        // (plus d'« autre carte » depuis le lot 2.1 ; poussière, orbe et
        // échoppe n'arrivent qu'en section 8).
        function _tutoSection4() {
            if (_obDone) return;
            _tutoAtteindre(4);
            _tutoMajMappe();
            _tutoOuvrirCarteTuto();
            // Pas de voile pendant la réplique (David, 24/10) : il s'ajoutait au
            // tamisage du dialogue et la carte disparaissait. Bloqueur invisible ;
            // le tunnel sur la poussière arrive avec la section 5.
            _tutoBloquerTout();
            _tutoDire('s4', 'carddetail', _TUTO_LIGNES_S4, _tutoSection5);
        }

        // 5 — Première attribution de poussière : seule l'interface de niveau
        // reste claire, seul le bouton « Donner de la poussière » est cliquable
        // et pulse, jusqu'à la première entrée carnet (seuil franchi, 4 doses
        // de 20 sur les 250 d'une carte rare : seuils à 62 / 125 / 187).
        function _tutoSection5() {
            if (_obDone || _tutoSection > 5) return;
            _tutoAtteindre(5);
            _tutoOuvrirCarteTuto();
            guideFocus(['#addExpBtn'], { visibles: _TUTO_FICHE_COLONNE });
        }

        // 6 — Première page inscrite : seul le bouton du carnet reste cliquable.
        function _tutoSection6() {
            if (_obDone || _tutoSection > 6) return;
            _tutoAtteindre(6);
            _tutoOuvrirCarteTuto();
            // Deux actions possibles (David, 16/10) : le carnet (suggéré, il pulse)
            // et le don de poussière, qui reste actif.
            guideFocus(['#journalTabBtn', '#addExpBtn'], { visibles: _TUTO_FICHE_COLONNE, pulse: ['#journalTabBtn'] });
            // Le carnet apparaît (et pulse, cf. guideFocus) quand la jeune fille l'a mentionné.
            _tutoDire('s6', 'carddetail', _TUTO_LIGNES_S6, () => uiReveler('carnet'));
        }

        // 7 — Présentation du carnet, à sa toute première ouverture : l'entrée à
        // dévoiler pulse. Son toucher sans encre (cf. _tutoRevelationInterceptee)
        // amène la seconde réplique et le seul bouton de la mappe, en haut à gauche.
        function _tutoSection7() {
            if (_obDone || _tutoSection > 7) return;
            _tutoAtteindre(7);
            if (!_tutoEtat.s7) { _tutoEtat.s7 = 'entree'; _tutoSauver(); }
            if (_tutoEtat.s7 === 'entree') {
                // L'entrée ne pulse qu'une fois la réplique finie.
                const entree = _tutoPremiereEntree;
                guideFocus(entree, { pulse: false });
                _tutoDire('s7a', 'journal', _TUTO_LIGNES_S7A, () => {
                    if (_tutoSection === 7 && _tutoEtat.s7 === 'entree') guideFocus(entree);
                });
            } else {
                guideFocus(['#journalScreen .journal-screen-back']);
                _tutoDire('s7b', 'journal', _TUTO_LIGNES_S7B);
            }
        }
        // Appelée par revealJournalEntry : vrai si le tutoriel prend la main.
        function _tutoRevelationInterceptee(cardId, entry) {
            if (!_tutoActif() || _tutoSection !== 7 || _tutoEtat.s7 !== 'entree') return false;
            if (cardId !== OB_TUTORIAL_CARD.id || !entry) return false;
            const t = entry._type || 'text';
            const k = t === 'visual' ? 'pellicules' : t === 'audio' ? 'cassettes' : 'encre';
            if ((bagInv[k] || 0) > 0) return false;   // il a de quoi : la révélation suit son cours
            _tutoEtat.s7 = 'echoppe';
            _tutoSauver();
            _tutoSection7();
            return true;
        }

        // 8 — De retour sur la mappe : deux points de poussière, une orbe et
        // l'échoppe, autour du joueur (cf. _obSpawnTutorialResources).
        function _tutoSection8() {
            if (_obDone || _tutoSection > 8) return;
            _tutoAtteindre(8);
            guideFocusFin();
            if (!_tutoEtat.ressources) { _tutoEtat.ressources = true; _tutoSauver(); }
            _obSpawnTutorialResources();
            // 19/10 : la jeune fille vient d'enjoindre d'y aller : l'échoppe pulse.
            _tutoPulserEchoppe(0);
        }
        function _tutoPulserEchoppe(essais) {
            if (_tutoEtat.echoppeRetiree || _echoppeTutoPrise) return;
            const m = (typeof bazarMarkers !== 'undefined') && bazarMarkers.find(x => x.bazar && x.bazar.id === 'bazar_tuto');
            const el = m && (m.inner || (m.el && (m.el.firstElementChild || m.el)));
            if (!el) { if (essais < 20) setTimeout(() => _tutoPulserEchoppe(essais + 1), 500); return; }
            uiPulser(el, { garder: true });
            // Pulsation éteinte dès que l'échoppe est ouverte (console ou marqueur).
            const veille = setInterval(() => {
                const ecran = document.getElementById('bazarScreen');
                if ((ecran && ecran.style.pointerEvents === 'all') || _echoppeTutoPrise || _tutoEtat.echoppeRetiree || _obDone) {
                    uiArreterPulse(el); clearInterval(veille);
                }
            }, 400);
        }

        // 10 — Sortie de l'échoppe du tutoriel : cas A/B/C (echoppeTutoPrise),
        // puis guidage mappe → collection → fiche → carnet (_tuto10Cibles).
        function _tutoSection10() {
            if (_obDone || _tutoSection < 8 || _tutoSection > 10) return;
            _tutoAtteindre(10);
            if (!_tutoEtat.cas10) {
                const prise = echoppeTutoPrise();
                _tutoEtat.cas10 = prise === 'tout' ? 'C' : prise === 'partiel' ? 'B' : 'A';
            }
            if (!_tutoEtat.s10) _tutoEtat.s10 = 'dialogue';
            _tutoSauver();
            if (_tutoEtat.s10 !== 'dialogue' && _tutoEtat.s10 !== 'sac' && _tutoEtat.s10 !== 'guide') return;
            _tutoDire('s10', 'map', _TUTO_LIGNES_S10[_tutoEtat.cas10], () => {
                _echoppeTutoRetirer();   // lot 2.2 : son office est rempli
                if (_tutoEtat.s10 === 'guide') { _tuto10VersCollection(); return; }
                // 19/10 : le Sac éclot, tunnel vers le sac ; à sa sortie, la Collection
                // éclot à son tour, puis son tunnel (cf. _tuto10TickSac).
                if (_tutoEtat.s10 === 'dialogue') { _tutoEtat.s10 = 'sac'; _tutoSauver(); }
                uiReveler('sac', { apres: () => {
                    if (_tutoEtat.s10 === 'sac' && !_gf) guideFocus(_tuto10SacCibles, { visibles: _tuto10SacVisibles, pulse: _tuto10SacPulse });
                } });
            });
        }
        // Tunnel du sac : bouton Sac, puis son retour (le contenu reste lisible).
        function _tuto10SacOuvert() {
            const b = document.getElementById('bagScreen');
            return !!(b && b.classList.contains('show'));
        }
        // Sac ouvert : tout le sac reste touchable (onglets, ressources), seul le
        // retour pulse (David, 19/10).
        function _tuto10SacCibles() { return _tuto10SacOuvert() ? ['#bagScreen'] : ['#btnBag']; }
        function _tuto10SacVisibles() { return _tuto10SacOuvert() ? ['#bagScreen'] : null; }
        function _tuto10SacPulse() { return _tuto10SacOuvert() ? ['#bagScreen .bag-hdr-back'] : ['#btnBag']; }
        function _tuto10TickSac(ecran) {
            const e = _tutoEtat;
            const ouvert = _tuto10SacOuvert();
            if (ouvert && !e.sacOuvert) { e.sacOuvert = true; _tutoSauver(); }
            if (!ouvert && e.sacOuvert) { if (ecran === 'map') _tuto10VersCollection(); return; }
            if (!_gf && uiEstRevele('sac')) guideFocus(_tuto10SacCibles, { visibles: _tuto10SacVisibles, pulse: _tuto10SacPulse });
        }
        let _tuto10CollEnCours = false;
        function _tuto10VersCollection() {
            if (_tuto10CollEnCours) return;
            _tuto10CollEnCours = true;
            guideFocusFin();
            // 19/10 : seconde partie du dialogue (l'encre), puis la Collection éclot.
            _tutoDire('s10_encre', 'map', _TUTO_LIGNES_S10_ENCRE, () => {
                uiReveler('collection', { apres: () => {
                    _tuto10CollEnCours = false;
                    if (_tutoEtat.s10 === 'sac') { _tutoEtat.s10 = 'guide'; _tutoSauver(); }
                    if (_tutoEtat.s10 === 'guide') guideFocus(_tuto10Cibles);
                } });
            });
        }
        // Cibles du guidage de la section 10, selon l'écran ouvert.
        function _tuto10Cibles() {
            switch (_obCurrentScreen()) {
                case 'map':         return ['#btnCollections'];
                case 'collections': return ['.alb-card.alb-collected[onclick*="\'' + OB_TUTORIAL_CARD.id + '\'"]'];
                case 'carddetail':  return ['#journalTabBtn'];
                case 'journal':     return _tutoPremiereEntree();
            }
            return [];
        }
        // Lot 1.2 (David, 18/10) : au début du tutoriel (sections 7 et 10), seule
        // la première entrée à dévoiler est éclairée et pulse, même si d'autres
        // sont débloquées : celles-ci restent dans l'ombre avec le reste. Après le
        // premier dévoilement, toutes les restantes pulsent (_tutoPulserEntrees).
        function _tutoPremiereEntree() {
            return [document.querySelector('#journalScreen .scrap-available')];
        }
        // Première entrée dévoilée : la lecture, selon le nombre d'entrées
        // débloquées sur la carte (1 → A, 2 → B, 3 → C).
        function _tutoLecture() {
            guideFocusFin();
            if (!_tutoEtat.casLecture) {
                const n = (cardJournalEntries[OB_TUTORIAL_CARD.id] || []).length;
                _tutoEtat.casLecture = n >= 3 ? 'C' : n === 2 ? 'B' : 'A';
            }
            _tutoEtat.s10 = 'lecture';
            _tutoSauver();
            _tutoDire('s10_lecture', 'journal', _TUTO_LIGNES_LECTURE[_tutoEtat.casLecture], () => {
                _tutoEtat.s10 = 'lu';
                if (!_tutoEtat.s11) _tutoEtat.s11 = 'attente';
                _tutoSauver();
                // « …tu pourras la retrouver via sa miniature » : le bouton de
                // retour à la carte (la miniature) pulse dès la bulle fermée.
                _tutoPulser('#journalScreenCardImage');
            });
        }

        // 11 — CAS A : il veut retourner à la mappe depuis le carnet. Refusé :
        // seule la miniature de la carte reste accessible.
        function _tutoSection11A() {
            _tutoAtteindre(11);
            _tutoEtat.s11 = 'miniature';
            _tutoSauver();
            _tutoPulsesFin();
            guideFocus(['#journalScreenCardImage']);
            _tutoDire('s11a', 'journal', _TUTO_LIGNES_S11A);
        }
        // 11 — CAS B : il revient à la carte par sa miniature. Ensuite, le
        // chemin de la mappe pulse : marges latérales de la fiche, bouton de
        // la mappe du carnet, retour de la Collection (_tutoMontrerRetour).
        function _tutoSection11B() {
            _tutoAtteindre(11);
            guideFocusFin();
            _tutoPulsesFin();
            _tutoEtat.s11 = 'mission';
            _tutoSauver();
            _tutoDire('s11b', 'carddetail', _TUTO_LIGNES_S11B, () => {
                _tutoEtat.s11 = 'retour';
                _tutoSauver();
            });
        }
        function _tutoMontrerRetour(ecran) {
            try { _obExitHint(ecran === 'carddetail'); } catch (e) {}
            if (ecran === 'journal')     _tutoPulser('#journalScreen .journal-screen-back');
            if (ecran === 'collections') _tutoPulser('#collectionsPanel .alb-back');
        }
        // Retour sur la mappe après la section 11 : passage de relais.
        function _tutoVersSection12() {
            if (_tutoEtat.s11 === 'fini') return;
            _tutoEtat.s11 = 'fini';
            _tutoSauver();
            try { _obExitHint(false); } catch (e) {}
            _tutoPulsesFin();
            _tutoSection12();
        }

