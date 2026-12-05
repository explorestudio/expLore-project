        // ══════════════════════════════════════════════════════════════
        // CARNET SCRAPBOOK — catalogue des entrées illustrées
        // Une entrée déclarée ici est rendue en page d'album (photo
        // scotchée, légende manuscrite, post-it, tampon, lecteur audio,
        // dossier de photos, frise, écran de liens). Les entrées absentes
        // du catalogue gardent le rendu texte existant : le carnet est
        // inchangé tant qu'aucune n'est déclarée.
        // Forme : { cardId: [ { level, index, template, title, image, ... } ] }
        //
        // 7 gabarits : image_citation, image_anecdote_postit,
        // illustration_list, two_images_compare, audio_entry, links_screen,
        // timeline_page.
        //
        // MISE EN PAGE SEULEMENT : le texte des entrées vient de
        // CARD_DIALOGUES (`entry.text`). Un gabarit ne déclare un `body`
        // que s'il veut s'écarter de ce texte.
        //
        // Le moteur ne connaît aucune carte : ni identifiant, ni dossier
        // d'assets en dur. Tout ce qui est propre à une carte vit ici,
        // dans ses données.
        //
        // ── RECETTE : ajouter le carnet d'une carte ──
        // 1. Choisir la colonne vertébrale narrative PROPRE à la carte.
        //    La structure d'une autre carte n'est pas un modèle imposé :
        //    un procès s'instruit, un bâtiment se visite, un objet se démonte.
        // 2. Déclarer `artByLevel` sur la définition de la carte (un visuel
        //    par niveau ; `null` pour un visuel à venir, le moteur retombe
        //    alors sur `card.art` sans 404).
        // 3. Restructurer les entrées de CARD_DIALOGUES : le titre d'arc va
        //    dans `entry.date` au format « Arc I · Titre », et chaque page
        //    déclare son `_type` ('text' | 'visual' | 'audio') — c'est lui
        //    qui commande la fourniture consommée et la pastille affichée.
        // 4. Déclarer la mise en page ici, une entrée par page, repérée par
        //    `level` + `index` (l'index suit l'ordre des entrées du niveau).
        // 5. Ranger les assets dans ./assets/Cards/[Dossier_carte]/ — casse
        //    exacte, sans espace ni accent : GitHub Pages et le wrap APK y
        //    sont sensibles. Une clé `image` absente = page texte-seule ;
        //    un chemin renseigné dont le fichier manque = « Image à venir ».
        // 6. Tester avec le bouton de révélation du panneau de test.
