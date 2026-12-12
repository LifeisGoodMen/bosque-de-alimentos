-- =====================================================================
-- BOSQUE DE ALIMENTOS · Esquema de la base de datos (Supabase / PostgreSQL)
-- Última revisión: 5 dic 2026
--
-- Sirve para: (1) leer la estructura completa en un solo lugar, (2) armar el
-- MER, y (3) reconstruir la base desde cero ejecutándolo en el SQL Editor.
--
-- Orden:  1 tipos · 2 tablas · 3 índices · 4 funciones · 5 triggers
--         6 RLS (seguridad por fila) · 7 permisos de API · 8 datos iniciales
--
-- Verificado contra tu base real el 5 dic 2026: columnas, restricciones,
-- índices, políticas, triggers, permisos y el código exacto de las funciones.
-- La marca [V] indica "verificado".
--
-- Si lo ejecutás sobre una base que ya tiene estas tablas, va a dar errores
-- de "already exists": está pensado para una base vacía.
-- =====================================================================


-- =====================================================================
-- 1. TIPOS (enums)                                                [V]
-- =====================================================================
create type public.app_role    as enum ('visitor', 'user', 'admin');
create type public.task_status as enum ('not_started', 'in_progress', 'in_review', 'completed');
create type public.bed_kind    as enum ('vertical', 'top_u');


-- =====================================================================
-- 2. TABLAS
-- =====================================================================

