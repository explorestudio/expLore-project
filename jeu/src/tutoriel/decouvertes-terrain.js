        // ════════════════════════════════════════════════════════════════
        // DÉCOUVERTES DE TERRAIN — la jeune fille n'explique un objet que le
        // jour où le joueur le touche pour la première fois.
        //
        // Le tutoriel se contente de NOMMER ces choses (cf. _obGuideFinish) :
        // panoramas, points d'information, parchemins, quartiers. Les expliquer
        // toutes d'affilée pendant l'adieu, c'était livrer quatre modes d'emploi
        // pour des objets que le joueur n'avait pas encore vus — il les avait
        // oubliés avant d'en croiser un. Chacune attend donc sa rencontre.
        //
        // Passe par _obDiscover : jamais gaté par _obDone (un panorama trouvé
        // trois semaines après le tutoriel mérite encore son explication) et
        // persisté (il ne la reverra pas à la quatrième photo).
        // ════════════════════════════════════════════════════════════════

        // Test Bellecour, sections 19 à 21 : répliques du document de dialogues
        // (mot pour mot), icône de l'objet insérée devant son nom. Les gabarits
        // HTML sont des constantes : la même chaîne sert de clé à la traduction
        // (cf. _OB_DECOUVERTES_EN, plus bas avec l'arrivée dans l'Explorium).

        // ── Mots-clés des répliques (règle de David, 14/10) ────────────────
        // Tout élément du jeu que le joueur manipule ensuite est mis en forme
        // quand une réplique le nomme : sa COULEUR à chaque mention ; son ICÔNE
        // à la première mention (ordre du tutoriel), et partout où le document
        // de dialogues écrit déjà l'emoji (📖 🖋️ 🎞️ 📼 🔮). Exception demandée :
        // la poussière a aussi son icône à « poussière mémorielle » (section 4).
        // Le texte des répliques n'est jamais touché : seulement la mise en forme.
        //  icone : asset du jeu, <img> en ligne (révélée par l'écriture progressive) ;
        //  emoji : le signe que le jeu emploie déjà pour l'objet (sac, carnet).
        // QG, Explorium et sac n'ont d'icône que dessinée en SVG dans la barre du
        // bas : couleur seule, reprise de ce dessin. Pas de mise en forme pour
        // « carte » (le jeu entier : partout, souvent au sens de la mappe) ni pour
        // « feuille de route » (emoji encore à choisir, cf. TODO de la section 11).
        const VN_MOTS_CLES = CONTENU.VN_MOTS_CLES;
        // Html d'un mot-clé : mot + [icône], dans la couleur de l'objet.
        // icone : vrai à la première mention (ou si le document porte l'emoji).
        function vnMot(cle, mot, icone) {
            const k = VN_MOTS_CLES[cle];
            if (!k) return mot;
            const ico = !icone ? '' : k.icone ? _vnIcone(k.icone) : (k.emoji ? ' ' + k.emoji : '');
            // L'icône suit le mot (« de l'encre 🖋️ », David 21/11) et reste collée
            // au dernier mot ; les mots précédents peuvent passer à la ligne.
            const j = mot.lastIndexOf(' ');
            const tete = ico ? (j < 0 ? '' : mot.slice(0, j + 1)) + '<span class="vn-mot-ico">' + (j < 0 ? mot : mot.slice(j + 1)) + ico + '</span>' : mot;
            return '<span class="vn-mot" style="color:' + k.couleur + '">' + tete + '</span>';
        }

        const _OB_HTML_PANORAMA = 'Vise un peu ce ' + vnMot('panorama', 'panorama', true)
            + '. J’aime prendre le temps parfois, de juste regarder autour de moi. Garder un bout de ce que je vis l’espace d’un instant. Essaie, toi aussi.';
        const _OB_HTML_PANNEAU = 'L’Organisation en a brièvement parlé lors de la dernière réunion des Sensibles Novices. Les '
            + vnMot('info', 'points d\'information', true)
            + ' sont des supports d’ancrage très liés au lieu où ils se trouvent. Ce serait trop long de t’expliquer maintenant mais sache que tu peux agir grâce à des ' + vnMot('parchemin', 'parchemins') + ' que tu récupères en chemin. Une fois assemblés, ils te livrent ce qu\'ils cachaient.';
        const _OB_HTML_PARCHEMIN = 'Oh un ' + vnMot('parchemin', 'parchemin', true)
            + '. J’en ai déjà accumulé quelques-uns. Pris isolément, ça ne sert pas à grand-chose. Vois ça comme une pièce de puzzle. Fais-lui une place dans ton ' + vnMot('sac', 'sac') + ', ça peut être important.';

        // Appelé depuis openViewfinder() — premier panorama cadré (section 19).
        function _obOnOpenViewfinder() {
            _obDiscover('panorama', () => [
                { speaker: nomClara(), air: 'enjoué', html: _OB_HTML_PANORAMA },
            ], 'viewfinderScreen');
        }

        // Appelé depuis openPanneauScreen() — premier point d'information ouvert (section 20).
        function _obOnOpenPanneau() {
            _obDiscover('panneau', () => [
                { speaker: nomClara(), air: 'neutre', html: _OB_HTML_PANNEAU },
            ], 'panneauScreen');
        }

        // Appelé depuis collectScroll() — premier parchemin ramassé (section 21).
        function _obOnCollectScroll() {
            _obDiscover('scroll', () => [
                { speaker: nomClara(), air: 'neutre', html: _OB_HTML_PARCHEMIN },
            ], 'map');
        }

        // Section 22 — jauge d'énergie d'une carte vide, la première fois.
        // Le document ne donne la marche à suivre que si le joueur porte une
        // orbe ; sans orbe, on garde la réplique existante (« Ou tu sors
        // chercher… »). L'orbe n'a pas d'icône dessinée en jeu : 🔮, comme au sac.
        const _OB_HTML_ORBE = 'Tu portes déjà une ' + vnMot('orbe', 'orbe mémorielle', true) + ', pose-la sur la carte : elle lui rend toute son énergie d\'un coup.';
        function _obLignesEnergie(avecOrbe) {
            const qui = nomClara();
            if (avecOrbe) _obDiscovered.orbe = true;   // l'orbe est présentée : _obVerifierOrbe se tait
            return [
                { speaker: qui, line: 'La carte s\'épuise. La mémoire a besoin de temps, attends quelques heures qu’elle se ravive d’elle-même' },
                avecOrbe
                    ? { speaker: qui, html: _OB_HTML_ORBE }
                    : { speaker: qui, line: 'Ou tu sors chercher de quoi la ranimer.' },
            ];
        }
        // Hors tutoriel guidé (le guide a son propre déclencheur, energy_empty).
        // Dite dans la fiche carte, où se trouve la jauge : le document indique
        // « MAPPE », mais la jauge ne se vide que fiche ouverte.
        function _obOnEnergieVide() {
            _obDiscover('energie', () => _obLignesEnergie((bagInv.orbes || 0) > 0), 'cardDetailView');
        }

        // Présentation de l'orbe au PREMIER moment où elle peut servir : fiche
        // d'une carte à énergie nulle ouverte ET une orbe dans le sac. La réplique
        // d'énergie vide la dit déjà si le joueur porte une orbe à cet instant ;
        // ici on rattrape tous les autres cas (orbe ramassée après coup, carte
        // hors guide pendant le tutoriel, chapitre plein au même geste…).
        // Premier passage à 1,5 s : la réplique d'énergie vide a priorité.
        let _obOrbeAttente = null;
        function _obVerifierOrbe() {
            // Lot 1.1 (playtest 2) : muette pendant le tunnel guidé, non consommée ;
            // elle retombe à la prochaine fiche vide ouverte avec une orbe.
            if (_obDiscovered.orbe || _obOrbeAttente || _tutoTunnelActif()) return;
            const tic = () => {
                _obOrbeAttente = null;
                if (_obDiscovered.orbe || !selectedCard || _tutoTunnelActif()) return;
                const fiche = document.getElementById('cardDetailView');
                if (!fiche || !fiche.classList.contains('show')) return;
                if ((bagInv.orbes || 0) <= 0 || getCardEnergyState(selectedCard.id).value > 0) return;
                const vn = document.getElementById('vnOverlay');
                if (vn && vn.classList.contains('show')) { _obOrbeAttente = setTimeout(tic, 400); return; }
                _obDiscovered.orbe = true;
                try { saveProgress(); } catch (e) {}
                vnShow([{ speaker: nomClara(), html: _OB_HTML_ORBE }], null);
                _orbeVerrouiller();   // pas d'orbe posée avant la fin de la réplique
            };
            _obOrbeAttente = setTimeout(tic, 1500);
        }

        // Appelé depuis openZoneDetail() — premier badge de quartier consulté.
        function _obOnOpenZoneDetail() {
            _obDiscover('zone', [
                { speaker: 'La jeune fille', html: 'Un <span style="color:#C89039;font-weight:600">quartier</span>. Chacun a ses présences, ses vues, ses histoires — et tu vois ici ce qu\'il t\'en reste à trouver.' },
                { speaker: 'La jeune fille', expr: 'evidence', line: 'Personne ne t\'oblige à en finir un avant d\'aller voir ailleurs. Mais c\'est agréable, de voir une part de ville se remplir.' },
            ], 'zoneDetailPanel');
        }

