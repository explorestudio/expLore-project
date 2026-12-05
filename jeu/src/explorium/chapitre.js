        // ═══════════════════════════════════════════════════════════
        // CHAPITRE PLEIN ET DÉVOILÉ — test Bellecour, section 23
        // La carte parle dans sa propre boîte de texte (pas le visual novel),
        // 5 s, quand son chapitre est plein et toutes ses entrées dévoilées.
        // Une fois par carte et par chapitre, le temps de la session.
        // Puis, à la clôture, le visuel du chapitre suivant est introduit.
        // ═══════════════════════════════════════════════════════════
        const _CHAP_PLEIN_LIGNES = [
            'J’ai besoin que tu m’aides, je sens que quelque chose se passe.',   // chapitre I   (« NIVEAU 1 »)
            'Je me sens changer, comme moins morcelée.',                           // chapitre II  (« NIVEAU 2 »)
            'Merci, il n’y a rien de pire que de s’oublier soi-même. Grâce à toi, j’ai récupéré mes souvenirs.',   // dernier (« NIVEAU MAX »)
        ];
        const _chapPleinDits = new Set();

        function _chapPleinParler(card, level) {
            if (!card) return;
            const cle = card.id + '_' + level;
            if (_chapPleinDits.has(cle)) return;
            setTimeout(() => {
                if (!selectedCard || selectedCard.id !== card.id || _chapPleinDits.has(cle)) return;
                // Seulement si la fiche est au premier plan : sinon, au prochain affichage
                if (!document.getElementById('cardDetailView')?.classList.contains('show')) return;
                if (document.getElementById('journalScreen')?.classList.contains('show')) return;
                if (document.getElementById('orbSynthOverlay')?.classList.contains('show')) return;
                _chapPleinDits.add(cle);
                const idx = level >= MAX_LEVEL - 1 ? 2 : Math.min(level, 1);
                if (typeof showBubble === 'function') showBubble(T(_CHAP_PLEIN_LIGNES[idx]), 'chapitre');
            }, 450);
        }

        // Après la clôture : la pastille du nouveau visuel se remplit, puis le
        // visuel s'installe sur place (morphing de la rangée des visuels).
        function _chapIntroVisuel(card) {
            const idx = _otTlPendingReveal;
            _otTlBuild(card);   // pose la rangée ; consomme le déblocage en attente
            if (idx < 0 || selectedCard !== card) return;
            const node = document.querySelector('.ot-tl .ot-tl-node[data-idx="' + idx + '"]');
            if (node) {
                node.classList.remove('unlocking');
                node.classList.add('ot-tl-remplit');
                node.addEventListener('animationend', () => node.classList.remove('ot-tl-remplit'), { once: true });
            }
            setTimeout(() => {
                if (selectedCard !== card) return;
                const holder = document.getElementById('cardArtContainer');
                if (holder) {
                    holder.classList.remove('chap-intro-eclat');
                    void holder.offsetWidth;
                    holder.classList.add('chap-intro-eclat');
                    setTimeout(() => holder.classList.remove('chap-intro-eclat'), 1300);
                }
                _otTlSelect(idx);
            }, 1150);
        }

        // ── Traductions des nouvelles chaînes (sections 17, 19 à 23) ──
        // Gabarits HTML : la clé est la chaîne exacte (cf. _vnRender → T(entry.html)).
        Object.assign(I18N_EN, {
            "Voix mémorielle": "Memory Voice",
            "Ces cartes se reconnaissent. Leur mémoire est restée là où elles se sont croisées, il y a longtemps : %1.": "These cards recognise each other. Their memory stayed where they crossed paths, long ago: %1.",
            "Rends-toi là-bas avec elles. Sur place, elles résonneront ensemble, et la scène retrouvera ses couleurs.": "Go there with them. On the spot, they will resonate together, and the scene will get its colours back.",
            "la jeune fille": "the girl",
            "Les cartes commencent à prendre leur place. Félicitations.": "The cards are starting to take their place. Congratulations.",
            [_ARR_HTML.ou]: 'You\'re probably wondering where you are? The ' + vnMot('explorium', 'Explorium') + '.',
            "Mmh. Tu ne sembles pas comme les autres, je ressens que tu ne comprends pas ce dont je te parle.": "Mmh. You don't seem like the others, I can sense you don't understand what I'm talking about.",
            [_ARR_HTML.sache]: 'Know that the ' + vnMot('nebuleuse', 'nebulae') + ' you have crystallised exist for themselves, but that they are irresistibly drawn to others to make sense of what they are. That is why you were pulled in here.',
            "L’Organisation a permis de circonscrire cette mémoire collective de façon plus “palpable” pour les gens comme… Toi.": "The Organisation made it possible to contain this collective memory in a more “tangible” way for people like… You.",
            [_ARR_HTML.reunir]: 'The more ' + vnMot('nebuleuse', 'nebulae') + ' you bring together, the more of their memory you give back, the more you\'ll understand everything at play here.',
            "Je sens ta concentration se perdre, je te laisse rejoindre %1 dans le monde réel.": "I feel your focus slipping, I'll let you rejoin %1 in the real world.",
            [_OB_HTML_PANORAMA]: 'Take a look at this ' + vnMot('panorama', 'panorama', true)
                + '. Sometimes I like to take my time, just to look around me. To keep a piece of what I’m living, for the space of an instant. You try it too.',
            [_OB_HTML_PANNEAU]: 'The Organisation briefly mentioned them at the last meeting of the Novice Sensitives. The '
                + vnMot('info', 'info points', true)
                + ' are anchoring supports, closely tied to the place where they stand. It would take too long to explain now, but know that you can act on them with the ' + vnMot('parchemin', 'scrolls') + ' you pick up along the way. Once assembled, they give up what they were hiding.',
            [_OB_HTML_PARCHEMIN]: 'Oh, a ' + vnMot('parchemin', 'scroll', true)
                + '. I’ve already gathered a few. On its own, it’s not much use. Think of it as a puzzle piece. Make room for it in your ' + vnMot('sac', 'bag') + ', it might be important.',
            "La carte s'épuise. La mémoire a besoin de temps, attends quelques heures qu’elle se ravive d’elle-même": "The card is wearing out. Memory needs time, wait a few hours for it to revive on its own",
            [_OB_HTML_ORBE]: 'You\'re already carrying a ' + vnMot('orbe', 'memory orb', true) + ', place it on the card: it gives back all its energy at once.',
            // QG (hub et Clara, Annexe B) : répliques à mots-clés (cf. _HUB_HTML)
            [_HUB_HTML.qg]: "Don't ask me where " + vnMot('qg', 'HQ') + " is. Professor Ricardo will explain, if you have an hour to spare.",
            [_HUB_HTML.explorium]: "To the left, your quarters. Here, the hall. At the back, the " + vnMot('explorium', 'Explorium') + " room. We don't open it to just anyone.",
            [_HUB_HTML.nebuleuses]: 'What ' + vnMot('nebuleuse', 'nebulae') + ' are? Go and talk to Professor Ricardo about it, he’s the expert on the matter',
            "Ces fauteuils, c'est moi qui les entretiens. On y part plus loin que n'importe quelle porte, sans bouger d'un pouce.": "I look after these armchairs. They take you further than any door, without moving an inch.",
            [_HUB_HTML.fauteuil]: "These armchairs aren't for visitors. First you have to learn to focus… You're still a Novice. It'll come.",
            "Ne touche pas à ça ! … Enfin. Il aide à se concentrer, à lâcher prise. Les novices en ont tous besoin, au début.": "Don't touch that! … Well. It helps you focus, to let go. Every novice needs it at first.",
            "Toujours pas besoin de ça ? Les autres vont finir par être jaloux.": "Still don't need that? The others are going to get jealous.",
            [_HUB_HTML.dormeur]: "Shh… Don't wake them. They're in the " + vnMot('explorium', 'Explorium') + ", they'll come back on their own.",
            [_HUB_HTML.porte]: "Behind this door, the " + vnMot('explorium', 'Explorium') + ". Every memory ever extracted, put back where it came from.",
            [_HUB_HTML.dedans]: "Wondering where you are? Inside a " + vnMot('nebuleuse', 'nebula') + ". The whole of " + vnMot('qg', 'HQ') + " exists only in there.",
            [_HUB_HTML.science]: "For a long time, we merely studied the " + vnMot('nebuleuse', 'nebulae') + " from afar. Then we learned to crystallise them. Here, everyone trains at it for months on end.",
            [_HUB_HTML.clara]: 'I can’t get over it, you were so fast crystallising the ' + vnMot('nebuleuse', 'nebulae') + '! It took me ages to manage it on an artefact during my training.',
            "J’ai besoin que tu m’aides, je sens que quelque chose se passe.": "I need you to help me, I can feel something is happening.",
            "Je me sens changer, comme moins morcelée.": "I feel myself changing, as if less fragmented.",
            "Merci, il n’y a rien de pire que de s’oublier soi-même. Grâce à toi, j’ai récupéré mes souvenirs.": "Thank you, there is nothing worse than forgetting yourself. Thanks to you, I have my memories back.",
            "Chapitre prêt à être clôturé": "Chapter ready to be closed",
            "Clôture-le depuis la fiche de la carte": "Close it from the card sheet",
        });

