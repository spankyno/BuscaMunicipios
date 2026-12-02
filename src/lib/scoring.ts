// Sistema de puntos: cuanto más cerca, más puntos.
//   puntos de una ronda = round(1000 · e^(−d / 150))   (d en km)   → 1000 a 0 km, ~513 a 100 km, ~36 a 500 km
//   puntuación de la partida = suma de las 5 rondas              → máximo 5000
// Si cambias estas constantes, actualiza también la explicación de src/pages/About.tsx.

export const ROUND_MAX_POINTS = 1000;
export const DECAY_KM = 150;

export function roundPoints(distanceKm: number): number {
  return Math.round(ROUND_MAX_POINTS * Math.exp(-distanceKm / DECAY_KM));
}

export function totalPoints(distancesKm: number[]): number {
  return distancesKm.reduce((sum, d) => sum + roundPoints(d), 0);
}

export function averageKm(distancesKm: number[]): number {
  return distancesKm.length ? distancesKm.reduce((a, b) => a + b, 0) / distancesKm.length : 0;
}
