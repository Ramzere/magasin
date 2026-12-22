-- Magasin : tables et fonctions (à exécuter une fois dans Supabase).
-- Lecture publique, écriture uniquement via les fonctions ci-dessous, avec un jeton de session.
begin;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table public.magasin_articles (
  id         uuid primary key default gen_random_uuid(),
  nom        text not null check (char_length(btrim(nom)) between 1 and 80),
  categorie  text not null default 'Divers' check (char_length(btrim(categorie)) between 1 and 30),
  quantite   integer not null default 0 check (quantite between 0 and 99999),
  seuil      integer not null default 0 check (seuil between 0 and 99999),
  dessin     text not null default 'boite' check (dessin ~ '^[a-z0-9]{1,20}$'),
  lieu       text not null default '' check (char_length(lieu) <= 60),
  note       text not null default '' check (char_length(note) <= 600),
  lien       text not null default '' check (lien = '' or (lien ~* '^https?://' and char_length(lien) <= 500)),
  photo      text check (photo is null or (char_length(photo) <= 200000 and photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$')),
  photo_le   timestamptz,
  modifie_le timestamptz not null default now()
);

create table public.magasin_acces (
  id            boolean primary key default true check (id),
  code_hash     text,
  cle_hash      text,               -- clé d'installation, à usage unique
  essais        integer not null default 0,
  bloque_jusqua timestamptz
);

create table public.magasin_sessions (
  jeton_hash text primary key,
  expire_le  timestamptz not null default now() + interval '180 days'
);

alter table public.magasin_articles enable row level security;
alter table public.magasin_acces    enable row level security;
alter table public.magasin_sessions enable row level security;

revoke all on public.magasin_articles, public.magasin_acces, public.magasin_sessions from anon, authenticated;
grant select on public.magasin_articles to anon, authenticated;
create policy "lecture publique" on public.magasin_articles for select to anon, authenticated using (true);

-- ---------- fonctions internes ----------
create function public.magasin_empreinte(p text) returns text
language sql immutable set search_path = '' as
$$ select encode(sha256(convert_to(p, 'UTF8')), 'hex') $$;

create function public.magasin_session_ok(p_jeton text) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.magasin_sessions
   where jeton_hash = public.magasin_empreinte(p_jeton) and expire_le > now()) $$;

create function public.magasin_ouvrir_session() returns text
language plpgsql security definer set search_path = '' as $$
declare v text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  delete from public.magasin_sessions where expire_le < now();
  insert into public.magasin_sessions(jeton_hash) values (public.magasin_empreinte(v));
  return v;
end $$;

-- ---------- fonctions appelées par le site ----------
create function public.magasin_installer(p_cle text, p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.magasin_acces;
begin
  select * into a from public.magasin_acces for update;
  if a.cle_hash is null or a.cle_hash is distinct from public.magasin_empreinte(p_cle) then
    return jsonb_build_object('ok', false, 'raison', 'cle');
  end if;
  if p_code is null or char_length(p_code) < 6 or octet_length(p_code) > 72 then
    return jsonb_build_object('ok', false, 'raison', 'court');
  end if;
  update public.magasin_acces set code_hash = extensions.crypt(p_code, extensions.gen_salt('bf', 10)),
    cle_hash = null, essais = 0, bloque_jusqua = null where id;
  delete from public.magasin_sessions where true;
  return jsonb_build_object('ok', true, 'jeton', public.magasin_ouvrir_session());
end $$;

create function public.magasin_connexion(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.magasin_acces;
begin
  select * into a from public.magasin_acces for update;
  if a.code_hash is null then return jsonb_build_object('ok', false, 'raison', 'installation'); end if;
  if a.bloque_jusqua > now() then return jsonb_build_object('ok', false, 'raison', 'bloque'); end if;
  if p_code is not null and octet_length(p_code) <= 72
     and extensions.crypt(p_code, a.code_hash) = a.code_hash then
    update public.magasin_acces set essais = 0, bloque_jusqua = null where id;
    return jsonb_build_object('ok', true, 'jeton', public.magasin_ouvrir_session());
  end if;
  update public.magasin_acces set
    essais = case when essais >= 7 then 0 else essais + 1 end,
    bloque_jusqua = case when essais >= 7 then now() + interval '10 minutes' end where id;
  return jsonb_build_object('ok', false, 'raison', 'code');
end $$;

create function public.magasin_deconnexion(p_jeton text) returns void
language sql security definer set search_path = '' as
$$ delete from public.magasin_sessions where jeton_hash = public.magasin_empreinte(p_jeton) $$;

create function public.magasin_ajuster(p_jeton text, p_id uuid, p_delta integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare q integer;
begin
  if not public.magasin_session_ok(p_jeton) then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  update public.magasin_articles
    set quantite = least(99999, greatest(0, quantite::bigint + p_delta))::integer, modifie_le = now()
    where id = p_id returning quantite into q;
  if q is null then return jsonb_build_object('ok', false, 'raison', 'absent'); end if;
  return jsonb_build_object('ok', true, 'quantite', q);
end $$;

-- p.photo : absent = on garde la photo, null = on la retire, texte = on la remplace
create function public.magasin_enregistrer(p_jeton text, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.magasin_articles;
begin
  if not public.magasin_session_ok(p_jeton) then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  insert into public.magasin_articles as m (id, nom, categorie, quantite, seuil, dessin, lieu, note, lien, photo, photo_le)
  values (
    coalesce((p->>'id')::uuid, gen_random_uuid()), btrim(p->>'nom'),
    coalesce(nullif(btrim(p->>'categorie'), ''), 'Divers'),
    coalesce((p->>'quantite')::integer, 0), coalesce((p->>'seuil')::integer, 0),
    coalesce(nullif(p->>'dessin', ''), 'boite'), btrim(coalesce(p->>'lieu', '')),
    btrim(coalesce(p->>'note', '')), btrim(coalesce(p->>'lien', '')),
    p->>'photo', case when p->>'photo' is not null then now() end)
  on conflict (id) do update set
    nom = excluded.nom, categorie = excluded.categorie, quantite = excluded.quantite, seuil = excluded.seuil,
    dessin = excluded.dessin, lieu = excluded.lieu, note = excluded.note, lien = excluded.lien,
    photo = case when p ? 'photo' then excluded.photo else m.photo end,
    photo_le = case when p ? 'photo' then excluded.photo_le else m.photo_le end,
    modifie_le = now()
  returning * into r;
  return jsonb_build_object('ok', true, 'article', to_jsonb(r) - 'photo');
end $$;

create function public.magasin_supprimer(p_jeton text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.magasin_session_ok(p_jeton) then return jsonb_build_object('ok', false, 'raison', 'session'); end if;
  delete from public.magasin_articles where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.magasin_empreinte(text), public.magasin_session_ok(text), public.magasin_ouvrir_session(),
  public.magasin_installer(text, text), public.magasin_connexion(text), public.magasin_deconnexion(text),
  public.magasin_ajuster(text, uuid, integer), public.magasin_enregistrer(text, jsonb), public.magasin_supprimer(text, uuid)
  from public, anon, authenticated;
grant execute on function public.magasin_installer(text, text), public.magasin_connexion(text), public.magasin_deconnexion(text),
  public.magasin_ajuster(text, uuid, integer), public.magasin_enregistrer(text, jsonb), public.magasin_supprimer(text, uuid)
  to anon, authenticated;

-- ---------- stock de départ ----------
insert into public.magasin_articles (nom, categorie, quantite, dessin) values
  ('Driver moteur L298N',               'Moteurs',       1, 'pont'),
  ('Driver pas à pas A4988',            'Moteurs',       1, 'driver'),
  ('Carte extension A4988',             'Moteurs',       1, 'extension'),
  ('Moteur Motech MT-1704HS168A',       'Moteurs',       1, 'moteur'),
  ('Moteur 17HD4063-03N',               'Moteurs',       1, 'moteur'),
  ('Module de pilotage MOS',            'Puissance',     5, 'mosfet'),
  ('Convertisseur 12V-5V',              'Puissance',     2, 'convertisseur'),
  ('Relais JQC3F-05VDC-C',              'Puissance',     4, 'relais'),
  ('Switch ON/OFF',                     'Puissance',     6, 'interrupteur'),
  ('Module MAX485 5V',                  'Communication', 1, 'module'),
  ('Adaptateur TTL-RS485 DollaTek',     'Communication', 4, 'module'),
  ('PN532 Breakout Board',              'Communication', 4, 'nfc'),
  ('Arduino MKR FOX 1200 (ABX00014)',   'Cartes',        1, 'nano'),
  ('Nano V3 puce CH340',                'Cartes',        1, 'nano'),
  ('Shield Nano V3',                    'Cartes',        1, 'shield'),
  ('ESP32-DEV-38P USB-C',               'Cartes',        1, 'esp32'),
  ('Arduino Uno R3',                    'Cartes',        1, 'uno'),
  ('Arduino Mega 2560',                 'Cartes',        1, 'mega'),
  ('Raspberry Pi 4 Model B',            'Cartes',        1, 'raspberry'),
  ('Raspberry Pi Model B+ V1.2',        'Cartes',        2, 'raspberry'),
  ('HX711 DollaTek',                    'Capteurs',      5, 'balance');

insert into public.magasin_acces (id) values (true);
commit;
