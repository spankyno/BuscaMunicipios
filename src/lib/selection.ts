// Selección de la localidad que se pregunta en cada ronda.
// Código puro (sin React) para poder probarlo con los datos reales.

export interface Named {
  nombre: string;
  poblacion: number;
}

/** Clave de comparación: sin tildes, mayúsculas ni texto entre paréntesis. */
export function nameKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(.*?\)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Localidades que pueden preguntarse en un nivel: las que alcanzan la población mínima y cuyo nombre
 * es único dentro de ese nivel. Un nombre repetido (p. ej. 10 «Piñeiro») haría la pregunta ambigua:
 * el jugador no sabría cuál de ellos se mide.
 */
export function buildPool<T extends Named>(all: T[], minPop: number, minSize: number): T[] {
  let pool = all.filter((m) => m.poblacion >= minPop);
  if (pool.length === 0) pool = all;

  const counts = new Map<string, number>();
  for (const m of pool) {
    const k = nameKey(m.nombre);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const unique = pool.filter((m) => counts.get(nameKey(m.nombre)) === 1);
  return unique.length >= minSize ? unique : pool; // con datos mínimos de emergencia no se descarta nada
}

/**
 * Elige al azar una localidad que no se haya preguntado en esta partida (`used`) ni en las
 * últimas partidas del mismo nivel (`recent`). Si no queda ninguna, relaja primero `recent`
 * y después `used`.
 */
export function pickNext<T extends Named>(
  pool: T[],
  used: Set<string>,
  recent: string[],
  rng: () => number = Math.random,
): T | null {
  if (pool.length === 0) return null;
  const blocked = new Set<string>([...used, ...recent]);

  // Muestreo con rechazo: sorteo uniforme sobre todo el pool y se descartan las bloqueadas (≤ ~65 de miles),
  // lo que da el mismo resultado que filtrar primero, pero sin normalizar miles de nombres en cada ronda.
  for (let i = 0; i < 200; i++) {
    const m = pool[Math.floor(rng() * pool.length)];
    if (!blocked.has(nameKey(m.nombre))) return m;
  }

  // Pools pequeños o casi agotados: filtrado exhaustivo, relajando `recent` y luego `used`.
  let candidates = pool.filter((m) => !blocked.has(nameKey(m.nombre)));
  if (candidates.length === 0) candidates = pool.filter((m) => !used.has(nameKey(m.nombre)));
  if (candidates.length === 0) candidates = pool;
  return candidates[Math.floor(rng() * candidates.length)];
}

/** Añade una clave a la memoria de preguntas recientes, acotada para no agotar el nivel. */
export function remember(recent: string[], key: string, poolSize: number, max = 60): string[] {
  const cap = Math.max(1, Math.min(max, Math.floor(poolSize / 2)));
  return [...recent, key].slice(-cap);
}
