# Busca municipios

Juego de geografía: sitúa 5 municipios de España en el mapa; gana quien tenga menor distancia media.

## Ejecutar en local

```
npm install
cp .env.example .env.local   # y rellena las variables
npm run dev
```

## Variables de entorno

| Variable | Para qué |
|---|---|
| `VITE_CARTO_API_KEY` | Clave de CARTO Basemaps (gratis, sin cuenta: https://carto.com/basemaps/apikey/). Sin ella se usa una capa base de Esri que no necesita clave. |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Login y ranking. Sin ellas el juego funciona, pero no guarda puntuaciones. |

En Vercel, añádelas en *Settings → Environment Variables* y vuelve a desplegar (se inyectan en la compilación).

## Base de datos (Supabase)

Ejecuta `supabase/hiscores-security.sql` en el editor SQL **antes de desplegar** el cliente (es idempotente). Hace esto:

- **Puntos:** cada ronda vale `round(1000·e^(−km/150))` y la partida suma 5 rondas (máx. 5000). Más puntos = mejor; el ranking va de mayor a menor. Las filas antiguas (distancia media en km) se convierten automáticamente y se conserva el km en `distancia_media_km`.
- **Límite por IP:** los usuarios sin cuenta pueden guardar 5 partidas por día (UTC) y por IP (IPv6 por /64); los registrados, 100 como tope anti-spam. Lo aplica la función `submit_hiscore`, que es la única vía de escritura (el INSERT directo queda revocado). `partidas_restantes()` informa del cupo.
- Un trigger fija en el servidor `user_id`, `mail`, `fecha_hora` e `ip`.
- Restricciones de rango y cierre de la lectura directa de `hiscores`; la app lee la vista `hiscores_public` (sin email ni IP).

## Páginas

- `/` juego · `/acerca-de` funcionamiento, características y stack. El enrutado es mínimo (`src/lib/router.tsx`) y `vercel.json` reescribe cualquier ruta a `index.html`.

## Cabeceras de seguridad

`vercel.json` añade cabeceras básicas y una `Content-Security-Policy` activa. Si añades un servicio externo (otro tracker, fuentes, tiles...), hay que incluir su dominio en la CSP o el navegador lo bloqueará: la consola mostrará `Refused to ...`.
