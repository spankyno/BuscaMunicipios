-- =====================================================================
--  hiscores: lectura pública solo de columnas no personales + IP real
--  Ejecutar en Supabase > SQL Editor. Idempotente salvo los ADD CONSTRAINT
--  (si los vuelves a ejecutar, bórralos antes con DROP CONSTRAINT).
-- =====================================================================

-- 0) El default inet_client_addr() guarda la IP de la conexión interna de
--    PostgREST, NO la del jugador. Se sustituye por el trigger del paso 2.
alter table public.hiscores alter column ip drop default;

-- 1) Restricciones de rango (puntos = distancia media en km)
alter table public.hiscores
  add constraint hiscores_nivel_chk  check (nivel between 1 and 5),
  add constraint hiscores_puntos_chk check (puntos between 0 and 5000),
  add constraint hiscores_mail_chk   check (char_length(mail) <= 320);

-- 2) Los campos de identidad los fija el servidor, no el cliente
create or replace function public.hiscores_fill() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  hdrs json;
  raw  text;
begin
  new.user_id    := auth.uid();                              -- null si es anónimo
  new.mail       := coalesce(auth.jwt() ->> 'email', 'Anónimo');
  new.fecha_hora := now();

  -- IP del cliente. cf-connecting-ip la pone Cloudflare y el cliente no puede
  -- falsearla; x-forwarded-for es solo respaldo (su primer valor sí es falseable).
  begin
    hdrs := nullif(current_setting('request.headers', true), '')::json;
    raw  := coalesce(
              nullif(hdrs ->> 'cf-connecting-ip', ''),
              nullif(hdrs ->> 'x-real-ip', ''),
              split_part(coalesce(hdrs ->> 'x-forwarded-for', ''), ',', 1));
    new.ip := nullif(trim(raw), '')::inet;
  exception when others then
    new.ip := null;                                          -- nunca bloquear el insert
  end;
  return new;
end $$;

drop trigger if exists hiscores_fill on public.hiscores;
create trigger hiscores_fill before insert on public.hiscores
  for each row execute function public.hiscores_fill();

-- 3) Cerrar la lectura directa de la tabla
drop policy if exists "Allow everyone to read" on public.hiscores;
revoke select on public.hiscores from anon, authenticated;

-- 4) Vista pública: solo columnas no personales (sin mail, user_id ni ip).
--    Se ejecuta con los permisos del propietario a propósito; el linter de
--    Supabase avisará, es lo esperado.
create or replace view public.hiscores_public as
select id,
       fecha_hora,
       nivel,
       puntos,
       case when user_id is null then 'Anónimo'
            else left(split_part(mail, '@', 1), 2) || '***' end as jugador
from public.hiscores;

grant select on public.hiscores_public to anon, authenticated;

-- 5) Conservar la IP solo 90 días (la política de privacidad lo promete).
--    Prueba manual:
--      update public.hiscores set ip = null
--       where ip is not null and fecha_hora < now() - interval '90 days';
--    Automático: activa la extensión pg_cron (Dashboard > Database > Extensions) y ejecuta:
-- select cron.schedule(
--   'hiscores-purga-ip', '0 3 * * *',
--   $$ update public.hiscores set ip = null
--      where ip is not null and fecha_hora < now() - interval '90 days' $$);
