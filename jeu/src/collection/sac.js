        // ══════════════════════════════════════════════
        // SAC À DOS — logique
        // ══════════════════════════════════════════════

        // Définition des catégories
        const BAG_CATS = [
            {
                id: "echos", icon: "✨", label: "Échos",
                action: { icon: "✦", label: "Associer à une carte" },
                getItems() {
                    return Object.entries(SUPERTYPES).map(([key, info]) => ({
                        id: "echo_" + key,
                        icon: supertypePastille(key, 26),
                        name: TF("Écho %1", T(info.name)),
                        sub: TF("Supertype · %1", T(info.name)),
                        qty: bagInv.echos[key] || 0,
                        desc: TF("Fragment de connaissance %1. Associe-le à une carte compatible pour révéler un savoir transversal.", T(info.name).toLowerCase())
                    }));
                }
            },
            {
                id: "plaques", icon: "🏷️", label: "Plaques",
                action: { icon: "📖", label: "Lire l'histoire" },
                getItems() {
                    if (!bagInv.plaques.length)
                        return [{ id: "_empty", icon: "🏷️", name: "Aucune plaque", sub: "Explore les rues de Lyon", qty: 0, desc: "Les plaques de rues se collectent en marchant dans la ville. Chacune porte une histoire courte et dense.", empty: true }];
                    return bagInv.plaques.map(p => ({ id: p.id, icon: "🏷️", name: p.name, sub: p.quartier, qty: 1, desc: p.desc }));
                }
            },
            {
                id: "parchemins", icon: "📜", label: "Parchemins",
                action: { icon: "🔍", label: "Déchiffrer" },
                getItems() {
                    if (!bagInv.parchemins.length)
                        return [{ id: "_empty", icon: "📜", name: "Aucun parchemin", sub: "", qty: 0, desc: "Des parchemins se collectent en explorant la ville ou en faisant progresser tes cartes.", empty: true }];
                    return [{
                        id:      'parchemins_all',
                        name:    'Parchemin',
                        sub:     'Exploration & carnets',
                        qty:     bagInv.parchemins.length,
                        desc:    "Des parchemins accumulés au fil de tes explorations. Utilise-les dans les panneaux d'information.",
                        svgIcon: scrollIconSVG(28)
                    }];
                }
            },
            {
                id: "boussoles", icon: "🧭", label: "Boussoles",
                action: { icon: "🗺️", label: "Activer" },
                getItems() {
                    if (!bagInv.boussoles.length)
                        return [{ id: "_empty", icon: "🧭", name: "Aucune boussole", sub: "", qty: 0, desc: "Une boussole te guidera vers quelque chose d'inexploré dans la ville.", empty: true }];
                    return bagInv.boussoles.map(b => ({ id: b.id, icon: "🧭", name: b.name, sub: b.active ? TF("%1 · Active", b.zone) : b.zone, qty: 1, desc: b.desc }));
                }
            },
            {
                id: "fournitures", icon: "🎞️", label: "Fournitures",
                action: { icon: "📖", label: "Utiliser dans un carnet" },
                getItems() {
                    return [
                        { id: "pellicule", icon: "🎞️", name: "Pellicule", sub: "Révèle les entrées visuelles",
                          qty: bagInv.pellicules || 0,
                          desc: "Une pellicule photographique non développée. Utilise-la dans le carnet d'une carte pour révéler une entrée visuelle." },
                        { id: "encre", icon: "🖋️", name: "Encre", sub: "Révèle les entrées textuelles",
                          qty: bagInv.encre || 0,
                          desc: "Un flacon d'encre mémorielle. Verse-la sur une entrée textuelle dans le carnet d'une carte pour en révéler le contenu." },
                        { id: "cassette", icon: "📼", name: "Cassette", sub: "Révèle les entrées audio",
                          qty: bagInv.cassettes || 0,
                          desc: "Une cassette vierge. Insère-la dans une entrée audio dans le carnet d'une carte pour en libérer le son." },
                    ];
                }
            },
            {
                id: "orbes", icon: "🔮", label: "Orbes",
                action: { icon: "💜", label: "Utiliser pour un level up" },
                getItems() {
                    return [{ id: "orbe", icon: "🔮", name: "Orbe de mémoire", sub: "Consommable · Ravive une carte", qty: bagInv.orbes,
                        desc: "Un concentré d'énergie. Il redonne de la vigueur à une carte : sa mémoire infuse plus vite, et la poussière revient plus tôt." }];
                }
            },
            {
                id: "photos", icon: "📷", label: "Photos",
                action: { icon: "🔍", label: "Voir la photo" },
                getItems() {
                    if (!museumCollection.length)
                        return [{ id: "_empty", icon: "📷", name: "Aucune photo", sub: "Prends des photos sur la carte", qty: 0, desc: "Les photos se prennent depuis les points d'information sur la carte. Chacune est accompagnée d'une note et d'une date de visite.", empty: true }];
                    return museumCollection.map((m, i) => ({
                        id: "photo_" + i,
                        icon: "📷",
                        name: m.title,
                        sub: m.visitDate || m.savedAt || "",
                        qty: 1,
                        desc: [m.weather, m.mood, m.note].filter(Boolean).join(" · ") || "Aucune note.",
                        _photoData: m
                    }));
                }
            },
            // Lumens retirés du sac (14/10) : ils ne vivent plus que dans
            // l'Explorium (autoLumens, pendingAutoLumens, pendingGrappeLumens).
        ];

        let _bagCat  = 0;
        let _bagSel  = null;

        function openPhotoViewer(photo) {
            if (!photo) return;
            document.getElementById('photoViewerTitle').textContent = photo.title || '—';
            document.getElementById('photoViewerDate').textContent  = photo.visitDate
                ? photo.visitDate + (photo.visitTime ? ' · ' + photo.visitTime : '')
                : (photo.savedAt || '');

            // Image ou illustration
            const wrap = document.getElementById('photoViewerImgWrap');
            const _illus = () => {
                const illus = INFO_ILLUSTRATIONS && INFO_ILLUSTRATIONS[photo.infoId]
                    ? INFO_ILLUSTRATIONS[photo.infoId]
                    : '<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="100" rx="8" fill="rgba(255,255,255,0.05)"/><text x="50" y="58" text-anchor="middle" font-size="36">' + (photo.icon || '📍') + '</text></svg>';
                wrap.innerHTML = '<div class="photo-viewer-illustration">' + illus + '</div>';
            };
            _photoViewerRevoke();
            if (photo.photoId && typeof indexedDB !== 'undefined') {
                // Photo réelle : relue dans IndexedDB. Illustration en attendant,
                // et si la photo a disparu (stockage vidé par le navigateur).
                _illus();
                const id = photo.photoId;
                _photoViewerShown = id;
                _photoGet(id).then(blob => {
                    if (!blob || _photoViewerShown !== id) return;
                    _photoViewerBlob = blob;
                    _photoViewerNom  = id;
                    document.getElementById('photoViewerSave').style.display = '';
                    _photoViewerUrl = URL.createObjectURL(blob);
                    const img = document.createElement('img');
                    img.src = _photoViewerUrl;
                    img.alt = T(photo.title || 'Photo');
                    img.style.objectFit = 'contain';   // photo souvent en portrait : pas de rognage dans le cadre 4:3
                    wrap.innerHTML = '';
                    wrap.appendChild(img);
                }).catch(e => console.warn('[photos] photo illisible', e));
            } else if (photo.photoData) {
                wrap.innerHTML = '<img src="' + photo.photoData + '" alt="' + T(photo.title||'Photo') + '">';
            } else {
                _illus();
            }

            // Chips météo / humeur
            const meta = document.getElementById('photoViewerMeta');
            meta.innerHTML = '';
            if (photo.weather) meta.innerHTML += '<div class="photo-viewer-chip">' + photo.weather + '</div>';
            if (photo.mood)    meta.innerHTML += '<div class="photo-viewer-chip">' + photo.mood + '</div>';
            if (!photo.weather && !photo.mood) meta.style.display = 'none';
            else meta.style.display = 'flex';

            // Note
            const noteEl = document.getElementById('photoViewerNote');
            if (photo.note) {
                // textContent : la note est saisie librement et désormais sauvegardée
                const n = document.createElement('div');
                n.className = 'photo-viewer-note';
                n.textContent = '"' + photo.note + '"';
                noteEl.innerHTML = '';
                noteEl.appendChild(n);
            } else {
                noteEl.innerHTML = '<div class="photo-viewer-empty-note">Aucune note laissée.</div>';
            }

            document.getElementById('photoViewerScreen').classList.add('show');
        }

        let _photoViewerUrl = null;
        let _photoViewerShown = null;   // photo attendue : une lecture lente d'une autre photo ne l'écrase pas
        let _photoViewerBlob = null;
        let _photoViewerNom  = null;
        function _photoViewerRevoke() {
            if (_photoViewerUrl) { URL.revokeObjectURL(_photoViewerUrl); _photoViewerUrl = null; }
            _photoViewerShown = null;
            _photoViewerBlob = null;
            _photoViewerNom  = null;
            const b = document.getElementById('photoViewerSave');
            if (b) b.style.display = 'none';
        }

        // Copie la photo hors du jeu. Android : téléchargement, le fichier
        // arrive dans « Téléchargements », que la galerie affiche. Ailleurs
        // (iPhone) : menu de partage, qui propose « Enregistrer l'image ».
        async function photoViewerEnregistrer() {
            if (!_photoViewerBlob) return;
            const fichier = new File([_photoViewerBlob], 'ExpLore_' + _photoViewerNom + '.jpg', { type: 'image/jpeg' });
            const android = /Android/i.test(navigator.userAgent);
            if (!android && navigator.canShare && navigator.canShare({ files: [fichier] })) {
                try {
                    await navigator.share({ files: [fichier] });
                    return;
                } catch (e) {
                    if (e && e.name === 'AbortError') return;   // partage annulé
                    console.warn('[photos] partage impossible, téléchargement à la place', e);
                }
            }
            const url = URL.createObjectURL(fichier);
            const a = document.createElement('a');
            a.href = url;
            a.download = fichier.name;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 10000);
            showToast(T('📥 Photo enregistrée dans tes téléchargements'));
        }

        function closePhotoViewer() {
            document.getElementById('photoViewerScreen').classList.remove('show');
            _photoViewerRevoke();
        }

        function openBagScreen() {
            _sacPulseEnAttente = false;   // vu : plus de pulsation en attente
            _hideAllNearbyConsoles('sac');
            _obOnOpenBag();
            _bagCat = _sacPremiereCat(); _bagSel = null;   // première catégorie déjà trouvée
            document.getElementById("bagScreen").classList.add("show");
            _bagRender();
        }
        function closeBagScreen() {
            _showNearbyConsoles('sac');
            document.getElementById("bagScreen").classList.remove("show");
        }
        function _bagRender() { _bagTabs(); _bagList(); _bagDetail(null); }

        function _bagTabs() {
            document.getElementById("bagTabsEl").innerHTML = BAG_CATS.map((cat, i) => {
                if (!_sacCatVisible(cat)) return "";   // sac limité à ce que le joueur a trouvé
                const qty = cat.getItems().reduce((s, it) => s + (it.empty ? 0 : it.qty), 0);
                // Utiliser le SVG canonique pour l'onglet parchemins
                const tabIco = cat.id === 'parchemins' ? scrollIconSVG(22) : cat.icon;
                return "<div class='bag-tab " + (i === _bagCat ? "active" : "") + "' onclick='_bagSelCat(" + i + ")'>" +
                    (qty > 0 ? "<div class='bag-tab-badge'>" + qty + "</div>" : "") +
                    "<div class='bag-tab-ico'>" + tabIco + "</div>" +
                    "<div class='bag-tab-lbl'>" + cat.label + "</div></div>";
            }).join("");
        }

        function _bagList() {
            const cat   = BAG_CATS[_bagCat];
            const items = _sacFiltrerItems(cat.getItems());   // ressources déjà trouvées seulement
            const neutre = !_sacCatVisible(cat);   // sac vide : en-tête « 🎒 Sac »
            document.getElementById("bagCatIco").textContent = neutre ? '🎒' : cat.icon;
            document.getElementById("bagCatNm").textContent  = neutre ? T('Sac') : cat.label;
            document.getElementById("bagCatQt").textContent  = TF('%1 type(s)', items.filter(it => !it.empty).length);
            document.getElementById("bagListEl").innerHTML =
                "<div class='bag-grp-lbl'>" + (items[0]?.empty ? "Vide" : "En réserve") + "</div>" +
                items.map(item => {
                    const colorStyle = item.color ? " style='border-left:3px solid " + item.color + ";'" : "";
                    const icoContent = item.svgIcon
                        ? "<div style='width:36px;height:36px;display:flex;align-items:center;justify-content:center;flex-shrink:0;'>" + item.svgIcon + "</div>"
                        : "<div class='bag-item-ico'>" + (item.icon || "📜") + "</div>";
                    const typedBadge = item.typed  ? "<span style='font-size:9px;font-weight:700;padding:1px 5px;border-radius:8px;background:" + (item.color||'#888') + ";color:white;margin-left:4px;vertical-align:middle;'>Supertypé</span>" : "";
                    return "<div class='bag-item " + (_bagSel === item.id ? "sel" : "") + (item.empty ? " empty-item" : "") + "'" + colorStyle +
                    " id='bgi_" + item.id + "' onclick='_bagSelItem(\"" + item.id + "\")'>" +
                    icoContent +
                    "<div class='bag-item-info'><div class='bag-item-name'>" + item.name + typedBadge + "</div>" +
                    "<div class='bag-item-sub'>" + item.sub + "</div></div>" +
                    "<div class='bag-item-qty'>× " + item.qty + "</div></div>";
                }).join("");
        }

        function _bagDetail(item) {
            const nameEl = document.getElementById("bagDtlName");
            const descEl = document.getElementById("bagDtlDesc");
            nameEl.textContent = item ? item.name : "—";
            nameEl.style.color = (item && item.color) ? item.color : "";
            descEl.textContent = item ? item.desc : "Sélectionne un objet pour en savoir plus.";
        }

        function _bagSelCat(i) {
            _bagCat = i; _bagSel = null;
            _bagRender();
        }

        // Le sac ne fait que montrer (David, 19/10) : aucun chemin n'en part.
        // Un tap sélectionne la ressource ; un double tap agrandit une photo.
        let _bagDernierTap = { id: null, t: 0 };
        function _bagSelItem(id) {
            const items = BAG_CATS[_bagCat].getItems();
            const item  = items.find(it => it.id === id);
            if (!item || item.empty) return;
            const now = Date.now();
            const double = _bagDernierTap.id === id && now - _bagDernierTap.t < 350;
            _bagDernierTap = double ? { id: null, t: 0 } : { id, t: now };
            if (double && BAG_CATS[_bagCat].id === 'photos') { openPhotoViewer(item._photoData); return; }
            if (_bagSel === id) return;
            _bagSel = id;
            _bagList(); _bagDetail(item);
        }


        function bagShowOrbAssign() {
            let existing = document.getElementById('bagOrbAssignPanel');
            if (existing) existing.remove();

            // Cartes éligibles : XP pleine sur le niveau courant, pas encore au max
            const eligibleCards = getAllCards().filter(c => {
                if (!collectedCards.includes(c.id)) return false;
                const cl = cardLevels[c.id];
                if (!cl || cl.level >= MAX_LEVEL) return false;
                const needed = getExpNeeded(c, cl.level);
                return cl.experience >= needed;
            });

            const qty = bagInv.orbes || 0;

            let cardsHtml = '';
            if (eligibleCards.length === 0) {
                cardsHtml = `<div style="color:#9ca3af;text-align:center;padding:32px 20px;font-size:13px;">
                    Aucune carte n'est prête à évoluer.<br>
                    <span style="color:#6b7280;font-size:11px;">Donne de la poussière à tes cartes pour remplir leur jauge.</span>
                </div>`;
            } else {
                cardsHtml += `<div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#6b7280;padding:0 16px 8px;">${TF('Prêtes à évoluer (%1)', eligibleCards.length)}</div>`;
                cardsHtml += eligibleCards.map(c => {
                    const cl = cardLevels[c.id];
                    const cfg = RARITY_CONFIG[c.rarity] || RARITY_CONFIG.common;
                    const info = SUPERTYPES[c.supertype] || {};
                    const LEVEL_NAMES = ['Chapitre I', 'Chapitre II', 'Chapitre III'];
                    const nextLevel = LEVEL_NAMES[cl.level] || '';
                    return `<div onclick="bagAssignOrbToCard('${c.id}')"
                        style="display:flex;align-items:center;gap:12px;padding:12px 16px;
                        cursor:pointer;border-bottom:1px solid rgba(255,255,255,0.06);
                        transition:background 0.15s;"
                        onmouseover="this.style.background='rgba(139,92,246,0.12)'"
                        onmouseout="this.style.background='transparent'">
                        <div style="width:36px;height:36px;border-radius:50%;
                            background:rgba(139,92,246,0.15);border:2px solid #8B5CF6;
                            display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">
                            ${supertypePastille(c.supertype, 24) || '🎴'}
                        </div>
                        <div style="flex:1;min-width:0;">
                            <div style="font-size:13px;font-weight:700;color:white;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${c.name}</div>
                            <div style="font-size:11px;color:#9ca3af;">${c.type || ''} · Clôture ${nextLevel}</div>
                        </div>
                        <div style="font-size:11px;color:#8B5CF6;font-weight:700;">Clôturer →</div>
                    </div>`;
                }).join('');
            }

            const panel = document.createElement('div');
            panel.id = 'bagOrbAssignPanel';
            panel.style.cssText = `
                position:absolute; inset:0; z-index:50;
                background:rgba(10,8,20,0.97);
                display:flex; flex-direction:column;
                border-radius: inherit;
                overflow:hidden;
            `;
            panel.innerHTML = `
                <div style="display:flex;align-items:center;gap:12px;padding:16px 20px 14px;
                    border-bottom:1px solid rgba(255,255,255,0.07);
                    background:linear-gradient(180deg,rgba(139,92,246,0.12) 0%,transparent 100%);flex-shrink:0;">
                    <button onclick="document.getElementById('bagOrbAssignPanel').remove()"
                        style="background:none;border:none;color:rgba(255,255,255,0.5);font-size:20px;cursor:pointer;padding:4px;">←</button>
                    <div style="width:32px;height:32px;border-radius:50%;background:rgba(139,92,246,0.2);
                        border:2px solid #8B5CF6;display:flex;align-items:center;justify-content:center;font-size:16px;">
                        🔮
                    </div>
                    <div>
                        <div style="font-size:13px;font-weight:800;color:white;">Utiliser un orbe de mémoire</div>
                        <div style="font-size:10px;color:rgba(255,255,255,0.4);">${qty} orbe${qty > 1 ? 's' : ''} disponible${qty > 1 ? 's' : ''}</div>
                    </div>
                </div>
                <div style="flex:1;overflow-y:auto;">${cardsHtml}</div>
            `;
            document.getElementById('bagScreen').appendChild(panel);
        }

        function bagAssignOrbToCard(cardId) {
            // Fermer le panel
            const panel = document.getElementById('bagOrbAssignPanel');
            if (panel) panel.remove();

            // Trouver la carte
            let card = null;
            for (const col of Object.values(COLLECTIONS)) {
                const c = col.cards.find(c => c.id === cardId);
                if (c) { card = c; break; }
            }
            if (!card) return;

            // Ouvrir le carnet sur cette carte — placeOrbe() sera déclenché depuis là
            selectedCard = card;
            journalOpenedFromBag = true;
            journalOpenedFromCollections = false;
            cardDetailOpenedFromBag = true;
            _cardDetailSource = 'bag';

            setTimeout(() => {
                document.getElementById('journalScreenCardName').textContent = card.name;
                document.getElementById('journalScreenCardType').textContent = card.type || '';
                const bhn = document.getElementById('journalBioHeaderName');
                const bht = document.getElementById('journalBioHeaderType');
                if (bhn) bhn.textContent = card.name;
                if (bht) bht.textContent = card.type || '';
                document.getElementById('journalTabBtn').classList.remove('journal-tab-blink', 'has-new');
                restoreJournalState(card.id);
                renderJournalBio();
                // Fermer le sac
                closeBagScreen();   // rend aussi le verrou « sac » (sinon plus aucune console)
                document.getElementById('journalScreen').classList.add('show');
                // Déclencher automatiquement placeOrbe après ouverture
                setTimeout(() => placeOrbe(), 200);
            }, 50);
        }

        function bagShowEchoAssign(supertype) {
            const info = SUPERTYPES[supertype];
            if (!info) return;

            const allCardsFlat = Object.values(COLLECTIONS).flatMap(c => c.cards || []);

            // Cartes avec entrées carnet et echoFolder non encore débloqué
            const eligible = allCardsFlat.filter(c => {
                if (!collectedCards.includes(c.id)) return false;
                if (!(c.supertype === supertype || c.supertype2 === supertype)) return false;
                const entries = cardJournalEntries[c.id] || [];
                return entries.some(e =>
                    e.echoContent &&
                    !(bagInv.echoFoldersUnlocked && bagInv.echoFoldersUnlocked[e.id])
                );
            });

            const notReady = allCardsFlat.filter(c => {
                if (!collectedCards.includes(c.id)) return false;
                if (!(c.supertype === supertype || c.supertype2 === supertype)) return false;
                if (!c.echoEntries) return false;
                const entries = cardJournalEntries[c.id] || [];
                const hasUnlockable = entries.some(e => e.echoContent);
                return !hasUnlockable;
            });

            // Cartes déjà débloquées
            const unlocked = allCardsFlat.filter(c =>
                collectedCards.includes(c.id) &&
                (c.supertype === supertype || c.supertype2 === supertype) &&
                c.echoFolder &&
                bagInv.echoFoldersUnlocked && bagInv.echoFoldersUnlocked[c.id]
            );

            bagShowEchoAssignPanel(supertype, info, eligible, notReady, unlocked);
        }

        function bagShowEchoAssignPanel(supertype, info, eligible, notReady, unlocked) {
            let existing = document.getElementById('bagEchoAssignPanel');
            if (existing) existing.remove();

            const qty = bagInv.echos[supertype] || 0;
            let cardsHtml = '';

            const hasAnything = eligible.length > 0 || notReady.length > 0 || unlocked.length > 0;

            if (!hasAnything) {
                cardsHtml = `<div style="color:#9ca3af;text-align:center;padding:40px 24px;">
                    <div style="font-size:36px;margin-bottom:12px;">${supertypePastille(supertype, 44)}</div>
                    <div style="font-size:13px;font-weight:700;color:white;margin-bottom:6px;">
                        ${TF('Aucune carte %1 dans ton carnet', T(info.name))}</div>
                    <div style="font-size:12px;color:#6b7280;line-height:1.6;">
                        Explore Lyon pour en trouver une.</div>
                </div>`;
            } else {
                if (eligible.length > 0) {
                    cardsHtml += `<div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#6b7280;padding:16px 16px 8px;">${TF('Fragment à débloquer (%1)', eligible.length)}</div>`;
                    cardsHtml += eligible.map(c => `
                        <div onclick="bagEchoGoToJournal('${c.id}')"
                            style="display:flex;align-items:center;gap:12px;padding:12px 16px;cursor:pointer;
                            border-bottom:1px solid rgba(255,255,255,0.06);transition:background 0.15s;"
                            onmouseover="this.style.background='rgba(255,255,255,0.05)'"
                            onmouseout="this.style.background='transparent'">
                            <div style="width:40px;height:40px;border-radius:8px;background:${info.color}20;
                                border:1.5px solid ${info.color}60;display:flex;align-items:center;
                                justify-content:center;font-size:20px;flex-shrink:0;">${supertypePastille(supertype, 26)}</div>
                            <div style="flex:1;min-width:0;">
                                <div style="font-size:13px;font-weight:700;color:white;white-space:nowrap;
                                    overflow:hidden;text-overflow:ellipsis;">${c.name}</div>
                                <div style="font-size:11px;color:#9ca3af;margin-top:2px;">${TF('%1 · fragment scellé', T(c.type || ''))}</div>
                            </div>
                            <div style="font-size:11px;color:white;font-weight:700;">Ouvrir →</div>
                        </div>`).join('');
                }

                if (notReady.length > 0) {
                    cardsHtml += `<div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#6b7280;padding:16px 16px 8px;">Fais progresser ces cartes</div>`;
                    cardsHtml += notReady.map(c => `
                        <div style="display:flex;align-items:center;gap:12px;padding:12px 16px;
                            border-bottom:1px solid rgba(255,255,255,0.06);opacity:0.35;">
                            <div style="width:40px;height:40px;border-radius:8px;background:${info.color}10;
                                border:1.5px solid ${info.color}30;display:flex;align-items:center;
                                justify-content:center;font-size:20px;flex-shrink:0;filter:grayscale(0.6);">${supertypePastille(supertype, 26)}</div>
                            <div style="flex:1;min-width:0;">
                                <div style="font-size:13px;font-weight:700;color:white;">${c.name}</div>
                                <div style="font-size:11px;color:#9ca3af;margin-top:2px;">Offre de la poussière pour révéler le fragment</div>
                            </div>
                        </div>`).join('');
                }

                if (unlocked.length > 0) {
                    cardsHtml += `<div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#6b7280;padding:16px 16px 8px;">Déjà révélé</div>`;
                    cardsHtml += unlocked.map(c => `
                        <div style="display:flex;align-items:center;gap:12px;padding:12px 16px;
                            border-bottom:1px solid rgba(255,255,255,0.06);opacity:0.4;">
                            <div style="width:40px;height:40px;border-radius:8px;background:${info.color}20;
                                border:1.5px solid ${info.color}60;display:flex;align-items:center;
                                justify-content:center;font-size:20px;">✓</div>
                            <div style="flex:1;"><div style="font-size:13px;font-weight:700;color:white;">${c.name}</div>
                            <div style="font-size:11px;color:#9ca3af;">Fragment révélé</div></div>
                        </div>`).join('');
                }
            }

            const panel = document.createElement('div');
            panel.id = 'bagEchoAssignPanel';
            panel.style.cssText = 'position:absolute;inset:0;z-index:50;background:rgba(10,8,20,0.97);display:flex;flex-direction:column;border-radius:inherit;overflow:hidden;';
            panel.innerHTML = `
                <div style="display:flex;align-items:center;gap:12px;padding:16px 20px 14px;
                    border-bottom:1px solid rgba(255,255,255,0.07);flex-shrink:0;
                    background:linear-gradient(180deg,${info.color}15 0%,transparent 100%);">
                    <button onclick="document.getElementById('bagEchoAssignPanel').remove()"
                        style="background:none;border:none;color:rgba(255,255,255,0.5);font-size:20px;cursor:pointer;padding:4px;">←</button>
                    <div style="width:36px;height:36px;border-radius:50%;background:${info.color}22;
                        border:2px solid ${info.color};display:flex;align-items:center;justify-content:center;font-size:18px;">
                        ${supertypePastille(supertype, 24)}</div>
                    <div>
                        <div style="font-size:13px;font-weight:800;color:white;">${TF('Écho %1', T(info.name))}</div>
                        <div style="font-size:10px;color:rgba(255,255,255,0.4);">${TF(qty > 1 ? '%1 disponibles' : '%1 disponible', qty)}</div>
                    </div>
                </div>
                <div style="flex:1;overflow-y:auto;">${cardsHtml}</div>`;
            document.getElementById('bagScreen').appendChild(panel);
        }

        function bagEchoGoToJournal(cardId) {
            // Fermer le sac et ouvrir directement le carnet de cette carte
            const panel = document.getElementById('bagEchoAssignPanel');
            if (panel) panel.remove();
            closeBagScreen();   // rend aussi le verrou « sac » (sinon plus aucune console)

            const allCardsFlat = Object.values(COLLECTIONS).flatMap(c => c.cards);
            selectedCard = allCardsFlat.find(c => c.id === cardId);
            if (selectedCard) openJournalScreen();
        }



        // Toggle caméra dev — permet de zoomer/pan/rotate pour le debug
        function toggleCameraUnlock(enabled) {
            if (!map) return;
            if (enabled) {
                map.scrollZoom.enable();
                map.boxZoom.enable();
                map.doubleClickZoom.enable();
                map.touchZoomRotate.enable();
                map.dragPan.enable();
                map.dragRotate.enable();
                map.keyboard.enable();
                showToast('🔓 Caméra déverrouillée');
            } else {
                map.scrollZoom.disable();
                map.boxZoom.disable();
                map.doubleClickZoom.disable();
                map.touchZoomRotate.disable();
                map.dragPan.disable();
                map.dragRotate.disable();
                map.keyboard.disable();
                showToast('🔒 Caméra verrouillée');
            }
        }

        function addTestCards() {
            // Toutes les cartes : locales + thématiques saison 1 + requises par la la voûte
            const allCards = getAllCards();
            let ajoutees = 0;
            allCards.forEach(card => {
                if (!collectedCards.includes(card.id)) { collectedCards.push(card.id); ajoutees++; }
                if (!cardLevels[card.id]) cardLevels[card.id] = { level: 0, experience: 0, dustSpent: 0 };
            });
            saveProgress();
            thematicState = {};
            refreshThematicDraws();
            updatePOIVisibility();
            renderCollectionsList();
            // Retour visible (1er nov.) : sans lui, le bouton semblait ne rien faire.
            try { if (verriereState.grappeId) verriereRafraichirEtats(); } catch (_) {}
            try { v2RefreshIfOpen(); rafraichirPastilleExplorium(); } catch (_) {}
            showToast('🃏 ' + ajoutees + ' carte(s) ajoutée(s) · ' + allCards.length + ' au total');
        }


        // ── Définitions des collections éditorielles ──
        const COLLECTION_DEFS = CONTENU.COLLECTION_DEFS;

        const CURRENT_SEASON = 's1';

