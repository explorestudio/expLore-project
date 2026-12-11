        // ══════════════════════════════════════════════════════════════════
        // AVATAR PARAMÉTRABLE (brief « personnalisation de l'avatar », lot 1)
        // Catalogues, tracés et palettes repris du prototype avatar_garderobe.html,
        // qui fait foi. Une seule fonction de construction pour la carte et le QG.
        // Les catalogues sont des données : une coupe, un haut = une ligne.
        // ══════════════════════════════════════════════════════════════════
        const AV_PEAU = [
            { id: 'p1', n: 'très clair', c: '#f7dcc2' }, { id: 'p2', n: 'clair', c: '#ecc09a' },
            { id: 'p3', n: 'médian', c: '#cf9a6f' }, { id: 'p4', n: 'mat', c: '#a9714a' },
            { id: 'p5', n: 'foncé', c: '#6f4228' },
        ];
        const AV_CHEVEUX_COUL = [
            { id: 'ch_noir', n: 'noir', c: '#1b1512' }, { id: 'ch_brun', n: 'brun', c: '#3a2a20' },
            { id: 'ch_chat', n: 'châtain', c: '#6b4a30' }, { id: 'ch_roux', n: 'roux', c: '#a8552a' },
            { id: 'ch_blond', n: 'blond', c: '#c9a86a' },
        ];
        // Chaque coupe : masse arrière (dessinée avant la tête) + masse avant (après).
        const AV_COUPES = [
            { id: 'c_courts', n: 'courts', back: '', front: (c) =>
                `<path d="M9.4 10.2 Q9.2 2 18 2 Q26.8 2 26.6 10.2 Q25.6 6.4 18 6.2 Q11.2 6.1 9.4 10.2 Z" fill="${c}"/>` },
            { id: 'c_mop', n: 'ébouriffés', back: '', front: (c) =>
                `<path d="M9.2 10.6 Q8.6 1.6 18 1.6 Q27.4 1.6 26.8 10.6 Q26 7.4 23.4 7.8 Q22.6 5.2 19.8 6.4
                  Q18 4.2 15.6 6.2 Q12.8 5 11.8 7.8 Q9.9 7.4 9.2 10.6 Z" fill="${c}"/>` },
            { id: 'c_raie', n: 'avec raie', back: '', front: (c) =>
                `<path d="M9.4 10 Q9.4 2 18 2 Q26.6 2 26.6 10 Q25.6 6 20.6 6.2 L16.4 8.6 Q12.4 6 9.4 10 Z" fill="${c}"/>` },
            { id: 'c_ras', n: 'ras', back: '', front: (c) =>
                `<path d="M10 9.4 Q10.4 3.2 18 3.2 Q25.6 3.2 26 9.4 Q24.6 6.6 18 6.4 Q11.4 6.4 10 9.4 Z" fill="${c}"/>` },
            { id: 'c_boucle_c', n: 'bouclés courts', back: '', front: (c) =>
                `<g fill="${c}"><circle cx="12" cy="5.6" r="3.1"/><circle cx="16.4" cy="3.8" r="3.3"/>
                  <circle cx="21" cy="4.4" r="3.2"/><circle cx="24.6" cy="6.6" r="2.9"/>
                  <path d="M9.6 10 Q9.6 5 18 5 Q26.4 5 26.4 10 Q25 6.6 18 6.6 Q11 6.6 9.6 10 Z"/></g>` },
            { id: 'c_chignon', n: 'chignon', back: (c) =>
                `<path d="M18 -1.6 a4.4 4.4 0 1 1 .1 0 Z" fill="${c}"/>`, front: (c) =>
                `<path d="M9.4 11 Q9 2.2 18 2.2 Q27 2.2 26.6 11 Q25.4 6.4 18 6.2 Q10.6 6.2 9.4 11 Z" fill="${c}"/>
                  <path d="M9.6 9 q-1.6 5 -.6 9 q1.4 -4 1.6 -8 Z" fill="${c}"/>
                  <path d="M26.4 9 q1.6 5 .6 9 q-1.4 -4 -1.6 -8 Z" fill="${c}"/>` },
            { id: 'c_long', n: 'longs', back: (c) =>
                `<path d="M7.4 7 Q7 20 8.6 24 L12.4 24 Q10.6 16 11 8 Z" fill="${c}"/>
                  <path d="M28.6 7 Q29 20 27.4 24 L23.6 24 Q25.4 16 25 8 Z" fill="${c}"/>`, front: (c) =>
                `<path d="M9.2 11 Q8.8 2 18 2 Q27.2 2 26.8 11 Q25.4 6.2 18 6 Q10.6 6 9.2 11 Z" fill="${c}"/>` },
            { id: 'c_ondule', n: 'ondulés', back: (c) =>
                `<path d="M7.2 8 q-1.4 9 .6 15 q1.6 -2 3.4 -1 q-1.8 -7 -1.2 -14 Z" fill="${c}"/>
                  <path d="M28.8 8 q1.4 9 -.6 15 q-1.6 -2 -3.4 -1 q1.8 -7 1.2 -14 Z" fill="${c}"/>`, front: (c) =>
                `<path d="M9 11.4 Q8.4 1.8 18 1.8 Q27.6 1.8 27 11.4 Q25.6 6 18 5.8 Q10.4 5.8 9 11.4 Z" fill="${c}"/>` },
            { id: 'c_carre', n: 'carré', back: (c) =>
                `<path d="M7.6 7 L7.6 19 L12 19 L12 7 Z" fill="${c}"/>
                  <path d="M28.4 7 L28.4 19 L24 19 L24 7 Z" fill="${c}"/>`, front: (c) =>
                `<path d="M9.2 10.6 Q9 2 18 2 Q27 2 26.8 10.6 Q25.4 6 18 5.8 Q10.6 5.8 9.2 10.6 Z" fill="${c}"/>` },
            { id: 'c_boucle_l', n: 'bouclés longs', back: (c) =>
                `<g fill="${c}"><circle cx="8.6" cy="12" r="3.4"/><circle cx="9.4" cy="17.6" r="3.1"/>
                  <circle cx="27.4" cy="12" r="3.4"/><circle cx="26.6" cy="17.6" r="3.1"/></g>`, front: (c) =>
                `<g fill="${c}"><circle cx="11.6" cy="5.2" r="3.4"/><circle cx="16.6" cy="3.2" r="3.6"/>
                  <circle cx="21.6" cy="4" r="3.4"/><circle cx="25.4" cy="6.6" r="3.1"/>
                  <path d="M9.4 10.6 Q9.4 5 18 5 Q26.6 5 26.6 10.6 Q25 6.6 18 6.6 Q11 6.6 9.4 10.6 Z"/></g>` },
            { id: 'c_tresse', n: 'tresse', back: (c) =>
                `<g fill="${c}"><circle cx="27" cy="13" r="2.4"/><circle cx="28" cy="17" r="2.2"/>
                  <circle cx="27.2" cy="21" r="2"/><circle cx="28" cy="24.6" r="1.8"/>
                  <path d="M7.6 8 L7.6 15 L11 15 L11 8 Z"/></g>`, front: (c) =>
                `<path d="M9.2 10.8 Q9 2 18 2 Q27 2 26.8 10.8 Q25.4 6 18 5.8 Q10.6 5.8 9.2 10.8 Z" fill="${c}"/>` },
        ];
        // Hauts : couleur des pans (c), des bras (b), de la chemise visible (in),
        // rayures (ray) et bretelle (bret) éventuelles.
        const AV_HAUTS = [
            { id: 'h1', n: 'veste brune', c: '#8a6a44', b: '#6f5434', in: '#e8e0cc' },
            { id: 'h2', n: 'veste verte', c: '#4d5c3f', b: '#3c4832', in: '#d9d2bc', ray: true },
            { id: 'h3', n: 'gilet grenat', c: '#7a3b3f', b: '#5e2d30', in: '#e3d8c4' },
            { id: 'h4', n: 'chemise crème', c: '#e3dac4', b: '#cdc3ab', in: '#e3dac4' },
            { id: 'h5', n: 'manteau bleu', c: '#3f5570', b: '#334558', in: '#dcd4bd', bret: '#5c4028' },
            { id: 'h6', n: 'manteau nuit', c: '#2e3344', b: '#242837', in: '#2e3344', bret: '#4a3522' },
            { id: 'h7', n: 'cape grise', c: '#5b6070', b: '#484c5a', in: '#d6cdb6' },
            { id: 'h8', n: 'veste olive', c: '#5d6341', b: '#4a4f33', in: '#d6cdb6', bret: '#6b4a2c' },
            { id: 'h9', n: 'blouse lin', c: '#d8cbae', b: '#c2b69b', in: '#d8cbae', bret: '#8a6a44' },
            { id: 'h10', n: 'veste prune', c: '#5d3a52', b: '#492e41', in: '#ddd4bd' },
            { id: 'h11', n: 'manteau sable', c: '#b59a6e', b: '#9a8159', in: '#e8e0cc' },
            { id: 'h12', n: 'gilet sombre', c: '#3a3730', b: '#2d2b25', in: '#cfc6ad' },
            // Tenues de fête (26/11) : motif dessiné sur le buste (et les bras).
            { id: 'h_noel', n: 'pull de Noël', c: '#a3242c', b: '#8a1d24', in: '#a3242c', motif: 'noel' },
            { id: 'h_squelette', n: 'costume de squelette', c: '#1e1b22', b: '#1e1b22', in: '#1e1b22', motif: 'squelette' },
        ];
        // Bas (lot 2, David 19/10) : six pantalons et six jupes, mêmes teintes.
        // Écart au prototype (12 pantalons) voulu par le brief. Jupe : trapèze à la
        // taille, sous la veste, jambes en collant sombre.
        const AV_BAS = [
            { id: 'b1', n: 'pantalon anthracite', c: '#36383c' }, { id: 'b2', n: 'pantalon olive', c: '#454c37' },
            { id: 'b3', n: 'pantalon brun', c: '#5a4330' }, { id: 'b4', n: 'pantalon bleu nuit', c: '#2f3b52' },
            { id: 'b5', n: 'pantalon sable', c: '#8c7a5c' }, { id: 'b6', n: 'pantalon prune', c: '#4a3340' },
            { id: 'j1', n: 'jupe anthracite', c: '#36383c', jupe: true }, { id: 'j2', n: 'jupe olive', c: '#454c37', jupe: true },
            { id: 'j3', n: 'jupe brune', c: '#5a4330', jupe: true }, { id: 'j4', n: 'jupe bleu nuit', c: '#2f3b52', jupe: true },
            { id: 'j5', n: 'jupe sable', c: '#8c7a5c', jupe: true }, { id: 'j6', n: 'jupe prune', c: '#4a3340', jupe: true },
            { id: 'b_squelette', n: 'pantalon de squelette', c: '#1e1b22', os: true },   // Halloween (26/11)
        ];
        const AV_COLLANT = '#3b302a';
        const AV_ACCESSOIRES = [
            { id: null, n: 'aucun' },
            { id: 'a_ech_r', n: 'écharpe grenat', k: 'echarpe', c: '#7a3b3f' },
            { id: 'a_ech_v', n: 'écharpe verte', k: 'echarpe', c: '#4d5c3f' },
            { id: 'a_ech_b', n: 'écharpe bleue', k: 'echarpe', c: '#3f5570' },
            { id: 'a_ech_c', n: 'écharpe crème', k: 'echarpe', c: '#ddd4bd' },
            { id: 'a_sac_b', n: 'sacoche brune', k: 'sac', c: '#6f5434' },
            { id: 'a_sac_v', n: 'sacoche verte', k: 'sac', c: '#4a5340' },
            { id: 'a_sac_n', n: 'sacoche noire', k: 'sac', c: '#3a3730' },
            { id: 'a_etui', n: 'étui à parchemins', k: 'etui', c: '#6f5434' },
            { id: 'a_dos', n: 'sac à dos', k: 'dos', c: '#5e472e' },
            // Lot 2 (David, 19/10) : la « sacoche » du brief, portée à la ceinture.
            { id: 'a_ceinture', n: 'sacoche de ceinture', k: 'ceinture', c: '#6f5434' },
        ];
        const AV_CHAPEAUX = [
            { id: null, n: 'aucun' },
            { id: 't_feutre', n: 'chapeau', c: '#5c4028' },
            { id: 't_gavroche', n: 'casquette', c: '#36405a' },
            { id: 't_beret', n: 'béret', c: '#3f4a36' },
            { id: 't_tricorne', n: 'tricorne', c: '#2a2420' },
            { id: 't_bonnet_noel', n: 'bonnet de Noël', c: '#a3242c' },
            { id: 't_sorciere', n: 'chapeau de sorcière', c: '#24202c' },
        ];
        const AV_VISAGES = [
            { id: 'v_simple', n: 'simple' }, { id: 'v_rondes', n: 'lunettes rondes' },
            { id: 'v_carrees', n: 'besicles' }, { id: 'v_cache', n: 'cache-œil' },
            { id: 'v_taches', n: 'taches de rousseur' },
        ];
        // Tenue par défaut (David, 19/10) : distincte de Clara, qui porte la veste
        // brune sur peau médiane — peau claire, cheveux châtains ébouriffés, manteau
        // bleu, pantalon anthracite, ni accessoire ni chapeau.
        const AV_TENUE_DEFAUT = { peau: 'p2', coupe: 'c_mop', coulCheveux: 'ch_chat', haut: 'h5',
                                  bas: 'b1', accessoire: null, chapeau: null, visage: 'v_simple' };
        // Ancienne tenue par défaut (v1.8.x) : une sauvegarde qui la porte encore
        // n'a jamais été personnalisée, elle passe à la nouvelle.
        const AV_TENUE_DEFAUT_V18 = { peau: 'p3', coupe: 'c_courts', coulCheveux: 'ch_brun', haut: 'h1',
                                      bas: 'b1', accessoire: null, chapeau: null, visage: 'v_simple' };
        let tenueAvatar = Object.assign({}, AV_TENUE_DEFAUT);
        const _avGet = (cat, id) => cat.find(x => x.id === id) || cat[0];
        // Familles de la tenue et leur catalogue (garde-robe, validation, hasard).
        const AV_FAMILLES = [
            { k: 'peau', n: 'Peau', cat: AV_PEAU }, { k: 'coupe', n: 'Coupe', cat: AV_COUPES },
            { k: 'coulCheveux', n: 'Couleur', cat: AV_CHEVEUX_COUL }, { k: 'haut', n: 'Haut', cat: AV_HAUTS },
            { k: 'bas', n: 'Bas', cat: AV_BAS }, { k: 'accessoire', n: 'Accessoire', cat: AV_ACCESSOIRES },
            { k: 'chapeau', n: 'Chapeau', cat: AV_CHAPEAUX }, { k: 'visage', n: 'Visage', cat: AV_VISAGES },
        ];
        // Pièces à gagner (David, 23/10). Peau, couleur et coupes restent toutes
        // libres (identité). AV_PIECES_BP sont réservées au battle pass ; les autres
        // sortent des coffres mystère et, parfois, des échoppes.
        const AV_PIECES_A_GAGNER = ['h2', 'h3', 'h6', 'h7', 'h8', 'h10', 'h11', 'h12',
            'b2', 'b4', 'b5', 'b6', 'j2', 'j4', 'j5', 'j6',
            'a_ech_r', 'a_ech_v', 'a_ech_b', 'a_sac_v', 'a_sac_n', 'a_etui', 'a_dos', 'a_ceinture',
            't_gavroche', 't_beret', 'v_carrees', 'v_cache'];
        const AV_PIECES_BP = ['t_beret', 'h7', 'v_cache', 'h6'];
        let avPiecesObtenues = [];    // pièces gagnées (sauvegardé)
        let avEchoppesDonnees = [];   // échoppes qui ont déjà donné leur pièce (sauvegardé)
        function avPieceLibre(id) { return !AV_PIECES_A_GAGNER.includes(id) || avPiecesObtenues.includes(id); }
        function avPieceInfo(id) {
            for (const f of AV_FAMILLES) { const o = f.cat.find(x => x.id === id); if (o) return { f, o }; }
            return null;
        }
        // Pièce au hasard parmi celles à gagner hors battle pass, jamais un doublon.
        function avTirerPiece() {
            const reste = AV_PIECES_A_GAGNER.filter(p => !AV_PIECES_BP.includes(p) && !avPiecesObtenues.includes(p));
            return reste.length ? reste[Math.floor(Math.random() * reste.length)] : null;
        }
        function avDonnerPiece(id) {
            if (!id) return null;
            if (!avPiecesObtenues.includes(id)) avPiecesObtenues.push(id);
            try { saveProgress(); } catch (e) {}
            return avPieceInfo(id);
        }
        // Icône d'une pièce pour les écrans de récompense (vignette de la garde-robe).
        function avPieceIcone(id) {
            const p = avPieceInfo(id);
            return p ? '<div style="width:84px;height:84px;margin:0 auto;">' + _grVignette(p.f.k, id).replace('<svg ', '<svg style="width:100%;height:100%;display:block;" ') + '</div>' : '👕';
        }
        // Tenue sûre : champs manquants complétés par le défaut ; identifiant
        // inconnu remplacé par le défaut de sa famille, avec un message en console.
        function avTenueValide(t) {
            const out = Object.assign({}, AV_TENUE_DEFAUT);
            if (!t || typeof t !== 'object') return out;
            AV_FAMILLES.forEach(f => {
                if (!(f.k in t)) return;
                if (f.cat.some(x => x.id === t[f.k])) out[f.k] = t[f.k];
                else console.warn('[avatar] « ' + t[f.k] + ' » inconnu pour ' + f.k + ' → ' + AV_TENUE_DEFAUT[f.k]);
            });
            return out;
        }
        function avTenueHasard() {
            const t = {};
            AV_FAMILLES.forEach(f => {
                const libres = f.cat.filter(o => avPieceLibre(o.id));
                t[f.k] = libres[Math.floor(Math.random() * libres.length)].id;
            });
            return t;
        }
        // Change la tenue, redessine les deux avatars et sauvegarde.
        function avChangerTenue(t) {
            tenueAvatar = avTenueValide(t);
            rafraichirAvatars();
            try { saveProgress(); } catch (e) {}
        }

        // Repère 'carte' : viewBox 0 0 36 48, pieds vers y=45. Repère 'studio' :
        // le même dessin enveloppé (pieds à l'origine, ordonnées négatives, échelle
        // du QG). Classes et transform-origin : ceux que visent les animations de
        // marche (avatarWalk*, avatarBob, avatarShadow), inchangées.
        // Ordre de dessin : ombre, jambes, chemise, veste, bras, accessoire,
        // cheveux arrière, oreilles, tête, yeux, visage, cheveux avant, couvre-chef.
        function construireAvatar(t, repere) {
            t = t || AV_TENUE_DEFAUT;
            const peau  = _avGet(AV_PEAU, t.peau).c;
            const coupe = _avGet(AV_COUPES, t.coupe);
            const chev  = _avGet(AV_CHEVEUX_COUL, t.coulCheveux).c;
            const h     = _avGet(AV_HAUTS, t.haut);
            const bas   = _avGet(AV_BAS, t.bas);
            const b     = bas.jupe ? AV_COLLANT : bas.c;
            const acc   = AV_ACCESSOIRES.find(a => a.id === t.accessoire);
            const cha   = AV_CHAPEAUX.find(c => c.id === t.chapeau);
            const vis   = _avGet(AV_VISAGES, t.visage).id;
            let s = '';
            s += `<ellipse class="avatar-shadow" cx="18" cy="46.4" rx="8" ry="2.4" fill="rgba(0,0,0,0.28)"/>`;
            s += `<g class="avatar-leg-l" style="transform-origin:14.4px 31px;">
                    <rect x="11.2" y="31" width="6.4" height="11.4" rx="2.6" fill="${b}"/>${bas.os ? `
                    <rect x="13.9" y="32.4" width="1" height="8.4" rx=".5" fill="#ece6d8"/>` : ''}
                    <rect x="10" y="41.4" width="8.2" height="4" rx="1.8" fill="#2a2420"/></g>`;
            s += `<g class="avatar-leg-r" style="transform-origin:21.6px 31px;">
                    <rect x="18.4" y="31" width="6.4" height="11.4" rx="2.6" fill="${b}"/>${bas.os ? `
                    <rect x="21.1" y="32.4" width="1" height="8.4" rx=".5" fill="#ece6d8"/>` : ''}
                    <rect x="17.8" y="41.4" width="8.2" height="4" rx="1.8" fill="#2a2420"/></g>`;
            s += `<g class="avatar-body-g" style="transform-origin:18px 24px;">`;
            if (bas.jupe) s += `<path d="M11.4 28.6 L24.6 28.6 L27.2 37.4 Q18 39.2 8.8 37.4 Z" fill="${bas.c}"/>`;
            s += `<rect x="13.4" y="17.6" width="9.2" height="14" rx="2.6" fill="${h.in}"/>`;
            if (h.ray) s += `<g fill="rgba(0,0,0,.14)"><rect x="13.4" y="19.4" width="9.2" height="1.4"/>
                    <rect x="13.4" y="22.6" width="9.2" height="1.4"/><rect x="13.4" y="25.8" width="9.2" height="1.4"/></g>`;
            s += `<path d="M10.4 21 q0 -3.4 3.4 -3.4 l1.4 0 l0 14 l-4.8 0 Z" fill="${h.c}"/>`;
            s += `<path d="M25.6 21 q0 -3.4 -3.4 -3.4 l-1.4 0 l0 14 l4.8 0 Z" fill="${h.c}"/>`;
            if (h.bret) s += `<path d="M14.6 17.8 L21.6 31.4" stroke="${h.bret}" stroke-width="1.8"/>`;
            // Pull de Noël : bande de losanges blancs entre deux filets.
            if (h.motif === 'noel')
                s += `<g fill="#f2ede4"><rect x="10.4" y="21.4" width="15.2" height=".8"/><rect x="10.4" y="25.4" width="15.2" height=".8"/>
                      <path d="M12.6 22.8 l1 1 l-1 1 l-1 -1 Z M15.3 22.8 l1 1 l-1 1 l-1 -1 Z M18 22.8 l1 1 l-1 1 l-1 -1 Z
                               M20.7 22.8 l1 1 l-1 1 l-1 -1 Z M23.4 22.8 l1 1 l-1 1 l-1 -1 Z"/></g>`;
            // Costume de squelette : colonne et côtes.
            if (h.motif === 'squelette')
                s += `<g fill="#ece6d8"><rect x="17.4" y="18.4" width="1.2" height="12" rx=".5"/>
                      <rect x="13.2" y="19.8" width="9.6" height="1.1" rx=".55"/><rect x="13.6" y="22.2" width="8.8" height="1.1" rx=".55"/>
                      <rect x="14.2" y="24.6" width="7.6" height="1.1" rx=".55"/>
                      <path d="M14.4 28.4 q3.6 -1.6 7.2 0 l-.6 1.6 q-3 -1 -6 0 Z"/></g>`;
            const brasMotif = h.motif === 'squelette'
                ? (x) => `<rect x="${x}" y="20.6" width="1" height="7" rx=".5" fill="#ece6d8"/>`
                : h.motif === 'noel' ? (x) => `<rect x="${x - 2.8}" y="26.6" width="6.6" height="2.2" rx="1" fill="#f2ede4"/>` : () => '';
            s += `<g class="avatar-arm-l" style="transform-origin:11px 20px;">
                    <rect x="4.6" y="19.2" width="6.6" height="9.6" rx="3" fill="${h.b}"/>${brasMotif(7.4)}</g>`;
            s += `<g class="avatar-arm-r" style="transform-origin:25px 20px;">
                    <rect x="24.8" y="19.2" width="6.6" height="9.6" rx="3" fill="${h.b}"/>${brasMotif(27.6)}</g>`;
            if (acc && acc.k === 'echarpe')
                s += `<path d="M12.6 18.4 q5.4 2.6 10.8 0 l0 2.6 q-5.4 2.6 -10.8 0 Z" fill="${acc.c}"/>
                      <path d="M21.4 20.6 l2.6 0 l-.6 6.4 l-2.4 0 Z" fill="${acc.c}"/>`;
            if (acc && acc.k === 'sac')
                s += `<path d="M12.4 18 L24 27" stroke="${acc.c}" stroke-width="1.4" opacity=".9"/>
                      <rect x="23" y="25.6" width="6.4" height="5.4" rx="1.4" fill="${acc.c}"/>
                      <rect x="23" y="25.6" width="6.4" height="1.8" rx=".8" fill="rgba(0,0,0,.25)"/>`;
            if (acc && acc.k === 'etui')
                s += `<path d="M12.4 18 L24 27" stroke="${acc.c}" stroke-width="1.4"/>
                      <rect x="23.6" y="22" width="4" height="10" rx="1.8" fill="${acc.c}"/>
                      <rect x="23.6" y="21" width="4" height="2" rx=".8" fill="#e3dac4"/>`;
            if (acc && acc.k === 'ceinture')
                s += `<rect x="10.4" y="29.4" width="15.2" height="1.6" rx=".6" fill="#3a2a1e"/>
                      <rect x="21.4" y="29.8" width="4.8" height="4.6" rx="1.2" fill="${acc.c}"/>
                      <rect x="21.4" y="29.8" width="4.8" height="1.6" rx=".6" fill="rgba(0,0,0,.25)"/>`;
            if (acc && acc.k === 'dos')
                s += `<rect x="6.4" y="19.6" width="5.6" height="9" rx="2" fill="${acc.c}"/>
                      <rect x="6.4" y="22.6" width="5.6" height="1.6" fill="rgba(0,0,0,.25)"/>`;
            if (coupe.back) s += coupe.back(chev);
            s += `<circle cx="9.8" cy="11" r="1.7" fill="${peau}"/><circle cx="26.2" cy="11" r="1.7" fill="${peau}"/>`;
            s += `<rect x="10" y="2.6" width="16" height="15" rx="6.4" fill="${peau}"/>`;
            s += `<ellipse cx="15.2" cy="10.6" rx="1.5" ry="2" fill="#17120f"/>
                  <ellipse cx="20.8" cy="10.6" rx="1.5" ry="2" fill="#17120f"/>`;
            if (vis === 'v_taches')
                s += `<g fill="rgba(0,0,0,.18)"><circle cx="13.4" cy="13" r=".5"/><circle cx="15.2" cy="13.8" r=".45"/>
                      <circle cx="20.8" cy="13.8" r=".45"/><circle cx="22.6" cy="13" r=".5"/></g>`;
            if (vis === 'v_rondes')
                s += `<g fill="none" stroke="#9a7b45" stroke-width=".9">
                      <circle cx="15.2" cy="10.6" r="2.8"/><circle cx="20.8" cy="10.6" r="2.8"/>
                      <path d="M17.9 10.6 h.2"/><path d="M12.4 10.6 h-1.6"/><path d="M23.6 10.6 h1.6"/></g>`;
            if (vis === 'v_carrees')
                s += `<g fill="none" stroke="#9a7b45" stroke-width=".9">
                      <rect x="12.4" y="8.4" width="5.2" height="4.4" rx=".8"/>
                      <rect x="18.4" y="8.4" width="5.2" height="4.4" rx=".8"/>
                      <path d="M17.6 10.6 h.8"/><path d="M12.4 10.6 h-1.6"/><path d="M23.6 10.6 h1.6"/></g>`;
            if (vis === 'v_cache')
                s += `<path d="M10.8 8 L25.4 9.6" stroke="#2a2420" stroke-width=".9"/>
                      <ellipse cx="20.8" cy="10.6" rx="2.6" ry="2.8" fill="#2a2420"/>`;
            s += coupe.front(chev);
            if (cha && cha.id === 't_feutre')
                s += `<ellipse cx="18" cy="5.4" rx="11" ry="2.4" fill="${cha.c}"/>
                      <path d="M12.6 5.4 q0 -4.6 5.4 -4.6 q5.4 0 5.4 4.6 Z" fill="${cha.c}"/>
                      <rect x="12.6" y="4.2" width="10.8" height="1.4" fill="rgba(0,0,0,.3)"/>`;
            if (cha && cha.id === 't_gavroche')
                s += `<path d="M10.2 6.4 q0 -5 7.8 -5 q7.8 0 7.8 5 Z" fill="${cha.c}"/>
                      <path d="M10.2 6.4 q-2.4 .4 -2.6 1.8 q4 .6 6 -.6 Z" fill="${cha.c}"/>`;
            if (cha && cha.id === 't_beret')
                s += `<path d="M10.6 6.2 q0 -5 7.4 -5 q7.4 0 7.4 5 q-7.4 1.6 -14.8 0 Z" fill="${cha.c}"/>
                      <circle cx="18" cy="1" r="1.2" fill="${cha.c}"/>`;
            // Tricorne : bords relevés en trois pointes, galon doré sur le bord.
            if (cha && cha.id === 't_tricorne')
                s += `<path d="M12.4 5.4 q0 -4.8 5.6 -4.8 q5.6 0 5.6 4.8 Z" fill="${cha.c}"/>
                      <path d="M6.6 6.2 Q8.4 1.4 13 2.6 Q15.6 3.4 18 3 Q20.4 3.4 23 2.6 Q27.6 1.4 29.4 6.2
                               Q24.6 4.6 18 8 Q11.4 4.6 6.6 6.2 Z" fill="${cha.c}"/>
                      <path d="M6.6 6.2 Q11.4 4.6 18 8 Q24.6 4.6 29.4 6.2" fill="none" stroke="#c9a24a" stroke-width=".8"/>`;
            // Bonnet de Noël : pointe retombant à droite, bordure et pompon blancs.
            if (cha && cha.id === 't_bonnet_noel')
                s += `<path d="M10.6 5.2 Q11.6 0.2 18.6 0.2 Q26 0.4 28.8 5.6 L27 5.8 Q25.6 2.6 22.8 2 Q24.4 3.4 25.2 5.2 Z" fill="${cha.c}"/>
                      <circle cx="28" cy="6.4" r="1.9" fill="#f2ede4"/>
                      <rect x="9.6" y="4.4" width="16.8" height="2.8" rx="1.4" fill="#f2ede4"/>`;
            // Chapeau de sorcière : pointe cassée vers la droite, ruban violet.
            if (cha && cha.id === 't_sorciere')
                s += `<path d="M12.4 6 L15.4 1 Q17.4 -2.6 21.2 -2.4 Q25 -2 26.8 .6 Q22.8 -.4 21.4 1.2 L23.6 6 Z" fill="${cha.c}"/>
                      <path d="M14.2 3 L22.2 3 L22.9 4.4 L13.4 4.4 Z" fill="#6b3f8f"/>
                      <ellipse cx="18" cy="6.2" rx="11.8" ry="2.2" fill="${cha.c}"/>`;
            s += `</g>`;
            if (repere === 'studio') return `<g transform="scale(1.42) translate(-18,-45.4)">${s}</g>`;
            return s;
        }

        // Régénère l'avatar de la carte et celui du QG. Les classes de marche
        // (.avatar-walking, .studio-walking) et l'orientation sont portées par les
        // conteneurs, que l'on ne touche pas : la marche en cours continue.
        function rafraichirAvatars() {
            const carte = document.getElementById('avatarSvg');
            if (carte) carte.innerHTML = construireAvatar(tenueAvatar, 'carte');
            const qg = document.getElementById('studioPlayerAvatar');
            if (qg) qg.innerHTML = construireAvatar(tenueAvatar, 'studio');
            const tete = document.getElementById('avatarTeteSvg');   // bouton du menu avatar
            if (tete) tete.innerHTML = construireAvatar(tenueAvatar, 'carte');
        }

        setTimeout(rafraichirAvatars, 0);   // avatar du QG (celui de la carte naît dans createMap)

        // ── Garde-robe (brief avatar, lot 3) ───────────────────────────────
        // Un seul rendu pour l'écran « Mon profil » et la penderie du QG ;
        // presentation : 'ecran' | 'panneau'. Chaque choix s'applique tout de
        // suite aux deux avatars et à l'aperçu, et la tenue est sauvegardée.
        let _grFamille = 'peau';
        function _grVignette(k, id) {
            const t = Object.assign({}, tenueAvatar, { [k]: id });
            const zoom = k === 'bas' ? 'translate(-6,-26) scale(1.5)'
                : (k === 'haut' || k === 'accessoire') ? 'translate(-8,-14) scale(1.45)'
                : 'translate(-10,2) scale(1.6)';
            return '<svg viewBox="0 0 36 40"><g transform="' + zoom + '">' + construireAvatar(t, 'carte') + '</g></svg>';
        }
        function rendreGardeRobe(hote, presentation) {
            if (!hote) return;
            hote.className = 'gr gr--' + presentation;
            const fam = AV_FAMILLES.find(x => x.k === _grFamille) || AV_FAMILLES[0];
            const apercu = '<div class="gr-apercu"><svg viewBox="-34 -74 68 80">' + construireAvatar(tenueAvatar, 'studio') + '</svg></div>';
            const onglets = '<div class="gr-onglets">' + AV_FAMILLES.map(x =>
                '<button class="gr-onglet' + (x.k === fam.k ? ' on' : '') + '" data-k="' + x.k + '">' + T(x.n) + '</button>').join('') + '</div>';
            const grille = '<div class="gr-grille">' + fam.cat.map((o, i) =>
                '<button class="gr-opt' + (tenueAvatar[fam.k] === o.id ? ' on' : '') + (avPieceLibre(o.id) ? '' : ' verrou') + '" data-i="' + i + '" title="' + o.n + '">'
                + (o.id === null ? '<span class="gr-opt-vide">' + T('aucun') + '</span>' : _grVignette(fam.k, o.id))
                + (avPieceLibre(o.id) ? '' : '<span class="gr-opt-cadenas">🔒</span>') + '</button>').join('') + '</div>';
            const actions = '<div class="gr-actions"><button class="gr-act" data-a="hasard">' + T('Au hasard') + '</button>'
                + '<button class="gr-act" data-a="defaut">' + T('Réinitialiser') + '</button>'
                + (presentation === 'ecran' ? '<button class="gr-act primaire" data-a="fermer">' + T('Fermer') + '</button>' : '') + '</div>';
            hote.innerHTML = apercu + onglets + grille + actions;
            const ongletsEl = hote.querySelector('.gr-onglets');
            const defile = ongletsEl.scrollLeft;
            hote.querySelectorAll('.gr-onglet').forEach(b => b.onclick = () => {
                _grFamille = b.dataset.k; rendreGardeRobe(hote, presentation);
                hote.querySelector('.gr-onglets').scrollLeft = defile;
            });
            hote.querySelectorAll('.gr-opt').forEach(b => b.onclick = () => {
                const id = fam.cat[+b.dataset.i].id;
                if (!avPieceLibre(id)) {
                    showToast(T(AV_PIECES_BP.includes(id) ? '🔒 Récompense du battle pass' : '🔒 À trouver dans les coffres mystère'));
                    return;
                }
                avChangerTenue(Object.assign({}, tenueAvatar, { [fam.k]: fam.cat[+b.dataset.i].id }));
                rendreGardeRobe(hote, presentation);
            });
            hote.querySelectorAll('.gr-act').forEach(b => b.onclick = () => {
                if (b.dataset.a === 'hasard') avChangerTenue(avTenueHasard());
                else if (b.dataset.a === 'defaut') avChangerTenue(AV_TENUE_DEFAUT);
                else if (b.dataset.a === 'fermer') { closeProfilScreen(); return; }
                rendreGardeRobe(hote, presentation);
            });
        }
        function openProfilScreen() {
            _hideAllNearbyConsoles('profil');
            rendreGardeRobe(document.getElementById('profilGardeRobe'), 'ecran');
            document.getElementById('profilScreen').classList.add('show');
        }
        // La tenue est déjà sauvegardée à chaque choix ; la fermeture la confirme.
        function closeProfilScreen() {
            try { saveProgress(); } catch (e) {}
            document.getElementById('profilScreen').classList.remove('show');
            _showNearbyConsoles('profil');
        }

        function _setAvatarFacing(deltaE) {
            const el = document.getElementById('avatarSvg');
            if (!el) return;
            if (deltaE > 0.01) el.style.transform = 'scaleX(1)';        // est → regarde à droite
            else if (deltaE < -0.01) el.style.transform = 'scaleX(-1)'; // ouest → regarde à gauche
        }

        function _geoStartLoop() { if (!_geoRAF) _geoRAF = requestAnimationFrame(_geoTick); }
        function _geoStopLoop() {
            if (_geoRAF) { cancelAnimationFrame(_geoRAF); _geoRAF = null; }
            _geoHalo(null);
            // Animation de marche lancée par le GPS : on l'arrête (celle du joystick n'est pas touchée).
            if (_geoMarche) {
                _geoMarche = false;
                const av = document.getElementById('playerAvatar');
                if (av) av.classList.remove('avatar-walking');
            }
        }

        // Halo d'incertitude (à la Google Maps) : cercle à plat sur la carte, rayon =
        // précision affichée, lissée par GeoEngine comme la position. Mis à jour
        // seulement quand il change de façon visible.
        let _geoHaloCle = '';
        function _geoHalo(ll) {
            if (!map) return;
            if (!map.getSource('geo-halo')) {
                if (!ll) return;
                try {
                    map.addSource('geo-halo', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
                    map.addLayer({ id: 'geo-halo', type: 'circle', source: 'geo-halo', paint: {
                        // Discret (16/11) : Pokémon GO n'affiche pas la précision GPS.
                        'circle-color': '#4F46E5', 'circle-opacity': 0.04,
                        'circle-stroke-color': '#4F46E5', 'circle-stroke-opacity': 0.14, 'circle-stroke-width': 1,
                        'circle-pitch-alignment': 'map', 'circle-radius': 0
                    } });
                } catch (e) { return; }   // style pas encore prêt : nouvel essai à l'image suivante
                _geoHaloCle = '';
            }
            // Mètres par pixel (tuiles de 512 px) à cette latitude et ce zoom
            const px = ll ? ll.accuracy / (40075016.686 * Math.cos(ll.lat * Math.PI / 180) / (512 * Math.pow(2, map.getZoom()))) : 0;
            const cle = ll ? ll.lat.toFixed(6) + ',' + ll.lng.toFixed(6) + ',' + px.toFixed(1) : '';
            if (cle === _geoHaloCle) return;
            _geoHaloCle = cle;
            map.getSource('geo-halo').setData(ll
                ? { type: 'Feature', geometry: { type: 'Point', coordinates: [ll.lng, ll.lat] } }
                : { type: 'FeatureCollection', features: [] });
            map.setPaintProperty('geo-halo', 'circle-radius', px);
        }

        // ── Caméra GPS (étage 5) ──
        // Vue proche : la carte tourne avec le cap du joueur, qui reste dans le
        // tiers bas de l'écran (décalage vers l'avant, plus vers le nord). Vue
        // d'ensemble : nord en haut. Zone morte : la caméra ne bouge pas tant que
        // le joueur reste à moins de CAMERA_DEADZONE_PX de sa place ; au-delà, elle
        // le suit en laisse ; à l'arrêt, elle se recale doucement sur lui.
        let _geoSuiviCoupe = false;    // vue d'ensemble : le joueur a déplacé la carte au doigt
        let _geoDoigtPose = false;     // doigt sur une carte déplaçable : la caméra GPS attend
        let _geoCamT = 0;
        let _geoCapEnCours = false;    // la caméra est en train de rattraper le cap (cf. bande morte)
        let _geoMarche = false;        // animation de marche de l'avatar en cours

        // Centre de caméra qui place le joueur au bon endroit pour ce cap de carte.
        // 16/11 : le décalage vers le bas de l'écran vient du padding (cf. _camPadding) ;
        // le centre de la caméra est désormais le joueur lui-même. Signature gardée
        // (cap, zoom) pour les appels existants.
        function _geoCentreCamera(ll, bearing, zoom) {
            return [ll.lng, ll.lat];
        }

        function _geoCamera(ll, now) {
            const C = GeoEngine.CONFIG;
            const dt = _geoCamT ? Math.min(now - _geoCamT, 1000) : 1000;
            _geoCamT = now;
            let b = map.getBearing();
            // Rotation manuelle façon Pokémon GO (16/11) : la carte garde la rotation
            // choisie au doigt, dans les deux vues ; seul le cône suit le cap.
            const cibleCap = b;
            const ecartCap = ((cibleCap - b + 540) % 360) - 180;
            // Hystérésis : on ne se met à tourner qu'au-delà de la bande morte, et on
            // tourne jusqu'à être calé à 2° près ; entre les deux, la caméra ne bouge pas.
            if (!_geoCapEnCours && Math.abs(ecartCap) > C.CAMERA_BEARING_DEADBAND_DEG) _geoCapEnCours = true;
            if (_geoCapEnCours) {
                b += ecartCap * (1 - Math.exp(-dt / C.CAMERA_BEARING_TAU_MS));
                if (Math.abs(ecartCap) < 2) _geoCapEnCours = false;
            }
            const cible = _geoCentreCamera(ll, b);
            const actuel = map.getCenter();
            const pc = map.project(cible), pa = map.project(actuel);
            const d = Math.hypot(pc.x - pa.x, pc.y - pa.y);
            let k = 0;
            if (d > C.CAMERA_DEADZONE_PX) k = 1 - C.CAMERA_DEADZONE_PX / d;                 // en laisse
            else if (GeoEngine.getState() === 'still' && d > 1) k = 1 - Math.exp(-dt / 600); // recalage à l'arrêt
            // Batterie (16/11) : jumpTo force un rendu complet de la mappe, même sans
            // changement. Appelé à chaque image, il la redessinait 60 fois par seconde
            // en continu. On ne bouge la caméra que si le déplacement se voit.
            if (d * k < 0.5 && Math.abs(b - map.getBearing()) < 0.05) return;
            map.jumpTo({
                center: [actuel.lng + (cible[0] - actuel.lng) * k, actuel.lat + (cible[1] - actuel.lat) * k],
                bearing: b
            });
        }

        function _geoTick(now) {
            const ll = gpsActive ? GeoEngine.getDisplay() : null;
            if (!playerMarker || !map || !ll) { _geoRAF = null; return; }
            // Avatar repositionné seulement s'il a bougé (≈ 1 cm) : setLngLat
            // réécrit son style à chaque appel.
            if (Math.abs(ll.lat - _dispLat) > 1e-7 || Math.abs(ll.lng - _dispLng) > 1e-7) {
                _dispLat = ll.lat; _dispLng = ll.lng;
                playerMarker.setLngLat([_dispLng, _dispLat]);
            }
            _geoHalo(ll);
            // Animation de marche (la même que celle du joystick) tant que le joueur avance.
            const f = GeoEngine.getFiltered(), etat = GeoEngine.getState();
            const marche = !!f && f.speed > 0.5 && etat !== 'still' && etat !== 'lost';
            if (marche !== _geoMarche) {
                _geoMarche = marche;
                const av = document.getElementById('playerAvatar');
                if (av) av.classList.toggle('avatar-walking', marche);
            }
            // L'avatar (vu de profil) regarde à gauche ou à droite de l'écran selon
            // son cap par rapport à la carte ; dans l'axe, il garde son côté.
            const hdg = GeoEngine.getHeading();
            if (hdg != null) {
                const cote = Math.sin((hdg - map.getBearing()) * Math.PI / 180);
                if (Math.abs(cote) > 0.5) _setAvatarFacing(cote);
            }
            // _viewTransition : pendant la bascule de la longue-vue, le suivi GPS
            // recentrait à chaque frame et coupait l'animation. Il attend son tour.
            if (!_cameraMoving && !_viewTransition && !_geoSuiviCoupe && !_geoDoigtPose) _geoCamera(ll, now);
            _geoRAF = requestAnimationFrame(_geoTick);
        }

        // Vue d'ensemble : un glissement au doigt coupe le suivi, le bouton
        // « recentrer » le rétablit (vue proche : caméra verrouillée, pas de pan).
        function _geoCouperSuivi() {
            if (!gpsActive || _geoSuiviCoupe) return;
            _geoSuiviCoupe = true;
            const btn = document.getElementById('geoRecentrerBtn');
            if (btn) btn.classList.add('show');
        }
        function geoRecentrer() {
            const btn = document.getElementById('geoRecentrerBtn');
            if (btn) btn.classList.remove('show');
            _geoSuiviCoupe = false;
            const ll = GeoEngine.getDisplay();
            if (!map || !ll) return;
            const duree = GeoEngine.CONFIG.CAMERA_RECENTER_MS;
            const bearing = map.getBearing();   // rotation manuelle gardée (16/11)
            _viewTransition = true;
            if (_viewTransitionTimer) clearTimeout(_viewTransitionTimer);
            _viewTransitionTimer = setTimeout(() => { _viewTransitionTimer = null; _viewTransition = false; }, duree + 20);
            map.easeTo({ center: _geoCentreCamera(ll, bearing), bearing: bearing, duration: duree });
        }

        // Déplacement DIRECT du perso (joystick/clavier : points très rapprochés,
        // pas d'animation sinon le perso traîne). Maintient _dispLat/_dispLng à jour
        // pour que le filtre GPS reparte de la bonne position si le GPS prend le relais.
        function updatePlayerOnMap() {
            if (!map || !playerMarker) return;
            // Déplacement direct (joystick/clavier) : on coupe la boucle d'affichage
            // GPS pour éviter tout conflit (elle repart au prochain fix).
            _geoStopLoop();
            _dispLat = playerPos.lat;
            _dispLng = playerPos.lng;
            playerMarker.setLngLat([playerPos.lng, playerPos.lat]);
            // Une animation caméra pilotée (bascule de vue) est prioritaire.
            if (_cameraMoving || _viewTransition) return;
            // Caméra posée sur le personnage, sans animation : l'easeTo de 120 ms
            // verrouillé 100 ms faisait courir la mappe derrière le marqueur, qui
            // lui sautait à chaque tick — d'où le tremblement. Même principe que
            // _geoTick côté GPS : on pose, on n'anime pas. Le lissage vient de la
            // fréquence d'appel (rAF, cf. startJoystickMovement).
            // Zoom, inclinaison et rotation choisis au doigt sont gardés (16/11).
            const currentPitch = _mapViewMode === 'far' ? MAP_VIEW.far.pitch : _camPitch(map.getZoom());
            map.easeTo({
                center:  _geoCentreCamera(playerPos, map.getBearing()),
                pitch:   currentPitch,
                bearing: map.getBearing(),
                duration: 0,
                easing: t => t
            });
        }

        // Déplacement via GPS : la boucle d'affichage suit GeoEngine.getDisplay().
        function updatePlayerOnMapSmooth() {
            if (!map || !playerMarker) return;
            // Premier placement : on pose direct (évite un glissement depuis Lyon),
            // on cale la caméra (pitch isométrique), puis le filtre prend le relais.
            if (_dispLat == null) {
                _dispLat = playerPos.lat;
                _dispLng = playerPos.lng;
                playerMarker.setLngLat([playerPos.lng, playerPos.lat]);
                const pitch0 = _mapViewMode === 'far' ? MAP_VIEW.far.pitch : _camPitch(map.getZoom());
                map.easeTo({ center: _geoCentreCamera(playerPos, map.getBearing()), pitch: pitch0, bearing: map.getBearing(), duration: 120, easing: t => t });
            }
            _geoStartLoop();
        }


        // ==================== MOVEMENT ====================

        document.addEventListener('keydown', (e) => {
            // Gestion de la touche Échap pour annuler le mode lumen dans la la voûte
            if (e.key === 'Escape' && document.getElementById('mindmapScreen').classList.contains('show')) {
                if (mmLumenMode) {
                    mmLumenMode = false;
                    updateLumenBtn();
                    if (mmCanvas) mmCanvas.style.cursor = 'grab';
                    e.preventDefault();
                    return;
                }
            }
            
            if (document.getElementById('collectionsPanel').classList.contains('show') ||
                document.getElementById('cardPopup').classList.contains('show') ||
                document.getElementById('cardDetailView').classList.contains('show')) return;

            // Flèches relatives à l'écran, comme le joystick (16/11) : la carte peut
            // être tournée, « haut » = cap de la caméra.
            const rel = { ArrowUp: 0, ArrowRight: 90, ArrowDown: 180, ArrowLeft: 270 }[e.key];
            if (rel == null) return;
            const cap = ((map ? map.getBearing() : 0) + rel + 360) % 360;
            const r = cap * Math.PI / 180;

            e.preventDefault();
            _capJoystick = cap;
            playerPos = { lat: playerPos.lat + Math.cos(r) * MOVE_SPEED,
                          lng: playerPos.lng + Math.sin(r) * MOVE_SPEED / Math.cos(playerPos.lat * Math.PI / 180) };
            if (playerMarker && map) {
                updatePlayerOnMap();
            }
            checkNearbyPOI();
        });



        function scrollIconSVG(size) {
            const s = size || 26;
            const r = s / 26; // ratio
            const w = Math.round(s), h2 = Math.round(s * 28/26);
            return `<svg width="${w}" height="${h2}" viewBox="0 0 26 28" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="4" y="4" width="18" height="20" rx="2" fill="#FEF3C7" stroke="#D97706" stroke-width="1.5"/>
                <rect x="2" y="3" width="5" height="22" rx="2.5" fill="#F59E0B" stroke="#D97706" stroke-width="1"/>
                <rect x="19" y="3" width="5" height="22" rx="2.5" fill="#F59E0B" stroke="#D97706" stroke-width="1"/>
                <line x1="8" y1="10" x2="18" y2="10" stroke="#D97706" stroke-width="1" opacity="0.6"/>
                <line x1="8" y1="14" x2="18" y2="14" stroke="#D97706" stroke-width="1" opacity="0.6"/>
                <line x1="8" y1="18" x2="14" y2="18" stroke="#D97706" stroke-width="1" opacity="0.6"/>
            </svg>`;
        }


