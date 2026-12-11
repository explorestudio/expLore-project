        // ══════════════════════════════════════════════════════════════
        // DIALOGUES DU CONTENU (11/12/2026, lots Q1-Q3)
        // ══════════════════════════════════════════════════════════════
        // Les PNJ (CONTENU.PNJ) et les dialogues rangés dans le contenu (QG :
        // CONTENU.DIALOGUES_QG ; quêtes : dialogueDebut / dialogueFin) sont
        // écrits dans l'éditeur. Une réplique du contenu = { pnj, texte } ; les
        // mots-clés colorés s'écrivent [[clé|mot]] (ou [[clé|mot|icone]] pour
        // l'icône), clés de VN_MOTS_CLES. Ces fonctions en font les répliques
        // du visual novel ({ speaker, line | html }) au moment où elles sont jouées.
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
