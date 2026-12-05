-- ══════════════════════════════════════════════════════════════════════
-- ExpLore — base Supabase, étape 2 : ouvrir la table « parties » à l'appli.
--
-- À exécuter une fois (SQL Editor → coller → Run), après 01-parties.sql.
--
-- Les projets Supabase récents n'ouvrent plus d'eux-mêmes une nouvelle table
-- à l'API : sans ces droits, l'appli reçoit « permission denied ». Seuls les
-- joueurs connectés (comptes anonymes compris) les reçoivent, et les règles
-- RLS de 01-parties.sql limitent toujours chacun à SA ligne. Aucun droit de
-- suppression, aucun droit pour les visiteurs non connectés (anon).
-- ══════════════════════════════════════════════════════════════════════

grant select, insert, update on table public.parties to authenticated;
