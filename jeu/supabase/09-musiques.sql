-- ══════════════════════════════════════════════════════════════════════
-- ExpLore — 09 : musiques (11/12/2026)
-- À exécuter une fois dans Supabase › SQL Editor (après 08).
-- Une musique en boucle pèse plus qu'un son : l'espace public « images »
-- accepte désormais des fichiers jusqu'à 15 Mo (8 Mo avant). Les types
-- acceptés ne changent pas.
-- ══════════════════════════════════════════════════════════════════════
update storage.buckets
set file_size_limit = 15728640
where id = 'images';
