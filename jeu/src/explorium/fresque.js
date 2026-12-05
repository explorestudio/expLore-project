        // ═══════════════════════════════════════════════════════════
        // FRESQUE — diapositive de tableaux narratifs
        // Remplace l'ancienne BD. Chaque tableau = un média/étape de la grappe.
        // Médias non complétés = voilés (consultables mais grisés + cadenas).
        // ═══════════════════════════════════════════════════════════
        // ═══════════════════════════════════════════════════════════
        // VERRIÈRE — la planche recomposée d'une grappe
        // Module porté d'indextest.html (mêmes noms de fonctions) ; le rendu
        // vitrail y est remplacé par une planche BD lue de bas en haut, en étages.
        // Dans un étage, les cases sont sœurs : aucun ordre imposé. Un étage ne
        // s'ouvre que lorsque le précédent est entièrement obtenu.
        // Deux verrous distincts :
        //   · le verrou d'étage ne dépend QUE de l'étage précédent ;
        //   · l'état d'une case ouverte ne dépend QUE de ses cartes et niveaux.
        // Le moteur ne connaît aucune grappe : géométrie, étages, motifs et
        // textes viennent des données (GRAPPE_QUESTS[g].verriere).
        // ═══════════════════════════════════════════════════════════

        // Motifs et couleurs par défaut, pour les cases qui ne portent pas les leurs.
        const VERRIERE_COULEURS = ['#c98b3a', '#3c5a8c', '#2f6b62', '#a8472f', '#6b4a9e', '#26314f', '#b8891a'];
        const VERRIERE_PICS     = ['presse', 'lettre', 'foule', 'plume', 'flamme', 'livre'];
        const VR_TRAIT = '#1a1714', VR_CRAYON = '#8b93ad', VR_PAPIER = '#e8dfd0', VR_FEUILLE = '#efe9dc';

        // ── Pictogrammes au trait (planche_atelier.html, brief « ville du livre ») ──
        // Tracés dans un cadre 400 × 300, trait papier ; les traits dorés portent
        // leur propre couleur. Servent aux cases de la planche et aux écrans du lecteur.
        const VR_OR = '#d9a441', VR_PAPIER_TRAIT = '#f4ecdb';
        const VR_PICTOS = {
            copiste: `<path d="M110 220 l70 -36 l0 -16 l-70 36 z"/><path d="M126 184 l62 -32"/>
              <path d="M196 140 a18 18 0 1 0 .1 0"/><path d="M196 158 v44 M196 196 l-20 28 M196 196 l20 26"/>
              <path d="M196 170 l-24 10"/><path d="M250 128 h34 v72 h-34 z" opacity=".5"/>`,
            supports: `<path d="M84 110 h110 v94 h-110 z"/><path d="M94 130 h90 M94 150 h90 M94 170 h66"/>
              <path d="M226 110 h88 v94 h-88 z" stroke="${VR_OR}"/>
              <path d="M236 130 h68 M236 150 h68 M236 170 h48" stroke="${VR_OR}"/>
              <path d="M118 236 h58 M248 236 h46" opacity=".5"/>`,
            armoire: `<path d="M120 70 h160 v170 h-160 z"/><path d="M200 70 v170"/>
              <path d="M140 96 h40 M140 120 h40 M140 144 h40 M140 168 h40"/>
              <path d="M220 96 h40 M220 120 h40 M220 144 h40 M220 168 h40"/>
              <circle cx="200" cy="206" r="12" stroke="${VR_OR}"/><path d="M200 206 v14" stroke="${VR_OR}"/>`,
            presse: `<path d="M120 90 v134 M280 90 v134"/><path d="M108 100 h184 M112 168 h176 M116 218 h168"/>
              <path d="M200 90 v-26 M172 64 h56"/><path d="M158 130 l44 -12 l10 34 l-44 12 z" stroke="${VR_OR}"/>`,
            maison: `<path d="M70 230 h120 v-90 l-60 -40 l-60 40 z"/><path d="M100 230 v-50 h40 v50"/>
              <path d="M210 224 v-66 M282 224 v-66" stroke="${VR_OR}"/>
              <path d="M202 162 h88 M206 198 h80" stroke="${VR_OR}"/>
              <path d="M40 250 q90 -20 180 -6 q90 14 150 -4" opacity=".45"/>`,
            colophon: `<path d="M120 70 h160 v170 h-160 z"/>
              <path d="M142 102 h116 M142 122 h116 M142 142 h116 M142 162 h78"/>
              <path d="M142 198 h116" stroke="${VR_OR}"/><path d="M152 216 h96" stroke="${VR_OR}"/>`,
            rue: `<path d="M40 240 h320"/><path d="M62 240 v-92 l32 -26 l32 26 v92"/>
              <path d="M142 240 v-104 l30 -24 l30 24 v104"/><path d="M222 240 v-96 l30 -24 l30 24 v96"/>
              <path d="M302 240 v-88 l28 -22 l28 22 v88"/>
              <path d="M78 150 h32 M158 138 h32 M238 146 h32 M316 152 h28" stroke="${VR_OR}"/>`,
            atelier: `<path d="M60 230 v-92 M150 230 v-92"/><path d="M50 146 h110 M54 196 h102"/>
              <path d="M105 138 v-20 M84 118 h42"/>
              <path d="M228 140 a16 16 0 1 0 .1 0"/><path d="M228 156 v44 M228 194 l-18 26 M228 194 l18 24"/>
              <path d="M296 146 a15 15 0 1 0 .1 0"/><path d="M296 161 v42 M296 196 l-16 24 M296 196 l16 22"/>
              <path d="M244 174 l38 -10" stroke="${VR_OR}"/>`,
            contrat: `<path d="M110 80 h170 v160 h-170 z"/><path d="M130 112 h130 M130 134 h130 M130 156 h90"/>
              <circle cx="246" cy="196" r="18" stroke="${VR_OR}"/>
              <path d="M246 214 v18 M240 232 h12" stroke="${VR_OR}"/>`,
            presse_arret: `<path d="M120 90 v134 M280 90 v134"/><path d="M108 100 h184 M116 218 h168"/>
              <path d="M200 90 v-26 M172 64 h56"/>
              <path d="M150 140 l100 60 M250 140 l-100 60" stroke="${VR_OR}"/>`,
            supplique: `<path d="M120 76 h160 v152 h-160 z"/>
              <path d="M140 108 h120 M140 130 h120 M140 152 h80"/>
              <path d="M196 186 h64" stroke="${VR_OR}"/>
              <circle cx="156" cy="192" r="16" stroke="${VR_OR}"/>`,
            // Chantier (1er nov.) : échafaudage, et l'enclume mémorielle de la forge.
            echafaudage: `<path d="M60 250 h280" opacity=".5"/><path d="M112 250 V72 M288 250 V72"/>
              <path d="M98 112 H302 M98 182 H302"/><path d="M112 112 L288 182 M288 112 L112 182" opacity=".5"/>
              <path d="M200 182 L288 250 M200 182 L112 250" opacity=".35"/>
              <path d="M232 112 v-24 h24 v24" opacity=".6"/>`,
            enclume: `<path d="M138 150 H258 L294 162 L258 176 H138 Z"/><path d="M138 150 L118 162 L138 176"/>
              <path d="M170 176 L158 218 H238 L226 176"/><path d="M142 218 H254"/>`,
            cloitre: `<path d="M60 240 h280"/><path d="M90 240 v-110 M160 240 v-110 M230 240 v-110 M300 240 v-110"/>
              <path d="M90 130 q35 -40 70 0 q35 -40 70 0 q35 -40 70 0"/>
              <path d="M60 110 h280" opacity=".5"/>`,
        };

        // ── Étages : déclarés, sinon un seul étage ouvert ───────────
        // Retourne [[caseId…], …] du bas vers le haut.
        function verriereEtages(grappeId) {
            const grappe = GRAPPE_QUESTS[grappeId];
            const decl = grappe && grappe.verriere;
            if (decl && Array.isArray(decl.etages) && decl.etages.length) return decl.etages;
            const cases = ((grappe && grappe.bd && grappe.bd.cases) || []).map(c => c.id);
            return cases.length ? [cases] : [];
        }

        // ── Géométrie : déclarée, ou planche par défaut ─────────────
        // Par défaut : un rang par étage (ou par paire de cases s'il n'y a qu'un
        // étage), empilés de bas en haut sur la feuille. Aucune grappe sans planche.
        function _verriereGrilleParDefaut(rangs) {
            const R = rangs.length, GOUT = 44, HAUT = 60, BAS = 900;
            const hRang = (BAS - HAUT - (R - 1) * GOUT) / Math.max(1, R);
            const panneaux = [];
            rangs.forEach((rang, r) => {
                const k = rang.length, y = BAS - (r + 1) * hRang - r * GOUT;
                let w = (520 - (k - 1) * 16) / k;
                if (k === 1) w = Math.min(w, 340);
                const x0 = 300 - (k * w + (k - 1) * 16) / 2;
                rang.forEach((caseId, i) => {
                    panneaux.push({ caseId, box: [x0 + i * (w + 16), y, w, hRang], rot: ((r + i) % 2 ? 1 : -1) * 0.9 });
                });
            });
            return panneaux;
        }

        function verriereGeometrie(grappeId) {
            const grappe = GRAPPE_QUESTS[grappeId];
            const decl = grappe && grappe.verriere;
            if (decl && Array.isArray(decl.panneaux) && decl.panneaux.length) {
                return { viewBox: decl.viewBox || [0, 0, 600, 940], panneaux: decl.panneaux };
            }
            let rangs = verriereEtages(grappeId);
            if (rangs.length === 1 && rangs[0].length > 2) {
                const cases = rangs[0]; rangs = [];
                for (let i = 0; i < cases.length; i += 2) rangs.push(cases.slice(i, i + 2));
            }
            return { viewBox: [0, 0, 600, 940], panneaux: _verriereGrilleParDefaut(rangs) };
        }

        // ── États ──────────────────────────────────────────────────
        function _verriereEtapeDeCase(grappeId, caseId) {
            const etapes = (GRAPPE_QUESTS[grappeId] && GRAPPE_QUESTS[grappeId].quete
                            && GRAPPE_QUESTS[grappeId].quete.etapes) || [];
            for (let i = 0; i < etapes.length; i++) {
                if ((etapes[i].rewardCases || []).includes(caseId)) return { etape: etapes[i], idx: i };
            }
            return null;
        }

        // Index d'étage d'une case (0 = racine), -1 si la case n'est rangée nulle part.
        function _verriereEtageDeCase(grappeId, caseId) {
            return verriereEtages(grappeId).findIndex(e => e.includes(caseId));
        }

        function _verriereCaseObtenue(grappeId, caseId) {
            const t = _verriereEtapeDeCase(grappeId, caseId);
            return !!(t && !t.etape.chantier && grappeQuestState[grappeId] && grappeQuestState[grappeId][t.etape.id] === 'completed');
        }

        // Stade d'une case en chantier (David, 1er nov.) : 'forge' quand toutes ses
        // cartes sont trouvées aux niveaux exigés, 'echafaudage' dès qu'une de ses
        // cartes est trouvée (niveau indifférent), 'vide' sinon. null hors chantier.
        function _vrStadeChantier(grappeId, caseId) {
            const t = _verriereEtapeDeCase(grappeId, caseId);
            if (!t || !t.etape.chantier) return null;
            const req = t.etape.prerequis || [];
            const a = r => collectedCards.includes(r.cardId);
            if (req.length && req.every(r => a(r) && ((cardLevels[r.cardId] || {}).level || 0) >= r.minLevel)) return 'forge';
            return req.some(a) ? 'echafaudage' : 'vide';
        }

        // Étage achevé ? Toutes ses cases obtenues ; une case en chantier compte
        // quand elle a atteint la forge (sinon les étages du haut resteraient
        // fermés pour toujours).
        function verriereEtageAcheve(grappeId, idx) {
            const e = verriereEtages(grappeId)[idx];
            // Un étage pas encore atteint n'est jamais achevé : sans ça, des chantiers à
            // la forge ouvraient l'étage du dessus alors que le leur était encore fermé.
            if (idx > 0 && !verriereEtageAcheve(grappeId, idx - 1)) return false;
            return !!(e && e.every(c => _verriereCaseObtenue(grappeId, c) || _vrStadeChantier(grappeId, c) === 'forge'));
        }

        // Verrou d'étage : ne dépend QUE de l'étage précédent.
        function verriereEtageOuvert(grappeId, idx) {
            return idx <= 0 || verriereEtageAcheve(grappeId, idx - 1);
        }

        // État propre d'une case : ne dépend QUE de ses cartes et de leurs niveaux.
        function verriereEtatBrut(grappeId, caseId) {
            const t = _verriereEtapeDeCase(grappeId, caseId);
            if (!t) return 'inconnu';
            if (t.etape.chantier) {
                const st = _vrStadeChantier(grappeId, caseId);
                return st === 'vide' ? 'inconnu' : st;
            }
            const st = _getEtapeStatus(grappeId, t.etape);
            if (st === 'completed') return 'obtenu';
            if (st === 'active')    return 'encours';
            if (st === 'available') return 'pret';
            // Frontière entre la case blanche (aucune de ses cartes) et le crayonné.
            const auMoinsUn = (t.etape.prerequis || []).some(r => collectedCards.includes(r.cardId));
            return auMoinsUn ? 'entrevu' : 'inconnu';
        }

        // Forçage du mode test : { grappeId: { indexPanneau: état } }. Permet de
        // vérifier les six rendus sans réunir les prérequis.
        let _vrForcage = {};

        function verriereEtats(grappeId, panneaux) {
            const etats = panneaux.map(p => {
                const brut = verriereEtatBrut(grappeId, p.caseId);
                if (brut === 'obtenu') return brut;
                return verriereEtageOuvert(grappeId, _verriereEtageDeCase(grappeId, p.caseId)) ? brut : 'verrouille';
            });
            // Le forçage de test s'applique en dernier.
            const forces = _vrForcage[grappeId];
            if (forces) Object.entries(forces).forEach(([i, e]) => { etats[i] = e; });
            return etats;
        }

        // ── État d'écran + mémoire des cases déjà vues colorisées ────
        let verriereState = {
            grappeId: null, geo: null, etats: [],
            panneauOuvert: null, viewBoxBase: null, animId: null,
        };
        // { grappeId: [caseId… | 'etage:N'…] } — cases dont la colorisation, et
        // étages dont l'ouverture, ont déjà été vus dans la planche. Sert à n'animer
        // qu'une fois, et à éteindre la pastille.
        let verriereVues = {};
        // { grappeId: true } — mise en lumière du complet déjà jouée.
        let verriereEclatVu = {};

        let SVGNS_VR = 'http://www.w3.org/2000/svg';
        function _vrEl(nom, attrs) {
            const el = document.createElementNS(SVGNS_VR, nom);
            Object.entries(attrs || {}).forEach(([k, v]) => el.setAttribute(k, v));
            return el;
        }

        // ── Motifs : tracés de BD, sans dépendance externe ─────────
        // sw : épaisseur de trait (crayon plus fin que l'encre).
        function _vrPic(kind, x, y, w, h, color, sw) {
            const g = _vrEl('g');
            const s = Math.min(w, h) / 170;
            const L = (d, k) => g.appendChild(_vrEl('path', {
                d, fill: 'none', stroke: color, 'stroke-width': (sw || 6) * (k || 1) * s,
                'stroke-linecap': 'round', 'stroke-linejoin': 'round',
            }));
            const cx = x + w / 2, cy = y + h / 2 - 6, u = Math.min(w, h) / 2.7;
            if (kind === 'presse') {
                L(`M${cx-u*.8} ${cy-u*.8} v${u*1.6} M${cx+u*.8} ${cy-u*.8} v${u*1.6}
                   M${cx-u*.92} ${cy-u*.72} h${u*1.84} M${cx-u*.88} ${cy} h${u*1.76}
                   M${cx-u*.84} ${cy+u*.7} h${u*1.68} M${cx} ${cy-u*.8} v${-u*.32}`, 1.3);
            } else if (kind === 'lettre') {
                L(`M${cx-u*.55} ${cy-u*.62} a${u*.26} ${u*.26} 0 1 0 .1 0
                   M${cx-u*.55} ${cy-u*.3} v${u*.6} M${cx-u*.55} ${cy+u*.3} l${-u*.26} ${u*.5}
                   M${cx-u*.55} ${cy+u*.3} l${u*.26} ${u*.48} M${cx-u*.55} ${cy-u*.05} l${u*.6} ${u*.14}`);
                L(`M${cx+u*.3} ${cy-u*.12} h${u*.74} v${u*.6} h${-u*.74} z M${cx+u*.67} ${cy-u*.12} v${u*.6}`, .75);
            } else if (kind === 'foule') {
                [-.8, 0, .78].forEach((k, i) => L(`M${cx+u*k} ${cy-u*.62} a${u*.23} ${u*.23} 0 1 0 .1 0
                   M${cx+u*k} ${cy-u*.34} v${u*.58} M${cx+u*k} ${cy+u*.24} l${-u*.22} ${u*.5}
                   M${cx+u*k} ${cy+u*.24} l${u*.22} ${u*.48}`, 1 - i * .07));
            } else if (kind === 'plume') {
                L(`M${cx-u*.5} ${cy-u*.6} a${u*.26} ${u*.26} 0 1 0 .1 0
                   M${cx-u*.5} ${cy-u*.28} v${u*.72} M${cx-u*.5} ${cy+u*.44} l${-u*.26} ${u*.46}
                   M${cx-u*.5} ${cy+u*.44} l${u*.26} ${u*.44} M${cx-u*.24} ${cy-u*.08} l${u*.76} ${-u*.56}
                   M${cx+u*.52} ${cy-u*.64} l${-u*.16} ${u*.34}`);
            } else if (kind === 'flamme') {
                g.appendChild(_vrEl('path', {
                    d: `M${cx-u*.42} ${cy+u*.82} q${u*.5} -${u*1.06} ${-u*.04} -${u*1.66}
                        q${u*.98} ${u*.42} ${u*.76} ${u*1.24} q${u*.38} -${u*.34} ${u*.26} -${u*.8}
                        q${u*.56} ${u*.8} ${u*.12} ${u*1.22} z`,
                    fill: color,
                }));
            } else if (kind === 'livre') {
                L(`M${cx-u*.84} ${cy-u*.56} h${u*1.68} v${u*1.3} h${-u*1.68} z M${cx} ${cy-u*.56} v${u*1.3}`, 1.15);
                L(`M${cx-u*.58} ${cy-u*.22} h${u*.42} M${cx-u*.58} ${cy+u*.06} h${u*.42}
                   M${cx+u*.18} ${cy-u*.22} h${u*.42} M${cx+u*.18} ${cy+u*.06} h${u*.42}`, .7);
            }
            return g;
        }

        // ── Décor : la nuit de l'Explorium ──────────────────────────
        // Brief « ville du livre » (1er nov.) : plus de feuille de papier. Fond
        // d'encre et halo violet, celui de l'Explorium ; la poussière (canvas
        // #verriereDust) monte par-dessus.
        function _verriereDessinerDecor(vb) {
            const decor = document.getElementById('verriereDecor');
            decor.innerHTML = '';
            const [X, Y, W, H] = vb;
            const halo = _vrEl('radialGradient', { id: 'vrHalo', cx: '50%', cy: '58%', r: '62%' });
            halo.appendChild(_vrEl('stop', { offset: '0%', 'stop-color': '#5a3ca0', 'stop-opacity': '.22' }));
            halo.appendChild(_vrEl('stop', { offset: '100%', 'stop-color': '#5a3ca0', 'stop-opacity': '0' }));
            decor.appendChild(halo);
            // Rayures du bandeau de chantier (cases en construction)
            const ray = _vrEl('pattern', { id: 'vrRayures', width: 14, height: 14, patternUnits: 'userSpaceOnUse',
                patternTransform: 'rotate(45)' });
            ray.appendChild(_vrEl('rect', { width: 7, height: 14, fill: VR_OR, opacity: '.75' }));
            decor.appendChild(ray);
            decor.appendChild(_vrEl('rect', { x: X - W, y: Y - H, width: W * 3, height: H * 3, fill: '#08070a' }));
            decor.appendChild(_vrEl('rect', { x: X, y: Y, width: W, height: H, fill: 'url(#vrHalo)' }));
        }

        // ── Sèves : chaque case relie celle qu'elle alimente ────────
        // Liens déclarés (verriere.liens, en numéros de média), sinon chaque case
        // rejoint la plus proche de l'étage suivant. Retourne [[caseBas, caseHaut]…].
        function _verriereLiens(grappeId, panneaux) {
            const decl = GRAPPE_QUESTS[grappeId] && GRAPPE_QUESTS[grappeId].verriere
                && GRAPPE_QUESTS[grappeId].verriere.liens;
            const parN = n => (panneaux.find(p => p.n === n) || {}).caseId;
            if (Array.isArray(decl)) return decl.map(([a, b]) => [parN(a), parN(b)]).filter(([a, b]) => a && b);
            const etages = verriereEtages(grappeId), cx = id => {
                const b = (panneaux.find(p => p.caseId === id) || {}).box; return b ? b[0] + b[2] / 2 : 0;
            };
            const out = [];
            for (let i = 0; i < etages.length - 1; i++) etages[i].forEach(c => {
                const haut = etages[i + 1].slice().sort((u, v) => Math.abs(cx(u) - cx(c)) - Math.abs(cx(v) - cx(c)))[0];
                if (haut) out.push([c, haut]);
            });
            return out;
        }

        // Courbe du haut de la case du bas au bas de la case du haut.
        // data-tier = étage de la case du BAS (sert à l'animation d'ouverture d'étage).
        function _verriereDessinerSeves(grappeId, panneaux) {
            const g = document.getElementById('verriereSeves');
            g.innerHTML = '';
            const boxDe = id => (panneaux.find(p => p.caseId === id) || {}).box;
            _verriereLiens(grappeId, panneaux).forEach(([a, b]) => {
                const A = boxDe(a), B = boxDe(b);
                if (!A || !B) return;
                const x1 = A[0] + A[2] / 2, y1 = A[1], x2 = B[0] + B[2] / 2, y2 = B[1] + B[3], ym = (y1 + y2) / 2;
                g.appendChild(_vrEl('path', {
                    d: `M${x1} ${y1} C ${x1} ${ym}, ${x2} ${ym}, ${x2} ${y2}`,
                    class: 'seve', 'data-a': a, 'data-b': b, 'data-tier': _verriereEtageDeCase(grappeId, a),
                    fill: 'none', 'stroke-width': 2.5, 'stroke-linecap': 'round',
                }));
            });
            _verrierePeindreSeves();
        }

        // Dorée et pleine quand les deux cases sont obtenues, grise et hachurée sinon.
        function _verrierePeindreSeves() {
            const gid = verriereState.grappeId;
            document.querySelectorAll('#verriereSeves .seve').forEach(el => {
                const ok = _verriereCaseObtenue(gid, el.getAttribute('data-a'))
                    && _verriereCaseObtenue(gid, el.getAttribute('data-b'));
                el.setAttribute('stroke', ok ? VR_OR : '#3a3650');
                el.setAttribute('opacity', ok ? '.8' : '.6');
                if (ok) el.removeAttribute('stroke-dasharray');
                else el.setAttribute('stroke-dasharray', '8 7');
            });
        }

        // ── Construction d'une case ─────────────────────────────────
        // L'ordre des calques est impératif : ombre, feuille, couleur, crayonné,
        // encrage, cartouche de date, signet, cadre, liseré. C'est cet ordre qui
        // permet aux six états de n'être qu'un jeu d'opacités.
        function _verriereConstruire() {
            const svg = document.getElementById('verriereSvg');
            const panes = document.getElementById('verrierePanneaux');
            const { geo, etats, grappeId } = verriereState;
            panes.innerHTML = '';
            const vb = geo.viewBox;
            verriereState.viewBoxBase = vb.slice();
            svg.setAttribute('viewBox', vb.join(' '));
            _verriereDessinerDecor(vb);
            _verriereDessinerSeves(grappeId, geo.panneaux);

            geo.panneaux.forEach((p, i) => {
                const [x, y, w, h] = p.box;
                const g = _vrEl('g', { class: 'case', 'data-i': i, 'data-s': etats[i] });
                if (p.rot) g.setAttribute('transform', `rotate(${p.rot} ${x + w / 2} ${y + h / 2})`);
                const rect = (cls, fill, stroke, sw) => {
                    const e = _vrEl('rect', { x, y, width: w, height: h, fill: fill || 'none' });
                    if (stroke) { e.setAttribute('stroke', stroke); e.setAttribute('stroke-width', sw || 4); }
                    if (cls) e.setAttribute('class', cls);
                    return e;
                };
                const coul = p.coul || VERRIERE_COULEURS[i % VERRIERE_COULEURS.length];
                // Case en chantier : jamais son pictogramme réel (il en dirait trop sur
                // un récit pas encore écrit), un échafaudage à la place.
                const enChantier = !!((_verriereEtapeDeCase(grappeId, p.caseId) || {}).etape || {}).chantier;
                if (enChantier) g.classList.add('chantier');
                const motif = enChantier ? 'echafaudage' : (p.pic || VERRIERE_PICS[i % VERRIERE_PICS.length]);
                // Brief « ville du livre » (1er nov.) : l'état se lit sans texte.
                // Obtenue : fond à la teinte du média, pictogramme net, titre lisible.
                // Non obtenue : fond très sombre, pictogramme à 20 %, titre estompé.
                // Verrouillée par son étage : contour en pointillés (CSS, data-s).
                const feuille = rect('feuille', '#13111c'); feuille.setAttribute('rx', 3);
                g.appendChild(feuille);
                const gCoul = _vrEl('g', { class: 'coul' });
                const fond = rect(null, coul); fond.setAttribute('rx', 3); fond.setAttribute('opacity', '.6');
                gCoul.appendChild(fond);
                g.appendChild(gCoul);

                const pic = _vrEl('g', { class: 'pic' });
                // Couverture (David, 04/11) : un média écrit montre la scène illustrée de
                // son premier écran (sa « couverture »), en pleine case, au lieu d'un
                // pictogramme au trait trop petit pour dire ce qu'il raconte. Bandeau
                // sombre en pied pour le titre. Les états (opacité de .pic) s'appliquent.
                const etCouv = enChantier ? null : _verriereEtapeDeCase(grappeId, p.caseId);
                const ecran0 = etCouv && etCouv.etape.media && etCouv.etape.media.texteValide
                    && (etCouv.etape.media.ecrans || [])[0];
                const sceneCouv = ecran0 && VR_SCENES[ecran0.s];
                if (sceneCouv) {
                    const sv = _vrEl('svg', { class: 'couv', x, y, width: w, height: h,
                        viewBox: '0 0 400 300', preserveAspectRatio: 'xMidYMid slice' });
                    sv.innerHTML = sceneCouv();
                    pic.appendChild(sv);
                    pic.appendChild(_vrEl('rect', { x, y: y + h - 27, width: w, height: 27, fill: 'rgba(10,8,14,.74)' }));
                } else if (VR_PICTOS[motif]) {
                    // Cadre 400 × 300 réduit dans la case, remonté pour laisser le titre.
                    const s = Math.min(w / 400, (h - 34) / 300) * 0.92;
                    const tr = _vrEl('g', { transform: `translate(${x + w / 2 - 200 * s} ${y + (h - 30) / 2 - 150 * s + 2}) scale(${s})` });
                    const trace = _vrEl('g', { fill: 'none', stroke: VR_PAPIER_TRAIT, 'stroke-width': 7,
                        'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
                    trace.innerHTML = VR_PICTOS[motif];
                    tr.appendChild(trace);
                    pic.appendChild(tr);
                } else {
                    pic.appendChild(_vrPic(motif, x, y, w, h, VR_PAPIER_TRAIT, 6));
                }
                g.appendChild(pic);
                if (enChantier) {
                    // Forge : l'enclume dorée par-dessus l'échafaudage, et l'étiquette.
                    const s = Math.min(w / 400, (h - 34) / 300) * 0.92;
                    const enc = _vrEl('g', { class: 'enclume', transform: `translate(${x + w / 2 - 200 * s} ${y + (h - 30) / 2 - 150 * s + 2}) scale(${s})` });
                    const encT = _vrEl('g', { fill: 'none', stroke: VR_OR, 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
                    encT.innerHTML = VR_PICTOS.enclume;
                    enc.appendChild(encT);
                    g.appendChild(enc);
                    // Bandeau de chantier, visible dès le départ et à tous les stades
                    // (David, 1er nov.) : le joueur sait d'emblée que ce pan du récit
                    // est en travaux, il ne le découvre pas à la place d'une récompense.
                    const bande = _vrEl('g', { class: 'bande' });
                    const rb = _vrEl('rect', { x: x + 1, y: y + 1, width: w - 2, height: 20, fill: 'url(#vrRayures)' });
                    bande.appendChild(rb);
                    const lw = 132;
                    bande.appendChild(_vrEl('rect', { x: x + w / 2 - lw / 2, y: y + 3, width: lw, height: 16, rx: 2, fill: '#0c0b10' }));
                    const lab = _vrEl('text', { class: 'chant', x: x + w / 2, y: y + 15, 'text-anchor': 'middle', fill: VR_OR,
                        'font-family': 'Courier New, monospace', 'font-size': 10, 'letter-spacing': 2 });
                    lab.textContent = T('EN CONSTRUCTION');
                    bande.appendChild(lab);
                    g.appendChild(bande);
                }

                // Titre en pied de case : « n. titre », tronqué à la largeur.
                const etTitre = _verriereEtapeDeCase(grappeId, p.caseId);
                const bdTitre = (((GRAPPE_QUESTS[grappeId] || {}).bd || {}).cases || []).find(c => c.id === p.caseId);
                let titre = T((etTitre && etTitre.etape.titre) || (bdTitre && bdTitre.title) || '');
                const maxCar = Math.floor((w - 20) / 7.9) - 3;
                if (titre.length > maxCar) titre = titre.slice(0, maxCar - 1).trimEnd() + '…';
                const ti = _vrEl('text', { class: 'ti', x: x + 10, y: y + h - 12, fill: VR_PAPIER_TRAIT,
                    'font-family': 'Courier New, monospace', 'font-size': 13 });
                // Titre visible seulement une fois le média obtenu (David, 1er nov.) :
                // avant, la case ne porte que son numéro.
                ti.setAttribute('data-n', p.n || i + 1);
                ti.setAttribute('data-titre', titre);
                _vrTitreCase(ti, etats[i]);
                g.appendChild(ti);

                // Signet : quête suivie
                const mk = _vrEl('g', { class: 'mark' });
                mk.appendChild(_vrEl('path', { d: `M${x + w - 28} ${y + 10} l13 0 l0 25 l-6.5 -7.5 l-6.5 7.5 z`, fill: VR_OR }));
                g.appendChild(mk);

                const cadre = rect('cadre', 'none', VR_PAPIER_TRAIT, 2);
                cadre.setAttribute('rx', 3);
                g.appendChild(cadre);
                const rim = rect('rim', 'none', VR_OR, 3.5);
                rim.setAttribute('rx', 3);
                g.appendChild(rim);

                // Pastille « nouveau » : au coin haut gauche, à cheval sur le cadre
                g.appendChild(_vrEl('circle', { class: 'nouv', cx: x + 4, cy: y + 4, r: 11,
                    fill: '#fb923c', stroke: '#1a1206', 'stroke-width': 3 }));

                g.addEventListener('click', () => verriereTapPanneau(i));
                panes.appendChild(g);
            });
        }

        function _vrTitreCase(ti, etat) {
            ti.textContent = ti.getAttribute('data-n') + '.' + (etat === 'obtenu' ? ' ' + ti.getAttribute('data-titre') : '');
        }

        // Rafraîchit les états SANS reconstruire le SVG : c'est tout l'intérêt du
        // jeu d'opacités piloté par data-s.
        function verriereRafraichirEtats() {
            const { grappeId, geo } = verriereState;
            if (!grappeId) return;
            verriereState.etats = verriereEtats(grappeId, geo.panneaux);
            document.querySelectorAll('#verrierePanneaux .case').forEach(g => {
                const i = parseInt(g.getAttribute('data-i'), 10);
                g.setAttribute('data-s', verriereState.etats[i]);
                const ti = g.querySelector('.ti');
                if (ti) _vrTitreCase(ti, verriereState.etats[i]);
            });
            _verrierePeindreSeves();
            _verriereMajCompteur();
            _verriereMajNouveautes();
        }

        // Option A (David, 24/10) : la planche montre quelles cases ont du nouveau,
        // celles-là mêmes que comptent le badge de grappe et la pastille.
        function _verriereMajNouveautes() {
            const { grappeId, geo } = verriereState;
            if (!grappeId || !geo) return;
            document.querySelectorAll('#verrierePanneaux .case').forEach(g => {
                const pan = geo.panneaux[parseInt(g.getAttribute('data-i'), 10)];
                const t = pan && _verriereEtapeDeCase(grappeId, pan.caseId);
                g.classList.toggle('vr-nouveau', !!(t && v2EtapeANouveau(grappeId, t.etape)));
            });
        }

        function _verriereMajCompteur() {
            const obtenus = verriereState.etats.filter(e => e === 'obtenu').length;
            const el = document.getElementById('verriereCompteur');
            // Doit afficher zéro sans broncher : une planche vide est un état normal.
            // Toujours sur 7, chantiers compris (David, 1er nov.).
            if (el) el.textContent = obtenus + ' / ' + verriereState.etats.length;
        }

        // ── Ouverture / fermeture ──────────────────────────────────
        // Aucune condition d'ouverture : une verrière sans aucun média obtenu est un
        // état normal, pas un état d'erreur.
        function ouvrirVerriere(grappeId, focusIdx) {
            const grappe = GRAPPE_QUESTS[grappeId];
            if (!grappe) { showToast('Cette grappe n\'a pas de médias'); return; }

            // Placer l'écran dans #mainApp pour qu'il passe au-dessus de l'Explorium
            const screen = document.getElementById('verriereScreen');
            const mainApp = document.getElementById('mainApp');
            if (screen && mainApp && screen.parentElement !== mainApp) mainApp.appendChild(screen);

            try { _mediasSansVoixObtenir(); } catch (e) {}
            // Ouverte aussi hors de l'Explorium (journal, 24/10) : consoles et pins masqués
            _hideAllNearbyConsoles('verriere');
            const geo = verriereGeometrie(grappeId);
            verriereState.grappeId = grappeId;
            verriereState.geo = geo;
            verriereState.etats = verriereEtats(grappeId, geo.panneaux);
            verriereState.panneauOuvert = null;

            document.getElementById('verriereEyebrow').textContent =
                TF('Médias · %1', T(grappe.title).toUpperCase());
            document.getElementById('verriereTitle').textContent =
                (grappe.quete && grappe.quete.titre) || grappe.title;

            if (vrLecteurOuvert()) vrLecteurFermer();
            _verriereConstruire();
            _verriereMajCompteur();
            _verriereMajNouveautes();
            _verriereTracesNouvelles(grappeId);
            _verriereFermerVolet();
            screen.classList.add('show');
            _verriereDustDemarrer();
            if (typeof BgMusic !== 'undefined' && BgMusic.suspendre) BgMusic.suspendre(true);

            // Allumage des panneaux obtenus depuis la dernière visite, puis extinction
            // de la pastille. Le média reste consultable au tap, jamais imposé.
            setTimeout(() => _verriereJouerAllumages(grappeId), 260);

            // Focalisation éventuelle : on ouvre au plan large PUIS on zoome.
            if (typeof focusIdx === 'number' && focusIdx >= 0) {
                // Lot 3.7 : le média sur lequel la verrière s'ouvre est consulté.
                try {
                    const et = ((grappe.quete || {}).etapes || [])[focusIdx];
                    const m = et && v2GetAllEtapes().find(x => x.etape.id === et.id);
                    if (m) v2MarkMediaConsulted(m, v2GetEtapeStatusV2(m.grappeId, m));
                } catch (e) {}
                const i = _verriereIndexDeEtape(grappeId, focusIdx);
                if (i >= 0) setTimeout(() => verriereTapPanneau(i), 620);
            }
        }

        // L'index d'étape de la quête → l'index de panneau correspondant
        function _verriereIndexDeEtape(grappeId, etapeIdx) {
            const etapes = (GRAPPE_QUESTS[grappeId].quete || {}).etapes || [];
            const etape = etapes[etapeIdx];
            if (!etape) return -1;
            const cases = etape.rewardCases || [];
            return verriereState.geo.panneaux.findIndex(p => cases.includes(p.caseId));
        }

        function fermerVerriere() {
            if (vrLecteurOuvert()) vrLecteurFermer();
            const screen = document.getElementById('verriereScreen');
            if (screen) screen.classList.remove('show');
            _showNearbyConsoles('verriere');
            if (typeof BgMusic !== 'undefined' && BgMusic.suspendre) BgMusic.suspendre(false);
            _verriereDustArreter();
            _verriereFermerVolet();
            _verriereArreterAnim();
            verriereState.panneauOuvert = null;
            // Reprise de la logique de closeFresqueModal : sans elle, la cinématique
            // des lumens reste bloquée après une validation.
            // Lot 3 (A6) : fin de la suspension, puis la reprise normale — nouvelles
            // cartes D'ABORD, puis lumens (seuls les lumens étaient relancés ici).
            window._v2SuppressLumenSequence = false;
            if (typeof v2OnReturnToExplorium === 'function') v2OnReturnToExplorium();
        }

        // ── Dessins apparus depuis la dernière visite (David, 24/10) ──
        // Crayonné (entrevu) puis encrage (prêt, en cours) : chacun s'anime une
        // fois par case, mémorisé dans verriereVues ('trait:case:crayon|encre').
        // La colorisation garde son animation propre (_verriereJouerAllumages).
        function _verriereTracesNouvelles(grappeId) {
            if (!verriereVues[grappeId]) verriereVues[grappeId] = [];
            const vues = verriereVues[grappeId];
            const avant = vues.length;
            // Déjà vu ? Sinon, l'enregistre et répond non.
            const vu = cle => { if (vues.includes(cle)) return true; vues.push(cle); return false; };
            let n = 0;
            document.querySelectorAll('#verrierePanneaux .case').forEach(g => {
                const i = parseInt(g.getAttribute('data-i'), 10);
                const pan = verriereState.geo.panneaux[i];
                const etat = verriereState.etats[i];
                if (!pan) return;
                const kC = 'trait:' + pan.caseId + ':crayon', kE = 'trait:' + pan.caseId + ':encre';
                let cls = null;
                if (etat === 'entrevu') {
                    if (!vu(kC)) cls = 'vr-trace-crayon';
                } else if (etat === 'pret' || etat === 'encours') {
                    vu(kC);
                    if (!vu(kE)) cls = 'vr-trace-encre';
                } else if (etat === 'obtenu') {
                    vu(kC); vu(kE);
                }
                if (!cls) return;
                n++;
                g.classList.add(cls);
                setTimeout(() => g.classList.remove(cls), 2000);
            });
            if (vues.length !== avant) { try { saveProgress(); } catch (_) {} }
            return n;
        }

        // ── Allumage des nouveaux panneaux + mise en lumière au complet ──
        function _verriereJouerAllumages(grappeId) {
            if (!verriereVues[grappeId]) verriereVues[grappeId] = [];
            const vues = verriereVues[grappeId];
            let nouveaux = 0;
            verriereState.geo.panneaux.forEach((pan, i) => {
                if (verriereState.etats[i] !== 'obtenu') return;
                if (vues.includes(pan.caseId)) return;
                vues.push(pan.caseId);
                nouveaux++;
                const g = document.querySelector('#verrierePanneaux .case[data-i="' + i + '"]');
                if (g) {
                    g.classList.add('vr-allumage');
                    setTimeout(() => g.classList.remove('vr-allumage'), 1700);
                }
            });
            // Ouverture d'étage : animée pour elle-même, une seule fois par étage.
            // Les sèves qui y montent s'encrent, puis la lumière monte dans ses cases.
            const etages = verriereEtages(grappeId);
            let delai = nouveaux ? 900 : 0;
            for (let n = 1; n < etages.length; n++) {
                const cle = 'etage:' + n;
                if (vues.includes(cle) || !verriereEtageOuvert(grappeId, n)) continue;
                vues.push(cle);
                nouveaux++;
                _verriereAnimerOuvertureEtage(grappeId, n, delai);
                delai += 2200;
            }
            if (nouveaux) {
                // La pastille a fait son travail : elle ramenait le joueur ici.
                if (typeof clearVaultNotification === 'function') clearVaultNotification();
                try { saveProgress(); } catch (_) {}
            }
            // Le passage du dernier panneau au complet : une seule fois, deux secondes.
            const tousObtenus = verriereState.etats.length > 0
                && verriereState.etats.every(e => e === 'obtenu');
            if (tousObtenus && !verriereEclatVu[grappeId]) {
                verriereEclatVu[grappeId] = true;
                try { saveProgress(); } catch (_) {}
                const eclat = document.getElementById('verriereEclat');
                if (eclat) {
                    eclat.classList.remove('actif');
                    void eclat.offsetWidth;
                    eclat.classList.add('actif');
                    setTimeout(() => eclat.classList.remove('actif'), 2100);
                }
            }
        }

        // Étage n qui s'ouvre : encrage des sèves (tracé qui se déroule), puis
        // montée de lumière dans ses cases. Rien n'est crayonné mécaniquement :
        // les cases prennent l'état que leurs cartes leur donnent.
        function _verriereAnimerOuvertureEtage(grappeId, n, delai) {
            setTimeout(() => {
                if (verriereState.grappeId !== grappeId) return;
                document.querySelectorAll('#verriereSeves .seve[data-tier="' + (n - 1) + '"]').forEach(el => {
                    el.setAttribute('stroke-dasharray', '600');
                    el.classList.remove('vr-encrage');
                    void el.getBoundingClientRect();
                    el.classList.add('vr-encrage');
                    setTimeout(() => { el.classList.remove('vr-encrage'); _verrierePeindreSeves(); }, 1250);
                });
                const cases = verriereEtages(grappeId)[n] || [];
                setTimeout(() => {
                    verriereState.geo.panneaux.forEach((p, i) => {
                        if (!cases.includes(p.caseId)) return;
                        const g = document.querySelector('#verrierePanneaux .case[data-i="' + i + '"]');
                        if (!g) return;
                        g.classList.add('vr-lumiere');
                        setTimeout(() => g.classList.remove('vr-lumiere'), 1850);
                    });
                }, 700);
            }, delai);
        }

        // ── Zoom du viewBox vers un panneau, et retour ─────────────
        function _verriereArreterAnim() {
            if (verriereState.animId) { cancelAnimationFrame(verriereState.animId); verriereState.animId = null; }
        }

        function _verriereAnimerViewBox(vers, duree) {
            const svg = document.getElementById('verriereSvg');
            if (!svg) return Promise.resolve();
            _verriereArreterAnim();
            const de = (svg.getAttribute('viewBox') || verriereState.viewBoxBase.join(' '))
                .split(/[\s,]+/).map(Number);
            const t0 = performance.now();
            return new Promise(resolve => {
                let fini = false;
                const terminer = () => {
                    if (fini) return;
                    fini = true;
                    clearTimeout(filet);
                    verriereState.animId = null;
                    svg.setAttribute('viewBox', vers.map(n => n.toFixed(2)).join(' '));
                    resolve();
                };
                // Filet : requestAnimationFrame est suspendu quand l'app passe en
                // arrière-plan. Sans lui, un joueur qui sort de l'app pendant le zoom
                // revient sur une verrière figée dont le volet ne s'ouvrira jamais.
                const filet = setTimeout(terminer, duree + 200);
                function pas(now) {
                    if (fini) return;
                    const t = Math.min(1, (now - t0) / duree);
                    // Interpolation douce du prototype : k*k*(3-2*k)
                    const k = t * t * (3 - 2 * t);
                    const v = de.map((d, i) => d + (vers[i] - d) * k);
                    svg.setAttribute('viewBox', v.map(n => n.toFixed(2)).join(' '));
                    if (t < 1) verriereState.animId = requestAnimationFrame(pas);
                    else terminer();
                }
                verriereState.animId = requestAnimationFrame(pas);
            });
        }

        // ── Scènes animées des médias du socle (brief « médias du socle », lot 2) ──
        // Reprises de diapositives_socle.html sans les redessiner. Tout est dessiné en
        // code (aucune image, aucune police externe) ; animations en @keyframes CSS
        // (préfixe vrs, cf. CSS du lecteur) et deux familles d'animateMotion (routes).
        // Écarts avec le prototype : identifiants de dégradés préfixés « vrs- » (ils sont
        // globaux au document), noms d'animations préfixés « vrs », couleur papier
        // renommée PAP (T est la fonction de traduction), « AUJOURD'HUI » traduit.
        // Chaque appel renvoie un SVG neuf : le régénérer relance les animations.
        const VR_SCENES = (function () {
        const PAP='#f4ecdb';
        const g=(c,w)=>`fill="none" stroke="${c||PAP}" stroke-width="${w||2.4}" stroke-linecap="round" stroke-linejoin="round"`;

        /* ══════════════════════════════════════════════════════════════
           LES DIX SCÈNES, ANIMÉES
           Tout est dessiné et animé en SVG, sans aucune ressource externe.
           ══════════════════════════════════════════════════════════════ */
        const DEFS=`<defs>
         <linearGradient id="vrs-ciel" x1="0" y1="0" x2="0" y2="1">
           <stop offset="0" stop-color="#171527"/><stop offset="1" stop-color="#0b0a12"/></linearGradient>
         <radialGradient id="vrs-halo" cx="50%" cy="50%" r="50%">
           <stop offset="0" stop-color="#ffcf7a" stop-opacity=".30"/>
           <stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
         <radialGradient id="vrs-haloV" cx="50%" cy="50%" r="50%">
           <stop offset="0" stop-color="#a78bfa" stop-opacity=".26"/>
           <stop offset="1" stop-color="#a78bfa" stop-opacity="0"/></radialGradient>
         <linearGradient id="vrs-verre" x1="0" y1="0" x2="1" y2="1">
           <stop offset="0" stop-color="#ffffff" stop-opacity=".10"/>
           <stop offset=".45" stop-color="#ffffff" stop-opacity="0"/>
           <stop offset=".55" stop-color="#ffffff" stop-opacity=".06"/>
           <stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
         <linearGradient id="vrs-bal" x1="0" x2="1">
           <stop offset="0" stop-color="#fff" stop-opacity="0"/>
           <stop offset=".5" stop-color="#fff" stop-opacity=".14"/>
           <stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
         <linearGradient id="vrs-rayon" x1="0" y1="0" x2="0" y2="1">
           <stop offset="0" stop-color="#ffd79a" stop-opacity=".22"/>
           <stop offset="1" stop-color="#ffd79a" stop-opacity="0"/></linearGradient>
         <linearGradient id="vrs-parch" x1="0" y1="0" x2="0" y2="1">
           <stop offset="0" stop-color="#f3e8cd"/><stop offset="1" stop-color="#d9c79d"/></linearGradient>
         <linearGradient id="vrs-jour" x1="0" y1="0" x2="0" y2="1">
           <stop offset="0" stop-color="#cfc0a0"/><stop offset="1" stop-color="#9c8a6c"/></linearGradient>
         <linearGradient id="vrs-pierre" x1="0" y1="0" x2="0" y2="1">
           <stop offset="0" stop-color="#d8cbac"/><stop offset="1" stop-color="#b3a384"/></linearGradient>
         <linearGradient id="vrs-eauJ" x1="0" y1="0" x2="0" y2="1">
           <stop offset="0" stop-color="#8fa2b8"/><stop offset="1" stop-color="#6b7f98"/></linearGradient>
         <linearGradient id="vrs-eau" x1="0" y1="0" x2="0" y2="1">
           <stop offset="0" stop-color="#2d3c5e"/><stop offset="1" stop-color="#1a2338"/></linearGradient>
        </defs>`;

        const FOND = `<rect width="400" height="300" fill="url(#vrs-ciel)"/>`;
        const JOUR = `<rect width="400" height="300" fill="url(#vrs-jour)"/>`;
        const SOMBRE='#161425', BOIS='#5a3f28', BOIS2='#3f2c1c', PARCH='#efe3c6',
              ENCRE='#17141f', OR2='#d9a441', VI2='#a78bfa';

        /* poussière qui monte, posée sur une zone */
        const motes=(x,w,n,base)=>Array.from({length:n},(_,i)=>
         `<circle cx="${x+Math.round((i*37)%w)}" cy="${base}" r="${1+(i%3)*.6}" fill="${VI2}"
           opacity=".0" style="animation:vrsPoussiere ${5+(i%4)}s ease-out ${(i*.8)%5}s infinite"/>`).join('');

        const SCENES={

        /* ════════ RÉCIT 1 ════════ */

        /* Couverture — vitrine, lumière rasante, écriture qui apparaît */
        vitrine:()=>`${DEFS}${FOND}
         <ellipse cx="200" cy="150" rx="190" ry="130" fill="url(#vrs-halo)"/>
         <!-- socle -->
         <path d="M56 252 L344 252 L318 272 L82 272 Z" fill="${SOMBRE}"/>
         <path d="M56 252 L344 252" stroke="${OR2}" stroke-width="1.2" opacity=".35"/>
         <!-- livre ouvert -->
         <path d="M200 206 C 160 190, 118 190, 92 198 L92 146 C 118 136, 162 136, 200 152 Z"
           fill="url(#vrs-parch)"/>
         <path d="M200 206 C 240 190, 282 190, 308 198 L308 146 C 282 136, 238 136, 200 152 Z"
           fill="url(#vrs-parch)"/>
         <path d="M200 152 L200 206" stroke="#c4ae82" stroke-width="2"/>
         <path d="M92 198 C 118 190, 160 190, 200 206 C 240 190, 282 190, 308 198
                  L308 206 C 282 198, 240 198, 200 214 C 160 198, 118 198, 92 206 Z" fill="#bfa87c"/>
         <!-- texte qui apparaît -->
         ${[0,1,2,3,4,5].map(i=>`<g class="a" style="animation-delay:${.5+i*.2}s" opacity="0">
           <rect x="${106+i}" y="${150+i*9}" width="${74-i*4}" height="2.4" rx="1.2" fill="${ENCRE}" opacity=".55"/>
           <rect x="${214+i}" y="${150+i*9}" width="${74-i*3}" height="2.4" rx="1.2" fill="${ENCRE}" opacity=".55"/>
         </g>`).join('')}
         <!-- lettrine -->
         <rect class="a" style="animation-delay:.3s" x="104" y="146" width="12" height="14" fill="${OR2}" opacity=".85"/>
         <!-- vitre -->
         <rect x="52" y="52" width="296" height="200" rx="2" fill="url(#vrs-verre)"/>
         <rect x="52" y="52" width="296" height="200" rx="2" fill="none"
           stroke="${PARCH}" stroke-width="1.6" opacity=".30"/>
         <rect x="-130" y="44" width="110" height="216" fill="url(#vrs-bal)" transform="skewX(-14)"
           style="animation:vrsBalayage 6s ease-in-out infinite"/>
         ${motes(70,260,7,250)}`,

        /* Le geste — le copiste, la fenêtre, le sablier. On copiait de jour, à la
           lumière naturelle, pas à la bougie (David, 03/11). */
        copiste:()=>`${DEFS}${JOUR}
         <ellipse cx="170" cy="180" rx="160" ry="115" fill="url(#vrs-halo)"/>
         <path d="M0 262 H400 V300 H0 Z" fill="#8a7a5e"/>
         <!-- fenêtre en plein cintre, derrière le copiste -->
         <path d="M290 172 V96 C 290 66, 348 66, 348 96 V172 Z" fill="#7d6d52"/>
         <path d="M297 166 V98 C 297 76, 341 76, 341 98 V166 Z" fill="#fbf3dc"/>
         <path d="M319 78 V166 M297 122 H341" stroke="#7d6d52" stroke-width="3"/>
         <rect x="284" y="168" width="70" height="7" rx="1.5" fill="#6b5c44"/>
         <!-- tabouret -->
         <rect x="218" y="206" width="52" height="9" rx="2" fill="#4a3a24"/>
         <path d="M226 215 L220 262 M262 215 L268 262" stroke="#4a3a24" stroke-width="7" stroke-linecap="round"/>
         <!-- le copiste, assis de profil, penché vers son pupitre -->
         <g fill="#2b2436">
           <path d="M232 210 C 212 208, 200 206, 196 202 L198 190 C 212 190, 230 194, 240 198 Z"/>
           <path d="M196 202 L204 250 L190 254 L186 206 Z"/>
           <path d="M186 252 L216 256 L214 262 L182 262 Z"/>
           <path d="M240 200 C 236 178, 226 158, 214 146 L236 136 C 250 156, 258 182, 256 204 Z"/>
         </g>
         <circle cx="206" cy="128" r="15" fill="#3a3148"/>
         <path d="M191 130 C 188 110, 206 102, 220 108 C 230 112, 232 128, 226 136
                  C 216 142, 198 142, 191 130 Z" fill="#241e2e"/>
         <!-- pupitre incliné -->
         <path d="M86 216 L168 158 L180 172 L98 230 Z" fill="#6f5133"/>
         <path d="M86 216 L98 230 L96 236 L84 222 Z" fill="#4a3a24"/>
         <rect x="118" y="208" width="18" height="52" fill="#4a3a24"/>
         <ellipse cx="127" cy="260" rx="30" ry="7" fill="#3f2c1c"/>
         <!-- la feuille, et les lignes qui se remplissent -->
         <path d="M98 208 L164 162 L174 174 L108 220 Z" fill="url(#vrs-parch)"/>
         ${[0,1,2,3,4,5].map(i=>`<rect class="a" style="animation-delay:${.6+i*.4}s" opacity="0"
           x="${108+i*2}" y="${176+i*7}" width="${50-i*3}" height="2" rx="1" fill="${ENCRE}"
           transform="rotate(-35 133 190)"/>`).join('')}
         <!-- bras et plume, qui avancent ligne à ligne -->
         <g style="animation:vrsCopie 3.4s steps(1,end) infinite">
           <path d="M222 148 L160 186" stroke="#3a3148" stroke-width="11" stroke-linecap="round"/>
           <path d="M160 186 L146 160" stroke="${PARCH}" stroke-width="2.6" stroke-linecap="round" opacity=".92"/>
           <path d="M146 160 C 142 148, 146 138, 152 132" stroke="${PARCH}" stroke-width="2"
             fill="none" opacity=".7"/>
         </g>
         <!-- le jour qui entre par la fenêtre et tombe sur la page -->
         <path d="M297 100 L341 100 L178 236 L90 224 Z" fill="#fff6dc" opacity=".22"/>
         <!-- sablier -->
         <g stroke="${OR2}" stroke-width="2" fill="none" opacity=".75">
           <path d="M26 118 h40 M26 222 h40"/>
           <path d="M30 118 C 32 152, 46 164, 46 170 C 46 176, 32 190, 30 222"/>
           <path d="M62 118 C 60 152, 46 164, 46 170 C 46 176, 60 190, 62 222"/>
         </g>
         <path d="M32 122 H60 L46 164 Z" fill="${OR2}" opacity=".5"
           style="transform-origin:46px 122px;animation:vrsSable 7s linear infinite"/>
         <path d="M34 218 H58 L46 184 Z" fill="${OR2}" opacity=".5"
           style="transform-origin:46px 218px;transform:scaleY(0);animation:vrsSableBas 7s linear infinite"/>
         <rect x="45.2" y="166" width="1.6" height="48" fill="${OR2}" opacity=".45"/>`,

        /* Pour qui il copie — le cloître au premier plan, les volumes qui s'empilent */
        cloitre:()=>`${DEFS}${JOUR}
         <!-- salle claire, voûtée -->
         <path d="M0 300 V96 C 0 40, 400 40, 400 96 V300 Z" fill="url(#vrs-pierre)"/>
         <path d="M30 300 V110 C 30 70, 170 70, 170 110 V300 Z" fill="#c0b191"/>
         <path d="M230 300 V110 C 230 70, 370 70, 370 110 V300 Z" fill="#c0b191"/>
         <rect x="0" y="252" width="400" height="48" fill="#8a7a5e"/>
         <!-- l'armoire du chapitre, ouverte -->
         <rect x="236" y="92" width="148" height="160" fill="#4a2f1e"/>
         <rect x="236" y="92" width="148" height="160" fill="none" stroke="#2f1d12" stroke-width="5"/>
         <path d="M236 142 H384 M236 192 H384" stroke="#2f1d12" stroke-width="4"/>
         <!-- la porte ouverte, et sa serrure -->
         <path d="M236 92 L196 76 L196 268 L236 252 Z" fill="#5a3b24"/>
         <circle cx="212" cy="176" r="7" fill="${OR2}"/>
         <path d="M212 183 v12" stroke="${OR2}" stroke-width="3"/>
         <!-- les volumes qui s'y rangent, un par un -->
         ${[0,1,2,3,4,5,6,7,8].map(i=>{
           const r=Math.floor(i/3), c=i%3;
           return `<rect class="a" style="animation-delay:${1.4+i*.3}s" opacity="0"
             x="${248+c*44}" y="${132+r*50}" width="40" height="9" rx="1.5"
             fill="${['#7a4a30','#8a6a44','#6b5436','#5d4b6b'][i%4]}"/>`;
         }).join('')}
         <!-- le copiste apporte le volume achevé -->
         <g fill="#3a2f44">
           <circle cx="74" cy="110" r="17"/>
           <path d="M74 128 C 44 138, 34 198, 38 262 L116 262 C 120 198, 104 138, 74 128 Z"/>
         </g>
         <path d="M100 152 L156 170" stroke="#3a2f44" stroke-width="13" stroke-linecap="round"/>
         <!-- le volume, qui passe de ses mains à l'armoire -->
         <g style="animation:vrsRemise 5.2s ease-in-out infinite">
           <rect x="150" y="158" width="46" height="13" rx="2" fill="#8a4c3a"/>
           <rect x="150" y="158" width="7" height="13" fill="#5e2f22"/>
         </g>
         <!-- rai de lumière -->
         <path d="M150 40 L214 40 L262 252 L156 252 Z" fill="#fff6dd" opacity=".12"/>
         ${motes(140,150,6,250)}`,

        /* L'écrit sort du cloître — trois documents, le sceau qui tombe */
        documents:()=>`${DEFS}${FOND}
         <ellipse cx="200" cy="170" rx="185" ry="120" fill="url(#vrs-halo)"/>
         <path d="M0 240 H400 V300 H0 Z" fill="#241a12"/>
         <path d="M0 240 H400" stroke="${BOIS}" stroke-width="3"/>

         <!-- 1. REGISTRE DE NOTAIRE : volume épais debout, nerfs et fermoir, plume et encrier -->
         <g class="a" style="animation-delay:.2s" opacity="0">
           <path d="M30 240 L96 240 L96 104 L30 104 Z" fill="#6b3a2c"/>
           <path d="M30 104 L96 104 L104 96 L38 96 Z" fill="#8a4c3a"/>
           <path d="M96 240 L104 232 L104 96 L96 104 Z" fill="#4e2a20"/>
           <g fill="#3a1f18">
             <rect x="30" y="128" width="66" height="7"/><rect x="30" y="166" width="66" height="7"/>
             <rect x="30" y="204" width="66" height="7"/>
           </g>
           <rect x="86" y="150" width="22" height="10" rx="2" fill="${OR2}" opacity=".85"/>
           <!-- encrier et plume -->
           <path d="M108 240 L132 240 L130 220 L110 220 Z" fill="#2a2235"/>
           <ellipse cx="120" cy="220" rx="10" ry="4" fill="#15121d"/>
           <path d="M120 218 C 126 196, 136 176, 146 162" stroke="${PARCH}" stroke-width="2.6"
             fill="none" stroke-linecap="round" opacity=".9"/>
         </g>

         <!-- 2. LIVRE DE COMPTES : double page en colonnes, chiffres alignés, monnaie -->
         <g class="a" style="animation-delay:1.1s" opacity="0">
           <path d="M150 234 C 176 220, 200 220, 212 226 L212 128 C 200 122, 176 122, 150 136 Z"
             fill="url(#vrs-parch)"/>
           <path d="M274 234 C 248 220, 224 220, 212 226 L212 128 C 224 122, 248 122, 274 136 Z"
             fill="url(#vrs-parch)"/>
           <path d="M212 128 V226" stroke="#bda67c" stroke-width="2"/>
           <g stroke="#9c8a63" stroke-width="1.2">
             <path d="M186 132 V224 M198 130 V225 M226 130 V225 M238 132 V224"/>
           </g>
           ${[0,1,2,3,4,5].map(i=>`
             <rect x="${158+i}" y="${148+i*13}" width="22" height="2" rx="1" fill="${ENCRE}" opacity=".5"/>
             <rect x="${188}" y="${148+i*13}" width="8" height="2" rx="1" fill="${ENCRE}" opacity=".6"/>
             <rect x="${228}" y="${148+i*13}" width="8" height="2" rx="1" fill="${ENCRE}" opacity=".6"/>
             <rect x="${242+i}" y="${148+i*13}" width="22" height="2" rx="1" fill="${ENCRE}" opacity=".5"/>`).join('')}
           <g fill="${OR2}" opacity=".9">
             <ellipse cx="156" cy="246" rx="9" ry="3.4"/><ellipse cx="166" cy="242" rx="9" ry="3.4"/>
             <ellipse cx="150" cy="238" rx="9" ry="3.4"/>
           </g>
         </g>

         <!-- 3. ACTE SCELLÉ : rouleau déroulé, cordon et sceau de cire -->
         <g class="a" style="animation-delay:2s" opacity="0">
           <path d="M288 120 L380 112 L384 216 L292 226 Z" fill="url(#vrs-parch)"/>
           <path d="M284 112 C 296 106, 300 122, 288 128 Z" fill="#d6c197"/>
           <path d="M282 108 L380 100 L382 114 L284 122 Z" fill="#d6c197"/>
           ${[0,1,2,3,4].map(i=>`<rect x="${298}" y="${136+i*16}" width="${72-i*7}" height="2.2"
             rx="1" fill="${ENCRE}" opacity=".5" transform="rotate(-5 298 140)"/>`).join('')}
           <path d="M322 224 C 322 242, 328 254, 334 262" stroke="#bda67c" stroke-width="2.6" fill="none"/>
           <g style="animation:vrsSceau 4.2s ease-out 2.6s infinite">
             <ellipse cx="336" cy="266" rx="17" ry="15" fill="#7a2f2f"/>
             <ellipse cx="336" cy="266" rx="17" ry="15" fill="none" stroke="#a04545" stroke-width="2"/>
             <path d="M336 257 V275 M327 266 H345" stroke="#5a1f1f" stroke-width="2.6"/>
           </g>
         </g>
         ${motes(60,280,6,238)}`,

        /* Ce qui reste — deux rayonnages, l'ancien et le moderne */
        rayonnages:()=>`${DEFS}${JOUR}
         <rect width="400" height="300" fill="#b9ab8c"/>
         <rect x="0" y="236" width="400" height="64" fill="#8a7a5e"/>
         <!-- trois volets : IXe siècle, XVe siècle, aujourd'hui -->
         <g>
           <!-- IXe : le cloître -->
           <rect x="14" y="40" width="114" height="196" fill="#cbbb99"/>
           <path d="M30 236 V104 C 30 74, 112 74, 112 104 V236 Z" fill="#a8977a"/>
           <rect x="44" y="152" width="84" height="8" fill="#5a3f28" transform="translate(-10,0)"/>
           <rect x="46" y="138" width="60" height="12" rx="2" fill="#8a4c3a"/>
           <rect x="46" y="138" width="9" height="12" fill="#5e2f22"/>
           <text x="71" y="224" text-anchor="middle" fill="#3a3024" font-family="Courier New, monospace"
             font-size="13" letter-spacing="1">IXᵉ</text>
         </g>
         <g>
           <!-- XVe : la rue, l'atelier -->
           <rect x="142" y="40" width="114" height="196" fill="#cbbb99"/>
           <path d="M156 236 V112 L199 86 L242 112 V236 Z" fill="#a8977a"/>
           <rect x="176" y="156" width="46" height="46" fill="#5a3f28"/>
           <rect x="172" y="146" width="54" height="10" rx="2" fill="#6f5133"/>
           <rect x="184" y="132" width="60" height="12" rx="2" fill="#8a4c3a"
             transform="rotate(-6 214 138)"/>
           <rect x="184" y="132" width="9" height="12" fill="#5e2f22" transform="rotate(-6 214 138)"/>
           <text x="199" y="224" text-anchor="middle" fill="#3a3024" font-family="Courier New, monospace"
             font-size="13" letter-spacing="1">XVᵉ</text>
         </g>
         <g>
           <!-- aujourd'hui : la vitrine -->
           <rect x="270" y="40" width="116" height="196" fill="#cbbb99"/>
           <rect x="286" y="88" width="84" height="116" fill="#20202f"/>
           <rect x="286" y="88" width="84" height="116" fill="none" stroke="#6b7088" stroke-width="2"/>
           <path d="M300 182 L356 182 L350 154 L306 154 Z" fill="#2a2b3d"/>
           <rect x="304" y="140" width="48" height="12" rx="2" fill="#8a4c3a"/>
           <rect x="304" y="140" width="8" height="12" fill="#5e2f22"/>
           <rect x="286" y="88" width="84" height="116" fill="url(#vrs-verre)"/>
           <rect x="306" y="210" width="44" height="10" rx="2" fill="#efe9da"/>
           <text x="328" y="234" text-anchor="middle" fill="#3a3024" font-family="Courier New, monospace"
             font-size="11" letter-spacing="1">${T("AUJOURD'HUI")}</text>
         </g>
         <!-- le volume qui traverse les trois volets -->
         ${[0,1].map(i=>`<path class="t" style="animation-delay:${.8+i*1.2}s"
           d="M${118+i*128} 144 C ${140+i*128} 128, ${160+i*128} 128, ${180+i*128} 140"
           stroke="${OR2}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".85"/>`).join('')}
         ${[0,1].map(i=>`<path d="M${170+i*128} 132 l10 8 l-10 8" stroke="${OR2}" stroke-width="2.4"
           fill="none" class="a" style="animation-delay:${2+i*1.2}s" opacity="0"/>`).join('')}`,

        /* ════════ RÉCIT 2 ════════ */

        /* Couverture — la presse dans une pièce, la fenêtre sur la rivière */
        presseFenetre:()=>`${DEFS}${FOND}
         <rect x="0" y="0" width="400" height="268" fill="#1a1726"/>
         <!-- fenêtre sur la rivière -->
         <rect x="262" y="40" width="112" height="96" rx="2" fill="url(#vrs-eau)"/>
         <path d="M262 40 H374 V136 H262 Z" fill="none" stroke="#6b5436" stroke-width="4"/>
         <path d="M318 40 V136 M262 88 H374" stroke="#6b5436" stroke-width="3"/>
         <path d="M266 112 q14 -5 28 0 q14 5 28 0 q14 -5 28 0" stroke="${VI2}" stroke-width="2"
           fill="none" opacity=".4" style="animation:vrsOnde 5s ease-in-out infinite"/>
         <path d="M264 124 q14 -5 28 0 q14 5 28 0 q14 -5 28 0" stroke="${VI2}" stroke-width="2"
           fill="none" opacity=".3" style="animation:vrsOnde 5s ease-in-out .8s infinite"/>
         <path d="M266 136 L370 136 L336 268 L212 268 Z" fill="url(#vrs-rayon)" opacity=".55"/>
         <path d="M0 268 H400 V300 H0 Z" fill="#0d0b14"/>

         <!-- la presse, dans la maison, à droite -->
         <g opacity=".92">
           <rect x="246" y="118" width="12" height="150" fill="${BOIS}"/>
           <rect x="340" y="118" width="12" height="150" fill="${BOIS}"/>
           <rect x="238" y="110" width="122" height="13" rx="2" fill="#6f5133"/>
           <rect x="242" y="256" width="114" height="12" rx="2" fill="#6f5133"/>
           <rect x="262" y="214" width="76" height="34" rx="2" fill="#241a12"/>
           <rect x="272" y="222" width="56" height="20" rx="1.5" fill="url(#vrs-parch)"/>
         </g>
         <g style="transform-origin:300px 142px;animation:vrsLevier 6s ease-in-out infinite">
           <rect x="296" y="137" width="76" height="8" rx="4" fill="${OR2}"/>
           <circle cx="376" cy="141" r="8" fill="${OR2}"/>
         </g>
         <g style="animation:vrsPlatine 6s ease-in-out infinite">
           <rect x="254" y="178" width="92" height="17" rx="2" fill="#3a2f44"/>
           <rect x="254" y="178" width="92" height="5" rx="2" fill="#4b3e58"/>
         </g>

         <!-- le marchand, au premier plan : bourse, registre, coffre -->
         <circle cx="110" cy="120" r="80" fill="url(#vrs-halo)"/>
         <g fill="#241e30">
           <path d="M106 118 C 72 128, 60 192, 64 268 L150 268 C 154 192, 140 128, 106 118 Z"/>
         </g>
         <!-- col de fourrure -->
         <path d="M78 126 C 86 142, 126 142, 134 126 C 126 118, 86 118, 78 126 Z" fill="#6b5436"/>
         <!-- visage, dégagé -->
         <circle cx="106" cy="98" r="18" fill="#c99b74"/>
         <!-- chaperon -->
         <path d="M86 92 C 86 72, 126 72, 126 92 C 126 96, 120 98, 106 98 C 92 98, 86 96, 86 92 Z"
           fill="#4a3f5e"/>
         <path d="M126 86 C 140 84, 146 96, 136 104 C 130 98, 128 92, 126 86 Z" fill="#4a3f5e"/>
         <!-- registre sous le bras -->
         <g transform="rotate(-8 60 186)">
           <rect x="38" y="164" width="44" height="54" rx="2" fill="#6b3a2c"/>
           <rect x="38" y="164" width="9" height="54" fill="#4e2a20"/>
           <rect x="52" y="178" width="22" height="2.4" rx="1" fill="${PARCH}" opacity=".7"/>
           <rect x="52" y="188" width="22" height="2.4" rx="1" fill="${PARCH}" opacity=".7"/>
         </g>
         <!-- bourse à la ceinture -->
         <path d="M140 170 C 132 170, 128 180, 132 190 C 138 198, 152 198, 158 190
                  C 162 180, 158 170, 150 170 Z" fill="#6b5436"/>
         <path d="M134 170 h22" stroke="${OR2}" stroke-width="2.4"/>
         <!-- coffre et monnaie -->
         <path d="M24 268 L96 268 L96 230 L24 230 Z" fill="#3f2c1c"/>
         <path d="M24 230 C 24 212, 96 212, 96 230 Z" fill="#5a3f28"/>
         <rect x="52" y="236" width="16" height="12" rx="2" fill="${OR2}" opacity=".8"/>
         <g fill="${OR2}" opacity=".85">
           <ellipse cx="172" cy="264" rx="9" ry="3.4"/><ellipse cx="184" cy="260" rx="9" ry="3.4"/>
           <ellipse cx="166" cy="256" rx="9" ry="3.4"/>
         </g>
         ${motes(200,160,6,266)}`,

        /* Qui paie — le quai, les ballots, la barque qui passe */
        quai:()=>`${DEFS}${JOUR}
         <rect x="0" y="0" width="400" height="156" fill="#b9ab8c"/>
         <rect x="0" y="70" width="400" height="86" fill="url(#vrs-eauJ)"/>
         <path d="M0 112 q24 -5 48 0 q24 5 48 0 q24 -5 48 0 q24 5 48 0 q24 -5 48 0 q24 5 48 0 q24 -5 48 0 q24 5 48 0"
           stroke="#e8f0ff" stroke-width="2" fill="none" opacity=".35"
           style="animation:vrsOnde 6s ease-in-out infinite"/>
         <!-- une barque chargée traverse -->
         <g style="animation:vrsFlotte 20s linear infinite">
           <path d="M-62 128 L10 128 L0 146 L-52 146 Z" fill="#5a3f28"/>
           <path d="M-34 128 V88 L4 124 Z" fill="${PARCH}" opacity=".85"/>
           <rect x="-37" y="84" width="5" height="46" fill="#3f2c1c"/>
           <rect x="-44" y="118" width="16" height="10" rx="2" fill="#7a5c38"/>
         </g>
         <!-- quai -->
         <path d="M0 156 H400 V300 H0 Z" fill="#a08f70"/>
         <path d="M0 156 H400 V166 H0 Z" fill="#8a7a5e"/>

         <!-- marchandises : ballots cordés, tonneaux, caisses, sacs -->
         <g>
           <path d="M196 254 L262 254 L256 198 L202 198 Z" fill="#6b5436"/>
           <path d="M202 216 H256 M202 234 H256" stroke="#3f2c1c" stroke-width="4"/>
           <path d="M229 198 V254" stroke="#3f2c1c" stroke-width="4"/>
           <path d="M268 250 L318 250 L314 206 L272 206 Z" fill="#7a5c38"/>
           <path d="M272 224 H314 M293 206 V250" stroke="#4a3a24" stroke-width="3.5"/>
           <ellipse cx="348" cy="208" rx="22" ry="7" fill="#5a3f28"/>
           <path d="M326 208 V246 q22 11 44 0 V208" fill="#6b4a2e"/>
           <path d="M326 222 q22 9 44 0 M326 236 q22 9 44 0" stroke="#3f2c1c" stroke-width="3" fill="none"/>
           <path d="M34 262 C 34 236, 48 222, 62 222 C 76 222, 90 236, 90 262 Z" fill="#8a6a44"/>
           <path d="M50 224 q12 -8 24 0" stroke="#4a3a24" stroke-width="3" fill="none"/>
         </g>

         <!-- la foule de marchands -->
         <g fill="#3a2f44">
           <!-- porteur, sac sur l'épaule -->
           <circle cx="118" cy="190" r="12"/>
           <path d="M118 202 C 102 210, 98 240, 100 272 L138 272 C 140 240, 134 208, 118 202 Z"/>
           <path d="M104 206 L84 194 L92 182 L112 194 Z"/>
           <path d="M70 188 C 70 172, 100 172, 100 188 C 100 198, 70 198, 70 188 Z"/>
           <!-- deux marchands qui discutent -->
           <circle cx="162" cy="186" r="11"/>
           <path d="M162 197 C 148 204, 144 240, 146 272 L180 272 C 182 240, 176 204, 162 197 Z"/>
           <path d="M150 174 h24 l-4 -8 h-16 Z"/>
           <circle cx="192" cy="182" r="11"/>
           <path d="M192 193 C 178 200, 176 240, 178 272 L208 272 C 210 240, 206 200, 192 193 Z"/>
           <path d="M180 206 L162 214 L166 222 L184 216 Z"/>
           <!-- marchand au registre -->
           <circle cx="256" cy="178" r="11"/>
           <path d="M256 189 C 242 196, 240 236, 242 272 L272 272 C 274 236, 270 196, 256 189 Z"/>
           <!-- silhouette lointaine -->
           <circle cx="312" cy="176" r="9" opacity=".7"/>
           <path d="M312 185 C 300 192, 298 226, 300 254 L326 254 C 328 226, 324 192, 312 185 Z" opacity=".7"/>
         </g>
         <g>
           <rect x="238" y="194" width="24" height="30" rx="2" fill="url(#vrs-parch)" transform="rotate(-10 250 208)"/>
         </g>
         <!-- caisses au premier plan -->
         <path d="M0 300 L0 240 L58 250 L58 300 Z" fill="#6b5436"/>
         <path d="M344 300 L400 300 L400 232 L338 244 Z" fill="#6b5436"/>
         ${motes(90,220,6,268)}`,

        /* Qui fabrique — les deux hommes, les lettres placées une par une */
        atelier:()=>`${DEFS}${JOUR}
         <rect x="0" y="0" width="400" height="252" fill="#bfae8e"/>
         <rect x="0" y="252" width="400" height="48" fill="#8a7a5e"/>
         <!-- la presse, au centre, en retrait -->
         <g opacity=".75">
           <rect x="178" y="72" width="11" height="180" fill="#6b4a2e"/>
           <rect x="222" y="72" width="11" height="180" fill="#6b4a2e"/>
           <rect x="172" y="64" width="67" height="11" rx="2" fill="#8a6a44"/>
           <rect x="176" y="240" width="59" height="11" rx="2" fill="#8a6a44"/>
           <rect x="188" y="206" width="36" height="24" rx="2" fill="#5a3f28"/>
         </g>
         <g opacity=".75" style="transform-origin:206px 94px;animation:vrsLevier 5.4s ease-in-out infinite">
           <rect x="203" y="90" width="44" height="7" rx="3.5" fill="${OR2}"/>
           <circle cx="251" cy="93" r="6" fill="${OR2}"/>
         </g>
         <g opacity=".75" style="animation:vrsPlatine 5.4s ease-in-out infinite">
           <rect x="184" y="150" width="44" height="13" rx="2" fill="#4b3e58"/>
         </g>

         <!-- ══ À GAUCHE : LE TYPOGRAPHE ══ -->
         <!-- la casse, bien lisible, avec ses cassetins -->
         <path d="M8 196 L150 184 L150 206 L8 218 Z" fill="#6b4a2e"/>
         <path d="M12 194 L146 183 L146 192 L12 203 Z" fill="#4a3a24"/>
         <g fill="#2f2118">
           ${[0,1,2,3,4,5,6].map(c=>`<rect x="${16+c*19}" y="${187+c*-0.9}" width="15" height="6"/>
              <rect x="${16+c*19}" y="${195+c*-0.9}" width="15" height="6"/>`).join('')}
         </g>
         <path d="M18 218 L28 264 M138 206 L148 264" stroke="#4a3a24" stroke-width="8" stroke-linecap="round"/>
         <!-- le typographe, debout, visage dégagé -->
         <g fill="#3a2f44">
           <path d="M66 116 C 38 126, 30 176, 34 206 L104 198 C 106 168, 94 126, 66 116 Z"/>
         </g>
         <circle cx="66" cy="94" r="17" fill="#c99b74"/>
         <path d="M48 90 C 48 72, 84 72, 84 90 C 84 94, 76 96, 66 96 C 56 96, 48 94, 48 90 Z" fill="#2f2740"/>
         <path d="M92 132 L128 158" stroke="#3a2f44" stroke-width="13" stroke-linecap="round"/>
         <!-- le composteur, et les lettres qui s'y rangent une par une -->
         <g transform="rotate(-8 134 160)">
           <rect x="108" y="152" width="58" height="16" rx="2" fill="#8a6a44"/>
           <rect x="108" y="152" width="58" height="4" rx="2" fill="#6b4a2e"/>
           ${[0,1,2,3,4,5,6].map(i=>`<rect class="a" style="animation-delay:${.5+i*.36}s" opacity="0"
             x="${113+i*7}" y="156" width="5" height="10" fill="${ENCRE}"/>`).join('')}
         </g>

         <!-- ══ À DROITE : LE MARCHAND ══ -->
         <path d="M276 258 L400 258 L400 202 L276 210 Z" fill="#6b4a2e"/>
         <path d="M276 210 L400 202 L400 209 L276 217 Z" fill="#8a6a44"/>
         <g fill="#2a2338">
           <path d="M340 122 C 312 132, 302 180, 306 214 L380 210 C 382 176, 368 132, 340 122 Z"/>
         </g>
         <circle cx="340" cy="100" r="16" fill="#c99b74"/>
         <path d="M322 96 C 322 78, 358 78, 358 96 C 358 100, 350 102, 340 102 C 330 102, 322 100, 322 96 Z"
           fill="#4a3f5e"/>
         <path d="M318 150 L292 182" stroke="#2a2338" stroke-width="12" stroke-linecap="round"/>
         <!-- son registre ouvert -->
         <g transform="rotate(-6 322 204)">
           <path d="M286 212 L358 206 L356 182 L288 188 Z" fill="url(#vrs-parch)"/>
           <path d="M322 185 V209" stroke="#bda67c" stroke-width="1.6"/>
           ${[0,1,2].map(i=>`<rect x="${292}" y="${191+i*6}" width="22" height="1.8" rx="1"
             fill="${ENCRE}" opacity=".55"/><rect x="${328}" y="${190+i*6}" width="18" height="1.8" rx="1"
             fill="${ENCRE}" opacity=".55"/>`).join('')}
         </g>
         <!-- les volumes prêts à vendre -->
         ${[0,1,2,3].map(i=>`<rect x="${366-i*2}" y="${228-i*11}" width="28" height="10" rx="1.5"
           fill="${['#7a4a30','#8a6a44','#6b5436','#5d4b6b'][i%4]}"/>`).join('')}
         <g fill="${OR2}">
           <ellipse cx="296" cy="236" rx="8" ry="3"/><ellipse cx="306" cy="232" rx="8" ry="3"/>
         </g>`,

        /* Ce que ça déclenche — la pile qui monte, une feuille qui tombe */
        pile:()=>`${DEFS}${JOUR}
         <rect x="0" y="0" width="400" height="256" fill="#bfae8e"/>
         <rect x="0" y="256" width="400" height="44" fill="#8a7a5e"/>

         <!-- à gauche : la presse, et la pile qui monte feuille après feuille -->
         <g>
           <rect x="22" y="56" width="11" height="196" fill="#6b4a2e"/>
           <rect x="110" y="56" width="11" height="196" fill="#6b4a2e"/>
           <rect x="14" y="48" width="115" height="12" rx="2" fill="#8a6a44"/>
           <rect x="18" y="240" width="107" height="12" rx="2" fill="#8a6a44"/>
         </g>
         <g style="transform-origin:66px 80px;animation:vrsLevier 4.4s ease-in-out infinite">
           <rect x="62" y="76" width="66" height="8" rx="4" fill="${OR2}"/>
           <circle cx="132" cy="80" r="7" fill="${OR2}"/>
         </g>
         <g style="animation:vrsPlatine 4.4s ease-in-out infinite">
           <rect x="30" y="144" width="86" height="16" rx="2" fill="#4b3e58"/>
         </g>
         <!-- la pile, qui monte -->
         ${[0,1,2,3,4,5,6,7,8].map(i=>`<rect class="a" style="animation-delay:${.6+i*.34}s" opacity="0"
           x="${36+(i%2)*4}" y="${234-i*10}" width="82" height="9" rx="1.5" fill="url(#vrs-parch)"/>`).join('')}
         <!-- une feuille qui descend de la presse sur la pile -->
         <g style="animation:vrsDepose 4.4s ease-in 1s infinite">
           <rect x="34" y="166" width="82" height="9" rx="1.5" fill="url(#vrs-parch)"/>
         </g>

         <!-- à droite : l'étal et la foule -->
         <path d="M176 230 L392 230 L388 248 L180 248 Z" fill="#8a6a44"/>
         <path d="M188 248 L192 282 M374 248 L370 282" stroke="#6b4a2e" stroke-width="8"/>
         ${[0,1,2,3,4,5,6,7].map(i=>{
           const col=i%4, r=Math.floor(i/4);
           return `<rect class="a" style="animation-delay:${1+i*.28}s" opacity="0"
             x="${200+col*46}" y="${216-r*12}" width="36" height="11" rx="1.5"
             fill="${['#7a4a30','#8a6a44','#6b5436','#5d4b6b'][i%4]}"/>`;
         }).join('')}
         <g fill="#3a2f44">
           <circle cx="212" cy="178" r="11"/>
           <path d="M212 189 C 198 196, 194 236, 196 258 L230 258 C 232 236, 226 196, 212 189 Z"/>
           <path d="M224 202 L240 216 L234 224 L218 212 Z"/>
           <circle cx="258" cy="170" r="10"/>
           <path d="M258 180 C 246 188, 242 232, 244 258 L274 258 C 276 232, 270 188, 258 180 Z"/>
           <circle cx="302" cy="176" r="11"/>
           <path d="M302 187 C 288 194, 286 234, 288 258 L320 258 C 322 234, 316 194, 302 187 Z"/>
           <path d="M312 200 L328 214 L322 222 L306 210 Z"/>
           <circle cx="344" cy="168" r="10"/>
           <path d="M344 178 C 332 186, 330 232, 332 258 L360 258 C 362 232, 358 186, 344 178 Z"/>
           <circle cx="236" cy="214" r="7"/>
           <path d="M236 221 C 228 226, 226 246, 228 258 L246 258 C 248 246, 244 226, 236 221 Z"/>
         </g>
         <!-- un exemplaire passe de la pile à l'étal -->
         <g style="animation:vrsLivraison 5s ease-in-out 2s infinite">
           <rect x="120" y="150" width="34" height="11" rx="1.5" fill="#7a4a30"/>
         </g>`,

        /* Ce qui reste — Lyon et les routes qui se tracent */
        routes:()=>`${DEFS}${FOND}
         <ellipse cx="190" cy="150" rx="180" ry="130" fill="url(#vrs-halo)"/>
         <!-- masse de terres -->
         <path d="M48 212 C 36 168, 72 142, 118 134 C 150 128, 168 104, 200 96
                  C 240 86, 276 102, 312 92 C 342 84, 364 96, 372 120
                  C 384 158, 360 196, 318 214 C 274 232, 236 220, 196 228
                  C 150 238, 86 250, 48 212 Z" fill="#1d1a2c"/>
         <path d="M48 212 C 36 168, 72 142, 118 134 C 150 128, 168 104, 200 96
                  C 240 86, 276 102, 312 92 C 342 84, 364 96, 372 120
                  C 384 158, 360 196, 318 214 C 274 232, 236 220, 196 228
                  C 150 238, 86 250, 48 212 Z" fill="none" stroke="#3b3550" stroke-width="2"/>
         <!-- rivières -->
         <path d="M178 96 C 170 128, 182 156, 174 200" stroke="#2d3c5e" stroke-width="3" fill="none" opacity=".8"/>
         <path d="M214 92 C 206 126, 196 150, 186 198" stroke="#2d3c5e" stroke-width="3" fill="none" opacity=".8"/>
         <!-- routes -->
         ${[
           'M186 160 C 150 134, 118 118, 74 108',
           'M186 160 C 228 132, 280 118, 328 104',
           'M186 160 C 216 192, 262 214, 316 222',
           'M186 160 C 150 188, 114 208, 70 220',
           'M186 160 C 196 122, 204 96, 210 68'
         ].map((d,i)=>`<path class="t" style="animation-delay:${.5+i*.45}s" d="${d}"
           stroke="${OR2}" stroke-width="2.2" fill="none" opacity=".8" stroke-linecap="round"/>`).join('')}
         <!-- livres qui filent sur les routes (écart : invisibles avant leur départ ;
              dans le prototype, ils attendaient dans le coin haut gauche, visibles) -->
         ${[0,1,2,3,4].map(i=>`<rect x="-4" y="-3" width="9" height="6" rx="1" fill="${PARCH}" opacity="0">
           <set attributeName="opacity" to=".9" begin="${1.4+i*.5}s"/>
           <animateMotion dur="${5+i*.7}s" begin="${1.4+i*.5}s" repeatCount="indefinite" rotate="auto"
             path="${['M186 160 C 150 134, 118 118, 74 108','M186 160 C 228 132, 280 118, 328 104',
                     'M186 160 C 216 192, 262 214, 316 222','M186 160 C 150 188, 114 208, 70 220',
                     'M186 160 C 196 122, 204 96, 210 68'][i]}"/></rect>`).join('')}
         <!-- Lyon -->
         <circle cx="186" cy="160" r="22" fill="url(#vrs-halo)"/>
         <circle cx="186" cy="160" r="7" fill="${OR2}"/>
         <circle cx="186" cy="160" r="15" fill="none" stroke="${OR2}" stroke-width="1.6" opacity=".5"
           style="animation:vrsLueur 3.4s ease-in-out infinite"/>
         ${motes(70,260,7,268)}`
        };
        return SCENES;
        })();

        // ── Lecteur de média (brief « ville du livre », lot 3) ─────
        // Une case obtenue s'ouvre sur son média : quatre écrans (pictogramme,
        // numéro, ancrage, intitulé de temps, texte), la ligne de prérequis,
        // pastilles, flèches, glissé. Sans texte validé : « Récit en construction ».
        // Pas de panneau de sources (David, 1er nov.).
        let _vrLect = { i: null, e: 0 };

        function _vrLectEtape(i) {
            const pan = verriereState.geo && verriereState.geo.panneaux[i];
            const t = pan && _verriereEtapeDeCase(verriereState.grappeId, pan.caseId);
            return t ? { pan, etape: t.etape } : null;
        }

        // Texte d'écran : HTML échappé, puis {{cardId|mots}} souligné (carte qui
        // agit dans la scène). Aucune détection automatique des noms.
        // Ligne vide = nouveau paragraphe ; *titre d'ouvrage* = italique (03/11).
        function _vrLectTexte(t) {
            const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const html = esc(T(t || ''))
                .replace(/\{\{([\w-]+)\|([^}]+)\}\}/g, (m, id, mots) => '<span class="k">' + mots + '</span>')
                .replace(/\*([^*\n]+)\*/g, '<i>$1</i>');
            return html.split(/\n{2,}/).map(p => '<p>' + p.replace(/\n/g, '<br>') + '</p>').join('');
        }

        function _vrLectPrerequis(etape) {
            const ok = req => collectedCards.includes(req.cardId)
                && ((cardLevels[req.cardId] || {}).level || 0) >= req.minLevel;
            return T('Prérequis') + ' · ' + (etape.prerequis || []).map(req => {
                const c = getCardById(req.cardId);
                const nom = T((c && c.name) || req.cardId);
                const atteint = ok(req);
                return '<span class="' + (atteint ? '' : 'ko') + '">' + (atteint ? '●' : '○') + ' <b>' + nom + '</b> '
                    + TF('niv. %1', req.minLevel) + '</span>';
            }).join('  ·  ');
        }

        // ── « Récit en construction » : l'enclume mémorielle (brief, lot 4) ──
        // Porté de planche_recit_a_venir.html : bonshommes au trait qui battent une
        // enclume, poussière violette à l'impact et au pied du billot (jamais du
        // bord de l'écran). Une frappe toutes les deux secondes environ, levée sur
        // les trois quarts du cycle. La trajectoire part de la tête de marteau
        // voulue ; le bras en est déduit (le marteau touche réellement l'enclume).
        // Toujours deux forgerons (David, 1er nov.) ; à l'échafaudage, ils frappent
        // plus lentement et soulèvent moins de poussière qu'à la forge.
        // Fluidité : tout avance au temps réel écoulé (dt), et non d'un pas fixe
        // par image ; une image sautée ne ralentit ni ne saccade plus le geste.
        // Arrêt garanti : drapeau testé en tête de boucle, cancelAnimationFrame,
        // aucune minuterie ; la boucle s'éteint aussi si le lecteur n'est plus ouvert.
        const _vrF = { raf: 0, actif: false, t: 0, avant: 0, W: 0, H: 0, dpr: 1, forgerons: [], part: [], ondes: [], calme: false };
        const _VRF_PAPIER = 'rgba(244,236,219,', _VRF_VIOLET = 'rgba(167,139,250,', _VRF_CLAIR = 'rgba(221,214,254,';

        // calme : true à l'échafaudage (frappes plus lentes, moins de poussière).
        function _vrForgeDemarrer(calme) {
            _vrForgeArreter();
            Object.assign(_vrF, { actif: true, t: 0, avant: 0, W: 0, H: 0, part: [], ondes: [], calme: !!calme });
            _vrF.forgerons = [-1, 1].map((k, i) => ({
                k, ph: i * 0.5 + Math.random() * 0.18,          // les deux coups alternent
                sp: (calme ? 0.36 : 0.46) + Math.random() * 0.05,   // ~ une frappe toutes les deux secondes
                pose: false, taille: 0.95 + Math.random() * 0.1,
            }));
            _vrF.raf = requestAnimationFrame(_vrForgeBoucle);
        }

        function _vrForgeArreter() {
            _vrF.actif = false;
            if (_vrF.raf) cancelAnimationFrame(_vrF.raf);
            _vrF.raf = 0; _vrF.part = []; _vrF.ondes = [];
        }

        function _vrForgeTaille(cv) {
            const r = cv.parentElement.getBoundingClientRect();
            if (r.width < 2 || r.height < 2) return false;
            if (Math.abs(r.width - _vrF.W) < 1 && Math.abs(r.height - _vrF.H) < 1) return true;
            _vrF.dpr = Math.min(window.devicePixelRatio || 1, 2);
            _vrF.W = r.width; _vrF.H = r.height;
            cv.width = _vrF.W * _vrF.dpr; cv.height = _vrF.H * _vrF.dpr;
            return true;
        }

        function _vrForgeCorps(ctx, x, y, s, vers) {
            ctx.save(); ctx.translate(x, y); ctx.scale(vers, 1);
            ctx.strokeStyle = _VRF_PAPIER + '0.88)'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.lineWidth = s * 0.052;
            ctx.beginPath(); ctx.arc(0, -s * 0.8, s * 0.1, 0, 6.2832); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, -s * 0.7); ctx.lineTo(0, -s * 0.32); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, -s * 0.32); ctx.lineTo(-s * 0.18, 0);
            ctx.moveTo(0, -s * 0.32); ctx.lineTo(s * 0.16, 0);
            ctx.stroke(); ctx.restore();
        }

        // Bras et marteau, depuis la position voulue de la tête de marteau.
        function _vrForgeBras(ctx, sx, sy, hx, hy, s) {
            const dx = sx - hx, dy = sy - hy, d = Math.hypot(dx, dy) || 1;
            const mx = hx + dx / d * s * 0.3, my = hy + dy / d * s * 0.3;   // la main, sur le manche
            ctx.strokeStyle = _VRF_PAPIER + '0.88)'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.lineWidth = s * 0.052;
            ctx.beginPath();
            ctx.moveTo(sx, sy); ctx.lineTo(mx, my);
            ctx.moveTo(sx - (sx - hx) * 0.06, sy + s * 0.03); ctx.lineTo(mx, my);
            ctx.stroke();
            ctx.lineWidth = s * 0.045;
            ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(hx, hy); ctx.stroke();
            const px = -dy / d, py = dx / d;   // tête de marteau, perpendiculaire au manche
            ctx.lineWidth = s * 0.13;
            ctx.beginPath();
            ctx.moveTo(hx - px * s * 0.085, hy - py * s * 0.085);
            ctx.lineTo(hx + px * s * 0.085, hy + py * s * 0.085);
            ctx.stroke();
        }

        function _vrForgeEnclume(ctx, cx, cy, s) {
            ctx.strokeStyle = _VRF_PAPIER + '0.92)'; ctx.lineWidth = s * 0.03;
            ctx.lineJoin = 'round'; ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(cx - s * 0.52, cy);
            ctx.lineTo(cx + s * 0.42, cy);
            ctx.bezierCurveTo(cx + s * 0.64, cy + s * 0.012, cx + s * 0.78, cy + s * 0.05, cx + s * 0.9, cy + s * 0.07);
            ctx.bezierCurveTo(cx + s * 0.74, cy + s * 0.12, cx + s * 0.6, cy + s * 0.15, cx + s * 0.42, cy + s * 0.16);
            ctx.lineTo(cx - s * 0.52, cy + s * 0.16);
            ctx.lineTo(cx - s * 0.66, cy + s * 0.08);
            ctx.closePath(); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx - s * 0.3, cy + s * 0.16);
            ctx.bezierCurveTo(cx - s * 0.2, cy + s * 0.3, cx - s * 0.2, cy + s * 0.34, cx - s * 0.3, cy + s * 0.46);
            ctx.lineTo(cx - s * 0.44, cy + s * 0.52);
            ctx.lineTo(cx + s * 0.44, cy + s * 0.52);
            ctx.lineTo(cx + s * 0.3, cy + s * 0.46);
            ctx.bezierCurveTo(cx + s * 0.2, cy + s * 0.34, cx + s * 0.2, cy + s * 0.3, cx + s * 0.3, cy + s * 0.16);
            ctx.stroke();
            ctx.globalAlpha = .55;   // billot
            ctx.beginPath();
            ctx.moveTo(cx - s * 0.4, cy + s * 0.52); ctx.lineTo(cx - s * 0.34, cy + s * 0.86);
            ctx.lineTo(cx + s * 0.34, cy + s * 0.86); ctx.lineTo(cx + s * 0.4, cy + s * 0.52);
            ctx.stroke();
            ctx.beginPath(); ctx.moveTo(cx - s * 0.46, cy + s * 0.86); ctx.lineTo(cx + s * 0.46, cy + s * 0.86); ctx.stroke();
            ctx.globalAlpha = .4;   // trous carré et rond de la table
            ctx.beginPath(); ctx.rect(cx - s * 0.3, cy - s * 0.035, s * 0.07, s * 0.03); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(cx - s * 0.14, cy - s * 0.018, s * 0.03, s * 0.012, 0, 0, 6.2832); ctx.stroke();
            ctx.globalAlpha = 1;
        }

        function _vrForgeArc(ax, ay, bx, by, cx, cy, u) {
            const v = 1 - u;
            return [v * v * ax + 2 * v * u * bx + u * u * cx, v * v * ay + 2 * v * u * by + u * u * cy];
        }

        function _vrForgeFrapper(x, y) {
            const n = 18 + Math.round(Math.random() * 10);
            for (let i = 0; i < n; i++) {
                const a = -Math.PI * 0.06 - Math.random() * Math.PI * 0.88, v = 0.6 + Math.random() * 2.1;
                _vrF.part.push({ x, y, vx: Math.cos(a) * v * (Math.random() < .5 ? -1 : 1) * 1.5, vy: Math.sin(a) * v,
                    r: 1 + Math.random() * 2.2, vie: 1, decr: 0.005 + Math.random() * 0.008, clair: Math.random() < 0.28 });
            }
            _vrF.ondes.push({ x, y, r: 4, vie: 1 });
        }

        function _vrForgeBoucle(maintenant) {
            // Drapeau en tête de boucle : écran fermé, rien n'est plus demandé.
            if (!_vrF.actif || !vrLecteurOuvert()) { _vrF.actif = false; _vrF.raf = 0; return; }
            const cv = document.getElementById('vrForgeCanvas');
            if (!cv || !_vrForgeTaille(cv)) { _vrF.raf = requestAnimationFrame(_vrForgeBoucle); return; }
            const ctx = cv.getContext('2d'), W = _vrF.W, H = _vrF.H;
            // Temps réel écoulé, borné (onglet repris après une pause : pas de saut).
            const dt = _vrF.avant ? Math.min(0.05, Math.max(0, (maintenant - _vrF.avant) / 1000)) : 1 / 60;
            _vrF.avant = maintenant;
            const k = dt * 60;   // 1 à 60 images/s : les réglages d'origine restent valables
            _vrF.t += dt;
            ctx.setTransform(_vrF.dpr, 0, 0, _vrF.dpr, 0, 0);
            ctx.clearRect(0, 0, W, H);
            const g = ctx.createRadialGradient(W / 2, H * 0.56, 0, W / 2, H * 0.56, Math.max(W, H) * 0.62);
            g.addColorStop(0, 'rgba(90,60,160,0.20)'); g.addColorStop(1, 'rgba(90,60,160,0)');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            const s = Math.min(W * 0.3, H * 0.32), cx = W / 2, cy = H * 0.56;

            _vrF.ondes.forEach(o => {
                o.r += 2.2 * k; o.vie -= 0.028 * k;
                ctx.strokeStyle = _VRF_VIOLET + (o.vie * 0.38).toFixed(3) + ')'; ctx.lineWidth = 1.6;
                ctx.beginPath(); ctx.ellipse(o.x, o.y, o.r, o.r * 0.3, 0, 0, 6.2832); ctx.stroke();
            });
            _vrF.ondes = _vrF.ondes.filter(o => o.vie > 0);
            _vrForgeEnclume(ctx, cx, cy, s);

            _vrF.forgerons.forEach(f => {
                const cycle = (_vrF.t * f.sp + f.ph) % 1;
                const vers = f.k < 0 ? 1 : -1, ps = s * f.taille * 0.92;
                const bx = cx + f.k * s * 0.72, by = cy + s * 0.52;        // pieds
                const sx = bx + vers * ps * 0.06, sy = by - ps * 0.62;      // épaule
                const ix = cx + f.k * s * 0.22, iy = cy - s * 0.015;        // impact, sur la table
                const rx = sx - vers * ps * 0.26, ry = sy - ps * 0.72;      // marteau levé
                const kx = sx + vers * ps * 0.34, ky = sy - ps * 0.5;       // contrôle de l'arc
                let u, hx, hy;
                if (cycle < 0.70) { u = cycle / 0.70; u = 1 - Math.pow(1 - u, 2.2); [hx, hy] = _vrForgeArc(ix, iy, kx, ky, rx, ry, u); }
                else if (cycle < 0.86) { u = (cycle - 0.70) / 0.16; u = u * u; [hx, hy] = _vrForgeArc(rx, ry, kx, ky, ix, iy, u); }
                else { hx = ix; hy = iy; }
                _vrForgeCorps(ctx, bx, by, ps, vers);
                _vrForgeBras(ctx, sx, sy, hx, hy, ps);
                if (cycle >= 0.86 && !f.pose) { f.pose = true; _vrForgeFrapper(ix, iy); }
                if (cycle < 0.70) f.pose = false;
            });

            _vrF.part.forEach(p => {
                p.x += p.vx * k; p.y += p.vy * k; p.vy += 0.012 * k;
                p.vx *= Math.pow(0.985, k); p.vy *= Math.pow(0.988, k); p.vie -= p.decr * k;
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + p.vie * 0.7), 0, 6.2832);
                ctx.fillStyle = (p.clair ? _VRF_CLAIR : _VRF_VIOLET) + (Math.max(0, p.vie) * 0.72).toFixed(3) + ')';
                ctx.fill();
            });
            _vrF.part = _vrF.part.filter(p => p.vie > 0 && p.y < H + 20);
            // Poussière soulevée au pied du billot, plus faible à l'échafaudage.
            if (Math.random() < (_vrF.calme ? 0.05 : 0.10) * k) {
                const cote = Math.random() < .5 ? -1 : 1;
                _vrF.part.push({ x: cx + cote * (s * 0.12 + Math.random() * s * 0.62), y: cy + s * 0.84 + Math.random() * s * 0.06,
                    vx: (Math.random() - .5) * .18, vy: -0.16 - Math.random() * 0.22,
                    r: 0.7 + Math.random() * 1.1, vie: 1, decr: 0.0055, clair: Math.random() < 0.18 });
            }
            _vrF.raf = requestAnimationFrame(_vrForgeBoucle);
        }

        // stade : 'echafaudage' | 'forge' pour une case en chantier.
        function vrLecteurOuvrir(i, stade) {
            const x = _vrLectEtape(i);
            if (!x) return;
            _vrLect = { i, e: 0 };
            const lect = document.getElementById('vrLecteur');
            const media = x.etape.media || {};
            const lisible = !x.etape.chantier && media.texteValide && Array.isArray(media.ecrans) && media.ecrans.length;
            lect.classList.toggle('avenir', !lisible);
            document.getElementById('verriereEyebrow').textContent = TF('Média %1', x.pan.n || i + 1);
            document.getElementById('verriereTitle').textContent = x.etape.chantier ? T('En construction') : T(x.etape.titre);
            lect.classList.add('on');
            lect.setAttribute('aria-hidden', 'false');
            _vrAmbiance(lisible ? media.ambiance : null);
            if (lisible) _vrLecteurRendre();
            else {
                document.getElementById('vrLectArt').innerHTML = '';   // pas de scène qui tourne sous le chantier
                document.getElementById('verriereCompteur').textContent = '';
                _vrForgeDemarrer(stade === 'echafaudage');
            }
        }

        function vrLecteurOuvert() {
            const l = document.getElementById('vrLecteur');
            return !!(l && l.classList.contains('on'));
        }

        function vrLecteurFermer() {
            const lect = document.getElementById('vrLecteur');
            if (!lect) return;
            lect.classList.remove('on');
            lect.setAttribute('aria-hidden', 'true');
            _vrAmbiance(null);
            _vrLectAudio(null);
            _vrLectEcrireArreter();
            _vrForgeArreter();
            // Scène animée vidée : aucune animation ne tourne en arrière-plan (brief 2.6).
            const art = document.getElementById('vrLectArt');
            if (art) art.innerHTML = '';
            _testScenesArreter();
            _vrLect.i = null;
            const grappe = GRAPPE_QUESTS[verriereState.grappeId];
            if (grappe) {
                document.getElementById('verriereEyebrow').textContent = TF('Médias · %1', T(grappe.title).toUpperCase());
                document.getElementById('verriereTitle').textContent = (grappe.quete && grappe.quete.titre) || grappe.title;
            }
            _verriereMajCompteur();
        }

        // Narration d'un écran (champ audio, chemin du fichier) : elle part du début à
        // chaque affichage de l'écran et s'arrête quand on change d'écran ou qu'on
        // ferme le lecteur. La musique de fond baisse pendant ce temps (BgMusic,
        // _setupDucking). Sans audio : bouton masqué.
        // fin (champ audioFin de l'écran, en secondes) : moment où la voix se tait
        // quand le fichier finit par un blanc. La narration s'arrête là, et le texte
        // finit de s'écrire à ce moment (cf. _vrLectEcrire).
        function _vrLectAudio(src, fin, voix) {
            const a = document.getElementById('vrLectAudio'), b = document.getElementById('vrLectSon');
            if (!a || !b) return;
            a.pause();
            a._vrVoix = (src && Array.isArray(voix) && voix.length) ? voix : null;
            // Fin de la voix : dernier passage parlé (+ un souffle), sinon audioFin.
            a._vrFin = !src ? null : a._vrVoix ? a._vrVoix[a._vrVoix.length - 1][1] + 0.4 : (fin > 0 ? fin : null);
            if (!src) { b.hidden = true; return; }
            if (a.dataset.src !== src) { a.src = src; a.dataset.src = src; }
            try { a.currentTime = 0; } catch (e) {}
            b.hidden = false;
            if (!a._vrBranche) {
                a._vrBranche = true;
                const maj = () => { b.classList.toggle('joue', !a.paused); b.textContent = a.paused ? '▶' : '❚❚'; };
                ['play', 'pause', 'ended'].forEach(ev => a.addEventListener(ev, maj));
                a.addEventListener('timeupdate', () => { if (a._vrFin && !a.paused && a.currentTime >= a._vrFin) a.pause(); });
            }
            b.textContent = '▶'; b.classList.remove('joue');
            a.play().catch(() => {});   // lecture refusée (autoplay) : le bouton ▶ reste
        }
        // Écriture progressive du texte d'un écran, lettre par lettre, comme les
        // parchemins (David, 03/11), avec une micro-pause après chaque fin de phrase.
        // Avec narration : la part écrite suit la position de lecture de l'audio,
        // régulièrement, jusqu'à la fin de la voix, et s'arrête quand on le met en
        // pause. Sans narration, ou si l'audio n'a pas démarré au bout de
        // 1,5 s (lecture automatique refusée) : rythme fixe. Un toucher sur le texte
        // l'affiche en entier ; le cadre suit l'écriture tant que le joueur ne fait
        // pas défiler lui-même.
        const VR_ECRIT_MS_CAR = 18;       // sans narration
        const VR_ECRIT_FIN_AUDIO = 0.97;  // part de l'audio où le texte est fini
        const VR_ECRIT_PAUSE_PHRASE = 14; // micro-pause après . ! ? … (en « lettres »)
        const VR_ECRIT_PAUSE_PARA = 22;   // après une fin de paragraphe
        let _vrEcrit = null;
        function _vrLectEcrireArreter() {
            if (_vrEcrit) { cancelAnimationFrame(_vrEcrit.raf); _vrEcrit = null; }
        }
        function _vrLectEcrire(corps, cadre, src) {
            _vrLectEcrireArreter();
            if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            // Chaque caractère du texte devient un span masqué (la mise en page est
            // déjà la bonne : le texte ne « saute » pas en s'écrivant).
            const spans = [];
            const marcher = n => {
                if (n.nodeType === 3) {
                    const f = document.createDocumentFragment();
                    for (const c of n.nodeValue) {
                        const sp = document.createElement('span');
                        sp.className = 'vr-c'; sp.textContent = c;
                        f.appendChild(sp); spans.push(sp);
                    }
                    n.parentNode.replaceChild(f, n);
                } else Array.from(n.childNodes).forEach(marcher);
            };
            Array.from(corps.childNodes).forEach(marcher);
            if (!spans.length) return;
            // Poids cumulés : cumul[i] = poids écoulé quand la lettre i est écrite.
            const cumul = new Array(spans.length);
            let tot = 0;
            spans.forEach((sp, i) => {
                tot += 1;
                cumul[i] = tot;
                const c = sp.textContent, suiv = spans[i + 1];
                if (/[.!?…]/.test(c) && (!suiv || /\s/.test(suiv.textContent) || suiv.parentNode !== sp.parentNode)) {
                    tot += (!suiv || suiv.parentNode !== sp.parentNode) ? VR_ECRIT_PAUSE_PARA : VR_ECRIT_PAUSE_PHRASE;
                }
            });
            const lettres = w => {   // poids → nombre de lettres écrites
                if (w >= tot) return spans.length;
                let lo = 0, hi = spans.length;
                while (lo < hi) { const m = (lo + hi) >> 1; if (cumul[m] <= w) lo = m + 1; else hi = m; }
                return lo;
            };
            const a = document.getElementById('vrLectAudio');
            const e = _vrEcrit = { spans, montre: 0, t0: performance.now(), mode: src ? 'attente' : 'minuterie', tMin: performance.now(), raf: 0 };
            const toutMontrer = () => { e.cible = spans.length; };
            corps.onclick = toutMontrer;
            if (!cadre._vrToucheBranche) {
                cadre._vrToucheBranche = true;
                ['touchstart', 'wheel', 'mousedown'].forEach(ev => cadre.addEventListener(ev, () => { cadre._vrToucheT = Date.now(); }, { passive: true }));
            }
            const boucle = now => {
                if (_vrEcrit !== e) return;
                let cible = e.cible || 0;
                const audioOk = src && a && a.dataset.src === src && isFinite(a.duration) && a.duration > 0;
                if (audioOk && !a.paused) {
                    // Défilement régulier, au prorata du temps, jusqu'à la fin de la voix
                    // (audioFin), sinon vers la fin du fichier ; les micro-pauses de fin de
                    // phrase sont réparties dans ce temps (poids cumulés), la fin reste calée.
                    // David, 03/11 : caler le texte sur les silences mesurés de la voix le
                    // rendait saccadé — ne pas y revenir.
                    const pos = lettres(tot * a.currentTime / (a._vrFin || a.duration * VR_ECRIT_FIN_AUDIO));
                    // Narration lancée après le rythme fixe (▶ touché tard) : le texte se recale sur la voix.
                    if (e.mode === 'minuterie' && !e.cible) {
                        const k = Math.min(e.montre, Math.floor(pos));
                        for (let i = k; i < e.montre; i++) spans[i].classList.remove('v');
                        e.montre = k;
                    }
                    e.mode = 'audio'; cible = Math.max(cible, pos);
                }
                else if (audioOk && (a.ended || (a._vrFin && a.currentTime >= a._vrFin))) cible = spans.length;
                else if (e.mode === 'attente' && now - e.t0 > 1500) { e.mode = 'minuterie'; e.tMin = now; }
                if (e.mode === 'minuterie') cible = Math.max(cible, lettres((now - e.tMin) / VR_ECRIT_MS_CAR));
                const jusqua = Math.min(spans.length, Math.floor(cible));
                if (jusqua > e.montre) {
                    for (let i = e.montre; i < jusqua; i++) spans[i].classList.add('v');
                    e.montre = jusqua;
                }
                // Le cadre suit la dernière lettre écrite en glissant, à chaque image : il
                // la garde à hauteur de lecture (≈ 70 % du cadre) au lieu de remonter
                // d'un coup quand elle touche le bas (sauts visibles sur les longs textes,
                // David, 03/11). Pas pendant un défilement du joueur.
                if (e.montre > 0 && !(cadre._vrToucheT && Date.now() - cadre._vrToucheT < 2500)) {
                    const r = spans[e.montre - 1].getBoundingClientRect(), rc = cadre.getBoundingClientRect();
                    const ecart = r.bottom - (rc.top + rc.height * 0.7);
                    if (ecart > 0.5) cadre.scrollTop += Math.max(0.5, ecart * 0.08);
                }
                if (e.montre >= spans.length) { corps.onclick = null; _vrEcrit = null; return; }
                e.raf = requestAnimationFrame(boucle);
            };
            e.raf = requestAnimationFrame(boucle);
        }
        // Ambiance d'un média (champ ambiance) : en boucle, en fond, tant que le
        // lecteur est ouvert sur ce média. Très discrète sous la voix (25 % du
        // volume de musique réglé, David 03/11 : la lecture doit ressortir), à
        // 60 % entre deux narrations. Respecte le
        // réglage « musique » du joueur. Fondus d'entrée et de sortie.
        // NB : sur iPhone, Safari ignore le volume d'un élément audio — l'ambiance
        // y joue à son niveau d'export.
        const VR_AMB_SOUS_VOIX = 0.25;   // part du volume musique sous la voix
        const VR_AMB_SEULE = 0.6;        // entre deux narrations
        let _vrAmbFondu = null;
        function _vrAmbianceVolume() {
            const a = document.getElementById('vrLectAmbiance'), v = document.getElementById('vrLectAudio');
            if (!a || !a.dataset.src) return 0;
            const base = (typeof BgMusic !== 'undefined' && BgMusic.volume) ? BgMusic.volume() : 0.35;
            // Sous la voix, l'ambiance (chant) reste loin derrière : la lecture doit ressortir.
            return (v && !v.paused) ? base * VR_AMB_SOUS_VOIX : base * VR_AMB_SEULE;
        }
        function _vrAmbianceFondu(cible, ms, fin) {
            const a = document.getElementById('vrLectAmbiance');
            if (!a) return;
            clearInterval(_vrAmbFondu);
            const de = a.volume, n = 20; let k = 0;
            _vrAmbFondu = setInterval(() => {
                k++; a.volume = Math.max(0, Math.min(1, de + (cible - de) * k / n));
                if (k >= n) { clearInterval(_vrAmbFondu); _vrAmbFondu = null; if (fin) fin(); }
            }, ms / n);
        }
        function _vrAmbiance(src) {
            const a = document.getElementById('vrLectAmbiance');
            if (!a) return;
            const actif = src && !(typeof BgMusic !== 'undefined' && BgMusic.isEnabled && !BgMusic.isEnabled());
            if (!actif) {
                if (!a.paused) _vrAmbianceFondu(0, 500, () => a.pause());
                delete a.dataset.src;
                return;
            }
            if (!a._vrBranche) {
                a._vrBranche = true;
                // La voix part ou s'arrête : l'ambiance baisse ou remonte.
                const v = document.getElementById('vrLectAudio');
                ['play', 'pause', 'ended'].forEach(ev => v.addEventListener(ev, () => {
                    if (a.dataset.src && !a.paused) _vrAmbianceFondu(_vrAmbianceVolume(), 600);
                }));
            }
            if (a.dataset.src === src && !a.paused) return;
            if (a.dataset.src !== src) { a.src = src; a.dataset.src = src; }
            a.volume = 0;
            a.play().then(() => _vrAmbianceFondu(_vrAmbianceVolume(), 1200)).catch(() => {});
        }
        function vrLectSonBasculer() {
            const a = document.getElementById('vrLectAudio');
            if (!a || !a.dataset.src) return;
            if (a.paused) {
                const amb = document.getElementById('vrLectAmbiance');
                if (amb && amb.dataset.src && amb.paused) { const src = amb.dataset.src; delete amb.dataset.src; _vrAmbiance(src); }
                if (a.ended || (a._vrFin && a.currentTime >= a._vrFin - 0.1)) a.currentTime = 0;   // fin de la voix : on réécoute du début
                a.play().catch(() => {});
            } else a.pause();
        }

        function vrLecteurAller(d) {
            const x = _vrLectEtape(_vrLect.i);
            const n = x && x.etape.media && x.etape.media.ecrans ? x.etape.media.ecrans.length : 0;
            const e = _vrLect.e + d;
            if (!n || e < 0 || e >= n) return;
            _vrLect.e = e;
            _vrLecteurRendre();
        }

        function _vrLecteurRendre() {
            const x = _vrLectEtape(_vrLect.i);
            if (!x) return;
            const media = x.etape.media, ecrans = media.ecrans, e = _vrLect.e, s = ecrans[e];
            const n = x.pan.n || _vrLect.i + 1;
            _vrLectAudio(s.audio, s.audioFin, s.audioVoix);
            document.getElementById('verriereCompteur').textContent = (e + 1) + ' / ' + ecrans.length;
            document.getElementById('vrLectNum').textContent = n + ' · ' + (e + 1);
            document.getElementById('vrLectDate').textContent = T(s.d || '');
            document.getElementById('vrLectBeat').textContent = T(s.b || '');
            // Scène animée régénérée à chaque écran : les animations repartent de zéro
            // (brief « médias du socle », 2.5). setCurrentTime(0) remet aussi à zéro
            // l'horloge SMIL du SVG, sans quoi les animateMotion (routes) partiraient
            // en cours de route. Média sans scène : pictogramme au trait, comme avant.
            const art = document.getElementById('vrLectArt');
            const teinte = x.pan.coul || '#3a3650';
            art.innerHTML = VR_SCENES[s.s] ? VR_SCENES[s.s]() :
                '<rect width="400" height="300" fill="#10101c"/>'
                + '<rect width="400" height="300" fill="' + teinte + '" opacity=".22"/>'
                + '<g fill="none" stroke="' + VR_PAPIER_TRAIT + '" stroke-width="2.6" stroke-linecap="round"'
                + ' stroke-linejoin="round" opacity=".84">' + (VR_PICTOS[s.a] || '') + '</g>';
            try { art.setCurrentTime(0); } catch (_) {}
            const corps = document.getElementById('vrLectCorps');
            corps.classList.remove('on');
            clearTimeout(_vrLecteurRendre._t);
            // Texte trop long : il défile sous la scène, qui garde sa hauteur. Chaque écran
            // repart du début ; le fondu (.suite) signale qu'il reste à lire.
            const cadre = corps.parentElement;
            cadre.scrollTop = 0;
            if (!cadre._vrSuite) {
                cadre._vrSuite = () => cadre.classList.toggle('suite',
                    cadre.scrollTop + cadre.clientHeight < cadre.scrollHeight - 4);
                cadre.addEventListener('scroll', cadre._vrSuite, { passive: true });
            }
            _vrLectEcrireArreter();
            _vrLecteurRendre._t = setTimeout(() => { corps.innerHTML = _vrLectTexte(s.t); corps.classList.add('on'); _vrLectEcrire(corps, cadre, s.audio); cadre._vrSuite(); }, 130);
            document.getElementById('vrLectPre').innerHTML = _vrLectPrerequis(x.etape);
            const dots = document.getElementById('vrLectDots');
            dots.innerHTML = '';
            ecrans.forEach((_, k) => {
                const b = document.createElement('button');
                b.className = 'vr-lect-dot' + (k === e ? ' on' : '');
                b.setAttribute('aria-label', TF('Écran %1', k + 1));
                b.onclick = () => { _vrLect.e = k; _vrLecteurRendre(); };
                dots.appendChild(b);
            });
            document.getElementById('vrLectPrev').disabled = e === 0;
            document.getElementById('vrLectNext').disabled = e === ecrans.length - 1;
        }

        // Flèche de l'en-tête : referme d'abord le lecteur, puis la planche.
        function verriereRetour() {
            if (vrLecteurOuvert()) { vrLecteurFermer(); return; }
            fermerVerriere();
        }

        // Sorties de secours (brief 3.6) : Échap, et glissé depuis le bord gauche.
        // Glissé horizontal sur l'image : écran suivant / précédent.
        document.addEventListener('keydown', e => {
            if (e.key !== 'Escape' || !vrLecteurOuvert()) return;
            vrLecteurFermer();
            e.stopPropagation();
        }, true);
        (function _vrLecteurGestes() {
            const brancher = () => {
                const lect = document.getElementById('vrLecteur');
                if (!lect) return;
                let bord = null, x0 = null;
                lect.addEventListener('touchstart', ev => {
                    const t = ev.touches[0], r = lect.getBoundingClientRect();
                    bord = (t.clientX - r.left) < 40 ? t.clientX : null;
                    x0 = ev.target.closest && ev.target.closest('.vr-lect-scene') ? t.clientX : null;
                }, { passive: true });
                lect.addEventListener('touchend', ev => {
                    const x = ev.changedTouches[0].clientX;
                    if (bord !== null && x - bord > 60) { bord = x0 = null; vrLecteurFermer(); return; }
                    if (x0 !== null && Math.abs(x - x0) > 45) vrLecteurAller(x < x0 ? 1 : -1);
                    bord = x0 = null;
                });
            };
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', brancher);
            else brancher();
        })();

        function verriereTapPanneau(i) {
            const pan = verriereState.geo.panneaux[i];
            if (!pan) return;
            // Chantier lancé (échafaudage, forge) : « Récit en construction », animé selon le stade.
            // Ouvrir un média obtenu éteint sa pastille « nouveau », comme son volet
            // (1er nov.). Les cases fermées ne marquent rien : le volet s'en charge.
            const tVu = _verriereEtapeDeCase(verriereState.grappeId, pan.caseId);
            if (tVu && verriereState.etats[i] === 'obtenu') { try { _gqChapitreVu(verriereState.grappeId, tVu.etape); _verriereMajNouveautes(); } catch (_) {} }
            const etatCase = verriereState.etats[i];
            if (etatCase === 'echafaudage' || etatCase === 'forge') {
                _verriereFermerVolet();
                verriereState.panneauOuvert = null;
                vrLecteurOuvrir(i, etatCase);
                return;
            }
            // Case obtenue : son média s'ouvre directement dans le lecteur.
            if (verriereState.etats[i] === 'obtenu') {
                const t = _verriereEtapeDeCase(verriereState.grappeId, pan.caseId);
                if (t && t.etape.media) {
                    _verriereFermerVolet();
                    verriereState.panneauOuvert = null;
                    vrLecteurOuvrir(i);
                    return;
                }
            }
            verriereState.panneauOuvert = i;
            const [x, y, w, h] = pan.box;
            // Boîte du panneau plus une marge fixe de 34, comme le prototype.
            const m = 34;
            _verriereAnimerViewBox([x - m, y - m, w + m * 2, h + m * 2], 620)
                .then(() => _verriereOuvrirVolet(i));
        }

        function verriereDezoomer() {
            _verriereFermerVolet();
            verriereState.panneauOuvert = null;
            _verriereAnimerViewBox(verriereState.viewBoxBase.slice(), 620);
        }

        function _verriereFermerVolet() {
            const v = document.getElementById('verriereVolet');
            if (v) v.classList.remove('show');
        }

        // ── Poussière ──────────────────────────────────────────────
        // Une soixantaine de particules qui montent lentement, violettes pour
        // l'essentiel. C'est peu de chose, et c'est ce qui relie visuellement la
        // verrière au reste de l'Explorium.
        let _vrDustRaf = 0, _vrDustW = 0, _vrDustH = 0, _vrDustQ = [], _vrDustT = 0;
        function _verriereDustTaille() {
            const cv = document.getElementById('verriereDust');
            if (!cv || !cv.parentElement) return false;
            const r = cv.parentElement.getBoundingClientRect();
            if (r.width < 2 || r.height < 2) return false;
            if (Math.abs(r.width - _vrDustW) < 1 && Math.abs(r.height - _vrDustH) < 1) return true;
            const d = Math.min(window.devicePixelRatio || 1, 2);
            _vrDustW = r.width; _vrDustH = r.height;
            cv.width = _vrDustW * d; cv.height = _vrDustH * d;
            cv.style.width = _vrDustW + 'px'; cv.style.height = _vrDustH + 'px';
            cv.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
            _vrDustQ = Array.from({ length: Math.round(Math.min(60, _vrDustW * _vrDustH / 13000)) }, () => ({
                x: Math.random() * _vrDustW, y: Math.random() * _vrDustH,
                vx: (Math.random() - 0.5) * 0.09, vy: -0.03 - Math.random() * 0.09,
                r: 0.5 + Math.random() * 1.2, a: 0.12 + Math.random() * 0.3,
                hi: Math.random() < 0.25, ph: Math.random() * 6.28, sp: 0.4 + Math.random(),
            }));
            return true;
        }
        function _verriereDustBoucle() {
            const ecran = document.getElementById('verriereScreen');
            // On ne consomme rien quand la verrière est fermée.
            if (!ecran || !ecran.classList.contains('show')) { _vrDustRaf = 0; return; }
            const cv = document.getElementById('verriereDust');
            if (!_verriereDustTaille()) { _vrDustRaf = requestAnimationFrame(_verriereDustBoucle); return; }
            const ctx = cv.getContext('2d');
            _vrDustT += 0.016;
            ctx.clearRect(0, 0, _vrDustW, _vrDustH);
            for (const p of _vrDustQ) {
                p.x += p.vx; p.y += p.vy;
                if (p.y < -8) { p.y = _vrDustH + 8; p.x = Math.random() * _vrDustW; }
                const a = p.a * (0.6 + 0.4 * Math.sin(_vrDustT * p.sp + p.ph));
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832);
                ctx.fillStyle = (p.hi ? 'rgba(221,214,254,' : 'rgba(167,139,250,') + a.toFixed(3) + ')';
                ctx.fill();
            }
            _vrDustRaf = requestAnimationFrame(_verriereDustBoucle);
        }
        function _verriereDustDemarrer() {
            if (_vrDustRaf) return;
            _vrDustW = 0; _vrDustH = 0;   // force le recalcul à l'ouverture
            _vrDustRaf = requestAnimationFrame(_verriereDustBoucle);
        }
        function _verriereDustArreter() {
            if (_vrDustRaf) { cancelAnimationFrame(_vrDustRaf); _vrDustRaf = 0; }
        }

        // ── Contenu du volet, selon l'état ─────────────────────────
        function _vrNomCarte(cardId) {
            if (typeof V2_NEW_ACTORS !== 'undefined' && V2_NEW_ACTORS[cardId]) {
                return V2_NEW_ACTORS[cardId].name;
            }
            const c = Object.values(COLLECTIONS).flatMap(cc => cc.cards).find(cc => cc.id === cardId);
            return c ? c.name : cardId;
        }

        // Liste des voix de la case, avec le niveau exigé. David, 23/10 : une carte
        // que le joueur n'a pas est comptée, jamais nommée (« ??? · Carte ») : on dit
        // seulement carte ou non-carte, pas son type (aucun non-carte en prérequis).
        function _vrListeActeurs(etape) {
            const prerequis = etape.prerequis || [];
            const lignes = prerequis.map(req => {
                const possede = collectedCards.includes(req.cardId);
                const niveau = possede ? ((cardLevels[req.cardId] || {}).level || 0) : 0;
                const min = req.minLevel || 0;
                const ok = possede && niveau >= min;
                // « LV1 / 0 » se lisait comme « niveau 1 sur 0 » : on nomme l'exigence.
                // Un minLevel à 0 ne demande rien d'autre que de posséder la carte.
                let chip;
                if (!possede)   chip = min > 0 ? 'exige LV' + min : 'à collecter';
                else if (ok)    chip = 'LV' + niveau;
                else            chip = 'LV' + niveau + ' · exige LV' + min;
                if (!possede) {
                    return '<div class="vr-acteur">'
                        + '<span class="vr-acteur-pastille">?</span>'
                        + '<span class="vr-acteur-nom">??? · ' + T('Carte') + '</span>'
                        + '<span class="vr-acteur-niveau">' + chip + '</span>'
                        + '</div>';
                }
                // David, 24/10 : une carte possédée ouvre sa fiche au toucher
                const fiche = typeof getCardById === 'function' && getCardById(req.cardId);
                return '<div class="vr-acteur' + (ok ? ' ok' : '') + (fiche ? ' vr-acteur--carte' : '') + '"'
                    + (fiche ? ' data-carte="' + req.cardId + '" onclick="verriereOuvrirCarte(this.dataset.carte)"' : '') + '>'
                    + '<span class="vr-acteur-pastille">' + (ok ? '✦' : '◔') + '</span>'
                    + '<span class="vr-acteur-nom">' + T(_vrNomCarte(req.cardId)) + '</span>'
                    + '<span class="vr-acteur-niveau">' + chip + '</span>'
                    + '</div>';
            });
            return lignes.join('');
        }

        // Fiche d'un prérequis depuis le volet : la planche s'efface le temps de la
        // fiche (elle passerait sinon au-dessus), puis revient sur la même case.
        function verriereOuvrirCarte(cardId) {
            const card = getCardById(cardId);
            if (!card) return;
            const screen = document.getElementById('verriereScreen');
            if (screen) screen.classList.remove('show');
            _verriereDustArreter();
            _cardDetailSource = 'verriere';
            openCardDetail(card);
        }
        function _verriereRetourDeCarte() {
            const screen = document.getElementById('verriereScreen');
            if (!screen) return;
            screen.classList.add('show');
            _verriereDustDemarrer();
            // Un niveau gagné dans la fiche se lit aussitôt dans la liste des voix
            if (verriereState.panneauOuvert !== null) _verriereOuvrirVolet(verriereState.panneauOuvert);
        }

        function _verriereOuvrirVolet(i) {
            const { grappeId, geo, etats } = verriereState;
            const pan = geo.panneaux[i];
            const etat = etats[i];
            const t = _verriereEtapeDeCase(grappeId, pan.caseId);
            const etape = t ? t.etape : null;
            // Fiche de grappe retirée (23/10) : c'est le volet qui montre les
            // prérequis, son ouverture éteint donc leur nouveauté.
            // Une case d'étage fermé ne marque rien comme vu : ses prérequis n'y sont pas montrés.
            if (etape && _etapeEtageOuvert(grappeId, etape)) { _gqChapitreVu(grappeId, etape); _verriereMajNouveautes(); }
            // La Voix ne parle qu'une fois par média (David, 24/10) : ensuite, le
            // volet « quête disponible » ordinaire, avec son bouton.
            const _cleVoix = etape ? 'voix:' + etape.id : '';
            const _voixEntendue = (verriereVues[grappeId] || []).includes(_cleVoix);
            if (etat === 'pret' && etape && etape.voix && !_voixEntendue) {
                if (!verriereVues[grappeId]) verriereVues[grappeId] = [];
                verriereVues[grappeId].push(_cleVoix);
                try { saveProgress(); } catch (_) {}
                _verriereVoixDonneQuete(i, etape);
                return;
            }
            const bdCase = ((GRAPPE_QUESTS[grappeId].bd || {}).cases || []).find(c => c.id === pan.caseId);
            const lieu = etape && etape.objectifGeo ? etape.objectifGeo.nom : null;
            const corps = document.getElementById('verriereVoletCorps');
            const titre = etape ? etapeTitreVisible(etape) : (bdCase && bdCase.title) || '—';
            const acteurs = etape ? _vrListeActeurs(etape) : '';
            let html = '';

            if (etat === 'obtenu') {
                html = '<div class="vr-volet-etat">' + T('Colorisé · média obtenu') + '</div>'
                    + '<div class="vr-volet-titre">' + T(titre) + '</div>'
                    + (lieu ? '<div class="vr-volet-ancrage">📍 ' + T(lieu) + '</div>' : '')
                    + '<div class="vr-volet-texte">' + T((bdCase && bdCase.text) || '') + '</div>';

            } else if (etat === 'encours') {
                html = '<div class="vr-volet-etat">' + T('Quête en cours') + '</div>'
                    + '<div class="vr-volet-titre">' + (etape ? etapeTitreVisible(etape) : T(titre)) + '</div>'
                    + (lieu ? '<div class="vr-volet-ancrage">📍 ' + T(lieu) + '</div>' : '')
                    + '<div class="vr-volet-note">' + T((etape && etape.indice) || '') + '</div>'
                    + '<button class="vr-volet-btn" onclick="verriereVoirSurCarte(' + i + ')">' + T('Voir sur la carte') + '</button>';

            } else if (etat === 'pret') {
                html = '<div class="vr-volet-etat">' + T('Encré · quête disponible') + '</div>'
                    + '<div class="vr-volet-titre">' + (etape ? etapeTitreVisible(etape) : T(titre)) + '</div>'
                    + (lieu ? '<div class="vr-volet-ancrage">📍 ' + T(lieu) + '</div>' : '')
                    + '<div class="vr-volet-note">' + T((etape && etape.indice) || '') + '</div>'
                    + '<div class="vr-volet-soustitre">' + T('Les voix réunies') + '</div>'
                    + acteurs
                    + '<button class="vr-volet-btn" onclick="verriereSuivreQuete(' + i + ')">' + T('Suivre cette quête') + '</button>';

            } else if (etat === 'entrevu') {
                html = '<div class="vr-volet-etat">' + T('Crayonné · il manque des voix') + '</div>'
                    + '<div class="vr-volet-titre">' + T(titre) + '</div>'
                    + '<div class="vr-volet-note">' + T('La scène est esquissée. Il manque des voix, ou des niveaux, pour l\'encrer.') + '</div>'
                    + '<div class="vr-volet-soustitre">' + T('Les voix de cette case') + '</div>'
                    + acteurs;

            } else if (etat === 'verrouille') {
                // Hors d'atteinte : on dit pourquoi, et ce qui reste à faire en dessous.
                const n = _verriereEtageDeCase(grappeId, pan.caseId);
                const prec = verriereEtages(grappeId)[n - 1] || [];
                const reste = prec.filter(c => !_verriereCaseObtenue(grappeId, c)).length;
                // Étage du dessous en chantier : il doit arriver à la forge (1er nov.).
                const dessousChantier = prec.some(c => _vrStadeChantier(grappeId, c) !== null);
                html = '<div class="vr-volet-etat">' + (etape && etape.chantier ? T('En construction') + ' · ' : '') + TF('Étage %1 · fermé', n + 1) + '</div>'
                    + '<div class="vr-volet-titre">' + T('Case hors d\'atteinte') + '</div>'
                    + '<div class="vr-volet-note">' + (dessousChantier
                        ? T('Ce pan du récit n\'est pas encore atteint. Il apparaîtra quand le chantier de l\'étage précédent sera à la forge : toutes ses cartes trouvées, aux niveaux voulus.')
                        : reste > 1
                        ? TF('Cet étage ne s\'ouvrira qu\'une fois l\'étage précédent achevé. Il y reste %1 cases à mettre en couleur.', reste)
                        : T('Cet étage ne s\'ouvrira qu\'une fois l\'étage précédent achevé. Il y reste une case à mettre en couleur.'))
                    + '</div>';

            } else if (etape && etape.chantier) {
                // Chantier pas encore lancé : on dit comment le lancer, sans rien dévoiler.
                html = '<div class="vr-volet-etat">' + T('En construction') + '</div>'
                    + '<div class="vr-volet-titre">' + T(titre) + '</div>'
                    + '<div class="vr-volet-note">' + T('Ce pan du récit est encore en construction. Trouve l\'une de ses cartes pour lancer le chantier.') + '</div>';

            } else {
                // Case blanche — jamais une impasse muette : on nomme ses voix.
                html = '<div class="vr-volet-etat">' + T('Case blanche') + '</div>'
                    + '<div class="vr-volet-titre">' + T(titre) + '</div>'
                    + '<div class="vr-volet-note">' + T('Rien n\'a encore été dessiné ici. Le cadre en garde la place.') + '</div>'
                    + '<div class="vr-volet-soustitre">' + T('Les voix de cette case') + '</div>'
                    + acteurs;
            }

            corps.innerHTML = html;
            corps.scrollTop = 0;
            document.getElementById('verriereVolet').classList.add('show');
        }

        // Média à quête de la Voix (David, 23/10) : qu'on y arrive par l'Explorium ou
        // par la planche, la Voix mémorielle parle à l'ouverture du média, puis la
        // quête est prise et suivie (pin et boussole), comme « Suivre cette quête ».
        function _verriereVoixDonneQuete(i, etape) {
            const v = 'Voix mémorielle';
            const lieu = T((etape.objectifGeo && etape.objectifGeo.nom) || 'Lieu à découvrir');
            vnShow([
                { speaker: v, line: TF('Ces cartes se reconnaissent. Leur mémoire est restée là où elles se sont croisées, il y a longtemps : %1.', lieu) },
                { speaker: v, line: 'Rends-toi là-bas avec elles. Sur place, elles résonneront ensemble, et la scène retrouvera ses couleurs.' },
            ], () => verriereSuivreQuete(i));
        }

        // ── Parcours de quête ──────────────────────────────────────
        // Prendre la quête se fait depuis la verrière, et nulle part ailleurs : c'est
        // le seul endroit où le joueur voit en même temps ce qu'il va apprendre et
        // pourquoi ces cartes-là sont liées.
        function verriereSuivreQuete(i) {
            const { grappeId, geo } = verriereState;
            const pan = geo.panneaux[i];
            const t = _verriereEtapeDeCase(grappeId, pan.caseId);
            if (!t) return;
            // Pose le marqueur sur la carte et crée l'entrée de journal, comme aujourd'hui.
            _acceptQuestEtape(grappeId, t.etape.id);
            window._selectedQuestKey = grappeId + ':' + t.etape.id;
            try { saveProgress(); } catch (_) {}
            try { updateQuestMarkers(); } catch (_) {}
            try { updateQuestCompass(); } catch (_) {}
            try { renderQuestJournal(); } catch (_) {}
            verriereRafraichirEtats();
            _verriereOuvrirVolet(i);   // le panneau est passé en « en cours »
        }

        function verriereVoirSurCarte(i) {
            const { grappeId, geo } = verriereState;
            const pan = geo.panneaux[i];
            const t = _verriereEtapeDeCase(grappeId, pan.caseId);
            if (!t) return;
            window._selectedQuestKey = grappeId + ':' + t.etape.id;
            try { saveProgress(); } catch (_) {}
            try { updateQuestMarkers(); } catch (_) {}
            try { updateQuestCompass(); } catch (_) {}
            fermerVerriere();
            if (typeof closeVoutV2 === 'function') closeVoutV2();
            if (typeof closeMindmap === 'function') closeMindmap();
            const geoObj = t.etape.objectifGeo;
            if (geoObj && typeof map !== 'undefined' && map && typeof map.flyTo === 'function') {
                try { map.flyTo({ center: [geoObj.lng, geoObj.lat], zoom: 16.2, duration: 1400 }); } catch (_) {}
            }
            if (typeof showToast === 'function' && geoObj) showToast('🧭 Cap sur ' + geoObj.nom);
        }

        // Ouverture automatique du média à la validation — une seule fois.
        function verriereOuvrirSurMedia(grappeId, etapeIdx) {
            ouvrirVerriere(grappeId, etapeIdx);
        }

        let fresqueState = {
            grappeId: null,
            currentIdx: 0,
            total: 0,
        };

        function openFresqueModal(grappeId, focusEtapeIdx) {
            const grappe = (typeof GRAPPE_QUESTS !== 'undefined') && GRAPPE_QUESTS[grappeId];
            if (!grappe || !grappe.quete?.etapes) return;

            // Déplacer la modale dans #mainApp si nécessaire (pour qu'elle soit au-dessus de V2)
            const modal = document.getElementById('fresqueModal');
            const mainApp = document.getElementById('mainApp');
            if (modal && mainApp && modal.parentElement !== mainApp) {
                mainApp.appendChild(modal);
            }

            const etapes = grappe.quete.etapes;
            fresqueState.grappeId = grappeId;
            fresqueState.total = etapes.length;
            fresqueState.currentIdx = (typeof focusEtapeIdx === 'number') ? focusEtapeIdx : 0;

            // Header
            const color = (typeof V2_GRAPPE_COLORS !== 'undefined' && V2_GRAPPE_COLORS[grappeId]) || '#d9a441';
            document.getElementById('fresqueEyebrow').textContent = TF('Fresque · %1', T(grappe.title).toUpperCase());
            document.getElementById('fresqueTitle').textContent = grappe.quete.titre || grappe.title;
            const completed = etapes.filter(et => grappeQuestState[grappeId]?.[et.id] === 'completed').length;
            document.getElementById('fresqueProgress').textContent = `${completed} / ${etapes.length}`;

            // Construire les slides
            const track = document.getElementById('fresqueTrack');
            track.innerHTML = '';
            etapes.forEach((etape, idx) => {
                const status = grappeQuestState[grappeId]?.[etape.id];
                const isCompleted = (status === 'completed');

                // Emoji par défaut selon contenu narratif (heuristique légère)
                let emoji = '🖼';
                const txt = (etape.titre + ' ' + (etape.indice || '')).toLowerCase();
                if (/livre|savoir|biblio|imprim/.test(txt)) emoji = '📜';
                else if (/voyage|chemin|route|passe/.test(txt)) emoji = '🧭';
                else if (/théâtre|masque|scène/.test(txt)) emoji = '🎭';
                else if (/science|mesure|observ|micro/.test(txt)) emoji = '🔬';
                else if (/lieu|maison|musée|cabinet|palais/.test(txt)) emoji = '🏛';

                const slide = document.createElement('div');
                slide.className = 'fresque-slide';

                const tableau = document.createElement('div');
                tableau.className = 'fresque-tableau' + (isCompleted ? '' : ' veiled');
                // Gradient thématique (P1)
                tableau.style.background = `
                    radial-gradient(ellipse at 30% 25%, ${color}55 0%, transparent 55%),
                    radial-gradient(ellipse at 75% 80%, ${color}33 0%, transparent 50%),
                    linear-gradient(135deg, ${color}40 0%, ${color}10 60%, #08070a 100%)
                `;

                tableau.innerHTML = `
                    <div class="fresque-tableau-num">${idx + 1} / ${etapes.length}</div>
                    <div class="fresque-tableau-emoji">${emoji}</div>
                    <div class="fresque-tableau-lock">
                        🔒
                        <div class="fresque-tableau-lock-text">À découvrir</div>
                    </div>
                    <div class="fresque-tableau-body">
                        <div class="fresque-tableau-title">${etape.titre}</div>
                        <div class="fresque-tableau-text">${etape.indice || ''}</div>
                    </div>
                `;
                slide.appendChild(tableau);
                track.appendChild(slide);
            });

            // Dots
            const dots = document.getElementById('fresqueDots');
            dots.innerHTML = '';
            etapes.forEach((_, idx) => {
                const dot = document.createElement('div');
                dot.className = 'fresque-dot' + (idx === fresqueState.currentIdx ? ' active' : '');
                dot.addEventListener('click', () => fresqueGoTo(idx));
                dots.appendChild(dot);
            });

            // Afficher
            modal.classList.add('show');
            fresqueGoTo(fresqueState.currentIdx);

            // Swipe handler
            fresqueAttachSwipe();
        }

        function closeFresqueModal() {
            document.getElementById('fresqueModal').classList.remove('show');
            // Cas post-validation : la séquence avait été suppressée le temps de regarder la fresque.
            // Lot 3 (A6) : fin de la suspension, puis la reprise normale — nouvelles
            // cartes D'ABORD, puis lumens (seuls les lumens étaient relancés ici).
            window._v2SuppressLumenSequence = false;
            // Cas normal : fresque fermée hors post-validation. Si des lumens sont en attente
            // (gagnés pendant la consultation), on les lance au retour à l'Explorium.
            if (typeof v2OnReturnToExplorium === 'function') v2OnReturnToExplorium();
        }

        function fresqueGoTo(idx) {
            if (idx < 0) idx = 0;
            if (idx >= fresqueState.total) idx = fresqueState.total - 1;
            fresqueState.currentIdx = idx;
            const track = document.getElementById('fresqueTrack');
            track.style.transform = `translateX(-${idx * 100}%)`;
            // Maj dots
            document.querySelectorAll('.fresque-dot').forEach((d, i) => {
                d.classList.toggle('active', i === idx);
            });
            // Maj counter
            document.getElementById('fresqueCounter').textContent = `${idx + 1} / ${fresqueState.total}`;
            // Boutons
            document.getElementById('fresquePrevBtn').disabled = (idx === 0);
            document.getElementById('fresqueNextBtn').disabled = (idx === fresqueState.total - 1);
        }
        function fresquePrev() { fresqueGoTo(fresqueState.currentIdx - 1); }
        function fresqueNext() { fresqueGoTo(fresqueState.currentIdx + 1); }

        let _fresqueSwipeAttached = false;
        function fresqueAttachSwipe() {
            if (_fresqueSwipeAttached) return;
            _fresqueSwipeAttached = true;
            const viewport = document.getElementById('fresqueViewport');
            let startX = 0, startT = 0, dragging = false;
            viewport.addEventListener('pointerdown', (e) => {
                dragging = true;
                startX = e.clientX;
                startT = Date.now();
                try { viewport.setPointerCapture(e.pointerId); } catch(_) {}
            });
            viewport.addEventListener('pointerup', (e) => {
                if (!dragging) return;
                dragging = false;
                const dx = e.clientX - startX;
                const dt = Date.now() - startT;
                // Swipe détecté : déplacement > 50px et durée < 600ms
                if (Math.abs(dx) > 50 && dt < 600) {
                    if (dx < 0) fresqueNext();
                    else fresquePrev();
                }
            });
            viewport.addEventListener('pointercancel', () => { dragging = false; });
        }


    