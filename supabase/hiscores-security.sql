-- =====================================================================
--  hiscores: puntos (más = mejor), límite diario por IP para anónimos,
--  guardado vía RPC y lectura pública solo de columnas no personales.
--
--  Ejecutar en Supabase > SQL Editor ANTES de desplegar el nuevo cliente.
--  Es idempotente: se puede volver a ejecutar sin duplicar nada.
--  Supone la tabla public.hiscores(id, fecha_hora, mail, ip, nivel, puntos, user_id).
-- =====================================================================

-- 0) Parámetros del juego -------------------------------------------------
create or replace function public.hiscores_limite_anonimo() returns int
language sql immutable as $$ select 5 $$;          -- partidas guardadas por IP y día (UTC)

create or replace function public.hiscores_limite_usuario() returns int
language sql immutable as $$ select 100 $$;        -- tope anti-spam para cuentas registradas

-- 1) Nueva columna y migración de datos antiguos --------------------------
--    Antes: puntos = distancia media en km (menos = mejor).
--    Ahora: puntos = suma de 5 rondas de round(1000 * exp(-km/150)) (más = mejor, máx. 5000).
--    Las filas antiguas se convierten con la distancia media (aproximación) y se conserva el km.
alter table public.hiscores add column if not exists distancia_media_km integer;

update public.hiscores
   set distancia_media_km = puntos,
       puntos = least(5000, round(5000 * exp(-puntos / 150.0)))::int
 where distancia_media_km is null;     -- solo filas aún sin convertir: seguro re-ejecutar

-- 2) Restricciones de rango -----------------------------------------------
alter table public.hiscores
  drop constraint if exists hiscores_nivel_chk,
  drop constraint if exists hiscores_puntos_chk,
  drop constraint if exists hiscores_mail_chk,
  drop constraint if exists hiscores_km_chk;

alter table public.hiscores
  add constraint hiscores_nivel_chk  check (nivel between 1 and 5),
  add constraint hiscores_puntos_chk check (puntos between 0 and 5000),
  add constraint hiscores_mail_chk   check (char_length(mail) <= 320),
  add constraint hiscores_km_chk     check (distancia_media_km is null or distancia_media_km between 0 and 20100);

-- 3) IP del cliente y su "cubo" para contar ---------------------------------
--    cf-connecting-ip lo pone Cloudflare (el cliente no puede falsearlo). x-real-ip y
--    x-forwarded-for son solo respaldo: el primer valor de x-forwarded-for SÍ es falseable.
create or replace function public.client_ip() returns inet
language plpgsql stable set search_path = public as $$
declare
  hdrs json;
  raw  text;
begin
  begin
    hdrs := nullif(current_setting('request.headers', true), '')::json;
  exception when others then
    return null;
  end;
  raw := coalesce(
           nullif(hdrs ->> 'cf-connecting-ip', ''),
           nullif(hdrs ->> 'x-real-ip', ''),
           split_part(coalesce(hdrs ->> 'x-forwarded-for', ''), ',', 1));
  begin
    return nullif(trim(raw), '')::inet;
  exception when others then
    return null;
  end;
end $$;

-- IPv4: la propia IP. IPv6: el prefijo /64 (un usuario puede rotar dentro de su /64).
create or replace function public.ip_bucket(ip inet) returns text
language sql immutable as $$
  select case when ip is null then null
              when family(ip) = 6 then host(network(set_masklen(ip, 64))) || '/64'
              else host(ip) end
$$;

-- 4) Trigger: la identidad y la IP las fija el servidor ---------------------
create or replace function public.hiscores_fill() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.user_id    := auth.uid();                                  -- null si es anónimo
  new.mail       := coalesce(auth.jwt() ->> 'email', 'Anónimo');
  new.fecha_hora := now();
  new.ip         := public.client_ip();
  return new;
end $$;

drop trigger if exists hiscores_fill on public.hiscores;
create trigger hiscores_fill before insert on public.hiscores
  for each row execute function public.hiscores_fill();

-- 5) Índices para el límite y el ranking -------------------------------------
create index if not exists hiscores_anon_ip_idx
  on public.hiscores (public.ip_bucket(ip), fecha_hora) where user_id is null;
create index if not exists hiscores_user_dia_idx
  on public.hiscores (user_id, fecha_hora) where user_id is not null;
create index if not exists hiscores_rank_idx
  on public.hiscores (nivel, puntos desc, fecha_hora asc);

-- 6) RPC: partidas anónimas que quedan hoy (null = sin límite) ----------------
create or replace function public.partidas_restantes() returns int
language plpgsql stable security definer set search_path = public as $$
declare
  v_bucket text := public.ip_bucket(public.client_ip());
  v_inicio timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  v_hoy    int;
