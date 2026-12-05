-- Acceso controlado por el coach (requisitos 32.1–32.13).
-- - Sin registro público: solo se crean cuentas de coach para correos de coach_allowlist y
--   cuentas de alumno desde el servidor (service role) con app_metadata.account = 'student'.
-- - El rol coach se asigna cuando el correo autorizado está confirmado; nunca desde el cliente.
-- - Las rutas del alumno (student_routes) y los permisos extra (content_grants) solo los escribe el
--   servidor después de comprobar que quien lo pide es el coach del alumno.
-- - Una cuenta suspendida o archivada pierde el acceso a los datos protegidos aunque conserve un
--   token vigente (políticas restrictivas con account_active()).
-- - Cambiar o quitar rutas no borra progreso: las filas siguen ahí y se pueden leer.
-- Aplicar solo con autorización del responsable del proyecto.

-- ---------------------------------------------------------------------------
-- Perfiles: usuario, apellidos, estado y coach responsable
-- ---------------------------------------------------------------------------
create type public.account_status as enum ('active', 'suspended', 'archived');

alter table public.profiles
  add column username text unique check (username is null or username ~ '^[a-z0-9][a-z0-9._-]{2,31}$'),
  add column family_name text check (family_name is null or char_length(family_name) between 1 and 60),
  add column status public.account_status not null default 'active',
  add column managed_by uuid references public.profiles (id) on delete set null;

create index profiles_managed_by_idx on public.profiles (managed_by);

alter table public.teams add column archived_at timestamptz;

