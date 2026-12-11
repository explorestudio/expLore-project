        // ══════════════════════════════════════════════════════════════
        // PERSONNAGES ET DIALOGUES DU CONTENU (11/12/2026)
        // ══════════════════════════════════════════════════════════════
        // CONTENU.PNJ : les personnages (fiche, présence en ville / près du joueur).
        // CONTENU.DIALOGUES : une seule liste, chaque dialogue avec son déclencheur :
        //   { id, titre, declencheur: { type: 'routine', lieu, pnj }      — on lui parle
        //                          | { type: 'evenement', evenement, quete?, etape? ('grappe:étape') },
        //     conditions: [{ type, valeur?, inverse? }], mode: 'suite' | 'une_par_une',
        //     repliques: [{ pnj, texte }] }
        // Routine : le PREMIER dialogue (dans l'ordre de la liste) dont les conditions
        // sont remplies est joué ; « une_par_une » : une réplique à chaque fois, en
        // boucle. Événement : TOUS les dialogues valables s'enchaînent, dans l'ordre.
        // Mots-clés colorés : [[clé|mot]] / [[clé|mot|icone]] (clés de VN_MOTS_CLES).
        //
        // Les deux listes ci-dessous sont recopiées dans tableau-de-bord/modeles.js ;
        // outils/construire.js vérifie qu'elles concordent. Une condition ou un
        // événement nouveau = du code ici (et une APK).
        const CONDITIONS_DIALOGUE = [
            { id: 'tutoriel_termine', titre: 'Tutoriel terminé' },
            { id: 'cle_explorium',    titre: 'Clé de l\'Explorium obtenue' },
            { id: 'explorium_ouvert', titre: 'Explorium ouvert' },
            { id: 'clara_au_qg',      titre: 'Clara est au QG' },
            { id: 'scene_ricardo',    titre: 'Scène de Ricardo vue (Clara a parlé du guéridon)' },
            { id: 'grade_min',        titre: 'Grade du joueur, au moins', valeur: 'grade' },
            { id: 'carte',            titre: 'Carte collectée', valeur: 'carte' },
            { id: 'quete_terminee',   titre: 'Quête locale terminée', valeur: 'quete' },
            { id: 'etape_terminee',   titre: 'Étape de quête de grappe terminée', valeur: 'etape' },
        ];
        const EVENEMENTS_DIALOGUE = [
            { id: 'qg_accueil',             titre: 'QG : premier passage (tutoriel terminé)' },
            { id: 'qg_fauteuil_verrouille', titre: 'QG : fauteuil de l\'Explorium encore verrouillé' },
            { id: 'qg_dormeur',             titre: 'QG : on touche un dormeur' },
            { id: 'qg_sphere',              titre: 'QG : on touche l\'objet du guéridon' },
            { id: 'explorium_ouverture',    titre: 'Ouverture de l\'Explorium (devant la nébuleuse)' },
            { id: 'quete_debut',            titre: 'Quête locale : départ', valeur: 'quete' },
            { id: 'quete_fin',              titre: 'Quête locale : réussite', valeur: 'quete' },
            { id: 'etape_debut',            titre: 'Étape de grappe : acceptée', valeur: 'etape' },
            { id: 'etape_fin',              titre: 'Étape de grappe : réussie', valeur: 'etape' },
        ];

        function conditionVraie(c) {
            let v;
            switch (c && c.type) {
                case 'tutoriel_termine': v = typeof _obDone !== 'undefined' && !!_obDone; break;
                case 'cle_explorium':    v = typeof _hubExploriumKey !== 'undefined' && !!_hubExploriumKey; break;
                case 'explorium_ouvert': v = typeof _hubExploriumOpened !== 'undefined' && !!_hubExploriumOpened; break;
                case 'clara_au_qg':      v = typeof _hubJfPresente === 'function' && !!_hubJfPresente(); break;
                case 'scene_ricardo':    v = typeof _tutoEtat === 'object' && !!_tutoEtat && !!_tutoEtat.s19; break;
                case 'grade_min':        v = typeof playerLevel === 'number' && playerLevel >= Number(c.valeur || 0); break;
                case 'carte':            v = Array.isArray(collectedCards) && collectedCards.includes(c.valeur); break;
                case 'quete_terminee':   v = Array.isArray(collectedCards) && collectedCards.includes(c.valeur); break;   // la carte n'est collectée qu'au bout de sa quête
                case 'etape_terminee': {
                    const [g, e] = String(c.valeur || '').split(':');
                    v = typeof grappeQuestState === 'object' && (grappeQuestState[g] || {})[e] === 'completed'; break;
                }
                default: v = false;   // condition inconnue de cette version : jamais remplie
            }
            return c && c.inverse ? !v : v;
        }
        const conditionsRemplies = (d) => (d.conditions || []).every(conditionVraie);
        const _dialogues = () => (Array.isArray(CONTENU.DIALOGUES) ? CONTENU.DIALOGUES : []);

        // Répliques d'un ÉVÉNEMENT : tous les dialogues valables, à la suite.
        function dialoguesEvenement(evenement, p) {
            p = p || {};
            return _dialogues().filter(d => {
                const x = d.declencheur || {};
                if (x.type !== 'evenement' || x.evenement !== evenement) return false;
                if (p.quete && x.quete !== p.quete) return false;
                if (p.grappe && x.etape !== p.grappe + ':' + p.etape) return false;   // étape désignée « grappe:étape »
                return conditionsRemplies(d);
            }).flatMap(d => lignesDialogue(d.repliques));
        }
        // Répliques d'une ROUTINE (on parle à un personnage dans un lieu).
        const _routineIdx = {};
        function dialogueRoutine(lieu, pnj) {
            const d = _dialogues().find(d => {
                const x = d.declencheur || {};
                return x.type === 'routine' && x.lieu === lieu && x.pnj === pnj && conditionsRemplies(d);
            });
            if (!d) return [];
            const l = lignesDialogue(d.repliques);
            if (d.mode !== 'une_par_une' || l.length < 2) return l;
            const i = (_routineIdx[d.id] || 0) % l.length;
            _routineIdx[d.id] = i + 1;
            return [l[i]];
        }

        function nomPnj(id) {
            // La jeune fille s'appelle « Clara » une fois présentée (nomClara).
            if (id === 'jeune_fille' && typeof nomClara === 'function') return nomClara();
            const p = (CONTENU.PNJ || {})[id];
            return p ? p.nom : (id || '');
        }
        function rendreMotsCles(t) {
            return String(t).replace(/\[\[([a-z_]+)\|([^\]|]+)(\|icone)?\]\]/g, (m, k, mot, ico) => vnMot(k, mot, !!ico));
        }
        function ligneDialogue(r) {
            const fr = String((r && r.texte) || '');
            if (!/\[\[/.test(fr)) return { speaker: nomPnj(r.pnj), line: fr };
            // Traduction : écrite sur la notation [[…]] dans l'éditeur ; le jeu
            // traduit le html rendu (T(entry.html)) : on fait le pont une fois.
            const html = rendreMotsCles(fr);
            if (I18N_EN[fr] && !I18N_EN[html.trim()]) I18N_EN[html.trim()] = rendreMotsCles(I18N_EN[fr]);
            return { speaker: nomPnj(r.pnj), html };
        }
        function lignesDialogue(liste) {
            return (Array.isArray(liste) ? liste : []).filter(r => r && String(r.texte || '').trim()).map(ligneDialogue);
        }
