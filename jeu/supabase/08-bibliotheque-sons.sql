-- ══════════════════════════════════════════════════════════════════════
-- ExpLore — 08 : bibliothèque de sons de l'éditeur (11/12/2026)
-- À exécuter une fois dans Supabase › SQL Editor (après 07-sons.sql).
--
-- 1. Un espace de stockage PRIVÉ « bibliotheque » : les sons Mixkit que
--    l'éditeur propose (onglet Sons). Seuls les admins les lisent et les
--    déposent. La licence Mixkit interdit de redistribuer les sons seuls :
--    la bibliothèque n'est donc jamais publique. Un son ATTRIBUÉ à un moment
--    du jeu est copié dans l'espace public « images » (dossier bruitages/) :
--    il fait alors partie du jeu, ce que la licence autorise.
-- 2. L'espace « images » accepte aussi le WAV (sons importés par David).
-- ══════════════════════════════════════════════════════════════════════

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bibliotheque', 'bibliotheque', false, 8388608,
        array['audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'application/json'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin lit la bibliothèque" on storage.objects;
create policy "admin lit la bibliothèque" on storage.objects
    for select to authenticated
    using (bucket_id = 'bibliotheque' and (select public.est_admin()));

drop policy if exists "admin dépose dans la bibliothèque" on storage.objects;
create policy "admin dépose dans la bibliothèque" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'bibliotheque' and (select public.est_admin()));

drop policy if exists "admin remplace dans la bibliothèque" on storage.objects;
create policy "admin remplace dans la bibliothèque" on storage.objects
    for update to authenticated
    using (bucket_id = 'bibliotheque' and (select public.est_admin()))
    with check (bucket_id = 'bibliotheque' and (select public.est_admin()));

-- Un son attribué (bruitages/mixkit-N.mp3) peut être redéposé à l'identique :
-- l'éditeur écrase alors le fichier existant (upsert), ce qui demande ce droit.
-- (Écraser demande aussi de pouvoir lire la ligne existante.)
drop policy if exists "admin voit les images" on storage.objects;
create policy "admin voit les images" on storage.objects
    for select to authenticated
    using (bucket_id = 'images' and (select public.est_admin()));

drop policy if exists "admin remplace des images" on storage.objects;
create policy "admin remplace des images" on storage.objects
    for update to authenticated
    using (bucket_id = 'images' and (select public.est_admin()))
    with check (bucket_id = 'images' and (select public.est_admin()));

update storage.buckets
set allowed_mime_types = array['image/webp', 'image/png', 'image/jpeg',
                               'audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg',
                               'audio/wav', 'audio/x-wav']
where id = 'images';