-- ---------------------------------------------------------------------------
-- Correos autorizados para ser coach. Sin privilegios para anon ni authenticated: solo service role.
-- ---------------------------------------------------------------------------
create table public.coach_allowlist (
  email text primary key check (email = lower(email) and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  note text check (note is null or char_length(note) <= 200),
  added_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Rutas autorizadas por alumno y permisos de contenido adicionales
-- ---------------------------------------------------------------------------
create table public.student_routes (
  student_id uuid not null references public.profiles (id) on delete cascade,
  route public.route_id not null,
  granted_by uuid references public.profiles (id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (student_id, route)
);

-- Unidades, lecciones o especializaciones extra, para un equipo completo o un alumno.
-- resource_id: lección «<id>», unidad «<ruta>:<código>», especialización «<ruta>:<código>».
create table public.content_grants (
  id uuid primary key default gen_random_uuid(),
  team_id uuid references public.teams (id) on delete cascade,
  student_id uuid references public.profiles (id) on delete cascade,
  resource_type text not null check (resource_type in ('lesson', 'unit', 'specialization')),
  resource_id text not null check (char_length(resource_id) between 1 and 120),
  granted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check ((team_id is null) <> (student_id is null))
);
create index content_grants_student_idx on public.content_grants (student_id);
create index content_grants_team_idx on public.content_grants (team_id);

-- Catálogo de lecciones: en qué ruta y unidad aparece cada una. Lo llena la migración generada
-- 20261206000200_lesson_catalog.sql a partir del contenido (tests/unit/lesson-catalog.test.ts).
create table public.lesson_catalog (
  lesson_id text not null check (char_length(lesson_id) between 1 and 120),
  route public.route_id not null,
  unit_code text not null,
  specialization boolean not null default false,
  primary key (lesson_id, route, unit_code)
);

-- Registro de acciones administrativas (crear, editar, suspender, restablecer, rutas, equipos).
-- Sin contraseñas ni datos sensibles: solo qué se hizo, quién y sobre quién.
create table public.admin_audit (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null check (action ~ '^[a-z_.]{3,60}$'),
  target_id uuid,
  data jsonb check (data is null or pg_column_size(data) < 4096),
  created_at timestamptz not null default now()
);
create index admin_audit_actor_idx on public.admin_audit (actor_id, created_at);

-- ---------------------------------------------------------------------------
-- Alta de usuarios: sin registro público
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  kind text := coalesce(new.raw_app_meta_data ->> 'account', '');
begin
  -- Alumno creado por el servidor: app_metadata solo lo escribe el service role.
  if kind = 'student' then
    insert into public.profiles (id, display_name, family_name, role, username, managed_by, age_band)
    values (
      new.id,
      coalesce(nullif(new.raw_app_meta_data ->> 'display_name', ''), 'Estudiante'),
      nullif(new.raw_app_meta_data ->> 'family_name', ''),
      'student',
      new.raw_app_meta_data ->> 'username',
      public.uuid_or_null(new.raw_app_meta_data ->> 'managed_by'),
      nullif(new.raw_app_meta_data ->> 'age_band', '')::public.age_band
    );
    return new;
  end if;
  -- Coach: solo correos autorizados. El rol se concede al confirmar el correo (sync_coach_role).
  if new.email is not null and exists (select 1 from public.coach_allowlist a where a.email = lower(new.email)) then
    insert into public.profiles (id, display_name, role) values (new.id, 'Coach', 'student');
    return new;
  end if;
  raise exception 'registro no permitido' using errcode = '42501';
end;
$$;

-- El rol coach se concede cuando un correo autorizado está confirmado. Nunca lo decide el cliente.
create function public.sync_coach_role() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is not null
     and coalesce(new.raw_app_meta_data ->> 'account', '') <> 'student'
     and exists (select 1 from public.coach_allowlist a where a.email = lower(new.email)) then
    update public.profiles set role = 'coach', updated_at = now()
    where id = new.id and role = 'student' and username is null;
  end if;
  return new;
end;
$$;

-- Postgres ejecuta los disparadores AFTER del mismo evento en orden alfabético: este nombre
-- («on_auth_user_role_sync») va después de «on_auth_user_created», que crea el perfil.
create trigger on_auth_user_role_sync after insert or update of email_confirmed_at on auth.users
  for each row execute function public.sync_coach_role();

-- ---------------------------------------------------------------------------
-- Funciones de autorización
-- ---------------------------------------------------------------------------
create function public.account_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'active')
$$;

-- ¿El usuario actual es coach responsable del alumno (lo creó o lo tiene en un equipo suyo)?
create function public.manages_student(student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.current_role_is('coach') and (
    exists (select 1 from public.profiles p where p.id = student and p.managed_by = auth.uid())
    or public.coaches_student(student)
  )
$$;

-- Acceso del usuario actual a una lección según sus rutas, especializaciones y permisos extra.
create function public.can_access_lesson(lesson text) returns boolean
language sql stable security definer set search_path = '' as $$
  select
    public.current_role_is('coach') or public.current_role_is('admin')
    or exists (
      select 1
      from public.lesson_catalog c
      join public.student_routes r on r.route = c.route and r.student_id = auth.uid()
      where c.lesson_id = lesson
        and (
          not c.specialization
          or exists (
            select 1 from public.content_grants g
            where g.resource_type = 'specialization' and g.resource_id = c.route::text || ':' || c.unit_code
              and (g.student_id = auth.uid() or public.is_team_member(g.team_id))
          )
        )
    )
    or exists (
      select 1 from public.content_grants g
      where (g.student_id = auth.uid() or public.is_team_member(g.team_id))
        and (
          (g.resource_type = 'lesson' and g.resource_id = lesson)
          or (g.resource_type = 'unit' and exists (
            select 1 from public.lesson_catalog c where c.lesson_id = lesson and g.resource_id = c.route::text || ':' || c.unit_code))
        )
    )
$$;

-- Rutas del usuario actual (para el proxy y la interfaz).
create function public.my_routes() returns setof public.route_id
language sql stable security definer set search_path = '' as $$
  select r.route from public.student_routes r where r.student_id = auth.uid() and public.account_active()
$$;

-- Todo lo que el proxy necesita para decidir el acceso, en una sola llamada.
create function public.my_access() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when p.id is null then null else jsonb_build_object(
    'role', p.role,
    'status', p.status,
    'username', p.username,
    'display_name', p.display_name,
    'routes', coalesce((select jsonb_agg(r.route order by r.route) from public.student_routes r where r.student_id = p.id), '[]'::jsonb),
    'grants', coalesce((
      select jsonb_agg(jsonb_build_object('type', g.resource_type, 'id', g.resource_id))
      from public.content_grants g
      where g.student_id = p.id or g.team_id in (select m.team_id from public.team_members m where m.user_id = p.id)
    ), '[]'::jsonb)
  ) end
  from (select auth.uid() as uid) u
  left join public.profiles p on p.id = u.uid
$$;

-- Los alumnos ya no se unen por código: el coach los asigna desde el servidor.
revoke execute on function public.join_team(text) from authenticated;

grant execute on function public.account_active(), public.manages_student(uuid), public.can_access_lesson(text),
  public.my_routes(), public.my_access() to authenticated;

-- ---------------------------------------------------------------------------
-- Privilegios y RLS de las tablas nuevas
-- ---------------------------------------------------------------------------
alter table public.coach_allowlist enable row level security;
alter table public.student_routes enable row level security;
alter table public.content_grants enable row level security;
alter table public.lesson_catalog enable row level security;
alter table public.admin_audit enable row level security;

revoke all on public.coach_allowlist, public.student_routes, public.content_grants, public.lesson_catalog, public.admin_audit
  from anon, authenticated;
-- Lectura: el alumno ve sus rutas y permisos; el coach, los de sus alumnos. Escritura: solo el servidor.
grant select on public.student_routes, public.content_grants, public.lesson_catalog to authenticated;
grant select on public.admin_audit to authenticated;

create policy routes_select on public.student_routes for select to authenticated
  using (student_id = auth.uid() or public.manages_student(student_id) or public.current_role_is('admin'));
create policy grants_select on public.content_grants for select to authenticated
  using (
    student_id = auth.uid() or public.is_team_member(team_id)
    or (student_id is not null and public.manages_student(student_id))
    or (team_id is not null and public.is_team_coach(team_id))
    or public.current_role_is('admin')
  );
create policy catalog_select on public.lesson_catalog for select to authenticated using (true);
create policy audit_select on public.admin_audit for select to authenticated
  using (actor_id = auth.uid() or public.current_role_is('admin'));

-- ---------------------------------------------------------------------------
-- Perfiles: el alumno no cambia nada de su perfil (nombre, nivel, rol, estado ni coach).
-- El coach solo su nombre visible. Las cuentas de alumno las edita el servidor.
-- ---------------------------------------------------------------------------
revoke update on public.profiles from authenticated;
grant update (display_name, updated_at) on public.profiles to authenticated;
drop policy profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid() and role <> 'student') with check (id = auth.uid() and role <> 'student');

drop policy profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.manages_student(id) or public.shares_team(id) or public.current_role_is('admin'));

-- ---------------------------------------------------------------------------
-- Progreso, intentos y eventos: solo de lecciones autorizadas. Lo ya guardado se sigue leyendo
-- aunque el coach quite la ruta (el historial no se pierde).
-- ---------------------------------------------------------------------------
drop policy progress_insert on public.lesson_progress;
create policy progress_insert on public.lesson_progress for insert to authenticated
  with check (user_id = auth.uid() and public.can_access_lesson(lesson_id));
drop policy progress_update on public.lesson_progress;
create policy progress_update on public.lesson_progress for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.can_access_lesson(lesson_id));
drop policy attempts_insert on public.attempts;
create policy attempts_insert on public.attempts for insert to authenticated
  with check (user_id = auth.uid() and public.can_access_lesson(lesson_id));
