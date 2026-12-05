        // ═══════════════════════════════════════════════════════
        // RENDU
        // ═══════════════════════════════════════════════════════

        function v2RenderThreads(allEtapes) {
            const layer = document.getElementById('v2ThreadsLayer');
            layer.innerHTML = '';
            const NODE_R = 21;     // rayon visuel d'un acteur
            const MEDIA_W = 64;    // largeur média
            const MEDIA_H = 46;
            allEtapes.forEach(merged => {
                if (!v2MediaIsVisible(merged)) return;
                const mPos = v2GetMediaPosition(merged);
                const mx = mPos.x * V2_MAP_W, my = mPos.y * V2_MAP_H;
                merged.mergedPrereqs.forEach((req, reqIdx) => {
                    const pos = V2_POSITIONS[req.cardId];
                    if (!pos) return;
                    let ax = pos.x * V2_MAP_W, ay = pos.y * V2_MAP_H;
                    const owned = v2IsOwned(req.cardId);
                    const illuminated = v2NodeIsIlluminated(req.cardId);

                    // Direction du média vers l'acteur
                    const dx = ax - mx, dy = ay - my;
                    const len = Math.hypot(dx, dy) || 1;
                    const ux = dx / len, uy = dy / len;
                    // Raccourcir aux bords : on s'arrête à NODE_R de l'acteur, et au bord du média
                    const mediaEdgeX = mx + ux * (MEDIA_W/2 + 2);
                    const mediaEdgeY = my + uy * (MEDIA_H/2 + 2);
                    const nodeEdgeX = ax - ux * (NODE_R + 4);
                    const nodeEdgeY = ay - uy * (NODE_R + 4);
                    // Point de contrôle décalé perpendiculairement pour une vraie courbe
                    // (alternance gauche/droite selon l'index de prérequis pour éviter superpositions)
                    const perpSign = (reqIdx % 2 === 0) ? 1 : -1;
                    const curvature = Math.min(len * 0.25, 60); // courbure proportionnelle, plafonnée
                    const midX = (mediaEdgeX + nodeEdgeX) / 2;
                    const midY = (mediaEdgeY + nodeEdgeY) / 2;
                    const cpX = midX + (-uy) * curvature * perpSign;
                    const cpY = midY + (ux) * curvature * perpSign;

                    const path = document.createElementNS(V2_SVG_NS, 'path');
                    path.setAttribute('d',
                        `M ${mediaEdgeX.toFixed(1)} ${mediaEdgeY.toFixed(1)} Q ${cpX.toFixed(1)} ${cpY.toFixed(1)} ${nodeEdgeX.toFixed(1)} ${nodeEdgeY.toFixed(1)}`);
                    // ── Couleur du fil = couleur de la grappe à laquelle appartient le média ──
                    const grappeColor = V2_GRAPPE_COLORS[merged.grappeId] || '#d9a441';
                    path.setAttribute('fill', 'none');
                    path.setAttribute('stroke', grappeColor);
                    path.setAttribute('stroke-width', '1.6');
                    path.setAttribute('data-card', req.cardId);   // arrivée dans l'Explorium
                    if (!illuminated && !owned) {
                        // Fil dans l'obscurité : pointillé fin à très faible opacité
                        path.setAttribute('stroke-dasharray', '2 4');
                        path.setAttribute('opacity', '0.35');
                    } else if (owned) {
                        // Fil actif : plein, vif
                        path.setAttribute('opacity', '0.9');
                    } else {
                        // Acteur éclairé mais non obtenu : pointillé moyen
                        path.setAttribute('stroke-dasharray', '4 3');
                        path.setAttribute('opacity', '0.55');
                    }
                    layer.appendChild(path);
                });
            });
        }

        // Cartes de l'Explorium : rectangle portrait centré sur le nœud
        // (test Bellecour, section 17 — remplace les cercles).
        function _v2RectCarte(w, h, rx) {
            const r = document.createElementNS(V2_SVG_NS, 'rect');
            r.setAttribute('x', -w / 2); r.setAttribute('y', -h / 2);
            r.setAttribute('width', w); r.setAttribute('height', h);
            r.setAttribute('rx', rx);
            return r;
        }

        function v2RenderNodes() {
            const layer = document.getElementById('v2NodesLayer');
            layer.innerHTML = '';
            const grappeCardIds = v2SelectedGrappeId ? v2GetGrappeCardIds(v2SelectedGrappeId) : null;
            Object.entries(V2_POSITIONS).forEach(([cardId, pos]) => {
                if (grappeCardIds && !grappeCardIds.has(cardId)) return;
                if (!v2NodeIsVisible(cardId)) return;
                const meta = V2_CARD_META[cardId];
                if (!meta) return;
                // Carte obtenue mais pas encore révélée ici : silhouette jusqu'à son apparition
                const owned = v2IsOwned(cardId) && !v2CarteEnAttente(cardId);
                const illuminated = v2NodeIsIlluminated(cardId);
                const name = v2GetCardName(cardId);
                const level = v2GetCardLevel(cardId);
                const x = pos.x * V2_MAP_W, y = pos.y * V2_MAP_H;
                const g = document.createElementNS(V2_SVG_NS, 'g');
                g.setAttribute('transform', `translate(${x.toFixed(0)}, ${y.toFixed(0)})`);
                g.setAttribute('pointer-events', 'auto');
                g.setAttribute('data-card', cardId);   // arrivée dans l'Explorium
                g.style.cursor = 'pointer';

                // Si non éclairé ET non obtenu : silhouette ? simple (style Whispers)
                const isShadow = !illuminated && !owned;

                // Hitbox transparente pour clic robuste (couvre cercle + label)
                const hitboxBg = document.createElementNS(V2_SVG_NS, 'rect');
                hitboxBg.setAttribute('x', -28);
                hitboxBg.setAttribute('y', -28);
                hitboxBg.setAttribute('width', 56);
                hitboxBg.setAttribute('height', 70);
                hitboxBg.setAttribute('fill', 'transparent');
                g.appendChild(hitboxBg);

                if (meta.kind === 'actor') {
                    g.setAttribute('class', `v2-node ${owned ? 'obtained' : 'not-obtained'} ${isShadow ? 'shadow' : ''}`);

                    if (isShadow) {
                        // Mode silhouette : carte pointillée + "?" doré tenu
                        const bg = _v2RectCarte(28, 38, 4);
                        bg.setAttribute('fill', 'rgba(8,7,10,0.5)');
                        g.appendChild(bg);
                        const ring = _v2RectCarte(28, 38, 4);
                        ring.setAttribute('fill', 'none');
                        ring.setAttribute('stroke', 'rgba(217,164,65,0.45)');
                        ring.setAttribute('stroke-width', '1.5');
                        ring.setAttribute('stroke-dasharray', '3 3');
                        g.appendChild(ring);
                        const q = document.createElementNS(V2_SVG_NS, 'text');
                        q.setAttribute('text-anchor', 'middle');
                        q.setAttribute('dominant-baseline', 'central');
                        q.setAttribute('fill', 'rgba(217,164,65,0.55)');
                        q.setAttribute('font-size', '15');
                        q.setAttribute('font-family', 'Georgia, serif');
                        q.textContent = '?';
                        g.appendChild(q);
                        // Petite étoile décorative en dessous (style Whispers)
                        const star = document.createElementNS(V2_SVG_NS, 'text');
                        star.setAttribute('text-anchor', 'middle');
                        star.setAttribute('y', '32');
                        star.setAttribute('fill', 'rgba(217,164,65,0.5)');
                        star.setAttribute('font-size', '8');
                        star.textContent = '✦';
                        g.appendChild(star);
                    } else {
                        const halo = _v2RectCarte(46, 58, 8);
                        halo.setAttribute('fill', 'rgba(8,7,10,0.6)');
                        g.appendChild(halo);
                        const bg = _v2RectCarte(34, 46, 4);
                        bg.setAttribute('class', 'v2-node-bg');
                        g.appendChild(bg);
                        if (owned) {
                            const t = document.createElementNS(V2_SVG_NS, 'text');
                            t.setAttribute('class', 'v2-emoji'); t.setAttribute('y', 1);
                            t.textContent = meta.emoji;
                            g.appendChild(t);
                        } else {
                            const q = document.createElementNS(V2_SVG_NS, 'text');
                            q.setAttribute('class', 'v2-q');
                            q.textContent = '?';
                            g.appendChild(q);
                        }
                        const ring = _v2RectCarte(34, 46, 4);
                        ring.setAttribute('class', 'v2-node-ring');
                        g.appendChild(ring);
                        // Label (seulement si éclairé ou obtenu)
                        const labelW = Math.max(name.length * 4.8 + 10, 42);
                        const lbg = document.createElementNS(V2_SVG_NS, 'rect');
                        lbg.setAttribute('class', 'v2-label-bg');
                        lbg.setAttribute('x', -labelW/2); lbg.setAttribute('y', 28);
                        lbg.setAttribute('width', labelW); lbg.setAttribute('height', 14);
                        lbg.setAttribute('rx', 3);
                        g.appendChild(lbg);
                        const lt = document.createElementNS(V2_SVG_NS, 'text');
                        lt.setAttribute('class', 'v2-label-text');
                        lt.setAttribute('y', 35);
                        lt.textContent = owned ? name : '???';
                        g.appendChild(lt);
                        if (owned) {
                            const lc = document.createElementNS(V2_SVG_NS, 'circle');
                            lc.setAttribute('class', 'v2-level-circle');
                            lc.setAttribute('cx', 0); lc.setAttribute('cy', 21); lc.setAttribute('r', 8.5);
                            g.appendChild(lc);
                            const ltxt = document.createElementNS(V2_SVG_NS, 'text');
                            ltxt.setAttribute('class', 'v2-level-text');
                            ltxt.setAttribute('y', 21);
                            ltxt.textContent = level;
                            g.appendChild(ltxt);
                        }
                    }
                } else {
                    // ── ÉLÉMENT DU MONDE — illustration posée sur la carte ──
                    // Pas de cadre marqué : c'est intégré au paysage.
                    // L'emoji est grand, avec un halo lumineux quand éclairé/obtenu.
                    g.setAttribute('class', `v2-node world ${owned ? 'obtained' : 'not-obtained'} ${isShadow ? 'shadow' : ''}`);

                    if (isShadow) {
                        // Mode silhouette : juste un petit losange pointillé doré + ? très discret
                        const diamond = document.createElementNS(V2_SVG_NS, 'polygon');
                        diamond.setAttribute('points', '0,-13 11,0 0,13 -11,0');
                        diamond.setAttribute('fill', 'rgba(8,7,10,0.4)');
                        diamond.setAttribute('stroke', 'rgba(217,164,65,0.4)');
                        diamond.setAttribute('stroke-width', '1.2');
                        diamond.setAttribute('stroke-dasharray', '2 3');
                        g.appendChild(diamond);
                        const q = document.createElementNS(V2_SVG_NS, 'text');
                        q.setAttribute('text-anchor', 'middle');
                        q.setAttribute('dominant-baseline', 'central');
                        q.setAttribute('fill', 'rgba(217,164,65,0.55)');
                        q.setAttribute('font-size', '11');
                        q.setAttribute('font-family', 'Georgia, serif');
                        q.textContent = '?';
                        g.appendChild(q);
                    } else {
                        // Halo lumineux ambré (plus diffus pour les éléments du monde)
                        const haloR = 28;
                        const haloGradId = `v2hex_halo_${cardId}`;
                        const haloGrad = document.createElementNS(V2_SVG_NS, 'radialGradient');
                        haloGrad.setAttribute('id', haloGradId);
                        const hs1 = document.createElementNS(V2_SVG_NS, 'stop');
                        hs1.setAttribute('offset', '0%');
                        hs1.setAttribute('stop-color', owned ? 'rgba(240,198,116,0.55)' : 'rgba(217,164,65,0.28)');
                        const hs2 = document.createElementNS(V2_SVG_NS, 'stop');
                        hs2.setAttribute('offset', '100%');
                        hs2.setAttribute('stop-color', 'rgba(217,164,65,0)');
                        haloGrad.appendChild(hs1); haloGrad.appendChild(hs2);
                        g.appendChild(haloGrad);
                        const halo = document.createElementNS(V2_SVG_NS, 'circle');
                        halo.setAttribute('r', haloR);
                        halo.setAttribute('fill', `url(#${haloGradId})`);
                        g.appendChild(halo);

                        // Emoji grand format, posé sur la carte (pas de cadre)
                        const ico = document.createElementNS(V2_SVG_NS, 'text');
                        ico.setAttribute('text-anchor', 'middle');
                        ico.setAttribute('dominant-baseline', 'central');
                        ico.setAttribute('y', 1);
                        ico.setAttribute('font-size', owned ? '26' : '22');
                        ico.setAttribute('opacity', owned ? '1' : '0.7');
                        ico.setAttribute('filter', 'drop-shadow(0 1px 3px rgba(0,0,0,0.9))');
                        ico.textContent = meta.emoji;
                        g.appendChild(ico);

                        // Label : nom doré italique (style topographique, pas dans un cadre)
                        const lt = document.createElementNS(V2_SVG_NS, 'text');
                        lt.setAttribute('text-anchor', 'middle');
                        lt.setAttribute('y', 26);
                        lt.setAttribute('fill', owned ? '#f0c674' : 'rgba(217,164,65,0.7)');
                        lt.setAttribute('font-size', '8.5');
                        lt.setAttribute('font-family', "'Iowan Old Style', Georgia, serif");
                        lt.setAttribute('font-style', 'italic');
                        lt.setAttribute('letter-spacing', '0.12em');
                        lt.setAttribute('filter', 'drop-shadow(0 1px 2px rgba(0,0,0,0.95))');
                        lt.textContent = name.toUpperCase();
                        g.appendChild(lt);
                    }
                }

                // Tap-friendly: distinguer un tap court d'un pan
                let tapStart = null;
                g.addEventListener('pointerdown', (e) => {
                    e.stopPropagation();
                    tapStart = { x: e.clientX, y: e.clientY, t: Date.now() };
                });
                g.addEventListener('pointerup', (e) => {
                    e.stopPropagation();
                    if (!tapStart) return;
                    const dx = e.clientX - tapStart.x;
                    const dy = e.clientY - tapStart.y;
                    const dt = Date.now() - tapStart.t;
                    tapStart = null;
                    if (Math.hypot(dx, dy) > 10 || dt > 500) return;
                    v2OnNodeClick(cardId, owned, illuminated, name, level);
                });

                // Lot 4.3 (playtest 2) : plus de pastille de nouveauté sur les cartes
                // de l'Explorium (point doré du lot 3.7 retiré) ; elle reste dans la
                // collection. v2CartesVues continue d'être tenu à jour.

                layer.appendChild(g);
            });
        }

        // Médias de l'Explorium : hexagone (pointes à gauche et à droite) inscrit
        // dans la vignette (test Bellecour, section 17 — remplace les rectangles).
        function _v2HexMedia(x, y, w, h) {
            const p = document.createElementNS(V2_SVG_NS, 'polygon');
            const c = w * 0.22, my = y + h / 2;
            p.setAttribute('points', [[x + c, y], [x + w - c, y], [x + w, my],
                [x + w - c, y + h], [x + c, y + h], [x, my]].map(q => q.join(',')).join(' '));
            return p;
        }

        function v2RenderMedias(allEtapes) {
            const layer = document.getElementById('v2MediasLayer');
            layer.innerHTML = '';
            allEtapes.forEach(merged => {
                if (!v2MediaIsVisible(merged)) return;
                const status = v2GetEtapeStatusV2(merged.grappeId, merged);
                const pos = v2GetMediaPosition(merged);
                const x = pos.x * V2_MAP_W, y = pos.y * V2_MAP_H;
                const w = 64, h = 46;
                const isUnconsulted = v2MediaIsUnconsulted(merged, status);
                const estNouveau = v2MediaEstNouveau(merged);
                const g = document.createElementNS(V2_SVG_NS, 'g');
                g.setAttribute('class', `v2-media ${status}` + (isUnconsulted ? ' unconsulted' : ''));
                g.setAttribute('data-media', merged.etape.id);   // arrivée dans l'Explorium
                g.setAttribute('transform', `translate(${(x-w/2).toFixed(0)}, ${(y-h/2).toFixed(0)})`);
                g.setAttribute('pointer-events', 'auto');
                g.style.cursor = 'pointer';

                // Hitbox transparente — couvre toute la zone cliquable (incl. numéro)
                const hitbox = document.createElementNS(V2_SVG_NS, 'rect');
                hitbox.setAttribute('x', -10);
                hitbox.setAttribute('y', -10);
                hitbox.setAttribute('width', w + 20);
                hitbox.setAttribute('height', h + 12);
                hitbox.setAttribute('fill', 'transparent');
                g.appendChild(hitbox);

                // Numéro pastille (au-dessus, à gauche) — bordure colorée par grappe
                const numC = document.createElementNS(V2_SVG_NS, 'circle');
                numC.setAttribute('class', 'v2-media-num-circle');
                numC.setAttribute('cx', 0); numC.setAttribute('cy', 0); numC.setAttribute('r', 8);
                numC.setAttribute('fill', 'rgba(15,12,18,0.95)');
                numC.setAttribute('stroke', V2_GRAPPE_COLORS[merged.grappeId] || merged.color || '#d9a441');
                numC.setAttribute('stroke-width', '1.5');
                g.appendChild(numC);
                const numT = document.createElementNS(V2_SVG_NS, 'text');
                numT.setAttribute('class', 'v2-media-num-text');
                numT.setAttribute('x', 0); numT.setAttribute('y', 0);
                numT.textContent = merged.etapeIdx + 1;
                g.appendChild(numT);

                // ── Vignette image avec gradient thématique de la grappe ──
                // (placeholder en attendant de vraies images d'illustration)
                const thumbX = 0, thumbY = 8;
                const thumbW = w, thumbH = h - 8;
                const gradId = `v2grad_${merged.etape.id}`;

                // Gradient SVG par grappe
                const grad = document.createElementNS(V2_SVG_NS, 'linearGradient');
                grad.setAttribute('id', gradId);
                grad.setAttribute('x1', '0'); grad.setAttribute('y1', '0');
                grad.setAttribute('x2', '1'); grad.setAttribute('y2', '1');
                const s1 = document.createElementNS(V2_SVG_NS, 'stop');
                s1.setAttribute('offset', '0%');
                s1.setAttribute('stop-color', merged.color);
                s1.setAttribute('stop-opacity', status === 'locked' ? '0.15' : '0.55');
                const s2 = document.createElementNS(V2_SVG_NS, 'stop');
                s2.setAttribute('offset', '100%');
                s2.setAttribute('stop-color', merged.color);
                s2.setAttribute('stop-opacity', status === 'locked' ? '0.05' : '0.25');
                grad.appendChild(s1); grad.appendChild(s2);
                g.appendChild(grad);

                // Vignette de fond (gradient thématique) — toujours présente
                const thumb = _v2HexMedia(thumbX, thumbY, thumbW, thumbH);
                thumb.setAttribute('fill', `url(#${gradId})`);
                g.appendChild(thumb);

                // Frame (bordure) par-dessus la vignette — couleur de la grappe
                const grappeColor = V2_GRAPPE_COLORS[merged.grappeId] || merged.color || '#d9a441';
                const frame = _v2HexMedia(thumbX, thumbY, thumbW, thumbH);
                frame.setAttribute('class', 'v2-media-frame');
                frame.setAttribute('fill', 'none');
                frame.setAttribute('stroke', grappeColor);
                frame.setAttribute('stroke-width', status === 'completed' ? '2.4' : '1.6');
                if (status === 'locked') {
                    frame.setAttribute('stroke-dasharray', '4 3');
                    frame.setAttribute('opacity', '0.6');
                } else if (status === 'partial') {
                    frame.setAttribute('stroke-dasharray', '5 2');
                    frame.setAttribute('opacity', '0.8');
                }
                g.appendChild(frame);

                // Voile sombre + cadenas si locked
                if (status === 'locked') {
                    const veil = _v2HexMedia(thumbX, thumbY, thumbW, thumbH);
                    veil.setAttribute('fill', 'rgba(8,7,10,0.55)');
                    g.appendChild(veil);
                }

                // Icône centrale selon état
                let icon = '🔒';
                if (status === 'partial') icon = '✦';
                else if (status === 'available') icon = '▶';
                else if (status === 'active') icon = '⏳';
                else if (status === 'completed') icon = '✓';
                const ico = document.createElementNS(V2_SVG_NS, 'text');
                ico.setAttribute('class', 'v2-media-icon');
                ico.setAttribute('x', w/2);
                ico.setAttribute('y', thumbY + thumbH/2 + 1);
                ico.textContent = icon;
                g.appendChild(ico);

                let mediaTapStart = null;
                g.addEventListener('pointerdown', (e) => {
                    console.log('[V2] pointerdown sur média', merged.etape.id);
                    e.stopPropagation();
                    mediaTapStart = { x: e.clientX, y: e.clientY, t: Date.now() };
                });
                g.addEventListener('pointerup', (e) => {
                    console.log('[V2] pointerup sur média', merged.etape.id, 'mediaTapStart=', mediaTapStart);
                    e.stopPropagation();
                    if (!mediaTapStart) return;
                    const dx = e.clientX - mediaTapStart.x;
                    const dy = e.clientY - mediaTapStart.y;
                    const dt = Date.now() - mediaTapStart.t;
                    mediaTapStart = null;
                    if (Math.hypot(dx, dy) > 10 || dt > 500) {
                        console.log('[V2] tap ignoré (move=' + Math.hypot(dx, dy).toFixed(1) + ', dt=' + dt + ')');
                        return;
                    }
                    mediaTapValide = true;
                });
                // Lot 4.1 (playtest 2) : ouverture au `click` qui suit le tap, et non au
                // pointerup. Ouverte au pointerup, la fiche de grappe recevait ce click
                // sur son fond et se refermait aussitôt (le « flash »).
                let mediaTapValide = false;
                g.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (!mediaTapValide) return;
                    mediaTapValide = false;
                    v2OpenMediaSheet(merged, status);
                });

                // Nouveau média : étiquette jusqu'à la première ouverture
                if (estNouveau) {
                    const badge = document.createElementNS(V2_SVG_NS, 'g');
                    badge.setAttribute('class', 'v2-media-nouveau');
                    const bw = 44;
                    const br = document.createElementNS(V2_SVG_NS, 'rect');
                    br.setAttribute('x', w - bw + 8); br.setAttribute('y', -8);
                    br.setAttribute('width', bw); br.setAttribute('height', 13); br.setAttribute('rx', 6.5);
                    br.setAttribute('fill', '#f0c674');
                    badge.appendChild(br);
                    const bt = document.createElementNS(V2_SVG_NS, 'text');
                    bt.setAttribute('x', w - bw / 2 + 8); bt.setAttribute('y', -1.2);
                    bt.setAttribute('text-anchor', 'middle'); bt.setAttribute('dominant-baseline', 'middle');
                    bt.setAttribute('font-size', '7.5'); bt.setAttribute('font-weight', '800');
                    bt.setAttribute('fill', '#1a1206'); bt.setAttribute('letter-spacing', '0.6');
                    bt.textContent = T('NOUVEAU');
                    badge.appendChild(bt);
                    g.appendChild(badge);
                }

                layer.appendChild(g);
            });
        }

        // Centre une pill dans le bandeau SANS toucher au scroll d'aucun autre
        // conteneur (contrairement à Element.scrollIntoView, qui remonte tous
        // les ancêtres scrollables et peut décaler l'écran entier).
        function v2ScrollPillIntoView(pill) {
            const strip = document.getElementById('v2GrappesScroll');
            if (!strip || !pill) return;
            const stripRect = strip.getBoundingClientRect();
            const pillRect = pill.getBoundingClientRect();
            const delta = (pillRect.left + pillRect.width / 2) - (stripRect.left + stripRect.width / 2);
            strip.scrollTo({ left: strip.scrollLeft + delta, behavior: 'smooth' });
        }

        // Navigation gauche/droite entre grappes narratives : change la grappe
        // sélectionnée (donc la constellation affichée), pas un simple défilement.
        function v2ScrollGrappesStrip(dir) {
            const ids = v2GrappesVisibles();
            if (!ids.length) return;
            const curIdx = ids.indexOf(v2SelectedGrappeId);
            const nextIdx = curIdx === -1 ? 0 : (curIdx + dir + ids.length) % ids.length;
            v2SelectedGrappeId = ids[nextIdx];
            v2RenderAll();
            const strip = document.getElementById('v2GrappesScroll');
            const activePill = strip?.querySelector('.v2-grappe-pill.selected');
            v2ScrollPillIntoView(activePill);
        }

        function v2RenderGrappesStrip() {
            const strip = document.getElementById('v2GrappesScroll');
            if (!strip) return;
            strip.innerHTML = '';
            if (typeof GRAPPE_QUESTS === 'undefined') return;
            Object.entries(GRAPPE_QUESTS).forEach(([gid, grappe]) => {
                if (!grappe.quete?.etapes) return;
                if (!v2GrappeVisible(gid)) return;   // récit pas encore apparu
                const etapes = grappe.quete.etapes;
                const nouveaux = v2GrappeNouveautes(gid);   // médias + cartes (lot 3.7)
                const total = etapes.length;
                let completed = 0;
                etapes.forEach(et => {
                    const stored = (typeof grappeQuestState !== 'undefined') && grappeQuestState[gid]?.[et.id];
                    if (stored === 'completed') completed++;
                });
                const color = V2_GRAPPE_COLORS[gid] || '#d9a441';
                const pct = total > 0 ? (completed / total) * 100 : 0;
                const isSelected = v2SelectedGrappeId === gid;

                const pill = document.createElement('div');
                pill.className = 'v2-grappe-pill' + (isSelected ? ' selected' : '');
                pill.style.borderColor = isSelected ? color : (pct > 0 ? color + '66' : 'rgba(244,236,219,0.18)');
                if (isSelected) pill.style.boxShadow = '0 0 8px ' + color + '80';
                pill.innerHTML = `
                    <div class="v2-grappe-pill-color-strip" style="background:${color}"></div>
                    <div class="v2-grappe-pill-name">${grappe.title}</div>
                    <div class="v2-grappe-pill-progress">
                        <div class="v2-grappe-pill-progress-bar">
                            <div class="v2-grappe-pill-progress-fill" style="width:${pct.toFixed(0)}%;background:${color}"></div>
                        </div>
                        <span class="v2-grappe-pill-count">${completed}/${total}</span>
                        ${nouveaux ? '<span class="v2-grappe-pill-new" title="' + T('Nouveau') + '">' + nouveaux + '</span>' : ''}
                    </div>
                `;
                pill.addEventListener('click', () => {
                    // Grappe signalée (compteur) : un seul tap ouvre sa fiche, où le
                    // nouveau est montré (16/10).
                    if (nouveaux && v2SelectedGrappeId !== gid) { v2SelectedGrappeId = gid; v2RenderAll(); }
                    if (v2SelectedGrappeId === gid) {
                        // Grappe déjà sélectionnée : un 2e tap ouvre sa planche (la fiche
                        // de grappe est retirée, David 23/10)
                        ouvrirVerriere(gid);
                    } else {
                        v2SelectedGrappeId = gid;
                        v2RenderAll();
                        // v2RenderAll() reconstruit le bandeau : la pill d'origine est
                        // détachée du DOM, on récupère la nouvelle avant de recentrer.
                        v2ScrollPillIntoView(strip.querySelector('.v2-grappe-pill.selected'));
                    }
                });
                strip.appendChild(pill);
            });
            if (!strip.children.length) {
                const vide = document.createElement('div');
                vide.className = 'v2-grappes-vide';
                vide.textContent = T('Aucun récit pour l\'instant : ils apparaîtront avec tes cartes.');
                strip.appendChild(vide);
            }
        }

        function v2RenderAll() {
            if (v2SelectedGrappeId && !v2GrappeVisible(v2SelectedGrappeId)) {
                v2SelectedGrappeId = v2GrappesVisibles()[0] || null;
            }
            v2ResetMediaPositions();
            const all = v2GetAllEtapes().filter(e => !v2SelectedGrappeId || e.grappeId === v2SelectedGrappeId);
            v2DrawVeil();
            v2RenderThreads(all);
            v2RenderNodes();
            v2RenderMedias(all);
            v2RenderGrappesStrip();
        }

        // ── Clic sur un nœud (carte ou élément du monde) ──
        function v2OnNodeClick(cardId, owned, illuminated, name, level) {
            // ÉLÉMENT DU MONDE (Astrolabe, Atelier canut)
            // Ce ne sont PAS des cartes — pas de fiche détaillée, juste un toast info.
            // En mode démo, clic = toggle rencontré/non — mais cette fois c'est officiel :
            // on met à jour collectedCards + cardLevels pour que ça compte dans les prérequis.
            if (V2_NEW_ACTORS[cardId]) {
                // B5 (David, 19/10) : une fois rencontré, l'élément reste acquis
                // (le « délaissé » du mode démo est retiré).
                if (v2IsOwned(cardId)) {
                    if (typeof showToast === 'function') showToast(TF('%1 — rencontré', T(name)));
                } else {
                    v2MarkWorldActorEncountered(cardId);
                    if (typeof showToast === 'function') showToast(TF('%1 — rencontré', T(name)));
                }
                if (typeof refreshMindmapState === 'function') refreshMindmapState();
                v2RenderAll();
                return;
            }
            // Acteur dans une zone non éclairée et non obtenu : toast d'indice
            if (!illuminated && !owned) {
                if (typeof showToast === 'function') showToast('Quelque chose se cache ici. Éclaire la zone pour découvrir.');
                return;
            }
            // Carte non obtenue mais éclairée : message d'indice
            if (!owned) {
                if (typeof showToast === 'function') showToast(TF('%1 — pas encore collectée.', T(name)));
                return;
            }
            // Carte obtenue : ouvrir la fiche détaillée comme en V1
            if (typeof openCardDetail !== 'function' || typeof getCardById !== 'function') {
                if (typeof showToast === 'function') showToast(TF('%1 · Niveau %2', T(name), level));
                return;
            }
            const card = getCardById(cardId);
            if (!card) {
                if (typeof showToast === 'function') showToast(TF('%1 · Niveau %2', T(name), level));
                return;
            }
            // Garder source pour le retour (le back doit revenir à la V2)
            // _cardDetailSource est un « let » de ce même script : passer par
            // window créait une SECONDE variable, jamais lue par
            // closeCardDetail(). La branche voutV2 était morte et la fermeture
            // retombait sur la source précédente — fermer une carte ouverte
            // depuis l'Explorium rouvrait le sac.
            _cardDetailSource = 'voutV2';
            // Lot 3.7 : la carte est vue ; marqueur, compteur de grappe et pastille suivent.
            if (!v2CartesVues[cardId]) {
                v2CartesVues[cardId] = true;
                try { saveProgress(); } catch (e) {}
                rafraichirPastilleExplorium();
                try { v2RenderNodes(); v2RenderGrappesStrip(); } catch (e) {}
            }
            openCardDetail(card);
        }

        // ── Ouverture d'un média : la planche, sur sa case ──
        // La fiche de grappe est retirée (David, 23/10) : tout média, obtenu ou non,
        // ouvre la planche zoomée sur sa case (où la Voix peut donner sa quête).
        function v2OpenMediaSheet(merged, status) {
            // Marquer le média comme consulté (arrête le pulse)
            v2MarkMediaConsulted(merged, status);
            ouvrirVerriere(merged.grappeId, merged.etapeIdx);
        }

        // Cleanup du contexte V2 quand la modale se ferme
        (function v2HookCloseGrappeQuestModal() {
            const orig = window.closeGrappeQuestModal;
            if (typeof orig === 'function' && !orig._v2Hooked) {
                window.closeGrappeQuestModal = function() {
                    document.body.classList.remove('v2-modal-context');
                    // retirer le surlignage de l'étape
                    document.querySelectorAll('.v2-highlighted-etape').forEach(el => {
                        el.classList.remove('v2-highlighted-etape');
                        el.style.removeProperty('--v2-highlight-color');
                    });
                    return orig.apply(this, arguments);
                };
                window.closeGrappeQuestModal._v2Hooked = true;
            }
        })();

