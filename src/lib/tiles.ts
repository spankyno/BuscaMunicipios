// Configuración de la capa base del mapa.
//
// Desde finales de agosto de 2026 CARTO exige una API key en basemaps.cartocdn.com.
// Sin ella los teselas se sirven con la marca de agua "API KEY REQUIRED".
//   - Con VITE_CARTO_API_KEY definida  -> CARTO (sin etiquetas, para no revelar la solución).
//   - Sin clave                        -> Esri World Light Gray Base (sin clave, sin etiquetas).
//
// Clave gratuita (sin cuenta): https://carto.com/basemaps/apikey/
// Si la clave tiene restricción de dominios, añade tu dominio de Vercel y localhost.

const cartoKey = (import.meta.env.VITE_CARTO_API_KEY as string | undefined)?.trim();

export interface TileConfig {
  url: string;
  attribution: string;
  subdomains?: string;
  maxZoom: number;
}

export const TILE_CONFIG: TileConfig = cartoKey
  ? {
      url: `https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(cartoKey)}`,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 18,
    }
  : {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, FAO, NOAA, USGS',
      maxZoom: 16,
    };
