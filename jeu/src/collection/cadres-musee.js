        // ═══════════════════════════════════════
        // CADRES MUSÉE
        // ═══════════════════════════════════════


        function unlockFrame(frameId) {
            if (!MUSEUM_FRAMES[frameId]) return;
            unlockedFrames.add(frameId);
            activeMuseumFrame = frameId; // auto-équipe le nouveau cadre
            showFrameUnlockToast(MUSEUM_FRAMES[frameId]);
            saveProgress();
        }

        // Pièce de tenue réservée au battle pass (AV_PIECES_BP, David 23/10).
        // Le toast « Récupéré : … » de _bpRecuperer suffit.
        function _bpPiece(id) { avDonnerPiece(id); }
        // 31/10 : l'icône de la poussière remplace le cœur 💜 sur les récompenses de
        // poussière (paliers, succès, coffre de panneau). Taille relative à la
        // pastille qui l'accueille.
        const ICONE_POUSSIERE = '<img class="ico-poussiere" src="./main/img/icones/powder.webp" alt="" draggable="false">';
        const BATTLEPASS_NODES = [
            { palier:1,  icon:'📷', name:'Appareil photo', type:'Objet unique',       xpRequired:0,    milestone:true,
              rewardFn: () => { giveCamera(); } },
            { palier:2,  icon:'👕', name:'Tenue : béret',                     type:'Tenue',                xpRequired:50,
              rewardFn: () => _bpPiece('t_beret') },
            { palier:3,  icon:'🔮', name:'+3 Orbes de mémoire',           type:'Orbes',                xpRequired:85,
              rewardFn: () => { bagInv.orbes = (bagInv.orbes||0)+3; saveProgress(); showToast('🔮 +3 orbes de mémoire'); } },
            { palier:4,  icon:'📜', name:'+2 parchemins',                  type:'Parchemins',           xpRequired:120,
              rewardFn: () => {
                  for (let i = 0; i < 2; i++) bagInv.parchemins.push({ id: 'bp_scroll_' + Date.now() + '_' + i, name: 'Parchemin', desc: T("Trouvé lors de ton exploration.") });
                  saveProgress(); showToast('📜 +2 parchemins');
              } },
            { palier:5,  icon:ICONE_POUSSIERE, name:'+100 Poussière',                     type:'Poussière mémorielle',   xpRequired:220,
              rewardFn: () => addDust(100) },
            { palier:6,  icon:'🎨', name:'Skin Aurora',                     type:'Skin de carte',        xpRequired:350,
              rewardFn: () => unlockSkin('aurora') },
            { palier:7,  icon:'🔮', name:'+3 Orbes de mémoire',           type:'Orbes',                xpRequired:425,
              rewardFn: () => { bagInv.orbes = (bagInv.orbes||0)+3; saveProgress(); showToast('🔮 +3 orbes de mémoire'); } },
            { palier:8,  icon:'⭐', name:'Badge Flâneur',                   type:'Titre spécial',        xpRequired:500,  milestone:true,
              rewardFn: () => _bpTitre('Flâneur') },
            { palier:9,  icon:'👕', name:'Tenue : cape grise',                type:'Tenue',                xpRequired:680,
              rewardFn: () => _bpPiece('h7') },
            { palier:10, icon:'🎞️', name:'+5 pellicules',                   type:'Fournitures',          xpRequired:880,
              rewardFn: () => addFilm(5) },
            { palier:11, icon:'⚙️',  name:'Cadre Fer',                        type:'Cadre musée',          xpRequired:1100,
              rewardFn: () => unlockFrame('fer') },
            { palier:12, icon:'🔮', name:'+2 Orbes de mémoire',           type:'Orbes',                xpRequired:1225,
              rewardFn: () => { bagInv.orbes = (bagInv.orbes||0)+2; saveProgress(); showToast('🔮 +2 orbes de mémoire'); } },
            { palier:13, icon:'👕', name:'Tenue : cache-œil',                 type:'Tenue',                xpRequired:1350,
              rewardFn: () => _bpPiece('v_cache') },
            { palier:14, icon:'🦁', name:'Titre : Gardien de Fourvière',    type:'Titre spécial',        xpRequired:1620, milestone:true,
              rewardFn: () => addDust(350) },
            { palier:15, icon:'🖋️', name:'+5 encres',                       type:'Fournitures',          xpRequired:1920,
              rewardFn: () => { bagInv.encre = (bagInv.encre||0)+5; saveProgress(); showToast('🖋️ +5 encres'); } },
            { palier:16, icon:'📼', name:'+5 cassettes',                    type:'Fournitures',          xpRequired:2250,
              rewardFn: () => { bagInv.cassettes = (bagInv.cassettes||0)+5; saveProgress(); showToast('📼 +5 cassettes'); } },
            { palier:17, icon:'🔮', name:'+2 Orbes de mémoire',           type:'Orbes',                xpRequired:2425,
              rewardFn: () => { bagInv.orbes = (bagInv.orbes||0)+2; saveProgress(); showToast('🔮 +2 orbes de mémoire'); } },
            { palier:18, icon:'🎞️', name:'+8 pellicules',                   type:'Fournitures',          xpRequired:2600,
              rewardFn: () => addFilm(8) },
            { palier:19, icon:'🎨', name:'Skin Crépuscule',                 type:'Skin de carte',        xpRequired:3000,
              rewardFn: () => unlockSkin('crepuscule') },
            { palier:20, icon:'👑', name:'Titre : Passeur de Mémoire',      type:'Titre légendaire',     xpRequired:3420, milestone:true },
            { palier:21, icon:'👕', name:'Tenue : manteau nuit',              type:'Tenue',                xpRequired:3870,
              rewardFn: () => _bpPiece('h6') },
            { palier:22, icon:'🔮', name:'+1 Orbe de mémoire',            type:'Orbes',                xpRequired:4110,
              rewardFn: () => { bagInv.orbes = (bagInv.orbes||0)+1; saveProgress(); showToast('🔮 +1 orbe de mémoire'); } },
            { palier:23, icon:'🔶', name:'Cadre Cuivre',                      type:'Cadre musée',          xpRequired:4350,
              rewardFn: () => unlockFrame('cuivre') },
            { palier:24, icon:'🎨', name:'Skin Sépia',                      type:'Skin de carte',        xpRequired:4860,
              rewardFn: () => unlockSkin('sepia') },
            { palier:25, icon:'🖋️', name:'+8 encres',                       type:'Fournitures',          xpRequired:5400,
              rewardFn: () => { bagInv.encre = (bagInv.encre||0)+8; saveProgress(); showToast('🖋️ +8 encres'); } },
            { palier:26, icon:'🪙', name:'Cadre Argent',                      type:'Cadre musée',          xpRequired:5970, milestone:true,
              rewardFn: () => unlockFrame('argent') },
            { palier:27, icon:'🔮', name:'+1 Orbe de mémoire',            type:'Orbes',                xpRequired:6270,
              rewardFn: () => { bagInv.orbes = (bagInv.orbes||0)+1; saveProgress(); showToast('🔮 +1 orbe de mémoire'); } },
            { palier:28, icon:'🎨', name:'Skin Nebula',                     type:'Skin de carte',        xpRequired:6570,
              rewardFn: () => unlockSkin('nebula') },
            { palier:29, icon:'📼', name:'+8 cassettes',                    type:'Fournitures',          xpRequired:7200,
              rewardFn: () => { bagInv.cassettes = (bagInv.cassettes||0)+8; saveProgress(); showToast('📼 +8 cassettes'); } },
            { palier:30, icon:ICONE_POUSSIERE, name:'+800 Poussière',                     type:'Poussière mémorielle',   xpRequired:7860,
              rewardFn: () => addDust(800) },
            { palier:31, icon:'🎞️', name:'+12 pellicules',                  type:'Fournitures',          xpRequired:8550,
              rewardFn: () => addFilm(12) },
            { palier:32, icon:'🔮', name:'+1 Orbe de mémoire',            type:'Orbes',                xpRequired:8910,
              rewardFn: () => { bagInv.orbes = (bagInv.orbes||0)+1; saveProgress(); showToast('🔮 +1 orbe de mémoire'); } },
            { palier:33, icon:'👑', name:'Avatar : Gardien des Étoiles',    type:'Avatar légendaire',    xpRequired:9270, milestone:true },
            { palier:34, icon:ICONE_POUSSIERE, name:'+600 Poussière',                     type:'Poussière mémorielle',   xpRequired:10020,
              rewardFn: () => addDust(600) },
            { palier:35, icon:'🎨', name:'Skin Lyon Antique',               type:'Skin légendaire',      xpRequired:10800,
              rewardFn: () => unlockSkin('lyon_antique') },
            { palier:36, icon:'🎴', name:'Carte Secrète : ???',             type:'Mystère',              xpRequired:11610 },
            { palier:37, icon:'👑', name:'Cadre Or',                          type:'Cadre légendaire',     xpRequired:12450, milestone:true,
              rewardFn: () => unlockFrame('or') },
            { palier:38, icon:'🔮', name:'+1 Orbe de mémoire',            type:'Orbes',                xpRequired:12880,
              rewardFn: () => { bagInv.orbes = (bagInv.orbes||0)+1; saveProgress(); showToast('🔮 +1 orbe de mémoire'); } },
            { palier:39, icon:'👑', name:'Titre : Légende de Lyon',         type:'Titre ultime',         xpRequired:13320, milestone:true },
        ];

        const ACHIEVEMENTS_DATA = [
            { id:'ach_first_card', cat:'Explorateur', icon:'🎴', name:'Première découverte', desc:'Collecter votre première carte',       xpReward:20,  goal:1,   stat:'cards' },
            { id:'ach_cards5',     cat:'Explorateur', icon:'🗺️', name:'Aventurier',          desc:'Collecter 5 cartes différentes',       xpReward:50,  goal:5,   stat:'cards' },
            { id:'ach_cards15',    cat:'Explorateur', icon:'🧭', name:'Grand Explorateur',   desc:'Collecter 15 cartes différentes',      xpReward:150, goal:15,  stat:'cards' },
            { id:'ach_dust100',    cat:'Explorateur', icon:ICONE_POUSSIERE, name:'Collecteur de poussière',desc:'Accumuler 100 poussières au total',       xpReward:30,  goal:100, stat:'dust_total' },
            { id:'ach_dust500',    cat:'Explorateur', icon:'💫', name:'Riche en mémoire',    desc:'Accumuler 500 poussières au total',       xpReward:80,  goal:500, stat:'dust_total' },
            // Succès des échos retirés (David, 19/10) : les échos ne sont pas collectables.
            { id:'ach_level_card', cat:'Alchimiste',  icon:'⬆️', name:'Première évolution',  desc:'Faire monter une carte de niveau',     xpReward:40,  goal:1,   stat:'card_levels' },
            { id:'ach_dust_spent', cat:'Alchimiste',  icon:'🔥', name:'Investisseur',        desc:'Dépenser 200 poussières sur les cartes',  xpReward:70,  goal:200, stat:'dust_spent' },
            { id:'ach_max_level',  cat:'Alchimiste',  icon:'💎', name:'Maîtrise totale',     desc:'Atteindre le niveau max sur une carte', xpReward:200, goal:1,   stat:'max_level_cards' },
            { id:'ach_collection', cat:'Collectionneur', icon:'📦', name:'Passion Cartes',   desc:'Compléter une collection entière',     xpReward:250, goal:1,   stat:'collections_done' },
            { id:'ach_legendary',  cat:'Collectionneur', icon:'🌟', name:'Légendaire !',     desc:'Collecter une carte légendaire',       xpReward:100, goal:1,   stat:'legendary_cards' },
            { id:'ach_all_types',  cat:'Collectionneur', icon:'🌈', name:'Touche-à-tout',    desc:'Collecter une carte de chaque supertype', xpReward:150, goal:5, stat:'supertypes_collected' },
            // ── Achievements Explorer (distance & sorties) ──
            { id:'ach_dist_1km',   cat:'Explorateur', icon:'👣', name:'Premiers pas',         desc:'Parcourir 1 km dans Lyon',          xpReward:20,  goal:1000,  stat:'distance_total' },
            { id:'ach_dist_10km',  cat:'Explorateur', icon:'🚶', name:'Marcheur',             desc:'Parcourir 10 km dans Lyon',         xpReward:50,  goal:10000, stat:'distance_total' },
            { id:'ach_dist_50km',  cat:'Explorateur', icon:'🏛️', name:'Lyon en grand',         desc:'Parcourir 50 km dans Lyon',         xpReward:200, goal:50000, stat:'distance_total' },
            { id:'ach_outings3',   cat:'Explorateur', icon:'📅', name:'Nomade',               desc:'Sortir explorer sur 3 jours différents', xpReward:50,  goal:3, stat:'outings_days' },
        ];

        // ── State ──
        let playerXP = 0;
        let playerTotalXP = 0;
        let playerLevel = 1;
        let achievementsState = {};
        let playerStats = { cards:0, echoes:0, echoes_placed:0, dust_total:0, dust_spent:0, card_levels:0, max_level_cards:0, collections_done:0, legendary_cards:0, supertypes_collected:0,
            // Distance parcourue (en mètres) — calculée via GPS Haversine, filtres anti-bruit/véhicule
            distance_total: 0, distance_today: 0, distance_week: 0,
            _lastDistDay: null, _lastDistWeekKey: null, _lastDistWeekDay: null,
            // Nb de jours différents où le joueur est sorti (pour achievement Nomade)
            outings_days: 0, _outingsDays: [] };

        // ── Appareil photo ──
        let hasCamera   = false;
        let filmCount   = 0;

        // ── Skins ──
        const CARD_SKINS = [
            { id:'default',     name:'Défaut',       paletteGrad:['#1e3a8a','#7C3AED'], emoji:'✨', unlockedByDefault: true },
            { id:'aurora',      name:'Aurora',        paletteGrad:['#065f46','#0d9488'], emoji:'🌿', palier:6  },
            { id:'crepuscule',  name:'Crépuscule',    paletteGrad:['#7c2d12','#ea580c'], emoji:'🌅', palier:19 },
            { id:'nebula',      name:'Nebula',        paletteGrad:['#1e1b4b','#6d28d9'], emoji:'🌌', palier:28 },
            { id:'sepia',       name:'Sépia',         paletteGrad:['#92400e','#d4a574'], emoji:'📜', palier:24 },
            { id:'lyon_antique',name:'Lyon Antique',  paletteGrad:['#78350f','#d97706'], emoji:'🏛️', palier:35 },
        ];
        let unlockedSkins = new Set(['default']);  // skins débloqués
        let cardSkins     = {};                     // skin actif par carte : { cardId: skinId }

        // ── Paliers battlepass déjà distribués ──
        let claimedPaliers = new Set();

        const XP_REWARDS = { collect_card:25, collect_echo:10, collect_dust:5, level_card:40, max_level_card:100, place_echo:15 };

        ACHIEVEMENTS_DATA.forEach(a => { achievementsState[a.id] = { progress:0, unlocked:false }; });

        // ── Helpers ──
        function getCurrentRank(level) {
            let rank = PLAYER_RANKS[0];
            for (let i = PLAYER_RANKS.length-1; i >= 0; i--) { if (level >= PLAYER_RANKS[i].level) { rank = PLAYER_RANKS[i]; break; } }
            return rank;
        }
        function getXpForLevel(level) {
            const next = PLAYER_RANKS.find(r => r.level === level+1);
            const cur  = PLAYER_RANKS.find(r => r.level === level) || PLAYER_RANKS[0];
            return next ? next.xpNeeded - cur.xpNeeded : Infinity;
        }
        function addDust(amount) {
            saveProgress();
            memorialDust += amount;
            if (amount > 0) Bruitages.jouer('poussiere_gain');
            document.getElementById('dustCounter').textContent = memorialDust;
            const el = document.getElementById('studioDustCounter');
            if (el) el.textContent = memorialDust;
        }

        // ── Caméra ──
        function giveCamera() {
            if (hasCamera) return;
            hasCamera  = true;
            // 31/10 (David) : l'appareil photo ne donne plus de pellicules (les
            // 10 pellicules dues à la fin du tutoriel, _bpPelliculesCamera, sont
            // retirées). Les pellicules ne servent qu'aux entrées visuelles.
            updateCameraHUD();
        }
        // Palier « carte bonus » : la carte rejoint la collection (sinon, poussière).
        function _bpCarteBonus(cardId) {
            const card = getCardById(cardId);
            if (!card || collectedCards.includes(cardId)) { addDust(100); showToast(T('+100 poussière'), undefined, ICONE_POUSSIERE); return; }
            collectedCards.push(cardId);
            if (!cardLevels[cardId]) cardLevels[cardId] = { level: 0, experience: 0, dustSpent: 0 };
            saveProgress();
            try { updatePOIVisibility(); } catch (e) {}
            showToast(TF('🎴 Carte bonus : %1', T(card.name)));
        }
        // Palier « titre » : retenu dans la progression du joueur.
        function _bpTitre(nom) {
            if (!Array.isArray(playerStats.titres)) playerStats.titres = [];
            if (!playerStats.titres.includes(nom)) playerStats.titres.push(nom);
            saveProgress();
            showToast(TF('⭐ Titre obtenu : %1', T(nom)));
        }
        function addFilm(n) {
            bagInv.pellicules = (bagInv.pellicules || 0) + n;
            filmCount = bagInv.pellicules; // synchronisation
            updateCameraHUD();
            saveProgress();
            // Toast pellicule
            const ex = document.getElementById('filmToast');
            if (ex) ex.remove();
            const t = document.createElement('div');
            t.id = 'filmToast';
            t.style.cssText = [
                'position:absolute','top:90px','left:50%','transform:translateX(-50%)',
                'background:rgba(15,12,28,0.92)','backdrop-filter:blur(8px)',
                'border:1px solid rgba(255,255,255,0.14)','border-radius:24px',
                'padding:9px 18px','display:flex','align-items:center','gap:8px',
                'font-size:13px','font-weight:700','color:white','z-index:600',
                'box-shadow:0 4px 20px rgba(0,0,0,0.5)',
                'animation:filmToastAnim 2.8s ease forwards'
            ].join(';');
            t.innerHTML = `📷 <span style="color:#fcd34d">${TF(n>1 ? '+%1 pellicules' : '+%1 pellicule', n)}</span> ajoutée${n>1?'s':''}`;
            document.getElementById('mainApp').appendChild(t);
            setTimeout(() => { if (t.parentNode) t.remove(); }, 3000);
        }
        function updateCameraHUD() {
            const vfCount = document.getElementById('vfFilmCount');
            const vfLabel = document.getElementById('vfFilmLabel');
            const vfBadge = document.getElementById('vfFilmBadge');
            const count = bagInv.pellicules || 0;
            filmCount = count; // toujours synchronisé
            if (vfCount) vfCount.textContent = count;
            if (vfLabel) vfLabel.textContent = `pellicule${count !== 1 ? 's' : ''}`;
            if (vfBadge) vfBadge.classList.toggle('no-film', count === 0);
        }

        // ── Skins ──
        function unlockSkin(skinId) {
            unlockedSkins.add(skinId);
            const skinsTab = document.getElementById('skinsTab');
            if (skinsTab && skinsTab.classList.contains('active')) renderSkinsTab();
            saveProgress();
        }
        // Motifs SVG pour chaque skin (encodés en data URI)
        const SKIN_PATTERNS = {
            default:      null,
            aurora:       `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60'%3E%3Ccircle cx='15' cy='15' r='12' fill='none' stroke='%2310B981' stroke-width='1.5' opacity='0.35'/%3E%3Ccircle cx='45' cy='45' r='12' fill='none' stroke='%230d9488' stroke-width='1.5' opacity='0.35'/%3E%3Ccircle cx='45' cy='15' r='6' fill='%2310B981' opacity='0.15'/%3E%3Ccircle cx='15' cy='45' r='6' fill='%230d9488' opacity='0.15'/%3E%3C/svg%3E")`,
            crepuscule:   `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60'%3E%3Cline x1='0' y1='60' x2='60' y2='0' stroke='%23ea580c' stroke-width='1' opacity='0.25'/%3E%3Cline x1='0' y1='40' x2='40' y2='0' stroke='%23ea580c' stroke-width='1' opacity='0.2'/%3E%3Cline x1='20' y1='60' x2='60' y2='20' stroke='%23ea580c' stroke-width='1' opacity='0.2'/%3E%3Ccircle cx='30' cy='30' r='3' fill='%23f97316' opacity='0.3'/%3E%3C/svg%3E")`,
            nebula:       `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Ccircle cx='10' cy='10' r='1.5' fill='%23a78bfa' opacity='0.6'/%3E%3Ccircle cx='30' cy='20' r='1' fill='%23c4b5fd' opacity='0.5'/%3E%3Ccircle cx='55' cy='10' r='2' fill='%238b5cf6' opacity='0.4'/%3E%3Ccircle cx='70' cy='35' r='1' fill='%23a78bfa' opacity='0.6'/%3E%3Ccircle cx='20' cy='50' r='1.5' fill='%23c4b5fd' opacity='0.5'/%3E%3Ccircle cx='45' cy='65' r='1' fill='%238b5cf6' opacity='0.5'/%3E%3Ccircle cx='65' cy='60' r='2' fill='%23a78bfa' opacity='0.4'/%3E%3Ccircle cx='40' cy='40' r='1' fill='white' opacity='0.4'/%3E%3Ccircle cx='10' cy='70' r='1' fill='%23c4b5fd' opacity='0.5'/%3E%3C/svg%3E")`,
            sepia:        `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60'%3E%3Ccircle cx='10' cy='10' r='8' fill='none' stroke='%23d4a574' stroke-width='1' opacity='0.25'/%3E%3Ccircle cx='50' cy='50' r='8' fill='none' stroke='%2392400e' stroke-width='1' opacity='0.25'/%3E%3Cline x1='0' y1='30' x2='60' y2='30' stroke='%23d4a574' stroke-width='0.7' opacity='0.15'/%3E%3Cline x1='30' y1='0' x2='30' y2='60' stroke='%2392400e' stroke-width='0.7' opacity='0.15'/%3E%3C/svg%3E")`,
                        lyon_antique: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60'%3E%3Crect x='5' y='5' width='50' height='50' fill='none' stroke='%23d97706' stroke-width='1' opacity='0.2'/%3E%3Crect x='15' y='15' width='30' height='30' fill='none' stroke='%23b45309' stroke-width='1' opacity='0.2'/%3E%3Cline x1='5' y1='5' x2='55' y2='55' stroke='%23d97706' stroke-width='0.8' opacity='0.15'/%3E%3Cline x1='55' y1='5' x2='5' y2='55' stroke='%23d97706' stroke-width='0.8' opacity='0.15'/%3E%3Ccircle cx='30' cy='30' r='4' fill='none' stroke='%23d97706' stroke-width='1' opacity='0.3'/%3E%3C/svg%3E")`,
        };

        function applyCurrentSkinToFrame() {
            const skinId = (selectedCard && cardSkins[selectedCard.id]) || 'default';
            const skin = CARD_SKINS.find(s => s.id === skinId) || CARD_SKINS[0];
            const artArea = document.querySelector('.card-art-area');
            if (!artArea) return;

            // Supprimer l'ancien overlay skin s'il existe
            const oldOverlay = artArea.querySelector('.skin-overlay');
            if (oldOverlay) oldOverlay.remove();

            // La couleur de fond de artArea reste neutre, fixe
            artArea.style.background = 'linear-gradient(135deg, #DBEAFE 0%, #BFDBFE 100%)';

            // Appliquer le motif du skin via un overlay
            const pattern = SKIN_PATTERNS[skin.id];
            if (pattern) {
                const overlay = document.createElement('div');
                overlay.className = 'skin-overlay';
                overlay.style.cssText = [
                    'position:absolute','inset:0','border-radius:12px',
                    'pointer-events:none','z-index:0',
                    `background-image:${pattern}`,
                    'background-repeat:repeat',
                    'background-size:auto'
                ].join(';');
                artArea.appendChild(overlay);
            }

            // hero si présent
            const hero = document.querySelector('.card-hero-bg');
            if (hero) hero.style.background = `linear-gradient(135deg, ${skin.paletteGrad[0]}, ${skin.paletteGrad[1]})`;
        }

        // ── État interne du carrousel skins ──
        let _skinCarouselIndex = 0;
        let _skinCarouselTouchStartX = null;
        let _skinCarouselSwipeBound = false;

        function _getOrderedSkins() {
            // Renvoie les skins dans l'ordre du tableau, sans filtre
            return CARD_SKINS.slice();
        }

        function _findActiveSkinIndex() {
            const activeSkinId = (selectedCard && cardSkins[selectedCard.id]) || 'default';
            const arr = _getOrderedSkins();
            const i = arr.findIndex(s => s.id === activeSkinId);
            return i >= 0 ? i : 0;
        }

        function renderSkinsTab() {
            // Si on rentre dans l'onglet skins, recadrer sur le skin actif courant
            if (typeof _skinCarouselIndex !== 'number') _skinCarouselIndex = 0;
            const arr = _getOrderedSkins();
            // Si l'index courant pointe vers un skin qui n'existe plus, recaler sur l'actif
            if (_skinCarouselIndex >= arr.length || _skinCarouselIndex < 0) {
                _skinCarouselIndex = _findActiveSkinIndex();
            }
            _renderSkinCarouselFrame();
            _bindSkinSwipeOnce();
        }

        function _renderSkinCarouselFrame() {
            const arr = _getOrderedSkins();
            if (!arr.length) return;
            const skin = arr[_skinCarouselIndex];
            const unlocked = unlockedSkins.has(skin.id);
            const activeId = (selectedCard && cardSkins[selectedCard.id]) || 'default';
            const isActive = skin.id === activeId;

            const track = document.getElementById('skinTrack');
            const emoji = document.getElementById('skinTrackEmoji');
            const name = document.getElementById('skinName');
            const status = document.getElementById('skinStatus');
            const dots = document.getElementById('skinDots');
            const prevBtn = document.getElementById('skinPrevBtn');
            const nextBtn = document.getElementById('skinNextBtn');
            const applyBtn = document.getElementById('skinApplyBtn');
            if (!track) return;

            // Track : gradient + emoji + lock overlay si verrouillé
            const grad = `linear-gradient(135deg,${skin.paletteGrad[0]},${skin.paletteGrad[1]})`;
            track.style.background = grad;
            track.classList.toggle('locked', !unlocked);
            // Reset overlay
            const oldOverlay = track.querySelector('.skin-lock-overlay');
            if (oldOverlay) oldOverlay.remove();
            if (emoji) emoji.textContent = skin.emoji || '✨';
            if (!unlocked) {
                const overlay = document.createElement('div');
                overlay.className = 'skin-lock-overlay';
                const palierTxt = skin.palier ? ('Palier ' + skin.palier) : 'Verrouillé';
                overlay.innerHTML = `<div style="font-size:18px;">🔒</div><div>${palierTxt}</div>`;
                track.appendChild(overlay);
            }

            // Nom + statut
            if (name) name.textContent = skin.name || '—';
            if (status) {
                if (!unlocked) {
                    status.textContent = skin.palier ? TF('Débloqué au palier %1', skin.palier) : 'Verrouillé';
                    status.classList.remove('active-status');
                } else if (isActive) {
                    status.textContent = '✓ Actif';
                    status.classList.add('active-status');
                } else {
                    status.textContent = 'Aperçu';
                    status.classList.remove('active-status');
                }
            }

            // Bouton "Appliquer" : visible uniquement si débloqué et pas déjà actif
            if (applyBtn) {
                if (!unlocked) {
                    applyBtn.style.display = 'none';
                } else if (isActive) {
                    applyBtn.style.display = 'none';
                } else {
                    applyBtn.style.display = '';
                    applyBtn.disabled = false;
                    applyBtn.textContent = 'Appliquer';
                }
            }

            // Flèches : disabled si bornes
            if (prevBtn) prevBtn.classList.toggle('disabled', _skinCarouselIndex <= 0);
            if (nextBtn) nextBtn.classList.toggle('disabled', _skinCarouselIndex >= arr.length - 1);

            // Dots
            if (dots) {
                dots.innerHTML = '';
                arr.forEach((s, i) => {
                    const d = document.createElement('div');
                    d.className = 'skins-carousel-dot' + (i === _skinCarouselIndex ? ' active' : '');
                    d.title = s.name;
                    d.onclick = () => skinCarouselGoTo(i);
                    dots.appendChild(d);
                });
            }

            // Synchroniser l'aperçu sur la carte du haut (preview live)
            // Si déverrouillé : on applique visuellement le skin sélectionné (sans sauvegarder)
            // Si verrouillé : on revient au skin actif (pas de preview verrouillé)
            if (unlocked) {
                _previewSkinOnFrame(skin.id);
            } else {
                _previewSkinOnFrame(activeId);
            }
        }

        function _previewSkinOnFrame(skinId) {
            // Variante non-sauvegardée d'applyCurrentSkinToFrame : applique le visuel mais ne touche pas cardSkins
            const skin = CARD_SKINS.find(s => s.id === skinId) || CARD_SKINS[0];
            if (!skin) return;
            // Reproduit la logique d'applyCurrentSkinToFrame côté visuel uniquement
            const frame = document.querySelector('#cardDetailView .card-frame');
            if (!frame) return;
            // applyCurrentSkinToFrame applique le skin sur l'élément ; on délègue en truquant temporairement cardSkins
            if (!selectedCard) return;
            const prev = cardSkins[selectedCard.id];
            cardSkins[selectedCard.id] = skinId;
            try { applyCurrentSkinToFrame(); } catch(e) {}
            // On ne sauvegarde pas : on remet la valeur précédente après le rendu visuel...
            // ATTENTION : applyCurrentSkinToFrame() lit cardSkins de façon synchrone, donc le rendu est fait.
            // On peut restaurer l'état logique si on ne veut pas que le preview "tienne".
            // Choix produit : on garde la valeur en mémoire pendant la nav, mais on ne saveProgress() pas.
            // Si l'utilisateur ne valide pas, on remet l'ancien à la fermeture/changement d'onglet (voir below).
            _skinPreviewActive = true;
            _skinPreviewOriginalId = (prev !== undefined) ? prev : null;
        }

        // Mémoire pour annuler le preview si l'utilisateur ne valide pas
        let _skinPreviewActive = false;
        let _skinPreviewOriginalId = null;

        function _cancelSkinPreviewIfAny() {
            if (!_skinPreviewActive) return;
            if (!selectedCard) { _skinPreviewActive = false; return; }
            // Restaurer
            if (_skinPreviewOriginalId === null) {
                delete cardSkins[selectedCard.id];
            } else {
                cardSkins[selectedCard.id] = _skinPreviewOriginalId;
            }
            try { applyCurrentSkinToFrame(); } catch(e) {}
            _skinPreviewActive = false;
            _skinPreviewOriginalId = null;
        }

        function skinCarouselPrev() {
            if (_skinCarouselIndex > 0) {
                _skinCarouselIndex--;
                _renderSkinCarouselFrame();
            }
        }
        function skinCarouselNext() {
            const arr = _getOrderedSkins();
            if (_skinCarouselIndex < arr.length - 1) {
                _skinCarouselIndex++;
                _renderSkinCarouselFrame();
            }
        }
        function skinCarouselGoTo(i) {
            const arr = _getOrderedSkins();
            if (i < 0 || i >= arr.length) return;
            _skinCarouselIndex = i;
            _renderSkinCarouselFrame();
        }
        function skinCarouselApply() {
            const arr = _getOrderedSkins();
            const skin = arr[_skinCarouselIndex];
            if (!skin) return;
            if (!unlockedSkins.has(skin.id)) return;
            if (!selectedCard) return;
            cardSkins[selectedCard.id] = skin.id;
            saveProgress();
            // Le preview devient l'état officiel
            _skinPreviewActive = false;
            _skinPreviewOriginalId = null;
            applyCurrentSkinToFrame();
            _renderSkinCarouselFrame();
        }

        function _bindSkinSwipeOnce() {
            if (_skinCarouselSwipeBound) return;
            const stage = document.querySelector('#cardPaneSkins .skins-carousel-stage');
            if (!stage) return;
            stage.addEventListener('touchstart', (e) => {
                if (e.touches && e.touches.length === 1) _skinCarouselTouchStartX = e.touches[0].clientX;
            }, { passive: true });
            stage.addEventListener('touchend', (e) => {
                if (_skinCarouselTouchStartX === null) return;
                const endX = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientX : null;
                if (endX === null) { _skinCarouselTouchStartX = null; return; }
                const dx = endX - _skinCarouselTouchStartX;
                _skinCarouselTouchStartX = null;
                const THRESHOLD = 40;
                if (dx > THRESHOLD) skinCarouselPrev();
                else if (dx < -THRESHOLD) skinCarouselNext();
            }, { passive: true });
            _skinCarouselSwipeBound = true;
        }

        // ── Battlepass : récompenses débloquées ──
        // David, 19/10 : un palier atteint ne se distribue plus tout seul, le joueur
        // le récupère d'un toucher dans la Progression (_bpRecuperer). Seul le
        // palier 1 (appareil photo de départ, 0 XP) reste donné d'office.
        function _bpRecuperable(node) {
            return !!node.rewardFn && !claimedPaliers.has(node.palier) && playerTotalXP >= node.xpRequired;
        }
        function _bpNbRecuperables() { return BATTLEPASS_NODES.filter(_bpRecuperable).length; }
        function checkBattlepassRewards() {
            const depart = BATTLEPASS_NODES.find(n => n.palier === 1);
            if (depart && _bpRecuperable(depart)) _bpRecuperer(1, true);
            _bpNotifMaj();
        }
        function _bpRecuperer(palier, silencieux) {
            const node = BATTLEPASS_NODES.find(n => n.palier === palier);
            if (!node || !_bpRecuperable(node)) return;
            claimedPaliers.add(node.palier);
            node.rewardFn();
            saveProgress();
            // Lot 1.4 : un palier peut donner des orbes fiche carte ouverte ;
            // compteur et bouton « Utiliser une orbe » suivent le solde réel.
            try { if (selectedCard) updateCardLevelDisplay(); } catch (e) {}
            if (!silencieux) {
                renderBattlepassNodes();
                showToast(TF('🎁 Récupéré : %1', T(node.name)), 2200);
            }
            _bpNotifMaj();
        }
        // Pastille sur l'avatar et compteur sur la ligne « Progression » du menu
        function _bpNotifMaj() {
            const n = _bpNbRecuperables();
            const dot = document.getElementById('bpNotifDot');
            if (dot) dot.style.display = n ? 'block' : 'none';
            const cpt = document.getElementById('bpNotifCompte');
            if (cpt) { cpt.textContent = n; cpt.style.display = n ? 'inline-flex' : 'none'; }
        }

        // ── XP award ──
        function awardXP(amount) {
            playerXP += amount; playerTotalXP += amount;
            checkBattlepassRewards();
            while (true) {
                const need = getXpForLevel(playerLevel);
                if (playerXP >= need && need !== Infinity) {
                    playerXP -= need; playerLevel++;
                    showLevelupOverlay();
                    break;
                } else break;
            }
            updateProgressionHUD();
            updateAvatarMenuXP();
        }

        function updateProgressionHUD() {
            const need = getXpForLevel(playerLevel);
            const pct = need === Infinity ? 100 : Math.min(100, (playerXP/need)*100);
            const fill = document.getElementById('hudXpFill');
            const label = document.getElementById('hudXpLevel');
            if (fill)  fill.style.width = pct + '%';
            if (label) label.textContent = 'Nv.' + playerLevel;
        }
        function updateAvatarMenuXP() {
            const rank = getCurrentRank(playerLevel);
            const need = getXpForLevel(playerLevel);
            const pct  = need === Infinity ? 100 : Math.min(100, (playerXP/need)*100);
            const nameEl  = document.getElementById('menuRankName');
            const badge   = document.getElementById('menuLevelBadge');
            const fill    = document.getElementById('menuXpFill');
            const xpLabel = document.getElementById('menuXpLabel');
            if (nameEl)  nameEl.textContent  = rank.name;
            if (badge)   badge.textContent   = 'Nv. ' + playerLevel;
            if (fill)    fill.style.width    = pct + '%';
            if (xpLabel) xpLabel.textContent = need === Infinity ? playerXP + ' XP (MAX)' : playerXP + ' / ' + need + ' XP';
        }

        // ── Achievements ──
        function updateStat(stat, value) {
            if (stat in playerStats) playerStats[stat] = value !== undefined ? value : playerStats[stat]+1;
            checkAchievements();
        }
        function checkAchievements() {
            ACHIEVEMENTS_DATA.forEach(a => {
                const state = achievementsState[a.id];
                if (state.unlocked) return;
                state.progress = Math.min(a.goal, playerStats[a.stat] || 0);
                if (state.progress >= a.goal) { state.unlocked = true; awardXP(a.xpReward); showAchievementToast(a); }
            });
        }
        // ── Succès différés ──
        // Un succès débloqué par une action (collecte, passage de niveau, Explorium…)
        // attend que tout ce que cette action déclenche soit fini : dialogue, rituel,
        // overlays, animations. Sa console ne paraît qu'après 1 s de calme continu,
        // une à la fois. Les animations infinies (pulsations, lueurs) ne comptent pas.
        const _SUCCES_CALME_MS = 1000;
        const _SUCCES_OVERLAYS = '#vnOverlay, #levelupOverlay, #orbSynthOverlay, #lootRevealOverlay, .ritual-overlay';
        let _succesFile = [];
        let _succesBoucle = null;
        const _SUCCES_ANIM_MAX_MS = 12000;   // au-delà, une animation seule ne retient plus
        let _succesAttenteDepuis = 0;
        function _succesOccupe() {
            const ouvert = Array.from(document.querySelectorAll(_SUCCES_OVERLAYS)).some(el => {
                const cs = getComputedStyle(el);
                return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05;
            });
            if (ouvert || document.getElementById('achieveToast') || _levelupBoucle) return true;
            if (typeof _viewTransition !== 'undefined' && _viewTransition) return true;
            if (typeof document.getAnimations !== 'function') return false;
            if (Date.now() - _succesAttenteDepuis > _SUCCES_ANIM_MAX_MS) return false;
            return document.getAnimations().some(an => {
                if (an.playState !== 'running' || !an.effect) return false;
                const t = an.effect.getTiming ? an.effect.getTiming() : {};
                return t.iterations !== Infinity;
            });
        }
        function showAchievementToast(a) {
            _succesFile.push(a);
            if (_succesBoucle) return;
            _succesAttenteDepuis = Date.now();
            let calmeDepuis = 0;
            _succesBoucle = setInterval(() => {
                if (document.hidden || _succesOccupe()) { calmeDepuis = 0; return; }
                if (!calmeDepuis) { calmeDepuis = Date.now(); return; }
                if (Date.now() - calmeDepuis < _SUCCES_CALME_MS) return;
                _afficherToastSucces(_succesFile.shift());
                calmeDepuis = 0;
                _succesAttenteDepuis = Date.now();
                if (!_succesFile.length) { clearInterval(_succesBoucle); _succesBoucle = null; }
            }, 200);
        }
        function _afficherToastSucces(a) {
            const ex = document.getElementById('achieveToast');
            if (ex) ex.remove();
            const t = document.createElement('div');
            t.id = 'achieveToast'; t.className = 'achievement-toast';
            t.innerHTML = '<div class="achievement-toast-icon">' + a.icon + '</div><div class="achievement-toast-text"><div class="achievement-toast-label">🏆 Succès débloqué !</div><div class="achievement-toast-name">' + a.name + '</div></div><div class="achievement-toast-xp">+' + a.xpReward + ' XP</div>';
            document.getElementById('mainApp').appendChild(t);
            setTimeout(() => { if (t.parentNode) t.remove(); }, 3500);
        }

        // ── Level-up overlay ──
        // Différé comme les succès : il ne se superpose jamais à une interface
        // (rituel de cristallisation, fiche de carte, carnet, dialogue…). Il paraît
        // après 1 s de calme, une fois l'écran en cours fermé, au niveau du moment.
        let _levelupBoucle = null;
        function showLevelupOverlay() {
            if (_levelupBoucle) return;
            const depuis = Date.now();
            let calmeDepuis = 0;
            _levelupBoucle = setInterval(() => {
                // Garde-fou : un écran resté inscrit par erreur ne bloque pas plus de 90 s.
                const ecranOuvert = _isAnyScreenOpen() && Date.now() - depuis < 90000;
                const ouvert = Array.from(document.querySelectorAll(_SUCCES_OVERLAYS)).some(el => {
                    const cs = getComputedStyle(el);
                    return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05;
                });
                if (document.hidden || ecranOuvert || ouvert || document.getElementById('achieveToast')
                    || (typeof _viewTransition !== 'undefined' && _viewTransition)) { calmeDepuis = 0; return; }
                if (!calmeDepuis) { calmeDepuis = Date.now(); return; }
                if (Date.now() - calmeDepuis < _SUCCES_CALME_MS) return;
                clearInterval(_levelupBoucle); _levelupBoucle = null;
                _afficherLevelup();
            }, 200);
        }
        function _afficherLevelup() {
            const rank = getCurrentRank(playerLevel);
            document.getElementById('levelupNum').textContent   = playerLevel;
            document.getElementById('levelupRank').textContent  = rank.name;
            document.getElementById('levelupBurst').textContent = rank.icon;

            // Afficher les récompenses battlepass fraîchement débloquées
            const rewardsEl = document.getElementById('levelupRewards');
            rewardsEl.innerHTML = '';
            BATTLEPASS_NODES.forEach((node, i) => {
                if (!node.rewardFn) return;
                if (!_bpRecuperable(node)) return;   // à récupérer dans la Progression
                if (!Array.isArray(playerStats._paliersVus)) playerStats._paliersVus = [];
                if (playerStats._paliersVus.includes(node.palier)) return;
                playerStats._paliersVus.push(node.palier);
                const item = document.createElement('div');
                item.className = 'levelup-reward-item';
                item.style.animationDelay = (i * 0.06 + 0.12) + 's';
                item.innerHTML = `<div class="levelup-reward-icon">${node.icon}</div><div class="levelup-reward-info"><div class="levelup-reward-name">${node.name}</div><div class="levelup-reward-type">${node.type}</div></div>`;
                rewardsEl.appendChild(item);
            });

            if (rewardsEl.children.length) {
                const note = document.createElement('div');
                note.className = 'levelup-reward-note';
                note.textContent = T('À récupérer dans ta progression');
                rewardsEl.appendChild(note);
            }
            document.getElementById('levelupOverlay').classList.add('show');
            saveProgress();
        }
        function closeLevelupOverlay() { document.getElementById('levelupOverlay').classList.remove('show'); }

        // Toutes les cartes du jeu (local + thématique), filtre test 2 compris.
        // L'ancienne déclaration, écrasée par celle-ci, a été retirée.
        function getAllCards() {
            return Object.values(COLLECTIONS).flatMap(c => c.cards || [])
                .filter(c => CARTES_TEST_2_BELLECOUR.indexOf(c.id) === -1);
        }

        // ── Progression Screen ──
        function refreshProgDistanceUI() {
            try {
                _resetDistanceCountersIfNewPeriod();
                const tEl = document.getElementById('progDistToday');
                const wEl = document.getElementById('progDistWeek');
                const aEl = document.getElementById('progDistTotal');
                if (tEl) tEl.textContent = formatDistance(playerStats.distance_today || 0);
                if (wEl) wEl.textContent = formatDistance(playerStats.distance_week  || 0);
                if (aEl) aEl.textContent = formatDistance(playerStats.distance_total || 0);
            } catch(e) {}
        }

        function openProgressionScreen() {
            renderProgPlayerCard();
            renderBattlepassNodes();
            renderAchievementsList();
            refreshProgDistanceUI();
            switchProgTab('battlepass');
            // Verrou d'écran : sans lui, les consoles de ramassage restaient
            // posées par-dessus la progression.
            _hideAllNearbyConsoles('progression');
            document.getElementById('progressionScreen').classList.add('show');
            // Dernière étape du guide : c'est ce geste qui déclenche la chute.
            if (typeof _obGuide === 'object' && _obGuide.active) {
                try { _obGuideEvent('progression'); _obGuideRefresh(); } catch (e) {}
            }
        }
        function closeProgressionScreen() {
            document.getElementById('progressionScreen').classList.remove('show');
            _showNearbyConsoles('progression');
        }

        function switchProgTab(tab) {
            document.querySelectorAll('.prog-tab').forEach(t => t.classList.remove('active'));
            document.getElementById(tab === 'battlepass' ? 'progTabBP' : 'progTabAchiev').classList.add('active');
            document.getElementById('progPaneBP').classList.toggle('hidden', tab !== 'battlepass');
            document.getElementById('progPaneAchiev').classList.toggle('hidden', tab !== 'achievements');
        }

        function renderProgPlayerCard() {
            const rank = getCurrentRank(playerLevel);
            const need = getXpForLevel(playerLevel);
            const pct  = need === Infinity ? 100 : Math.min(100,(playerXP/need)*100);
            document.getElementById('progAvatarLevel').textContent = playerLevel;
            // Portrait : l'avatar de la carte, cadré sur le buste (même principe que
            // les vignettes de la garde-robe, _grVignette).
            const svgAv = document.getElementById('progAvatarSvg');
            if (svgAv && typeof construireAvatar === 'function') {
                try { svgAv.innerHTML = '<g transform="translate(-7.2,2.5) scale(1.4)">' + construireAvatar(tenueAvatar, 'carte') + '</g>'; } catch (e) {}
            }
            document.getElementById('progRankName').textContent    = rank.name;
            document.getElementById('progRankTitle').textContent   = rank.title;
            document.getElementById('progXpTotal').textContent     = TF('%1 XP accumulés', playerTotalXP);
            document.getElementById('progXpFill').style.width      = pct + '%';
            document.getElementById('progXpCurrent').textContent   = playerXP + ' XP';
            document.getElementById('progXpNext').textContent      = need === Infinity ? T('Niveau maximum !') : TF('Prochain rang : %1 XP', need-playerXP);
        }

        function renderBattlepassNodes() {
            const container = document.getElementById('bpNodesList');
            container.innerHTML = '';
            BATTLEPASS_NODES.forEach((node, idx) => {
                const done      = playerTotalXP >= node.xpRequired;
                const isCurrent = !done && (idx === 0 || playerTotalXP >= (BATTLEPASS_NODES[idx-1]?.xpRequired||0));
                const aRecuperer = _bpRecuperable(node);
                const btnRecup = '<button class="bp-claim-btn" onclick="event.stopPropagation(); _bpRecuperer(' + node.palier + ')">' + T('Récupérer') + '</button>';
                if (node.milestone) {
                    const ms = document.createElement('div');
                    ms.className = 'bp-milestone' + (aRecuperer ? ' bp-a-recuperer' : '');
                    ms.innerHTML = '<div class="bp-milestone-icon">' + node.icon + '</div><div class="bp-milestone-info"><div class="bp-milestone-name">' + node.name + '</div><div class="bp-milestone-desc">' + node.type + '</div></div>' + (aRecuperer ? btnRecup : '<div class="bp-milestone-badge">' + (done ? '✓ Débloqué' : node.xpRequired + ' XP') + '</div>');
                    container.appendChild(ms);
                    return;
                }
                const row = document.createElement('div');
                row.className = 'bp-node-row';
                // 31/10 : l'état n'est plus dit deux fois (pastille + 🔒/🔓/✅ dans la carte).
                // La pastille porte l'icône de la récompense, ✓ une fois récupérée ;
                // la carte du prochain palier dit ce qu'il reste à parcourir.
                const etat = aRecuperer ? 'a-recuperer' : done ? 'done' : isCurrent ? 'current' : 'locked';
                const statut = done ? T('✓ Obtenu')
                    : isCurrent ? TF('encore %1 XP', node.xpRequired - playerTotalXP)
                    : node.xpRequired + ' XP';
                row.innerHTML = '<div class="bp-node ' + (done?'done':isCurrent?'current':'locked') + (aRecuperer?' a-recuperer':'') + '">' + (done && !aRecuperer ? '✓' : node.icon) + '<span class="bp-node-num">' + node.palier + '</span></div><div style="width:10px;flex-shrink:0;"></div><div class="bp-reward-card ' + etat + '"><div class="bp-reward-info"><div class="bp-reward-name">' + node.name + '</div><div class="bp-reward-type">' + node.type + '</div></div>' + (aRecuperer ? btnRecup : '<div class="bp-reward-status ' + (done?'':isCurrent?'current':'locked') + '">' + statut + '</div>') + '</div>';
                if (idx < BATTLEPASS_NODES.length-1) {
                    // Le filet relie les pastilles : colonne de leur largeur (44 px), pas
                    // centré dans la largeur restante (il passait au milieu des cartes).
                    const conn = document.createElement('div'); conn.style.cssText = 'width:44px;display:flex;justify-content:center;margin-bottom:6px;'; conn.innerHTML = '<div class="bp-connector ' + (done?'done':'') + '"></div>'; container.appendChild(row); container.appendChild(conn);
                } else { container.appendChild(row); }
            });
        }

        function renderAchievementsList() {
            const container = document.getElementById('achievementsList');
            container.innerHTML = '';
            const cats = [...new Set(ACHIEVEMENTS_DATA.map(a => a.cat))];
            cats.forEach(cat => {
                const catDiv = document.createElement('div'); catDiv.className = 'achievement-category';
                catDiv.innerHTML = '<div class="achievement-cat-title">' + cat + '</div>';
                ACHIEVEMENTS_DATA.filter(a => a.cat === cat).forEach(a => {
                    const state = achievementsState[a.id];
                    const prog  = Math.min(a.goal, playerStats[a.stat]||0);
                    const pct   = Math.min(100,(prog/a.goal)*100);
                    const inProg = prog > 0 && !state.unlocked;
                    const item  = document.createElement('div');
                    item.className = 'achievement-item ' + (state.unlocked?'unlocked':inProg?'in-progress':'');
                    item.innerHTML = '<div class="achievement-icon">' + a.icon + (state.unlocked?'<div class="achievement-check">✓</div>':'') + '</div><div class="achievement-info"><div class="achievement-name">' + a.name + '</div><div class="achievement-desc">' + a.desc + '</div><div class="achievement-progress-row"><div class="achievement-prog-bar"><div class="achievement-prog-fill" style="width:' + pct + '%"></div></div><span class="achievement-prog-label">' + (a.stat === 'distance_total' ? Math.floor(prog / 1000) + '/' + (a.goal / 1000) + ' km' : prog + '/' + a.goal) + '</span></div></div><div class="achievement-xp">+' + a.xpReward + ' XP</div>';
                    catDiv.appendChild(item);
                });
                container.appendChild(catDiv);
            });
        }

        // ── Hook collect/addExp actions ──
        // B6 (19/10) : l'XP de collecte suivait collectCard, qui pour une carte à
        // chasse (Saint-Jean) n'ouvre que la chasse, et ignorait les thématiques.
        // Elle suit désormais l'obtention réelle (collectCardDirect, collectThematicCard).
        function _xpCarteObtenue(cardId) {
            awardXP(XP_REWARDS.collect_card);
            const allC = Object.values(COLLECTIONS).flatMap(c => c.cards);
            const carte = allC.find(c => c.id === cardId);
            if (carte && carte.rarity === 'legendary') playerStats.legendary_cards++;
            playerStats.supertypes_collected = new Set(collectedCards.map(id => (allC.find(c => c.id === id) || {}).supertype).filter(Boolean)).size;
            updateStat('cards', collectedCards.length);
        }
        const _origCollectCardDirect2 = collectCardDirect;
        collectCardDirect = function(card) {
            const avant = card && collectedCards.includes(card.id);
            _origCollectCardDirect2(card);
            if (card && !avant && collectedCards.includes(card.id)) _xpCarteObtenue(card.id);
        };
        const _origCollectThematic2 = collectThematicCard;
        collectThematicCard = function() {
            const before = collectedCards.length; _origCollectThematic2();
            if (collectedCards.length > before) _xpCarteObtenue(collectedCards[collectedCards.length - 1]);
        };
        const _origPlaceOrbe2 = placeOrbe;
        placeOrbe = function() {
            const id = selectedCard && selectedCard.id;
            const lvBefore = id ? ((cardLevels[id] || {}).level || 0) : 0;
            _origPlaceOrbe2.apply(this, arguments);
            const lvAfter = id ? ((cardLevels[id] || {}).level || 0) : 0;
            if (lvAfter > lvBefore) {
                awardXP(XP_REWARDS.level_card); playerStats.card_levels++; updateStat('card_levels', playerStats.card_levels);
                if (lvAfter >= MAX_LEVEL) { awardXP(XP_REWARDS.max_level_card); playerStats.max_level_cards++; updateStat('max_level_cards', playerStats.max_level_cards); }
            }
        };
        const _origCollectEcho2 = collectEcho;
        collectEcho = function() {
            const before = collectedEchoes.length; _origCollectEcho2();
            if (collectedEchoes.length > before) { awardXP(XP_REWARDS.collect_echo); playerStats.echoes = collectedEchoes.length; updateStat('echoes', collectedEchoes.length); }
        };
        const _origCollectDust2 = collectDust;
        collectDust = function() {
            const before = memorialDust; _origCollectDust2();
            if (memorialDust > before) { const gained = memorialDust-before; awardXP(XP_REWARDS.collect_dust); playerStats.dust_total += gained; updateStat('dust_total', playerStats.dust_total); }
        };
        const _origAddExperience2 = addExperience;
        addExperience = function() {
            const lvBefore = selectedCard ? (cardLevels[selectedCard.id]?.level||0) : 0;
            const dBefore  = memorialDust; _origAddExperience2();
            const spent = dBefore - memorialDust;
            if (spent > 0) { playerStats.dust_spent += spent; updateStat('dust_spent', playerStats.dust_spent); }
            const lvAfter = selectedCard ? (cardLevels[selectedCard.id]?.level||0) : 0;
            if (lvAfter > lvBefore) {
                awardXP(XP_REWARDS.level_card); playerStats.card_levels++; updateStat('card_levels', playerStats.card_levels);
                if (lvAfter >= MAX_LEVEL) { awardXP(XP_REWARDS.max_level_card); playerStats.max_level_cards++; updateStat('max_level_cards', playerStats.max_level_cards); }
            }
        };
        // placeEchoInSlot conservé pour compatibilité (ancien système carnet)
        // (applyEchoToCard, qui accordait l'XP, a été retirée.)

        window.addEventListener('load', () => { setTimeout(() => {
            updateProgressionHUD();
            updateAvatarMenuXP();
            checkBattlepassRewards(); // distribue le palier 1 (caméra, xpRequired:0) dès le départ
            updateCameraHUD();
        }, 150); });

        // ==================== POINTS D'INFORMATION ====================

        let currentInfoPoint = null;


