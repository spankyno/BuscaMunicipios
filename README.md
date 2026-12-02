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

Ejecuta `supabase/hiscores-security.sql` en el editor SQL. Hace tres cosas:

- Un trigger fija en el servidor `user_id`, `mail`, `fecha_hora` e `ip` (la IP real del jugador; el cliente no puede falsearlos).
- Restricciones de rango sobre `nivel` y `puntos`.
- Cierra la lectura directa de `hiscores` y publica la vista `hiscores_public` (sin email ni IP), que es la que lee la app.

`puntos` es la distancia media en km: el ranking pone arriba la menor.

## Páginas

- `/` juego · `/acerca-de` funcionamiento, características y stack. El enrutado es mínimo (`src/lib/router.tsx`) y `vercel.json` reescribe cualquier ruta a `index.html`.

## Cabeceras de seguridad

`vercel.json` añade cabeceras básicas y una `Content-Security-Policy` activa. Si añades un servicio externo (otro tracker, fuentes, tiles...), hay que incluir su dominio en la CSP o el navegador lo bloqueará: la consola mostrará `Refused to ...`.
