-- ExpLore — les sons des pages du carnet (07/12/2026).
--
-- L'éditeur envoie les enregistrements des pages « audio » dans le même
-- espace que les images (« images »). Cet espace n'acceptait que des images
-- de 2 Mo au plus : on y ajoute les formats audio, et la limite passe à 8 Mo.
-- Les images restent petites : l'éditeur les réduit et les convertit avant l'envoi.
--
-- À exécuter une fois, dans Supabase → SQL Editor. Rien d'autre ne change :
-- seuls les admins peuvent déposer (règle de 06-editeur.sql).

update storage.buckets
set file_size_limit = 8388608,
    allowed_mime_types = array['image/webp', 'image/png', 'image/jpeg',
                               'audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg']
where id = 'images';
