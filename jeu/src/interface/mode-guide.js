        // ════════════════════════════════════════════════════════════════
        // MODE GUIDÉ — ASSOMBRISSEMENT SÉLECTIF (générique, réutilisable)
        // ════════════════════════════════════════════════════════════════
        // guideFocus(cibles, opts)
        //   cibles : sélecteur CSS, tableau de sélecteurs, ou fonction qui en
        //            renvoie (réévaluée à chaque recalage : utile quand la cible
        //            dépend de l'écran ouvert, cf. _tuto10Cibles). Tous les
        //            éléments correspondants restent CLAIRS et CLIQUABLES, et
        //            pulsent (classe .ui-pulse, via uiPulser).
        //   opts.visibles : sélecteurs (ou fonction) laissés clairs mais NON
        //            cliquables — le contexte autour de la cible (ex. l'interface
        //            de niveau autour du bouton « Donner de la poussière »).
        //   opts.pulse : sélecteurs (ou fonction) à faire pulser à la place des
        //            cibles ; false = aucune pulsation.
        //   opts.opacite : opacité du voile (défaut 0.72).
        // Tout le reste est assombri et ne reçoit plus aucun toucher. Un seul
        // mode guidé à la fois : un nouvel appel remplace le précédent.
        // guideFocusFin()   : retire le voile, le bloqueur et les pulsations posées.
        //
        // Mécanique : deux calques fixes au-dessus des écrans (z-index 9050,
        // sous le visual novel à 9100, qui garde donc la main). Le voile est
        // découpé (clip-path evenodd) autour des cibles et des visibles ; le
        // bloqueur, autour des seules cibles. clip-path découpe aussi la zone
        // sensible au toucher : un tap dans un trou atteint l'élément du
        // dessous, sans relais de clic. Recalage à chaque image (animations,
        // ouverture d'écran, défilement, rotation). Le trou d'un élément qui
        // pulse épouse son contour exact ; aucun trou tant qu'une bulle de
        // dialogue est ouverte (body.vn-ouvert).
        // Filet : si aucune cible n'est visible (écran fermé entre-temps, cible
        // pas encore rendue), les deux calques s'effacent — jamais d'écran
        // bloqué sans issue.
        let _gf = null;   // { cibles, visibles, pulse, opacite, pulses: Set, timer }
        const _GF_MARGE = 6;   // marge autour de chaque trou (px)

        function _gfListe(v) {
            if (typeof v === 'function') { try { v = v(); } catch (e) { return []; } }
            if (!v) return [];
            return (Array.isArray(v) ? v : [v]).filter(Boolean);
        }
        function _gfElements(sels) {
            const out = [];
            // Sélecteur CSS, ou élément déjà résolu (cf. _tutoPremiereEntree).
            sels.forEach(s => {
                if (s && s.nodeType === 1) { out.push(s); return; }
                try { document.querySelectorAll(s).forEach(el => out.push(el)); } catch (e) {}
            });
            return out;
        }
        // Rectangle à l'écran d'un élément réellement affiché, sinon null.
        function _gfRect(el) {
            if (!el || !el.getBoundingClientRect) return null;
            const r = el.getBoundingClientRect();
            if (r.width < 2 || r.height < 2) return null;
            if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return null;
            const cs = getComputedStyle(el);
            if (cs.visibility === 'hidden' || cs.display === 'none') return null;
            // Une cible qui pulse elle-même (propriété `scale` animée) : le trou
            // est calculé sur sa taille de repos agrandie de l'amplitude maximale
            // de la pulsation, et reste fixe. Sinon, recalé toutes les 150 ms, le
            // rectangle clair pulsait avec elle autour de l'élément.
            const sc = parseFloat(cs.scale);
            if (el.classList.contains('ui-pulse') || el.classList.contains('ob-guide-pulse') || (sc > 0 && sc !== 1)) {
                const amp = el.classList.contains('ui-pulse') || el.classList.contains('ob-guide-pulse')
                    ? (parseFloat(cs.getPropertyValue('--ob-pulse-scale')) || 1.14) : 1;
                const k = amp / ((sc > 0) ? sc : 1);
                const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
                const w2 = r.width * k / 2, h2 = r.height * k / 2;
                return { left: cx - w2, top: cy - h2, right: cx + w2, bottom: cy + h2, width: w2 * 2, height: h2 * 2 };
            }
            return r;
        }
        // Les trous qui se touchent sont fusionnés : en evenodd, deux trous qui
        // se chevauchent rebouchent leur intersection (bouton dans son panneau).
        // Zone visible logée dans un panneau arrondi qui la rogne (colonne blanche
        // de la fiche, David 24/10) : le trou, marge comprise, ne déborde pas du
        // panneau et prend son arrondi ; sinon il découvrait le décor autour.
        function _gfBorne(el, r) {
            for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
                const c = getComputedStyle(n);
                const rad = parseFloat(c.borderTopLeftRadius) || 0;
                if (c.overflow === 'visible' || !rad) continue;
                const a = n.getBoundingClientRect(), bord = parseFloat(c.borderTopWidth) || 0;
                return { left: Math.max(r.left - _GF_MARGE, a.left + bord), top: Math.max(r.top - _GF_MARGE, a.top + bord),
                         right: Math.min(r.right + _GF_MARGE, a.right - bord), bottom: Math.min(r.bottom + _GF_MARGE, a.bottom - bord),
                         m: 0, k: Math.max(0, rad - bord) };
            }
            return r;
        }
        function _gfFusion(rects) {
            // m et k (cf. _gfBorne) ne survivent pas à une fusion.
            const rs = rects.map(r => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, m: r.m, k: r.k }));
            const m = 2 * _GF_MARGE;
            for (let fus = true; fus; ) {
                fus = false;
                for (let i = 0; i < rs.length && !fus; i++) {
                    for (let j = i + 1; j < rs.length; j++) {
                        const a = rs[i], b = rs[j];
                        // Un trou contenu dans un autre (bouton dans la colonne de la
                        // fiche) disparaît dans celui-ci, qui garde son bornage (m, k) :
                        // fusionnés, le trou débordait à nouveau du panneau arrondi.
                        const dans = (p, q) => p.left >= q.left && p.right <= q.right && p.top >= q.top && p.bottom <= q.bottom;
                        if (dans(b, a)) { rs.splice(j, 1); fus = true; break; }
                        if (dans(a, b)) { rs.splice(i, 1); fus = true; break; }
                        if (a.left < b.right + m && b.left < a.right + m && a.top < b.bottom + m && b.top < a.bottom + m) {
                            rs[i] = { left: Math.min(a.left, b.left), top: Math.min(a.top, b.top),
                                      right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom) };
                            rs.splice(j, 1);
                            fus = true;
                            break;
                        }
                    }
                }
            }
            return rs;
        }
        // Contour réel, à l'écran, d'un élément qui pulse : sa taille de mise en
        // page × l'échelle animée du moment, rotation comprise (post-it du carnet
        // incliné), agrandi de `m` px pour la lueur de la pulsation. Le trou du
        // voile épouse ainsi l'élément lui-même et pulse avec lui : on voit
        // l'icône pulser, pas une zone rectangulaire claire autour d'elle.
        // Repli sur le rectangle englobant si un ancêtre transformé fausse le calcul.
        // Marge minimale : plus large, elle découvre le décor autour de l'élément
        // (le papier du carnet) et redessine une « zone » claire.
        const _GF_MARGE_PULSE = 2;
        // Une pastille de notification déborde du coin de son bouton (journal de
        // quête) : le trou épouse le bouton (marge minimale) et s'étend seulement
        // à la pastille (David, 24/10) — contour de l'union bouton + disque de la
        // pastille, relevé rayon par rayon depuis le centre du bouton. L'ancienne
        // marge de 9 px tout autour dessinait un carré clair trop grand.
        function _gfAvecPastille(el, q, pts) {
            const p = el.querySelector && el.querySelector('.hud-qj-count, .vault-notif-dot');
            if (!p || getComputedStyle(p).display === 'none') return pts;
            const b = p.getBoundingClientRect();
            if (b.width < 2) return pts;
            const bx = (b.left + b.right) / 2, by = (b.top + b.bottom) / 2, br = Math.max(b.width, b.height) / 2 + 2;
            const out = [];
            for (let i = 0; i < 96; i++) {
                const a = i * Math.PI * 2 / 96, dx = Math.cos(a), dy = Math.sin(a);
                // Bord du polygone du bouton le long du rayon
                let rP = 0;
                for (let k = 0; k < pts.length; k++) {
                    const [x1, y1] = pts[k], [x2, y2] = pts[(k + 1) % pts.length];
                    const ex = x2 - x1, ey = y2 - y1, den = dx * ey - dy * ex;
                    if (Math.abs(den) < 1e-9) continue;
                    const t = ((x1 - q.cx) * ey - (y1 - q.cy) * ex) / den;
                    const s = ((x1 - q.cx) * dy - (y1 - q.cy) * dx) / den;
                    if (t > 0 && s >= 0 && s <= 1) rP = Math.max(rP, t);
                }
                // Sortie du disque de la pastille le long du même rayon
                const ox = q.cx - bx, oy = q.cy - by, B = dx * ox + dy * oy, D = B * B - (ox * ox + oy * oy - br * br);
                const rC = D >= 0 ? -B + Math.sqrt(D) : 0;
                const r = Math.max(rP, rC);
                out.push([q.cx + r * dx, q.cy + r * dy]);
            }
            return out;
        }
        // Forme visible d'un élément qui pulse : lui-même s'il a un fond ou une
        // bordure ; sinon (bouton-icône sur fond transparent, ex. bouton de la
        // mappe du carnet) son icône — sans quoi le trou découvrirait un carré
        // de décor autour de l'icône. C'est toujours le bouton entier qui pulse.
        function _gfForme(el) {
            const cs = getComputedStyle(el);
            // Un bouton à coins arrondis garde sa forme entière (celle qu'il prend
            // au survol : retour mappe, retour Collection, barre du bas).
            const fond = (cs.backgroundImage && cs.backgroundImage !== 'none')
                || !/^(transparent|rgba\([^)]*,\s*0\))$/.test(cs.backgroundColor.trim())
                || parseFloat(cs.borderTopWidth) > 0
                || parseFloat(cs.borderTopLeftRadius) > 0;
            return fond ? el : (el.querySelector('svg, img') || el);
        }
        // Contour à l'écran : { cx, cy, w, h, ang, rad } — centre, taille et
        // angle réels (échelle et rotation de l'élément ET de ses ancêtres :
        // l'icône grossit avec le bouton qui pulse), rayon des coins arrondis.
        function _gfQuad(el) {
            if (!el || !el.getBoundingClientRect) return null;
            const r = el.getBoundingClientRect();
            if (r.width < 2 || r.height < 2) return null;
            if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return null;
            const cs = getComputedStyle(el);
            if (cs.visibility === 'hidden' || cs.display === 'none') return null;
            const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
            const w0 = el.offsetWidth || el.clientWidth || 0, h0 = el.offsetHeight || el.clientHeight || 0;
            let ang = 0, kx = 1, ky = 1;
            for (let n = el; n && n !== document.body && n.nodeType === 1; n = n.parentElement) {
                const c = n === el ? cs : getComputedStyle(n);
                if (c.transform && c.transform !== 'none') {
                    try {
                        const t = new DOMMatrixReadOnly(c.transform);
                        ang += Math.atan2(t.b, t.a); kx *= Math.hypot(t.a, t.b); ky *= Math.hypot(t.c, t.d);
                    } catch (e) {}
                }
                const rot = parseFloat(c.rotate); if (rot) ang += rot * Math.PI / 180;
                const sc = parseFloat(c.scale); if (sc > 0) { kx *= sc; ky *= sc; }
            }
            let w = w0 * kx, h = h0 * ky;
            const co = Math.cos(ang), si = Math.sin(ang);
            // Contrôle : l'englobant du contour calculé doit retomber sur celui du navigateur.
            const bw = Math.abs(w * co) + Math.abs(h * si), bh = Math.abs(w * si) + Math.abs(h * co);
            if (!w || !h || Math.abs(bw - r.width) > r.width * 0.15 || Math.abs(bh - r.height) > r.height * 0.15) {
                w = r.width; h = r.height; ang = 0;
            }
            // Coins : rayon CSS de l'élément (px ou %), à l'échelle ; icône sans rayon : léger arrondi.
            const br = cs.borderTopLeftRadius || '0';
            let rad = br.indexOf('%') >= 0 ? parseFloat(br) / 100 * Math.min(w, h) : (parseFloat(br) || 0) * Math.min(kx, ky);
            if (!rad && /^(svg|img)$/i.test(el.tagName)) rad = Math.min(w, h) * 0.22;
            rad = Math.min(rad, w / 2, h / 2);
            return { cx, cy, w, h, ang, rad };
        }
        // Polygone d'un contour (coins arrondis approchés), agrandi de m px.
        function _gfPolygone(q, m) {
            const hw = q.w / 2 + m, hh = q.h / 2 + m, rr = Math.min(q.rad + m, hw, hh);
            const pts = [];
            [[hw - rr, -hh + rr, -90], [hw - rr, hh - rr, 0], [-hw + rr, hh - rr, 90], [-hw + rr, -hh + rr, 180]]
                .forEach(([x0, y0, a0]) => {
                    for (let i = 0; i <= 6; i++) {
                        const a = (a0 + i * 15) * Math.PI / 180;
                        pts.push([x0 + rr * Math.cos(a), y0 + rr * Math.sin(a)]);
                    }
                });
            const co = Math.cos(q.ang), si = Math.sin(q.ang);
            return pts.map(([x, y]) => [q.cx + x * co - y * si, q.cy + x * si + y * co]);
        }
        // Lueur de la pulsation, dessinée AU-DESSUS du voile : sans elle, le
        // trou couperait net le halo violet de l'élément. Une lueur par élément
        // isolé, calée chaque image sur son contour, en phase avec sa pulsation.
        const _gfHalos = new Map();   // élément qui pulse → div de lueur
        function _gfHalosMaj(items) {
            let calque = document.getElementById('guideHalos');
            if (!calque) {
                calque = document.createElement('div');
                calque.id = 'guideHalos';
                calque.setAttribute('aria-hidden', 'true');
                document.body.appendChild(calque);
            }
            const vus = new Set();
            items.forEach(({ el, q }) => {
                vus.add(el);
                let h = _gfHalos.get(el);
                if (!h) {
                    h = document.createElement('div');
                    h.className = 'guide-halo';
                    calque.appendChild(h);
                    _gfHalos.set(el, h);
                    // En phase avec la pulsation de l'élément (même durée).
                    try {
                        const ae = el.getAnimations().find(a => a.animationName === 'obGuidePulse');
                        const ah = h.getAnimations()[0];
                        if (ae && ah) ah.currentTime = ae.currentTime;
                    } catch (e) {}
                }
                h.style.left = (q.cx - q.w / 2) + 'px';
                h.style.top = (q.cy - q.h / 2) + 'px';
                h.style.width = q.w + 'px';
                h.style.height = q.h + 'px';
                h.style.borderRadius = q.rad + 'px';
                h.style.transform = 'rotate(' + q.ang + 'rad)';
            });
            _gfHalos.forEach((h, el) => { if (!vus.has(el)) { h.remove(); _gfHalos.delete(el); } });
        }
        // Tout l'écran, moins un rectangle par trou et un polygone par contour
        // d'élément qui pulse (règle evenodd).
        // masques : éléments ré-assombris À L'INTÉRIEUR d'une zone claire (en
        // evenodd, un second contour dans un trou rebouche le voile).
        function _gfDecoupe(rects, polys, masques) {
            const W = window.innerWidth, H = window.innerHeight, f = n => n.toFixed(1);
            let d = 'M0 0H' + W + 'V' + H + 'H0Z';
            const tous = rects.map(r => ({ r, m: r.m ?? _GF_MARGE, kMax: r.k ?? 12 })).concat((masques || []).map(r => ({ r, m: 2, kMax: 12 })));
            tous.forEach(({ r, m, kMax }) => {
                const x1 = Math.max(0, r.left - m), y1 = Math.max(0, r.top - m);
                const x2 = Math.min(W, r.right + m), y2 = Math.min(H, r.bottom + m);
                // Coins arrondis (12 px, comme les panneaux et boutons) : un trou à
                // angles droits tranchait sur l'interface (retour de David, 16/10).
                const k = Math.max(0, Math.min(kMax, (x2 - x1) / 2, (y2 - y1) / 2));
                d += 'M' + f(x1 + k) + ' ' + f(y1) + 'H' + f(x2 - k)
                   + 'A' + k + ' ' + k + ' 0 0 1 ' + f(x2) + ' ' + f(y1 + k) + 'V' + f(y2 - k)
                   + 'A' + k + ' ' + k + ' 0 0 1 ' + f(x2 - k) + ' ' + f(y2) + 'H' + f(x1 + k)
                   + 'A' + k + ' ' + k + ' 0 0 1 ' + f(x1) + ' ' + f(y2 - k) + 'V' + f(y1 + k)
                   + 'A' + k + ' ' + k + ' 0 0 1 ' + f(x1 + k) + ' ' + f(y1) + 'Z';
            });
            (polys || []).forEach(p => {
                d += 'M' + p.map(q => f(q[0]) + ' ' + f(q[1])).join('L') + 'Z';
            });
            return "path(evenodd, '" + d + "')";
        }
        function _gfCalque(id) {
            let el = document.getElementById(id);
            if (!el) {
                el = document.createElement('div');
                el.id = id;
                el.className = 'guide-calque';
                el.setAttribute('aria-hidden', 'true');
                document.body.appendChild(el);
            }
            return el;
        }
        function _gfRecaler() {
            if (!_gf) return;
            const voile = _gfCalque('guideVoile'), bloq = _gfCalque('guideBloqueur');
            const cibles = _gfElements(_gfListe(_gf.cibles));
            const aPulser = _gf.pulse === false ? [] : _gfElements(_gfListe(_gf.pulse || _gf.cibles));
            // Cibles changées (guidage écran par écran, section 10) : l'ancienne
            // cible cesse de pulser.
            _gf.pulses.forEach(el => {
                if (aPulser.indexOf(el) < 0) { uiArreterPulse(el); _gf.pulses.delete(el); }
            });
            aPulser.forEach(el => {
                if (_gf.pulses.has(el) && _uiPulseVisuel(el).classList.contains('ui-pulse')) return;
                _gf.pulses.add(el);
                uiPulser(el, { garder: true });
            });
            const rc = cibles.map(_gfRect).filter(Boolean);
            // opts.toutBloquer (19/10) : sans cible, bloquer quand même tout l'écran.
            if (!rc.length && _gf.toutBloquer) {
                voile.style.background = 'rgba(4,2,14,' + _gf.opacite + ')';
                voile.style.display = 'block'; bloq.style.display = 'block';
                voile.style.clipPath = 'none'; bloq.style.clipPath = 'none';
                _gfHalosMaj([]);
                return;
            }
            if (!rc.length) { voile.style.display = 'none'; bloq.style.display = 'none'; return; }
            voile.style.background = 'rgba(4,2,14,' + _gf.opacite + ')';
            voile.style.display = 'block';
            bloq.style.display  = 'block';
            // Bulle de dialogue ouverte : tout l'écran reste grisé, sans aucun
            // trou ; la cible ne s'éclaire (et ne pulse) qu'après les répliques.
            if (document.body.classList.contains('vn-ouvert')) {
                voile.style.clipPath = 'none';
                bloq.style.clipPath  = 'none';
                _gfHalosMaj([]);
                return;
            }
            // Trous du voile : le contour exact de chaque élément qui pulse ; un
            // rectangle pour les cibles qui ne contiennent aucun élément pulsant
            // et pour les interfaces simplement laissées visibles.
            const visuels = [..._gf.pulses].map(_uiPulseVisuel);
            const rcSansPulse = cibles.filter(el => !visuels.some(v => el === v || el.contains(v)))
                .map(_gfRect).filter(Boolean);
            const rv = _gfElements(_gfListe(_gf.visibles)).map(el => { const r = _gfRect(el); return r && _gfBorne(el, r); }).filter(Boolean);
            const rects = rcSansPulse.concat(rv);
            // Un élément qui pulse DANS une interface laissée visible (bouton de
            // dose dans le panneau de la fiche) n'a pas de trou propre : la zone
            // visible le découvre déjà, et en evenodd un second trou y reboucherait
            // l'intersection. Seuls les éléments isolés ont un trou à leur contour.
            const dans = (v) => { const b = v.getBoundingClientRect();
                return rects.some(r => b.left < r.right && r.left < b.right && b.top < r.bottom && r.top < b.bottom); };
            const isoles = visuels.filter(v => !dans(v))
                .map(el => ({ el, q: _gfQuad(_gfForme(el)) })).filter(o => o.q);
            const polys = isoles.map(o => _gfAvecPastille(o.el, o.q, _gfPolygone(o.q, _GF_MARGE_PULSE)));
            const masques = _gfElements(_gfListe(_gf.masques)).map(_gfRect).filter(Boolean);
            voile.style.clipPath = _gfDecoupe(_gfFusion(rects), polys, masques);
            _gfHalosMaj(isoles);
            bloq.style.clipPath  = _gfDecoupe(_gfFusion(rc));
        }
        function guideFocus(cibles, opts) {
            opts = opts || {};
            guideFocusFin();
            _gf = {
                cibles: cibles,
                visibles: opts.visibles || null,
                masques: opts.masques || null,
                pulse: opts.pulse === undefined ? null : opts.pulse,
                opacite: (typeof opts.opacite === 'number') ? opts.opacite : 0.72,
                toutBloquer: !!opts.toutBloquer,
                pulses: new Set(),
                timer: null,
            };
            // Recalage à chaque image : le trou du voile suit la pulsation de
            // l'élément sans décalage (cf. _gfQuad).
            const g = _gf;
            const boucle = () => { if (_gf !== g) return; _gfRecaler(); g.timer = requestAnimationFrame(boucle); };
            boucle();
        }
        function guideFocusFin() {
            if (!_gf) return;
            cancelAnimationFrame(_gf.timer);
            _gfHalosMaj([]);
            _gf.pulses.forEach(el => uiArreterPulse(el));
            _gf = null;
            ['guideVoile', 'guideBloqueur'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = 'none';
            });
        }
        window.addEventListener('resize', () => { if (_gf) _gfRecaler(); });

