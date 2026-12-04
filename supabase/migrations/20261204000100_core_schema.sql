-- Robotics Academy · esquema núcleo (fase 2)
-- Principios: negar por defecto (RLS en todas las tablas), minimizar datos de menores,
-- el rol nunca lo decide el cliente, los intentos no se sobrescriben y los eventos son
-- idempotentes. Ver docs/DATABASE.md y docs/SECURITY_AUDIT.md.

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('student', 'coach', 'admin');
create type public.route_id as enum ('kids', 'line', 'maze');
create type public.membership_role as enum ('student', 'coach');
create type public.age_band as enum ('primaria', 'secundaria', 'preparatoria');

-- ---------------------------------------------------------------------------
-- Perfiles: solo nombre visible, banda de edad y rol. Sin fecha de nacimiento ni correo.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  role public.app_role not null default 'student',
  age_band public.age_band,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Al registrarse se crea el perfil como alumno. El rol coach/admin lo asigna un admin
-- (o el service role); nunca se toma de los metadatos enviados por el cliente.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, role)
  values (new.id, 'Estudiante', 'student');
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Equipos y membresías
-- ---------------------------------------------------------------------------
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  route public.route_id not null,
  season text check (season is null or char_length(season) <= 20),
  -- Código para unirse: 8 caracteres sin ambigüedad visual. Lo ve solo el coach.
  join_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  -- Si el creador borra su cuenta el equipo sobrevive (otros miembros); queda sin autor.
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.team_members (
  team_id uuid not null references public.teams (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  membership_role public.membership_role not null,
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);
create index team_members_user_idx on public.team_members (user_id);

-- ---------------------------------------------------------------------------
-- Funciones de autorización (security definer para evitar recursión de RLS).
-- search_path vacío: todo nombre va calificado.
-- ---------------------------------------------------------------------------
create function public.current_role_is(r public.app_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = r)
$$;

create function public.is_team_member(t uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.team_members m where m.team_id = t and m.user_id = auth.uid())
$$;

create function public.is_team_coach(t uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.team_members m
    where m.team_id = t and m.user_id = auth.uid() and m.membership_role = 'coach'
  )
$$;

-- ¿El usuario actual es coach de algún equipo donde `student` es alumno?
create function public.coaches_student(student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.team_members c
    join public.team_members s on s.team_id = c.team_id
    where c.user_id = auth.uid() and c.membership_role = 'coach'
      and s.user_id = student and s.membership_role = 'student'
  )
$$;

create function public.shares_team(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.team_members a join public.team_members b on a.team_id = b.team_id
    where a.user_id = auth.uid() and b.user_id = other
  )
$$;

-- El creador de un equipo queda como coach del equipo.
create function public.handle_new_team() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.team_members (team_id, user_id, membership_role)
  values (new.id, new.created_by, 'coach');
  return new;
end;
$$;

create trigger on_team_created after insert on public.teams
  for each row execute function public.handle_new_team();

-- Un alumno se une con el código que le da su coach. No necesita conocer ids.
create function public.join_team(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  t uuid;
begin
  if auth.uid() is null then
    raise exception 'sesión requerida' using errcode = '28000';
  end if;
  select id into t from public.teams where join_code = upper(trim(code));
  if t is null then
    raise exception 'código de equipo no válido' using errcode = 'P0002';
  end if;
  insert into public.team_members (team_id, user_id, membership_role)
  values (t, auth.uid(), 'student')
  on conflict (team_id, user_id) do nothing;
  return t;
end;
$$;

-- ---------------------------------------------------------------------------
-- Asignaciones
-- ---------------------------------------------------------------------------
create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  -- null = todo el equipo; si no, un alumno del equipo.
  student_id uuid references public.profiles (id) on delete cascade,
  resource_type text not null check (resource_type in ('lesson', 'unit', 'challenge', 'project')),
  resource_id text not null check (char_length(resource_id) between 1 and 120),
  note text check (note is null or char_length(note) <= 500),
  due_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index assignments_team_idx on public.assignments (team_id);

-- El alumno asignado debe pertenecer al equipo.
create function public.check_assignment_student() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.student_id is not null and not exists (
    select 1 from public.team_members m
    where m.team_id = new.team_id and m.user_id = new.student_id and m.membership_role = 'student'
  ) then
    raise exception 'el alumno no pertenece al equipo' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger assignments_student_in_team before insert or update on public.assignments
  for each row execute function public.check_assignment_student();

-- ---------------------------------------------------------------------------
-- Progreso, intentos y eventos
-- ---------------------------------------------------------------------------
create table public.lesson_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id text not null check (char_length(lesson_id) between 1 and 120),
  content_major integer not null check (content_major >= 0),
  status text not null check (status in ('en-curso', 'completada')),
  -- Estado serializado del motor (EngineProgress). Tamaño acotado.
  state jsonb not null check (pg_column_size(state) < 65536),
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id text not null,
  block_id text not null,
  content_version text not null,
  correct boolean not null,
  -- Sin texto libre: la respuesta se guarda en forma estructurada y acotada.
  response jsonb not null check (pg_column_size(response) < 4096),
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 80),
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);
create index attempts_user_lesson_idx on public.attempts (user_id, lesson_id);

