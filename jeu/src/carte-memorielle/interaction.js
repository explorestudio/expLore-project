        // ══════════════════════════════════════════════════════════════
        // INTERACTION
        // ══════════════════════════════════════════════════════════════

        function mmGetTapTarget(px, py) {
            const allC = Object.values(COLLECTIONS).flatMap(c => c.cards);
            // 1. Cartes (priorité)
            for (const geo of GEO_ZONES) {
                for (const slot of geo.cards) {
                    if (Math.hypot(px - slot.x * mmW, py - slot.y * mmH) < 20) {
                        const card = allC.find(c => c.id === slot.id);
                        if (card) return { type: 'card', card };
                    }
                }
            }
            // 2. Zone géo (tap fond)
            for (const geo of GEO_ZONES) {
                const pts = geo.shape.map(([nx, ny]) => [nx * mmW, ny * mmH]);
                if (pointInPolygon(px, py, pts)) return { type: 'geo', geo };
            }
            return null;
        }

        function pointInPolygon(px, py, pts) {
            let inside = false;
            for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
                const [xi, yi] = pts[i], [xj, yj] = pts[j];
                if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi))
                    inside = !inside;
            }
            return inside;
        }

        function handleCardTap(card) {
            if (collectedCards.includes(card.id)) {
                // Ne pas fermer la mindmap — elle sert de fond flouté
                const ms = document.getElementById('mindmapScreen');
                if (ms) ms.style.pointerEvents = 'none';
                _cardDetailSource = 'mindmap';
                setTimeout(() => openCardDetail(card), 80);
            }
        }

        function handleGeoTap(geo) {
            // Les grappes narratives ne sont accessibles que via la barre en bas
        }

        // Détection du survol des landmarks
        let mmOnHover = function(e) {
            if (mmIsPanning || mmLumenMode) return;
            const rect = mmCanvas.getBoundingClientRect();
            const px = (e.clientX - rect.left) + mmOffsetX;
            const py = (e.clientY - rect.top) + mmOffsetY;
            
            let foundLandmark = null;
            LANDMARKS.forEach(lm => {
                if (!lm.interactive) return;
                const lx = mmW * lm.x, ly = mmH * lm.y;
                const dist = Math.hypot(px - lx, py - ly);
                if (dist <= lm.size * 1.2) { // Zone de détection agrandie (120% de la taille)
                    foundLandmark = lm.id;
                }
            });
            
            hoveredLandmark = foundLandmark;
            mmCanvas.style.cursor = foundLandmark ? 'pointer' : 'grab';
        };

        let mmOnClick = function(e) {
            if (mmIsPanning) return;
            const rect = mmCanvas.getBoundingClientRect();
            const px = (e.clientX - rect.left) / mmScale + mmOffsetX;
            const py = (e.clientY - rect.top) / mmScale + mmOffsetY;
            if (mmLumenMode) return;

            const t = mmGetTapTarget(px, py);
            if (!t) return;
            if (t.type === 'card') handleCardTap(t.card);
            else if (t.type === 'geo') handleGeoTap(t.geo);
            else if (t.type === 'hidden') showHiddenPoint(t.hp);
        };
        
        let mmMouseDown = function(e) {
            if (mmLumenSeq && mmLumenSeq.locked) return;
            if (mmLumenMode) {
                // Mode lumen actif : préparer le mode pinceau
                const rect = mmCanvas.getBoundingClientRect();
                const px = (e.clientX - rect.left) / mmScale + mmOffsetX;
                const py = (e.clientY - rect.top) / mmScale + mmOffsetY;
                mmBrushMode = true;
                mmBrushPoints = [{ x: px / mmW, y: py / mmH }];
                mmLastBrushX = px;
                mmLastBrushY = py;
                mmCanvas.addEventListener('mousemove', mmBrushMove);
                mmCanvas.addEventListener('mouseup', mmBrushUp);
                return;
            }
            mmIsPanning = false;
            mmPanStartX = e.clientX; mmPanStartY = e.clientY;
            mmPanStartOX = mmOffsetX; mmPanStartOY = mmOffsetY;
            mmCanvas.style.cursor = 'grabbing';
            mmCanvas.addEventListener('mousemove', mmMouseMove);
            mmCanvas.addEventListener('mouseup', mmMouseUp);
        };
        
        let mmBrushMove = function(e) {
            if (!mmBrushMode) return;
            const rect = mmCanvas.getBoundingClientRect();
            const px = (e.clientX - rect.left) + mmOffsetX;
            const py = (e.clientY - rect.top) + mmOffsetY;
            
            // Ajouter un point tous les 15px pour éviter trop de points
            const dist = Math.hypot(px - mmLastBrushX, py - mmLastBrushY);
            if (dist >= 15) {
                mmBrushPoints.push({ x: px / mmW, y: py / mmH });
                mmLastBrushX = px;
                mmLastBrushY = py;
            }
        };
        
        let mmBrushUp = function(e) {
            mmCanvas.removeEventListener('mousemove', mmBrushMove);
            mmCanvas.removeEventListener('mouseup', mmBrushUp);
            
            if (mmBrushMode && mmBrushPoints.length > 0) {
                // Calculer le coût en lumens (1 lumen par 50px de traînée)
                let totalDist = 0;
                for (let i = 1; i < mmBrushPoints.length; i++) {
                    const dx = (mmBrushPoints[i].x - mmBrushPoints[i-1].x) * mmW;
                    const dy = (mmBrushPoints[i].y - mmBrushPoints[i-1].y) * mmH;
                    totalDist += Math.hypot(dx, dy);
                }
                const lumenCost = Math.max(1, Math.ceil(totalDist / 50));
                
                if (mmBrushPoints.length === 1) {
                    // Clic simple (pas de glissement) = 1 lumen ponctuel
                    placeLumen(mmBrushPoints[0].x, mmBrushPoints[0].y);
                } else if (bagInv.lumens >= lumenCost) {
                    // Traînée = consommer les lumens et sauvegarder
                    bagInv.lumens -= lumenCost;
                    placedLumens.push({ points: mmBrushPoints });
                    saveProgress();
                    updateLumenBtn();
                    checkLumenReveals();
                } else {
                    // Pas assez de lumens
                    alert(TF('Cette traînée coûte %1 lumens, mais vous n\'en avez que %2.', lumenCost, bagInv.lumens));
                }
            }
            
            mmBrushMode = false;
            mmBrushPoints = [];
            mmCanvas.style.cursor = mmLumenMode ? 'crosshair' : 'grab';
        };
        
        let mmMouseMove = function(e) {
            const dx = e.clientX - mmPanStartX;
            const dy = e.clientY - mmPanStartY;
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) mmIsPanning = true;
            mmOffsetX = Math.max(0, Math.min(mmW - mmViewW, mmPanStartOX - dx));
            mmOffsetY = Math.max(0, Math.min(mmH - mmViewH, mmPanStartOY - dy));
        };
        let mmMouseUp = function(e) {
            mmCanvas.removeEventListener('mousemove', mmMouseMove);
            mmCanvas.removeEventListener('mouseup', mmMouseUp);
            setTimeout(() => { mmIsPanning = false; }, 10);
            mmCanvas.style.cursor = mmLumenMode ? 'crosshair' : 'grab';
        };
        let mmOnTouchStart = function(e) {
            if (mmLumenSeq && mmLumenSeq.locked) { e.preventDefault(); return; }
            e.preventDefault();
            if (e.touches.length === 1) {
                mmTouchStartX = e.touches[0].clientX;
                mmTouchStartY = e.touches[0].clientY;
                mmPanStartX = e.touches[0].clientX; mmPanStartY = e.touches[0].clientY;
                mmPanStartOX = mmOffsetX; mmPanStartOY = mmOffsetY;
                mmPinchStartDist = 0;
            } else if (e.touches.length === 2) {
                const t0 = e.touches[0], t1 = e.touches[1];
                mmPinchStartDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
                mmPinchStartScale = mmScale;
            }
        };
        let mmOnTouchMove = function(e) {
            e.preventDefault();
            if (e.touches.length === 1) {
                const dx = e.touches[0].clientX - mmPanStartX;
                const dy = e.touches[0].clientY - mmPanStartY;
                mmOffsetX = mmPanStartOX - dx / mmScale;
                mmOffsetY = mmPanStartOY - dy / mmScale;
                mmClampPan();
            } else if (e.touches.length === 2) {
                // Pinch-to-zoom
                const t0 = e.touches[0], t1 = e.touches[1];
                const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
                if (mmPinchStartDist > 0) {
                    const newScale = mmPinchStartScale * (dist / mmPinchStartDist);
                    const pivotX = (t0.clientX + t1.clientX) / 2 - mmCanvas.getBoundingClientRect().left;
                    const pivotY = (t0.clientY + t1.clientY) / 2 - mmCanvas.getBoundingClientRect().top;
                    mmApplyZoom(newScale, pivotX, pivotY);
                }
            }
        };
        let mmOnTouchEnd = function(e) {
            const dx = Math.abs(e.changedTouches[0].clientX - mmTouchStartX);
            const dy = Math.abs(e.changedTouches[0].clientY - mmTouchStartY);
            if (dx > 12 || dy > 12) return; // c'était un pan, pas un tap
            const rect = mmCanvas.getBoundingClientRect();
            const px = (e.changedTouches[0].clientX - rect.left) / mmScale + mmOffsetX;
            const py = (e.changedTouches[0].clientY - rect.top) / mmScale + mmOffsetY;
            if (mmLumenMode) { placeLumen(px / mmW, py / mmH); return; }
            const t = mmGetTapTarget(px, py);
            if (!t) return;
            if (t.type === 'card') handleCardTap(t.card);
            else if (t.type === 'geo') handleGeoTap(t.geo);
            else if (t.type === 'hidden') showHiddenPoint(t.hp);
        };


        // ── Déposer un lumen ──
        function placeLumen(nx, ny) {
            if (bagInv.lumens <= 0) {
                mmLumenMode = false;
                updateLumenBtn();
                mmCanvas.style.cursor = 'grab';
                return;
            }
            placedLumens.push({ x: nx, y: ny });
            bagInv.lumens--;
            saveProgress();
            
            // NOUVEAU : Garder le mode actif s'il reste des lumens
            if (bagInv.lumens > 0) {
                // Le mode reste actif, juste mettre à jour le compteur
                updateLumenBtn();
            } else {
                // Plus de lumens, désactiver le mode
                mmLumenMode = false;
                updateLumenBtn();
                mmCanvas.style.cursor = 'grab';
            }
            
            // Vérifier points révélés
            checkLumenReveals();
        }

        function checkLumenReveals() {
            const lumenRadiusNorm = 55 / mmW; // rayon en coords normalisées
            HIDDEN_POINTS.forEach(hp => {
                if (revealedPoints.has(hp.id)) return;
                const revealed = placedLumens.some(l => {
                    if (l.points) {
                        // Traînée : vérifier chaque point
                        return l.points.some(pt => 
                            Math.hypot(hp.x - pt.x, hp.y - pt.y) <= lumenRadiusNorm * (mmW / mmH) * 1.5
                        );
                    } else {
                        // Lumen ponctuel
                        return Math.hypot(hp.x - l.x, hp.y - l.y) <= lumenRadiusNorm * (mmW / mmH) * 1.5;
                    }
                });
                if (revealed) {
                    revealedPoints.add(hp.id);
                    showHiddenPoint(hp);
                }
            });
        }

        function showHiddenPoint(hp) {
            // Réutiliser le fragment panel
            document.getElementById('fragmentZoneLabel').textContent = '✦ DÉCOUVERTE';
            document.getElementById('fragmentTitle').textContent = hp.title;
            document.getElementById('fragmentTitle').style.cursor = 'default';
            document.getElementById('fragmentTitle').style.textDecoration = 'none';
            document.getElementById('fragmentTitle').onclick = null;
            document.getElementById('fragmentText').textContent = hp.text;
            const hint = document.getElementById('fragmentLockedHint');
            hint.style.display = 'none';
            document.getElementById('fragmentPanel').classList.add('show');
        }

        function updateLumenBtn() {
            const el = document.getElementById('lumenCountVal');
            if (el) el.textContent = autoLumens.length + pendingAutoLumens;
        }

        function showFragmentForZone(zone) {
            const isUnlocked = mindmapState.unlockedSubstories.has(zone.id);
            const isWhispered = isZoneWhispered(zone);
            if (zone.isMeta && isUnlocked) { openSubstory(zone); return; }
            document.getElementById('fragmentZoneLabel').textContent = zone.title.toUpperCase();
            document.getElementById('fragmentTitle').textContent = isUnlocked ? zone.title : (isWhispered ? '...' : '???');
            document.getElementById('fragmentText').textContent = isUnlocked ? zone.text : (isWhispered ? zone.whisper : 'Collectez les cartes de cette histoire pour révéler ce fragment.');
            const hint = document.getElementById('fragmentLockedHint');
            if (isUnlocked) {
                hint.style.display = 'none';
                document.getElementById('fragmentTitle').onclick = () => openSubstory(zone);
                document.getElementById('fragmentTitle').style.cursor = 'pointer';
                document.getElementById('fragmentTitle').style.textDecoration = 'underline dotted';
            } else {
                hint.style.display = 'block';
                hint.textContent = isWhispered ? 'Continuez à explorer pour révéler ce fragment...' : 'Histoire non encore découverte.';
                document.getElementById('fragmentTitle').onclick = null;
                document.getElementById('fragmentTitle').style.cursor = 'default';
                document.getElementById('fragmentTitle').style.textDecoration = 'none';
            }
            document.getElementById('fragmentPanel').classList.add('show');
        }

        function closeFragmentPanel() {
            document.getElementById('fragmentPanel').classList.remove('show');
        }


        // ── Helpers ──
        function hexToRgb(hex) {
            if (!hex || hex[0] !== '#') return '167,139,250';
            const r = parseInt(hex.slice(1,3),16);
            const g = parseInt(hex.slice(3,5),16);
            const b = parseInt(hex.slice(5,7),16);
            return `${r},${g},${b}`;
        }

        function openSubstory(sub) {
            if (sub.isMeta && sub.cinematique) {
                openMetaCinematique(sub);
                return;
            }
            const art = document.getElementById('substoryModalArt');
            art.style.background = sub.artBg;
            art.innerHTML = '<span style="font-size:54px">' + sub.icon + '</span>';
            document.getElementById('substoryModalTitle').textContent = sub.title;
            const media = document.getElementById('substoryModalMedia');
            media.innerHTML = (sub.mediaTypes || []).map(m => '<div class="substory-media-chip">' + m + '</div>').join('');
            document.getElementById('substoryModalText').textContent = sub.text;
            document.getElementById('substoryModal').classList.add('show');
        }

        function openMetaCinematique(sub) {
            const el = document.getElementById('metaCinematique');
            el.style.display = 'flex';
            // Reset et lancer
            const canvas = document.getElementById('metaAnimCanvas');
            setTimeout(() => {
                canvas.width = canvas.offsetWidth;
                canvas.height = canvas.offsetHeight;
                runMetaAnimation(canvas, sub);
            }, 50);
        }

        function closeMetaCinematique() {
            document.getElementById('metaCinematique').style.display = 'none';
        }

        function runMetaAnimation(canvas, sub) {
            const ctx = canvas.getContext('2d');
            canvas.width = canvas.offsetWidth;
            canvas.height = canvas.offsetHeight;
            const W = canvas.width, H = canvas.height;

            // Les 4 couleurs des grappes
            const zones = MINDMAP_ZONES.filter(z => !z.isMeta);
            const cx = W / 2, cy = H * 0.42;
            const radius = Math.min(W, H) * 0.28;

            let frame = 0;
            const totalFrames = 420; // ~7s à 60fps
            let animId;

            // Phrases de la cinématique
            const phrases = [
                { text: 'Observer le monde.', start: 0,   end: 80,  zone: 0 },
                { text: 'Le représenter.',     start: 80,  end: 160, zone: 1 },
                { text: 'Bâtir des lieux pour le garder.', start: 160, end: 250, zone: 2 },
                { text: 'Trouver des passeurs.', start: 250, end: 330, zone: 3 },
                { text: 'Ce que nous transmettons.', start: 330, end: 420, zone: -1 },
            ];

            function easeInOut(t) { return t < 0.5 ? 2*t*t : -1+(4-2*t)*t; }

            function draw() {
                ctx.clearRect(0, 0, W, H);

                // Fond dégradé
                const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, H);
                bg.addColorStop(0, '#1a0a2e');
                bg.addColorStop(1, '#050510');
                ctx.fillStyle = bg;
                ctx.fillRect(0, 0, W, H);

                const t = frame / totalFrames;

                // Dessiner les orbites des 4 grappes qui convergent vers le centre
                zones.forEach((zone, i) => {
                    const angle = (i / zones.length) * Math.PI * 2 - Math.PI / 2;
                    // Convergence progressive
                    const converge = Math.min(1, Math.max(0, (t - 0.1) / 0.7));
                    const dist = radius * (1 - easeInOut(converge) * 0.85);
                    const x = cx + Math.cos(angle) * dist;
                    const y = cy + Math.sin(angle) * dist;

                    // Orbe de la grappe
                    const orbSize = 18 + converge * 8;
                    const alpha = 0.3 + converge * 0.5;
                    ctx.beginPath();
                    ctx.arc(x, y, orbSize, 0, Math.PI * 2);
                    const grad = ctx.createRadialGradient(x, y, 0, x, y, orbSize);
                    grad.addColorStop(0, zone.color + 'ff');
                    grad.addColorStop(1, zone.color + '00');
                    ctx.fillStyle = grad;
                    ctx.globalAlpha = alpha;
                    ctx.fill();
                    ctx.globalAlpha = 1;

                    // Ligne vers le centre
                    if (converge > 0.1) {
                        ctx.beginPath();
                        ctx.moveTo(x, y);
                        ctx.lineTo(cx, cy);
                        ctx.strokeStyle = zone.color;
                        ctx.lineWidth = 1;
                        ctx.globalAlpha = converge * 0.4;
                        ctx.stroke();
                        ctx.globalAlpha = 1;
                    }

                    // Label de la grappe
                    if (t < 0.75) {
                        ctx.font = 'bold 9px system-ui';
                        ctx.fillStyle = zone.color;
                        ctx.globalAlpha = Math.min(1, converge * 2) * (1 - Math.max(0, (t - 0.6) / 0.15));
                        ctx.textAlign = 'center';
                        const labelY = y + (Math.sin(angle) > 0 ? orbSize + 14 : -(orbSize + 6));
                        ctx.fillText(zone.title, x, labelY);
                        ctx.globalAlpha = 1;
                    }
                });

                // Étoile centrale qui grandit
                if (t > 0.5) {
                    const starT = (t - 0.5) / 0.5;
                    const starSize = easeInOut(starT) * 40;
                    const starAlpha = easeInOut(starT);
                    ctx.font = `${Math.round(starSize)}px system-ui`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.globalAlpha = starAlpha;
                    ctx.fillText('✨', cx, cy);
                    ctx.globalAlpha = 1;
                }

                // Texte actuel
                const phrase = phrases.find(p => frame >= p.start && frame < p.end);
                if (phrase) {
                    const progress = (frame - phrase.start) / (phrase.end - phrase.start);
                    const fadeIn = Math.min(1, progress * 5);
                    const fadeOut = Math.max(0, 1 - (progress - 0.7) * 4);
                    const opacity = fadeIn * fadeOut;
                    const color = phrase.zone >= 0 ? zones[phrase.zone].color : '#fbbf24';
                    ctx.font = 'bold 16px system-ui';
                    ctx.fillStyle = color;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.globalAlpha = opacity;
                    ctx.fillText(phrase.text, W / 2, H * 0.78);
                    ctx.globalAlpha = 1;
                }

                // Titre final
                if (t > 0.85) {
                    const titleT = (t - 0.85) / 0.15;
                    ctx.font = 'bold 13px system-ui';
                    ctx.fillStyle = '#fbbf24';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.globalAlpha = easeInOut(titleT);
                    ctx.fillText(sub.title, W / 2, H * 0.88);
                    ctx.globalAlpha = 1;
                }

                frame++;
                if (frame < totalFrames) {
                    animId = requestAnimationFrame(draw);
                }
            }
            if (animId) cancelAnimationFrame(animId);
            draw();
        }

        function closeEchoTutoToast() {
            document.getElementById('echoTutoToast').style.display = 'none';
        }
        function openEchoesFromToast() {
            closeEchoTutoToast();
            _bagCat = 0; _bagSel = null;
            document.getElementById('bagScreen').classList.add('show');
            _bagRender();
        }

        function openScrapLightbox(entryId) {
            var el = document.getElementById(entryId);
            if (!el) return;
            try {
                var data = JSON.parse(el.textContent);
                document.getElementById('scrapLbDate').textContent  = data.date  || '';
                // Afficher la photo comme image si c'est un data URI ou une URL
                var photoEl = document.getElementById('scrapLbPhoto');
                if (data.photo && (data.photo.startsWith('data:') || data.photo.startsWith('http'))) {
                    photoEl.innerHTML = '<img src="' + data.photo + '" style="width:100%;height:auto;display:block;border-radius:4px;margin-bottom:8px;">';
                } else {
                    photoEl.textContent = data.photo || '';
                }
                document.getElementById('scrapLbText').textContent  = data.text  || '';
                var audioEl = document.getElementById('scrapLbAudio');
                audioEl.textContent = data.audio ? '♪ ' + data.audio : '';
                audioEl.style.display = data.audio ? 'flex' : 'none';

                var n2El = document.getElementById('scrapLbN2');
                if (n2El) {
                    n2El.innerHTML = '';
                    if (data.echoContent && selectedCard) {
                        var st         = SUPERTYPES[selectedCard.supertype] || {};
                        var isUnlocked = bagInv.echoFoldersUnlocked && bagInv.echoFoldersUnlocked[data.id];
                        var qty        = bagInv.echos[selectedCard.supertype] || 0;
                        if (isUnlocked) {
                            n2El.innerHTML = _n2ContentHtml(st, data.echoContent, false);
                        } else {
                            var disabled = qty <= 0 ? 'opacity:0.45;cursor:default;pointer-events:none;' : 'cursor:pointer;';
                            n2El.innerHTML =
                                '<div style="margin-top:16px;">'
                                + '<div style="font-size:10px;font-family: var(--font-corps);font-style:italic;'
                                + 'color:#92400e;opacity:0.7;margin-bottom:8px;text-align:center;">'
                                + 'Fragment scellé</div>'
                                + '<div onclick="unlockN2FromLightbox(\'' + (data.id||'') + '\',\'' + selectedCard.supertype + '\')" '
                                + 'style="display:flex;align-items:center;justify-content:center;gap:10px;'
                                + 'padding:13px 18px;border-radius:10px;'
                                + 'background:' + st.color + '22;'
                                + 'border:1.5px solid ' + st.color + '60;'
                                + 'font-family: var(--font-corps);font-size:14px;font-weight:700;'
                                + 'color:var(--encre-900);' + disabled + '">'
                                + echoSvg(st.color, 18)
                                + '<span>' + TF('Révéler · 1 écho %1', T(st.name||'')) + '</span>'
                                + '<span style="font-size:11px;opacity:0.6;font-weight:400;">'
                                + (qty > 0 ? TF('(%1 dispo)', qty) : T('— aucun')) + '</span>'
                                + '</div>'
                                + '</div>';
                        }
                    }
                }
                document.getElementById('scrapLightbox').classList.add('open');
            } catch(e) { console.error(e); }
        }

        function closeScrapLightbox(e) {
            if (e && e.target !== document.getElementById('scrapLightbox') && !e.target.classList.contains('scrap-lightbox-close')) return;
            document.getElementById('scrapLightbox').classList.remove('open');
        }

        function _n2ContentHtml(st, echoContent, animate) {
            return '<div style="margin-top:14px;padding:12px 14px;border-radius:6px;'
                + 'border-left:3px solid ' + st.color + ';background:' + st.color + '18;'
                + (animate ? 'animation:n2Write 0.6s cubic-bezier(0.34,1.56,0.64,1) both;' : '')
                + '">'
                + '<div style="font-size:10px;font-weight:700;text-transform:uppercase;'
                + 'letter-spacing:1px;color:var(--encre-900);margin-bottom:6px;">'
                + supertypePastille(Object.keys(SUPERTYPES).find(k => SUPERTYPES[k] === st), 16) + ' ' + (echoContent.titre||'') + '</div>'
                + '<div style="font-size:13px;font-family: var(--font-corps);font-style:italic;'
                + 'line-height:1.75;color:#3d2b1f;">'
                + (echoContent.texte||'') + '</div>'
                + '</div>';
        }

        function unlockN2FromLightbox(entryId, supertype) {
            var st  = SUPERTYPES[supertype];
            var qty = bagInv.echos[supertype] || 0;
            if (!st || qty <= 0 || !entryId) return;

            var echoContent = null;
            if (selectedCard) {
                var entries = cardJournalEntries[selectedCard.id] || [];
                var found   = entries.find(function(e) { return e.id === entryId; });
                if (found) echoContent = found.echoContent;
            }
            if (!echoContent) return;

            bagInv.echos[supertype]--;
            if (!bagInv.echoFoldersUnlocked) bagInv.echoFoldersUnlocked = {};
            bagInv.echoFoldersUnlocked[entryId] = true;
            saveProgress();

            var n2El = document.getElementById('scrapLbN2');
            if (n2El) {
                // Afficher le conteneur avec titre immédiatement
                n2El.innerHTML =
                    '<div id="n2WriteBlock" style="margin-top:14px;padding:12px 14px;border-radius:6px;'
                    + 'border-left:3px solid ' + st.color + ';background:' + st.color + '18;">'
                    + '<div style="font-size:10px;font-weight:700;text-transform:uppercase;'
                    + 'letter-spacing:1px;color:var(--encre-900);margin-bottom:6px;">'
                    + supertypePastille(supertype, 16) + ' ' + (echoContent.titre||'') + '</div>'
                    + '<div id="n2WriteText" style="font-size:13px;font-family: var(--font-corps);'
                    + 'font-style:italic;line-height:1.75;color:#3d2b1f;min-height:1.75em;"></div>'
                    + '</div>';

                // Écriture lettre par lettre
                var textEl  = document.getElementById('n2WriteText');
                var fullText = echoContent.texte || '';
                var i = 0;
                var speed = 28; // ms par caractère
                function writeChar() {
                    if (i < fullText.length) {
                        textEl.textContent += fullText[i];
                        i++;
                        setTimeout(writeChar, speed);
                    }
                }
                setTimeout(writeChar, 200); // légère pause avant de commencer
            }

            renderJournalBio();
        }

        function closeSubstoryModal() {
            document.getElementById('substoryModal').classList.remove('show');
        }

        function handleSubstoryModalBackdrop(e) {
            if (e.target === document.getElementById('substoryModal')) closeSubstoryModal();
        }