-- ---------- Personas y permisos ----------
-- profiles: una fila por persona que alguna vez inició sesión. Mismo id que auth.users.   [V]
create table public.profiles (
  id                    uuid primary key references auth.users(id) on delete cascade,
  email                 text not null,
  full_name             text,
  avatar_url            text,
  role                  public.app_role not null default 'visitor',
  can_edit_terrain      boolean not null default false,
  can_manage_map        boolean not null default false,
  can_execute_tasks     boolean not null default false,
  can_manage_tasks      boolean not null default false,
  can_manage_news       boolean not null default false,
  can_moderate_comments boolean not null default false,
  can_manage_users      boolean not null default false,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- authorized_emails: invitaciones. Se aplican al primer ingreso (o al instante si ya existe el perfil).   [V]
create table public.authorized_emails (
  email                 text primary key check (email = lower(email)),
  role                  public.app_role not null default 'user',
  can_edit_terrain      boolean not null default false,
  can_manage_map        boolean not null default false,
  can_execute_tasks     boolean not null default false,
  can_manage_tasks      boolean not null default false,
  can_manage_news       boolean not null default false,
  can_moderate_comments boolean not null default false,
  can_manage_users      boolean not null default false,
  note                  text,
  invited_by            uuid references public.profiles(id) on delete set null,
  created_at            timestamptz not null default now()
);

-- ---------- Terreno y canteros ----------
-- terrain_config: UNA sola fila (id = 1) con todas las medidas editables.   [V]
create table public.terrain_config (
  id                   smallint primary key default 1 check (id = 1),
  name                 text not null default 'Bosque de Alimentos',
  width_m              numeric(7,2) not null default 52,    -- (sin uso actual: el mapa se arma desde el cerco)
  length_m             numeric(7,2) not null default 40,    -- (sin uso actual)
  fence_color          text not null default '#dc2626',
  bed_width_m          numeric(5,2) not null default 1.2,
  bed_length_m         numeric(5,2) not null default 10,
  top_bed_thickness_m  numeric(5,2) not null default 1.2,
  path_width_m         numeric(5,2) not null default 0.80 check (path_width_m > 0),
  top_gap_m            numeric(5,2) not null default 1.00 check (top_gap_m >= 0),
  door_gap_m           numeric(5,2) not null default 2.00 check (door_gap_m >= 0),
  door_width_m         numeric(5,2) not null default 3.00 check (door_width_m > 0),
  fence_margin_side_m  numeric(5,2) not null default 1.00 check (fence_margin_side_m >= 0),
  fence_margin_top_m   numeric(5,2) not null default 1.00 check (fence_margin_top_m >= 0),
  -- La U invertida (cortinas de viento) es más grande que los canteros internos
  u_bed_width_m        numeric(5,2) not null default 1.80 check (u_bed_width_m > 0),
  u_path_width_m       numeric(5,2) not null default 1.20 check (u_path_width_m > 0),
  bed_color            text not null default '#d8c08a' check (bed_color ~* '^#[0-9a-f]{6}$'),
  updated_at           timestamptz not null default now()
);

-- beds: un cantero por fila (C01…C27 numerados de derecha a izquierda, ARM_NE/ARM_SO y TOP). La posición NO se guarda: se calcula en el código.   [V]
create table public.beds (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique,
  name          text not null,
  kind          public.bed_kind not null default 'vertical',
  x_m           numeric(7,2),                      -- (en desuso)
  y_m           numeric(7,2),                      -- (en desuso)
  width_m       numeric(6,2) not null check (width_m > 0),
  length_m      numeric(6,2) not null check (length_m > 0),
  thickness_m   numeric(5,2),
  rotation_deg  numeric(6,2) not null default 0,   -- (en desuso: los canteros no rotan)
  sort_order    int not null default 0,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------- Catálogo y plantas ----------
-- plant_categories: grupos de especies (Frutal, Aromática…). Sin color.   [V]
create table public.plant_categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);

-- species: el catálogo. El color y las etiquetas viven acá, no en cada planta.   [V]
create table public.species (
  id              uuid primary key default gen_random_uuid(),
  name            text not null check (length(btrim(name)) between 1 and 120),
  scientific_name text check (scientific_name is null or length(scientific_name) <= 120),
  category_id     uuid references public.plant_categories(id) on delete set null,
  color           text not null default '#4D7C0F' check (color ~* '^#[0-9a-f]{6}$'),
  tags            text[] not null default '{}',
  notes           text check (notes is null or length(notes) <= 1000),
  created_by      uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- plants: una planta individual. Posición relativa a su cantero.   [V]
--   lateral_m: + derecha / - izquierda desde el eje central.  along_m: 0 = extremo de la puerta.
create table public.plants (
  id          uuid primary key default gen_random_uuid(),
  bed_id      uuid not null references public.beds(id) on delete cascade,
  species_id  uuid not null references public.species(id) on delete restrict,
  lateral_m   numeric(6,3) not null default 0,
  along_m     numeric(7,3) not null default 0 check (along_m >= 0),
  planted_at  date,
  notes       text,
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- plant_batches: un lote (1 o 2 líneas). No se guardan las plantas una por una: el código las calcula.   [V]
--   removed_slots: huecos quitados (línea*1000 + posición).
create table public.plant_batches (
  id             uuid primary key default gen_random_uuid(),
  bed_id         uuid not null references public.beds(id) on delete cascade,
  species_id     uuid not null references public.species(id) on delete restrict,
  planted_at     date,
  notes          text,
  lines          smallint not null default 1 check (lines in (1, 2)),
  quantity       int not null check (quantity between 1 and 999),          -- por línea
  spacing_m      numeric(5,2) not null check (spacing_m > 0),
  line_gap_m     numeric(5,2) not null default 0.40 check (line_gap_m >= 0),
  lateral_m      numeric(6,3) not null default 0,                           -- centro de las líneas
  along_start_m  numeric(7,3) not null default 0 check (along_start_m >= 0),
  removed_slots  int[] not null default '{}',
  created_by     uuid references public.profiles(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ---------- Tareas y pines ----------
-- map_pins: punto en el mapa, en metros desde el centro de la puerta.   [V]
--   x_m: + derecha / - izquierda.  y_m: + hacia el fondo / - hacia la calle.
create table public.map_pins (
  id          uuid primary key default gen_random_uuid(),
  x_m         numeric(7,2) not null,
  y_m         numeric(7,2) not null,
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint map_pins_range check (abs(x_m) <= 500 and abs(y_m) <= 500)
);

-- tasks   [V]
create table public.tasks (
  id              uuid primary key default gen_random_uuid(),
  title           text not null check (length(btrim(title)) > 0),
  description     text not null check (length(btrim(description)) > 0),
  tools           text,
  start_date_min  date,                                      -- no empezar antes de…
  end_date_max    date,                                      -- terminar a más tardar… (opcional)
  alert_days      int not null default 3 check (alert_days between 0 and 60),
  is_priority     boolean not null default false,            -- marca manual, no es un estado
  status          public.task_status not null default 'not_started',
  pin_id          uuid references public.map_pins(id) on delete set null,
  submitted_by    uuid references public.profiles(id) on delete set null,
  submitted_at    timestamptz,
  approved_by     uuid references public.profiles(id) on delete set null,
  approved_at     timestamptz,
  recurrence_rule text,                                      -- FUTURO: tareas recurrentes (RRULE)
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (start_date_min is null or end_date_max is null or start_date_min <= end_date_max)
);

-- ---------- Muro de visitantes ----------
-- visitor_comments   [V]  (bed_id y plant_id existen desde el diseño inicial y hoy no se usan)
create table public.visitor_comments (
  id            uuid primary key default gen_random_uuid(),
  author_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  author_name   text,
  author_avatar text,
  body          text not null,
  bed_id        uuid references public.beds(id) on delete cascade,
  plant_id      uuid references public.plants(id) on delete cascade,
  created_at    timestamptz not null default now(),
  constraint visitor_comments_body_short check (length(btrim(body)) between 1 and 300) not valid
);

-- ---------- Noticias ----------
-- news_posts: created_by es solo auditoría; la web no puede leerlo (ver permisos).   [V]
create table public.news_posts (
  id          uuid primary key default gen_random_uuid(),
  title       text check (title is null or length(btrim(title)) between 1 and 120),
  body        text not null check (length(btrim(body)) between 1 and 5000),
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);

-- news_comments: nombre y foto se copian del perfil al publicar.   [V]
create table public.news_comments (
  id            uuid primary key default gen_random_uuid(),
  news_id       uuid not null references public.news_posts(id) on delete cascade,
  author_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  author_name   text,
  author_avatar text,
  body          text not null check (length(btrim(body)) between 1 and 300),
  created_at    timestamptz not null default now()
);

-- news_replies: UNA respuesta institucional por comentario (comment_id único).   [V]
create table public.news_replies (
  id          uuid primary key default gen_random_uuid(),
  comment_id  uuid not null unique references public.news_comments(id) on delete cascade,
  body        text not null check (length(btrim(body)) between 1 and 500),
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);


-- =====================================================================
-- 3. ÍNDICES (además de los de clave primaria y UNIQUE de arriba)   [V]
-- =====================================================================
create unique index profiles_email_key         on public.profiles (lower(email));
create unique index species_name_key           on public.species (lower(btrim(name)));
create unique index tasks_pin_key              on public.tasks (pin_id) where pin_id is not null;
create index species_category_idx              on public.species (category_id);
create index plants_bed_idx                    on public.plants (bed_id);
create index plants_species_idx                on public.plants (species_id);
create index plant_batches_bed_idx             on public.plant_batches (bed_id);
create index plant_batches_species_idx         on public.plant_batches (species_id);
create index tasks_status_idx                  on public.tasks (status);
create index comments_bed_idx                  on public.visitor_comments (bed_id, created_at desc);
create index news_posts_created_idx            on public.news_posts (created_at desc);
create index news_comments_post_idx            on public.news_comments (news_id, created_at);


-- =====================================================================
-- 4. FUNCIONES   (código exacto de tu base)   [V]
-- =====================================================================

-- Pone updated_at = ahora en cada UPDATE (la usan casi todas las tablas).
CREATE OR REPLACE FUNCTION public.set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  new.updated_at = now();
  return new;
end $function$;

-- ¿La persona actual es admin?
CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(
    (select p.role = 'admin' from public.profiles p where p.id = (select auth.uid())),
    false);
$function$;

-- ¿Tiene este permiso? Admin: siempre. Rol user: según su casilla. Visitante: nunca.
CREATE OR REPLACE FUNCTION public.has_perm(perm text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((
    select p.role = 'admin' or (p.role = 'user' and case perm
      when 'can_edit_terrain'      then p.can_edit_terrain
      when 'can_manage_map'        then p.can_manage_map
      when 'can_execute_tasks'     then p.can_execute_tasks
      when 'can_manage_tasks'      then p.can_manage_tasks
      when 'can_manage_news'       then p.can_manage_news
      when 'can_moderate_comments' then p.can_moderate_comments
      when 'can_manage_users'      then p.can_manage_users
      else false end)
    from public.profiles p where p.id = (select auth.uid())
  ), false);
$function$;

-- Al primer login crea el perfil y copia el rol y los permisos de la invitación.
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a public.authorized_emails%rowtype;
begin
  select * into a from public.authorized_emails where email = lower(new.email);

  insert into public.profiles (
    id, email, full_name, avatar_url, role,
    can_edit_terrain, can_manage_map, can_execute_tasks, can_manage_tasks,
    can_manage_news, can_moderate_comments, can_manage_users
  ) values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture'),
    coalesce(a.role, 'visitor'),
    coalesce(a.can_edit_terrain, false), coalesce(a.can_manage_map, false),
    coalesce(a.can_execute_tasks, false), coalesce(a.can_manage_tasks, false),
    coalesce(a.can_manage_news, false), coalesce(a.can_moderate_comments, false),
    coalesce(a.can_manage_users, false)
  );
  return new;
end $function$;

-- Si se invita a alguien que ya tiene perfil, le aplica el rol y los permisos al instante.
CREATE OR REPLACE FUNCTION public.apply_invite_to_existing_profile()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  update public.profiles set
    role = new.role,
    can_edit_terrain = new.can_edit_terrain, can_manage_map = new.can_manage_map,
    can_execute_tasks = new.can_execute_tasks, can_manage_tasks = new.can_manage_tasks,
    can_manage_news = new.can_manage_news, can_moderate_comments = new.can_moderate_comments,
    can_manage_users = new.can_manage_users
  where lower(email) = new.email;
  return new;
end $function$;

-- Límites del gerente: no toca admins, ni a otro gerente, ni a sí mismo.
CREATE OR REPLACE FUNCTION public.guard_profile_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  allowed text[] := array['role','can_edit_terrain','can_manage_map','can_execute_tasks',
                          'can_manage_tasks','can_manage_news','can_moderate_comments','updated_at'];
begin
  if auth.uid() is null or public.is_admin() then return new; end if;   -- SQL Editor o admin

  if old.id = auth.uid() then
    raise exception 'No podés modificar tus propios permisos';
  end if;
  if old.role = 'admin' then
    raise exception 'No podés modificar a un administrador';
  end if;
  if old.can_manage_users then
    raise exception 'Solo un administrador puede modificar a otro gerente';
  end if;
  if new.role = 'admin' then
    raise exception 'Solo un administrador puede crear administradores';
  end if;
  if new.can_manage_users then
    raise exception 'Solo un administrador puede dar el permiso de gestionar usuarios';
  end if;
  if (to_jsonb(new) - allowed) is distinct from (to_jsonb(old) - allowed) then
    raise exception 'Solo podés cambiar el rol y los permisos';
  end if;
  return new;
end $function$;

-- Mismos límites del gerente, para invitaciones.
CREATE OR REPLACE FUNCTION public.guard_invite_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if auth.uid() is null or public.is_admin() then return coalesce(new, old); end if;

  if tg_op in ('UPDATE', 'DELETE') and (old.role = 'admin' or old.can_manage_users) then
    raise exception 'Solo un administrador puede modificar esta invitación';
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    if new.role = 'admin' then
      raise exception 'Solo un administrador puede invitar administradores';
    end if;
    if new.can_manage_users then
      raise exception 'Solo un administrador puede dar el permiso de gestionar usuarios';
    end if;
    if exists (select 1 from public.profiles p
               where lower(p.email) = new.email
                 and (p.role = 'admin' or p.can_manage_users or p.id = auth.uid())) then
      raise exception 'No podés invitar ni modificar a esa cuenta';
    end if;
  end if;
  return coalesce(new, old);
end $function$;

-- Flujo de tareas: qué puede cambiar cada rol y qué transiciones de estado están permitidas.
CREATE OR REPLACE FUNCTION public.guard_task_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  ignored text[] := array['status','submitted_by','submitted_at','approved_by','approved_at','updated_at'];
begin
  if auth.uid() is null then return new; end if;   -- SQL Editor / service role

  -- Gestor o admin
  if public.has_perm('can_manage_tasks') then
    if new.is_priority is distinct from old.is_priority and old.status in ('in_review', 'completed') then
      raise exception 'No se puede cambiar la prioridad de una tarea en revisión o terminada';
    end if;
    if new.status = 'completed' and old.status <> 'completed' then
      new.approved_by := auth.uid(); new.approved_at := now();
    elsif new.status <> 'completed' then
      new.approved_by := null; new.approved_at := null;
    end if;
    if new.status = 'in_review' and old.status <> 'in_review' then
      new.submitted_by := auth.uid(); new.submitted_at := now();
    elsif new.status in ('not_started', 'in_progress') then
      new.submitted_by := null; new.submitted_at := null;
    end if;
    return new;
  end if;

  -- Ejecutor: solo puede cambiar el estado
  if (to_jsonb(new) - ignored) is distinct from (to_jsonb(old) - ignored) then
    raise exception 'Solo podés cambiar el estado de la tarea';
  end if;

  if new.status = old.status then
    new.submitted_by := old.submitted_by; new.submitted_at := old.submitted_at;
    new.approved_by  := old.approved_by;  new.approved_at  := old.approved_at;
    return new;
  end if;

  if old.status in ('not_started', 'in_progress')
     and new.status in ('not_started', 'in_progress', 'in_review') then
    null;  -- permitido
  elsif old.status = 'in_review' and new.status = 'in_progress' and old.submitted_by = auth.uid() then
    null;  -- deshacer el propio envío
  else
    raise exception 'Transición de estado no permitida';
  end if;

  new.approved_by := old.approved_by; new.approved_at := old.approved_at;
  if new.status = 'in_review' then
    new.submitted_by := auth.uid(); new.submitted_at := now();
  else
    new.submitted_by := null; new.submitted_at := null;
  end if;
  return new;
end $function$;

-- Al borrar una tarea, borra su pin.
CREATE OR REPLACE FUNCTION public.delete_task_pin()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if old.pin_id is not null then
    delete from public.map_pins where id = old.pin_id;
  end if;
  return old;
end $function$;

-- Completa autor, nombre y foto desde el perfil (nadie publica a nombre de otro).
CREATE OR REPLACE FUNCTION public.fill_comment_author()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  new.author_id := auth.uid();
  select coalesce(nullif(btrim(p.full_name), ''), 'Visitante'), p.avatar_url
    into new.author_name, new.author_avatar
  from public.profiles p where p.id = new.author_id;
  return new;
end $function$;

-- Antispam compartido por los dos muros: 2 por minuto y 10 por hora.
CREATE OR REPLACE FUNCTION public.limit_comment_rate()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  max_per_minute constant int := 2;    -- esperas de 1 minuto como máximo
  max_per_hour   constant int := 10;
  n_minute int;
  n_hour   int;
begin
  select count(*) filter (where created_at > now() - interval '1 minute'), count(*)
    into n_minute, n_hour
  from (
    select created_at from public.visitor_comments
      where author_id = new.author_id and created_at > now() - interval '1 hour'
    union all
    select created_at from public.news_comments
      where author_id = new.author_id and created_at > now() - interval '1 hour'
  ) c;

  if n_minute >= max_per_minute then
    raise exception 'Esperá un momento antes de volver a comentar.';
  end if;
  if n_hour >= max_per_hour then
    raise exception 'Llegaste al límite de comentarios por hora. Probá más tarde.';
  end if;
  return new;
end $function$;



-- =====================================================================
-- 5. TRIGGERS   [V]
--    BEFORE = antes de guardar (puede modificar o rechazar la fila)
--    AFTER  = después de guardar (efectos secundarios)
-- =====================================================================

-- Login: crear el perfil (el trigger vive en auth.users, tabla de Supabase)
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at automático
create trigger trg_profiles_updated before update on public.profiles       for each row execute function public.set_updated_at();
create trigger trg_terrain_updated  before update on public.terrain_config for each row execute function public.set_updated_at();
create trigger trg_beds_updated     before update on public.beds           for each row execute function public.set_updated_at();
create trigger trg_species_updated  before update on public.species        for each row execute function public.set_updated_at();
create trigger trg_plants_updated   before update on public.plants         for each row execute function public.set_updated_at();
create trigger trg_batches_updated  before update on public.plant_batches  for each row execute function public.set_updated_at();
create trigger trg_pins_updated     before update on public.map_pins       for each row execute function public.set_updated_at();
create trigger trg_tasks_updated    before update on public.tasks          for each row execute function public.set_updated_at();

-- Guardias de seguridad
create trigger trg_profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();
create trigger trg_invites_guard before insert or update or delete on public.authorized_emails
  for each row execute function public.guard_invite_change();
create trigger trg_tasks_guard before update on public.tasks
  for each row execute function public.guard_task_update();

-- Invitaciones sobre perfiles existentes
create trigger trg_apply_invite after insert or update on public.authorized_emails
  for each row execute function public.apply_invite_to_existing_profile();

-- Al borrar una tarea se borra su pin
create trigger trg_task_delete_pin after delete on public.tasks
  for each row execute function public.delete_task_pin();

-- Comentarios: autor automático y antispam (en los dos muros)
create trigger trg_comment_author before insert on public.visitor_comments
  for each row execute function public.fill_comment_author();
create trigger trg_comment_rate before insert on public.visitor_comments
  for each row execute function public.limit_comment_rate();
create trigger trg_news_comment_author before insert on public.news_comments
  for each row execute function public.fill_comment_author();
create trigger trg_news_comment_rate before insert on public.news_comments
  for each row execute function public.limit_comment_rate();


-- =====================================================================
-- 6. SEGURIDAD POR FILA (RLS)   [V]
-- =====================================================================
alter table public.profiles          enable row level security;
alter table public.authorized_emails enable row level security;
alter table public.terrain_config    enable row level security;
alter table public.beds              enable row level security;
alter table public.plant_categories  enable row level security;
alter table public.species           enable row level security;
alter table public.plants            enable row level security;
alter table public.plant_batches     enable row level security;
alter table public.map_pins          enable row level security;
alter table public.tasks             enable row level security;
alter table public.visitor_comments  enable row level security;
alter table public.news_posts        enable row level security;
alter table public.news_comments     enable row level security;
alter table public.news_replies      enable row level security;

-- Personas y permisos
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.has_perm('can_manage_users'));
create policy profiles_manage_update on public.profiles for update to authenticated
  using (public.has_perm('can_manage_users')) with check (public.has_perm('can_manage_users'));
create policy auth_emails_manage on public.authorized_emails for all to authenticated
  using (public.has_perm('can_manage_users')) with check (public.has_perm('can_manage_users'));

-- Terreno, canteros: lectura pública, escritura con can_edit_terrain
create policy terrain_read   on public.terrain_config for select to anon, authenticated using (true);
create policy terrain_update on public.terrain_config for update to authenticated
  using (public.has_perm('can_edit_terrain')) with check (public.has_perm('can_edit_terrain'));
create policy beds_read  on public.beds for select to anon, authenticated using (true);
create policy beds_write on public.beds for all to authenticated
  using (public.has_perm('can_edit_terrain')) with check (public.has_perm('can_edit_terrain'));

-- Categorías, especies, plantas, lotes: lectura pública, escritura con can_manage_map
create policy categories_read  on public.plant_categories for select to anon, authenticated using (true);
create policy categories_write on public.plant_categories for all to authenticated
  using (public.has_perm('can_manage_map')) with check (public.has_perm('can_manage_map'));
create policy species_read  on public.species for select to anon, authenticated using (true);
create policy species_write on public.species for all to authenticated
  using (public.has_perm('can_manage_map')) with check (public.has_perm('can_manage_map'));
create policy plants_read  on public.plants for select to anon, authenticated using (true);
create policy plants_write on public.plants for all to authenticated
  using (public.has_perm('can_manage_map')) with check (public.has_perm('can_manage_map'));
create policy batches_read  on public.plant_batches for select to anon, authenticated using (true);
create policy batches_write on public.plant_batches for all to authenticated
  using (public.has_perm('can_manage_map')) with check (public.has_perm('can_manage_map'));

-- Tareas y pines: solo quien ejecuta o gestiona tareas (los visitantes no ven nada)
create policy tasks_select on public.tasks for select to authenticated
  using (public.has_perm('can_execute_tasks') or public.has_perm('can_manage_tasks'));
create policy tasks_insert on public.tasks for insert to authenticated
  with check (public.has_perm('can_manage_tasks'));
create policy tasks_update on public.tasks for update to authenticated
  using (public.has_perm('can_execute_tasks') or public.has_perm('can_manage_tasks'))
  with check (public.has_perm('can_execute_tasks') or public.has_perm('can_manage_tasks'));
create policy tasks_delete on public.tasks for delete to authenticated
  using (public.has_perm('can_manage_tasks'));
create policy pins_select on public.map_pins for select to authenticated
  using (public.has_perm('can_execute_tasks') or public.has_perm('can_manage_tasks'));
create policy pins_write on public.map_pins for all to authenticated
  using (public.has_perm('can_manage_tasks')) with check (public.has_perm('can_manage_tasks'));

-- Muro de visitantes: lectura pública; publica quien tiene sesión; borra el autor o can_moderate_comments
create policy comments_read   on public.visitor_comments for select to anon, authenticated using (true);
create policy comments_insert on public.visitor_comments for insert to authenticated
  with check (author_id = (select auth.uid()));
create policy comments_delete on public.visitor_comments for delete to authenticated
  using (author_id = (select auth.uid()) or public.has_perm('can_moderate_comments'));

-- Noticias: lectura pública; crear/borrar con can_manage_news; comenta quien tiene sesión
create policy news_posts_read   on public.news_posts for select to anon, authenticated using (true);
create policy news_posts_insert on public.news_posts for insert to authenticated
  with check (public.has_perm('can_manage_news'));
create policy news_posts_delete on public.news_posts for delete to authenticated
  using (public.has_perm('can_manage_news'));
create policy news_comments_read   on public.news_comments for select to anon, authenticated using (true);
create policy news_comments_insert on public.news_comments for insert to authenticated
  with check (author_id = (select auth.uid()));
create policy news_comments_delete on public.news_comments for delete to authenticated
  using (author_id = (select auth.uid()) or public.has_perm('can_manage_news'));
create policy news_replies_read   on public.news_replies for select to anon, authenticated using (true);
create policy news_replies_insert on public.news_replies for insert to authenticated
  with check (public.has_perm('can_manage_news'));
create policy news_replies_delete on public.news_replies for delete to authenticated
  using (public.has_perm('can_manage_news'));


-- =====================================================================
-- 7. PERMISOS DE API (grants)   [V]
--    Los grants abren la puerta a la API; RLS decide qué filas se ven.
--    Las tablas de noticias usan permisos POR COLUMNA: created_by no se puede leer desde la web.
-- =====================================================================
grant usage on schema public to anon, authenticated;

-- Visitantes sin sesión: solo lectura de lo público
grant select on public.terrain_config, public.beds, public.plant_categories, public.species,
                public.plants, public.plant_batches, public.visitor_comments, public.news_comments to anon;
grant select (id, title, body, created_at)          on public.news_posts   to anon;
grant select (id, comment_id, body, created_at)     on public.news_replies to anon;
-- (En tu base anon también tiene SELECT sobre profiles y authorized_emails: sobrante, RLS lo bloquea.
--  Para quitarlo:  revoke select on public.profiles, public.authorized_emails from anon;)

-- Personas con sesión
grant select, insert, update, delete on public.profiles, public.authorized_emails, public.terrain_config,
  public.beds, public.plant_categories, public.species, public.plants, public.plant_batches,
  public.map_pins, public.tasks, public.visitor_comments to authenticated;

grant select (id, title, body, created_at)          on public.news_posts to authenticated;
grant insert (title, body)                          on public.news_posts to authenticated;
grant delete                                        on public.news_posts to authenticated;

grant select                                        on public.news_comments to authenticated;
grant insert (news_id, body)                        on public.news_comments to authenticated;
grant delete                                        on public.news_comments to authenticated;

grant select (id, comment_id, body, created_at)     on public.news_replies to authenticated;
grant insert (comment_id, body)                     on public.news_replies to authenticated;
grant delete                                        on public.news_replies to authenticated;


-- =====================================================================
-- 8. DATOS INICIALES   [V]
-- =====================================================================

-- La fila única del terreno, con las medidas de tu bosque
insert into public.terrain_config (id, width_m, length_m, bed_width_m, bed_length_m, top_bed_thickness_m)
values (1, 58, 44, 1.2, 35, 1.2);

-- Los 27 canteros numerados: C01…C27, de derecha a izquierda dentro de la U
insert into public.beds (code, name, kind, width_m, length_m, sort_order)
select 'C' || lpad(n::text, 2, '0'), 'Cantero ' || n, 'vertical', 1.2, 10, n
from generate_series(1, 27) n;
-- Las 3 cortinas de viento de la U invertida (no llevan número)
insert into public.beds (code, name, kind, width_m, length_m, thickness_m, sort_order) values
  ('ARM_NE', 'Cortina de viento NOR-ESTE', 'vertical', 1.8, 12, null, 0),
  ('ARM_SO', 'Cortina de viento SUR-OESTE', 'vertical', 1.8, 12, null, 0),
  ('TOP',    'Cortina de viento NOR-OESTE', 'top_u',   48,  6, 1.2, 0);

-- Categorías de ejemplo (ajustalas a gusto desde la web: 🗂 Categorías)
insert into public.plant_categories (name, sort_order) values
  ('Árboles frutales', 1), ('Aromáticas', 2), ('Hortalizas', 3),
  ('Leguminosas / abono', 4), ('Cubresuelos', 5), ('Medicinales', 6);

-- Primer administrador: poné TU email (en minúsculas) y ejecutá solo esta parte
-- insert into public.authorized_emails (email, role, note)
-- values ('tu-email@gmail.com', 'admin', 'Dueño del proyecto');
