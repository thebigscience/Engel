-- Alta de alumnos compatible con el orden real de Supabase Auth.
--
-- auth.admin.createUser inserta la fila de auth.users solo con {provider, providers} en
-- raw_app_meta_data y aplica el app_metadata del servidor DESPUÉS, con un UPDATE en la misma
-- transacción (supabase/auth, internal/api/admin.go, adminUserCreate). El disparador de
-- 20261206000100 leía account = 'student' en el INSERT, no lo encontraba y rechazaba toda alta de
-- alumno con «registro no permitido» (42501).
--
-- Ahora el servidor deja antes un boleto en public.student_signups (solo service role) con los
-- datos del alumno. Al insertarse el usuario con el correo técnico, el disparador consume el boleto
-- y crea el perfil. Sin boleto vigente no hay alta: un registro público con un correo técnico sigue
-- rechazado, y nadie puede apartar un usuario de alumno.
-- Aplicar solo con autorización del responsable del proyecto.

create table public.student_signups (
  username text primary key check (username ~ '^[a-z0-9][a-z0-9._-]{2,31}$'),
  display_name text not null check (char_length(display_name) between 1 and 60),
  family_name text check (family_name is null or char_length(family_name) between 1 and 60),
  managed_by uuid not null references public.profiles (id) on delete cascade,
  age_band public.age_band,
  created_at timestamptz not null default now()
);

alter table public.student_signups enable row level security;
revoke all on public.student_signups from anon, authenticated;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  ticket public.student_signups%rowtype;
begin
  -- Alumno: correo técnico (dominio reservado, sin buzón) con boleto vigente del servidor.
  if split_part(lower(coalesce(new.email, '')), '@', 2) = 'alumnos.robotics-academy.invalid' then
    delete from public.student_signups s
    where s.username = split_part(lower(new.email), '@', 1)
      and s.created_at > now() - interval '15 minutes'
    returning * into ticket;
    if not found then
      raise exception 'registro no permitido' using errcode = '42501';
    end if;
    insert into public.profiles (id, display_name, family_name, role, username, managed_by, age_band)
    values (new.id, ticket.display_name, ticket.family_name, 'student', ticket.username, ticket.managed_by, ticket.age_band);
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
