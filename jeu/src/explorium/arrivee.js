        // ═══════════════════════════════════════════════════════════
        // ARRIVÉE DANS L'EXPLORIUM — test Bellecour, section 17
        // À sa 5e carte, le joueur est « happé » dans l'Explorium. D'après
        // l'artefact « collecte → Explorium » (UI et VFX ; le rôle des orbes
        // n'y est pas repris) : la poussière mémorielle tourbillonne, se
        // referme sur un point et éclate, et l'Explorium tel qu'il est en jeu
        // apparaît dans le noir. La voix mémorielle parle ; pendant ses
        // répliques, cartes possédées et lumens s'allument un à un, les liens
        // se tissent, les médias émergent. À la dernière réplique, la poussière
        // se referme et rend le joueur à la mappe : onDone est appelé à la
        // fermeture de l'Explorium (la section 18 appartient à l'appelant).
        // Fourni pour le lot des sections 12-18 : jouerArriveeExplorium(onDone).
        // ═══════════════════════════════════════════════════════════

        // Locutrice du visual novel de l'arrivée.
        // TODO : nom affiché à confirmer — le document de dialogues ne le donne pas.
        VN_SPEAKERS['Voix mémorielle'] = {
            img: './main/img/visual%20novel/Voix_memorielle/voix_memorielle.webp', full: true,
            color: '#c4b5fd', bg: 'rgba(124,58,237,0.18)', border: 'rgba(167,139,250,0.55)',
        };

        // Répliques de la section 17, mot pour mot. « XXXX » = Clara, nommée
        // « la jeune fille » si elle ne s'est pas encore présentée.
        // Répliques à mots-clés (VN_MOTS_CLES, couleur) : clés de traduction.
        const _ARR_HTML = {
            ou:      'Tu te demandes sans doute où tu es ? L\'' + vnMot('explorium', 'Explorium') + '.',
            sache:   'Sache que les ' + vnMot('nebuleuse', 'nébuleuses') + ' que tu as cristallisées existent pour elles-même, mais qu’elles sont irrémédiablement attirées par d’autres pour faire sens de ce qu’elles sont. Ceci explique que tu aies été happé ici.',
            reunir:  'Plus tu réuniras les ' + vnMot('nebuleuse', 'nébuleuses') + ', plus tu leur rendras leur mémoire, plus tu comprendras tout ce qui se joue ici.',
        };
        function _arrLignesVoix() {
            const v = 'Voix mémorielle';
            const clara = nomClara() === 'Clara' ? 'Clara' : T('la jeune fille');
            return {
                premiere: [
                    { speaker: v, line: 'Les cartes commencent à prendre leur place. Félicitations.' },
                ],
                // {Les cartes apparaissent, une à une…} : entre la 1re et la 2e réplique.
                suite: [
                    { speaker: v, html: _ARR_HTML.ou },
                    { speaker: v, line: 'Mmh. Tu ne sembles pas comme les autres, je ressens que tu ne comprends pas ce dont je te parle.' },
                    { speaker: v, html: _ARR_HTML.sache },
                    { speaker: v, line: 'L’Organisation a permis de circonscrire cette mémoire collective de façon plus “palpable” pour les gens comme… Toi.' },
                    { speaker: v, html: _ARR_HTML.reunir },
                    // Nom injecté : la ligne arrive déjà traduite, T() ne la retouche pas.
                    { speaker: v, line: TF('Je sens ta concentration se perdre, je te laisse rejoindre %1 dans le monde réel.', clara) },
                ],
            };
        }

        // Jalons de la séquence d'ouverture (ms) : spirale, effondrement, éclosion.
        const _ARR = { SPIRALE: 1500, EFFONDRE: 2000, ECLOT: 3200, SORTIE: 1300, FIN: 1900 };
        const _arrClamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
        const _arrIn2   = p => p * p;
        const _arrIn3   = p => p * p * p;
        const _arrOut3  = p => 1 - Math.pow(1 - p, 3);
        const _arrBack  = p => { const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };

        let _arr = null;   // état de la séquence en cours (null hors séquence)

        function jouerArriveeExplorium(onDone) {
            const fini = () => {
                if (typeof onDone !== 'function') return;
                try { onDone(); } catch (e) { console.warn('[Explorium] arrivée : onDone a échoué', e); }
            };
            if (_arr) { console.warn('[Explorium] arrivée déjà en cours'); return; }
            const ecran = document.getElementById('voutV2Screen');
            if (!ecran || typeof openVoutV2 !== 'function') { fini(); return; }
            if (typeof journalLog === 'function') { try { journalLog('tuto_step', { section: 17, tuto: TUTO_VERSION }); } catch (e) {} }

            // Couche d'effets : fond de nuit + canevas de poussière, au-dessus de l'Explorium
            const couche = document.createElement('div');
            couche.className = 'expl-arr-couche';
            const cv = document.createElement('canvas');
            couche.appendChild(cv);
            ecran.appendChild(couche);
            ecran.classList.add('expl-arr-actif', 'expl-arr-ui-cache');

            _arr = {
                ecran, couche, cv, ctx: cv.getContext('2d'), W: 0, H: 0,
                t0: performance.now(), dernier: 0, raf: 0, timers: [],
                grains: [], eclats: [], items: [], cibles: false,
                pret: false, vnLance: false, revelation: false, voileSale: true,
                sortie: 0, ferme: false, fini,
                reduit: !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches),
            };
            if (_arr.reduit) _arr.t0 -= _ARR.EFFONDRE;   // mouvement réduit : pas de tourbillon

            // L'Explorium tel qu'il est en jeu, derrière la nuit. La séquence
            // cinématique des lumens en attente est suspendue (ils s'allument
            // ici avec les cartes), et le toast « nouveau média » se tait.
            const suspendu = window._v2SuppressLumenSequence;
            window._v2SuppressLumenSequence = true;
            _v2NouveauxAnnonces = Infinity;   // recalé par v2AnnoncerNouveauxMedias à l'ouverture
            if (typeof _hideAllNearbyConsoles === 'function') _hideAllNearbyConsoles('explorium');
            try { openVoutV2(); } catch (e) { console.warn('[Explorium] arrivée : ouverture', e); }

            // Écran affiché (même tâche, rien n'a encore été peint) : on mesure
            const r = ecran.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            _arr.W = r.width; _arr.H = r.height;
            cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
            _arr.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            _arrSemer();
            const debut = performance.now();
            (function attendre() {
                if (!_arr) return;
                const rendu = (document.getElementById('v2NodesLayer')?.childElementCount || 0) > 0;
                if (!rendu && performance.now() - debut < 4000) { requestAnimationFrame(attendre); return; }
                window._v2SuppressLumenSequence = suspendu;
                _arrPreparer();
            })();
            _arr.raf = requestAnimationFrame(_arrBoucle);
        }

        // Poussière du monde : semée sur tout l'écran, elle convergera en spirale.
        function _arrSemer() {
            const a = _arr;
            const n = a.reduit ? 0 : (a.W * a.H > 500000 ? 900 : 650);
            const vx = a.W / 2, vy = a.H * 0.42;
            a.grains = [];
            for (let i = 0; i < n; i++) {
                const x = Math.random() * a.W, y = Math.random() * a.H;
                a.grains.push({
                    r0: Math.hypot(x - vx, y - vy), ang: Math.atan2(y - vy, x - vx),
                    taille: 0.6 + Math.random() * 1.5, or: Math.random() < 0.18,   // 18 % de lumens dorés
                    eclat: 0.45 + Math.random() * 0.55, wob: Math.random() * 6.283,
                    spin: 0.85 + Math.random() * 0.5, delai: Math.random() * 0.45,
                    sx: x, sy: y, tx: x, ty: y,
                });
            }
            a.cibles = false;
        }

        // Une fois l'Explorium rendu : lumens en attente posés, caméra cadrée,
        // liste de ce qui s'allumera un à un, nœuds et médias enveloppés.
        function _arrPreparer() {
            const a = _arr;
            if (typeof v2PendingLumens !== 'undefined' && v2PendingLumens.length) {
                v2PlacedLumens.push(...v2PendingLumens.splice(0));
            }
            v2RevelerToutesLesCartes();   // l'arrivée révèle elle-même toutes les cartes
            try { saveProgress(); } catch (e) {}
            try { v2RenderAll(); } catch (e) { console.warn('[Explorium] arrivée : rendu', e); }
            const cartes = Object.entries(V2_POSITIONS).filter(([id]) => !V2_NEW_ACTORS[id] && v2IsOwned(id));
            // Caméra : barycentre de ce que possède le joueur, au-dessus du milieu
            // (le bas de l'écran est pris par le visual novel).
            const pts = cartes.map(([, p]) => p).concat(v2PlacedLumens);
            const stage = document.getElementById('v2Stage');
            if (pts.length && stage) {
                const r = stage.getBoundingClientRect();
                const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
                const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
                v2State.panX = r.width / 2 - cx * V2_MAP_W * v2State.zoom;
                v2State.panY = r.height * 0.38 - cy * V2_MAP_H * v2State.zoom;
                v2ClampPan(); v2ApplyTransform();
            }
            a.items = cartes.map(([id, p]) => ({ type: 'carte', id, x: p.x, y: p.y, rayon: V2_LIGHT_RADIUS, k0: 0 }))
                .concat(v2PlacedLumens.map(l => ({ type: 'lumen', x: l.x, y: l.y, rayon: V2_LUMEN_RADIUS, k0: 0 })));
            // L'attribut transform du <g> porte la position : l'échelle s'anime
            // sur un groupe intérieur, sans la lui reprendre.
            a.ecran.querySelectorAll('#v2NodesLayer > g, #v2MediasLayer > g').forEach(g => {
                const dedans = document.createElementNS(V2_SVG_NS, 'g');
                dedans.setAttribute('class', 'expl-arr-in');
                while (g.firstChild) dedans.appendChild(g.firstChild);
                g.appendChild(dedans);
            });
            a.voileSale = true;
            a.pret = true;
        }

        // Position écran (repère de l'écran Explorium) d'un point de la carte 0..1
        function _arrEcranDe(pt) {
            const st = document.getElementById('v2Stage')?.getBoundingClientRect();
            const er = _arr.ecran.getBoundingClientRect();
            if (!st) return { x: er.width / 2, y: er.height / 2 };
            return { x: st.left - er.left + v2State.panX + pt.x * V2_MAP_W * v2State.zoom,
                     y: st.top - er.top + v2State.panY + pt.y * V2_MAP_H * v2State.zoom };
        }

        // Éclosion : une part des grains vient se poser autour des cartes et des
        // lumens à venir (ils les annoncent), le reste retombe en poussière.
        function _arrCibler() {
            const a = _arr;
            a.cibles = true;
            const pts = a.pret ? a.items.map(_arrEcranDe) : [];
            a.grains.forEach(p => {
                if (pts.length && Math.random() < 0.55) {
                    const c = pts[(Math.random() * pts.length) | 0];
                    const ang = Math.random() * 6.283, rr = 6 + Math.random() * 28;
                    p.tx = c.x + Math.cos(ang) * rr; p.ty = c.y + Math.sin(ang) * rr;
                } else {
                    p.tx = Math.random() * a.W; p.ty = a.H * 0.1 + Math.random() * a.H * 0.9;
                }
            });
        }

        // Gerbe de poussière autour d'un élément qui s'allume
        function _arrEclat(x, y, dore, n) {
            const a = _arr;
            if (!a || a.reduit) return;
            const now = performance.now();
            a.eclats.push({ anneau: true, x, y, t0: now, dore });
            for (let i = 0, nb = n || 34; i < nb; i++) {
                const ang = Math.random() * 6.283, v = 0.03 + Math.random() * 0.11;
                a.eclats.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, t0: now,
                                duree: 700 + Math.random() * 600, dore: dore || Math.random() < 0.3,
                                taille: 0.7 + Math.random() * 1.4 });
            }
        }

        // Voile de l'Explorium pendant la séquence : noir absolu, percé à mesure
        // que cartes et lumens s'allument (même dégradé que v2DrawVeil).
        function _arrDessinerVoile(now) {
            const a = _arr;
            const canvas = document.getElementById('v2VeilCanvas');
            if (!canvas || !V2_MAP_W) return;
            const enCours = a.items.some(it => it.k0 && now - it.k0 < 1100);
            if (!enCours && !a.voileSale) return;
            a.voileSale = enCours;
            const ctx = canvas.getContext('2d');
            ctx.globalCompositeOperation = 'source-over';
            ctx.clearRect(0, 0, V2_MAP_W, V2_MAP_H);
            ctx.fillStyle = 'rgba(2, 1, 4, 1)';
            ctx.fillRect(0, 0, V2_MAP_W, V2_MAP_H);
            ctx.globalCompositeOperation = 'destination-out';
            a.items.forEach(it => {
                if (!it.k0) return;
                const k = _arrOut3(_arrClamp((now - it.k0) / 1100));
                const cx = it.x * V2_MAP_W, cy = it.y * V2_MAP_H;
                const r = it.rayon * V2_MAP_W * 1.3 * k;
                if (r < 1) return;
                const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
                grad.addColorStop(0,    'rgba(0,0,0,1)');
                grad.addColorStop(0.55, 'rgba(0,0,0,0.95)');
                grad.addColorStop(0.85, 'rgba(0,0,0,0.35)');
                grad.addColorStop(1,    'rgba(0,0,0,0)');
                ctx.fillStyle = grad;
                ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
            });
            ctx.globalCompositeOperation = 'source-over';
        }

        function _arrBoucle(now) {
            const a = _arr;
            if (!a) return;
            const dt = Math.min(now - (a.dernier || now), 48);
            a.dernier = now;
            const t = now - a.t0;
            const s = a.sortie ? now - a.sortie : 0;
            const { ctx, W, H } = a;
            ctx.clearRect(0, 0, W, H);

            // Fond : la nuit du tourbillon s'efface à l'éclosion, revient à la sortie
            let nuit;
            if (a.sortie) nuit = s < _ARR.SORTIE ? _arrClamp(s / 900) : 1 - _arrClamp((s - _ARR.SORTIE) / (_ARR.FIN - _ARR.SORTIE));
            else nuit = 1 - _arrClamp((t - _ARR.EFFONDRE) / 800);
            a.couche.style.backgroundColor = 'rgba(8,6,15,' + nuit.toFixed(3) + ')';
            if (!a.sortie && t > _ARR.EFFONDRE + 500) a.ecran.classList.remove('expl-arr-ui-cache');
            if (a.pret && !a.sortie) _arrDessinerVoile(now);

            // Temps de spirale : la sortie rejoue le tourbillon, resserré
            const ts = a.sortie ? s * (_ARR.EFFONDRE / _ARR.SORTIE) : t;
            const vx = W / 2, vy = H * 0.42;
            ctx.globalCompositeOperation = 'lighter';
            if (!a.sortie && ts >= _ARR.EFFONDRE && !a.cibles) _arrCibler();
            for (const p of a.grains) {
                let x, y, al;
                if (ts < _ARR.EFFONDRE) {
                    // Tourbillon : vitesse angulaire croissante vers le centre
                    const retrait = ts < _ARR.SPIRALE
                        ? 1 - 0.58 * _arrIn2(ts / _ARR.SPIRALE)
                        : 0.42 * (1 - _arrIn3(_arrClamp((ts - _ARR.SPIRALE) / (_ARR.EFFONDRE - _ARR.SPIRALE))));
                    const rad = p.r0 * retrait;
                    const interieur = 1 - _arrClamp(rad / (Math.max(W, H) * 0.55));
                    p.ang += (0.0011 + 0.0042 * interieur * interieur) * p.spin * dt * (a.sortie ? _ARR.EFFONDRE / _ARR.SORTIE : 1);
                    x = vx + Math.cos(p.ang) * rad;
                    y = vy + Math.sin(p.ang) * rad * 0.92;
                    al = _arrClamp(ts / 450 - p.delai);
                    p.sx = x; p.sy = y;
                } else if (a.sortie) {
                    continue;   // la sortie s'achève sur l'effondrement
                } else {
                    // Éclosion : chaque grain rejoint sa place, puis s'éteint doucement
                    const q = _arrClamp(((t - _ARR.EFFONDRE) / (_ARR.ECLOT - _ARR.EFFONDRE) - p.delai) / (1 - p.delai));
                    const e = _arrBack(q);
                    const repos = _arrClamp((t - _ARR.ECLOT) / 1600);
                    x = p.sx + (p.tx - p.sx) * e + Math.sin(p.wob + t * 0.0012) * 1.4 * repos;
                    y = p.sy + (p.ty - p.sy) * e + Math.cos(p.wob + t * 0.0011) * 1.4 * repos;
                    al = 1 - repos;
                    if (al <= 0) continue;
                }
                const b = p.eclat * al;
                ctx.fillStyle = p.or ? 'rgba(253,230,138,' + (b * 0.95).toFixed(3) + ')'
                                     : 'rgba(167,139,250,' + (b * 0.8).toFixed(3) + ')';
                ctx.beginPath(); ctx.arc(x, y, p.taille, 0, 6.2832); ctx.fill();
            }
            if (!a.sortie && t > _ARR.ECLOT + 1700) a.grains = [];

            // Halo du vortex
            if (a.grains.length && ts > 420 && ts < _ARR.EFFONDRE + 420) {
                const hp = ts < _ARR.EFFONDRE ? _arrClamp((ts - 420) / (_ARR.EFFONDRE - 420)) : 1 - _arrClamp((ts - _ARR.EFFONDRE) / 420);
                const rr = 120 * (1 - hp * 0.6) + 24;
                const g = ctx.createRadialGradient(vx, vy, 0, vx, vy, rr);
                g.addColorStop(0,    'rgba(196,181,253,' + (0.30 * hp).toFixed(3) + ')');
                g.addColorStop(0.45, 'rgba(139,92,246,' + (0.13 * hp).toFixed(3) + ')');
                g.addColorStop(1,    'rgba(139,92,246,0)');
                ctx.fillStyle = g;
                ctx.beginPath(); ctx.arc(vx, vy, rr, 0, 6.2832); ctx.fill();
            }
            // Éclat de l'effondrement
            const fl = (1 - _arrClamp(Math.abs(ts - _ARR.EFFONDRE) / 230)) * (a.sortie ? 0.6 : 1);
            if (fl > 0 && !a.reduit) {
                const g = ctx.createRadialGradient(vx, vy, 0, vx, vy, Math.max(W, H) * 0.72);
                g.addColorStop(0,    'rgba(255,248,224,' + (0.85 * fl).toFixed(3) + ')');
                g.addColorStop(0.14, 'rgba(253,230,138,' + (0.40 * fl).toFixed(3) + ')');
                g.addColorStop(0.46, 'rgba(167,139,250,' + (0.12 * fl).toFixed(3) + ')');
                g.addColorStop(1,    'rgba(167,139,250,0)');
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, W, H);
            }
            // Gerbes : grains qui s'écartent, anneau qui s'ouvre
            a.eclats = a.eclats.filter(e => {
                const age = now - e.t0;
                if (e.anneau) {
                    const k = _arrClamp(age / 900);
                    if (k >= 1) return false;
                    ctx.strokeStyle = (e.dore ? 'rgba(253,230,138,' : 'rgba(196,181,253,') + (0.6 * (1 - k)).toFixed(3) + ')';
                    ctx.lineWidth = 1.5;
                    ctx.beginPath(); ctx.arc(e.x, e.y, 6 + 46 * _arrOut3(k), 0, 6.2832); ctx.stroke();
                    return true;
                }
                if (age >= e.duree) return false;
                e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= 0.97; e.vy *= 0.97;
                const al = 1 - age / e.duree;
                ctx.fillStyle = (e.dore ? 'rgba(253,230,138,' : 'rgba(167,139,250,') + (0.9 * al).toFixed(3) + ')';
                ctx.beginPath(); ctx.arc(e.x, e.y, e.taille, 0, 6.2832); ctx.fill();
                return true;
            });
            ctx.globalCompositeOperation = 'source-over';

            // La voix prend la parole une fois l'Explorium posé
            if (!a.vnLance && !a.sortie && a.pret && t >= _ARR.ECLOT) { a.vnLance = true; _arrLancerVoix(); }
            // Sortie : l'Explorium se ferme dans la nuit, puis la nuit se lève sur la mappe
            if (a.sortie && !a.ferme && s >= _ARR.SORTIE) {
                a.ferme = true;
                try { closeVoutV2(); } catch (e) {}
                a.ecran.classList.remove('expl-arr-actif', 'expl-arr-ui-cache', 'expl-arr-tout');
            }
            if (a.sortie && s >= _ARR.FIN) { _arrTerminer(); return; }
            a.raf = requestAnimationFrame(_arrBoucle);
        }

        function _arrLancerVoix() {
            const ov = document.getElementById('vnOverlay');
            const lignes = _arrLignesVoix();
            // Fond allégé : l'Explorium reste visible derrière les répliques
            if (ov) ov.classList.add('vn-over-scene');
            vnShow(lignes.premiere, () => {
                _arrReveler();
                if (ov) ov.classList.add('vn-over-scene');
                vnShow(lignes.suite, _arrSortir);
            });
        }

        // Cartes et lumens un à un, puis les liens, puis les médias, puis le reste
        function _arrReveler() {
            const a = _arr;
            if (!a || a.revelation) return;
            a.revelation = true;
            const PAS = 650;
            a.items.forEach((it, i) => a.timers.push(setTimeout(() => _arrAllumer(it), i * PAS)));
            const t = a.items.length * PAS;
            a.timers.push(setTimeout(_arrTisser, t + 150));
            a.timers.push(setTimeout(_arrEmerger, t + 1300));
            a.timers.push(setTimeout(_arrSilhouettes, t + 2300));
        }

        function _arrAllumer(it) {
            const a = _arr;
            if (!a || it.k0) return;
            it.k0 = performance.now();
            a.voileSale = true;
            const p = _arrEcranDe(it);
            _arrEclat(p.x, p.y, it.type === 'lumen');
            if (it.type === 'carte') {
                const g = a.ecran.querySelector('#v2NodesLayer > g[data-card="' + it.id + '"]');
                if (g) g.classList.add('expl-arr-on');
            }
        }

        // Les fils se dessinent de leur média vers la carte, dans l'ordre d'allumage
        function _arrTisser() {
            const a = _arr;
            if (!a) return;
            const ordre = a.items.filter(i => i.type === 'carte').map(i => i.id);
            const rang = p => { const i = ordre.indexOf(p.getAttribute('data-card')); return i < 0 ? 999 : i; };
            [...a.ecran.querySelectorAll('#v2ThreadsLayer > path')]
                .sort((p, q) => rang(p) - rang(q))
                .forEach((p, i) => a.timers.push(setTimeout(() => _arrTisserFil(p), i * 90)));
        }
        function _arrTisserFil(p) {
            let long = 0;
            try { long = p.getTotalLength(); } catch (e) {}
            p.classList.add('expl-arr-on');
            if (!long || typeof p.animate !== 'function') return;
            // Tracé continu le temps du tissage, puis retour au pointillé d'origine
            p.style.strokeDasharray = long + ' ' + long;
            const anim = p.animate([{ strokeDashoffset: long }, { strokeDashoffset: 0 }],
                                   { duration: 900, easing: 'ease-in-out' });
            anim.onfinish = () => { p.style.strokeDasharray = ''; };
        }

        function _arrEmerger() {
            const a = _arr;
            if (!a) return;
            const er = a.ecran.getBoundingClientRect();
            [...a.ecran.querySelectorAll('#v2MediasLayer > g')].forEach((g, i) => a.timers.push(setTimeout(() => {
                g.classList.add('expl-arr-on');
                const r = g.getBoundingClientRect();
                _arrEclat(r.left - er.left + r.width / 2, r.top - er.top + r.height / 2, false, 14);
            }, i * 160)));
        }

        // Cartes non possédées (silhouettes) et éléments du monde : fondu discret
        function _arrSilhouettes() {
            const a = _arr;
            if (!a) return;
            a.ecran.querySelectorAll('#v2NodesLayer > g:not(.expl-arr-on)')
                .forEach(g => g.classList.add('expl-arr-on', 'expl-arr-doux'));
            a.ecran.classList.add('expl-arr-tout');
        }

        // Fin des répliques : tout ce qui restait s'allume, puis la poussière
        // se referme sur l'Explorium et rend le joueur à la mappe.
        function _arrSortir() {
            const a = _arr;
            if (!a) return;
            document.getElementById('vnOverlay')?.classList.remove('vn-over-scene');
            a.timers.forEach(clearTimeout);
            a.timers = [];
            const now = performance.now();
            a.items.forEach(it => { if (!it.k0) it.k0 = now - 2000; });
            a.voileSale = true;
            _arrDessinerVoile(now);
            a.ecran.querySelectorAll('#v2NodesLayer > g, #v2MediasLayer > g, #v2ThreadsLayer > path')
                .forEach(el => el.classList.add('expl-arr-on'));
            a.eclats = [];
            _arrSemer();
            a.sortie = now;
        }

        function _arrTerminer() {
            const a = _arr;
            if (!a) return;
            cancelAnimationFrame(a.raf);
            a.timers.forEach(clearTimeout);
            a.couche.remove();
            a.ecran.classList.remove('expl-arr-actif', 'expl-arr-ui-cache', 'expl-arr-tout');
            _arr = null;
            a.fini();
        }