create table public.events (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in (
    'lesson_started', 'lesson_completed', 'step_completed', 'exercise_attempted', 'exercise_answered',
    'hint_requested', 'simulator_started', 'simulator_parameter_changed',
    'simulator_experiment_completed', 'competency_updated', 'arena_run_completed')),
  lesson_id text not null check (char_length(lesson_id) <= 120),
  block_id text check (block_id is null or char_length(block_id) <= 120),
  content_version text not null check (char_length(content_version) <= 20),
  data jsonb check (data is null or pg_column_size(data) < 2048),
  client_at timestamptz not null,
  server_at timestamptz not null default now(),
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 80),
  unique (user_id, idempotency_key)
);
create index events_user_time_idx on public.events (user_id, server_at);

-- ---------------------------------------------------------------------------
-- Proyectos, evidencias y revisiones
-- ---------------------------------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  team_id uuid references public.teams (id) on delete set null,
  title text not null check (char_length(title) between 2 and 120),
  stage text not null default 'idea' check (stage in ('idea', 'diseño', 'construcción', 'pruebas', 'entregado')),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 262144),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid references public.projects (id) on delete cascade,
  kind text not null check (kind in ('foto', 'video', 'codigo', 'documento', 'telemetria')),
  -- Ruta dentro del bucket privado "evidence": <owner_id>/<archivo>.
  storage_path text not null check (storage_path ~ '^[0-9a-f-]{36}/[^/]+$'),
  caption text check (caption is null or char_length(caption) <= 280),
  created_at timestamptz not null default now(),
  check (split_part(storage_path, '/', 1) = owner_id::text)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  evidence_id uuid not null references public.evidence (id) on delete cascade,
  coach_id uuid references public.profiles (id) on delete set null,
  rubric_version text not null,
  score integer check (score between 0 and 4),
  feedback text check (feedback is null or char_length(feedback) <= 2000),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Publicación de contenido (solo administración)
-- ---------------------------------------------------------------------------
create table public.content_publications (
  lesson_id text not null,
  version text not null check (version ~ '^\d+\.\d+\.\d+$'),
  status text not null check (status in ('borrador', 'revision-tecnica', 'aprobado-coach', 'publicado', 'retirado')),
  reviewed_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (lesson_id, version)
);

-- ---------------------------------------------------------------------------
-- RLS: activada en todas las tablas; sin política = sin acceso.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.assignments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.attempts enable row level security;
alter table public.events enable row level security;
alter table public.projects enable row level security;
alter table public.evidence enable row level security;
alter table public.reviews enable row level security;
alter table public.content_publications enable row level security;

-- Privilegios de tabla: anon no tiene ninguno. authenticated solo lo necesario.
revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.profiles to authenticated;
-- El alumno solo puede cambiar su nombre visible y banda de edad; nunca su rol.
grant update (display_name, age_band, updated_at) on public.profiles to authenticated;
grant select, insert, update, delete on public.teams to authenticated;
grant select, delete on public.team_members to authenticated;
grant select, insert, update, delete on public.assignments to authenticated;
grant select, insert, update on public.lesson_progress to authenticated;
grant select, insert on public.attempts to authenticated;
grant select, insert on public.events to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, delete on public.evidence to authenticated;
grant select, insert, update on public.reviews to authenticated;
grant select on public.content_publications to authenticated;
grant insert, update, delete on public.content_publications to authenticated;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.current_role_is(public.app_role), public.is_team_member(uuid),
  public.is_team_coach(uuid), public.coaches_student(uuid), public.shares_team(uuid),
  public.join_team(text) to authenticated;

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_team(id) or public.current_role_is('admin'));
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- teams: los ven sus miembros; los crean coaches y admins; los gestiona su coach.
create policy teams_select on public.teams for select to authenticated
  using (created_by = auth.uid() or public.is_team_member(id) or public.current_role_is('admin'));
create policy teams_insert on public.teams for insert to authenticated
  with check (created_by = auth.uid() and (public.current_role_is('coach') or public.current_role_is('admin')));
create policy teams_update on public.teams for update to authenticated
  using (public.is_team_coach(id) or public.current_role_is('admin'))
  with check (public.is_team_coach(id) or public.current_role_is('admin'));
create policy teams_delete on public.teams for delete to authenticated
  using (public.is_team_coach(id) or public.current_role_is('admin'));

-- team_members: los altas pasan por join_team o por el trigger del creador.
create policy members_select on public.team_members for select to authenticated
  using (public.is_team_member(team_id) or public.current_role_is('admin'));
