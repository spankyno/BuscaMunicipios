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

## Privacidad del ranking

La app ya no pide la IP desde el navegador ni la muestra. Si quieres guardarla, hazlo en servidor:

```sql
alter table hiscores alter column ip set default inet_client_addr();
```

Y restringe la lectura pública a las columnas necesarias (ver el esquema comentado en `src/lib/supabase.ts`).
