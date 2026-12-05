        // ══════════════════════════════════════════════════════════════
        // DESSIN
        // ══════════════════════════════════════════════════════════════

        // ══════════════════════════════════════════════════════════════
        // SÉQUENCE NARRATIVE GRAPPE
        // ══════════════════════════════════════════════════════════════

        function playGrappeLumenSequence() {
            if (!pendingGrappeLumens.length) { placeAutoLumens(); return; }
            const lumens = pendingGrappeLumens.slice();
            pendingGrappeLumens = [];
            mmLumenSeq = { lumens: lumens.map(l => ({ x: l.x, y: l.y })), idx: 0, locked: true };
            _playNextGrappeLumen(mmLumenSeq, () => {
                saveProgress();
                setTimeout(() => _triggerActorMoves(), 800);
                setTimeout(() => placeAutoLumens(), 1000);
            });
        }

        function _playNextGrappeLumen(seq, onDone) {
            if (seq.idx >= seq.lumens.length) {
                seq.locked = false;
                hideLumenSequenceUI();
                if (onDone) onDone();
                return;
            }
            const l = seq.lumens[seq.idx];
            showLumenSequenceUI(seq.idx + 1, seq.lumens.length);
            const targetX = Math.max(0, Math.min(mmW - mmViewW, l.x * mmW - mmViewW * 0.5));
            const targetY = Math.max(0, Math.min(mmH - mmViewH, l.y * mmH - mmViewH * 0.5));
            animatePanTo(targetX, targetY, 800, () => {
                placedLumens.push({ x: l.x, y: l.y });
                HIDDEN_POINTS.forEach(hp => {
                    if (Math.hypot(hp.x - l.x, hp.y - l.y) < 0.08) revealedPoints.add(hp.id);
                });
                seq.idx++;
                setTimeout(() => _playNextGrappeLumen(seq, onDone), 2200);
            });
        }

        function _triggerActorMoves() {
            Object.entries(MM_ACTORS).forEach(([cardId, cfg]) => {
                if (!cfg.triggerHiddenPoint || !cfg.moveTo) return;
                if (!_isActorIdle(cardId)) return;
                if (!revealedPoints.has(cfg.triggerHiddenPoint)) return;
                if (actorArrivedSet.has(cardId)) return;
                if (activeActorMoves.some(m => m.cardId === cardId)) return;
                let baseX = null, baseY = null;
                for (const geo of GEO_ZONES) {
                    const slot = geo.cards.find(c => c.id === cardId);
                    if (slot) { baseX = slot.x * mmW; baseY = slot.y * mmH; break; }
                }
                if (baseX === null) return;
                activeActorMoves.push({
                    cardId,
                    fromX: baseX + 14, fromY: baseY - 18,
                    toX: cfg.moveTo.x * mmW, toY: cfg.moveTo.y * mmH - 28,
                    startT: Date.now(), duration: 1800, done: false,
                });
            });
        }

        // La carte est prête si son niveau atteint celui requis dans au moins
        // une étape de quête de grappe
        function _isCardReadyForQuest(cardId) {
            if (!collectedCards.includes(cardId)) return false;
            const cl = cardLevels[cardId];
            const lvl = cl?.level || 0;
            for (const grappe of Object.values(GRAPPE_QUESTS)) {
                for (const etape of (grappe.quete?.etapes || [])) {
                    for (const req of (etape.prerequis || [])) {
                        if (req.cardId === cardId && lvl >= req.minLevel) return true;
                    }
                }
            }
            return false;
        }

        // État actuel de l'acteur dans la Voûte (pour rendu visuel)
        // 'awakened' : carte collectée mais pas prête (icône carte fixe + jauge)
        // 'ready'    : seuil atteint (acteur sorti + quête au-dessus)
        // 'arrived'  : quête accomplie (acteur à destination + BD)
        function _getActorState(cardId) {
            if (!collectedCards.includes(cardId)) return null;
            if (actorArrivedSet.has(cardId)) return 'arrived';
            if (_isCardReadyForQuest(cardId)) return 'ready';
            return 'awakened';
        }

        // Compatibilité ancienne fonction
        function _isActorIdle(cardId) {
            return _isCardReadyForQuest(cardId);
        }

        function _drawActorAt(x, y, state, type) {
            const t = mmTime;
            mmCtx.save();
            mmCtx.translate(x, y);
            if (state === 'idle')  mmCtx.translate(0, Math.sin(t * 1.8) * 3);
            if (state === 'moved') mmCtx.rotate(Math.sin(t * 1.2) * 0.03);
            const s = state === 'moved' ? 1.3 : 1.0;
            mmCtx.scale(s, s);
            const fill   = state === 'moved' ? 'rgba(255,230,80,0.95)' : 'rgba(210,220,255,0.95)';
            const stroke = state === 'moved' ? 'rgba(255,200,40,1)'    : 'rgba(180,190,255,1)';
            const dark   = 'rgba(8,10,28,0.90)';
            mmCtx.lineCap='round';

            // Détection souple : un type peut être 'Lieu/Concept', 'Objet/Concept', etc.
            const t_str = (type || '').toLowerCase();
            const isLieu = t_str.includes('lieu');
            const isObjet = t_str.includes('objet') || t_str.includes('concept');
            // Type 'Lieu' : petit drapeau
            if (isLieu) {
                // Mât
                [[3.5,dark],[1.6,stroke]].forEach(([lw,col]) => {
                    mmCtx.lineWidth=lw; mmCtx.strokeStyle=col;
                    mmCtx.beginPath(); mmCtx.moveTo(0,4); mmCtx.lineTo(0,-14); mmCtx.stroke();
                });
                // Drapeau (triangle)
                mmCtx.beginPath();
                mmCtx.moveTo(0, -14);
                mmCtx.lineTo(8, -11);
                mmCtx.lineTo(0, -8);
                mmCtx.closePath();
                mmCtx.fillStyle = dark; mmCtx.fill();
                mmCtx.beginPath();
                mmCtx.moveTo(1, -13);
                mmCtx.lineTo(6.5, -11);
                mmCtx.lineTo(1, -9);
                mmCtx.closePath();
                mmCtx.fillStyle = fill; mmCtx.fill();
            }
            // Type 'Objet' / 'Concept' : losange (pierre précieuse)
            else if (isObjet) {
                mmCtx.beginPath();
                mmCtx.moveTo(0,-12);
                mmCtx.lineTo(6,-6);
                mmCtx.lineTo(0,2);
                mmCtx.lineTo(-6,-6);
                mmCtx.closePath();
                mmCtx.fillStyle = dark;
                mmCtx.lineWidth = 3.5; mmCtx.strokeStyle = dark; mmCtx.stroke();
                mmCtx.fill();
                mmCtx.beginPath();
                mmCtx.moveTo(0,-10);
                mmCtx.lineTo(4.5,-6);
                mmCtx.lineTo(0,0);
                mmCtx.lineTo(-4.5,-6);
                mmCtx.closePath();
                mmCtx.fillStyle = fill; mmCtx.fill();
                // Reflet
                mmCtx.beginPath();
                mmCtx.moveTo(-1,-8);
                mmCtx.lineTo(1.5,-6);
                mmCtx.lineTo(-1,-3);
                mmCtx.closePath();
                mmCtx.fillStyle = 'rgba(255,255,255,0.5)';
                mmCtx.fill();
            }
            // Type 'Personnage' (par défaut) : stick figure
            else {
                mmCtx.beginPath(); mmCtx.arc(0,-14,5.5,0,Math.PI*2); mmCtx.fillStyle=dark; mmCtx.fill();
                mmCtx.beginPath(); mmCtx.arc(0,-14,4.2,0,Math.PI*2); mmCtx.fillStyle=fill; mmCtx.fill();
                [[3.5,dark],[1.6,stroke]].forEach(([lw,col]) => {
                    mmCtx.lineWidth=lw; mmCtx.strokeStyle=col;
                    mmCtx.beginPath(); mmCtx.moveTo(0,-9);  mmCtx.lineTo(0,-2);  mmCtx.stroke();
                    mmCtx.beginPath(); mmCtx.moveTo(-4,-7); mmCtx.lineTo(4,-7);  mmCtx.stroke();
                    mmCtx.beginPath(); mmCtx.moveTo(0,-2);  mmCtx.lineTo(-3,4);  mmCtx.stroke();
                    mmCtx.beginPath(); mmCtx.moveTo(0,-2);  mmCtx.lineTo(3,4);   mmCtx.stroke();
                });
            }
            mmCtx.restore();
        }

        function drawMMActors() {
            const now = Date.now();
            activeActorMoves.forEach(m => {
                if (!m.done && (now - m.startT) >= m.duration) {
                    m.done = true;
                    actorArrivedSet.add(m.cardId);
                    saveProgress();
                    if (typeof m.onComplete === 'function') {
                        try { m.onComplete(); } catch(e) { console.error('actor onComplete error', e); }
                    }
                }
            });
            Object.entries(MM_ACTORS).forEach(([cardId, cfg]) => {
                const state = _getActorState(cardId);
                if (!state) return; // carte non collectée
                let baseX = null, baseY = null;
                for (const geo of GEO_ZONES) {
                    const slot = geo.cards.find(c => c.id === cardId);
                    if (slot) { baseX = slot.x * mmW; baseY = slot.y * mmH; break; }
                }
                if (baseX === null) return;
                const idleX = baseX + 14, idleY = baseY - 18;

                if (state === 'awakened') {
                    // Carte collectée mais pas prête : pas d'indicateur visuel sur la voûte
                    return;
                }

                // ready / arrived : acteur visible
                const move = activeActorMoves.find(m => m.cardId === cardId);
                if (move && !move.done) {
                    const t    = Math.min(1, (now - move.startT) / move.duration);
                    const ease = t < 0.5 ? 2*t*t : -1+(4-2*t)*t;
                    const cx   = move.fromX + (move.toX - move.fromX) * ease;
                    const cy   = move.fromY + (move.toY - move.fromY) * ease;
                    const _card = Object.values(COLLECTIONS).flatMap(cc => cc.cards).find(c => c.id === cardId);
                    _drawActorAt(cx, cy, 'idle', _card?.type);
                    mmCtx.save();
                    mmCtx.globalAlpha=0.15; mmCtx.setLineDash([2,6]);
                    mmCtx.strokeStyle='rgba(255,255,200,1)'; mmCtx.lineWidth=1;
                    mmCtx.beginPath(); mmCtx.moveTo(idleX,idleY); mmCtx.lineTo(cx,cy); mmCtx.stroke();
                    mmCtx.setLineDash([]); mmCtx.restore();
                } else if (state === 'arrived' && cfg.moveTo) {
                    const tx = cfg.moveTo.x * mmW, ty = cfg.moveTo.y * mmH - 28;
                    const _card = Object.values(COLLECTIONS).flatMap(cc => cc.cards).find(c => c.id === cardId);
                    _drawActorAt(tx, ty, 'moved', _card?.type);
                    mmCtx.save();
                    mmCtx.setLineDash([3,5]); mmCtx.strokeStyle='rgba(255,255,200,0.18)'; mmCtx.lineWidth=1;
                    mmCtx.beginPath(); mmCtx.moveTo(idleX,idleY); mmCtx.lineTo(tx,ty); mmCtx.stroke();
                    mmCtx.setLineDash([]); mmCtx.restore();
                } else if (state === 'ready') {
                    // Acteur sorti, juste à côté de la carte
                    const _card = Object.values(COLLECTIONS).flatMap(cc => cc.cards).find(c => c.id === cardId);
                    _drawActorAt(idleX, idleY, 'idle', _card?.type);
                }
            });
        }

        function drawMindmap() {
            mmCtx.clearRect(0, 0, mmViewW, mmViewH);
            const allC = Object.values(COLLECTIONS).flatMap(c => c.cards);

            // ── 1. FOND NOIR TOTAL ──
            mmCtx.fillStyle = '#080b14';
            mmCtx.fillRect(0, 0, mmViewW, mmViewH);

            // Appliquer pan + zoom
            mmCtx.save();
            mmCtx.scale(mmScale, mmScale);
            mmCtx.translate(-mmOffsetX, -mmOffsetY);

            // ── 2. MASQUE DE LUMIÈRE — cartes collectées + LUMENS ──
            const lightCanvas = document.createElement('canvas');
            lightCanvas.width = mmW; lightCanvas.height = mmH;
            const lctx = lightCanvas.getContext('2d');

            // Lumière des cartes collectées
            GEO_ZONES.forEach(geo => {
                geo.cards.forEach(slot => {
                    if (!collectedCards.includes(slot.id)) return;
                    const r = 50; // halo étroit autour de la carte — les lumens révèlent le terrain
                    const sx = slot.x * mmW, sy = slot.y * mmH;
                    const grd = lctx.createRadialGradient(sx, sy, 0, sx, sy, r);
                    grd.addColorStop(0,   'rgba(255,255,255,1)');
                    grd.addColorStop(1,   'rgba(255,255,255,1)');
                    lctx.fillStyle = grd;
                    lctx.beginPath();
                    lctx.arc(sx, sy, r, 0, Math.PI * 2);
                    lctx.fill();
                });
            });

            // Lumière des lumens posés (RÉVÈLENT LE TERRAIN)
            placedLumens.forEach(l => {
                if (l.points) {
                    const r = 50;
                    l.points.forEach(pt => {
                        const sx = pt.x * mmW, sy = pt.y * mmH;
                        const grd = lctx.createRadialGradient(sx, sy, 0, sx, sy, r);
                        grd.addColorStop(0,   'rgba(255,255,255,1)');
                        grd.addColorStop(0.7, 'rgba(255,255,255,1)');
                        grd.addColorStop(1,   'rgba(255,255,255,0)');
                        lctx.fillStyle = grd;
                        lctx.beginPath();
                        lctx.arc(sx, sy, r, 0, Math.PI * 2);
                        lctx.fill();
                    });
                } else {
                    const sx = l.x * mmW, sy = l.y * mmH;
                    const r = 70;
                    const grd = lctx.createRadialGradient(sx, sy, 0, sx, sy, r);
                    grd.addColorStop(0,   'rgba(255,255,255,1)');
                    grd.addColorStop(1,   'rgba(255,255,255,1)');
                    lctx.fillStyle = grd;
                    lctx.beginPath();
                    lctx.arc(sx, sy, r, 0, Math.PI * 2);
                    lctx.fill();
                }
            });

            // Traînée en cours
            if (mmBrushMode && mmBrushPoints.length > 0) {
                const r = 50;
                mmBrushPoints.forEach(pt => {
                    const sx = pt.x * mmW, sy = pt.y * mmH;
                    const grd = lctx.createRadialGradient(sx, sy, 0, sx, sy, r);
                    grd.addColorStop(0,   'rgba(255,255,255,1)');
                    grd.addColorStop(1,   'rgba(255,255,255,1)');
                    lctx.fillStyle = grd;
                    lctx.beginPath();
                    lctx.arc(sx, sy, r, 0, Math.PI * 2);
                    lctx.fill();
                });
            }

            // Auto-lumens (progression automatique)
            drawAutoLumens(lctx);

            // ── 3. TERRAIN — toujours dessiné en entier ──
            const savedCtx = mmCtx;
            mmCtx = mmCtx; // pas de redirection, on dessine directement
            const terrainOff = document.createElement('canvas');
            terrainOff.width = mmW; terrainOff.height = mmH;
            const tctx = terrainOff.getContext('2d');
            mmCtx = tctx;
            drawTerrainRelief();
            drawLandmarks();
            mmCtx = savedCtx;
            // Coller le terrain complet
            mmCtx.drawImage(terrainOff, 0, 0);

            // ── 4. VOILE D'OBSCURITÉ ──
            // Approche : voile noir total, puis on y SOUSTRAIT le lightCanvas
            // en utilisant une copie inversée pour éviter les résidus entre cercles.
            // On dessine le lightCanvas en blanc sur fond noir dans le veil,
            // puis on applique le veil en mode "multiply" inversé.
            const veilCanvas = document.createElement('canvas');
            veilCanvas.width = mmW; veilCanvas.height = mmH;
            const vctx = veilCanvas.getContext('2d');
            // Fond noir opaque
            vctx.fillStyle = 'rgb(6,9,20)';
            vctx.fillRect(0, 0, mmW, mmH);
            // Soustraire les zones éclairées avec destination-out
            vctx.globalCompositeOperation = 'destination-out';
            // Dessiner chaque source lumineuse directement en blanc pur (fillRect couvre les gaps)
            vctx.fillStyle = 'rgba(255,255,255,1)';

            // Cartes collectées
            GEO_ZONES.forEach(geo => geo.cards.forEach(slot => {
                if (!collectedCards.includes(slot.id)) return;
                const r = 30, sx = slot.x * mmW, sy = slot.y * mmH;
                vctx.beginPath(); vctx.arc(sx, sy, r, 0, Math.PI*2); vctx.fill();
            }));
            // Lumens posés — rayon voile = 90px (couvre les coins entre lumens adjacents)
            const VEIL_R = 55;
            placedLumens.forEach(l => {
                if (l.points) {
                    l.points.forEach(pt => {
                        vctx.beginPath(); vctx.arc(pt.x * mmW, pt.y * mmH, VEIL_R, 0, Math.PI*2); vctx.fill();
                    });
                } else {
                    vctx.beginPath(); vctx.arc(l.x * mmW, l.y * mmH, VEIL_R, 0, Math.PI*2); vctx.fill();
                }
            });
            // Auto-lumens
            autoLumens.forEach(l => {
                if (!l.born) return;
                const age = (Date.now() - l.born) / 1000;
                const appear = Math.min(1, age / 1.5);
                if (appear <= 0) return;
                vctx.beginPath(); vctx.arc(l.x * mmW, l.y * mmH, VEIL_R * appear, 0, Math.PI*2); vctx.fill();
            });
            // Traînée en cours
            if (mmBrushMode && mmBrushPoints.length > 0) {
                mmBrushPoints.forEach(pt => {
                    vctx.beginPath(); vctx.arc(pt.x * mmW, pt.y * mmH, 60, 0, Math.PI*2); vctx.fill();
                });
            }

            vctx.globalCompositeOperation = 'source-over';
            // Appliquer le voile
            mmCtx.drawImage(veilCanvas, 0, 0);

            // ── 5. TEINTE NARRATIVE sur les halos ──
            GEO_ZONES.forEach(geo => {
                geo.cards.forEach(slot => {
                    if (!collectedCards.includes(slot.id)) return;
                    const color = getCardNarrativeColor(slot.id);
                    const rgb = hexToRgb(color);
                    const level = cardLevels[slot.id]?.level || 0;
                    const r = (65 + level * 30) * 0.6;
                    const sx = slot.x * mmW, sy = slot.y * mmH;
                    const grd = mmCtx.createRadialGradient(sx, sy, 0, sx, sy, r);
                    grd.addColorStop(0,   `rgba(${rgb},0.15)`);
                    grd.addColorStop(0.6, `rgba(${rgb},0.06)`);
                    grd.addColorStop(1,   `rgba(${rgb},0)`);
                    mmCtx.fillStyle = grd;
                    mmCtx.beginPath();
                    mmCtx.arc(sx, sy, r, 0, Math.PI * 2);
                    mmCtx.fill();
                });
            });

            // ── 6. EMPLACEMENTS FANTÔMES — toujours visibles sur le noir ──
            mmCtx.save();
            mmCtx.globalAlpha = 1;
            mmCtx.globalCompositeOperation = 'source-over';
            GEO_ZONES.forEach(geo => {
                geo.cards.forEach(slot => {
                    if (collectedCards.includes(slot.id)) return;
                    const sx = slot.x * mmW, sy = slot.y * mmH;
                    const R = 13;
                    // Fond sombre opaque
                    mmCtx.beginPath(); mmCtx.arc(sx, sy, R, 0, Math.PI*2);
                    mmCtx.fillStyle = 'rgba(5,8,20,0.85)';
                    mmCtx.fill();
                    // Cercle doré pointillé
                    mmCtx.beginPath(); mmCtx.arc(sx, sy, R, 0, Math.PI*2);
                    mmCtx.strokeStyle = 'rgba(255,200,60,0.85)';
                    mmCtx.lineWidth = 1.5;
                    mmCtx.setLineDash([3, 3]);
                    mmCtx.stroke();
                    mmCtx.setLineDash([]);
                    // Symbole ?
                    mmCtx.font = 'bold 11px system-ui';
                    mmCtx.fillStyle = 'rgba(255,200,60,0.95)';
                    mmCtx.textAlign = 'center';
                    mmCtx.textBaseline = 'middle';
                    mmCtx.fillText('?', sx, sy);
                });
            });
            mmCtx.restore();

            // ── 7. CARTES COLLECTÉES (scintillement narratif) ──
            GEO_ZONES.forEach(geo => {
                geo.cards.forEach(slot => {
                    const card = allC.find(c => c.id === slot.id);
                    if (card && collectedCards.includes(slot.id))
                        drawCardChip(card, slot.x * mmW, slot.y * mmH);
                });
            });

            // ── 9. POINTS CACHÉS RÉVÉLÉS ──
            drawHiddenPoints(allC);

            // ── 9b. ACTEURS NARRATIFS ──
            drawMMActors();

            // ── 10. ANIMATION DÉBLOCAGE ──
            drawUnlockAnim();

            mmCtx.restore(); // fin du translate pan

            // ── 11. UI OVERLAY (hors pan) ──
            drawMinimap();
        }

        // Fonction drawPlacedLumens supprimée - les lumens révèlent maintenant le terrain via le masque de lumière

        function drawHiddenPoints(allC) {
            const lumenRadius = 55; // même rayon que le halo
            HIDDEN_POINTS.forEach(hp => {
                const hx = hp.x * mmW, hy = hp.y * mmH;
                // Vérifier si révélé par un lumen (ponctuel ou traînée)
                const revealed = revealedPoints.has(hp.id) || placedLumens.some(l => {
                    if (l.points) {
                        // Traînée : vérifier chaque point
                        return l.points.some(pt => {
                            const lx = pt.x * mmW, ly = pt.y * mmH;
                            return Math.hypot(hx - lx, hy - ly) <= lumenRadius;
                        });
                    } else {
                        // Lumen ponctuel
                        const lx = l.x * mmW, ly = l.y * mmH;
                        return Math.hypot(hx - lx, hy - ly) <= lumenRadius;
                    }
                });
                if (revealed) {
                    if (!revealedPoints.has(hp.id)) revealedPoints.add(hp.id);
                    // Point révélé — brillant
                    const grd = mmCtx.createRadialGradient(hx, hy, 0, hx, hy, 22);
                    grd.addColorStop(0, 'rgba(255,240,160,0.9)');
                    grd.addColorStop(1, 'rgba(255,200,50,0)');
                    mmCtx.fillStyle = grd;
                    mmCtx.beginPath();
                    mmCtx.arc(hx, hy, 22, 0, Math.PI * 2);
                    mmCtx.fill();
                    mmCtx.font = '16px system-ui';
                    mmCtx.textAlign = 'center';
                    mmCtx.textBaseline = 'middle';
                    mmCtx.fillText(hp.icon, hx, hy);
                    // Label
                    mmCtx.font = 'bold 8px system-ui';
                    mmCtx.fillStyle = 'rgba(255,230,100,0.9)';
                    mmCtx.fillText(hp.title, hx, hy + 18);
                } else {
                    // Point non révélé — imperceptible dans le noir
                    // (rien à dessiner — l'obscurité suffit)
                }
            });
        }

        function drawMinimap() {
            // Mini carte en bas à droite montrant position dans le monde
            const mW = 80, mH = 50, mX = mmViewW - mW - 10, mY = mmViewH - mH - 10;
            mmCtx.save();
            mmCtx.fillStyle = 'rgba(0,0,0,0.6)';
            mmCtx.strokeStyle = 'rgba(255,255,255,0.2)';
            mmCtx.lineWidth = 1;
            roundRect(mmCtx, mX, mY, mW, mH, 6);
            mmCtx.fill();
            mmCtx.stroke();
            // Viewport rect
            const vx = mX + (mmOffsetX / mmW) * mW;
            const vy = mY + (mmOffsetY / mmH) * mH;
            const vw = (mmViewW / mmW) * mW;
            const vh = (mmViewH / mmH) * mH;
            mmCtx.fillStyle = 'rgba(201,145,58,0.3)';
            mmCtx.strokeStyle = 'rgba(201,145,58,0.7)';
            mmCtx.lineWidth = 1;
            mmCtx.fillRect(vx, vy, vw, vh);
            mmCtx.strokeRect(vx, vy, vw, vh);
            mmCtx.restore();
        }

        function roundRect(ctx, x, y, w, h, r) {
            ctx.beginPath();
            ctx.moveTo(x+r, y);
            ctx.lineTo(x+w-r, y); ctx.arcTo(x+w, y, x+w, y+r, r);
            ctx.lineTo(x+w, y+h-r); ctx.arcTo(x+w, y+h, x+w-r, y+h, r);
            ctx.lineTo(x+r, y+h); ctx.arcTo(x, y+h, x, y+h-r, r);
            ctx.lineTo(x, y+r); ctx.arcTo(x, y, x+r, y, r);
            ctx.closePath();
        }

        // Relief topographique : courbes de niveau stylisées pour Fourvière (colline)
        function drawTerrainRelief() {
            const ctx = mmCtx;
            ctx.save();

            // Mer
            const seaGrd=ctx.createLinearGradient(0,0,mmW,mmH);
            seaGrd.addColorStop(0,'#527a90'); seaGrd.addColorStop(1,'#3d6070');
            ctx.fillStyle=seaGrd; ctx.fillRect(0,0,mmW,mmH);
            ctx.strokeStyle='rgba(255,255,255,0.11)'; ctx.lineWidth=1.0; ctx.lineCap='round';
            [[.08,.09],[.65,.07],[.85,.15],[.50,.35],[.92,.30],[.05,.55],
             [.78,.52],[.88,.72],[.35,.92],[.70,.88],[.04,.82],[.56,.60]].forEach(([wx,wy])=>{
                const x=wx*mmW,y=wy*mmH,w=mmW*.028;
                ctx.beginPath(); ctx.moveTo(x,y); ctx.bezierCurveTo(x+w*.3,y-2.5,x+w*.7,y+2.5,x+w,y); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(x+w*.1,y+4); ctx.bezierCurveTo(x+w*.4,y+1.5,x+w*.8,y+6,x+w*.9,y+4); ctx.stroke();
            });

            function isle(pts, fill, edgeW) {
                const EW=edgeW||mmW*.010;
                ctx.beginPath(); ctx.moveTo(pts[0][0]*mmW+EW,pts[0][1]*mmH+EW*1.4);
                for(let i=1;i<pts.length;i++) ctx.lineTo(pts[i][0]*mmW+EW,pts[i][1]*mmH+EW*1.4);
                ctx.closePath(); ctx.fillStyle='#2e1506'; ctx.fill();
                ctx.beginPath(); ctx.moveTo(pts[0][0]*mmW,pts[0][1]*mmH);
                for(let i=1;i<pts.length;i++) ctx.lineTo(pts[i][0]*mmW,pts[i][1]*mmH);
                ctx.closePath(); ctx.fillStyle=fill; ctx.fill();
                ctx.strokeStyle='#1a0b03'; ctx.lineWidth=2.2; ctx.lineJoin='round';
                ctx.beginPath(); ctx.moveTo(pts[0][0]*mmW,pts[0][1]*mmH);
                for(let i=1;i<pts.length;i++) ctx.lineTo(pts[i][0]*mmW,pts[i][1]*mmH);
                ctx.closePath(); ctx.stroke();
                ctx.save(); ctx.beginPath(); ctx.moveTo(pts[0][0]*mmW,pts[0][1]*mmH);
                for(let i=1;i<pts.length;i++) ctx.lineTo(pts[i][0]*mmW,pts[i][1]*mmH);
                ctx.closePath(); ctx.clip();
                ctx.strokeStyle='rgba(255,255,255,0.10)'; ctx.lineWidth=2.5;
                ctx.beginPath(); ctx.moveTo(pts[0][0]*mmW,pts[0][1]*mmH);
                for(let i=1;i<pts.length;i++) ctx.lineTo(pts[i][0]*mmW,pts[i][1]*mmH);
                ctx.closePath(); ctx.stroke(); ctx.restore();
            }

            const V='#7a9660', V2='#6e8a54', V3='#82a068', D='#a08840', D2='#907840';

            // Angleterre
            isle([[.02,.02],[.12,.02],[.12,.06],[.10,.12],[.06,.14],[.02,.10]], V2, mmW*.008);
            // Europe principale
            isle([[.16,.06],[.40,.04],[.50,.08],[.58,.14],[.62,.24],[.62,.42],[.58,.56],[.44,.62],[.28,.62],[.14,.58],[.10,.44],[.10,.24],[.14,.14]], V, mmW*.014);
            // Scandinavie
            isle([[.68,.02],[.96,.02],[.98,.10],[.96,.22],[.82,.24],[.68,.18],[.66,.10]], V3, mmW*.011);
            // Asie centrale
            isle([[.72,.28],[.98,.26],[.98,.46],[.88,.52],[.74,.50],[.70,.40],[.70,.32]], V3, mmW*.012);
            // Chine
            isle([[.80,.58],[.98,.56],[.98,.74],[.88,.78],[.78,.72],[.78,.62]], V2, mmW*.011);
            // Inde
            isle([[.78,.84],[.96,.82],[.96,.96],[.84,.98],[.76,.96],[.76,.88]], V2, mmW*.010);
            // Grece
            isle([[.44,.68],[.68,.66],[.70,.76],[.64,.82],[.44,.82],[.42,.74]], D2, mmW*.010);
            // Egypte
            isle([[.42,.86],[.72,.84],[.72,.96],[.52,.98],[.40,.96],[.40,.88]], D, mmW*.010);
            // Maroc/Afrique Nord-Ouest
            isle([[.02,.68],[.30,.66],[.32,.72],[.30,.92],[.18,.98],[.02,.96],[.02,.72]], D, mmW*.012);

            // Alpes
            function mont(x,y,s,snow){
                ctx.fillStyle='rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.moveTo(x+s*.2,y+s*.9); ctx.lineTo(x+s,y+s); ctx.lineTo(x-s*.1,y+s); ctx.closePath(); ctx.fill();
                ctx.fillStyle='#506638'; ctx.beginPath(); ctx.moveTo(x,y-s); ctx.lineTo(x+s,y+s); ctx.lineTo(x,y+s); ctx.closePath(); ctx.fill();
                ctx.fillStyle=snow?'#728a50':'#607840'; ctx.beginPath(); ctx.moveTo(x,y-s); ctx.lineTo(x-s,y+s); ctx.lineTo(x,y+s); ctx.closePath(); ctx.fill();
                if(snow){
                    ctx.fillStyle='#dde4ee'; ctx.beginPath(); ctx.moveTo(x,y-s); ctx.lineTo(x-s*.30,y-s*.32); ctx.lineTo(x+s*.30,y-s*.32); ctx.closePath(); ctx.fill();
                    ctx.strokeStyle='#1a0b03'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(x,y-s); ctx.lineTo(x-s*.30,y-s*.32); ctx.lineTo(x+s*.30,y-s*.32); ctx.closePath(); ctx.stroke();
                }
                ctx.strokeStyle='#1a0b03'; ctx.lineWidth=1.6; ctx.lineJoin='round';
                ctx.beginPath(); ctx.moveTo(x-s,y+s); ctx.lineTo(x,y-s); ctx.lineTo(x+s,y+s); ctx.closePath(); ctx.stroke();
            }
            const ms=mmW*.019;
            mont(mmW*.370,mmH*.300,ms*1.2,true); mont(mmW*.350,mmH*.314,ms*.94,true);
            mont(mmW*.390,mmH*.310,ms*.88,true); mont(mmW*.360,mmH*.326,ms*.74,false);
            mont(mmW*.380,mmH*.324,ms*.70,false);
            mont(mmW*.138,mmH*.360,ms*.80,true); mont(mmW*.120,mmH*.374,ms*.66,false);
            mont(mmW*.156,mmH*.368,ms*.62,false);

            // Sapins
            function sapin(tx,ty,s){
                const x=tx*mmW,y=ty*mmH;
                ctx.fillStyle='rgba(0,0,0,0.08)'; ctx.beginPath(); ctx.ellipse(x+s*.08,y+s*.18,s*.36,s*.09,0,0,Math.PI*2); ctx.fill();
                ctx.fillStyle='#5a3810'; ctx.strokeStyle='#1a0b03'; ctx.lineWidth=.9;
                ctx.beginPath(); ctx.rect(x-s*.11,y,s*.22,s*.30); ctx.fill(); ctx.stroke();
                const cols=['#2a5012','#335e18','#3d6e20'];
                [[0,0,1.0],[-.04,-.30,.82],[-.07,-.54,.64]].forEach(([ox,oy,sc],li)=>{
                    ctx.fillStyle=cols[li]; ctx.strokeStyle='#1a0b03'; ctx.lineWidth=1.0;
                    const w=s*sc,h=s*sc*1.14;
                    ctx.beginPath(); ctx.moveTo(x+ox*s-w,y+oy*s); ctx.lineTo(x+ox*s,y+oy*s-h); ctx.lineTo(x+ox*s+w,y+oy*s);
                    ctx.closePath(); ctx.fill(); ctx.stroke();
                });
            }
            const ts=mmW*.017;
            [[.450,.200],[.470,.216],[.488,.204],[.456,.232]].forEach(([tx,ty])=>sapin(tx,ty,ts));
            [[.720,.060],[.748,.042],[.764,.070],[.736,.082],[.780,.056]].forEach(([tx,ty])=>sapin(tx,ty,ts*.9));
            [[.240,.160],[.258,.148],[.276,.160]].forEach(([tx,ty])=>sapin(tx,ty,ts*.80));
            [[.160,.280],[.178,.294],[.152,.300]].forEach(([tx,ty])=>sapin(tx,ty,ts*.78));
            [[.520,.360],[.534,.374],[.548,.362]].forEach(([tx,ty])=>sapin(tx,ty,ts*.75));
            [[.860,.100],[.880,.082],[.898,.096],[.874,.114]].forEach(([tx,ty])=>sapin(tx,ty,ts*.85));

            // Lyon
            const lx=mmW*.220,ly=mmH*.400;
            const halo=ctx.createRadialGradient(lx,ly,0,lx,ly,mmW*.046);
            halo.addColorStop(0,'rgba(240,190,40,0.38)'); halo.addColorStop(1,'rgba(240,190,40,0)');
            ctx.fillStyle=halo; ctx.beginPath(); ctx.arc(lx,ly,mmW*.046,0,Math.PI*2); ctx.fill();
            ctx.save(); ctx.translate(lx,ly);
            const sr=mmW*.017,ir=mmW*.007;
            ctx.beginPath();
            for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,r=i%2===0?sr:ir;i===0?ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r):ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
            ctx.closePath(); ctx.fillStyle='#d49018'; ctx.fill(); ctx.strokeStyle='#1a0b03'; ctx.lineWidth=1.3; ctx.stroke();
            ctx.beginPath(); ctx.arc(0,0,ir*.9,0,Math.PI*2); ctx.fillStyle='#b82020'; ctx.fill(); ctx.strokeStyle='#1a0b03'; ctx.lineWidth=.8; ctx.stroke();
            ctx.restore();
            ctx.font=`bold ${mmW*.024}px Georgia,serif`; ctx.textAlign='center'; ctx.textBaseline='top';
            ctx.strokeStyle='rgba(180,220,140,0.85)'; ctx.lineWidth=3.5; ctx.strokeText('Lyon',lx,ly+mmW*.022);
            ctx.fillStyle='#1a0b03'; ctx.fillText('Lyon',lx,ly+mmW*.022);

            // Grille discrete
            ctx.strokeStyle='rgba(255,255,255,0.05)'; ctx.lineWidth=.5; ctx.setLineDash([3,12]);
            for(let i=1;i<6;i++){ctx.beginPath();ctx.moveTo(mmW*(i/6),0);ctx.lineTo(mmW*(i/6),mmH);ctx.stroke();}
            for(let i=1;i<7;i++){ctx.beginPath();ctx.moveTo(0,mmH*(i/7));ctx.lineTo(mmW,mmH*(i/7));ctx.stroke();}
            ctx.setLineDash([]);

            // Vignette
            const v=ctx.createRadialGradient(mmW*.5,mmH*.5,mmW*.2,mmW*.5,mmH*.5,mmW*.85);
            v.addColorStop(0,'rgba(0,0,0,0)'); v.addColorStop(.65,'rgba(0,15,30,.14)'); v.addColorStop(1,'rgba(0,8,20,.58)');
            ctx.fillStyle=v; ctx.fillRect(0,0,mmW,mmH);
            ctx.strokeStyle='#1a0b03'; ctx.lineWidth=4; ctx.strokeRect(3,3,mmW-6,mmH-6);
            ctx.strokeStyle='rgba(255,255,255,0.10)'; ctx.lineWidth=1.5; ctx.strokeRect(7,7,mmW-14,mmH-14);
            ctx.restore();
        }

        function drawLandmarks() {
            const ctx = mmCtx;
            // Rose des vents
            const rx=mmW*.92, ry=mmH*.07, rs=mmW*.024;
            ctx.save(); ctx.globalAlpha=0.55;
            [[0,-1],[1,0],[0,1],[-1,0]].forEach(([dx,dy],i)=>{
                ctx.beginPath(); ctx.moveTo(rx+dx*rs,ry+dy*rs); ctx.lineTo(rx+dy*rs*.35,ry-dx*rs*.35); ctx.lineTo(rx-dx*rs*.32,ry-dy*rs*.32); ctx.lineTo(rx-dy*rs*.35,ry+dx*rs*.35); ctx.closePath();
                ctx.fillStyle=i%2===0?'#8a6030':'#d4b070'; ctx.fill(); ctx.strokeStyle='rgba(100,70,30,.5)'; ctx.lineWidth=.6; ctx.stroke();
            });
            ctx.beginPath(); ctx.arc(rx,ry,rs*.18,0,Math.PI*2); ctx.fillStyle='#c8a050'; ctx.fill();
            ctx.globalAlpha=.65; ctx.font=`bold ${rs*.55}px serif`; ctx.fillStyle='#5a3a10'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('N',rx,ry-rs*1.25);
            ctx.restore();
            // Titre
            ctx.save(); ctx.globalAlpha=.38; ctx.font=`italic ${mmW*.026}px serif`; ctx.fillStyle='#7a4e20'; ctx.textAlign='center'; ctx.textBaseline='bottom'; ctx.fillText('Carta Memorialis · Lyon',mmW*.5,mmH*.975); ctx.restore();
        }

        function drawCardChip(card, x, y) {
            const isCollected = collectedCards.includes(card.id);
            const zones = getCardZones(card.id);
            const primaryColor = zones.length > 0 ? zones[0].color : '#6b7280';
            const rgb = hexToRgb(primaryColor);
            const level = cardLevels[card.id]?.level || 0;
            const R = 13;

            if (isCollected) {
                const pulse = 0.55 + 0.45 * Math.sin(mmTime * 2.0 + x * 0.05);

                // Si carte partagée (card11) : second anneau de la deuxième couleur
                if (zones.length > 1) {
                    const rgb2 = hexToRgb(zones[1].color);
                    mmCtx.beginPath();
                    mmCtx.arc(x, y, R + 6, 0, Math.PI * 2);
                    mmCtx.strokeStyle = 'rgba(' + rgb2 + ',' + (0.55 * pulse) + ')';
                    mmCtx.lineWidth = 1.5;
                    mmCtx.stroke();
                }

                // Halo
                const halo = mmCtx.createRadialGradient(x, y, R * 0.4, x, y, R + 11);
                halo.addColorStop(0, 'rgba(' + rgb + ',' + (0.38 * pulse) + ')');
                halo.addColorStop(1, 'rgba(' + rgb + ',0)');
                mmCtx.fillStyle = halo;
                mmCtx.beginPath();
                mmCtx.arc(x, y, R + 11, 0, Math.PI * 2);
                mmCtx.fill();

                // Corps
                const grd = mmCtx.createRadialGradient(x - R * 0.3, y - R * 0.3, 1, x, y, R);
                grd.addColorStop(0, 'rgba(' + rgb + ',0.92)');
                grd.addColorStop(1, 'rgba(' + rgb + ',0.50)');
                mmCtx.fillStyle = grd;
                mmCtx.beginPath();
                mmCtx.arc(x, y, R, 0, Math.PI * 2);
                mmCtx.fill();

                // Bordure (dorée si niveau max)
                mmCtx.strokeStyle = level >= 3 ? 'rgba(251,191,36,0.9)' : 'rgba(' + rgb + ',0.9)';
                mmCtx.lineWidth = level >= 3 ? 2 : 1.5;
                mmCtx.stroke();

                // Icône selon type
                const typeIcon = card.type === 'Personnage' ? '👤' : card.type === 'Objet' ? '⬛' : '🏛️';
                mmCtx.font = '9px system-ui';
                mmCtx.textAlign = 'center';
                mmCtx.textBaseline = 'middle';
                mmCtx.fillStyle = 'rgba(255,255,255,0.9)';
                mmCtx.fillText(typeIcon, x, y);

                // Nom court sous la carte
                const shortName = card.name.length > 13 ? card.name.slice(0, 12) + '…' : card.name;
                mmCtx.font = level >= 3 ? 'bold 7px system-ui' : '7px system-ui';
                mmCtx.fillStyle = level >= 3 ? 'rgba(251,191,36,0.9)' : 'rgba(' + rgb + ',0.85)';
                mmCtx.fillText(shortName, x, y + R + 8);

                // Indicateur de niveau
                if (level > 0) {
                    const lvlColor = level >= 3 ? '#fbbf24' : level >= 2 ? '#a78bfa' : '#60a5fa';
                    mmCtx.beginPath();
                    mmCtx.arc(x + R - 1, y - R + 1, 3, 0, Math.PI * 2);
                    mmCtx.fillStyle = lvlColor;
                    mmCtx.fill();
                }
            } else {
                // Fantôme
                mmCtx.beginPath();
                mmCtx.arc(x, y, R * 0.8, 0, Math.PI * 2);
                mmCtx.strokeStyle = 'rgba(255,255,255,0.14)';
                mmCtx.lineWidth = 1;
                mmCtx.setLineDash([3, 3]);
                mmCtx.stroke();
                mmCtx.setLineDash([]);
                mmCtx.fillStyle = 'rgba(255,255,255,0.04)';
                mmCtx.fill();
                mmCtx.font = '9px system-ui';
                mmCtx.fillStyle = 'rgba(255,255,255,0.18)';
                mmCtx.textAlign = 'center';
                mmCtx.textBaseline = 'middle';
                mmCtx.fillText('?', x, y);
            }
        }

        // ── Animation déblocage ──
        function triggerUnlockAnim(zone) {
            mindmapState.unlockAnim = { zoneId: zone.id, startTime: mmTime, color: zone.color };
            setTimeout(() => renderGrappeBar(), 50);
        }

        function drawUnlockAnim() {
            const anim = mindmapState.unlockAnim;
            if (!anim) return;
            const elapsed = mmTime - anim.startTime;
            if (elapsed > 1.8) { mindmapState.unlockAnim = null; return; }
            const t = elapsed / 1.8;
            const rgb = hexToRgb(anim.color);
            mmCtx.fillStyle = 'rgba(' + rgb + ',' + ((1 - t) * 0.10) + ')';
            mmCtx.fillRect(0, 0, mmW, mmH);
            if (t < 0.7) {
                const zone = MINDMAP_ZONES.find(z => z.id === anim.zoneId);
                const ta = t < 0.3 ? t / 0.3 : (0.7 - t) / 0.4;
                mmCtx.save();
                mmCtx.globalAlpha = ta;
                mmCtx.font = 'bold 14px system-ui';
                mmCtx.fillStyle = 'rgb(' + rgb + ')';
                mmCtx.textAlign = 'center';
                mmCtx.textBaseline = 'middle';
                mmCtx.fillText((zone ? zone.icon + ' ' : '') + (zone ? zone.title : ''), mmW / 2, mmH * 0.45);
                mmCtx.restore();
            }
        }