drop policy events_insert on public.events;
create policy events_insert on public.events for insert to authenticated
  with check (user_id = auth.uid() and public.can_access_lesson(lesson_id));

-- El coach ve el progreso de los alumnos que administra aunque no estén en un equipo.
create policy progress_select_managed on public.lesson_progress for select to authenticated
  using (public.manages_student(user_id));
create policy attempts_select_managed on public.attempts for select to authenticated
  using (public.manages_student(user_id));
create policy events_select_managed on public.events for select to authenticated
  using (public.manages_student(user_id));
create policy projects_select_managed on public.projects for select to authenticated
  using (public.manages_student(owner_id));
create policy evidence_select_managed on public.evidence for select to authenticated
  using (public.manages_student(owner_id));

-- Los miembros de un equipo los da de alta el servidor; un alumno no puede salirse ni sacar a otros.
drop policy members_delete on public.team_members;
create policy members_delete on public.team_members for delete to authenticated
  using (public.is_team_coach(team_id) or public.current_role_is('admin'));

-- Un alumno no puede borrar sus datos por su cuenta: lo decide el coach (retención y supresión
-- desde el panel, con registro). Los coaches sí pueden borrar su propia cuenta.
create or replace function public.delete_my_data() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'sesión requerida' using errcode = '28000';
  end if;
  if exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student' and p.managed_by is not null) then
    raise exception 'tu coach administra esta cuenta' using errcode = '42501';
  end if;
  delete from public.reviews r using public.evidence e where r.evidence_id = e.id and e.owner_id = auth.uid();
  delete from public.teams t where t.created_by = auth.uid()
    and not exists (select 1 from public.team_members m where m.team_id = t.id and m.user_id <> auth.uid());
  delete from public.profiles where id = auth.uid();
end;
$$;

-- ---------------------------------------------------------------------------
-- Cuentas suspendidas o archivadas: sin acceso a nada protegido (políticas restrictivas,
-- se combinan con AND con las permisivas). El alumno aún puede leer su propio perfil.
-- ---------------------------------------------------------------------------
create policy active_only on public.profiles as restrictive for all to authenticated
  using (id = auth.uid() or public.account_active());
create policy active_only on public.teams as restrictive for all to authenticated using (public.account_active());
create policy active_only on public.team_members as restrictive for all to authenticated using (public.account_active());
create policy active_only on public.assignments as restrictive for all to authenticated using (public.account_active());
create policy active_only on public.lesson_progress as restrictive for all to authenticated using (public.account_active());
create policy active_only on public.attempts as restrictive for all to authenticated using (public.account_active());
create policy active_only on public.events as restrictive for all to authenticated using (public.account_active());
create policy active_only on public.projects as restrictive for all to authenticated using (public.account_active());
create policy active_only on public.evidence as restrictive for all to authenticated using (public.account_active());
create policy active_only on public.reviews as restrictive for all to authenticated using (public.account_active());
create policy active_only on public.student_routes as restrictive for all to authenticated using (public.account_active());
create policy active_only on public.content_grants as restrictive for all to authenticated using (public.account_active());

create policy evidence_objects_active on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'evidence' or public.account_active());
