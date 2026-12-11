        // ════════════════════════════════════════════════════════════════
        // POINT DE RACCORD — SECTIONS 12 À 18
        // ════════════════════════════════════════════════════════════════
        // _tutoSection12() est appelée quand le joueur revient sur la mappe
        // après la section 11 (« Quand : sortie de l'interface card »), puis à
        // chaque reprise de partie (_tutoEtat.s11 === 'fini') : idempotente.
        // _obDone reste à false jusqu'à la fin de la section 18 (_tutoTerminer).
        // ════════════════════════════════════════════════════════════════
        // TUTORIEL BELLECOUR — SECTIONS 12 À 18 (document de dialogues v0.83)
        // ════════════════════════════════════════════════════════════════
        // 12  retour sur la mappe : le terrain du périmètre s'ouvre (tous ses
        //     points d'intérêt, parcours « ville du livre » compris ; zones de
        //     quartier masquées), la jeune fille devient PNJ sur la mappe, se
        //     présente (cas A/B selon les ressources du tuto ramassées) ; journal
        //     de quête révélé, quête « Faire ses preuves » (3 nébuleuses, 0/3)
        // 13  réplique de la longue-vue, jumelles révélées (+ jauge du périmètre)
        // 14  première vue haute aux jumelles : hors du fil, dite dès qu'elle a
        //     lieu (le joueur peut ne jamais toucher les jumelles)
        // 15  3 nébuleuses de plus (4 cartes) : quête accomplie, QG dégrisé ; au
        //     QG, Odile, saisie du pseudo, quartiers du joueur qui pulsent
        // 16  première sortie du QG : menu avatar révélé, pseudo sous le bouton
        // 17  5e carte : Explorium révélé, arrivée (jouerArriveeExplorium)
        // 18  de retour sur la mappe : Clara, quête « Finaliser Lyon, ville du
        //     livre au XVIᵉ siècle » x/7, puis fin du tutoriel (_tutoTerminer)
        // Piloté par l'état (_tutoEtat.s12 … s18, sauvegardé) depuis _tutoTick
        // (cf. _tutoTick12) : _tutoSection12() n'est que le point d'entrée,
        // appelé au retour de la section 11 et à chaque reprise ; idempotent.
        // Les répliques passent par _tutoDire : une seule fois chacune.
        // Écarts arbitrés : voir le rapport du lot (section 14 hors du fil,
        // compteur de « Faire ses preuves » = cartes cristallisées depuis la
        // section 12, section 17 attendue après la sortie du QG).

        // Ressources du tutoriel (section 8) que Clara ramasse à la place du joueur (cas A).
        const TUTO_RESSOURCES_S8 = { poussiere: ['dust_tuto', 'dust_tuto2'], orbe: ['orb_tuto'] };
        const _TUTO_S12_DON = 'Tiens, je me suis permise de récupérer %1, tu es passé à côté !';
        const _TUTO_HTML_S18_VDL = 'Tu as réussi à voir “<i>Lyon, ville du livre au XVIᵉ siècle</i>” ou c’était autre chose ?';
        // Répliques à mots-clés (VN_MOTS_CLES : couleur, l'icône est déjà passée en 1).
        const _TUTO_HTML_S12_EQUIPE = 'Bon, tu es doué et moi j’ai les connaissances… Faisons équipe pour cette fois ! Nous devons cristalliser 3 ' + vnMot('nebuleuse', 'nébuleuses') + ' supplémentaires. Au fait, moi c’est Clara !';
        const _TUTO_HTML_S15_QG = "Assez parlé, c'est toi qui as trouvé toutes les " + vnMot('nebuleuse', 'nébuleuses') + " de toute façon ! Il faut que je te présente à ma personne préférée. Direction le " + vnMot('qg', 'QG') + " !";
        const _TUTO_HTML_S18_RETOUR = 'Ah, te revoilà. Tu étais dans l’' + vnMot('explorium', 'Explorium') + ' c’est ça ?';
        const _TUTO_HTML_S18_RETOUR3 = 'Enfin, j’ai pu apprendre qu’avec l’expérience, “UNE GRANDE EXPERIENCE”, on pouvait atteindre l’' + vnMot('explorium', 'Explorium') + ' sans…';
        const _TUTO_HTML_S18_RICARDO = 'Le Professeur Ricardo doit absolument entendre ça. Il est dans la salle à droite du hall du ' + vnMot('qg', 'QG') + '.';
        // Section 19 (David, 03/11) : Ricardo constate que le joueur entre dans
        // l'Explorium sans fauteuil ni objet du guéridon (jamais nommé), ce qui
        // justifie l'entrée libre, puis donne « (Re)faire ses preuves ».
        const _TUTO_HTML_S19_SANS_RIEN = 'Clara m’a tout raconté. Enfin, ce qu’elle en a compris. Tu es entré dans l’' + vnMot('explorium', 'Explorium') + '… sans rien ?';
        const _TUTO_HTML_S19_LIBRE = 'Soit. Tu n’as pas besoin de fauteuil. Entre dans l’' + vnMot('explorium', 'Explorium') + ' quand tu veux, d’où tu veux.';
        const _TUTO_HTML_S19_RECIT = 'Ce que tu as entrevu, c’est le début d’un récit : <i>Lyon, ville du livre au XVIᵉ siècle</i>. Il est éparpillé dans les ' + vnMot('nebuleuse', 'nébuleuses') + ' du quartier.';
        const _TUTO_HTML_S19_POUSSIERE = 'Cristallise-les, puis rends à leurs cartes leurs souvenirs avec la ' + vnMot('poussiere', 'poussière mémorielle', true) + '. Le récit se recomposera.';

        // Le joueur : « Toi », puis son pseudo (section 15).
        function _tutoToi() { return { speaker: nomJoueur(), line: '…' }; }

        // Section 12, partie 1 (cas A seulement) : la récupération.
        function _tutoLignesS12a() {
            const c = _tutoEtat.cas12 || {};
            const morceaux = [];
            // Mots-clés (VN_MOTS_CLES) sur le dernier mot, déjà traduit
            // (poussière/dust, orbe/orb) ; l'orbe est nommée ici pour la première fois.
            if ((c.poussiere || []).length) morceaux.push(T('de la poussière').replace(/\S+$/, m => vnMot('poussiere', m)));
            if ((c.orbe || []).length) morceaux.push(T('une orbe').replace(/\S+$/, m => vnMot('orbe', m, true)));
            const liste = morceaux.length === 2 ? TF('%1 et %2', morceaux[0], morceaux[1]) : (morceaux[0] || '');
            // Plus de « Toi : … » en ouverture au retour sur la mappe (David, 24/10).
            return [
                // Liste injectée : la ligne arrive déjà traduite, T() ne la retouche pas.
                { speaker: _TUTO_JF, air: 'satisfait', html: TF(_TUTO_S12_DON, liste) },
            ];
        }
        // Section 12, partie 2 : la feuille de mission, la méprise, la présentation.
        // À partir de « Au fait, moi c'est Clara ! », la locutrice s'affiche « Clara ».
        function _tutoLignesS12b() {
            const casA = !!_tutoEtat.casA12;
            return [].concat(
                casA ? [ { speaker: _TUTO_JF, air: 'choqué', line: 'Tiens, d’ailleurs… où est ta feuille de mission ?' } ]
                     : [ { speaker: _TUTO_JF, air: 'choqué', line: 'Où est ta feuille de mission ?' } ],
                [
                    _tutoToi(),
                    { speaker: _TUTO_JF, air: 'affolé', line: "Pourquoi tu me regardes comme ça ? Cette expression, mais… C'est de l'incompréhension ! Tu n'es pas de l'Organisation, c’est ça ?" },
                    { speaker: _TUTO_JF, air: 'se tape le front', line: 'Oh la boulette…' },
                    { speaker: 'Clara', air: 'résolu', html: _TUTO_HTML_S12_EQUIPE },
                    { speaker: 'Clara', air: 'neutre', line: 'Je te laisse ma feuille de route, j’ai déjà tout en tête, n’hésite pas à la consulter quand tu le souhaites.' },
                ]
            );
        }
        const _TUTO_LIGNES_S13 = [
            { speaker: 'Clara', air: 'exalté', line: 'Je ne sais pas toi, mais j’arrive à avoir une vision plus globale en prenant du recul, j’ai fait une carte du périmètre.' },
        ];
        const _TUTO_LIGNES_S14 = [
            { speaker: 'Clara', air: 'exalté', line: 'Ils ne mentaient pas, il y a tant à découvrir, t’as vu ça ?' },
            { speaker: 'Clara', air: 'joueur/de défi', line: 'Je te suis où que tu ailles, prêt à faire chauffer tes mollets ?' },
        ];
        const _TUTO_LIGNES_S15 = [
            { speaker: 'Clara', air: 'épuisé', line: 'Et de trois ! Pfiou, j’ai mal aux pieds mais on l’a fait !' },
            { speaker: 'Clara', air: 'réflexion', line: 'Je ne sais pas si toi aussi tu le sens, mais j\'ai l\'impression de "ressentir" la mémoire autour de nous.' },
            { speaker: 'Clara', air: 'enjoué', html: _TUTO_HTML_S15_QG },
        ];
        // Au QG : Odile (HUB_NPCS.odile, sans portrait). « Blblbl » = le pseudo.
        function _tutoLignesOdile1() {
            return [ { speaker: HUB_NPCS.odile.nom, air: 'surpris', line: 'Ah te voilà Clara ! Mais qui est avec toi ?' } ];
        }
        function _tutoLignesOdile2() {
            const odile = HUB_NPCS.odile.nom, p = _joueurPseudo;
            return [
                { speaker: 'Clara', air: 'souriant', line: p },
                { speaker: odile, air: 'suspicieux', line: 'Je connais pourtant tout le monde ici, mais vous je ne vous connais pas.' },
                { speaker: 'Clara', air: 'soulagé', line: TF("C'est vrai, %1 ne fait pas partie de l'Organisation mais regarde ce qu'il a réussi à cristalliser !", p) },
                { speaker: 'Clara', air: 'soulagé', line: 'Sans lui, ma journée ne serait pas encore finie.' },
                { speaker: odile, air: 'de réflexion', line: TF('Hmm, en effet, nous devrions pouvoir trouver une place à %1', p) },
                { speaker: odile, air: 'chaleureux', line: TF("Accompagne %1 dans ses quartiers sur la gauche, la porte juste en face de la tienne, je m'occupe de tout.", p) },
            ];
        }
        function _tutoLignesS18() {
            return [
                { speaker: 'Clara', air: 'inquiet', line: TF('Hey %1, reviens à toi. Hého !', nomJoueur()) },
                { speaker: 'Clara', air: 'doigt levé', html: _TUTO_HTML_S18_RETOUR },
                { speaker: 'Clara', air: 'doigt levé', line: 'Je ne comprends pas comment tu as fait sans “ça”. Le Professeur Ricardo nous avait dit…' },
                { speaker: 'Clara', air: 'doigt levé', html: _TUTO_HTML_S18_RETOUR3 },
                { speaker: 'Clara', line: 'Moi, j’arrive à peine à me projeter dedans avec…' },
                { speaker: 'Clara', air: 'questionné', html: _TUTO_HTML_S18_VDL },
                { speaker: 'Clara', air: 'choqué', line: 'Peu importe ! Ce que je veux dire c’est qu’il est préférable que tu puisses te projeter depuis un endroit sûr pour ne pas finir dans les pommes n’importe où !' },
                { speaker: 'Clara', air: 'choqué', line: 'Imagine si je n’avais pas été là.' },
                { speaker: 'Clara', air: 'enjoué', html: _TUTO_HTML_S18_RICARDO },
                { speaker: 'Clara', air: 'doigt levé', line: 'Et ne me refais plus jamais ça, j’ai eu peur !' },
            ];
        }
        function _tutoLignesS19() {
            const r = HUB_NPCS.scientifique.nom;
            return [
                { speaker: r, html: _TUTO_HTML_S19_SANS_RIEN },
                _tutoToi(),
                { speaker: r, line: 'Ces fauteuils, et ce qui est posé sur le guéridon : tout ça sert à entrer en transe. Ici, on s’y entraîne des mois avant d’y arriver une seule fois.' },
                { speaker: r, line: 'Tu l’as fait en pleine rue, sans fauteuil et sans rien. Du premier coup.' },
                { speaker: r, line: '… Je n’avais encore jamais vu ça.' },
                { speaker: r, html: _TUTO_HTML_S19_LIBRE },
                { speaker: r, line: 'Mais choisis ton moment. Arrête-toi, mets-toi à l’écart. Là-bas, ton corps reste dans la rue, sans toi.' },
                { speaker: r, html: _TUTO_HTML_S19_RECIT },
                { speaker: r, html: _TUTO_HTML_S19_POUSSIERE },
                { speaker: r, line: 'Et montre-moi que ce n’était pas un coup de chance.' },
            ];
        }

        // ── Quêtes du tutoriel ─────────────────────────────────────────────
        // Hors de GRAPPE_QUESTS (ni lieu à valider, ni étape de grappe) : comme
        // celles de la scène finale, renderQuestJournal et
        // updateQuestJournalBadge les ajoutent à la liste. État dans
        // _tutoEtat.quetes (sauvegardé avec la progression, remis à zéro avec
        // le tutoriel) : { id: { etat: 'active'|'completed', base? } }.
        //  preuves : cartes cristallisées depuis la section 12 (base = cartes
        //            possédées à ce moment), sur 3
        //  vdl     : étapes obtenues de la grappe « Lyon, ville du livre » — les
        //            panneaux allumés de sa verrière (compteur « x / 7 » de
        //            l'Explorium, cf. _verriereMajCompteur)
        const TUTO_QUETES = {
            preuves: { titre: 'Faire ses preuves', texte: 'Cristalliser 3 nébuleuses', max: 3 },
            // 19/10 : plus « Finaliser » la grappe, mais en rassembler les cartes.
            vdl:     { titre: '(Re)faire ses preuves', texteHtml: 'Rassembler les cartes de <i>Lyon, ville du livre au XVIᵉ siècle</i>', grappe: 'ville_du_livre' },
            // Section 18 → 19 (David, 03/11) : Clara envoie le joueur chez Ricardo.
            ricardo: { titre: 'Rencontrer le Professeur Ricardo', texte: 'Le rejoindre dans la salle de l’Explorium, au QG', max: 1 },
            // Démo (CONFIG.finDemo) : remplace « Faire ses preuves » à la clôture
            // (_demoCloture). Accomplie quand le joueur déclare avoir envoyé le formulaire.
            avis:    { titre: 'Tes avis, tes retours', texte: 'Donne-nous ton avis sur cette démo', formulaire: true },
        };
        const _TUTO_QUETES_ORDRE = ['avis', 'vdl', 'ricardo', 'preuves'];   // la plus récente en tête

        // Cartes possédées (hors éléments du monde de l'Explorium V2, qui
        // entrent aussi dans collectedCards).
        function _tutoCartesPossedees() {
            return collectedCards.filter(id => {
                if (typeof V2_NEW_ACTORS !== 'undefined' && V2_NEW_ACTORS[id]) return false;
                return id === OB_TUTORIAL_CARD.id || !!getCardById(id);
            });
        }
        function _tutoQuetes() { return (_tutoEtat && _tutoEtat.quetes) || {}; }
        function _tutoQueteProgres(id) {
            const q = _tutoQuetes()[id];
            if (id === 'preuves') {
                const base = (q && q.base) || [];
                const n = _tutoCartesPossedees().filter(c => !base.includes(c)).length;
                return { n: Math.min(n, TUTO_QUETES.preuves.max), max: TUTO_QUETES.preuves.max };
            }
            if (id === 'vdl') {
                // Cartes de la collection « ville_du_livre » (6 : Place Bellecour en est
                // sortie le 1er nov.), possédées / total
                const vues = new Set();
                const cartes = Object.values(COLLECTIONS).flatMap(c => c.cards)
                    .filter(c => !vues.has(c.id) && vues.add(c.id) && (c.collections || []).includes(TUTO_QUETES.vdl.grappe));
                return { n: cartes.filter(c => collectedCards.includes(c.id)).length, max: cartes.length };
            }
            if (id === 'ricardo') return { n: 0, max: 1 };
            return { n: 0, max: 0 };
        }
        function _tutoQuetesNb(enCours) {
            const q = _tutoQuetes();
            return Object.keys(q).filter(k => !enCours || q[k].etat !== 'completed').length;
        }
        function _tutoQueteDemarrer(id) {
            if (!_tutoEtat.quetes) _tutoEtat.quetes = {};
            if (_tutoEtat.quetes[id]) return false;
            _tutoEtat.quetes[id] = { etat: 'active' };
            if (id === 'preuves') _tutoEtat.quetes[id].base = _tutoCartesPossedees();
            if (typeof journalLog === 'function') { try { journalLog('quest_started', { quete_tuto: id }); } catch (e) {} }
            _tutoSauver();
            try { updateQuestJournalBadge(); } catch (e) {}
            return true;
        }
        function _tutoQueteAccomplir(id) {
            const q = _tutoQuetes()[id];
            if (!q || q.etat === 'completed') return false;
            q.etat = 'completed';
            if (typeof journalLog === 'function') { try { journalLog('quest_completed', { quete_tuto: id }); } catch (e) {} }
            _tutoSauver();
            try { updateQuestJournalBadge(); } catch (e) {}
            return true;
        }
        // Ajoute les quêtes du tutoriel en tête du journal (appelée par renderQuestJournal).
        function _tutoQuetesRendre(body, subtitle, nbGrappe, nbGrappeActives) {
            const n = _tutoQuetesNb();
            if (!n) return;
            subtitle.textContent = TF('%1 quête(s) — %2 en cours',
                nbGrappe + _finaleQuetesNb() + n, nbGrappeActives + _finaleQuetesNb(true) + _tutoQuetesNb(true));
            const premier = body.firstChild;
            _TUTO_QUETES_ORDRE.forEach(id => {
                const q = _tutoQuetes()[id], def = TUTO_QUETES[id];
                if (!q || !def) return;
                const fait = q.etat === 'completed';
                const p = _tutoQueteProgres(id);
                const g = def.grappe && GRAPPE_QUESTS[def.grappe];
                const el = document.createElement('div');
                el.className = 'qj-quest qj-quest--tuto';
                el.style.setProperty('--qj-color', g ? g.color : '#f0b8c8');
                if (fait) el.style.opacity = '0.72';
                el.innerHTML = '<div class="qj-quest-grappe"></div><div class="qj-quest-title"></div><div class="qj-quest-indice"></div>';
                el.querySelector('.qj-quest-grappe').textContent = g ? T(g.title) : T(nomClara());
                const titre = el.querySelector('.qj-quest-title');
                if (def.titreHtml) titre.innerHTML = T(def.titreHtml) + (fait ? ' ✓' : '');
                else titre.textContent = T(def.titre) + (fait ? ' ✓' : '');
                const prog = (fait ? p.max : p.n) + '/' + p.max;
                const indice = el.querySelector('.qj-quest-indice');
                if (def.texteHtml) indice.innerHTML = T(def.texteHtml) + ' ' + prog;
                else indice.textContent = def.texte ? T(def.texte) + ' ' + prog : prog;
                // Démo : quête du formulaire — pas de compteur, deux boutons.
                if (def.formulaire) {
                    indice.textContent = T(def.texte);
                    const actions = document.createElement('div');
                    actions.className = 'qj-quest-action';
                    const ouvrir = document.createElement('button');
                    ouvrir.className = 'qj-quest-btn' + (fait ? '' : ' primary');
                    ouvrir.textContent = T(fait ? 'Rouvrir le formulaire' : 'Donner mon avis');
                    ouvrir.onclick = ev => { ev.stopPropagation(); _demoShowEndScreen(); };
                    actions.appendChild(ouvrir);
                    if (!fait) {
                        const envoye = document.createElement('button');
                        envoye.className = 'qj-quest-btn';
                        envoye.textContent = T("C'est envoyé !");
                        envoye.onclick = ev => { ev.stopPropagation(); _demoAvisEnvoye(); };
                        actions.appendChild(envoye);
                    }
                    el.appendChild(actions);
                }
                body.insertBefore(el, premier);
            });
        }

        // ── Démo : clôture du tutoriel ─────────────────────────────────────
        // Après la réplique de la section 14 : « Faire ses preuves » laisse la
        // place à « Tes avis, tes retours », puis l'écran de fin s'ouvre, une
        // seule fois, formulaire déjà affiché. _tutoTick12 ne va plus au-delà
        // (_tutoEtat.demoFin) : ni QG, ni Explorium. Le jeu reste libre.
        // Le formulaire est cross-origin : la page ne peut pas savoir s'il a été
        // envoyé, c'est le joueur qui le déclare (« C'est envoyé ! »).
        // Formulaire : CONFIG.finDemo.formulaire (main/config/demo.jsonc).
        function _demoCloture() {
            const e = _tutoEtat;
            if (!e.demoFin) {
                e.demoFin = true;
                if (e.quetes) delete e.quetes.preuves;
                _tutoQueteDemarrer('avis');   // sauvegarde et pastille du journal
                showToast(T('📜 Nouvelle quête dans ton journal'), 3200);
            }
            try { renderQuestJournal(); } catch (err) {}
            if (!e.demoEcranVu) setTimeout(_demoShowEndScreen, 1400);
        }
        function _demoAvisEnvoye() {
            _tutoQueteAccomplir('avis');
            try { renderQuestJournal(); } catch (err) {}
            const ov = document.getElementById('demoEndScreen');
            if (ov) _demoFermerEndScreen();
        }
        function _demoFermerEndScreen() {
            const ov = document.getElementById('demoEndScreen');
            if (!ov) return;
            ov.style.opacity = '0';
            setTimeout(() => ov.remove(), 600);
            // Quête encore ouverte : le journal pulse pour qu'on y revienne.
            const q = _tutoQuetes().avis;
            if (q && q.etat !== 'completed') setTimeout(() => uiPulser('#hudQuestJournal'), 700);
        }
        function _demoShowEndScreen() {
            if (document.getElementById('demoEndScreen')) return;
            if (!_tutoEtat.demoEcranVu) { _tutoEtat.demoEcranVu = true; _tutoSauver(); }
            const ov = document.createElement('div');
            ov.id = 'demoEndScreen';
            ov.style.cssText = [
                'position:fixed', 'inset:0', 'z-index:100000',
                'background:radial-gradient(circle at 50% 40%, #1b1636 0%, #0a0814 100%)',
                'display:flex', 'text-align:center',
                'padding:calc(84px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom))',
                'overflow-y:auto', '-webkit-overflow-scrolling:touch',
                'opacity:0', 'transition:opacity 0.9s ease'
            ].join(';');
            // Socle des boutons : zone tactile confortable au pouce.
            const btn = 'display:flex;align-items:center;justify-content:center;width:100%;'
                      + 'box-sizing:border-box;min-height:48px;padding:13px 18px;border-radius:24px;'
                      + 'font-family:inherit;font-size:14px;font-weight:700;letter-spacing:0.4px;'
                      + 'cursor:pointer;text-decoration:none;';
            const lien = 'background:none;border:none;font-family:inherit;font-size:12.5px;'
                       + 'color:rgba(237,233,254,0.55);text-decoration:none;cursor:pointer;padding:6px 2px;min-height:44px;';
            const fait = (_tutoQuetes().avis || {}).etat === 'completed';
            // Pastilles du bandeau du haut : courtes, pour tenir à droite de la mappe.
            const pastille = 'display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:8px 14px;'
                           + 'border-radius:20px;background:rgba(237,233,254,0.06);border:1px solid rgba(237,233,254,0.26);'
                           + 'color:#EDE9FE;font-family:inherit;font-size:13px;font-weight:700;text-decoration:none;';
            ov.innerHTML =
                // Bandeau fixe : retour à la carte à gauche (l'icône « mappe » des autres
                // écrans, qui pulse), réseaux à droite.
                '<div style="position:fixed;top:0;left:0;right:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:10px;'
                    + 'padding:calc(14px + env(safe-area-inset-top)) 16px 12px;background:rgba(10,8,20,0.88);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);">' +
                    '<button id="demoEndFermer" style="display:flex;align-items:center;justify-content:center;flex:0 0 52px;width:52px;height:52px;'
                        + 'border-radius:50%;border:1px solid rgba(237,233,254,0.3);background:rgba(237,233,254,0.08);color:#EDE9FE;cursor:pointer;">'
                        + '<svg class="ico-mappe" width="26" height="26" aria-hidden="true"><use href="#icoMappe"/></svg></button>' +
                    '<div style="display:flex;gap:8px;">' +
                        '<a id="demoEndDiscord" href="https://discord.gg/hzbvYW69Ma" target="_blank" rel="noopener" style="' + pastille + '">Discord</a>' +
                        '<a id="demoEndInsta" href="https://www.instagram.com/explorestudiofr/" target="_blank" rel="noopener" style="' + pastille + '">Instagram</a>' +
                    '</div>' +
                '</div>' +
                '<div style="margin:auto;width:100%;max-width:560px;display:flex;flex-direction:column;align-items:center;gap:12px;padding:8px 0;">' +
                    '<div id="demoEndTitre" style="font-family:Georgia,\'Times New Roman\',serif;font-size:25px;line-height:1.25;color:#F5B841;font-weight:700;"></div>' +
                    '<div id="demoEndTexte" style="font-size:14.5px;line-height:1.55;color:#EDE9FE;opacity:0.82;max-width:420px;"></div>' +
                    '<div id="demoEndAppel" style="font-size:14px;font-weight:700;color:#EDE9FE;margin-top:4px;"></div>' +
                    '<div id="demoEndFormSlot" style="width:100%;border-radius:14px;overflow:hidden;border:1px solid rgba(245,184,65,0.22);background:#f3f1ea;"></div>' +
                    '<div style="width:100%;max-width:420px;display:flex;flex-direction:column;gap:10px;margin-top:4px;">' +
                        (fait ? '' : '<button id="demoEndEnvoye" style="' + btn + 'background:linear-gradient(135deg,#F5B841,#d99b2a);border:none;color:#1b1636;box-shadow:0 6px 22px rgba(245,184,65,0.26);"></button>') +
                    '</div>' +
                    '<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;justify-content:center;">' +
                        '<a id="demoEndPlus" href="https://explorestudio.github.io/expLore-project/" target="_blank" rel="noopener" style="' + lien + 'display:inline-flex;align-items:center;"></a>' +
                    '</div>' +
                '</div>';
            const txt = (id, s) => { const el = ov.querySelector('#' + id); if (el) el.textContent = T(s); };
            txt('demoEndTitre', "Bravo, tu as terminé l'aperçu.");
            txt('demoEndTexte', "Ceci n'est qu'un aperçu jouable, découvert assis. La vraie expérience se vit dehors, en marchant dans Lyon.");
            txt('demoEndAppel', 'Quelques minutes pour nous aider à faire grandir ExpLore :');
            txt('demoEndEnvoye', "C'est envoyé !");
            // Libellés complets en infobulle : la pastille ne garde que le nom du réseau.
            [['demoEndDiscord', 'Rejoindre le Discord'], ['demoEndInsta', 'Suivre sur Instagram']].forEach(([id, s]) => {
                const a = ov.querySelector('#' + id); a.title = T(s); a.setAttribute('aria-label', a.title);
            });
            txt('demoEndPlus', 'En savoir plus');
            const fermer = ov.querySelector('#demoEndFermer');
            fermer.title = T('Revenir à la carte');
            fermer.setAttribute('aria-label', fermer.title);
            // Le formulaire est affiché d'emblée : un toucher de moins avant de répondre.
            const fr = document.createElement('iframe');
            fr.src = CONFIG.finDemo.formulaire;
            fr.title = T("Formulaire d'avis sur la démo");
            fr.style.cssText = 'display:block;width:100%;height:70vh;min-height:420px;border:0;';
            ov.querySelector('#demoEndFormSlot').appendChild(fr);
            const envoye = ov.querySelector('#demoEndEnvoye');
            if (envoye) envoye.onclick = _demoAvisEnvoye;
            fermer.onclick = _demoFermerEndScreen;
            document.body.appendChild(ov);
            uiPulser(fermer, { garder: true });
            requestAnimationFrame(() => { ov.style.opacity = '1'; });
        }


        // ── Section 12 ─────────────────────────────────────────────────────
        // Point d'entrée (retour de la section 11, reprise de partie).
        function _tutoSection12() {
            if (_obDone) return;
            _tutoAtteindre(12);
            _tutoDemarrerTick();
            // Tous les points d'intérêt du périmètre : le parcours « Lyon, ville du
            // livre », naguère ouvert par le rendez-vous de Bellecour, en fait partie.
            if (!_villeDuLivreUnlocked) _villeDuLivreUnlocked = true;
            if (!_tutoEtat.clara) _tutoEtat.clara = true;   // Clara, PNJ mappée
            _tutoSauver();
            _tuto12Terrain(0);
            _claraPnjMaj();
            // Reprise : pastille du QG, pulsation de l'avatar (non sauvegardées)
            // B8 (19/10) : repris au milieu de la scène du QG (pseudo, suite d'Odile),
            // le joueur doit aussi savoir qu'il y retourne.
            if (_tutoEtat.s15 === 'qg' || _tutoEtat.s15 === 'pseudo' || _tutoEtat.s15 === 'odile2') _tutoQgNotif();
            if (_tutoEtat.s16 === 'avatar') setTimeout(() => uiPulser('#avatarBtn'), 900);
        }
        // Le terrain s'ouvre (cf. _obFieldOpen) : marqueurs rendus, puis ceux
        // hors du périmètre remasqués. Attend que la mappe et ses marqueurs existent.
        function _tuto12Terrain(essais) {
            if (typeof map === 'undefined' || !map || typeof poiMarkers === 'undefined' || !poiMarkers.length) {
                if (essais < 40) setTimeout(() => _tuto12Terrain(essais + 1), 500);
                return;
            }
            try { _obRestoreAllPOI(); } catch (e) { console.warn('[tuto 12] terrain', e); }
            try { updateInfoVisibility(); } catch (e) {}
            try { _perimetreFiltrerMarqueurs(); } catch (e) {}
            try { checkNearbyPOI(); } catch (e) {}
        }

        // Ressources de la section 8 laissées sur place (cas A) : relevé une fois.
        function _tuto12Cas() {
            if (_tutoEtat.cas12) return;
            const pasPrise = (ids, pts, pris) => ids.filter(id => pts.some(p => p.id === id) && !pris.includes(id));
            const c = {
                poussiere: pasPrise(TUTO_RESSOURCES_S8.poussiere, DUST_POINTS, collectedDustPoints),
                orbe:      pasPrise(TUTO_RESSOURCES_S8.orbe, ORB_POINTS, collectedOrbs),
            };
            _tutoEtat.cas12 = c;
            _tutoEtat.casA12 = c.poussiere.length + c.orbe.length > 0;
            _tutoEtat.s12 = _tutoEtat.casA12 ? 'p1' : 'p2';
            _tutoSauver();
        }

        // Cas A : Clara rend ce qu'elle a ramassé. L'orbe file au sac, la
        // poussière vole de sa main au compteur (animerGainPoussiere la crédite).
        let _tuto12DonEnCours = false;
        function _tuto12Don() {
            if (_tuto12DonEnCours) return;
            _tuto12DonEnCours = true;
            const c = _tutoEtat.cas12 || {};
            const orbes = (c.orbe || []).filter(id => !collectedOrbs.includes(id));
            orbes.forEach(id => {
                collectedOrbs.push(id);
                try { markPoiCollected(id, 'orbs'); } catch (e) {}
                bagInv.orbes = (bagInv.orbes || 0) + 1;
            });
            if (orbes.length) {
                try { updateOrbVisibility(); } catch (e) {}
                showToast(T('🔮 +1 Orbe de mémoire !'));
            }
            const poussiere = (c.poussiere || []).filter(id => !collectedDustPoints.includes(id));
            const qte = poussiere.reduce((s, id) => s + ((DUST_POINTS.find(d => d.id === id) || {}).amount || TUTO_POUSSIERE_POINT), 0);
            const fin = () => {
                _tuto12DonEnCours = false;
                _tutoEtat.s12 = 'p2';
                _tutoSauver();
            };
            if (!qte) { fin(); return; }
            poussiere.forEach(id => {
                collectedDustPoints.push(id);
                try { markPoiCollected(id, 'dust'); } catch (e) {}
            });
            try { updateDustVisibility(); } catch (e) {}
            const r = _vnDernierBust;
            const depuis = r ? { x: r.left + r.width * 0.62, y: r.top + r.height * 0.7 } : null;
            animerGainPoussiere(depuis, qte, fin);
        }

        // Fin de la présentation : Clara nommée, journal de quête révélé avec
        // sa pastille et sa pulsation, quête « Faire ses preuves ».
        function _tuto12Fin() {
            _claraPresentee = true;
            _tutoEtat.s12 = 'fini';
            _tutoQueteDemarrer('preuves');
            uiReveler('journal_quetes', { pulse: true });
            try { updateQuestJournalBadge(); } catch (e) {}
            _claraPnjMaj();
            _tutoSauver();
            _tuto12FinT = Date.now();
        }
        // A3 : cibles du tunnel de la feuille de route, selon qu'elle est ouverte.
        function _tuto12FeuilleOuverte() {
            const p = document.getElementById('questJournalPanel');
            return !!(p && p.classList.contains('show'));
        }
        function _tuto12Cibles() {
            return _tuto12FeuilleOuverte() ? ['#questJournalPanel .qj-close'] : ['#hudQuestJournal'];
        }
        function _tuto12Visibles() {
            return _tuto12FeuilleOuverte() ? ['#questJournalPanel .qj-card'] : null;
        }
        let _tuto12FinT = 0;   // la section 13 laisse voir la pastille un instant
        let _tutoFeuilleFermeeT = 0;   // fermeture de la feuille de route (cf. closeQuestJournal)

        // ── Section 13 ─────────────────────────────────────────────────────
        function _tutoSection13() {
            _tutoAtteindre(13);
            _tutoDire('s13', 'map', _TUTO_LIGNES_S13, () => {
                _tutoEtat.s13 = 'fini';
                _tutoSauver();
                uiReveler('jumelles', { pulse: true });
                try { jaugePerimetreMaj(); } catch (e) {}
            });
        }

        // ── Section 14 (hors du fil) ───────────────────────────────────────
        // Première vue haute aux jumelles, à n'importe quel moment du tutoriel
        // après leur apparition. Journalisée à ce moment-là (tuto_step 14).
        // Premier dézoom (cf. toggleMapView) : vol lent, puis Clara parle après un
        // temps, pour que le joueur voie la vue. Mémoire de session.
        const DUREE_PREMIER_DEZOOM = 2400;
        const DELAI_CLARA_DEZOOM = 1500;
        let _tutoDezoomPret = 0;
        function _tutoSection14() {
            const e = _tutoEtat;
            // A3 : fin du tunnel — périmètre et POI apparaissent sous la vue haute
            guideFocusFin();
            if (!e.terrain) { e.terrain = true; _tutoSauver(); _tuto12Terrain(0); }
            if (!e.s14) {
                e.s14 = 'dite';
                if (!_tutoAtteindre(14) && typeof journalLog === 'function') {
                    try { journalLog('tuto_step', { section: 14, tuto: TUTO_VERSION }); } catch (err) {}
                }
                _tutoSauver();
            }
            _tutoDire('s14', 'map', _TUTO_LIGNES_S14, () => { e.s14 = 'fini'; _tutoSauver(); if (CONFIG.finDemo) _demoCloture(); });
        }

        // ── Section 15 ─────────────────────────────────────────────────────
        function _tutoSection15() {
            _tutoAtteindre(15);
            _tutoQueteAccomplir('preuves');
            if (!_tutoEtat.s15) { _tutoEtat.s15 = 'dialogue'; _tutoSauver(); }
            if (_tutoEtat.s15 !== 'dialogue') return;
            _tutoDire('s15', 'map', _TUTO_LIGNES_S15, () => {
                _tutoEtat.s15 = 'qg';
                _tutoSauver();
                uiReveler('qg', { pulse: true });
                _tutoQgNotif();
            });
        }
        // Pastille de notification du QG (masquée à l'ouverture, cf. _hubOnOpenQG).
        function _tutoQgNotif() {
            const dot = document.getElementById('hubNotifDot');
            const qg = document.getElementById('studioScreen');
            if (dot && !(qg && qg.classList.contains('show'))) dot.style.display = 'block';
        }
        function _tutoQgOuvert() {
            const qg = document.getElementById('studioScreen');
            return !!(qg && qg.classList.contains('show'));
        }
        // Au QG : Odile, la console du pseudo, la suite du dialogue, puis le
        // joueur est libre (Clara et les autres PNJ répondent, cf. hubTalkTo).
        let _tutoPseudoEnCours = false;
        function _tutoQgScene() {
            const e = _tutoEtat;
            if (_tutoPseudoEnCours) return;
            try { _hubRefreshDoor(); _hubInitNpcs(); } catch (err) {}   // Clara dans le hall
            if (e.s15 === 'qg') {
                if (_studioZone !== 1) { _studioZone = 1; _updateStudioZone(true); }
                _tutoDire('s15_odile', 'any', _tutoLignesOdile1(), () => { e.s15 = 'pseudo'; _tutoSauver(); });
                return;
            }
            if (e.s15 === 'pseudo') {
                if (_joueurPseudo) { e.s15 = 'odile2'; _tutoSauver(); return; }
                _tutoPseudoEnCours = true;
                pseudoConsoleOuvrir(p => {
                    _joueurPseudo = p;
                    e.s15 = 'odile2';
                    _tutoPseudoEnCours = false;
                    _tutoSauver();
                    _avatarPseudoMaj();
                });
                return;
            }
            if (e.s15 === 'odile2') {
                _tutoDire('s15_odile2', 'any', _tutoLignesOdile2(), () => {
                    e.s15 = 'libre';
                    _hubWelcomeSeen = true;   // l'accueil d'Odile est fait
                    _tutoSauver();
                    if (_studioZone !== 0) uiPulser('#studioNavLeft');   // « ses quartiers sur la gauche »
                });
            }
        }

        // ── Console de saisie du pseudo (section 15) ───────────────────────
        // 12 caractères au plus ; blancs de tête et de queue retirés, blancs
        // internes réduits, caractères de contrôle et chevrons écartés.
        const PSEUDO_MAX = 12;
        // David, 19/10 : pas d'emoji dans le pseudo, seulement des caractères
        // classiques (lettres accentuées comprises, chiffres, espace, ' - _ .).
        const _PSEUDO_INTERDIT = /[^\p{L}\p{N} '’\-_.]/gu;
        function _pseudoFiltrer(v) { return String(v || '').normalize('NFC').replace(_PSEUDO_INTERDIT, ''); }
        function _pseudoNettoyer(v) {
            const s = _pseudoFiltrer(v).replace(/\s+/g, ' ').trim();
            return Array.from(s).slice(0, PSEUDO_MAX).join('');
        }
        function _pseudoStyle() {
            if (document.getElementById('pseudoStyle')) return;
            const st = document.createElement('style');
            st.id = 'pseudoStyle';
            st.textContent = '#pseudoOverlay{position:fixed;inset:0;z-index:9800;display:flex;align-items:center;justify-content:center;'
                + 'background:rgba(6,3,18,0.62);padding:16px;}'
                + '#pseudoOverlay .pseudo-boite{width:100%;max-width:320px;background:linear-gradient(160deg,#1e1538,#130d26);'
                + 'border:1px solid rgba(167,139,250,0.55);border-radius:16px;padding:18px 16px 16px;box-shadow:0 10px 32px rgba(0,0,0,0.5);}'
                + '#pseudoOverlay label{display:block;color:#e9d5ff;font-size:15px;font-weight:700;margin-bottom:10px;}'
                + '#pseudoOverlay input{width:100%;box-sizing:border-box;font-size:18px;padding:10px 12px;border-radius:10px;'
                + 'border:1px solid rgba(167,139,250,0.6);background:rgba(255,255,255,0.08);color:#fff;outline:none;}'
                + '#pseudoOverlay .pseudo-aide{display:flex;justify-content:space-between;color:#a78bfa;font-size:12px;margin:6px 2px 14px;}'
                + '#pseudoOverlay button{width:100%;padding:11px;border:0;border-radius:10px;font-size:15px;font-weight:700;'
                + 'background:linear-gradient(135deg,#7C3AED,#4F46E5);color:#fff;cursor:pointer;}'
                + '#pseudoOverlay button:disabled{opacity:0.4;cursor:default;}'
                + '.hud-avatar-pseudo{position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:4px;'
                + 'max-width:110px;padding:1px 8px;border-radius:9px;background:rgba(15,12,28,0.82);color:#fff;'
                + 'font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;}';
            document.head.appendChild(st);
        }
        function pseudoConsoleOuvrir(onOk) {
            _pseudoStyle();
            if (document.getElementById('pseudoOverlay')) return;
            const ov = document.createElement('div');
            ov.id = 'pseudoOverlay';
            ov.innerHTML = '<div class="pseudo-boite"><label for="pseudoInput"></label>'
                + '<input id="pseudoInput" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done">'
                + '<div class="pseudo-aide"><span class="pseudo-max"></span><span class="pseudo-compte"></span></div>'
                + '<button type="button" id="pseudoValider"></button></div>';
            ov.querySelector('label').textContent = T('Ton pseudo');
            ov.querySelector('.pseudo-max').textContent = T('12 caractères maximum');
            const input = ov.querySelector('input'), btn = ov.querySelector('button'), compte = ov.querySelector('.pseudo-compte');
            input.maxLength = PSEUDO_MAX;
            btn.textContent = T('Valider');
            const maj = () => {
                const filtre = _pseudoFiltrer(input.value);
                if (filtre !== input.value) input.value = filtre;   // emoji refusé à la frappe
                const brut = Array.from(input.value);
                if (brut.length > PSEUDO_MAX) input.value = brut.slice(0, PSEUDO_MAX).join('');
                compte.textContent = Array.from(input.value).length + '/' + PSEUDO_MAX;
                btn.disabled = !_pseudoNettoyer(input.value);
            };
            const valider = () => {
                const p = _pseudoNettoyer(input.value);
                if (!p) return;
                ov.remove();
                onOk(p);
            };
            input.addEventListener('input', maj);
            input.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); valider(); } });
            btn.addEventListener('click', valider);
            document.body.appendChild(ov);
            maj();
            setTimeout(() => { try { input.focus(); } catch (e) {} }, 60);
        }
        // Pseudo affiché sous le bouton avatar (caché avec lui tant qu'il ne
        // l'est pas : il vit dans .hud-avatar-wrap).
        function _avatarPseudoMaj() {
            const btn = document.getElementById('avatarBtn');
            if (!btn) return;
            let el = document.getElementById('avatarPseudo');
            if (!_joueurPseudo && !el) return;
            _pseudoStyle();
            if (!el) {
                el = document.createElement('div');
                el.id = 'avatarPseudo';
                el.className = 'hud-avatar-pseudo';
                btn.insertAdjacentElement('afterend', el);
            }
            if (el.textContent !== _joueurPseudo) el.textContent = _joueurPseudo;
            el.style.display = _joueurPseudo ? '' : 'none';
        }

        // ── Section 16 ─────────────────────────────────────────────────────
        function _tutoSection16() {
            _tutoAtteindre(16);
            if (!_tutoEtat.s16) {
                _tutoEtat.s16 = 'avatar';
                _tutoSauver();
                uiReveler('avatar', { pulse: true });
            }
            _avatarPseudoMaj();
        }
        // Premier clic sur l'avatar après sa révélation : la ligne Progression pulse.
        document.addEventListener('click', (ev) => {
            if (!_tutoEtat || _tutoEtat.s16 !== 'avatar') return;
            if (!(ev.target && ev.target.closest && ev.target.closest('#avatarBtn'))) return;
            _tutoEtat.s16 = 'fait';
            _tutoSauver();
            setTimeout(() => uiPulser('.avatar-menu-item[onclick*="openProgressionScreen"]'), 80);
        }, true);

        // ── Section 17 ─────────────────────────────────────────────────────
        // L'Explorium s'ouvre (plus de porte à ouvrir au QG) et happe le joueur.
        let _tuto17EnCours = false;
        function _tutoSection17() {
            if (_tuto17EnCours) return;
            _tutoAtteindre(17, true);   // tuto_step 17 : journalisé par jouerArriveeExplorium
            if (_tutoEtat.s17 !== 'arrivee') { _tutoEtat.s17 = 'arrivee'; }
            _hubExploriumKey = true;
            _hubExploriumOpened = true;
            _hubPadlockPopPending = false;
            try { _hubRefreshLockUI(); _hubRefreshDoor(); } catch (e) {}
            uiReveler('explorium', { immediat: true });
            _tutoSauver();
            _tuto17EnCours = true;
            jouerArriveeExplorium(() => {
                _tuto17EnCours = false;
                _tutoEtat.s17 = 'fini';
                _tutoSauver();
            });
        }

        // ── Section 18 ─────────────────────────────────────────────────────
        function _tutoSection18() {
            _tutoAtteindre(18);
            _tutoDire('s18', 'map', _tutoLignesS18(), () => {
                // 19/10 : le bouton Explorium éclot au retour sur la mappe, une fois
                // la synthèse dite ; le tutoriel se clôt ensuite (_obDone révèle tout).
                // Le bouton Explorium attend la sortie du QG, après Ricardo (section 19).
                _tutoEtat.s18 = 'fini';
                _tutoQueteDemarrer('ricardo');
                try { updateQuestJournalBadge(); } catch (e) {}
                _tutoAtteindre(19);
                _tutoPulser('#btnStudio');
                _tutoQgNotif();
            });
        }

        // ── Section 19 (David, 03/11) ──────────────────────────────────────
        // Le bouton du QG pulse, puis la flèche de droite jusqu'à la salle de
        // l'Explorium (zone 2), où un « ! » flotte au-dessus de Ricardo. Lui
        // parler lance la scène (hubTalkTo → _tutoScene19) : « (Re)faire ses
        // preuves » est donnée. À la sortie du QG, le bouton Explorium éclot
        // dans la barre, puis le tutoriel se clôt.
        // _tutoEtat.s19 : (rien) → 'parle' (scène dite) → 'fini'.
        let _tuto19Bouton = false;
        function _tutoSection19() {
            const e = _tutoEtat;
            if (e.s19 === 'parle') {
                if (_tutoQgOuvert() || _tuto19Bouton) return;
                _tuto19Bouton = true;
                uiReveler('explorium_btn', { apres: () => {
                    e.s19 = 'fini';
                    _tutoSauver();
                    _tutoTerminer();
                } });
                return;
            }
            if (!_tutoQgOuvert()) { _tutoPulser('#btnStudio'); return; }
            if (_studioZone !== 2) { _tutoPulser('#studioNavRight'); return; }
            _tutoPulsesFin();
        }
        // Appelée quand le joueur parle à Ricardo ; true si la scène est prise en charge.
        function _tutoScene19() {
            if (!_tutoActif() || _tutoSection !== 19 || _tutoEtat.s19) return false;
            _tutoPulsesFin();
            _tutoDire('s19', 'any', _tutoLignesS19(), () => {
                _tutoEtat.s19 = 'parle';
                _tutoQueteAccomplir('ricardo');
                _tutoQueteDemarrer('vdl');
                _tutoSauver();
                try { updateQuestJournalBadge(); } catch (e) {}
                _hubMajAlerteRicardo();
            });
            return true;
        }

        // Fin du tutoriel (ce que faisait _obGuideOutro) : le terrain reste
        // ouvert, toute l'interface est révélée (uiEstRevele), le bouton
        // « Passer le tutoriel » disparaît.
        function _tutoTerminer() {
            if (_obDone) return;
            _obDone = true;
            _obAct2Done = true;
            _obAct3Done = true;
            _obSkipBtnShow(false);
            // Filet : la carte tutoriel est possédée, quel que soit le chemin suivi.
            if (!cardLevels[OB_TUTORIAL_CARD.id]) {
                cardLevels[OB_TUTORIAL_CARD.id] = { level: 0, experience: 0, dustSpent: 0, heartsDone: {0:[],1:[],2:[]} };
            }
            if (!collectedCards.includes(OB_TUTORIAL_CARD.id)) collectedCards.push(OB_TUTORIAL_CARD.id);
            // Les anciennes explications d'écran ne se rejoueront pas après coup.
            _obJournalSeen = true; _obJournalBackSeen = true; _obJournalSuppliesSaid = true;
            if (typeof _obScreenSeen === 'object') {
                ['collections', 'bag', 'journal', 'mindmap', 'carddetail'].forEach(k => { _obScreenSeen[k] = true; });
            }
            _tutoArreter();
            _obRestoreAllPOI();
            _uiAppliquer();
            saveProgress();
        }

        // ── Boucle des sections 12 à 18 (appelée par _tutoTick, VN fermé) ──
        function _tutoTick12(ecran) {
            const s = _tutoSection, e = _tutoEtat;
            // Démo : rien après la clôture (ni QG, ni Explorium). Reprise d'une partie
            // fermée avant l'écran de fin : il s'ouvre au retour sur la mappe.
            if (CONFIG.finDemo && e.demoFin) { if (!e.demoEcranVu && ecran === 'map') _demoShowEndScreen(); return; }
            if (ecran === 'map' && _obPendingSay) return;   // une réplique attend déjà
            // 12
            if (s === 12) {
                // A3 (David, 19/10) : tunnel — ouvrir la feuille de route (journal
                // de quête), la refermer ; le reste de l'écran est bloqué.
                if (e.s12 === 'fini' && (!e.feuilleVue || _tuto12FeuilleOuverte())) {
                    if (!_gf) guideFocus(_tuto12Cibles, { visibles: _tuto12Visibles });
                    return;
                }
                if (ecran !== 'map') return;
                if (!e.s12) _tuto12Cas();
                if (e.s12 === 'p1') { _tutoDire('s12a', 'map', _tutoLignesS12a(), () => { e.s12 = 'don'; _tutoSauver(); }); return; }
                if (e.s12 === 'don') { _tuto12Don(); return; }
                if (e.s12 === 'p2') { _tutoDire('s12b', 'map', _tutoLignesS12b(), _tuto12Fin); return; }
                // La section 13 attend un geste du joueur : avoir ouvert puis refermé
                // la feuille de route (journal de quête) qui pulse. Elle partait
                // seule 2,5 s après la 12, enchaînant deux dialogues sans action.
                if (e.s12 === 'fini' && e.feuilleVue && Date.now() - _tutoFeuilleFermeeT > 700) { guideFocusFin(); _tutoSection13(); }
                return;
            }
            // 14 : première vue haute, une fois les jumelles révélées
            if (s >= 13 && e.s13 === 'fini' && e.s14 !== 'fini' && ecran === 'map'
                && typeof _mapViewMode !== 'undefined' && _mapViewMode === 'far'
                && Date.now() >= _tutoDezoomPret) { _tutoSection14(); return; }
            // 13, puis la quête « Faire ses preuves »
            if (s === 13 || s === 14) {
                if (ecran !== 'map') return;
                if (e.s13 !== 'fini') { _tutoSection13(); return; }
                // A3 : tunnel, suite — les jumelles ; leur vue haute ouvre le terrain (14)
                if (!e.terrain && !e.s14) { if (!_gf) guideFocus(['#viewToggleBtn']); return; }
                if (_tutoQueteProgres('preuves').n >= TUTO_QUETES.preuves.max) _tutoSection15();
                return;
            }
            // 15 : sur la mappe, puis au QG
            if (s === 15) {
                if (e.s15 === 'dialogue') { if (ecran === 'map') _tutoSection15(); return; }
                if (_tutoQgOuvert()) { if (e.s15 !== 'libre') _tutoQgScene(); return; }
                if (e.s15 === 'libre' && ecran === 'map') _tutoSection16();
                return;
            }
            // 16 → 17 : la 5e carte, de retour sur la mappe
            if (s === 16) {
                if (ecran === 'map' && _tutoCartesPossedees().length >= 5) _tutoSection17();
                return;
            }
            // 17 → 18 : première fermeture de l'Explorium
            if (s === 17) {
                if (ecran !== 'map') return;
                if (e.s17 === 'fini') _tutoSection18();
                else if (!_tuto17EnCours) _tutoSection17();   // reprise : l'arrivée est rejouée
                return;
            }
            if (s === 18 && ecran === 'map') _tutoSection18();
            if (s === 19) _tutoSection19();
        }

        // ── Clara, PNJ sur la mappe (à partir de la section 12) ─────────────
        // Elle accompagne le joueur : son médaillon (expression neutre) le suit
        // à quelques mètres. Toucher Clara ouvre sa feuille de route (journal de
        // quête) une fois celle-ci donnée. Présence sauvegardée (_tutoEtat.clara).
        let _claraMarqueur = null;
        function _claraStyle() {
            if (document.getElementById('claraPnjStyle')) return;
            const st = document.createElement('style');
            st.id = 'claraPnjStyle';
            st.textContent = '.clara-pnj{display:flex;flex-direction:column;align-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent;}'
                + '.clara-pnj-corps{width:46px;height:46px;border-radius:50%;overflow:hidden;background:#3a2530;'
                + 'border:3px solid #f0b8c8;box-shadow:0 3px 10px rgba(0,0,0,0.35);}'
                + '.clara-pnj-corps img{width:150%;margin-left:-25%;margin-top:-6%;display:block;pointer-events:none;}'
                + '.clara-pnj-corps svg{width:100%;height:100%;display:block;}'
                + '.clara-pnj-nom{margin-top:3px;padding:1px 8px;border-radius:9px;background:rgba(15,12,28,0.85);'
                + 'color:#fff;font-size:11px;font-weight:700;white-space:nowrap;}';
            document.head.appendChild(st);
        }
        function _claraPnjCreer() {
            _claraStyle();
            const el = document.createElement('div');
            el.className = 'clara-pnj';
            el.innerHTML = '<div class="clara-pnj-corps"></div><div class="clara-pnj-nom"></div>';
            const img = document.createElement('img');
            img.alt = '';
            img.draggable = false;
            // Repli : silhouette, si l'expression neutre ne se charge pas.
            img.onerror = () => {
                el.querySelector('.clara-pnj-corps').innerHTML = '<svg viewBox="0 0 46 46" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
                    + '<circle cx="23" cy="17" r="8" fill="#f0b8c8"/><path d="M7 46c0-10 7-17 16-17s16 7 16 17z" fill="#f0b8c8"/></svg>';
            };
            img.src = VN_CLARA_EXPR.neutre || _VN_JEUNEFILLE_IMG;
            el.querySelector('.clara-pnj-corps').appendChild(img);
            el.addEventListener('click', ev => {
                ev.stopPropagation();
                if (document.getElementById('vnOverlay').classList.contains('show')) return;
                if (uiEstRevele('journal_quetes') && _tutoQuetesNb()) openQuestJournal();
            });
            _claraMarqueur = new maplibregl.Marker({ element: el, anchor: 'bottom' })
                .setLngLat([playerPos.lng, playerPos.lat]).addTo(map);
            try { _claraMarqueur.getElement().style.zIndex = '3'; } catch (e) {}
        }
        // À sa gauche et un peu en retrait à l'écran, ramenée à 14 m au plus.
        function _claraPnjMaj() {
            // Clara n'intervient pas sur la mappe : plus de médaillon (demande de
            // David, 14/10). Code gardé en sommeil ; retirer ce retour pour la remettre.
            if (_claraMarqueur) { try { _claraMarqueur.remove(); } catch (e) {} _claraMarqueur = null; }
            return;
            if (!_tutoEtat || !_tutoEtat.clara || !playerPos || typeof map === 'undefined' || !map
                || typeof maplibregl === 'undefined') return;
            if (!_claraMarqueur) { try { _claraPnjCreer(); } catch (e) { return; } }
            let ll = null;
            try {
                const c = map.project([playerPos.lng, playerPos.lat]);
                ll = map.unproject([c.x - 56, c.y - 22]);
            } catch (e) {}
            if (!ll) ll = { lat: playerPos.lat + 0.00008, lng: playerPos.lng - 0.00012 };
            const d = getDistance(playerPos.lat, playerPos.lng, ll.lat, ll.lng);
            const k = d > 14 ? 14 / d : 1;
            _claraMarqueur.setLngLat([playerPos.lng + (ll.lng - playerPos.lng) * k, playerPos.lat + (ll.lat - playerPos.lat) * k]);
            const el = _claraMarqueur.getElement();
            const nom = el.querySelector('.clara-pnj-nom');
            const txt = T(nomClara());
            if (nom && nom.textContent !== txt) nom.textContent = txt;
            // Vue de planification : à cette échelle, son médaillon couvrirait le joueur.
            const cacher = typeof _mapViewMode !== 'undefined' && _mapViewMode === 'far';
            if ((el.style.display === 'none') !== cacher) el.style.display = cacher ? 'none' : '';
        }

        // ── Vue de planification (section 14) ──────────────────────────────
        // Elle se referme d'elle-même quand un déplacement du joueur est capté
        // (15 m depuis l'entrée en vue haute, position filtrée) et qu'aucun
        // dialogue ni écran n'est ouvert. Vaut pour toute la partie.
        const PLANIF_DEPLACEMENT_M = 15;
        let _planifAncre = null;
        function _planifVerifier() {
            if (typeof _mapViewMode === 'undefined' || _mapViewMode !== 'far' || !playerPos) { _planifAncre = null; return; }
            if (!_planifAncre) { _planifAncre = { lat: playerPos.lat, lng: playerPos.lng }; return; }
            if (getDistance(_planifAncre.lat, _planifAncre.lng, playerPos.lat, playerPos.lng) < PLANIF_DEPLACEMENT_M) return;
            const vn = document.getElementById('vnOverlay');
            if ((vn && vn.classList.contains('show')) || _obPendingSay || _isAnyScreenOpen() || _viewTransition) return;
            _planifAncre = null;
            toggleMapView();
        }

        // Boucle lente (1 s), tutoriel fini ou non : Clara suit le joueur, pseudo
        // sous l'avatar, avancement de la quête « Finaliser… », vue planification.
        function _tutoCompagnonTick() {
            if (!_progressLoaded) return;
            try { _claraPnjMaj(); } catch (e) {}
            try { _avatarPseudoMaj(); } catch (e) {}
            try { _planifVerifier(); } catch (e) {}
            const q = _tutoQuetes().vdl;
            if (q && q.etat !== 'completed') {
                const p = _tutoQueteProgres('vdl');
                if (p.max && p.n >= p.max) _tutoQueteAccomplir('vdl');
            }
            // Tutoriel passé en pleine quête « Faire ses preuves » : la section 15
            // ne viendra plus la clore, elle se clôt à la 3e nébuleuse.
            const qp = _tutoQuetes().preuves;
            if (_obDone && qp && qp.etat !== 'completed'
                && _tutoQueteProgres('preuves').n >= TUTO_QUETES.preuves.max) _tutoQueteAccomplir('preuves');
        }
        setInterval(_tutoCompagnonTick, 1000);

        // ── Périmètre du test : marqueurs hors zone masqués (section 12) ───
        // « tous les points d'intérêt, mais SEULEMENT ceux qui sont dans le
        // périmètre ». Les POI de carte sont filtrés dans updatePOIVisibility ;
        // les autres marqueurs (ressources, panoramas, points d'information,
        // échoppes) le sont ici, après chaque mise à jour de leur visibilité.
        // Ressources du tutoriel exemptées (posées autour du joueur).
        function _perimetreFiltrerMarqueurs() {
            if (_perimetreLeve) return;
            const listes = [
                typeof dustMarkers !== 'undefined' ? dustMarkers : [], typeof echoMarkers !== 'undefined' ? echoMarkers : [],
                typeof orbMarkers !== 'undefined' ? orbMarkers : [], typeof scrollMarkers !== 'undefined' ? scrollMarkers : [],
                typeof lootMarkers !== 'undefined' ? lootMarkers : [], typeof infoMarkers !== 'undefined' ? infoMarkers : [],
                typeof panneauMarkers !== 'undefined' ? panneauMarkers : [], typeof bazarMarkers !== 'undefined' ? bazarMarkers : [],
                typeof carnetResourceMarkers !== 'undefined' ? carnetResourceMarkers : [],
            ];
            let masques = 0;
            listes.forEach(l => l.forEach(m => {
                const o = m.dust || m.echo || m.orb || m.scroll || m.loot || m.info || m.pan || m.bazar || m.pt;
                if (!o || !m.el || o.tuto || o.id === 'bazar_tuto' || typeof o.lat !== 'number') return;
                if (!dansPerimetreTest(o.lat, o.lng) && m.el.style.display !== 'none') { m.el.style.display = 'none'; m.el.dataset.horsPerimetre = '1'; masques++; }
            }));
            if (masques && typeof _capUpdate === 'function') { try { _capUpdate(); } catch (e) {} }
        }
        ['updateDustVisibility', 'updateEchoVisibility', 'updateOrbVisibility', 'updateScrollVisibility',
         'updateCarnetResourceVisibility', 'updateLootVisibility', 'updateInfoVisibility'].forEach(nom => {
            const f = window[nom];
            if (typeof f !== 'function') return;
            window[nom] = function () {
                const r = f.apply(this, arguments);
                try { _perimetreFiltrerMarqueurs(); } catch (e) {}
                return r;
            };
        });
        // Périmètre levé (fin du test, ou menu test) : les marqueurs qu'il masquait
        // réapparaissent, puis chaque visibilité est recalculée (déjà ramassés,
        // délais de réapparition…). Les POI de carte suivent updatePOIVisibility.
        function _perimetreRestaurerMarqueurs() {
            [typeof dustMarkers !== 'undefined' ? dustMarkers : [], typeof echoMarkers !== 'undefined' ? echoMarkers : [],
             typeof orbMarkers !== 'undefined' ? orbMarkers : [], typeof scrollMarkers !== 'undefined' ? scrollMarkers : [],
             typeof lootMarkers !== 'undefined' ? lootMarkers : [], typeof infoMarkers !== 'undefined' ? infoMarkers : [],
             typeof panneauMarkers !== 'undefined' ? panneauMarkers : [], typeof bazarMarkers !== 'undefined' ? bazarMarkers : [],
             typeof carnetResourceMarkers !== 'undefined' ? carnetResourceMarkers : []
            ].forEach(l => l.forEach(m => { if (m.el && m.el.dataset.horsPerimetre) { m.el.style.display = ''; delete m.el.dataset.horsPerimetre; } }));
            ['updatePOIVisibility', 'updateDustVisibility', 'updateOrbVisibility', 'updateScrollVisibility', 'updateCarnetResourceVisibility',
             'updateLootVisibility', 'updateInfoVisibility', 'checkNearbyPOI'].forEach(nom => { try { if (typeof window[nom] === 'function') window[nom](); } catch (e) {} });
            if (typeof _capUpdate === 'function') { try { _capUpdate(); } catch (e) {} }
        }
        // Panneaux et échoppes n'ont pas de fonction de visibilité commune : relevé périodique.
        setInterval(() => { if (_obFieldOpen()) { try { _perimetreFiltrerMarqueurs(); } catch (e) {} } }, 2000);

        // Boucle du tutoriel : suit l'écran ouvert et fait avancer les
        // sections qui dépendent d'un changement d'écran.
        function _tutoTick() {
            if (!_tutoActif()) {
                if (_tutoTimer) { clearInterval(_tutoTimer); _tutoTimer = null; }
                guideFocusFin();
                return;
            }
            const vn = document.getElementById('vnOverlay');
            if (vn && vn.classList.contains('show')) return;
            const ecran = _obCurrentScreen();
            const s = _tutoSection, e = _tutoEtat;
            _tutoPulserEntrees(ecran);
            // 7 : toute première ouverture du carnet
            if (s === 6 && ecran === 'journal') { _tutoSection7(); return; }
            // 8 : sorti du carnet par la mappe, de retour dehors
            if (s === 7 && e.s7 === 'echoppe' && ecran === 'map') { _tutoSection8(); return; }
            // 11, cas B : de retour sur la fiche (miniature), avant ou après le cas A
            if ((e.s11 === 'attente' || e.s11 === 'miniature') && ecran === 'carddetail') { _tutoSection11B(); return; }
            // 11 : chemin du retour, puis relais à la section 12
            if (s === 11 && e.s11 === 'retour') {
                _tutoMontrerRetour(ecran);
                if (ecran === 'map') _tutoVersSection12();
            }
            // 10 : tunnel du sac, avant celui de la Collection
            if (s === 10 && e.s10 === 'sac') _tuto10TickSac(ecran);
            // 12 à 18 : déroulé piloté par l'état (cf. _tutoTick12)
            if (s >= 12) _tutoTick12(ecran);
        }

        // Lot 1.2 (playtest 2) : une fois la lecture lancée (section 10), chaque
        // entrée débloquée et non dévoilée de la carte pulse, carnet ouvert et
        // hors mode guidé. Le carnet est réécrit à chaque dévoilement : on repose
        // la pulsation sur les entrées restantes à chaque passage de la boucle.
        function _tutoPulserEntrees(ecran) {
            // Lot 3 (A4) : pendant le tunnel seulement (sections 1 à 11)
            if (!_tutoTunnelActif()) return;
            if (ecran !== 'journal' || _gf) return;
            if (_tutoEtat.s10 !== 'lecture' && _tutoEtat.s10 !== 'lu') return;
            document.querySelectorAll('#journalScreen .scrap-available').forEach(el => {
                if (el.classList.contains('ui-pulse')) return;
                _tutoPulses.add(el);
                uiPulser(el, { garder: true });
            });
        }

        // Événements du jeu (appels gardés depuis showDustDialogue,
        // revealJournalEntry, collectDust, collectOrb, _echoppeALaSortie).
        function _tutoEvenement(ev, arg) {
            if (!_tutoActif()) return;
            switch (ev) {
                case 'entree_debloquee':   // section 6
                    if (arg === OB_TUTORIAL_CARD.id && _tutoSection === 5) _tutoSection6();
                    break;
                case 'orbe':               // section 9
                    if (_tutoSection === 8) _tutoAtteindre(9);
                    break;
                case 'echoppe_sortie':     // section 10
                    _tutoSection10();
                    break;
                case 'entree_revelee':     // section 10 : lecture
                    if (arg === OB_TUTORIAL_CARD.id && _tutoSection === 10 && _tutoEtat.s10 === 'guide') _tutoLecture();
                    break;
            }
        }

        // Section 11, cas A : depuis le carnet, le bouton de la mappe (en haut à
        // gauche) — et celui de l'Explorium, qui y ramène aussi — sont retenus
        // tant que le joueur n'est pas repassé par la carte. Capture : le clic
        // n'atteint pas leur onclick.
        document.addEventListener('click', (ev) => {
            if (!_tutoActif() || !(_tutoEtat.s11 === 'attente' || _tutoEtat.s11 === 'miniature')) return;
            const btn = ev.target && ev.target.closest && ev.target.closest('.journal-screen-back, .journal-screen-memorial-btn');
            if (!btn) return;
            ev.preventDefault();
            ev.stopPropagation();
            _tutoSection11A();
        }, true);

        // Reprise d'une partie en plein tutoriel (rechargement, changement de
        // langue) : le joueur se retrouve sur la mappe, écrans fermés. Chaque
        // section est rejouée depuis son point d'entrée ; les répliques déjà
        // lues ne se redisent pas (_tutoDire).
        function _tutoReprendre() {
            if (_obDone) return;
            // Ancien parcours guidé : jamais réactivé.
            if (typeof _obGuide === 'object') { _obGuide.active = false; _obGuide.step = null; _obGuide.outro = false; }
            _obSkipBtnShow(true);
            if (_tutoSection < 3) { _tutoSection3(); return; }
            _tutoDemarrerTick();
            // Marqueurs en mémoire seulement : reposés. Différé pour passer après
            // initBazarMarkers() (sinon l'échoppe est dupliquée).
            if (_tutoEtat.ressources) setTimeout(_obSpawnTutorialResources, 900);
            setTimeout(_tutoMajMappe, 900);
            const s = _tutoSection, e = _tutoEtat;
            if (s === 3)      _tutoSection3();
            else if (s === 4) _tutoSection4();
            else if (s === 5) _tutoSection5();
            else if (s === 6) _tutoSection6();
            else if (s === 7) {
                if (e.s7 === 'echoppe') setTimeout(_tutoSection8, 1000);   // déjà sur la mappe
                else { _tutoOuvrirCarteTuto(); setTimeout(() => { openJournalScreen(); _tutoSection7(); }, 400); }
            }
            else if (s === 10 && (e.s10 === 'dialogue' || e.s10 === 'sac' || e.s10 === 'guide')) setTimeout(_tutoSection10, 1000);
            else if (s >= 10 && e.s11 === 'fini') setTimeout(_tutoSection12, 1000);
            else if (s >= 10 && e.s11 === 'retour') { /* sur la mappe : _tutoTick passe le relais */ }
            else if (s >= 10) {
                // Lecture en cours ou retour à la carte pas encore fait : on le
                // ramène à la fiche, d'où part le cas B de la section 11.
                if (e.s10 === 'lecture') e.s10 = 'lu';
                if (e.s11 !== 'attente' && e.s11 !== 'miniature') e.s11 = 'attente';
                _tutoSauver();
                setTimeout(_tutoOuvrirCarteTuto, 600);
            }
        }

        // ── Traductions des nouvelles chaînes (sections 1 à 11) ──
        // Gabarits HTML : la clé est la chaîne exacte (cf. _vnRender → T(entry.html)).
        Object.assign(I18N_EN, {
            "Donner de la poussière": "Give dust",
            "Poussière insuffisante (%1/%2)": "Not enough dust (%1/%2)",
            [_TUTO_HTML_S1]: 'I’d never seen a ' + vnMot('nebuleuse', 'nebula', true) + ' like this! I wonder what we’ll find inside! A '
                + _tutoG('character') + ', a ' + _tutoG('place') + ' or an ' + _tutoG('object') + '?',
            "Allons nous en occuper ! Approchons-nous…": "Let’s take care of it! Let’s get closer…",
            "Tu ne trouves pas ça fascinant, toi, que plusieurs potentiels de mémoire puissent coexister à l’intérieur ?": "Don’t you find it fascinating, that several potentials of memory can coexist inside?",
            "Je suis trop émue… Je n’arriverai pas à me concentrer, je te laisse la cristalliser.": "I’m too moved… I won’t be able to concentrate, I’ll let you crystallise it.",
            [_TUTO_HTML_S3]: 'You got it! Please don’t put this card away just yet. I’ll give you my '
                + vnMot('poussiere', 'dust', true) + ' if you like, I can’t wait to find out what it has to tell us.',
            "Ce sont les Clés de la Ville ! Elles semblent vidées de toute substance.": "These are the Keys of the City! They seem drained of all substance.",
            [_TUTO_HTML_S4]: 'As Professor Ricardo used to say, “it wakes up if you linger on it a little. For a card to recover its memories, you have to give it '
                + vnMot('poussiere', 'memorial dust', true) + '”.',
            [_TUTO_HTML_S6]: 'It works! Let’s see what has emerged in the ' + vnMot('carnet', 'notebook', true) + '.',
            [_TUTO_HTML_S7A]: 'It’s fascinating! The ' + vnMot('carnet', 'notebook') + ' really reacts to the card waking up! I told you a little ' + vnMot('poussiere', 'dust') + ' would be enough, its story is starting to unfold, I’m so happy.',
            [_TUTO_HTML_S7A2]: 'Look, we need some ' + vnMot('encre', 'ink', true),
            "Tu n’en as pas ?": "You don’t have any?",
            [_TUTO_HTML_S7B]: 'They really insisted on it at ' + vnMot('qg', 'HQ') + ': ' + vnMot('encre', 'ink', true) + ', ' + vnMot('pellicule', 'film', true) + ' and ' + vnMot('cassette', 'tape', true)
                + '. You could do with a little ' + vnMot('poussiere', 'memorial dust') + ' yourself, too!',
            [_TUTO_HTML_S7B2]: 'Right, follow me, let’s stock up. Let’s find a ' + vnMot('echoppe', 'stall', true) + ', apparently there are some all over town.',
            "Je dois vraiment tout faire ! Merci Monsieur, cet énergumène ne semble pas être réveillé aujourd’hui.": "Do I really have to do everything! Thank you, Sir, this character doesn’t seem to be awake today.",
            [_TUTO_HTML_S10_ENCRE]: 'Right, now let’s go and give it its ' + vnMot('encre', 'ink', true) + '! I can’t wait to learn more about the card!',
            [_TUTO_HTML_S10.A]: 'You have to take everything when it’s offered, it won’t always be the case according to the Organisation. I’ll put it all in your ' + vnMot('sac', 'bag', true) + ', take a look!',
            "Il fallait tout prendre, je m’en suis chargée ! Merci Monsieur.": "You had to take everything, I took care of it! Thank you, Sir.",
            [_TUTO_HTML_S10.B]: 'These are rare resources, better to stock up, as the Organisation said. I’ll put the rest in your ' + vnMot('sac', 'bag', true) + ', take a look!',
            "Merci Monsieur.": "Thank you, Sir.",
            [_TUTO_HTML_S10.C]: 'You did well, the Organisation warned us to stock up. It’s all in your ' + vnMot('sac', 'bag', true) + ', have a look!',
            "Wouah ! Elle a une histoire si intéressante. Je te laisse le temps de lire tranquillement.": "Wow! It has such an interesting story. I’ll give you time to read in peace.",
            "Wouah ! Elle a une histoire si intéressante, continue. Je te laisse le temps de lire tranquillement.": "Wow! It has such an interesting story, keep going. I’ll give you time to read in peace.",
            "Wouah ! Elle a une histoire si intéressante, nous pouvons découvrir encore 2 entrées. Je te laisse le temps de lire tranquillement.": "Wow! It has such an interesting story, we can still discover 2 entries. I’ll give you time to read in peace.",
            "Lorsque tu auras fini de considérer ce qu’elle a réussi à se remémorer, tu pourras la retrouver via sa miniature.": "When you’ve finished taking in what it managed to remember, you can find it again through its thumbnail.",
            "Allez s’il te plaît, prenons quelques secondes pour la regarder.": "Come on, please, let’s take a few seconds to look at it.",
            "Je suis tellement émue d’avoir partagé ça avec toi, mais on doit se reprendre !": "I’m so moved to have shared that with you, but we have to pull ourselves together!",
            [_TUTO_HTML_S11B]: "Today " + vnMot('qg', 'HQ') + " gave us a meeting point in front of the Parvis of St-Jean Cathedral, and not for nothing! Do you remember the Mission?",
        });

        // ── Traductions des nouvelles chaînes (sections 12 à 18, Annexe B) ──
        // « Toi » → « You » est déjà dans la table. Gabarits à trous : clé = gabarit (TF).
        Object.assign(I18N_EN, {
            [_TUTO_S12_DON]: "Here, I took the liberty of picking up %1, you walked right past it!",
            "de la poussière": "some dust",
            "une orbe": "an orb",
            "%1 et %2": "%1 and %2",
            "🔮 +1 Orbe de mémoire !": "🔮 +1 Memory orb!",
            "Tiens, d’ailleurs… où est ta feuille de mission ?": "By the way..where’s your mission sheet?",
            "Où est ta feuille de mission ?": "Where’s your mission sheet?",
            "Pourquoi tu me regardes comme ça ? Cette expression, mais… C'est de l'incompréhension ! Tu n'es pas de l'Organisation, c’est ça ?": "Why are you looking at me like that? That expression, but… It’s incomprehension! You’re not from the Organisation, are you?",
            "Oh la boulette…": "Oops, what a blunder…",
            [_TUTO_HTML_S12_EQUIPE]: 'Well, you’re gifted and I have the knowledge… Let’s team up this time! We need to crystallise 3 more ' + vnMot('nebuleuse', 'nebulae') + '. By the way, I’m Clara!',
            "Je te laisse ma feuille de route, j’ai déjà tout en tête, n’hésite pas à la consulter quand tu le souhaites.": "I’ll leave you my roadmap, I already have it all in my head, feel free to check it whenever you like.",
            "Je ne sais pas toi, mais j’arrive à avoir une vision plus globale en prenant du recul, j’ai fait une carte du périmètre.": "I don’t know about you, but I get a more global view by stepping back, I made a map of the perimeter.",
            "Ils ne mentaient pas, il y a tant à découvrir, t’as vu ça ?": "They weren’t lying, there’s so much to discover, have you seen that?",
            "Je te suis où que tu ailles, prêt à faire chauffer tes mollets ?": "I'll follow you wherever you go. Ready to warm up your calves?",
            "Et de trois ! Pfiou, j’ai mal aux pieds mais on l’a fait !": "And that’s three! Phew, my feet hurt but we did it!",
            'Je ne sais pas si toi aussi tu le sens, mais j\'ai l\'impression de "ressentir" la mémoire autour de nous.': 'I don’t know if you feel it too, but I have the impression of "feeling" the memory around us.',
            [_TUTO_HTML_S15_QG]: 'Enough talk, you’re the one who found all the ' + vnMot('nebuleuse', 'nebulae') + ' anyway! I have to introduce you to my favourite person. Off to ' + vnMot('qg', 'HQ') + '!',
            "Ah te voilà Clara ! Mais qui est avec toi ?": "Ah, there you are Clara! But who’s with you?",
            "Je connais pourtant tout le monde ici, mais vous je ne vous connais pas.": "I know everyone here, and yet you, I don’t know you.",
            "C'est vrai, %1 ne fait pas partie de l'Organisation mais regarde ce qu'il a réussi à cristalliser !": "That’s true, %1 isn’t part of the Organisation, but look at what they managed to crystallise!",
            "Sans lui, ma journée ne serait pas encore finie.": "Without them, my day wouldn’t be over yet.",
            "Hmm, en effet, nous devrions pouvoir trouver une place à %1": "Hmm, indeed, we should be able to find a place for %1",
            "Accompagne %1 dans ses quartiers sur la gauche, la porte juste en face de la tienne, je m'occupe de tout.": "Take %1 to their quarters on the left, the door right across from yours, I’ll take care of everything.",
            "Hey %1, reviens à toi. Hého !": "Hey %1, snap out of it. Hello-o!",
            [_TUTO_HTML_S18_RETOUR]: 'Ah, there you are again. You were in the ' + vnMot('explorium', 'Explorium') + ', weren’t you?',
            "Je ne comprends pas comment tu as fait sans “ça”. Le Professeur Ricardo nous avait dit…": "I don’t understand how you did it without “that”. Professor Ricardo had told us…",
            [_TUTO_HTML_S18_RETOUR3]: 'Well, I learned that with experience, “A GREAT EXPERIENCE”, you could reach the ' + vnMot('explorium', 'Explorium') + ' without…',
            "Moi, j’arrive à peine à me projeter dedans avec…": "Me, I can barely project myself into it with…",
            [_TUTO_HTML_S18_VDL]: 'Did you manage to see “<i>Lyon, City of Books in the 16th century</i>” or was it something else?',
            "Peu importe ! Ce que je veux dire c’est qu’il est préférable que tu puisses te projeter depuis un endroit sûr pour ne pas finir dans les pommes n’importe où !": "Never mind! What I mean is that it’s better for you to project yourself from a safe place so you don’t pass out just anywhere!",
            "Imagine si je n’avais pas été là.": "Imagine if I hadn’t been there.",
            [_TUTO_HTML_S18_RICARDO]: 'Professor Ricardo absolutely has to hear this. He’s in the room to the right of the ' + vnMot('qg', 'HQ') + ' hall.',
            "Et ne me refais plus jamais ça, j’ai eu peur !": "And don’t ever do that to me again, I got scared!",
            // Section 19 : Ricardo
            [_TUTO_HTML_S19_SANS_RIEN]: 'Clara told me everything. Well, what she understood of it. You got into the ' + vnMot('explorium', 'Explorium') + '… with nothing?',
            "Ces fauteuils, et ce qui est posé sur le guéridon : tout ça sert à entrer en transe. Ici, on s’y entraîne des mois avant d’y arriver une seule fois.": "These armchairs, and what’s sitting on the side table: all of it is there to help you go into a trance. Here, people train for months before managing it even once.",
            "Tu l’as fait en pleine rue, sans fauteuil et sans rien. Du premier coup.": "You did it in the middle of the street, with no armchair, with nothing. On the first try.",
            "… Je n’avais encore jamais vu ça.": "… I had never seen that before.",
            [_TUTO_HTML_S19_LIBRE]: 'Very well. You don’t need an armchair. Enter the ' + vnMot('explorium', 'Explorium') + ' whenever you like, from wherever you like.',
            "Mais choisis ton moment. Arrête-toi, mets-toi à l’écart. Là-bas, ton corps reste dans la rue, sans toi.": "But choose your moment. Stop, step aside. While you’re in there, your body stays in the street, without you.",
            [_TUTO_HTML_S19_RECIT]: 'What you glimpsed is the beginning of a story: <i>Lyon, City of Books in the 16th century</i>. It’s scattered across the ' + vnMot('nebuleuse', 'nebulae') + ' of the neighbourhood.',
            [_TUTO_HTML_S19_POUSSIERE]: 'Crystallise them, then give their cards back their memories with ' + vnMot('poussiere', 'memorial dust', true) + '. The story will piece itself back together.',
            "Et montre-moi que ce n’était pas un coup de chance.": "And show me it wasn’t a stroke of luck.",
            // Quêtes du tutoriel
            "Faire ses preuves": "Prove yourself",
            "Cristalliser 3 nébuleuses": "Crystallise 3 nebulae",
            "(Re)faire ses preuves": "Prove yourself (again)",
            // Démo (CONFIG.finDemo) : quête de clôture, écran de fin ; encart du carnet OT
            "Tes avis, tes retours": "Your opinions, your feedback",
            "Donne-nous ton avis sur cette démo": "Tell us what you think of this demo",
            "Donner mon avis": "Give my feedback",
            "C'est envoyé !": "It's sent!",
            "📜 Nouvelle quête dans ton journal": "📜 New quest in your journal",
            "Bravo, tu as terminé l'aperçu.": "Well done, you've finished the preview.",
            "Ceci n'est qu'un aperçu jouable, découvert assis. La vraie expérience se vit dehors, en marchant dans Lyon.": "This is only a playable preview, discovered sitting down. The real experience happens outside, walking through Lyon.",
            "Quelques minutes pour nous aider à faire grandir ExpLore :": "A few minutes to help us grow ExpLore:",
            "Cette carte a été conçue avec l'Office du Tourisme, avant l'incident du 17 octobre 2026 qui a gravement endommagé le Pavillon. Nos pensées vont à ses équipes.": "This card was created with the Tourist Office, before the incident of 17 October 2026 that severely damaged the Pavilion. Our thoughts are with its teams.",
            "Note de l'équipe ExpLore": "A note from the ExpLore team",
            "Rejoindre le Discord": "Join the Discord",
            "Suivre sur Instagram": "Follow on Instagram",
            "En savoir plus": "Learn more",
            "Revenir à la carte": "Back to the map",
            "Formulaire d'avis sur la démo": "Demo feedback form",
            "Rencontrer le Professeur Ricardo": "Meet Professor Ricardo",
            "Le rejoindre dans la salle de l’Explorium, au QG": "Join him in the Explorium room, at HQ",
            [TUTO_QUETES.vdl.texteHtml]: 'Gather the cards of <i>Lyon, City of Books in the 16th century</i>',
            // Console du pseudo (« Valider » est déjà dans la table)
            "Ton pseudo": "Your username",
            "12 caractères maximum": "12 characters maximum",
            // Annexe B : Odile et Clara au QG
            "Ça y est, tu as fait le tour ? N’hésite pas à retourner parler à tout le monde quand tu le souhaites !": "So, have you looked around? Feel free to go back and talk to everyone whenever you like!",
        });

        // ── Highlight d'un élément avec trou dans l'overlay ──
        // Ring visuel uniquement — sans overlay bloquant ni clickZone
        function _obRingOnly(selector) {
            _obRemoveHighlight();
            const target = document.querySelector(selector);
            if (!target) return;
            const rect = target.getBoundingClientRect();
            const appRect = document.getElementById('mainApp').getBoundingClientRect();
            const pad = 8;
            const x = rect.left - appRect.left - pad;
            const y = rect.top  - appRect.top  - pad;
            const w = rect.width  + pad * 2;
            const h = rect.height + pad * 2;
            const ring = document.createElement('div');
            ring.id = 'obHighlightRing';
            ring.style.cssText = [
                'position:absolute',
                `left:${x}px`,`top:${y}px`,`width:${w}px`,`height:${h}px`,
                'border-radius:10px',
                'border:2px solid rgba(139,92,246,0.9)',
                'pointer-events:none','z-index:9002',
                'animation:obMarkerPulse 1.5s ease-in-out infinite'
            ].join(';');
            document.getElementById('mainApp').appendChild(ring);
        }

        function _obHighlight(selector, onClickTarget, domElement, onClickDom) {
            _obRemoveHighlight();
            // Accepte soit un sélecteur CSS, soit un élément DOM direct
            const target = domElement || (selector ? document.querySelector(selector) : null);
            const callback = onClickDom || onClickTarget;
            if (!target) { if (callback) callback(); return; }
            const rect    = target.getBoundingClientRect();
            const appRect = document.getElementById('mainApp').getBoundingClientRect();
            const pad = 8;
            const x = rect.left - appRect.left - pad;
            const y = rect.top  - appRect.top  - pad;
            const w = rect.width  + pad * 2;
            const h = rect.height + pad * 2;

            const overlay = document.createElement('div');
            overlay.id = 'obHighlightOverlay';
            overlay.style.cssText = 'position:absolute;inset:0;z-index:9000;pointer-events:all;cursor:default;';
            overlay.innerHTML = `<svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;" xmlns="http://www.w3.org/2000/svg">
                <defs><mask id="obMask">
                    <rect width="100%" height="100%" fill="white"/>
                    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="black"/>
                </mask></defs>
                <rect width="100%" height="100%" fill="rgba(0,0,0,0.65)" mask="url(#obMask)"/>
            </svg>`;

            // Zone transparente cliquable au-dessus de la cible — forward le clic
            const clickZone = document.createElement('div');
            clickZone.id = 'obClickZone';
            clickZone.style.cssText = [
                'position:absolute',
                `left:${x}px`, `top:${y}px`, `width:${w}px`, `height:${h}px`,
                'z-index:9001', 'cursor:pointer', 'border-radius:10px'
            ].join(';');
            clickZone.addEventListener('click', function _obOnce() {
                clickZone.removeEventListener('click', _obOnce);
                _obRemoveHighlight();
                // Forwarder le clic à la vraie cible
                target.click();
                if (callback) callback();
            });

            const ring = document.createElement('div');
            ring.id = 'obHighlightRing';
            ring.style.cssText = [
                'position:absolute',
                `left:${x}px`,`top:${y}px`,`width:${w}px`,`height:${h}px`,
                'border-radius:10px',
                'border:2px solid rgba(139,92,246,0.9)',
                'pointer-events:none','z-index:9002',
                'animation:obMarkerPulse 1.5s ease-in-out infinite'
            ].join(';');

            const app = document.getElementById('mainApp');
            app.appendChild(overlay);
            app.appendChild(clickZone);
            app.appendChild(ring);
        }

        function _obRemoveHighlight() {
            _obPulseClear();
            ['obHighlightOverlay','obHighlightRing','obClickZone'].forEach(id => {
                const el = document.getElementById(id); if (el) el.remove();
            });
            document.querySelectorAll('._obClickZone').forEach(el => el.remove());
        }

        // ── Moteur Visual Novel ──
        let _vnQueue  = [];
        let _vnIdx    = 0;
        let _vnOnDone = null;
        let _vnDernierBust = null;   // rect du portrait à la fermeture du dernier dialogue

        // body.vn-ouvert suit l'état de #vnOverlay, quel que soit le chemin qui
        // l'ouvre ou le ferme : il fige les pulsations de guidage (cf. CSS).
        (function () {
            const vn = document.getElementById('vnOverlay');
            if (!vn) return;
            const maj = () => document.body.classList.toggle('vn-ouvert', vn.classList.contains('show'));
            new MutationObserver(maj).observe(vn, { attributes: true, attributeFilter: ['class'] });
            maj();
        })();

        function vnShow(lines, onDone) {
            _vnQueue  = lines;
            _vnIdx    = 0;
            _vnOnDone = onDone || null;
            document.getElementById('vnOverlay').classList.add('show');
            document.getElementById('vnActionBtn').classList.remove('show');
            // Précharge les expressions de la séquence : pas de blanc au changement d'image.
            lines.forEach(l => { const sp = VN_SPEAKERS[l.speaker];
                const src = sp && ((sp.exprs && sp.exprs[_vnExprCle(l)]) || sp.img); if (src) new Image().src = src; });
            _vnRender();
        }

        // Expressions de la jeune fille (Clara), une image en pied par expression
        // (référencées par chemin, pas d'inline base64). Clé = champ `expr` d'une
        // réplique ; réplique sans `expr` (ou clé inconnue) → neutre.
        const _VN_CLARA_DIR = './main/img/visual%20novel/Clara/';
        const VN_CLARA_EXPR = {};
        [['neutre', 'image.webp'], ['admirative', 'admirative.webp'], ['enjouee', 'enjouée.webp'],
         ['evidence', 'évidence.webp'], ['excitee', 'excitée.webp'], ['interloquee', 'interloquée.webp'],
         ['prete', 'prête.webp'], ['salutation', 'salutation.webp'],
        ].forEach(([cle, fichier]) => { VN_CLARA_EXPR[cle] = _VN_CLARA_DIR + encodeURIComponent(fichier); });
        const _VN_JEUNEFILLE_IMG = VN_CLARA_EXPR.neutre;
        // Section 3 : la jeune fille tient de la poussière dans sa main.
        // TODO asset : image à produire par l'équipe (même gabarit que les autres
        // expressions, 1086×1448, fond transparent), à déposer sous ce chemin
        // (app/assets/, cf. brief, liste des assets), puis passer
        // CLARA_POUSSIERE_DISPO à true. Tant qu'il est à false, l'expression
        // 'poussiere' n'existe pas et la réplique retombe sur son `air`
        // (enthousiaste → prête) : aucune requête vers un fichier absent.
        const CLARA_POUSSIERE_IMG   = './assets/clara_poussiere.png';
        const CLARA_POUSSIERE_DISPO = false;
        if (CLARA_POUSSIERE_DISPO) VN_CLARA_EXPR.poussiere = CLARA_POUSSIERE_IMG;
        // Indications « [air …] » du document de dialogues → image. Une réplique
        // porte l'indication telle quelle (`air: 'enjoué'`) ; c'est ici, et
        // seulement ici, qu'on choisit l'image qui la rend. Choix faits sur ce
        // que montre chaque image, pas sur son nom de fichier.
        const VN_CLARA_AIRS = {
            'neutre': 'neutre', 'petit doigt en l’air': 'neutre', 'doigt levé': 'neutre',
            'fasciné': 'admirative', 'ému': 'admirative', 'suppliant': 'admirative',
            'enthousiaste': 'prete', 'exalté': 'prete', 'déterminé': 'prete',
            'résolu': 'prete', 'joueur/de défi': 'prete',
            'enjoué': 'salutation', 'souriant': 'salutation',
            'inquisiteur': 'enjouee', 'questionné': 'enjouee', 'réflexion': 'enjouee',
            'satisfait': 'evidence', 'soulagé': 'evidence', 'épuisé': 'evidence',
            'choqué': 'interloquee', 'affolé': 'interloquee', 'inquiet': 'interloquee',
            'surpris': 'interloquee', 'confus': 'interloquee', 'se tape le front': 'interloquee',
            'renfrogné': 'excitee',
        };

        // PNJ du QG (hub). Noms provisoires : c'est ici, et seulement ici, qu'on
        // les change — plaques, locuteurs et répliques en dérivent. Déclaré avant
        // VN_SPEAKERS, qui en a besoin au chargement du script.
        // Portraits en pied des PNJ (1086×1448, fond transparent, une seule
        // expression pour l'instant) : même gabarit que Clara, donc `full`.
        const _VN_PNJ_DIR = './main/img/visual%20novel/';
        const HUB_NPCS = {
            odile:  { nom: 'Mélanie', role: 'archiviste',  couleur: '#8B5CF6',   // Histoire
                      vn: { img: _VN_PNJ_DIR + 'Odile/Odile.webp', full: true,
                            color: '#a78bfa', bg: 'rgba(139,92,246,0.15)', border: 'rgba(139,92,246,0.5)' } },
            samir:  { nom: 'Samir',  role: 'naturaliste', couleur: '#10B981',   // Nature
                      vn: { img: _VN_PNJ_DIR + 'Samir/Samir.webp', full: true,
                            color: '#34d399', bg: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.5)' } },
            aurele: { nom: 'Aurèle', role: 'opérateur',   couleur: '#3B82F6',   // Science
                      vn: { img: _VN_PNJ_DIR + 'Aurel/Aurel.webp', full: true,
                            color: '#60a5fa', bg: 'rgba(59,130,246,0.15)', border: 'rgba(59,130,246,0.5)' } },
            // Sans supertype : la plaque porte « Professeur Ricardo » (renommé le
            // 18/10, ancien « Le scientifique ») ; l'accent reprend le bleu de l'Explorium.
            scientifique: { nom: 'Professeur Ricardo', role: '', couleur: '#38BDF8',
                      vn: { img: _VN_PNJ_DIR + 'Ricardo/Ricardo.webp', full: true,
                            color: '#7dd3fc', bg: 'rgba(56,189,248,0.15)', border: 'rgba(56,189,248,0.5)' } },
            // Présente au QG entre la remise de la clé et l'ouverture de la porte.
            // Même fiche de dialogue que dans VN_SPEAKERS (qui est réécrit depuis ici).
            jeune_fille: { nom: 'La jeune fille', role: '', couleur: '#f0b8c8',
                      vn: { img: _VN_JEUNEFILLE_IMG, exprs: VN_CLARA_EXPR, full: true,
                            color: '#f0b8c8', bg: 'rgba(240,184,200,0.15)', border: 'rgba(240,184,200,0.5)' } },
        };

        // Locuteurs du visual novel. Absent de la table : style neutre, sans buste.
        // Sans img : buste masqué. full : grand portrait à gauche (vn-bust--full).
        const VN_SPEAKERS = {
            'La jeune fille': { img: _VN_JEUNEFILLE_IMG, exprs: VN_CLARA_EXPR, full: true,
                                color: '#f0b8c8', bg: 'rgba(240,184,200,0.15)', border: 'rgba(240,184,200,0.5)' },
        };
        Object.values(HUB_NPCS).forEach(n => { VN_SPEAKERS[n.nom] = n.vn; });
        // La jeune fille s'affiche « Clara » une fois présentée (section 12) : même fiche.
        VN_SPEAKERS['Clara'] = VN_SPEAKERS['La jeune fille'];
        // Image d'une réplique : `expr` (clé d'image) prime, sinon `air` via VN_CLARA_AIRS.
        // Une `expr` sans image (asset pas encore livré, ex. 'poussiere') cède la place à l'`air`.
        function _vnExprCle(entry) {
            if (entry.expr && VN_CLARA_EXPR[entry.expr]) return entry.expr;
            return VN_CLARA_AIRS[entry.air] || entry.expr;
        }

        function _vnRender() {
            if (_vnIdx >= _vnQueue.length) {
                _vnFinishTyping();          // jamais laisser un timer tourner sur un overlay fermé
                // Dernière position du portrait, relevée avant fermeture : la
                // poussière de la section 3 part de la main de la jeune fille.
                try {
                    const _b = document.getElementById('vnBust');
                    _vnDernierBust = (_b && _b.style.display !== 'none') ? _b.getBoundingClientRect() : null;
                } catch (e) { _vnDernierBust = null; }
                document.getElementById('vnOverlay').classList.remove('show');
                if (_vnOnDone) _vnOnDone();
                return;
            }
            const entry       = _vnQueue[_vnIdx];
            const sp          = VN_SPEAKERS[entry.speaker] || null;
            const bustImg = document.getElementById('vnBust');
            const bustPh  = document.getElementById('vnBustPlaceholder');
            const bustImg2=document.getElementById('vnBust');
            const speakerEl=document.getElementById('vnSpeaker');
            const speakerBox=document.getElementById('vnSpeakerBox');
            const dialogBox=document.querySelector('.vn-dialogue-box');
            // Locuteur à expressions : l'image suit entry.expr (neutre par défaut).
            const bustSrc = (sp && sp.exprs) ? (sp.exprs[_vnExprCle(entry)] || sp.img) : (sp && sp.img);
            if(bustSrc){bustImg2.src=bustSrc;bustImg2.style.display='block';}
            else{bustImg2.style.display='none';}
            // Locuteur « full » (la jeune fille) : grand portrait à gauche, au-dessus de la boîte. Autres : buste rond.
            bustImg2.classList.toggle('vn-bust--full', !!(sp&&sp.full));
            const color=sp?sp.color:'rgba(255,255,255,0.7)';
            const colorBg=sp?sp.bg:'rgba(255,255,255,0.08)';
            const colorBorder=sp?sp.border:'rgba(255,255,255,0.2)';
            speakerEl.textContent=T(entry.speaker||'');speakerEl.style.color=color;
            if(speakerBox){speakerBox.style.background=colorBg;speakerBox.style.borderColor=colorBorder;}
            if(dialogBox){dialogBox.style.borderTopColor=colorBorder;}
            if(bustImg2.style.display==='block')bustImg2.style.borderColor=colorBorder;
            // entry.html (optionnel) : rendu riche pour colorer des mots-clés.
            // Sinon textContent comme avant (aucun impact sur les dialogues existants).
            const _vnLineEl = document.getElementById('vnLine');
            // i18n : traduit ici plutôt que via l'observer, pour que les répliques
            // à mots-clés colorés gardent une typographie anglaise correcte.
            if (entry.html) _vnLineEl.innerHTML = T(entry.html);
            else _vnLineEl.textContent = T(entry.line);
            // Libellé du bouton propre à une réplique (entry.bouton, ex. « Consulter »
            // en section 3) ; « Continuer » sinon.
            const _tapLbl = document.getElementById('vnTapLabel');
            if (_tapLbl) _tapLbl.textContent = T(entry.bouton || 'Continuer');
            _vnStartTyping(_vnLineEl);
        }

        // ── Écriture progressive ─────────────────────────────────────────
        // Le texte (déjà traduit) est posé en entier dans le DOM, puis découpé
        // en <span> par caractère qu'on rallume un à un. Aucun texte n'est
        // réécrit pendant la frappe : la mise en page est figée, et l'observer
        // i18n n'a pas de chaîne partielle à traduire. Un tap pendant la frappe
        // termine la réplique ; le tap suivant passe à la suivante.
        let _vnTypeTimer = null;
        let _vnTypeChars = null;

        const VN_TYPE_MS  = 22;     // cadence visée, par caractère
        const VN_TYPE_MAX = 3200;   // durée max d'une réplique, quelle que soit sa longueur

        function _vnSplitTextNode(node) {
            // Un mot = un .vn-w insécable contenant ses .vn-ch ; les blancs
            // restent des .vn-ch libres, pour que la ligne puisse casser.
            const frag = document.createDocumentFragment();
            (node.nodeValue.split(/(\s+)/) || []).forEach(tok => {
                if (!tok) return;
                const isSpace = /^\s+$/.test(tok);
                const host = isSpace ? frag : document.createElement('span');
                if (!isSpace) host.className = 'vn-w';
                for (const ch of tok) {
                    const s = document.createElement('span');
                    s.className = 'vn-ch';
                    s.textContent = ch;
                    host.appendChild(s);
                }
                if (!isSpace) frag.appendChild(host);
            });
            node.parentNode.replaceChild(frag, node);
        }

        function _vnStartTyping(el) {
            if (_vnTypeTimer) cancelAnimationFrame(_vnTypeTimer);
            _vnTypeTimer = null;
            if (!el) return;
            // Collecter les nœuds texte AVANT de les remplacer (le walker ne
            // survivrait pas à une mutation en cours de parcours).
            const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            const texts  = [];
            for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n);
            texts.forEach(_vnSplitTextNode);

            _vnTypeChars = el.querySelectorAll('.vn-ch');
            if (!_vnTypeChars.length) return;
            document.querySelector('.vn-dialogue-box')?.classList.add('vn-typing');

            // Avancement calculé sur le TEMPS ÉCOULÉ, pas sur le nombre de ticks :
            // le navigateur bride ses timers dès que l'onglet passe en arrière-plan
            // (~1 Hz). Au retour, la réplique se remet au bon endroit d'un coup
            // au lieu de finir de s'écrire au ralenti.
            const total = _vnTypeChars.length;
            const duree = Math.min(total * VN_TYPE_MS, VN_TYPE_MAX);
            const t0    = performance.now();
            let vus     = 0;
            const step = (now) => {
                const cible = Math.min(total, Math.floor(((now - t0) / duree) * total));
                for (; vus < cible; vus++) _vnTypeChars[vus].classList.add('on');
                if (vus >= total) { _vnFinishTyping(); return; }
                _vnTypeTimer = requestAnimationFrame(step);
            };
            _vnTypeTimer = requestAnimationFrame(step);
        }

        function _vnFinishTyping() {
            if (_vnTypeTimer) cancelAnimationFrame(_vnTypeTimer);
            _vnTypeTimer = null;
            if (_vnTypeChars) _vnTypeChars.forEach(s => s.classList.add('on'));
            document.querySelector('.vn-dialogue-box')?.classList.remove('vn-typing');
        }

        function vnAdvance() {
            // Frappe en cours → le tap la complète, il ne saute pas la réplique.
            if (_vnTypeTimer) { _vnFinishTyping(); return; }
            _vnIdx++;
            _vnRender();
        }

        let infoMarkers = [];
        let bazarMarkers = [];
        let currentNearbyBazar = null;
        let museumCollection = []; // conservé pour compatibilité sauvegarde

        const LYON_CENTER = { lat: 45.7640, lng: 4.8357 };
        const isMobileDevice = window.matchMedia('(max-width: 768px)').matches ||
            /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

        const COLLECTION_RADIUS = MONDE.collecte.rayonCarte;   // 60 m par défaut (David, 03/11) ; réglable dans l'éditeur (Monde)
        // Rayon propre à un POI (poi.radius) : 65 m rue Mercière et au Vieux-Lyon,
        // où les façades hautes font dériver le GPS de 20 à 30 m. 60 m ailleurs.
        function _poiRadius(poi) { return (poi && poi.radius) || COLLECTION_RADIUS; }
        // Portée de l'avatar (David, 03/11) : le joueur a son propre cercle
        // d'interaction ; un point s'active dès que les deux cercles se touchent,
        // c.-à-d. à rayon du point + PORTEE_AVATAR. Vaut pour tout ce qui se
        // collecte ou s'ouvre sur la mappe (POI, ressources, panoramas, panneaux, échoppes).
        const PORTEE_AVATAR = 15;
        function _aPortee(d, rayon) { return d <= rayon + PORTEE_AVATAR; }
        // Un POI masqué (parcours pas encore ouvert) ou désactivé ne se collecte pas :
        // sans ce filtre, la console proposait de ramasser un marqueur invisible.
        function _poiActif(poi) {
            if (!poi || poi.disabled) return false;
            if (poi.gated === 'ville_du_livre' && !_villeDuLivreUnlocked) return false;
            return true;
        }
        // ── Hystérésis de capture (brief géoloc) ──
        // Une zone devient capturable après CAPTURE_DWELL_MS de présence continue dans
        // son rayon, et ne cesse de l'être qu'au-delà de rayon × CAPTURE_EXIT_FACTOR :
        // posté au bord, le joueur ne voit plus la console clignoter. En GPS, la
        // précision doit aussi suffire, sinon capture bloquée et message d'attente.
        // Position lue : playerPos, c.-à-d. GeoEngine.getFiltered() — jamais l'affichage.
        const _zones = {};               // clé → { dedans, depuis, vu }
        let _zoneDernierStatut = null;   // statut du dernier _zoneOk refusé (retour visuel du tap)
        let _zonePrecisionT = 0;         // dernier refus pour précision (bandeau d'attente pendant 2,5 s)
        function _zoneOk(cle, pt, rayon, large) {
            const C = GeoEngine.CONFIG, now = Date.now();
            const d = getDistance(playerPos.lat, playerPos.lng, pt.lat, pt.lng);
            let z = _zones[cle];
            // Zone pas évaluée depuis 3 s : on repart de zéro (pas de présence fantôme).
            if (!z || now - z.vu > 3000) z = _zones[cle] = { dedans: false, depuis: 0, vu: now };
            z.vu = now;
            const portee = rayon + PORTEE_AVATAR;
            const dedans = d <= (z.dedans ? portee * C.CAPTURE_EXIT_FACTOR : portee);
            if (dedans !== z.dedans) {
                z.dedans = dedans;
                z.depuis = now;
                GeoEngine.journal(dedans ? 'zone_in' : 'zone_out', { zone: cle, d: Math.round(d * 10) / 10 });
                // Réévaluer à l'échéance de la présence, sans attendre le prochain fix.
                if (dedans) setTimeout(checkNearbyPOI, C.CAPTURE_DWELL_MS + 50);
            }
            let statut = !dedans ? 'loin' : now - z.depuis < C.CAPTURE_DWELL_MS ? 'attente' : 'ok';
            if (statut === 'ok' && gpsActive) {
                const raw = GeoEngine.getRaw();
                const max = large ? C.CAPTURE_ACCURACY_MAX_LARGE_M : C.CAPTURE_ACCURACY_MAX_M;
                if (!raw || raw.accuracy > max) {
                    statut = 'precision';
                    if (now - _zonePrecisionT > 2500) GeoEngine.journal('precision_bloque', { zone: cle, acc: raw ? raw.accuracy : null });
                    _zonePrecisionT = now;
                    _geoBandeau(GeoEngine.getState());
                }
            }
            if (statut !== 'ok') _zoneDernierStatut = statut;
            return statut === 'ok';
        }

        const DUST_RADIUS = 30;
        const ECHO_RADIUS = 30;
        const ORB_RADIUS = 30;
        const SCROLL_RADIUS = 20;  // Réduit de 30 à 20m
        const INFO_RADIUS = 20;     // Réduit de 30 à 20m
        const MOVE_SPEED = 0.000015;
        let _walkSpeed = 0.75; // multiplicateur : 0.75 ≈ 5 km/h (marche normale)
        // Tilt offset: shift camera center north so player appears in lower third of screen
        const TILT_OFFSET_LAT = 0.0018;
        const ISOMETRIC_TILT = 50;
        const CAP_INITIAL = 0;   // cap de départ de la mappe : nord en haut (un cap, pas un angle isométrique)

        // Génère un polygone circulaire en coordonnées géo.
        // radiusM = rayon en mètres. L'argument « pitch » n'est plus utilisé
        // mais reste dans la signature : tous les appels le passent.
        //
        // Il aplatissait auparavant le cercle de 0,45 en coordonnées GÉO, alors
        // que la caméra applique déjà sa propre perspective au rendu : la zone
        // était donc aplatie deux fois. Mesuré à pitch 50 sur une zone de quête
        // de 80 m : 56 px de haut à l'écran au lieu des 125 px du géofence réel
        // (ratio 0,29 contre 0,652 — et 0,38 pour les zones dessinées sur le
        // captureCanvas). Le joueur voyait une ellipse fine et se faisait
        // valider bien en dehors. Un vrai cercle géographique colle au géofence
        // (getDistance <= rayon) à n'importe quelle inclinaison, vue
        // planification à pitch 0 comprise.
        function _geoEllipse(lng, lat, radiusM, pitch, steps) {
            steps = steps || 48;
            const coords = [];
            const mPerDegLat = 111320;
            const mPerDegLng = 111320 * Math.cos(lat * Math.PI / 180);
            for (let i = 0; i <= steps; i++) {
                const angle = (i / steps) * Math.PI * 2;
                const dx = Math.cos(angle) * radiusM / mPerDegLng;
                const dy = Math.sin(angle) * radiusM / mPerDegLat;
                coords.push([lng + dx, lat + dy]);
            }
            return coords;
        }
        const DUST_INCREMENT = 20;

        // Lignes de remémoration — déclenchées entre les trivias quand on donne de la poussière
        const MEMORY_LINES = [
            "Aaaah... la mémoire me revient...",
            "Attends... quelque chose remonte...",
            "Un peu plus et je verrai clairement...",
            "Oui... oui, je me souviens...",
            "La poussière réveille des souvenirs enfouis...",
            "C'est flou, mais ça revient...",
            "Encore un peu... je sens que c'est important...",
        ];
        const MIN_DUST_DROP = MONDE.collecte.poussiereMin;   // éditeur › Monde
        const MAX_DUST_DROP = MONDE.collecte.poussiereMax;
        const MAX_LEVEL = 3;

        const RARITY_CONFIG = CONTENU.RARITY_CONFIG;

        // ── CARD_DIALOGUES : structure plate par carte ──
        // { text, heart, level, minLevel, minRevealed, entry? }
        // minLevel / minRevealed : conditions d'apparition dans le pool trivia
        // heart:true → génère une entrée carnet au seuil XP correspondant
        const CARD_DIALOGUES = CONTENU.CARD_DIALOGUES;

        // ==================== STATE ====================

        let playerPos = { ...LYON_CENTER };
        let collectedCards = [];
        // Date de collecte de chaque carte (ms) ; 0 = collectée avant que le jeu
        // ne la note (sauvegarde antérieure à la v1.9.5).
        let cardAcquisDates = {};
        // Quêtes déjà vues dans le journal (clés de _qjClesEnCours) ; null = ancienne
        // sauvegarde, les quêtes en cours y sont alors marquées vues au premier calcul.
        let qjQuetesVues = [];

        // ── Sauvegarde / Chargement ──
        
        // ══ Système thématique ══

        // Tire une carte depuis le pool d'un POI (exclut les cartes déjà possédées)
        // A8 (David, 19/10) : cartes thématiques encore vides (ni image ni carnet,
        // incipit « [à définir] ») — jamais tirées. (tc_guignol, doublon de la carte
        // locale « Guignol », a été supprimée le 04/11.)
        const TC_NON_TIRABLES = ['tc_rhone', 'tc_saone', 'tc_ver_a_soie', 'tc_celestins', 'tc_jacquard'];
        function drawThematicCard(poi) {
            const pool = (poi.thematicPool || []).filter(id => !collectedCards.includes(id) && !TC_NON_TIRABLES.includes(id));
            if (pool.length === 0) return null; // pool épuisé
            return pool[Math.floor(Math.random() * pool.length)];
        }

        // nearbyCarnetResource manquait : elle restait à 20 px et recouvrait
        // la console placée là (carte à collecter, typiquement), qui semblait
        // ne plus s'afficher.
        const _NEARBY_IDS = ['nearbyQuest','nearbyPOI','nearbyInfo','nearbyPanneau','nearbyDust','nearbyEcho','nearbyOrb','nearbyScroll','nearbyBazar','nearbyLoot','nearbyCarnetResource'];
        function stackNearbyPanels() {
            const ids = _NEARBY_IDS;
            const gap = 8;
            // B1 (19/10) : les consoles s'empilent AU-DESSUS de la barre du bas (elles
            // la recouvraient : Collection, Explorium, QG et Sac devenaient intouchables).
            // 31/10 : mesure faite depuis le bas de #mainApp (repère des consoles),
            // plus depuis le bas de la fenêtre : sur PC, le téléphone est plus court
            // que la fenêtre et les consoles flottaient ~40 px trop haut.
            let base = 20;
            const barre = document.querySelector('#mainApp .action-bar');
            const app = document.getElementById('mainApp');
            if (barre && app && getComputedStyle(barre).visibility !== 'hidden') {
                const rb = barre.getBoundingClientRect();
                if (rb.height) base = Math.max(base, Math.round(app.getBoundingClientRect().bottom - rb.top + gap));
            }
            let currentBottom = base;
            // Parcourir dans l'ordre inverse pour empiler du bas vers le haut
            ids.slice().reverse().forEach(id => {
                const el = document.getElementById(id);
                if (!el || el.classList.contains('hidden')) return;
                el.style.bottom = currentBottom + 'px';
                currentBottom += el.offsetHeight + gap;
            });
            // Remettre bottom:20px sur les panneaux cachés
            ids.forEach(id => {
                const el = document.getElementById(id);
                if (el && el.classList.contains('hidden')) el.style.bottom = base + 'px';
            });
        }
        // 31/10 : une console restait « au milieu de la mappe ». Empilée au-dessus
        // d'une autre, elle gardait sa hauteur quand celle du dessous disparaissait
        // (ramassage, fermeture, retour d'écran) : la plupart des chemins qui cachent
        // ou montrent une console ne relançaient pas l'empilement. Désormais, tout
        // changement de classe d'une console (donc de « hidden ») le relance.
        (function _observerConsoles() {
            const brancher = () => {
                const obs = new MutationObserver(() => stackNearbyPanels());
                _NEARBY_IDS.forEach(id => {
                    const el = document.getElementById(id);
                    if (el) obs.observe(el, { attributes: true, attributeFilter: ['class'] });
                });
                window.addEventListener('resize', () => stackNearbyPanels());
            };
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher);
            else brancher();
        })();

        function updateThematicDelay(val) {
            THEMATIC_COOLDOWN_MS = val * 1000;
            document.getElementById('thematicDelayLabel').textContent = val + 's';
        }
        function setThematicDelay(val) {
            THEMATIC_COOLDOWN_MS = val * 1000;
            document.getElementById('thematicDelaySlider').value = val;
            document.getElementById('thematicDelayLabel').textContent = val + 's';
        }

        // Vérifie et déclenche les tirages pour tous les POIs éligibles
        function refreshThematicDraws() {
            const now = Date.now();
            let changed = false;

            POIS.forEach(poi => {
                if (!poi.localCardId) return;
                if (!collectedCards.includes(poi.localCardId)) return;
                const state = thematicState[poi.id];
                // Respawn (David, 19/10) : une carte locale obtenue hors rituel (scène
                // finale, boutons de test) n'a pas d'état ; elle tirait aussitôt une
                // thématique. Elle démarre désormais le même délai qu'une collecte.
                if (!state) {
                    thematicState[poi.id] = { drawnCardId: null, drawnAt: now, collected: true };
                    changed = true;
                    return;
                }
                const needsDraw = state.collected && (now - state.drawnAt) >= THEMATIC_COOLDOWN_MS;
                if (needsDraw) {
                    const cardId = drawThematicCard(poi);
                    thematicState[poi.id] = {
                        drawnCardId: cardId || null,
                        drawnAt: now,
                        collected: cardId ? false : true
                    };
                    changed = true;
                }
            });
            if (changed) { console.log('[expLore] refreshThematicDraws → save, _obDone=', _obDone, 'poussière=', memorialDust); saveProgress(); updatePOIVisibility(); checkNearbyPOI(); }
        }

        // Interval de vérification des cooldowns (toutes les 5s)
        function startThematicInterval() {
            setInterval(() => {
                const now = Date.now();
                let needsRefresh = false;
                POIS.forEach(poi => {
                    if (!poi.localCardId) return;
                    if (!collectedCards.includes(poi.localCardId)) return;
                    const state = thematicState[poi.id];
                    if (!state || (state.collected && (now - state.drawnAt) >= THEMATIC_COOLDOWN_MS)) {
                        needsRefresh = true;
                    }
                });
                if (needsRefresh) refreshThematicDraws();
            }, 5000);
        }

        // Planifie le prochain tirage à minuit
        function scheduleNextMidnightDraw() {
            const now = new Date();
            const midnight = new Date(now);
            midnight.setHours(24, 0, 0, 0);
            const msUntilMidnight = midnight - now;
            setTimeout(() => {
                refreshThematicDraws();
                scheduleNextMidnightDraw(); // reprogramme le suivant
            }, msUntilMidnight);
        }

        // Collecte la carte thématique active du POI courant
        function collectThematicCard() {
            if (!currentNearbyThematic) return;
            saveProgress();
            const poi = currentNearbyThematic;
            const state = thematicState[poi.id];
            if (!state || !state.drawnCardId || state.collected) return;
            // Trouver la définition de la carte
            const allCards = Object.values(COLLECTIONS).flatMap(c => c.cards);
            const card = allCards.find(c => c.id === state.drawnCardId);
            if (!card) return;
            // Marquer collectée + cooldown commence
            state.collected = true;
            state.drawnAt = Date.now();
            collectedCards.push(card.id);
            if (!cardLevels[card.id]) cardLevels[card.id] = { level: 0, experience: 0, dustSpent: 0 };
            saveProgress();
            updatePOIVisibility();
            checkNearbyPOI();
            openCollectRitual(card);
        }

        // Retourne l'état thématique d'un POI : 'local' | 'thematic_available' | 'cooldown' | 'exhausted' | null
        function getPoiThematicStatus(poi) {
            if (!poi.localCardId) return null;
            // Carte locale pas encore collectée → état local
            if (!collectedCards.includes(poi.localCardId)) return 'local';
            const state = thematicState[poi.id];
            // Carte obtenue sans passer par la collecte (scène finale de Bellecour,
            // boutons de test) : pas encore d'état. 'cooldown' le figeait jusqu'au
            // rechargement, zone grise sans rien dedans ; le tirage est fait par
            // startThematicInterval.
            if (!state) return 'exhausted';
            if (state.drawnCardId === null) return 'exhausted';
            if (!state.collected) return 'thematic_available';
            const elapsed = Date.now() - state.drawnAt;
            if (elapsed < THEMATIC_COOLDOWN_MS) return 'cooldown';
            // Cooldown écoulé — forcer le tirage immédiatement
            refreshThematicDraws();
            const newState = thematicState[poi.id];
            if (newState && newState.drawnCardId && !newState.collected) return 'thematic_available';
            return 'cooldown';
        }

        // ── Sauvegarde automatique ──
        // Uniquement via setInterval — beforeunload/pagehide/visibilitychange
        // se déclenchent pendant le rechargement avec des variables réinitialisées
        let _appReady = false;
        let _resetting = false;   // true pendant un reset : bloque toute sauvegarde
        let _derniereSauvegarde = null;   // dernier texte écrit (cf. saveProgress)

        // Déclaré ici, et non plus près des variables GPS : saveProgress s'en sert
        // dès sa première ligne et doit pouvoir le lire sans risque de zone morte.
        let _progressLoaded = false;

        function saveProgress() {
            if (_resetting) return;  // un reset est en cours : ne rien réécrire dans le storage
            // Ne jamais écrire une sauvegarde qu'on n'a pas encore lue. initApp()
            // n'est appelé que sur l'évènement 'load' de MapLibre, et startGPS peut
            // tourner avant : dans cette fenêtre, toutes les variables de progression
            // valent leur défaut (0 carte, poussière de départ, _obDone false). Un seul
            // appel à saveProgress() écraserait la partie.
            if (!_progressLoaded) {
                console.warn('[expLore] saveProgress ignoré : sauvegarde pas encore chargée');
                return;
            }
            try {
                // Nouveau type d’objet dans le sac : pulsation (cf. _sacVerifierEntree)
                if (typeof _sacVerifierEntree === 'function') _sacVerifierEntree();
                // Ne jamais rétrograder _obDone de true à false
                const _existingRaw = localStorage.getItem('lyon_cards_progress');
                if (_existingRaw) {
                    try {
                        const _existing = JSON.parse(_existingRaw);
                        if (_existing._obDone === true && !_obDone) {
                            console.log('[expLore] saveProgress: _obDone protégé (true → false bloqué)');
                            _obDone = true;
                            _obAct2Done = true;
                            _obAct3Done = true;
                        }
                        // Pas de garde sur memorialDust : la poussière baisse normalement
                        // (dépense sur une carte, échoppe). L'ancienne garde bloquait alors
                        // TOUTE sauvegarde jusqu'à ce que la réserve remonte au-dessus du
                        // dernier montant enregistré. L'écrasement au démarrage, qu'elle
                        // visait, est couvert par _progressLoaded en tête de fonction.
                        // Ne jamais rétrograder les collections (cartes, poussière, orbes, etc)
                        // Sauf si la régression est intentionnelle (reset, test) — alors on log mais on continue
                        const _existingCards = (_existing.collectedCards || []).length;
                        const _currentCards  = (collectedCards || []).length;
                        if (_existingCards > _currentCards && _existing._obDone && _currentCards === 0) {
                            console.log('[expLore] saveProgress: collections protégées (régression à 0)');
                            return;
                        }
                    } catch(e) {}
                }
                collectedCards.forEach(id => { if (!(id in cardAcquisDates)) cardAcquisDates[id] = Date.now(); });
                const _saveData = {
                    collectedCards,
                    cardAcquisDates,
                    qjQuetesVues,
                    collectedEchoes,
                    hasSeenMapointTutorial,
                    hasSeenEchoTuto,
                    collectedDustPoints,
                    memorialDust,
                    cardLevels,
                    cardSkins,
                    playerXP,
                    playerTotalXP,
                    playerLevel,
                    playerStats,
                    hasCamera,
                    filmCount,
                    unlockedSkins: [...unlockedSkins],
                    claimedPaliers: [...claimedPaliers],
                    achievementsState,
                    cardEchoes,
                    cardDialogueIndex,
                    _cardDialogueState,
                    cardJournalEntries,
                    bagInv,
                    collectedOrbs,
                    collectedScrolls,
                    collectedLoots,
                    thematicState,
                    activeQuests,
                    placedLumens,
                    autoLumens,
                    pendingAutoLumens,
                    pendingGrappeLumens,
                    actorArrivedSet: [...actorArrivedSet],
                    revealedPoints: [...revealedPoints],
                    // État du tutoriel lui-même : sans lui, un rechargement en
                    // cours de tuto rejoue la BD et perd le parcours guidé,
                    // alors que le monde (POI ramassés) reste, lui, sauvegardé.
                    _introBDSeen,
                    _introVariant,
                    _obGuideActive: _obGuide.active,
                    _obGuideStep: _obGuide.step,
                    // Sans lui, un rechargement pendant la séquence de sortie
                    // rejouait l'adieu en entier à chaque fois.
                    _obGuideOutroFlag: _obGuide.outro,
                    _obDone,
                    _obAct2Done,
                    _obAct3Done,
                    // Carnet : présenté / quitté une fois / économie des fournitures dite.
                    _obJournalSeen,
                    _obJournalBackSeen,
                    _obJournalSuppliesSaid,
                    // Explications du tutoriel déjà données (une seule fois, sur l'une ou l'autre carte).
                    _obGuideVu,
                    // Découvertes déjà expliquées (panorama, point d'info, parchemin…).
                    // Persistées : elles survivent au tutoriel et ne se redisent jamais.
                    _obDiscovered,
                    // Interface révélée pas à pas, sac, échoppe du tuto (cf. uiReveler)
                    _uiEtat: _uiEtatExporter(),
                    tenueAvatar,       // tenue de l'avatar (brief personnalisation, lot 2)
                    avPiecesObtenues,  // pièces de tenue gagnées (23/10)
                    avEchoppesDonnees, // échoppes qui ont déjà donné leur pièce
                    _claraPresentee,   // Clara s'est présentée (section 12) : nomClara()
                    _joueurPseudo,     // pseudo saisi au QG (section 15) : nomJoueur()
                    // Tutoriel Bellecour : section atteinte, sous-étapes, « autre carte » (cf. _tuto*)
                    _tutoSection,
                    _tutoEtat,
                    _tutoAutrePoiId,
                    // Où l'échoppe, la poussière et l'orbe du tutoriel ont été posées :
                    // un rechargement en plein tutoriel les remet au même endroit.
                    _obTutoSpawn,
                    _villeDuLivreUnlocked,
                    // Hub du QG (indextest)
                    _hubExploriumKey,
                    _hubExploriumOpened,
                    _hubPadlockPopPending,
                    _hubWelcomeSeen,
                    _hubJfSceneVue,
                    _hubVaultNotifPending,
                    // Test 2 : périmètre levé après la scène finale
                    _perimetreLeve,
                    lectureStats,
                    _bellecourScene2bVue,
                    _bellecourFinaleJouee,
                    seenCardIds: [..._seenCardIds],
                    v2ConsultedMedias,   // sans elle, tout redevenait « nouveau » au rechargement
                    v2CartesVues,        // lot 3.7 : cartes vues dans l'Explorium
                    v2CartesRevelees,    // cartes déjà apparues (animation à l'ouverture)
                    v2PrereqVus,         // stades de prérequis déjà montrés dans les fiches de grappe
                    _vaultEvenement,     // lot 3.7 : pastille d'événement non vue
                    cardJournals,
                    grappeQuestState,
                    selectedQuestKey: window._selectedQuestKey || null,   // quête suivie (pin + boussole)
                    grappeBDUnlocked,
                    // Verrière : panneaux dont l'allumage a déjà été vu, et mise en
                    // lumière du complet déjà jouée. Sans eux, l'animation se rejoue
                    // à chaque visite et la pastille ne s'éteint jamais.
                    verriereVues,
                    verriereEclatVu,
                    collectedCarnetResources,
                    _carnetResourceTypeMap,
                    cardEnergy,
                    poiCollectedAt,
                    poiCollectedKind,
                    poiCooldownTest: poiCooldownMs,   // délai imposé par le menu test (null = réglages du Monde)
                    bazarAchats,   // achats aux échoppes depuis leur dernier rechargement (M4)
                    // Photos des panoramas : métadonnées seulement (lieu, date,
                    // météo, humeur, note, photoId). Les images sont dans IndexedDB.
                    museumCollection: museumCollection.map(m => Object.assign({}, m, { photoData: null })),
                };
                // Batterie (16/11) : appelée toutes les 3 s, la sauvegarde ne réécrit
                // le stockage (et la console) que si quelque chose a changé.
                const _saveTexte = JSON.stringify(_saveData);
                if (_saveTexte === _derniereSauvegarde) return;
                localStorage.setItem('lyon_cards_progress', _saveTexte);
                _derniereSauvegarde = _saveTexte;
                console.log('[expLore] Sauvegarde écrite — poussière:', _saveData.memorialDust, 'cartes:', (_saveData.collectedCards||[]).length, '_obDone:', _saveData._obDone);
            } catch(e) { console.error('[expLore] Erreur saveProgress:', e); }
        }

        function loadProgress() {
            try {
                const raw = localStorage.getItem('lyon_cards_progress');
                if (!raw) { console.log('[expLore] Aucune sauvegarde trouvée'); _progressLoaded = true; return; }
                const d = JSON.parse(raw);
                console.log('[expLore] Sauvegarde chargée — _obDone:', d._obDone, 'cartes:', (d.collectedCards||[]).length, 'poussière:', d.memorialDust);
                if (d.collectedCards)        collectedCards      = d.collectedCards.filter(id => id !== 'v2_traboule');   // Traboule retirée (18/10)
                // Doublons (playtest du 15/11 : cathédrale collectée deux fois) : un seul exemplaire.
                collectedCards = [...new Set(collectedCards)];
                // Guignol en un seul exemplaire (04/11) : la carte thématique tc_guignol
                // n'existe plus ; qui la possédait garde le Guignol local (card4).
                if (collectedCards.includes('tc_guignol')) {
                    collectedCards = collectedCards.filter(id => id !== 'tc_guignol');
                    if (!collectedCards.includes('card4')) collectedCards.push('card4');
                }
                cardAcquisDates = (d.cardAcquisDates && typeof d.cardAcquisDates === 'object') ? d.cardAcquisDates : {};
                collectedCards.forEach(id => { if (!(id in cardAcquisDates)) cardAcquisDates[id] = 0; });
                qjQuetesVues = Array.isArray(d.qjQuetesVues) ? d.qjQuetesVues : null;
                if (d.v2ConsultedMedias && typeof d.v2ConsultedMedias === 'object') v2ConsultedMedias = d.v2ConsultedMedias;
                if (d.v2CartesVues && typeof d.v2CartesVues === 'object') v2CartesVues = d.v2CartesVues;
                v2CartesRevelees = Array.isArray(d.v2CartesRevelees) ? d.v2CartesRevelees : null;
                v2PrereqVus = (d.v2PrereqVus && typeof d.v2PrereqVus === 'object') ? d.v2PrereqVus : null;
                _vaultEvenement = !!d._vaultEvenement;
                setTimeout(rafraichirPastilleExplorium, 0);
                if (d.collectedEchoes)       collectedEchoes     = d.collectedEchoes;
                if (d.collectedDustPoints)   collectedDustPoints = d.collectedDustPoints;
                if (d.memorialDust != null)  memorialDust        = d.memorialDust;
                if (d.cardLevels)            cardLevels          = d.cardLevels;
                if (d.cardSkins)             cardSkins           = d.cardSkins;
                if (d.playerXP != null)      playerXP            = d.playerXP;
                if (d.playerTotalXP != null) playerTotalXP       = d.playerTotalXP;
                if (d.playerLevel != null)   playerLevel         = d.playerLevel;
                if (d.playerStats)           Object.assign(playerStats, d.playerStats);
                if (d.hasCamera != null)     hasCamera           = d.hasCamera;
                if (d.filmCount != null)     filmCount           = d.filmCount;
                if (d.unlockedSkins)         unlockedSkins       = new Set(d.unlockedSkins);
                if (d.claimedPaliers)        claimedPaliers      = new Set(d.claimedPaliers);
                if (d.achievementsState)     Object.assign(achievementsState, d.achievementsState);
                if (d.cardEchoes)            Object.assign(cardEchoes, d.cardEchoes);
                if (d.cardDialogueIndex)     Object.assign(cardDialogueIndex, d.cardDialogueIndex);
                if (d._cardDialogueState)    Object.assign(_cardDialogueState, d._cardDialogueState);
                if (d.cardJournalEntries) {
                    Object.assign(cardJournalEntries, d.cardJournalEntries);
                    // Migration : entrées sans _type → inférer depuis photo/audio/text
                    Object.values(cardJournalEntries).forEach(entries => {
                        entries.forEach(e => {
                            if (!e._type) {
                                const isVisual = e.photo && (e.photo === 'placeholder_visual' || e.photo.startsWith('data:') || e.photo.startsWith('http'));
                                const isAudio  = e.audio && (e.audio === 'placeholder_audio' || e.audio.startsWith('data:') || e.audio.startsWith('http'));
                                e._type = isVisual ? 'visual' : isAudio ? 'audio' : 'text';
                            }
                            // Entrées anciennes sans _available/_revealed : considérées révélées
                            if (e._available === undefined) { e._available = true; e._revealed = true; }
                        });
                    });
                    // Migration (03/11) : Louise Labé, passée de rare à commune avec un
                    // chapitre I réécrit. Les entrées créées avant gardaient l'ancien texte
                    // et une 3e page par chapitre (copie de la précédente).
                    try { _carnetResync('card_louise_labe', 2); } catch (e) {}
                    // Idem pour la presse : chapitre I réécrit le 04/11.
                    try { _carnetResync('card_presse_gutenberg', 2); } catch (e) {}
                    // Étienne Dolet : passé en commune, chapitre I réécrit le 04/11.
                    try { _carnetResync('card_dolet', 2); } catch (e) {}
                }
                if (d.bagInv)               Object.assign(bagInv, d.bagInv);
                if (d.collectedOrbs)         collectedOrbs        = d.collectedOrbs;
                if (d.collectedScrolls)      collectedScrolls     = d.collectedScrolls;
                if (d.collectedLoots)        collectedLoots       = d.collectedLoots;
                if (d.thematicState)         Object.assign(thematicState, d.thematicState);
                if (d.activeQuests)          Object.assign(activeQuests, d.activeQuests);
                if (d.placedLumens)          placedLumens = d.placedLumens;
                if (d.autoLumens)             autoLumens = d.autoLumens;
                if (d.pendingAutoLumens)      pendingAutoLumens = d.pendingAutoLumens || 0;
                if (d.pendingGrappeLumens)    pendingGrappeLumens = d.pendingGrappeLumens || [];
                if (d.actorArrivedSet)        actorArrivedSet = new Set(d.actorArrivedSet);
                if (d.revealedPoints)        revealedPoints = new Set(d.revealedPoints);
                // Sauvegardes antérieures à ce champ : si la carte tutoriel a déjà
                // été collectée, la BD a forcément été vue.
                if (d._introBDSeen || d._obAct2Done) _introBDSeen = true;
                if (d._introVariant) _introVariant = d._introVariant;
                if (d._obGuideActive) { _obGuide.active = true; _obGuide.step = d._obGuideStep || null; _obGuide.outro = !!d._obGuideOutroFlag; }
                console.log('[expLore] loadProgress _obDone raw:', d._obDone, typeof d._obDone);
                if (d._obDone)    _obDone    = d._obDone;
                if (d._obAct2Done) _obAct2Done = d._obAct2Done;
                if (d._obAct3Done) _obAct3Done = d._obAct3Done;
                if (d._obJournalSeen)         _obJournalSeen         = true;
                if (d._obJournalBackSeen)     _obJournalBackSeen     = true;
                if (d._obJournalSuppliesSaid) _obJournalSuppliesSaid = true;
                if (d._obGuideVu && typeof d._obGuideVu === 'object') _obGuideVu = d._obGuideVu;
                if (d._obDiscovered && typeof d._obDiscovered === 'object') _obDiscovered = d._obDiscovered;
                if (d._uiEtat && typeof d._uiEtat === 'object') _uiEtatCharger(d._uiEtat);
                // Sauvegarde antérieure au brief : tenue par défaut ; champs complétés.
                tenueAvatar = avTenueValide(d.tenueAvatar);
                if (Object.keys(AV_TENUE_DEFAUT_V18).every(k => tenueAvatar[k] === AV_TENUE_DEFAUT_V18[k]))
                    tenueAvatar = Object.assign({}, AV_TENUE_DEFAUT);
                if (Array.isArray(d.avPiecesObtenues))  avPiecesObtenues  = d.avPiecesObtenues;
                if (Array.isArray(d.avEchoppesDonnees)) avEchoppesDonnees = d.avEchoppesDonnees;
                // Une pièce déjà portée devenue à gagner reste au joueur : on ne déshabille personne.
                AV_FAMILLES.forEach(f => { const id = tenueAvatar[f.k]; if (!avPieceLibre(id)) avPiecesObtenues.push(id); });
                try { rafraichirAvatars(); } catch (e) {}
                if (d._claraPresentee) _claraPresentee = true;
                if (typeof d._tutoSection === 'number') _tutoSection = d._tutoSection;
                if (d._tutoEtat && typeof d._tutoEtat === 'object') _tutoEtat = d._tutoEtat;
                if (d._tutoAutrePoiId) _tutoAutrePoiId = d._tutoAutrePoiId;
                if (d._obTutoSpawn && typeof d._obTutoSpawn === 'object') _obTutoSpawn = d._obTutoSpawn;
                if (d._villeDuLivreUnlocked) _villeDuLivreUnlocked = d._villeDuLivreUnlocked;
                if (d._hubExploriumKey)      _hubExploriumKey      = d._hubExploriumKey;
                if (d._hubExploriumOpened)   _hubExploriumOpened   = d._hubExploriumOpened;
                if (d._hubPadlockPopPending) _hubPadlockPopPending = d._hubPadlockPopPending;
                if (d._hubWelcomeSeen)       _hubWelcomeSeen       = d._hubWelcomeSeen;
                if (d._hubJfSceneVue)        _hubJfSceneVue        = true;
                if (d._hubVaultNotifPending) _hubVaultNotifPending = d._hubVaultNotifPending;
                if (d._perimetreLeve) _perimetreLeve = true;
                if (d._bellecourScene2bVue) _bellecourScene2bVue = true;
                if (d._bellecourFinaleJouee) _bellecourFinaleJouee = true;
                if (d.lectureStats && d.lectureStats.ouvertures) lectureStats = d.lectureStats;
                // (Ancien filet du test 2 — clé donnée par la carte Place Bellecour —
                // retiré : l'Explorium s'ouvre à la 5e carte, section 17.)
                if (typeof d._joueurPseudo === 'string' && d._joueurPseudo) _joueurPseudo = d._joueurPseudo;
                if (d.seenCardIds)  _seenCardIds = new Set(d.seenCardIds);
                if (d.cardJournals) cardJournals = d.cardJournals;
                if (d.grappeQuestState) grappeQuestState = d.grappeQuestState;
                window._selectedQuestKey = d.selectedQuestKey || null;
                if (d.grappeBDUnlocked) grappeBDUnlocked = d.grappeBDUnlocked;
                if (d.verriereVues)     verriereVues     = d.verriereVues;
                if (d.verriereEclatVu)  verriereEclatVu  = d.verriereEclatVu;
                try { _vdlMigrerMedias(); } catch (e) { console.warn('[ExpLore] migration ville du livre :', e); }
                if (Array.isArray(d.collectedCarnetResources)) collectedCarnetResources = d.collectedCarnetResources;
                if (d._carnetResourceTypeMap) _carnetResourceTypeMap = d._carnetResourceTypeMap;
                if (d.cardEnergy) cardEnergy = d.cardEnergy;
                if (d.poiCollectedAt && typeof d.poiCollectedAt === 'object') poiCollectedAt = d.poiCollectedAt;
                if (d.poiCollectedKind && typeof d.poiCollectedKind === 'object') poiCollectedKind = d.poiCollectedKind;
                // L'ancien « poiCooldownMs » (3 min partout) est ignoré : depuis le 11/12, le
                // délai vient des réglages du Monde, sauf s'il a été imposé au menu test.
                if (typeof d.poiCooldownTest === 'number' && d.poiCooldownTest > 0) poiCooldownMs = d.poiCooldownTest;
                if (d.bazarAchats && typeof d.bazarAchats === 'object') bazarAchats = d.bazarAchats;
                if (Array.isArray(d.museumCollection)) museumCollection = d.museumCollection;
                console.log('[expLore] loadProgress _obDone après:', _obDone);
                _progressLoaded = true;
            } catch(e) { _progressLoaded = true; }
        }

        // Relance le tutoriel sans effacer le reste de la progression. Utile
        // maintenant que le terrain est verrouillé tant que le tutoriel n'est pas
        // fini (cf. _obFieldOpen) : sans ce bouton, la seule façon de le rejouer
        // était le reset complet.
        //
        // Trois familles d'état à remettre à zéro, sinon la relance part de
        // travers : les drapeaux d'onboarding, l'état du parcours guidé (un
        // _obGuideStep resté en mémoire ferait reprendre le guide au milieu), et
        // la carte tutoriel elle-même (déjà en collection, son marqueur ne
        // réapparaîtrait pas). _introBDSeen n'est PAS touché : la cinématique a
        // son propre bouton de relecture.
        function resetOnboarding() {
            if (!confirm(T('Relancer le tutoriel depuis le début ?\n(La progression du reste est conservée.)'))) return;
            const raw = localStorage.getItem('lyon_cards_progress');
            if (raw) {
                try {
                    const d = JSON.parse(raw);
                    d._obDone = false; d._obAct2Done = false; d._obAct3Done = false;
                    d._obJournalSeen = false; d._obJournalBackSeen = false; d._obJournalSuppliesSaid = false;
                    d._obGuideVu = {};
                    d._obDiscovered = {};
                    d._uiEtat = null;   // interface re-cachée, sac/échoppe du tuto remis à zéro (cf. uiReveler)
                    // L'économie du tutoriel fait partie du tutoriel : la relancer
                    // avec 5000 poussières en poche et le sac plein de fournitures ne
                    // rejouerait rien du parcours (panne sèche, échoppe, orbe).
                    d.memorialDust = 180;
                    if (d.bagInv && typeof d.bagInv === 'object') {
                        d.bagInv.orbes = 0;
                        d.bagInv.pellicules = 0;
                        d.bagInv.encre = 0;
                        d.bagInv.cassettes = 0;
                    }
                    d._obTutoSpawn = null;
                    if (Array.isArray(d.collectedDustPoints)) d.collectedDustPoints = d.collectedDustPoints.filter(id => id !== 'dust_tuto' && id !== 'dust_tuto2');
                    if (Array.isArray(d.collectedOrbs))       d.collectedOrbs       = d.collectedOrbs.filter(id => id !== 'orb_tuto' && id !== 'orb_tuto2');
                    d._obGuideActive = false; d._obGuideStep = null; d._obGuideOutroFlag = false;
                    // Tutoriel Bellecour (sections 1 à 11) : reparti de zéro. La
                    // poussière remise ci-dessus sera reprise par startOnboarding,
                    // puis rendue par le don de la jeune fille (section 3).
                    d._tutoSection = 0; d._tutoEtat = {}; d._tutoAutrePoiId = null;
                    // Sections 12 à 18 : Clara redevient « la jeune fille », le
                    // joueur « Toi » (le pseudo se ressaisit au QG, section 15).
                    d._claraPresentee = false; d._joueurPseudo = '';
                    // La carte tutoriel doit redevenir à collecter, sinon son
                    // marqueur ne se repose pas et le guide n'a rien à guider.
                    // Les deux cartes du tutoriel : les clefs, et l'Office du Tourisme
                    // qui paraît pendant le guide (sinon il resterait nourri et scellé).
                    ['ob_tutorial_card', 'card_office_tourisme'].forEach(tid => {
                        if (Array.isArray(d.collectedCards)) d.collectedCards = d.collectedCards.filter(id => id !== tid);
                        if (d.cardLevels && d.cardLevels[tid]) delete d.cardLevels[tid];
                        if (d.cardJournals && d.cardJournals[tid]) delete d.cardJournals[tid];
                    });
                    localStorage.setItem('lyon_cards_progress', JSON.stringify(d));
                } catch (e) { console.warn('[expLore] resetOnboarding :', e); }
            }
            location.reload();
        }
        let cardLevels = {};
        let hasSeenMapointTutorial = false;
        let hasSeenEchoTuto = false;
        // Dotation de départ du tutoriel : 180 poussières = exactement les 9 doses
        // d'énergie d'une carte de niveau 0 (9 × 20). Le chapitre en réclame 13 :
        // le joueur tombe donc en panne sèche au même instant que la carte, et doit
        // sortir ramasser de quoi finir (cf. _obSpawnTutorialResources).
        let memorialDust = 180;
        let collectedEchoes = [];
        let placedEchoes = {}; // kept for compat
        let cardJournals = {}; // { cardId: { slot1: supertype, slot2: ..., slot3: ... } }
        let cardEchoes = {};  // { cardId: { supertype: true } } — échos narratifs placés
        let cardDialogueIndex = {}; // { cardId: { level: nextLineIndex } }
        let cardJournalEntries = {}; // { cardId: [ {date,text,photo,audio}, ... ] }

        // ── Sac à dos ──
        let bagInv = {
            echos:      {},   // { supertype: qty }
            plaques:    [],   // [{ id, name, quartier, desc }]
            objets:     [],   // [{ id, name, desc, qty }]
            parchemins: [],   // [{ id, name, desc }]
            boussoles:  [],   // [{ id, name, zone, desc, active }]
            // Dotation de départ vide : l'orbe ET les fournitures s'obtiennent sur
            // le terrain. Avec une de chaque en poche, l'échoppe du tutoriel ne
            // servait à rien et l'orbe n'était qu'une ligne de dialogue. Le
            // tutoriel pose les trois sources près du joueur, géolocalisation
            // active ou non (cf. _obSpawnTutorialResources).
            orbes:               0,
            lumens:              0,
            echoFoldersUnlocked: {},  // { cardId: true }
            pellicules:          0,   // révèle les entrées visuelles
            encre:               0,   // révèle les entrées textuelles
            cassettes:           0,   // révèle les entrées audio
        };
        let collectedDustPoints = [];

        let map = null;
        let playerMarker = null;
        let poiMarkers = [];
        let dustMarkers = [];
        let carnetResourceMarkers = [];
        let currentNearbyCarnetResource = null;
        let echoMarkers = [];
        let orbMarkers = [];
        let scrollMarkers = [];
        let lootMarkers = [];

        // §3.4 — Échos neutralisés pour le test 1 : masqués sur la carte et sans
        // interaction possible. Les 8 ECHO_POINTS restent dans le code (test 2).
        const ECHOES_DISABLED = true;
        let currentNearbyPOI = null;
        let currentNearbyDust = null;
        let currentNearbyEcho = null;
        let currentNearbyOrb = null;
        let currentNearbyScroll = null;
        let currentNearbyLoot = null;
        let collectedOrbs = [];
        let collectedLoots = [];

        // ── Système thématique ──
        // Réapparition des nébuleuses (tirage thématique d'un POI dont la carte locale
        // est collectée) : 48 h, pour qu'aucune ne revienne pendant une session de
        // test (David, 16/10). Le menu test peut toujours raccourcir le délai.
        let THEMATIC_COOLDOWN_MS = 48 * 3600 * 1000;
        let thematicState = {}; // { poiId: { drawnCardId, drawnAt, collected } }
        let currentNearbyThematic = null;
        let collectedScrolls = [];
        let currentNearbyInfo = null;

        // ─────────────────────────────────────────────────────────────
        // RESPAWN POI COLLECTABLES
        // ─────────────────────────────────────────────────────────────
        // Cooldown personnel (par défaut 3 min). Bouton de test pour ajuster.
        // Chaque ressource collectée note son timestamp dans poiCollectedAt[id].
        // Un tick périodique scanne et retire les ids dont le cooldown est expiré
        // des tableaux collected* concernés → ils respawnent silencieusement.
        // Délai par type (11/12, éditeur › Monde › Réapparition) ; le menu test peut
        // imposer un délai unique à tous (poiCooldownMs non nul).
        let poiCooldownMs = null;
        let poiCollectedAt = {};  // { [poiId]: timestamp }
        let bazarAchats = {};     // échoppes : { [id]: { t0, n: { pellicules, encre, cassettes } } } (M4, cf. panneaux-information.js)
        // Mapping id -> nom du tableau collected* à scruter pour le respawn.
        // Permet de retirer l'id du bon tableau quand le cooldown expire.
        // Rempli dynamiquement à chaque collecte (cf. markPoiCollected).
        let poiCollectedKind = {};  // { [poiId]: 'echoes' | 'dust' | 'orbs' | 'loots' | 'scrolls' | 'carnet' }
        const POI_KIND_ARRAYS = {
            echoes:  () => collectedEchoes,
            dust:    () => collectedDustPoints,
            orbs:    () => collectedOrbs,
            loots:   () => collectedLoots,
            scrolls: () => collectedScrolls,
            carnet:  () => collectedCarnetResources,
        };

        // À appeler à chaque collecte d'un POI ressource pour activer le cooldown
        function markPoiCollected(poiId, kind) {
            poiCollectedAt[poiId] = Date.now();
            poiCollectedKind[poiId] = kind;
            if (typeof saveProgress === 'function') saveProgress();
        }

        // Type de ressource → réglage de réapparition (MONDE.reapparition) et liste
        // de ses points (pour la condition de distance).
        const POI_KIND_REGLAGE = { dust: 'poussiere', orbs: 'orbe', scrolls: 'parchemin', loots: 'butin', carnet: 'ressource' };
        const POI_KIND_POINTS = {
            dust: () => DUST_POINTS, orbs: () => ORB_POINTS, scrolls: () => SCROLL_POINTS,
            loots: () => LOOT_POINTS, carnet: () => CARNET_RESOURCE_POINTS,
        };
        // Délai d'un point, en ms : tiré entre délaiMin et délaiMax, toujours le même
        // pour une même collecte (hachage id + instant : rien de plus à sauvegarder).
        function _poiDelaiMs(poiId, kind) {
            if (poiCooldownMs != null) return poiCooldownMs;
            const r = MONDE.reapparition[POI_KIND_REGLAGE[kind]];
            if (!r) return 3 * 60 * 1000;
            let h = 2166136261; const cle = poiId + ':' + poiCollectedAt[poiId];
            for (let i = 0; i < cle.length; i++) { h ^= cle.charCodeAt(i); h = Math.imul(h, 16777619); }
            const t = ((h >>> 0) % 1000) / 1000;
            return (r.delaiMin + (r.delaiMax - r.delaiMin) * t) * 60 * 1000;
        }
        // Condition de distance : le joueur doit s'être éloigné du point.
        function _poiAssezLoin(poiId, kind) {
            if (poiCooldownMs != null) return true;   // menu test : délai seul
            const r = MONDE.reapparition[POI_KIND_REGLAGE[kind]];
            if (!r || !r.distance || typeof playerPos !== 'object' || !playerPos) return true;
            const liste = POI_KIND_POINTS[kind] ? (POI_KIND_POINTS[kind]() || []) : [];
            const p = liste.find(x => x.id === poiId);
            if (!p || typeof p.lat !== 'number') return true;
            return getDistance(playerPos.lat, playerPos.lng, p.lat, p.lng) >= r.distance;
        }

        // Tick : retire les IDs dont le cooldown a expiré
        function tickPoiRespawn() {
            const now = Date.now();
            let changed = false;
            Object.keys(poiCollectedAt).forEach(poiId => {
                // Ressources du tutoriel (dust_tuto, orb_tuto…) : jamais de respawn,
                // sinon la section 12 les croit « pas prises » (lot 1.2) et elles
                // redeviennent collectables (lot 2.3). L'entrée est seulement purgée.
                if (/^(dust|orb)_tuto\d*$/.test(poiId)) {
                    delete poiCollectedAt[poiId];
                    delete poiCollectedKind[poiId];
                    return;
                }
                const kind = poiCollectedKind[poiId];
                if (now - poiCollectedAt[poiId] < _poiDelaiMs(poiId, kind)) return;
                if (!_poiAssezLoin(poiId, kind)) return;
                const getter = POI_KIND_ARRAYS[kind];
                if (getter) {
                    // Toutes les occurrences : une sauvegarde peut porter un doublon
                    // (ancien double tap), qui bloquait le respawn pour de bon.
                    const arr = getter();
                    let idx;
                    while ((idx = arr.indexOf(poiId)) >= 0) {
                        arr.splice(idx, 1);
                        changed = true;
                    }
                }
                // Poussière, orbes, butin : nouvelle position autour de l'ancre (M4).
                const typeAncre = { dust: 'poussiere', orbs: 'orbe', loots: 'butin' }[kind];
                if (typeAncre && POI_KIND_POINTS[kind]) {
                    const p = (POI_KIND_POINTS[kind]() || []).find(x => x.id === poiId);
                    if (p) {
                        ancrerPoint(p, typeAncre, now);
                        const liste = { dust: typeof dustMarkers !== 'undefined' ? dustMarkers : [], orbs: typeof orbMarkers !== 'undefined' ? orbMarkers : [], loots: typeof lootMarkers !== 'undefined' ? lootMarkers : [] }[kind];
                        const m = liste.find(x => (x.dust || x.orb || x.loot) === p);
                        if (m && m.marker) { try { m.marker.setLngLat([p.lng, p.lat]); } catch (e) {} }
                    }
                }
                delete poiCollectedAt[poiId];
                delete poiCollectedKind[poiId];
            });
            if (changed) {
                if (typeof saveProgress === 'function') saveProgress();
                // Rafraîchir l'affichage carte sans bruit pour le joueur. Toutes les
                // ressources : seuls les POI de cartes étaient réaffichés, une orbe
                // revenue restait cachée jusqu'à la collecte suivante du même type.
                [updatePOIVisibility, updateDustVisibility, updateEchoVisibility, updateOrbVisibility,
                 updateScrollVisibility, updateLootVisibility, updateCarnetResourceVisibility]
                    .forEach(f => { try { f(); } catch (e) {} });
            }
        }
        // Tick toutes les 10 secondes — assez réactif sans surcharger
        setInterval(tickPoiRespawn, 10 * 1000);

        // Bouton de test : ajuster le cooldown POI à la volée
        // ms = null : retour aux réglages du Monde (délai par type + distance).
        function setPoiCooldown(ms, label) {
            poiCooldownMs = ms;
            if (typeof showToast === 'function') showToast('⏱ Cooldown POI : ' + label);
            // Trigger immédiat pour purger d'éventuels POI qui passeraient sous le nouveau seuil
            tickPoiRespawn();
        }


        let selectedCollectionId = null;
        let currentTab = 'general';
        let selectedCard = null;

        let gpsWatchId = null;
        let gpsActive = false;

        let joystickActive = false;
        let _joyRAF = null;                     // boucle rAF du déplacement joystick
        let joystickDirection = { x: 0, y: 0 };


        // Init echo inventory
        Object.keys(SUPERTYPES).forEach(type => { bagInv.echos[type] = 0; });

        // ==================== INIT ====================

        function startApp() {
            initMap();
        }

        window.addEventListener('load', () => {
            // Reset rapide par URL : ouvrir …/app/?reset efface toute la sauvegarde
            // (utile pour retester le tuto sans passer par le menu, même bloqué dedans).
            if (/[?&]reset\b/.test(location.search)) {
                try { localStorage.clear(); } catch(e) {}
                try { sessionStorage.clear(); } catch(e) {}
                if ('serviceWorker' in navigator) {
                    navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(()=>{});
                }
                if ('caches' in window) {
                    caches.keys().then(ks => ks.forEach(k => caches.delete(k))).catch(()=>{});
                }
                // Recharger sans le paramètre reset après un court délai (laisse le temps au clear)
                setTimeout(() => {
                    const u = new URL(location.href);
                    u.searchParams.delete('reset');
                    u.searchParams.set('_r', Date.now());
                    location.replace(u.toString());
                }, 250);
                return; // ne pas démarrer l'app : on recharge proprement
            }
            startApp();
            BgMusic.init();   // musique d'ambiance : rien ne démarre ici
            setTimeout(() => {
                initJoystick();
                if (CONFIG.gps && isMobileDevice && 'geolocation' in navigator) {
                    setTimeout(startGPS, 500);
                } else {
                    // Pas de GPS lancé (ordinateur, API absente, démo assise) : joystick.
                    _geoDesactivee = true;
                    _updateJoystickVisibility();
                }
            }, 1500);
        });

        // ── Réglages de la version appliqués au contenu (étape 4b) ──
        // Appelé une fois, en tête d'initApp, quand tout le contenu est déclaré.
        // CONFIG.carteTutoriel : la carte locale désignée devient la carte du
        //   tutoriel (ob_tutorial_card) : nom, visuels, carnet, dialogues ; elle et
        //   son POI quittent le monde (démo : l'Office du Tourisme).
        // CONFIG.repliques : textes de remplacement du tutoriel (cf. _tutoDire),
        //   leur anglais rejoint I18N_EN.
        let _versionAdaptee = false;
        function _versionAdapter() {
            if (_versionAdaptee) return;
            _versionAdaptee = true;
            const id = CONFIG.carteTutoriel;
            if (id) {
                let carte = null;
                Object.values(COLLECTIONS).forEach(col => {
                    const i = (col.cards || []).findIndex(c => c.id === id);
                    if (i >= 0) carte = col.cards.splice(i, 1)[0];
                });
                if (carte) ['name', 'type', 'rarity', 'supertype', 'incipit', 'clueIcon', 'art', 'artByLevel']
                    .forEach(k => { if (k in carte) OB_TUTORIAL_CARD[k] = carte[k]; });
                for (let i = POIS.length - 1; i >= 0; i--) if (POIS[i].localCardId === id) POIS.splice(i, 1);
                [CARD_DIALOGUES, JSB_ENTRIES, CARD_FLAVOR_TEXTS, V2_CARD_META].forEach(t => {
                    if (t && t[id]) { t.ob_tutorial_card = t[id]; delete t[id]; }
                });
            }
            Object.values(CONFIG.repliques || {}).forEach(r => { if (r && r.fr && r.en) I18N_EN[r.fr] = r.en; });
        }
        // Remplace, dans une liste de répliques, celles que CONFIG.repliques réécrit.
        function _versionRepliques(lignes) {
            const rep = CONFIG.repliques || {};
            if (!Object.keys(rep).length) return lignes;
            return lignes.map(l => {
                const r = rep[l.line] || rep[l.html];
                if (!r) return l;
                const n = Object.assign({}, l);
                if (l.line !== undefined) n.line = r.fr; else n.html = r.fr;
                return n;
            });
        }

        function initApp() {
            _versionAdapter();
            loadProgress();
            _hubRefreshLockUI();
            console.log('[expLore] initApp après loadProgress — _obDone:', _obDone, 'poussière:', memorialDust);
            _perimetreAppliquer();
            // ── Langue : au tout premier lancement, on suspend le démarrage
            // le temps du choix. La suite reprend dans chooseLanguage().
            let _savedLang = null;
            try { _savedLang = localStorage.getItem(LANG_KEY); } catch(e) {}
            if (!_savedLang) {
                const _ov = document.getElementById('langSelectOverlay');
                if (_ov) { _ov.classList.add('show'); _langAttendInit = true; return; }
            }
            applyLanguage(_savedLang || 'fr');
            _accesPuisDemarrer();   // code d'accès du test, puis _initAppAfterLang
        }

        // Corps historique de initApp, appelé une fois la langue connue.
        function _initAppAfterLang() {
            if (!_obDone && _introBDSeen) {
                // Reprise après un rechargement en plein tutoriel (bascule de
                // langue) : la BD a déjà été vue, on ne la rejoue pas. Soit le
                // parcours guidé était en cours et on le reprend à son étape,
                // soit la carte tutoriel n'est pas encore collectée et on rend
                // son marqueur.
                if (_obGuide.active || _obAct2Done) {
                    // Test Bellecour : carte tutoriel collectée → reprise du
                    // tutoriel des sections 3 à 11 là où il en était (les
                    // ressources du tuto sont reposées si elles l'avaient été,
                    // cf. _tutoReprendre). Une sauvegarde de l'ancien parcours
                    // guidé (_obGuide.active) y est convertie.
                    _tutoReprendre();
                } else {
                    startOnboarding();
                }
            } else if (!_obDone) {
                // 05/12/2026 : le fond de l'intro animée couvre la mappe dès
                // maintenant ; sans lui, elle restait visible pendant l'attente.
                if (_introVariant === 'anim') {
                    const _i2 = document.getElementById('intro2Overlay');
                    if (_i2) _i2.classList.remove('hidden');
                }
                setTimeout(startIntroBD, 800);
            } else {
                // Tutoriel déjà fait — masquer tous les overlays onboarding
                _obSkipBtnShow(false);
                document.getElementById('vnOverlay').classList.remove('show');
            }
            // Hub du QG : chute du cadenas restée en attente (rechargement)
            if (_hubPadlockPopPending) setTimeout(_hubPlayPadlockPop, 1200);
            // Sync UI après chargement
            document.getElementById('dustCounter').textContent = memorialDust;
            const studioEl = document.getElementById('studioDustCounter');
            if (studioEl) studioEl.textContent = memorialDust;
            // Déclencher les tirages thématiques au chargement
            refreshThematicDraws();
            scheduleNextMidnightDraw();
            startThematicInterval();
            updatePOIVisibility();
            updateDustVisibility();
            updateEchoVisibility();
            updateOrbVisibility();
            if (typeof _capUpdate === 'function') _capUpdate();
            updateScrollVisibility();
            updateLootVisibility();
            updateCarnetResourceVisibility();
            setTimeout(() => {
                _capStart();
                const weather = getSimulatedWeather();
                const hour = getSimulatedHour();
                const condKey = weather || (hour >= 22 || hour < 6 ? 'night' : hour >= 6 && hour < 9 ? 'dawn' : hour >= 9 && hour < 19 ? 'day' : 'dusk');
                _applyCaptureLayers(condKey);
            }, 500);
            updateProgressionHUD();
            updateAvatarMenuXP();
            updateCameraHUD();
            _appReady = true;
            console.log('[expLore] App prête — _obDone:', _obDone, 'poussière:', memorialDust);
            // Sauvegarde automatique
            setInterval(() => { if (_appReady) saveProgress(); }, 3000);
            // Mise à jour du journal de quête
            setInterval(() => { if (_appReady) { updateQuestJournalBadge(); updateQuestCompass(); } }, 2000);
            setInterval(() => { if (_appReady) updateQuestCompass(); }, 500);
            updateQuestJournalBadge();
            updateQuestCompass();
        }

        function initMap() {
            playerPos = { ...LYON_CENTER };
            document.getElementById('dustCounter').textContent = memorialDust;
            createMap();
        }

        const STYLE_URL = 'https://tiles.openfreemap.org/styles/bright';
        const STYLE_REPLI = { version: 8, sources: {}, layers: [
            { id: 'fond-repli', type: 'background', paint: { 'background-color': '#efe9dc' } },
        ] };

        function createMap() {
            // no token needed for MapLibre+OpenFreeMap
            // maplibregl is free and open source = 'pk.eyJ1IjoibWFwYm94IiwiYSI6ImNpejY4M29iazA2Z28yMzJoMGoxaWNhbzAifQ.az9JUrQP7klCgD3W-ueILQ';

            map = new maplibregl.Map({
                container: 'map',
                style: STYLE_URL,
                transformRequest: (url, resourceType) => {
                    // Ensure HTTPS for all tile requests (GitHub Pages requires it)
                    if (url.startsWith('http://')) {
                        return { url: url.replace('http://', 'https://') };
                    }
                },
                // Même cadrage que le suivi (joueur décalé vers le bas de l'écran) :
                // sans le décalage nord, le premier pas faisait sauter la caméra.
                // Caméra façon Pokémon GO (16/11) : centre = joueur, décalé à
                // l'écran par le padding posé juste après la création.
                center: [playerPos.lng, playerPos.lat],
                zoom: CAM_ZOOM_DEFAUT,
                pitch: _camPitch(CAM_ZOOM_DEFAUT),
                bearing: CAP_INITIAL,
                attributionControl: false,
                maxPitch: 75,
                maxZoom: 22
            });

            map.addControl(new maplibregl.AttributionControl({ compact: true }));
            map.setPadding(_camPadding());
            map.on('resize', () => { if (!_viewTransition) map.setPadding(_camPadding()); });

            // Ciel et brume à l'horizon (16/11, façon Pokémon GO). MapLibre 4.4 n'a
            // pas encore setSky (version 5) : au-delà de la carte, le canvas est
            // transparent, le ciel est donc un dégradé CSS derrière lui. La brume est
            // une bande posée sur la limite de la carte (MapLibre s'arrête à 85 % de
            // l'horizon, cf. transform.getHorizon), au-dessus du canvas et sous les
            // marqueurs proches.
            map.getContainer().style.background = 'linear-gradient(to bottom, #7ec8ef 0%, #bfe1f3 25%, #e6f1f7 45%)';
            const _brume = document.createElement('div');
            _brume.style.cssText = 'position:absolute;left:0;right:0;top:0;pointer-events:none;z-index:1;display:none;';
            map.getCanvasContainer().appendChild(_brume);
            let _brumeY = null;
            const _majBrume = () => {
                let y = -1;
                if (map.getPitch() > 45 && typeof map.transform.getHorizon === 'function') {
                    const pad = map.getPadding(), H = map.getCanvas().clientHeight;
                    y = Math.round((pad.top + H - pad.bottom) / 2 - map.transform.getHorizon() / 0.85);
                }
                if (y === _brumeY) return;
                _brumeY = y;
                if (y < 0) { _brume.style.display = 'none'; return; }
                _brume.style.display = '';
                _brume.style.height = (y + 80) + 'px';
                _brume.style.background = 'linear-gradient(to bottom, rgba(230,241,247,0) 0px, rgba(233,239,242,0.95) '
                    + y + 'px, rgba(233,239,242,0) ' + (y + 80) + 'px)';
            };
            map.on('move', _majBrume);
            map.on('resize', _majBrume);
            map.once('load', _majBrume);

            // ── Repli hors ligne du style de carte (test 2) ──
            // Tout le jeu s'initialise dans map.on('load') (sauvegarde comprise), et
            // 'load' n'arrive jamais si le style OpenFreeMap ne se télécharge pas
            // (réseau coupé : sa réponse n'est pas mise en cache par sw.js). On bascule
            // alors sur un fond uni : sans réseau il n'y a pas de tuiles de toute façon,
            // la mappe reste jouable (marqueurs, zones, périmètre) et la partie se charge.
            let _styleRecu = false, _styleRepli = false;
            map.once('styledata', () => { _styleRecu = true; });
            const _basculerStyle = (raison) => {
                if (_styleRecu || _styleRepli) return;
                _styleRepli = true;
                console.warn('[expLore] style de carte indisponible (' + raison + ') → fond uni');
                journalEvenement('carte_style_repli', { raison, en_ligne: navigator.onLine !== false });
                map.setStyle(STYLE_REPLI);
                // Playtest 15/11 : le fond uni restait toute la session. On retente
                // le vrai style toutes les 30 s et au retour du réseau.
                _styleReessai = setInterval(_retenterStyle, 30000);
                window.addEventListener('online', _retenterStyle);
            };
            let _styleReessai = null, _styleRetabli = false, _styleEssaiEnCours = false;
            const _retenterStyle = () => {
                if (!_styleRepli || _styleRetabli || _styleEssaiEnCours) return;
                _styleEssaiEnCours = true;
                fetch(STYLE_URL, { cache: 'no-store' })
                    .then(r => r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))
                    .then(style => {
                        if (_styleRetabli) return;
                        _styleRetabli = true;
                        clearInterval(_styleReessai);
                        window.removeEventListener('online', _retenterStyle);
                        // Les calques et sources ajoutés par le jeu (zones, périmètre,
                        // quêtes, halo GPS…) passent par-dessus le vrai fond.
                        map.setStyle(style, { diff: false, transformStyle: (prec, suiv) => {
                            if (!prec) return suiv;
                            const sources = Object.assign({}, suiv.sources);
                            Object.keys(prec.sources || {}).forEach(k => { if (!sources[k]) sources[k] = prec.sources[k]; });
                            const jeu = (prec.layers || []).filter(l => l.id !== 'fond-repli');
                            return Object.assign({}, suiv, { sources, layers: suiv.layers.concat(jeu) });
                        } });
                        console.log('[expLore] style de carte rétabli');
                        journalEvenement('carte_style_retabli', {});
                    })
                    .catch(() => {})
                    .finally(() => { _styleEssaiEnCours = false; });
            };
            map.on('error', e => {
                if (!_styleRecu && e && e.error && /style|Failed to fetch|NetworkError/i.test(String(e.error.message || e.error))) {
                    _basculerStyle('erreur');
                }
            });
            // B8 (19/10) : en 4G faible, 10 s ne suffisent pas toujours et le fond uni
            // restait pour toute la session. En ligne, on patiente jusqu'à 20 s ;
            // hors ligne, on bascule tout de suite au premier délai.
            let _styleAttenteMs = 0;
            const _attendreStyle = () => {
                _styleAttenteMs += 10000;
                if (navigator.onLine !== false && _styleAttenteMs < 20000) { setTimeout(_attendreStyle, 10000); return; }
                _basculerStyle('délai');
            };
            setTimeout(_attendreStyle, 10000);

            // ── Verrouiller totalement la caméra (style Pokémon GO / DQ Walk) ──
            // Le joueur ne peut ni zoomer, ni faire pivoter, ni déplacer la caméra
            map.scrollZoom.disable();
            map.boxZoom.disable();
            map.doubleClickZoom.disable();
            map.touchZoomRotate.disable();
            map.dragPan.disable();
            map.dragRotate.disable();
            map.keyboard.disable();
            // Là où le pan est permis (vue d'ensemble), un glissement au doigt coupe
            // le suivi GPS ; le bouton « recentrer » le rétablit.
            map.on('dragstart', e => { if (e.originalEvent) _geoCouperSuivi(); });
            // Doigt posé sur une carte déplaçable : la caméra GPS s'efface, sinon son
            // repositionnement à chaque image annule le geste avant qu'il ne démarre.
            const _doigt = v => () => { _geoDoigtPose = v && map.dragPan.isEnabled(); };
            ['touchstart', 'mousedown'].forEach(t => map.getCanvasContainer().addEventListener(t, _doigt(true), { passive: true }));
            ['touchend', 'touchcancel', 'mouseup'].forEach(t => window.addEventListener(t, _doigt(false), { passive: true }));

            // ── Gestes caméra façon Pokémon GO (test2, 16/11) ──
            // Vue proche seulement (la vue d'ensemble garde les gestes MapLibre) :
            // deux doigts = pincer pour zoomer + tourner ; un doigt qui glisse fait
            // tourner la mappe autour du joueur ; molette = zoom (ordinateur).
            // Jamais de pan : _camAppliquer recentre toujours sur le joueur.
            (function _camGestes() {
                const cont = map.getCanvasContainer();
                cont.style.touchAction = 'none';
                const doigts = new Map();
                let g = null, finGeste = 0;
                const permis = () => _mapViewMode === 'close' && !_viewTransition && !_cameraMoving;
                const pt = e => { const r = cont.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
                const joueurEcran = () => map.project(_dispLat != null ? [_dispLng, _dispLat] : [playerPos.lng, playerPos.lat]);
                // (Re)prise du geste à chaque doigt posé ou levé : pas de saut.
                const ancrer = () => {
                    const p = [...doigts.values()], b0 = map.getBearing(), z0 = map.getZoom();
                    if (p.length >= 2) {
                        g = { deux: true, actif: true, b0, z0,
                              d0: Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y) || 1,
                              a0: Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x) };
                    } else if (p.length === 1) {
                        const j = joueurEcran();
                        g = { deux: false, actif: false, b0, z0, x0: p[0].x, y0: p[0].y,
                              a0: Math.atan2(p[0].y - j.y, p[0].x - j.x) };
                    } else g = null;
                };
                cont.addEventListener('pointerdown', e => {
                    if (!permis()) return;
                    doigts.set(e.pointerId, pt(e));
                    ancrer();
                });
                cont.addEventListener('pointermove', e => {
                    if (!g || !doigts.has(e.pointerId) || !permis()) return;
                    doigts.set(e.pointerId, pt(e));
                    const p = [...doigts.values()];
                    let z = g.z0, b = g.b0;
                    if (g.deux && p.length >= 2) {
                        z = g.z0 + Math.log2(Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y) / g.d0);
                        b = g.b0 - (Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x) - g.a0) * 180 / Math.PI;
                    } else if (!g.deux) {
                        if (!g.actif && Math.hypot(p[0].x - g.x0, p[0].y - g.y0) < 12) return;   // simple tap
                        g.actif = true;
                        const j = joueurEcran();
                        b = g.b0 - (Math.atan2(p[0].y - j.y, p[0].x - j.x) - g.a0) * 180 / Math.PI;
                    } else return;
                    _camAppliquer(z, b);
                });
                const lever = e => {
                    if (!doigts.delete(e.pointerId)) return;
                    if (g && g.actif) finGeste = Date.now();
                    ancrer();
                };
                ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => cont.addEventListener(t, lever));
                // Un glissement qui a tourné la mappe ne doit pas ouvrir le marqueur
                // sous le doigt au moment où on le lève.
                cont.addEventListener('click', e => {
                    if (Date.now() - finGeste < 350) { e.stopPropagation(); e.preventDefault(); }
                }, true);
                cont.addEventListener('wheel', e => {
                    if (!permis()) return;
                    e.preventDefault();
                    _camAppliquer(map.getZoom() - e.deltaY * 0.0025, map.getBearing());
                }, { passive: false });
            })();

            // ── Perspective et lisibilité des marqueurs (test2, 16/11) ──
            // 1. Taille selon la profondeur : un marqueur au loin rapetisse comme le
            //    sol sous lui (rapport des pixels par mètre, perpendiculairement à la
            //    vue, entre son point et celui du joueur). Recalculé quand la caméra
            //    bouge seulement.
            // 2. Ombre au sol, écrasée par l'inclinaison (--sol-y = cos du pitch).
            // 3. À portée : onde dorée au sol, éclat, flottement. Hors de portée :
            //    calme (animations en pause) et un peu atténué. Les cercles au sol
            //    suivent (forts à portée, très légers sinon).
            // 4. Onde qui part des pieds du joueur.
            // Animations en transform/opacity seulement (compositeur) : la mappe
            // n'est jamais redessinée pour elles.
            (function _profondeur() {
                const st = document.createElement('style');
                st.textContent =
                    '.prof-env{position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0;transition:opacity .4s;}'
                  + '.prof-ombre,.prof-anneau{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:-1;}'
                  + '.prof-ombre::before{content:"";position:absolute;left:-24px;top:-24px;width:48px;height:48px;border-radius:50%;'
                  +   'background:radial-gradient(closest-side,rgba(24,16,48,.34),rgba(24,16,48,0));transform:scaleY(var(--sol-y,.4));}'
                  + '.prof-anneau{display:none;}'
                  + '.prof-anneau::before,.prof-anneau::after{content:"";position:absolute;left:-40px;top:-40px;width:80px;height:80px;'
                  +   'border-radius:50%;border:2px solid rgba(255,226,140,.95);box-shadow:0 0 12px rgba(255,214,110,.75);'
                  +   'opacity:0;animation:profOnde 1.8s ease-out infinite;}'
                  + '.prof-anneau::after{animation-delay:.9s;}'
                  + '@keyframes profOnde{0%{transform:scaleY(var(--sol-y,.4)) scale(.3);opacity:.95}100%{transform:scaleY(var(--sol-y,.4)) scale(1.1);opacity:0}}'
                  + '.maplibregl-marker.a-portee .prof-anneau{display:block;}'
                  + '.maplibregl-marker.a-portee .prof-env>:first-child{filter:drop-shadow(0 0 7px rgba(255,222,130,.9)) brightness(1.1);}'
                  + '.maplibregl-marker.hors-portee .prof-env{opacity:.82;}'
                  + '.maplibregl-marker.hors-portee .prof-env *{animation-play-state:paused !important;}'
                  + '.joueur-onde{position:absolute;left:50%;top:100%;width:0;height:0;pointer-events:none;z-index:-1;}'
                  + '.joueur-onde::before,.joueur-onde::after{content:"";position:absolute;'
                  +   'left:calc(var(--onde-r,60px) * -1);top:calc(var(--onde-r,60px) * -1);'
                  +   'width:calc(var(--onde-r,60px) * 2);height:calc(var(--onde-r,60px) * 2);border-radius:50%;'
                  +   'border:2px solid rgba(167,139,250,.8);opacity:0;animation:joueurOnde 3.2s ease-out infinite;}'
                  + '.joueur-onde::after{animation-delay:1.6s;}'
                  // Ombre au sol sous les pieds de l'avatar (17/11) : sa largeur suit
                  // l'avatar, sa hauteur est écrasée par l'inclinaison comme celle des marqueurs.
                  + '.joueur-ombre{position:absolute;left:50%;top:100%;width:90%;aspect-ratio:1;pointer-events:none;z-index:-1;'
                  +   'border-radius:50%;background:radial-gradient(closest-side,rgba(24,16,48,.42),rgba(24,16,48,0));'
                  +   'transform:translate(-50%,-50%) scaleY(var(--sol-y,.4));}'
                  + '@keyframes joueurOnde{0%{transform:scaleY(var(--sol-y,.4)) scale(.12);opacity:.85}100%{transform:scaleY(var(--sol-y,.4)) scale(1);opacity:0}}';
                document.head.appendChild(st);

                const conteneur = map.getContainer();
                // Types de marqueurs : liste, objet porteur des coordonnées, rayon, source des cercles.
                const TYPES = () => [
                    [typeof poiMarkers !== 'undefined' ? poiMarkers : [], m => m.poi, m => _poiRadius(m.poi), 'poi-circles'],
                    [typeof dustMarkers !== 'undefined' ? dustMarkers : [], m => m.dust, () => DUST_RADIUS, 'dust-circles'],
                    [typeof echoMarkers !== 'undefined' ? echoMarkers : [], m => m.echo, () => ECHO_RADIUS, 'echo-circles'],
                    [typeof orbMarkers !== 'undefined' ? orbMarkers : [], m => m.orb, () => ORB_RADIUS, 'orb-circles'],
                    [typeof scrollMarkers !== 'undefined' ? scrollMarkers : [], m => m.scroll, () => SCROLL_RADIUS, 'scroll-circles'],
                    [typeof lootMarkers !== 'undefined' ? lootMarkers : [], m => m.loot, () => SCROLL_RADIUS, 'loot-circles'],
                    [typeof carnetResourceMarkers !== 'undefined' ? carnetResourceMarkers : [], m => m.pt, () => CARNET_RESOURCE_RADIUS, 'carnet-resource-circles'],
                    [typeof infoMarkers !== 'undefined' ? infoMarkers : [], m => m.info, () => INFO_RADIUS, null],
                    [typeof bazarMarkers !== 'undefined' ? bazarMarkers : [], m => m.bazar, () => 30, null],
                    [typeof panneauMarkers !== 'undefined' ? panneauMarkers : [], m => m.pan, () => PANNEAU_RADIUS, null],
                ];
                // Enveloppe posée au point du sol (le marqueur fait 0 × 0) : le visuel
                // reste son premier enfant, l'ombre et l'onde passent dessous.
                const envelopper = el => {
                    let e = el.firstElementChild;
                    if (e && e.classList.contains('prof-env')) return e;
                    e = document.createElement('div');
                    e.className = 'prof-env';
                    while (el.firstChild) e.appendChild(el.firstChild);
                    ['prof-ombre', 'prof-anneau'].forEach(c => { const d = document.createElement('div'); d.className = c; e.appendChild(d); });
                    el.appendChild(e);
                    return e;
                };
                // Pixels par mètre au sol, perpendiculairement à la vue (sans raccourci de profondeur).
                const pxParMetre = (lng, lat) => {
                    const az = (map.getBearing() + 90) * Math.PI / 180;
                    const a = map.project([lng, lat]);
                    const b = map.project([lng + 10 * Math.sin(az) / (111320 * Math.cos(lat * Math.PI / 180)),
                                           lat + 10 * Math.cos(az) / 111320]);
                    return Math.hypot(b.x - a.x, b.y - a.y) / 10;
                };
                const joueur = () => (gpsActive && GeoEngine.getDisplay()) || playerPos;

                let attente = false;
                const majProfondeur = () => {
                    attente = false;
                    if (!map || !playerPos) return;
                    const pitch = map.getPitch();
                    conteneur.style.setProperty('--sol-y', Math.max(0.2, Math.cos(pitch * Math.PI / 180)).toFixed(3));
                    const j = joueur();
                    const ref = pxParMetre(j.lng, j.lat) || 1;
                    // Onde du joueur : 30 m de rayon, la portée des ressources.
                    const av = document.getElementById('playerAvatar');
                    if (av) {
                        if (!av.querySelector('.joueur-onde')) { const o = document.createElement('div'); o.className = 'joueur-onde'; av.appendChild(o); }
                        if (!av.querySelector('.joueur-ombre')) { const o = document.createElement('div'); o.className = 'joueur-ombre'; av.appendChild(o); }
                        av.style.setProperty('--onde-r', Math.round(Math.min(160, 30 * ref)) + 'px');
                    }
                    // Zoom (17/11, façon Pokémon GO) : en vue proche, les POI grossissent
                    // aussi en zoomant, un peu moins vite que la mappe (×1,68 par niveau),
                    // taille d'origine au zoom de départ.
                    const fz = (typeof _mapViewMode !== 'undefined' && _mapViewMode === 'close')
                        ? Math.pow(2, (map.getZoom() - CAM_ZOOM_DEFAUT) * 0.75) : 1;
                    // Horizon (17/11) : un point au-delà est projeté dans le ciel par
                    // MapLibre ; son marqueur flottait au-dessus de l'horizon. Masqué
                    // tant que son point n'est pas sous la ligne d'horizon.
                    let horizonY = -Infinity;
                    if (pitch > 45 && typeof map.transform.getHorizon === 'function') {
                        const pad = map.getPadding(), Hc = map.getCanvas().clientHeight;
                        horizonY = (pad.top + Hc - pad.bottom) / 2 - map.transform.getHorizon() + 8;
                    }
                    for (const [liste, obj] of TYPES()) {
                        for (const m of liste) {
                            if (!m || !m.el || m.el.style.display === 'none') continue;
                            const o = obj(m);
                            if (!o || o.lat == null) continue;
                            const env = envelopper(m.el);
                            const auCiel = map.project([o.lng, o.lat]).y < horizonY ? 'hidden' : '';
                            if (env.style.visibility !== auCiel) env.style.visibility = auCiel;
                            const s = pitch < 5 ? 1 : Math.max(0.3, Math.min(2.6, fz * Math.max(0.35, Math.min(1.25, pxParMetre(o.lng, o.lat) / ref))));
                            const val = s.toFixed(2);
                            if (env.style.scale !== val) env.style.scale = val;
                        }
                    }
                };
                const demander = () => { if (!attente) { attente = true; requestAnimationFrame(majProfondeur); } };
                map.on('move', demander);
                map.on('load', demander);

                // Portée : toutes les secondes (le joueur bouge sans que la caméra bouge).
                const etatsCercles = {};
                const majPortee = () => {
                    if (!map || !playerPos) return;
                    for (const [liste, obj, rayon, source] of TYPES()) {
                        for (const m of liste) {
                            if (!m || !m.el) continue;
                            const o = obj(m);
                            if (!o || o.lat == null) continue;
                            const ok = m.el.style.display !== 'none'
                                && _aPortee(getDistance(playerPos.lat, playerPos.lng, o.lat, o.lng), rayon(m));
                            envelopper(m.el);
                            m.el.classList.toggle('a-portee', ok);
                            m.el.classList.toggle('hors-portee', !ok);
                            if (source && o.id != null && map.getSource(source)) {
                                const cle = source + '|' + o.id;
                                if (etatsCercles[cle] !== ok) {
                                    etatsCercles[cle] = ok;
                                    try { map.setFeatureState({ source, id: o.id }, { portee: ok }); } catch (e) {}
                                }
                            }
                        }
                    }
                };
                setInterval(majPortee, 1000);

                // Cercles au sol : la valeur posée par le jeu (couleurs jour/nuit
                // comprises, cf. _applyCaptureLayers) devient celle « à portée » ;
                // hors de portée, elle tombe au quart, et le trait s'affine.
                const CERCLES = ['poi-capture-circles', 'dust-capture-circles', 'echo-capture-circles', 'orb-circles',
                                 'scroll-circles', 'loot-circles', 'carnet-resource-circles'];
                const base = {};
                const cerclesPortee = () => {
                    const enPortee = ['boolean', ['feature-state', 'portee'], false];
                    const regler = (id, prop, facteur, horsMin) => {
                        if (!map.getLayer(id)) return;
                        const v = map.getPaintProperty(id, prop);
                        if (typeof v === 'number') base[id + prop] = v;
                        const b = base[id + prop];
                        if (typeof b !== 'number') return;
                        map.setPaintProperty(id, prop, ['case', enPortee, b, horsMin != null ? Math.min(b, horsMin) : b * facteur]);
                    };
                    CERCLES.forEach(id => {
                        regler(id, 'fill-opacity', 0);           // hors de portée : rien (16/11)
                        regler(id + '-stroke', 'line-opacity', 0);
                        regler(id + '-stroke', 'line-width', 1, 1);
                    });
                };
                if (typeof _applyCaptureLayers === 'function') {
                    const _appliquerAvant = _applyCaptureLayers;
                    _applyCaptureLayers = function (k) { _appliquerAvant(k); try { cerclesPortee(); } catch (e) {} };
                }
                map.on('load', () => { try { cerclesPortee(); } catch (e) {} majPortee(); });
            })();

            // ---- Player marker (HTML element) ----
            const playerEl = document.createElement('div');
            playerEl.id = 'playerAvatar';
            playerEl.style.cssText = 'width:36px;height:68px;cursor:default;position:relative;z-index:10;';
            playerEl.innerHTML = `

                <svg id="avatarSvg" width="36" height="48" viewBox="0 0 36 48"
                    xmlns="http://www.w3.org/2000/svg" style="display:block;overflow:visible;
                    filter:drop-shadow(0 3px 0 rgba(0,0,0,0.4)) drop-shadow(0 0 6px rgba(255,255,255,0.25));">
                    ${construireAvatar(tenueAvatar, 'carte')}
                </svg>`;
            playerMarker = new maplibregl.Marker({ element: playerEl, anchor: 'center', offset: [0, 0] })
                .setLngLat([playerPos.lng, playerPos.lat])
                .addTo(map);

            // ---- POI markers (card icon + capture radius circle) ----
            // Add GeoJSON source + layer inside load event
            map.on('load', () => { initApp();

            // ── Style Dragon Quest Walk — recolorisation des couches ──
            // ── Style carte neutre et moderne ──
            const styleColors = () => {
                const layers = map.getStyle().layers;
                layers.forEach(layer => {
                    const id = layer.id;
                    // Fond — blanc cassé très neutre
                    if (layer.type === 'background') {
                        try { map.setPaintProperty(id, 'background-color', '#F2F0EB'); } catch(e){}
                    }
                    // Parcs — vert sauge doux
                    if (/landuse|grass|park|green|meadow|farmland|scrub|wood|forest|nature|garden/.test(id) && layer.type === 'fill') {
                        try { map.setPaintProperty(id, 'fill-color', '#D4E6C3'); } catch(e){}
                    }
                    // Eau — bleu gris neutre
                    if (/water|river|lake|ocean|sea/.test(id) && layer.type === 'fill') {
                        try { map.setPaintProperty(id, 'fill-color', '#B8D4E8'); } catch(e){}
                    }
                    if (/water|river|lake|ocean|sea/.test(id) && layer.type === 'line') {
                        try { map.setPaintProperty(id, 'line-color', '#A0C4DC'); } catch(e){}
                    }
                    // Routes — blanc pur, casings gris très clair
                    if (/road|street|highway|motorway|trunk|primary|secondary/.test(id) && layer.type === 'line') {
                        if (/casing|outline|border/.test(id)) {
                            try { map.setPaintProperty(id, 'line-color', '#D8D4CC'); } catch(e){}
                        } else {
                            try { map.setPaintProperty(id, 'line-color', '#FFFFFF'); } catch(e){}
                        }
                    }
                    // Chemins / trottoirs
                    if (/path|footway|cycleway|track|service/.test(id) && layer.type === 'line') {
                        try { map.setPaintProperty(id, 'line-color', '#E8E4DC'); } catch(e){}
                    }
                    // Bâtiments — beige chaud, comme la référence
                    if (/building/.test(id) && layer.type === 'fill') {
                        try { map.setPaintProperty(id, 'fill-color', '#D4C4A8'); } catch(e){}
                        try { map.setPaintProperty(id, 'fill-outline-color', '#B8A888'); } catch(e){}
                    }
                    // Zones urbaines / résidentielles
                    if (/residential|urban|suburb|commercial|industrial/.test(id) && layer.type === 'fill') {
                        try { map.setPaintProperty(id, 'fill-color', '#EAE6DE'); } catch(e){}
                    }
                    // Labels — gris foncé neutre
                    if (layer.type === 'symbol') {
                        try { map.setPaintProperty(id, 'text-color', '#3A3830'); } catch(e){}
                        try { map.setPaintProperty(id, 'text-halo-color', '#F2F0EB'); } catch(e){}
                        try { map.setPaintProperty(id, 'text-halo-width', 1.5); } catch(e){}
                    }
                });
            };
            styleColors();
            map.on('styledata', styleColors);

            // Pas de filtre CSS — le style parle seul
            setTimeout(() => {
                const canvas = document.querySelector('.maplibregl-canvas');
                if (canvas) canvas.style.filter = 'none';
            }, 500);
            // ── Calibrated capture zone circles (exact meters → pixels at Lyon lat 45.76°) ──
            // POI: 50m, Dust: 30m, Echo: 30m
            // Pixel formula: meters * 512 * 2^zoom * cos(45.76°) / (2π * 6378137)

            // ── Périmètre de test (informatif) ──
            // Inséré AVANT les layers de POI → rendu en dessous d'eux, au-dessus
            // du fond de carte. Ne filtre rien : purement visuel. Halo doré large et
            // flou, voile léger, trait net, et un libellé « Zone du test ».
            map.addSource('test-perimeter', {
                type: 'geojson',
                data: TEST_PERIMETER
            });
            map.addLayer({
                id: 'perimeter-fill',
                type: 'fill',
                source: 'test-perimeter',
                paint: { 'fill-color': '#C89039', 'fill-opacity': 0.07 }
            });
            map.addLayer({
                id: 'perimeter-halo',
                type: 'line',
                source: 'test-perimeter',
                paint: { 'line-color': '#F2C265', 'line-opacity': 0.5, 'line-width': 18, 'line-blur': 10 }
            });
            // Liseré sombre sous le trait doré : lisible sur fond clair comme sombre
            map.addLayer({
                id: 'perimeter-casing',
                type: 'line',
                source: 'test-perimeter',
                paint: { 'line-color': '#3B2A10', 'line-opacity': 0.7, 'line-width': 5 }
            });
            map.addLayer({
                id: 'perimeter-line',
                type: 'line',
                source: 'test-perimeter',
                paint: { 'line-color': '#F2C265', 'line-opacity': 0.95, 'line-width': 2.6, 'line-dasharray': [4, 2] }
            });
            _perimetreCreerLibelle();
            _perimetreAppliquer();

            // ── Zones pré-définies (v3, §2.3) ──
            // Au-dessus du périmètre, sous les POI. Contour pointillé doré + label nom·%.
            map.addSource('test-zones', {
                type: 'geojson',
                data: buildZonesGeoJSON()
            });
            // Fond vert discret pour une zone complétée (100%).
            map.addLayer({
                id: 'zones-fill-done',
                type: 'fill',
                source: 'test-zones',
                paint: {
                    'fill-color': '#2E9E54',
                    'fill-opacity': ['case', ['==', ['get', 'percentage'], 100], 0.10, 0]
                }
            });
            map.addLayer({
                id: 'zones-line',
                type: 'line',
                source: 'test-zones',
                paint: {
                    'line-color': ['case', ['==', ['get', 'percentage'], 100], '#2E7D46', '#9B6D2E'],
                    'line-opacity': 0.65,
                    'line-width': 1.6,
                    'line-dasharray': [3, 2]
                }
            });
            // Labels de zone = badges HTML (nom + barre + %), plus lisibles qu'un label
            // MapLibre. Créés par initZoneBadges(), mis à jour par updateZoneBadges().

            // Points-souvenirs (v3, §3.4) : couche retirée de la carte le 25/11 (points
            // rémanents incompris). Les données restent enregistrées : la jauge s'en sert.

            map.addSource('poi-circles', { promoteId: 'id',   // état « à portée » par feature (16/11)
                type: 'geojson',
                data: { type: 'FeatureCollection', features: [] }
            });
            map.addLayer({
                id: 'poi-capture-circles',
                type: 'fill',
                source: 'poi-circles',
                layout: { visibility: 'none' },
                paint: {
                    'fill-color': ['match', ['get', 'status'],
                        'thematic_available', '#F59E0B',
                        'cooldown', '#9CA3AF', '#A78BFA'],
                    'fill-opacity': 0.13
                }
            });
            map.addLayer({
                id: 'poi-capture-circles-stroke',
                type: 'line',
                source: 'poi-circles',
                layout: { visibility: 'none' },
                paint: {
                    'line-color': ['match', ['get', 'status'],
                        'thematic_available', '#F59E0B',
                        'cooldown', '#9CA3AF', '#A78BFA'],
                    'line-opacity': 0.95,
                    'line-width': 2.5
                }
            });

            // Petit disque concentrique central (rayon ~8m)
            map.addSource('poi-dot-source', {
                type: 'geojson',
                data: { type: 'FeatureCollection', features: [] }
            });
            map.addLayer({
                id: 'poi-dot-fill',
                type: 'fill',
                source: 'poi-dot-source',
                layout: { visibility: 'none' },
                paint: {
                    'fill-color': ['match', ['get', 'status'],
                        'thematic_available', '#F59E0B',
                        'cooldown', '#9CA3AF', '#A78BFA'],
                    'fill-opacity': 0.75
                }
            });
            map.addLayer({
                id: 'poi-dot-stroke',
                type: 'line',
                source: 'poi-dot-source',
                layout: { visibility: 'none' },
                paint: {
                    'line-color': ['match', ['get', 'status'],
                        'thematic_available', '#FFE580',
                        'cooldown', '#D1D5DB', '#C4B5FD'],
                    'line-opacity': 1.0,
                    'line-width': 1.5
                }
            });

            // Dust circles (30m)
            map.addSource('dust-circles', { promoteId: 'id',   // état « à portée » par feature (16/11)
                type: 'geojson',
                data: {
                    type: 'FeatureCollection',
                    features: DUST_POINTS.map(d => ({
                        type: 'Feature',
                        properties: { id: d.id, lng: d.lng, lat: d.lat },
                        geometry: { type: 'Polygon', coordinates: [_geoEllipse(d.lng, d.lat, 30, ISOMETRIC_TILT)] }
                    }))
                }
            });
            map.addLayer({
                id: 'dust-capture-circles',
                type: 'fill',
                source: 'dust-circles',
                layout: { visibility: 'none' },
                paint: { 'fill-color': '#A855F7', 'fill-opacity': 0.08 }
            });
            map.addLayer({
                id: 'dust-capture-circles-stroke',
                type: 'line',
                source: 'dust-circles',
                layout: { visibility: 'none' },
                paint: { 'line-color': '#A855F7', 'line-opacity': 0.75, 'line-width': 2 }
            });

            // Echo circles (30m) — ellipses
            map.addSource('echo-circles', { promoteId: 'id',   // état « à portée » par feature (16/11)
                type: 'geojson',
                data: {
                    type: 'FeatureCollection',
                    features: ECHO_POINTS.map(e => ({
                        type: 'Feature',
                        properties: { id: e.id, supertype: e.supertype, lng: e.lng, lat: e.lat },
                        geometry: { type: 'Polygon', coordinates: [_geoEllipse(e.lng, e.lat, 30, ISOMETRIC_TILT)] }
                    }))
                }
            });
            map.addLayer({
                id: 'echo-capture-circles',
                type: 'fill',
                source: 'echo-circles',
                layout: { visibility: 'none' },
                paint: { 'fill-color': '#06B6D4', 'fill-opacity': 0.10 }
            });
            map.addLayer({
                id: 'echo-capture-circles-stroke',
                type: 'line',
                source: 'echo-circles',
                layout: { visibility: 'none' },
                paint: { 'line-color': '#10B981', 'line-opacity': 0.85, 'line-width': 2 }
            });

            // Orb circles (30m)
            map.addSource('orb-circles', { promoteId: 'id',   // état « à portée » par feature (16/11)
                    type: 'geojson',
                    data: { type: 'FeatureCollection', features: ORB_POINTS.map(o => ({ type: 'Feature', properties: { id: o.id, lng: o.lng, lat: o.lat }, geometry: { type: 'Polygon', coordinates: [_geoEllipse(o.lng, o.lat, 30, ISOMETRIC_TILT)] } })) }
                });
                map.addLayer({
                    id: 'orb-circles',
                    type: 'fill',
                    source: 'orb-circles',
                    layout: { visibility: 'none' },
                    paint: { 'fill-color': '#67E8F9', 'fill-opacity': 0.08 }
                });
                map.addLayer({
                    id: 'orb-circles-stroke',
                    type: 'line',
                    source: 'orb-circles',
                    layout: { visibility: 'none' },
                    paint: { 'line-color': '#67E8F9', 'line-opacity': 0.75, 'line-width': 2 }
                });

                map.addSource('scroll-circles', { promoteId: 'id',   // état « à portée » par feature (16/11)
                    type: 'geojson',
                    data: { type: 'FeatureCollection', features: SCROLL_POINTS.map(s => ({ type: 'Feature', properties: { id: s.id, lng: s.lng, lat: s.lat }, geometry: { type: 'Polygon', coordinates: [_geoEllipse(s.lng, s.lat, 20, ISOMETRIC_TILT)] } })) }
                });
                map.addLayer({
                    id: 'scroll-circles',
                    type: 'fill',
                    source: 'scroll-circles',
                    layout: { visibility: 'none' },
                    paint: { 'fill-color': '#F59E0B', 'fill-opacity': 0.10 }
                });
                map.addLayer({
                    id: 'scroll-circles-stroke',
                    type: 'line',
                    source: 'scroll-circles',
                    layout: { visibility: 'none' },
                    paint: { 'line-color': '#F59E0B', 'line-opacity': 0.85, 'line-width': 2 }
                });

                // Loot circles (~20m)
                map.addSource('loot-circles', { promoteId: 'id',   // état « à portée » par feature (16/11)
                    type: 'geojson',
                    data: { type: 'FeatureCollection', features: LOOT_POINTS.map(l => ({ type: 'Feature', properties: { id: l.id, lng: l.lng, lat: l.lat }, geometry: { type: 'Polygon', coordinates: [_geoEllipse(l.lng, l.lat, 20, ISOMETRIC_TILT)] } })) }
                });
                map.addLayer({
                    id: 'loot-circles',
                    type: 'fill',
                    source: 'loot-circles',
                    layout: { visibility: 'none' },
                    paint: { 'fill-color': '#EC4899', 'fill-opacity': 0.10 }
                });
                map.addLayer({
                    id: 'loot-circles-stroke',
                    type: 'line',
                    source: 'loot-circles',
                    layout: { visibility: 'none' },
                    paint: { 'line-color': '#EC4899', 'line-opacity': 0.85, 'line-width': 2 }
                });

                // Quest step circles — zone iso au sol pour les étapes de quête actives.
                // Source dynamique (peuplée par updateQuestZones selon les quêtes 'active').
                // La couleur vient de la grappe (propriété 'color' par feature).
                map.addSource('quest-circles', {
                    type: 'geojson',
                    data: { type: 'FeatureCollection', features: [] }
                });
                map.addLayer({
                    id: 'quest-circles',
                    type: 'fill',
                    source: 'quest-circles',
                    paint: {
                        'fill-color': ['get', 'color'],
                        'fill-opacity': 0.14
                    }
                });
                map.addLayer({
                    id: 'quest-circles-stroke',
                    type: 'line',
                    source: 'quest-circles',
                    paint: {
                        'line-color': ['get', 'color'],
                        'line-opacity': 0.9,
                        'line-width': 2.5
                    }
                });
                // Petit disque central : matérialise le centre exact de la zone (point GPS)
                map.addSource('quest-dot', {
                    type: 'geojson',
                    data: { type: 'FeatureCollection', features: [] }
                });
                map.addLayer({
                    id: 'quest-dot-fill',
                    type: 'fill',
                    source: 'quest-dot',
                    paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.55 }
                });
                map.addLayer({
                    id: 'quest-dot-stroke',
                    type: 'line',
                    source: 'quest-dot',
                    paint: { 'line-color': ['get', 'color'], 'line-opacity': 1, 'line-width': 1.5 }
                });

                // Carnet resource circles (cassettes/pellicules/encre) — rayon CARNET_RESOURCE_RADIUS (25m)
                map.addSource('carnet-resource-circles', { promoteId: 'id',   // état « à portée » par feature (16/11)
                    type: 'geojson',
                    data: { type: 'FeatureCollection', features: CARNET_RESOURCE_POINTS.map(pt => ({ type: 'Feature', properties: { id: pt.id, lng: pt.lng, lat: pt.lat }, geometry: { type: 'Polygon', coordinates: [_geoEllipse(pt.lng, pt.lat, CARNET_RESOURCE_RADIUS, ISOMETRIC_TILT)] } })) }
                });
                map.addLayer({
                    id: 'carnet-resource-circles',
                    type: 'fill',
                    source: 'carnet-resource-circles',
                    layout: { visibility: 'none' },
                    paint: { 'fill-color': '#FCD34D', 'fill-opacity': 0.09 }
                });
                map.addLayer({
                    id: 'carnet-resource-circles-stroke',
                    type: 'line',
                    source: 'carnet-resource-circles',
                    layout: { visibility: 'none' },
                    paint: { 'line-color': '#FCD34D', 'line-opacity': 0.80, 'line-width': 2 }
                });

                map.addSource('info-circles', {
                type: 'geojson',
                data: { type: 'FeatureCollection', features: [] }
            });
            map.addLayer({
                id: 'info-capture-circles',
                type: 'circle',
                source: 'info-circles',
                layout: { visibility: 'none' },
                paint: {
                    'circle-radius': 0,
                    'circle-opacity': 0,
                    'circle-stroke-width': 0,
                    'circle-stroke-opacity': 0
                }
            });
                // Hide POI icon labels (metro, restaurants, etc.)
                const style = map.getStyle();
                if (style && style.layers) {
                    style.layers.forEach(layer => {
                        const id = layer.id.toLowerCase();
                        if (layer.type === 'symbol') {
                            const keep = id.includes('road') || id.includes('street') ||
                                         id.includes('place') || id.includes('city') ||
                                         id.includes('town') || id.includes('village') ||
                                         id.includes('state') || id.includes('country') ||
                                         id.includes('water') || id.includes('label');
                            if (!keep) {
                                try { map.setLayoutProperty(layer.id, 'visibility', 'none'); } catch(e) {}
                            }
                        }
                    });
                }
                // Populate circles with initial data now that sources exist
                initInfoMarkers();
                initPanneauMarkers();
                initBazarMarkers();
                updatePOIVisibility();
                // v3 : purge de l'ancienne clé de triangulation, puis chargement des
                // points-souvenirs et peuplement des deux layers (zones + souvenirs).
                try { localStorage.removeItem('expLore_tracePoints_v1'); } catch(e) {}
                loadVisitedPoints();
                loadZoneDistance();
                initZoneBadges();
                refreshZonesLayer();
                refreshVisitedPointsLayer();
                applyZonesLayerVisibility(); // état du calque quartiers (persistant)
                // Injecter le SVG parchemin dans la bannière nearby (une seule fois)
                const _snIcon = document.getElementById('scrollNearbyIcon');
                if (_snIcon) _snIcon.innerHTML = scrollIconSVG(20);
                updateDustVisibility();
                setTimeout(applyMapCondition, 800);
                updateEchoVisibility();
                updateInfoVisibility();
                checkNearbyPOI();
                if (!_obDone) {
                    ['poi-capture-circles','poi-capture-circles-stroke','poi-dot-fill','poi-dot-stroke','dust-capture-circles','dust-capture-circles-stroke','echo-capture-circles','echo-capture-circles-stroke','orb-circles','orb-circles-stroke','scroll-circles','scroll-circles-stroke','loot-circles','loot-circles-stroke','info-capture-circles','carnet-resource-circles','carnet-resource-circles-stroke'].forEach(id => {
                        try { if (map.getLayer(id)) map.setLayoutProperty(id,'visibility','none'); } catch(e){}
                    });
                } else {
                    // Onboarding déjà terminé (save existant) : on s'assure que les markers carnet
                    // ressource sont bien visibles, même si une vieille build les avait cachés sans flag
                    setTimeout(() => {
                        if (typeof carnetResourceMarkers !== 'undefined') {
                            carnetResourceMarkers.forEach(({ el, pt }) => {
                                // Une ressource ramassée garde son marqueur caché (respawn).
                                if (el && el.style.display === 'none' && !el.dataset.obHidden
                                    && !(pt && collectedCarnetResources.includes(pt.id))) {
                                    el.style.display = '';
                                }
                            });
                        }
                    }, 100);
                }
                // Quête suivie restaurée : son pin, sa zone et la boussole dès le
                // démarrage (avant : rien tant que le journal n'était pas ouvert).
                setTimeout(() => {
                    try { updateQuestMarkers(); updateQuestCompass(); } catch (e) {}
                }, 500);
            }); // end map.on('load')

            map.on('zoom', updateAvatarScale);
            updateAvatarScale();   // taille juste dès le départ (avant : seulement au premier zoom, d'où un saut)

            POIS.forEach(poi => {
                const el = document.createElement('div');
                el.style.cssText = 'width:0;height:0;overflow:visible;cursor:pointer;';
                el.title = poi.name;
                const inner = document.createElement('div');
                inner.style.cssText = `
                    position: absolute;
                    width: 60px;
                    transform: translate(-50%, -50%);
                    display: flex; flex-direction: column; align-items: center;
                    pointer-events: all;
                    cursor: pointer;
                    transition: transform 0.15s;
                `;
                const _collected = collectedCards.includes(poi.localCardId);
                const _pid2 = 'card_' + poi.id.replace(/[^a-z0-9]/gi,'');
                const _img = document.createElement('img');
                _img.src = './main/img/icones/nebuleuse.webp';
                _img.draggable = false;

                _img.style.opacity = _collected ? '0.5' : '1';
                _img.style.borderRadius = '50%';
                const _poiWrap = _buildPoiVisual(_pid2, {
                    top:    _collected ? 'rgba(147,197,253,0.9)'  : 'rgba(196,181,253,0.9)',
                    mid:    _collected ? 'rgba(96,165,250,0.55)'  : 'rgba(139,92,246,0.55)',
                    bot:    _collected ? 'rgba(59,130,246,0.85)'  : 'rgba(109,40,217,0.85)',
                    glow:   _collected ? 'rgba(96,165,250,0.8)'   : 'rgba(167,139,250,0.8)',
                    disk:   _collected ? 'rgba(147,197,253,0.7)'  : 'rgba(196,181,253,0.7)',
                    stroke: _collected ? 'rgba(186,230,253,0.9)'  : 'rgba(221,214,254,0.9)'
                }, _img, 54, 75);
                inner.appendChild(_poiWrap);
                el.appendChild(inner);
                inner.addEventListener('mouseenter', () => { inner.style.transform = 'translate(-50%,-50%) scale(1.12)'; });
                inner.addEventListener('mouseleave', () => { inner.style.transform = 'translate(-50%,-50%) scale(1)'; });
                inner.addEventListener('click', () => {
                    const inRange = _aPortee(getDistance(playerPos.lat, playerPos.lng, poi.lat, poi.lng), _poiRadius(poi));
                    if (inRange) {
                        // Ouvre la console de collecte
                        currentNearbyPOI = poi;
                        checkNearbyPOI();
                        // Seulement s'il y a vraiment une carte à prendre : sinon
                        // (déjà recueillie, en attente) la console rouvrait vide,
                        // avec le libellé et le bouton du POI précédent.
                        if (currentNearbyPOI || currentNearbyThematic) {
                            document.getElementById('nearbyPOI').classList.remove('hidden');
                            stackNearbyPanels();
                        } else {
                            // B8 (19/10) : à portée mais console pas encore ouverte (temps de
                            // présence, précision GPS) : dire au joueur de patienter.
                            const st = (typeof getPoiThematicStatus === 'function') ? getPoiThematicStatus(poi) : null;
                            if ((st === 'local' || st === 'thematic_available')
                                && (_zoneDernierStatut === 'attente' || _zoneDernierStatut === 'precision')) {
                                _showPoiTapFeedback(_zoneDernierStatut, true);
                            }
                        }
                    } else {
                        _showPoiTapFeedback('too_far', false);
                    }
                });

                const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
                    .setLngLat([poi.lng, poi.lat])
                    .addTo(map);

                poiMarkers.push({ marker, el, inner, poi });
                // Animation bounce décalée
                const poiDelay = Math.random() * 1.5;
                (inner.querySelector('.poi-icon-float') || inner).style.animation = `poiBounce 2.5s ease-in-out ${poiDelay}s infinite`;
                if (!_obDone) { el.dataset.obHidden='true'; el.style.display='none'; }
            });


            // ---- Dust markers — dust icon (triangle pile) ----
            DUST_POINTS.forEach(dust => {
                const el = document.createElement('div');
                el.style.cssText = 'width:0;height:0;overflow:visible;cursor:default;';
                if (!_obDone) el.style.display = 'none';
                const inner = document.createElement('div');
                inner.style.cssText = 'position:absolute;transform:translate(-50%,-62%);width:54px;pointer-events:all;cursor:pointer;display:flex;align-items:center;justify-content:center;';
                // Icône cristal SVG
                const _dustIcon = document.createElement('div');
                _dustIcon.style.cssText = 'flex-shrink:0;';
                _dustIcon.innerHTML = '<img src="./main/img/icones/powder.webp" style="width:38px;height:38px;object-fit:contain;pointer-events:none;filter:drop-shadow(0 2px 4px var(--poudre-particule));" draggable="false"/>';
                const _dPid = 'dust_' + dust.id.replace(/[^a-z0-9]/gi,'');
                const _dustWrap = _buildPoiVisual(_dPid, {
                    top:    'rgba(192,132,252,0.9)',
                    mid:    'rgba(168,85,247,0.55)',
                    bot:    'rgba(124,58,237,0.85)',
                    glow:   'rgba(192,132,252,0.8)',
                    disk:   'rgba(216,180,254,0.7)',
                    stroke: 'rgba(233,213,255,0.9)'
                }, _dustIcon, 38, 30);
                inner.appendChild(_dustWrap);
                el.appendChild(inner);
                const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
                    .setLngLat([dust.lng, dust.lat]).addTo(map);
                inner.addEventListener('click', () => {
                    const inRange = _zoneOk('dust:' + dust.id, dust, DUST_RADIUS);
                    if (inRange) {
                        currentNearbyDust = dust;
                        document.getElementById('nearbyDust').classList.add('hidden');
                        _animateCollect(inner, () => collectDust());
                    } else {
                        _showPoiTapFeedback('too_far', false);
                    }
                });
                dustMarkers.push({ marker, el, dust });
                const _dDelay = (Math.random() * 2).toFixed(2);
                (inner.querySelector('.poi-icon-float') || inner).style.animation = 'poiFloatSmall 3s ease-in-out ' + _dDelay + 's infinite';
            });

            // ---- Carnet resource markers (cassettes/pellicules/encre) ----
            CARNET_RESOURCE_POINTS.forEach(pt => {
                // Ramassée : marqueur créé quand même, caché, pour qu'elle puisse
                // réapparaître au respawn sans recharger la page.
                const type = _getCarnetResourceType(pt.id);
                const el = document.createElement('div');
                el.style.cssText = 'width:0;height:0;overflow:visible;cursor:default;';
                if (!_obDone) { el.dataset.obHidden = 'true'; el.style.display = 'none'; }
                if (collectedCarnetResources.includes(pt.id)) el.style.display = 'none';
                const inner = document.createElement('div');
                inner.style.cssText = 'position:absolute;transform:translate(-50%,-62%);width:54px;pointer-events:all;cursor:pointer;display:flex;align-items:center;justify-content:center;';
                const _crIcon = document.createElement('div');
                _crIcon.style.cssText = 'flex-shrink:0;width:40px;height:40px;line-height:1;filter:drop-shadow(0 2px 4px var(--poudre-particule));';
                _crIcon.innerHTML = '<img src="' + encodeURI(type.image) + '" alt="' + T(type.label || 'ressource') + '" style="width:100%;height:100%;object-fit:contain;pointer-events:none;" draggable="false" onerror="this.style.display=\'none\';"/>';
                const _crPid = 'carnetres_' + pt.id.replace(/[^a-z0-9]/gi,'');
                const _crWrap = _buildPoiVisual(_crPid, type.color, _crIcon, 36, 28);
                inner.appendChild(_crWrap);
                el.appendChild(inner);
                const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
                    .setLngLat([pt.lng, pt.lat]).addTo(map);
                inner.addEventListener('click', () => {
                    const inRange = _zoneOk('carnet:' + pt.id, pt, CARNET_RESOURCE_RADIUS);
                    if (inRange) {
                        currentNearbyCarnetResource = pt;
                        document.getElementById('nearbyCarnetResource').classList.add('hidden');
                        _animateCollect(inner, () => collectCarnetResource());
                    } else {
                        _showPoiTapFeedback('too_far', false);
                    }
                });
                carnetResourceMarkers.push({ marker, el, pt, type });
                const _crDelay = (Math.random() * 2).toFixed(2);
                (inner.querySelector('.poi-icon-float') || inner).style.animation = 'poiFloatSmall 3s ease-in-out ' + _crDelay + 's infinite';
            });

            // ---- Echo markers ----
            ECHO_POINTS.forEach(echo => {
                const info = SUPERTYPES[echo.supertype];
                const el = document.createElement('div');
                el.style.cssText = 'width:0;height:0;overflow:visible;cursor:default;';
                if (!_obDone) el.style.display = 'none';
                el.title = TF('Écho %1', T(info.name));
                const inner = document.createElement('div');
                inner.style.cssText = 'position:absolute;transform:translate(-50%,-50%);width:54px;pointer-events:all;cursor:pointer;display:flex;align-items:center;justify-content:center;';
                const _echoIcon = document.createElement('div');
                _echoIcon.style.cssText = 'flex-shrink:0;';
                // 05/12/2026 : icônes Echo retirées (fichiers archivés, en 404
                // depuis 54d32a5). Le marqueur garde son socle coloré, sans image.
                const _hex = info.color.replace('#','');
                const _er = parseInt(_hex.slice(0,2),16);
                const _eg = parseInt(_hex.slice(2,4),16);
                const _eb = parseInt(_hex.slice(4,6),16);
                const _ePid = 'echo_' + echo.id.replace(/[^a-z0-9]/gi,'');
                const _eWrap = _buildPoiVisual(_ePid, {
                    top:    'rgba(52,211,153,0.9)',
                    mid:    'rgba(16,185,129,0.55)',
                    bot:    'rgba(5,150,105,0.85)',
                    glow:   'rgba(52,211,153,0.85)',
                    disk:   'rgba(110,231,183,0.7)',
                    stroke: 'rgba(167,243,208,0.9)'
                }, _echoIcon, 34, 40);
                inner.appendChild(_eWrap);
                el.appendChild(inner);
                const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
                    .setLngLat([echo.lng, echo.lat]).addTo(map);
                inner.addEventListener('click', () => {
                    const inRange = _zoneOk('echo:' + echo.id, echo, ECHO_RADIUS);
                    if (inRange) {
                        currentNearbyEcho = echo;
                        document.getElementById('nearbyEcho').classList.add('hidden');
                        _animateCollect(inner, () => collectEcho());
                    } else {
                        _showPoiTapFeedback('too_far', false);
                    }
                });
                echoMarkers.push({ marker, el, echo });
                const _eDelay = (Math.random() * 2).toFixed(2);
                (inner.querySelector('.poi-icon-float') || inner).style.animation = 'poiFloatSmall 3.2s ease-in-out ' + _eDelay + 's infinite';
            });

            // ---- Orb markers — orbe mémorielle ----
            ORB_POINTS.forEach(orb => {
                const el = document.createElement('div');
                el.style.cssText = 'width:0;height:0;overflow:visible;cursor:default;';
                if (!_obDone) el.style.display = 'none';
                const inner = document.createElement('div');
                inner.style.cssText = 'position:absolute;transform:translate(-50%,-62%);width:54px;pointer-events:all;cursor:pointer;display:flex;align-items:center;justify-content:center;';
                const _oIcon = document.createElement('div');
                _oIcon.style.cssText = 'flex-shrink:0;filter:drop-shadow(0 0 6px var(--poudre-particule));';
                _oIcon.innerHTML = "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\"><circle cx=\"12\" cy=\"13\" r=\"10\" fill=\"url(#di_o)\"/><ellipse cx=\"12\" cy=\"13\" rx=\"10\" ry=\"10\" stroke=\"rgba(103,232,249,0.6)\" stroke-width=\"1\"/><ellipse cx=\"9\" cy=\"9\" rx=\"3.5\" ry=\"2.5\" fill=\"rgba(255,255,255,0.35)\" transform=\"rotate(-20 9 9)\"/><circle cx=\"15\" cy=\"16\" r=\"1.2\" fill=\"rgba(255,255,255,0.2)\"/><defs><radialGradient id=\"di_o\" cx=\"38%\" cy=\"35%\" r=\"65%\"><stop offset=\"0%\" stop-color=\"#cffafe\"/><stop offset=\"55%\" stop-color=\"#06b6d4\"/><stop offset=\"100%\" stop-color=\"#164e63\"/></radialGradient></defs></svg>";
                const _oPid = 'orb_' + orb.id.replace(/[^a-z0-9]/gi,'');
                const _oWrap = _buildPoiVisual(_oPid, {
                    top:    'rgba(103,232,249,0.9)',
                    mid:    'rgba(6,182,212,0.55)',
                    bot:    'rgba(8,145,178,0.85)',
                    glow:   'rgba(34,211,238,0.85)',
                    disk:   'rgba(103,232,249,0.7)',
                    stroke: 'rgba(164,244,250,0.9)'
                }, _oIcon, 28, 55);
                inner.appendChild(_oWrap);
                el.appendChild(inner);
                const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
                    .setLngLat([orb.lng, orb.lat]).addTo(map);
                inner.addEventListener('click', () => {
                    const inRange = _zoneOk('orb:' + orb.id, orb, ORB_RADIUS);
                    if (inRange) {
                        currentNearbyOrb = orb;
                        document.getElementById('nearbyOrb').classList.add('hidden');
                        _animateCollect(inner, () => collectOrb());
                    } else {
                        _showPoiTapFeedback('too_far', false);
                    }
                });
                orbMarkers.push({ marker, el, orb });
                const _oDelay = (Math.random() * 2).toFixed(2);
                (inner.querySelector('.poi-icon-float') || inner).style.animation = 'poiFloatMedium 2.8s ease-in-out ' + _oDelay + 's infinite';
            });

            // ---- Scroll markers ----
            SCROLL_POINTS.forEach(scroll => {
                const el = document.createElement('div');
                el.style.cssText = 'width:0;height:0;overflow:visible;cursor:default;';
                if (!_obDone) el.style.display = 'none';
                const inner = document.createElement('div');
                inner.style.cssText = 'position:absolute;transform:translate(-50%,-50%);width:54px;pointer-events:all;cursor:pointer;display:flex;align-items:center;justify-content:center;';
                const _sIcon = document.createElement('div');
                _sIcon.style.cssText = 'flex-shrink:0;';
                _sIcon.innerHTML = '<img src="./main/img/icones/parchemin.webp" style="width:48px;height:48px;object-fit:contain;pointer-events:none;filter:drop-shadow(0 2px 5px var(--poudre-particule));" draggable="false"/>';
                const _sPid = 'scroll_' + scroll.id.replace(/[^a-z0-9]/gi,'');
                const _sWrap = _buildPoiVisual(_sPid, {
                    top:    'rgba(251,191,36,0.9)',
                    mid:    'rgba(245,158,11,0.55)',
                    bot:    'rgba(180,83,9,0.85)',
                    glow:   'rgba(251,191,36,0.8)',
                    disk:   'rgba(253,230,138,0.7)',
                    stroke: 'rgba(255,245,180,0.9)'
                }, _sIcon, 48, 40);
                inner.appendChild(_sWrap);
                el.appendChild(inner);
                const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
                    .setLngLat([scroll.lng, scroll.lat]).addTo(map);
                inner.addEventListener('click', () => {
                    const inRange = _zoneOk('scroll:' + scroll.id, scroll, SCROLL_RADIUS);
                    if (inRange) {
                        currentNearbyScroll = scroll;
                        document.getElementById('nearbyScroll').classList.add('hidden');
                        _animateCollect(inner, () => collectScroll());
                    } else {
                        _showPoiTapFeedback('too_far', false);
                    }
                });
                scrollMarkers.push({ marker, el, scroll });
                const _sDelay = (Math.random() * 2).toFixed(2);
                (inner.querySelector('.poi-icon-float') || inner).style.animation = 'poiFloatSmall 3.1s ease-in-out ' + _sDelay + 's infinite';
            });

            // ---- Loot markers — objet mystère ----
            LOOT_POINTS.forEach(loot => {
                const el = document.createElement('div');
                el.style.cssText = 'width:0;height:0;overflow:visible;cursor:default;';
                if (!_obDone) el.style.display = 'none';
                const inner = document.createElement('div');
                inner.style.cssText = 'position:absolute;transform:translate(-50%,-50%);width:54px;pointer-events:all;cursor:pointer;display:flex;align-items:center;justify-content:center;';
                const _lIcon = document.createElement('div');
                _lIcon.style.cssText = 'flex-shrink:0;';
                _lIcon.innerHTML = '<img src="./main/img/icones/looticon.webp" style="width:40px;height:40px;object-fit:contain;pointer-events:none;filter:drop-shadow(0 2px 6px var(--poudre-particule));" draggable="false"/>';
                const _lPid = 'loot_' + loot.id.replace(/[^a-z0-9]/gi,'');
                const _lWrap = _buildPoiVisual(_lPid, {
                    top:    'rgba(249,168,212,0.9)',
                    mid:    'rgba(236,72,153,0.55)',
                    bot:    'rgba(190,24,93,0.85)',
                    glow:   'rgba(236,72,153,0.85)',
                    disk:   'rgba(249,168,212,0.7)',
                    stroke: 'rgba(252,207,232,0.9)'
                }, _lIcon, 46, 55);
                inner.appendChild(_lWrap);
                el.appendChild(inner);
                const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
                    .setLngLat([loot.lng, loot.lat]).addTo(map);
                inner.addEventListener('click', () => {
                    const inRange = _zoneOk('loot:' + loot.id, loot, SCROLL_RADIUS);
                    if (inRange) {
                        currentNearbyLoot = loot;
                        document.getElementById('nearbyLoot').classList.add('hidden');
                        _animateCollect(inner, () => collectLoot());
                    } else {
                        _showPoiTapFeedback('too_far', false);
                    }
                });
                lootMarkers.push({ marker, el, loot });
                const _lDelay = (Math.random() * 2).toFixed(2);
                (inner.querySelector('.poi-icon-float') || inner).style.animation = 'poiFloatMystery 3.5s ease-in-out ' + _lDelay + 's infinite';
            });

            // Hide all POI icons and labels to keep the map clean

        }

        // Move player marker and pan camera
        // We shift the camera center slightly north so the player appears in the lower third.
        // Geographic offset doesn't affect marker positions (unlike pixel padding/offset).
        // Mode de vue courant — utilisé par updatePlayerOnMap pour le padding

        // Décalage caméra vers le nord pour placer le joueur dans le tiers bas de l'écran
        // ~0.0012° ≈ 130m — ajustable selon le pitch
        // (CAM_NORTH_OFFSET retiré le 16/11 : remplacé par le padding, cf. _camPadding)

        // ── Caméra façon Pokémon GO (test2, 16/11) ──
        // Vue proche : toujours centrée sur le joueur (pas de pan). Le zoom se règle
        // au pincement entre CAM_ZOOM_MIN et CAM_ZOOM_MAX, et l'inclinaison le suit :
        // de près on regarde vers l'horizon, en s'éloignant la vue se redresse.
        // La rotation est manuelle (deux doigts, ou un doigt qui tourne autour du
        // joueur) : la mappe ne suit plus le cap du téléphone, seul le cône le fait.
        // Réglage n° 2 (16/11, comparaison avec Pokémon GO) : caméra plus couchée
        // (horizon visible, ciel et brume), départ plus proche. Au plus loin 55°,
        // au départ 68°, au plus près 72°. Rétabli le 17/11 (David) après un essai
        // à 25-35° (lot 6.3 de la charte) : la vue couchée est préférée, au prix
        // d'une hachure des supertypes plus serrée au loin.
        // Valeurs réglables dans l'éditeur (Monde › Caméra) depuis le 11/12 ; par
        // défaut 15,8-19,2, départ 17,5 ; inclinaison 55° au plus loin, 68° au
        // zoom 18, 72° au plus près, en deux segments droits.
        const CAM_ZOOM_MIN = MONDE.camera.zoomMin, CAM_ZOOM_MAX = MONDE.camera.zoomMax, CAM_ZOOM_DEFAUT = MONDE.camera.zoomDepart;
        function _camPitch(z) {
            const c = MONDE.camera;
            const p = z <= c.zoomMilieu
                ? c.inclinaisonLoin + (z - c.zoomMin) / (c.zoomMilieu - c.zoomMin) * (c.inclinaisonMilieu - c.inclinaisonLoin)
                : c.inclinaisonMilieu + (z - c.zoomMilieu) / (c.zoomMax - c.zoomMilieu) * (c.inclinaisonPres - c.inclinaisonMilieu);
            const lo = Math.min(c.inclinaisonLoin, c.inclinaisonPres), hi = Math.max(c.inclinaisonLoin, c.inclinaisonPres, c.inclinaisonMilieu);
            return Math.max(lo, Math.min(hi, p));
        }
        let _camZoomProche = CAM_ZOOM_DEFAUT;   // zoom retrouvé au retour de la vue d'ensemble
        // Place du joueur : vue proche, ses pieds à 69 % de la hauteur de l'écran.
        // Obtenue par le padding MapLibre (le centre de la caméra EST le joueur) :
        // exacte à tout zoom, toute inclinaison et toute taille d'écran, là où un
        // décalage en degrés devait être recalé à chaque réglage.
        const CAM_JOUEUR_Y = MONDE.camera.joueurHauteur / 100;   // 69 % par défaut ; éditeur › Monde
        function _camPadding(mode) {
            const H = (map && map.getCanvas().clientHeight) || window.innerHeight;
            const haut = (mode || _mapViewMode) === 'close' ? Math.round(H * (2 * CAM_JOUEUR_Y - 1)) : 0;
            return { top: haut, bottom: 0, left: 0, right: 0 };
        }
        function _camAppliquer(z, b) {
            z = Math.max(CAM_ZOOM_MIN, Math.min(CAM_ZOOM_MAX, z));
            const ll = (gpsActive && GeoEngine.getDisplay()) || playerPos;
            _camZoomProche = z;
            map.jumpTo({ zoom: z, pitch: _camPitch(z), bearing: b, center: _geoCentreCamera(ll, b, z) });
        }

        let _cameraMoving = false;
        // Bascule de vue (longue-vue) en cours : tant qu'elle vole, personne ne
        // recentre la caméra — la recentrer couperait l'animation en plein vol.
        let _viewTransition = false;
        let _viewTransitionTimer = null;
        // ===================== AFFICHAGE GPS =====================
        // Le filtrage vit dans GeoEngine (étages 1 à 4). Ici, on ne fait que poser
        // le marqueur et la caméra sur GeoEngine.getDisplay(), à la cadence de l'écran.
        let _dispLat = null, _dispLng = null;   // position actuellement AFFICHÉE
        let _geoRAF = null;

