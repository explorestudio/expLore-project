-- ══════════════════════════════════════════════════════════════════════
-- ExpLore — base Supabase, étape 3b : l'éditeur de contenu.
--
-- À exécuter une fois, après 04 et 05 : SQL Editor → nouvelle requête →
-- coller tout le fichier → Run. Sans effet si on le relance.
--
-- 1. Le BROUILLON : une seule ligne, le contenu entier en cours d'édition,
--    commun à tous les admins. L'éditeur (jeu/tableau-de-bord/editeur.html)
--    y écrit ; la page Contenu le publie (table « contenu »).
--    « revision » augmente à chaque enregistrement : deux personnes qui
--    modifient en même temps ne s'écrasent pas sans le savoir.
-- 2. Les IMAGES : un espace de stockage public « images » (lecture par
--    tous, comme celles de l'appli) ; seuls les admins y déposent.
-- ══════════════════════════════════════════════════════════════════════

create table if not exists public.brouillon (
    id          int primary key default 1,
    donnees     json        not null,       -- json, pas jsonb : garde l'ordre des clés
    base_depot  json,                       -- contenu du dépôt au dernier import (fusion)
    revision    int         not null default 1,
    modifie_le  timestamptz not null default now(),
    modifie_par uuid        default auth.uid() references auth.users (id) on delete set null,
    constraint brouillon_unique check (id = 1)
);
comment on table public.brouillon is 'ExpLore : contenu du jeu en cours d''édition (une seule ligne).';

-- Date et auteur tenus par la base à chaque enregistrement.
create or replace function public.brouillon_horodater() returns trigger
language plpgsql set search_path = '' as $$
begin
    new.modifie_le := now();
    new.modifie_par := auth.uid();
    return new;
end $$;
drop trigger if exists brouillon_horodater on public.brouillon;
create trigger brouillon_horodater before update on public.brouillon
    for each row execute function public.brouillon_horodater();

alter table public.brouillon enable row level security;

drop policy if exists "admin lit le brouillon" on public.brouillon;
create policy "admin lit le brouillon" on public.brouillon
    for select to authenticated using ((select public.est_admin()));
drop policy if exists "admin crée le brouillon" on public.brouillon;
create policy "admin crée le brouillon" on public.brouillon
    for insert to authenticated with check ((select public.est_admin()));
drop policy if exists "admin modifie le brouillon" on public.brouillon;
create policy "admin modifie le brouillon" on public.brouillon
    for update to authenticated using ((select public.est_admin())) with check ((select public.est_admin()));

grant select, insert, update on table public.brouillon to authenticated;

-- ── Images ──
-- Public : chacun lit une image par son adresse. 2 Mo au plus par fichier.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 2097152, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "admin dépose des images" on storage.objects;
create policy "admin dépose des images" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'images' and (select public.est_admin()));