create policy members_delete on public.team_members for delete to authenticated
  using (user_id = auth.uid() or public.is_team_coach(team_id) or public.current_role_is('admin'));

-- assignments
create policy assignments_select on public.assignments for select to authenticated
  using (
    public.is_team_coach(team_id)
    or (public.is_team_member(team_id) and (student_id is null or student_id = auth.uid()))
    or public.current_role_is('admin')
  );
create policy assignments_write on public.assignments for insert to authenticated
  with check (created_by = auth.uid() and (public.is_team_coach(team_id) or public.current_role_is('admin')));
create policy assignments_update on public.assignments for update to authenticated
  using (public.is_team_coach(team_id) or public.current_role_is('admin'))
  with check (public.is_team_coach(team_id) or public.current_role_is('admin'));
create policy assignments_delete on public.assignments for delete to authenticated
  using (public.is_team_coach(team_id) or public.current_role_is('admin'));

-- lesson_progress: escribe solo el dueño; leen el dueño, su coach y admin.
create policy progress_select on public.lesson_progress for select to authenticated
  using (user_id = auth.uid() or public.coaches_student(user_id) or public.current_role_is('admin'));
create policy progress_insert on public.lesson_progress for insert to authenticated
  with check (user_id = auth.uid());
create policy progress_update on public.lesson_progress for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- attempts y events: solo inserción propia; nunca actualización ni borrado por el cliente.
create policy attempts_select on public.attempts for select to authenticated
  using (user_id = auth.uid() or public.coaches_student(user_id) or public.current_role_is('admin'));
create policy attempts_insert on public.attempts for insert to authenticated
  with check (user_id = auth.uid());
create policy events_select on public.events for select to authenticated
  using (user_id = auth.uid() or public.coaches_student(user_id) or public.current_role_is('admin'));
create policy events_insert on public.events for insert to authenticated
  with check (user_id = auth.uid());

-- projects
create policy projects_select on public.projects for select to authenticated
  using (owner_id = auth.uid() or public.coaches_student(owner_id) or public.current_role_is('admin'));
create policy projects_insert on public.projects for insert to authenticated
  with check (owner_id = auth.uid() and (team_id is null or public.is_team_member(team_id)));
create policy projects_update on public.projects for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid() and (team_id is null or public.is_team_member(team_id)));
create policy projects_delete on public.projects for delete to authenticated
  using (owner_id = auth.uid());

-- evidence
create policy evidence_select on public.evidence for select to authenticated
  using (owner_id = auth.uid() or public.coaches_student(owner_id) or public.current_role_is('admin'));
create policy evidence_insert on public.evidence for insert to authenticated
  with check (owner_id = auth.uid());
create policy evidence_delete on public.evidence for delete to authenticated
  using (owner_id = auth.uid());

-- reviews: las escribe el coach del autor de la evidencia; las lee también el autor.
create policy reviews_select on public.reviews for select to authenticated
  using (
    coach_id = auth.uid()
    or exists (select 1 from public.evidence e where e.id = evidence_id and e.owner_id = auth.uid())
    or public.current_role_is('admin')
  );
create policy reviews_insert on public.reviews for insert to authenticated
  with check (
    coach_id = auth.uid()
    and exists (select 1 from public.evidence e where e.id = evidence_id and public.coaches_student(e.owner_id))
  );
create policy reviews_update on public.reviews for update to authenticated
  using (coach_id = auth.uid()) with check (coach_id = auth.uid());

-- content_publications: lectura para todos los usuarios con sesión; escritura solo admin.
create policy publications_select on public.content_publications for select to authenticated using (true);
create policy publications_admin_insert on public.content_publications for insert to authenticated
  with check (public.current_role_is('admin'));
create policy publications_admin_update on public.content_publications for update to authenticated
  using (public.current_role_is('admin')) with check (public.current_role_is('admin'));
create policy publications_admin_delete on public.content_publications for delete to authenticated
  using (public.current_role_is('admin'));

-- ---------------------------------------------------------------------------
-- Eliminación de datos del alumno (derecho de supresión)
-- Borra el perfil; las tablas dependientes caen en cascada. Los archivos de Storage se
-- eliminan desde el servidor con service role (ver docs/SECURITY_AUDIT.md).
-- ---------------------------------------------------------------------------
create function public.delete_my_data() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'sesión requerida' using errcode = '28000';
  end if;
  delete from public.reviews r using public.evidence e where r.evidence_id = e.id and e.owner_id = auth.uid();
  delete from public.teams t where t.created_by = auth.uid()
    and not exists (select 1 from public.team_members m where m.team_id = t.id and m.user_id <> auth.uid());
  delete from public.profiles where id = auth.uid();
end;
$$;
grant execute on function public.delete_my_data() to authenticated;