begin
  if auth.uid() is not null or v_bucket is null then
    return null;                                   -- registrado, o sin IP que contar
  end if;
  select count(*) into v_hoy
    from public.hiscores
   where user_id is null and fecha_hora >= v_inicio and public.ip_bucket(ip) = v_bucket;
  return greatest(0, public.hiscores_limite_anonimo() - v_hoy);
end $$;

-- 7) RPC: guardar puntuación (única vía de escritura) -------------------------
create or replace function public.submit_hiscore(p_nivel int, p_puntos int, p_km int default null)
returns json
language plpgsql security definer set search_path = public as $$
declare
  v_uid    uuid := auth.uid();
  v_bucket text := public.ip_bucket(public.client_ip());
  v_inicio timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  v_hoy    int := 0;
  v_rest   int := null;
  v_id     public.hiscores.id%type;
  v_puntos int;
  v_fecha  timestamptz;
  v_pos    int;
begin
  if p_nivel is null or p_nivel not between 1 and 5
     or p_puntos is null or p_puntos not between 0 and 5000
     or (p_km is not null and p_km not between 0 and 20100) then
    raise exception 'datos_invalidos' using errcode = 'P0001';
  end if;

  -- Serializa por usuario/IP para que dos peticiones simultáneas no superen el límite.
  if v_uid is not null then
    perform pg_advisory_xact_lock(hashtextextended('u:' || v_uid::text, 0));
    select count(*) into v_hoy from public.hiscores
     where user_id = v_uid and fecha_hora >= v_inicio;
    if v_hoy >= public.hiscores_limite_usuario() then
      raise exception 'limite_usuario' using errcode = 'P0001';
    end if;
  elsif v_bucket is not null then
    perform pg_advisory_xact_lock(hashtextextended('i:' || v_bucket, 0));
    select count(*) into v_hoy from public.hiscores
     where user_id is null and fecha_hora >= v_inicio and public.ip_bucket(ip) = v_bucket;
    if v_hoy >= public.hiscores_limite_anonimo() then
      raise exception 'limite_diario' using errcode = 'P0001';
    end if;
    v_rest := public.hiscores_limite_anonimo() - (v_hoy + 1);
  end if;                                          -- sin IP: no se puede limitar (se permite)

  insert into public.hiscores (nivel, puntos, distancia_media_km, mail)   -- mail/user_id/ip/fecha: trigger
  values (p_nivel, p_puntos, p_km, 'Anónimo')
  returning id, puntos, fecha_hora into v_id, v_puntos, v_fecha;

  select count(*) + 1 into v_pos from public.hiscores h
   where h.nivel = p_nivel
     and (h.puntos > v_puntos or (h.puntos = v_puntos and h.fecha_hora < v_fecha));

  return json_build_object('id', v_id, 'posicion', v_pos, 'restantes', v_rest);
end $$;

-- 8) Permisos: la tabla ya no se toca directamente ---------------------------
alter table public.hiscores enable row level security;

do $$
declare r record;
begin
  for r in select policyname from pg_policies
            where schemaname = 'public' and tablename = 'hiscores' loop
    execute format('drop policy %I on public.hiscores', r.policyname);
  end loop;
end $$;

revoke all on public.hiscores from anon, authenticated;

revoke all on function public.submit_hiscore(int, int, int) from public;
revoke all on function public.partidas_restantes()          from public;
grant execute on function public.submit_hiscore(int, int, int) to anon, authenticated;
grant execute on function public.partidas_restantes()          to anon, authenticated;

-- 9) Vista pública: sin mail, user_id ni ip ----------------------------------
--    Se ejecuta con los permisos del propietario a propósito (el linter de Supabase avisará).
create or replace view public.hiscores_public as
select id,
       fecha_hora,
       nivel,
       puntos,
       case when user_id is null then 'Anónimo'
            else left(split_part(mail, '@', 1), 2) || '***' end as jugador,
       distancia_media_km
from public.hiscores;

grant select on public.hiscores_public to anon, authenticated;

-- 10) Conservar la IP solo 90 días (la política de privacidad lo promete) -----
--     Activa pg_cron (Dashboard > Database > Extensions) y ejecuta una vez:
-- select cron.schedule(
--   'hiscores-purga-ip', '0 3 * * *',
--   $$ update public.hiscores set ip = null
--      where ip is not null and fecha_hora < now() - interval '90 days' $$);

-- 11) Refrescar la caché de esquema de la API (por si no se recarga sola)
notify pgrst, 'reload schema';
