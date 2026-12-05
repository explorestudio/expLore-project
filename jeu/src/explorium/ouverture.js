        // ═══════════════════════════════════════════════════════
        // OUVERTURE / FERMETURE
        // ═══════════════════════════════════════════════════════
        let v2MapLoaded = false;
        function openVoutV2() {
            const screen = document.getElementById('voutV2Screen');
            if (!screen) return;
            // Clear pastille "nouveau" : le joueur entre dans l'Explorium
            if (typeof clearVaultNotification === 'function') clearVaultNotification();
            // Fermer les éventuelles modales V1 ouvertes
            if (typeof closeGrappeQuestModal === 'function') closeGrappeQuestModal();
            if (typeof closeFragmentPanel === 'function') closeFragmentPanel();

            // Déplacer la modale grappeQuestModal dans #mainApp si elle est ailleurs
            // (par défaut elle est dans #mindmapScreen). On le fait UNE FOIS pour qu'elle
            // soit accessible depuis V1 ou V2 indifféremment.
            const modal = document.getElementById('grappeQuestModal');
            const mainApp = document.getElementById('mainApp');
            if (modal && mainApp && modal.parentElement !== mainApp) {
                mainApp.appendChild(modal);
            }

            // Charger la carte une seule fois
            const img = document.getElementById('v2MapImg');
            if (!v2MapLoaded) {
                img.src = V2_LYON_MAP_DATA_URI;
                v2MapLoaded = true;
            }
            screen.classList.add('show');
            // Setup SVG dimensions une fois l'image chargée
            const finishSetup = () => {
                V2_MAP_W = img.naturalWidth || 941;
                V2_MAP_H = img.naturalHeight || 1672;
                img.style.width = V2_MAP_W + 'px';
                img.style.height = V2_MAP_H + 'px';
                const svg = document.getElementById('v2Svg');
                svg.setAttribute('width', V2_MAP_W);
                svg.setAttribute('height', V2_MAP_H);
                svg.setAttribute('viewBox', `0 0 ${V2_MAP_W} ${V2_MAP_H}`);
                v2SyncLumensFromV1();
                // Première ouverture (ou ancienne sauvegarde) : rien à faire apparaître
                if (!Array.isArray(v2CartesRevelees)) v2RevelerToutesLesCartes();
                if (!v2PrereqVus) { v2InitPrereqVus(); try { saveProgress(); } catch (e) {} }
                if (!v2SelectedGrappeId || !GRAPPE_QUESTS[v2SelectedGrappeId]) {
                    v2SelectedGrappeId = v2GrappesVisibles()[0] || null;
                }
                v2RenderAll();
                v2CenterOnPresquile();
                v2AnnoncerNouveauxMedias();
                v2AttachPanZoom();
                // Si des lumens sont en attente d'animation, lancer la séquence cinématique
                // SAUF si une post-validation va ouvrir la fresque (séquence reportée à la fermeture)
                if (v2SequenceEnAttente() && !window._v2SuppressLumenSequence) {
                    v2PlayPendingCardsSequence();   // nouvelles cartes, puis lumens
                }
            };
            if (img.complete && img.naturalWidth) finishSetup();
            else img.onload = finishSetup;
        }
        function closeVoutV2() {
            // La planche vit dans #mainApp, hors de l'Explorium : sans ça, elle
            // restait affichée seule sur la mappe.
            const vr = document.getElementById('verriereScreen');
            if (vr && vr.classList.contains('show') && typeof fermerVerriere === 'function') fermerVerriere();
            document.getElementById('voutV2Screen').classList.remove('show');
            // Fermer aussi l'ancien mindmapScreen qui peut être ouvert en arrière-plan
            const oldMindmap = document.getElementById('mindmapScreen');
            if (oldMindmap) oldMindmap.classList.remove('show');
            if (typeof closeFragmentPanel === 'function') closeFragmentPanel();
            if (typeof _showNearbyConsoles === 'function') _showNearbyConsoles('explorium');
            // Première sortie après l'ouverture de la porte : le cadenas tombe.
            if (_hubPadlockPopPending) setTimeout(_hubPlayPadlockPop, 450);
            _exploriumDepuisQG = false;
        }

        // Bouton retour de l'Explorium : venu du QG (un fauteuil), on y revient,
        // dans la salle de l'Explorium ; sinon, la mappe (David, 24/10).
        function v2Retour() {
            const versQG = _exploriumDepuisQG;
            _exploTransitionSortie();   // « retour à soi » (24/10)
            closeVoutV2();
            if (versQG) { _studioNextZone = 2; openStudioScreen(); }
        }

        // Refresh de la V2 quand l'état change (à appeler après gain de carte, accept de quête, etc.)
        function v2RefreshIfOpen() {
            const screen = document.getElementById('voutV2Screen');
            if (screen && screen.classList.contains('show')) {
                v2RenderAll();
            }
        }

        // Appelée à la fermeture d'un écran qui pouvait être ouvert PAR-DESSUS l'Explorium
        // (fiche carte, fresque, modale grappe). Si on revient à l'Explorium au premier plan
        // et qu'il y a des lumens en attente, on lance la séquence cinématique.
        function v2OnReturnToExplorium() {
            const screen = document.getElementById('voutV2Screen');
            if (!screen || !screen.classList.contains('show')) return;
            // Vérifier qu'aucun écran enfant n'est encore ouvert au-dessus de l'Explorium
            const fresque = document.getElementById('fresqueModal');
            const verriere = document.getElementById('verriereScreen');
            const grappeModal = document.getElementById('grappeQuestModal');
            const cardDetail = document.getElementById('cardDetailView');
            const fresqueOpen = fresque && fresque.classList.contains('show');
            const verriereOpen = verriere && verriere.classList.contains('show');
            const grappeOpen = grappeModal && grappeModal.classList.contains('show');
            const cardOpen = cardDetail && cardDetail.classList.contains('show');
            if (fresqueOpen || verriereOpen || grappeOpen || cardOpen) return;
            // Si la séquence est explicitement suppressée (post-validation gère son propre timing), on attend
            if (window._v2SuppressLumenSequence) return;
            // Sync au cas où de nouveaux lumens ont été gagnés, puis lancer la séquence si pending
            if (typeof v2SyncLumensFromV1 === 'function') v2SyncLumensFromV1();
            if (v2SequenceEnAttente() && !v2LumenSequencePlaying && !v2CartesSequencePlaying) {
                setTimeout(() => {
                    // Re-vérifier juste avant de lancer (l'état a pu changer pendant le délai)
                    const sc = document.getElementById('voutV2Screen');
                    if (sc && sc.classList.contains('show')
                        && !(document.getElementById('fresqueModal')?.classList.contains('show'))
                        && !(document.getElementById('verriereScreen')?.classList.contains('show'))
                        && !(document.getElementById('grappeQuestModal')?.classList.contains('show'))
                        && !(document.getElementById('cardDetailView')?.classList.contains('show'))
                        && v2SequenceEnAttente() && !v2LumenSequencePlaying && !v2CartesSequencePlaying) {
                        v2PlayPendingCardsSequence();
                    }
                }, 400);
            }
        }

