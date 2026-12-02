import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { MapPin, RefreshCw, Info, Navigation2, Trophy, User, LogOut, X, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MapContainer, TileLayer, GeoJSON, CircleMarker, Polyline, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Cookies from 'js-cookie';
import { supabase } from './lib/supabase';
import { FALLBACK_PROVINCES, FALLBACK_MUNICIPALITIES } from './data/fallbackData';
import { TILE_CONFIG } from './lib/tiles';
import { Link } from './lib/router';

// Fix Leaflet default icon issue
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface Municipality {
  nombre: string;
  provincia: string;
  latitud: number;
  longitud: number;
  poblacion: number;
}

type Difficulty = 1 | 2 | 3 | 4 | 5;

const DIFFICULTY_CONFIG: Record<Difficulty, { label: string; min: number; description: string }> = {
  1: { label: 'Nivel 1', min: 20000, description: '> 20.000 hab.' },
  2: { label: 'Nivel 2', min: 10000, description: '> 10.000 hab.' },
  3: { label: 'Nivel 3', min: 5000, description: '> 5.000 hab.' },
  4: { label: 'Nivel 4', min: 3000, description: '> 3.000 hab.' },
  5: { label: 'Nivel 5', min: 0, description: 'Todos' },
};

type GameStatus = 'idle' | 'playing' | 'finished';

interface ProvinceFeature extends GeoJSON.Feature<GeoJSON.Geometry, any> {}

const CONFIG = {
  PROVINCES_LOCAL: '/data/provinces.json',
  MUNICIPIOS_LOCAL: '/data/municipalities.json',
};

const MAX_ROUNDS = 5;
const NEXT_ROUND_DELAY_MS = 1500;

async function fetchJson(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${url}`);
  return res.json();
}

function normalizeMunicipalities(raw: any): Municipality[] {
  const list: any[] = Array.isArray(raw)
    ? raw
    : raw?.features || raw?.municipios || raw?.data || [];
  return list
    .map((m: any): Municipality => {
      if (m?.geometry && m?.properties) {
        const p = m.properties;
        const [lon, lat] = m.geometry.coordinates || [NaN, NaN];
        return {
          nombre: p.ETIQUETA || p.nombre || p.municipio || p.name || 'Desconocido',
          provincia: p.provincia || p.province || '',
          latitud: Number(lat),
          longitud: Number(lon),
          poblacion: Number(p.POBLACION ?? p.poblacion ?? p.pop ?? p.population ?? 0) || 0,
        };
      }
      return {
        nombre: m.nombre || m.municipio || m.name || m.ETIQUETA || 'Desconocido',
        provincia: m.provincia || m.province || '',
        latitud: Number(m.latitud ?? m.lat ?? m.latitude),
        longitud: Number(m.longitud ?? m.lon ?? m.lng ?? m.longitude),
        poblacion: Number(m.poblacion ?? m.pop ?? m.population ?? m.POBLACION ?? 0) || 0,
      };
    })
    .filter((m) => Number.isFinite(m.latitud) && Number.isFinite(m.longitud) && (m.latitud !== 0 || m.longitud !== 0));
}

/** Componente fuera de App para que no se remonte en cada render. */
function MapEvents({ onMapClick }: { onMapClick: (lat: number, lon: number) => void }) {
  useMapEvents({
    // Leaflet no emite "click" tras arrastrar, así que mover el mapa no marca respuesta.
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

// Haversine formula to calculate distance between two points in km
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function deg2rad(deg: number) {
  return deg * (Math.PI / 180);
}

export default function App() {
  const [provinces, setProvinces] = useState<ProvinceFeature[]>([]);
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [difficulty, setDifficulty] = useState<Difficulty>(3);
  const [gameStatus, setGameStatus] = useState<GameStatus>('idle');
  const [currentRound, setCurrentRound] = useState(0);
  const [roundResults, setRoundResults] = useState<number[]>([]);
  const [targetMunicipality, setTargetMunicipality] = useState<Municipality | null>(null);
  const [userClick, setUserClick] = useState<{ lat: number; lon: number } | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [gamesToday, setGamesToday] = useState(0);
  const [showCookieConsent, setShowCookieConsent] = useState(false);
  const [showHiScores, setShowHiScores] = useState(false);
  const [hiScoresData, setHiScoresData] = useState<any[]>([]);
  const [isSavingScore, setIsSavingScore] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [usingFallback, setUsingFallback] = useState(false);
  const [hiScoreLevel, setHiScoreLevel] = useState<Difficulty>(3);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const usedRef = useRef<Set<string>>(new Set());

  // ---------- Sesión, cookies y límite diario ----------
  useEffect(() => {
    let sub: { unsubscribe: () => void } | null = null;

    if (supabase) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        setUser(session?.user ?? null);
      });
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
      });
      sub = data.subscription;
    }

    if (!Cookies.get('cookie_consent')) setShowCookieConsent(true);

    const today = new Date().toISOString().split('T')[0];
    setGamesToday(parseInt(Cookies.get(`games_${today}`) || '0', 10));

    return () => {
      sub?.unsubscribe();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const incrementGameCount = () => {
    const today = new Date().toISOString().split('T')[0];
    const newCount = gamesToday + 1;
    setGamesToday(newCount);
    Cookies.set(`games_${today}`, newCount.toString(), { expires: 1 });
  };

  // ---------- Hi-scores ----------
  const fetchHiScores = async (level: Difficulty = hiScoreLevel) => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('hiscores_public') // vista sin email ni IP (ver supabase/hiscores-security.sql)
      .select('fecha_hora, jugador, nivel, puntos')
      .eq('nivel', level) // cada nivel tiene su propio ranking
      .order('puntos', { ascending: true }) // "puntos" = distancia media en km: menos km = mejor = arriba
      .order('fecha_hora', { ascending: true }) // desempate: gana quien lo logró antes
      .limit(50);
    if (!error && data) setHiScoresData(data);
  };

  const saveHiScore = async (averageDistance: number) => {
    if (!supabase) {
      setSaveError('Supabase no configurado. Las puntuaciones no se guardarán.');
      return;
    }
    setIsSavingScore(true);
    setSaveError(null);
    try {
      // mail, user_id, fecha_hora e ip los fija el trigger hiscores_fill en el servidor, así que
      // lo que envíe el cliente en esos campos se ignora (ver supabase/hiscores-security.sql).
      const { error } = await supabase.from('hiscores').insert({
        mail: user?.email || 'Anónimo',
        user_id: user?.id || null,
        nivel: difficulty,
        puntos: Math.round(averageDistance),
      });
      if (error) {
        setSaveError(`Error al guardar: ${error.message}`);
      } else {
        fetchHiScores(difficulty);
      }
    } catch (err: any) {
      setSaveError(`Error inesperado: ${err.message || 'Desconocido'}`);
    } finally {
      setIsSavingScore(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);

    if (!supabase) {
      setAuthError('Error de configuración: faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el entorno (con prefijo VITE_ en Vercel).');
      setAuthLoading(false);
      return;
    }

    try {
      if (authMode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email: authEmail,
          password: authPassword,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        alert('Registro completado. Verifica tu email (revisa también Spam).');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword });
        if (error) throw error;
      }
      setShowAuthModal(false);
    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
  };

  // ---------- Carga de datos (en paralelo, solo archivos locales) ----------
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const [provRes, muniRes] = await Promise.allSettled([
        fetchJson(CONFIG.PROVINCES_LOCAL),
        fetchJson(CONFIG.MUNICIPIOS_LOCAL),
      ]);
      if (cancelled) return;

      let features: any[] = provRes.status === 'fulfilled' ? provRes.value?.features ?? [] : [];
      features = features.filter(
        (f) => f?.geometry && (f.geometry.type === 'Polygon' || f.geometry.type === 'MultiPolygon'),
      );
      const provFallback = features.length === 0;
      if (provFallback) features = FALLBACK_PROVINCES.features as any[];

      let muni = muniRes.status === 'fulfilled' ? normalizeMunicipalities(muniRes.value) : [];
      const muniFallback = muni.length === 0;
      if (muniFallback) muni = FALLBACK_MUNICIPALITIES;

      if (provFallback || muniFallback) {
        console.warn('Datos locales no disponibles; usando datos de emergencia.', { provRes, muniRes });
      }
      setProvinces(features);
      setMunicipalities(muni);
      setUsingFallback(provFallback || muniFallback);
      setLoading(false);
    })().catch((err) => {
      if (cancelled) return;
      console.error('Error loading map data:', err);
      setError(err?.message || 'Error desconocido al cargar los datos');
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // ---------- Lógica de juego ----------
  const pickMunicipality = useCallback((): Municipality | null => {
    const { min } = DIFFICULTY_CONFIG[difficulty];
    let pool = municipalities.filter((m) => m.poblacion >= min);
    if (pool.length === 0) pool = municipalities;
    // Evita repetir municipio dentro de la misma partida
    const fresh = pool.filter((m) => !usedRef.current.has(m.nombre));
    const list = fresh.length > 0 ? fresh : pool;
    const pick = list[Math.floor(Math.random() * list.length)] ?? null;
    if (pick) usedRef.current.add(pick.nombre);
    return pick;
  }, [municipalities, difficulty]);

  const nextRound = useCallback(() => {
    setTargetMunicipality(pickMunicipality());
    setUserClick(null);
    setDistance(null);
  }, [pickMunicipality]);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleMapClick = (lat: number, lon: number) => {
    if (gameStatus !== 'playing' || !targetMunicipality || distance !== null) return;

    const dist = calculateDistance(lat, lon, targetMunicipality.latitud, targetMunicipality.longitud);
    const newResults = [...roundResults, dist];
    setUserClick({ lat, lon });
    setDistance(dist);
    setRoundResults(newResults);

    clearTimer();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      if (newResults.length < MAX_ROUNDS) {
        setCurrentRound(newResults.length);
        nextRound();
      } else {
        setGameStatus('finished');
        saveHiScore(newResults.reduce((a, b) => a + b, 0) / newResults.length);
      }
    }, NEXT_ROUND_DELAY_MS);
  };

  const startGame = () => {
    if (!user && gamesToday >= 5) {
      setShowAuthModal(true);
      setAuthError('Has alcanzado el límite de 5 partidas diarias. Regístrate para seguir jugando.');
      return;
    }
    clearTimer();
    usedRef.current = new Set();
    incrementGameCount();
    setSaveError(null);
    setGameStatus('playing');
    setCurrentRound(0);
    setRoundResults([]);
    nextRound();
  };

  const resetGame = (newDifficulty?: Difficulty) => {
    clearTimer(); // evita que un temporizador pendiente reviva una partida cancelada
    usedRef.current = new Set();
    if (newDifficulty) setDifficulty(newDifficulty);
    setGameStatus('idle');
    setRoundResults([]);
    setCurrentRound(0);
    setTargetMunicipality(null);
    setUserClick(null);
    setDistance(null);
  };

  const provinceStyle = { fillColor: '#fef3c7', weight: 1, opacity: 1, color: '#334155', fillOpacity: 0.95 };

  const onEachProvince = (_feature: any, layer: any) => {
    layer.on({
      mouseover: (e: any) => e.target.setStyle({ fillOpacity: 1, fillColor: '#fde68a' }),
      mouseout: (e: any) => e.target.setStyle(provinceStyle),
    });
  };

  const geoJsonData = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: provinces
  }), [provinces]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-stone-50">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="w-8 h-8 animate-spin text-stone-400" />
          <p className="text-stone-500 font-medium">Cargando datos geográficos...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen bg-stone-50">
        <div className="bg-white p-8 rounded-2xl shadow-xl border border-stone-200 max-w-md text-center">
          <div className="bg-red-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
            <Info className="w-6 h-6 text-red-600" />
          </div>
          <h2 className="text-xl font-bold text-stone-900 mb-2">Error al cargar el juego</h2>
          <p className="text-stone-500 mb-6">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="w-full bg-stone-900 text-white font-bold py-3 rounded-xl hover:bg-stone-800 transition-colors"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen overflow-hidden flex flex-col bg-stone-100">
      {/* Header */}
      <header className="h-20 bg-white border-b border-stone-200 flex items-center justify-between px-8 z-20 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-100 p-2 rounded-lg">
            <Navigation2 className="w-6 h-6 text-emerald-600 fill-emerald-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-stone-900">GeoMunicipios</h1>
            <p className="text-xs text-stone-500 font-medium uppercase tracking-wider">España</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {/* Auth Status */}
          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-2 bg-stone-100 px-3 py-1.5 rounded-xl border border-stone-200">
                <User className="w-4 h-4 text-stone-500" />
                <span className="text-xs font-bold text-stone-700">{user.email}</span>
                <button onClick={handleLogout} className="text-stone-400 hover:text-red-500 transition-colors">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button 
                onClick={() => setShowAuthModal(true)}
                className="text-xs font-bold text-stone-600 hover:text-stone-900 px-3 py-1.5 bg-stone-100 rounded-xl border border-stone-200 transition-colors"
              >
                Entrar / Registro
              </button>
            )}
          </div>

          <button 
            onClick={() => {
              setHiScoreLevel(difficulty);
              fetchHiScores(difficulty);
              setShowHiScores(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-amber-100 text-amber-700 rounded-xl font-bold text-xs hover:bg-amber-200 transition-colors"
          >
            <Trophy className="w-4 h-4" />
            Hi Scores
          </button>

          {/* Difficulty Selector */}
          <div className="flex bg-stone-100 p-1 rounded-xl border border-stone-200">
            {(Object.keys(DIFFICULTY_CONFIG).map(Number) as Difficulty[]).map((d) => (
              <button
                key={d}
                onClick={() => resetGame(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  difficulty === d 
                    ? 'bg-white text-stone-900 shadow-sm' 
                    : 'text-stone-400 hover:text-stone-600'
                }`}
                title={DIFFICULTY_CONFIG[d].description}
              >
                {DIFFICULTY_CONFIG[d].label}
              </button>
            ))}
          </div>

          {gameStatus === 'playing' && targetMunicipality && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-stone-900 text-white px-6 py-2 rounded-full shadow-lg flex items-center gap-3"
            >
              <span className="text-stone-400 text-xs font-bold uppercase tracking-widest">Ronda {currentRound + 1}/5:</span>
              <span className="text-lg font-bold">{targetMunicipality.nombre}</span>
              {targetMunicipality.provincia && <span className="text-stone-400 text-sm">({targetMunicipality.provincia})</span>}
            </motion.div>
          )}

          {gameStatus === 'finished' && (
             <div className="bg-emerald-600 text-white px-6 py-2 rounded-full shadow-lg font-bold">
               ¡Juego Terminado!
             </div>
          )}
          
          <button 
            onClick={() => resetGame()}
            className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-600"
            title="Reiniciar"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden p-4 gap-4">
        {/* Left Sidebar: Results */}
        <aside className="w-72 bg-white rounded-3xl shadow-xl border border-stone-200 flex flex-col overflow-hidden">
          <div className="p-6 border-b border-stone-100 bg-stone-50/50">
            <h2 className="text-sm font-black text-stone-900 uppercase tracking-widest flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-600" />
              Resultados
            </h2>
          </div>
          
          <div className="flex-1 overflow-auto p-4">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-bold text-stone-400 uppercase tracking-widest border-b border-stone-100">
                  <th className="pb-2 pl-2">Ronda</th>
                  <th className="pb-2 pr-2 text-right">Distancia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-50">
                {[...Array(MAX_ROUNDS)].map((_, i) => (
                  <tr key={i} className={`text-sm ${currentRound === i && gameStatus === 'playing' ? 'bg-emerald-50/50' : ''}`}>
                    <td className="py-3 pl-2 font-medium text-stone-600">Pregunta {i + 1}</td>
                    <td className="py-3 pr-2 text-right font-bold text-stone-900">
                      {roundResults[i] !== undefined ? `${roundResults[i].toFixed(1)} km` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {gameStatus === 'finished' && (
            <div className="p-6 bg-stone-900 text-white">
              <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 mb-1">Media Final</p>
              <p className="text-3xl font-black">
                {(roundResults.reduce((a, b) => a + b, 0) / roundResults.length).toFixed(1)}
                <span className="text-sm font-bold text-stone-400 ml-1">km</span>
              </p>
              
              <div className="mt-4 py-2 px-3 bg-stone-800 rounded-lg text-[10px]">
                {isSavingScore ? (
                  <div className="flex items-center gap-2 text-stone-400">
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    Guardando puntuación...
                  </div>
                ) : saveError ? (
                  <div className="text-rose-400 font-bold">
                    ⚠️ {saveError}
                  </div>
                ) : (
                  <div className="text-emerald-400 font-bold flex items-center gap-2">
                    <ShieldCheck className="w-3 h-3" />
                    Puntuación guardada
                  </div>
                )}
              </div>

              <button 
                onClick={startGame}
                className="mt-4 w-full bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-2 rounded-xl transition-colors text-sm"
              >
                Jugar de nuevo
              </button>
            </div>
          )}
        </aside>

        {/* Map Area */}
        <main className="flex-1 relative bg-white rounded-3xl overflow-hidden shadow-xl border border-stone-200 group">
          <MapContainer
            center={[40.416775, -3.703790]}
            zoom={6}
            className="w-full h-full cursor-crosshair"
            minZoom={5}
            maxZoom={TILE_CONFIG.maxZoom}
            doubleClickZoom={false}
          >
            <TileLayer
              url={TILE_CONFIG.url}
              attribution={TILE_CONFIG.attribution}
              {...(TILE_CONFIG.subdomains ? { subdomains: TILE_CONFIG.subdomains } : {})}
              maxZoom={TILE_CONFIG.maxZoom}
            />
            
            {provinces.length > 0 && (
              <GeoJSON 
                key={`provinces-${provinces.length}`}
                data={geoJsonData as any} 
                style={provinceStyle}
                onEachFeature={onEachProvince}
              />
            )}

            <MapEvents onMapClick={handleMapClick} />

            {/* Target and User markers as small dots */}
            {userClick && (
              <CircleMarker 
                center={[userClick.lat, userClick.lon]} 
                radius={3}
                pathOptions={{ fillColor: '#1c1917', fillOpacity: 1, color: '#fff', weight: 1.5 }}
              />
            )}
            
            {distance !== null && targetMunicipality && (
              <>
                <CircleMarker 
                  center={[targetMunicipality.latitud, targetMunicipality.longitud]} 
                  radius={3}
                  pathOptions={{ fillColor: '#ef4444', fillOpacity: 1, color: '#fff', weight: 1.5 }}
                />
                <Polyline 
                  positions={[
                    [userClick!.lat, userClick!.lon],
                    [targetMunicipality.latitud, targetMunicipality.longitud]
                  ]}
                  color="#ef4444"
                  weight={2}
                  dashArray="5, 10"
                />
              </>
            )}
          </MapContainer>

          {/* Overlay for Idle State */}
          {gameStatus === 'idle' && (
            <div className="absolute inset-0 z-[1001] bg-stone-900/40 backdrop-blur-sm flex items-center justify-center">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-white p-10 rounded-[2.5rem] shadow-2xl text-center max-w-sm border border-stone-100"
              >
                <div className="bg-emerald-100 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 rotate-3">
                  <Navigation2 className="w-10 h-10 text-emerald-600 fill-emerald-600" />
                </div>
                <h2 className="text-3xl font-black text-stone-900 mb-2 tracking-tight">¿Cuánto conoces España?</h2>
                <p className="text-stone-500 mb-8 text-sm leading-relaxed">
                  Adivina la ubicación de 5 municipios. <br/>
                  Cuanto más cerca, mejor nota.
                </p>
                <button 
                  onClick={startGame}
                  className="w-full bg-stone-900 hover:bg-stone-800 text-white font-black py-4 rounded-2xl transition-all shadow-lg hover:shadow-xl active:scale-95"
                >
                  COMENZAR JUEGO
                </button>
              </motion.div>
            </div>
          )}

          {/* Precision Cursor Indicator (Dynamic via CSS) */}
        </main>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-stone-200 flex flex-col px-8 py-2 text-[10px] text-stone-400 font-bold uppercase tracking-widest">
        <div className="flex items-center justify-between mb-1">
          <div className="flex gap-4">
            <span>Provincias: {provinces.length}</span>
            <span>Municipios: {municipalities.length}</span>
            {!user && <span className="text-amber-500">Partidas hoy: {gamesToday}/5</span>}
            {usingFallback && <span className="text-rose-500">Datos de emergencia (no se pudieron cargar los GeoJSON)</span>}
          </div>
          <div className="flex gap-4 items-center">
            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500" /> Click: Marcar</span>
            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-500" /> Arrastrar: Mover</span>
          </div>
        </div>
        <div className="flex flex-col md:flex-row items-center justify-between pt-1 border-t border-stone-50 gap-2">
          <span className="opacity-80">Aitor Sánchez Gutiérrez © 2026 - Reservados todos los derechos</span>
          <div className="flex flex-wrap gap-x-4 gap-y-1 items-center lowercase tracking-normal font-medium">
            <Link to="/acerca-de" className="font-bold hover:text-stone-600 transition-colors">Acerca de</Link>
            <Link to="/privacidad" className="font-bold hover:text-stone-600 transition-colors">Privacidad</Link>
            <span className="flex items-center gap-1">
              <span className="uppercase text-[9px] font-black opacity-50">Contacto:</span>
              <a href="https://aitorsanchez.pages.dev/contacto/" target="_blank" rel="noopener noreferrer" className="hover:text-stone-600 transition-colors">aitorsanchez.pages.dev/contacto</a>
            </span>
            <span className="flex items-center gap-1">
              <span className="uppercase text-[9px] font-black opacity-50">Blog:</span>
              <a href="https://aitorsanchez.pages.dev/" target="_blank" rel="noopener noreferrer" className="hover:text-stone-600 transition-colors">aitorsanchez.pages.dev</a>
            </span>
            <span className="flex items-center gap-1">
              <span className="uppercase text-[9px] font-black opacity-50">Más apps:</span>
              <a href="https://aitorhub.vercel.app/" target="_blank" rel="noopener noreferrer" className="hover:text-stone-600 transition-colors">aitorhub.vercel.app</a>
            </span>
          </div>
        </div>
      </footer>

      {/* Cookie Consent Banner */}
      <AnimatePresence>
        {showCookieConsent && (
          <motion.div 
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="fixed bottom-4 left-4 right-4 z-[2000] bg-stone-900 text-white p-6 rounded-3xl shadow-2xl flex flex-col md:flex-row items-center justify-between gap-4 border border-white/10"
          >
            <div className="flex items-center gap-4">
              <div className="bg-white/10 p-3 rounded-2xl">
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <h3 className="font-bold text-sm">Privacidad y Cookies</h3>
                <p className="text-xs text-stone-400">Usamos cookies técnicas para recordar tu elección y gestionar los límites de juego. <Link to="/privacidad" className="underline hover:text-white">Más información</Link></p>
              </div>
            </div>
            <button 
              onClick={() => {
                Cookies.set('cookie_consent', 'true', { expires: 365 });
                setShowCookieConsent(false);
              }}
              className="bg-white text-stone-900 px-8 py-2 rounded-xl font-bold text-sm hover:bg-stone-100 transition-colors"
            >
              Aceptar
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* High Scores Modal */}
      <AnimatePresence>
        {showHiScores && (
          <div className="fixed inset-0 z-[2000] bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
            >
              <div className="p-8 border-b border-stone-100 flex items-center justify-between bg-amber-50/50">
                <div className="flex items-center gap-4">
                  <div className="bg-amber-100 p-3 rounded-2xl">
                    <Trophy className="w-6 h-6 text-amber-600" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-stone-900 tracking-tight">Mejores Puntuaciones</h2>
                    <p className="text-xs text-stone-500 font-bold uppercase tracking-widest">Top 50 · {DIFFICULTY_CONFIG[hiScoreLevel].label} · menor distancia media</p>
                  </div>
                </div>
                <button onClick={() => setShowHiScores(false)} className="p-2 hover:bg-stone-200 rounded-full transition-colors">
                  <X className="w-6 h-6 text-stone-400" />
                </button>
              </div>
              
              <div className="flex gap-1 px-8 pt-4">
                {(Object.keys(DIFFICULTY_CONFIG).map(Number) as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => { setHiScoreLevel(d); fetchHiScores(d); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${hiScoreLevel === d ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-500 hover:text-stone-800'}`}
                  >
                    {DIFFICULTY_CONFIG[d].label}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-auto p-8">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-[10px] font-bold text-stone-400 uppercase tracking-widest border-b border-stone-100">
                      <th className="pb-4 pl-4">Pos</th>
                      <th className="pb-4">Usuario</th>
                      <th className="pb-4">Fecha</th>
                      <th className="pb-4">Nivel</th>
                      <th className="pb-4 text-right pr-4">Puntos (km)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-50">
                    {hiScoresData.map((score, i) => (
                      <tr key={i} className="hover:bg-stone-50 transition-colors">
                        <td className="py-4 pl-4 font-black text-stone-300">#{i + 1}</td>
                        <td className="py-4">
                          <div className="text-sm font-bold text-stone-900">{score.jugador || 'Anónimo'}</div>
                        </td>
                        <td className="py-4">
                          <div className="text-[10px] text-stone-500">
                            {score.fecha_hora ? new Date(score.fecha_hora).toLocaleDateString() : '-'}
                          </div>
                          <div className="text-[9px] text-stone-400">
                            {score.fecha_hora ? new Date(score.fecha_hora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </div>
                        </td>
                        <td className="py-4">
                          <span className="px-2 py-1 bg-stone-100 rounded text-[10px] font-bold text-stone-600">Nivel {score.nivel}</span>
                        </td>
                        <td className="py-4 text-right pr-4 font-black text-emerald-600">{score.puntos}</td>
                      </tr>
                    ))}
                    {hiScoresData.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-stone-400 italic">No hay puntuaciones registradas todavía.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Auth Modal */}
      <AnimatePresence>
        {showAuthModal && (
          <div className="fixed inset-0 z-[2000] bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden p-10"
            >
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h2 className="text-3xl font-black text-stone-900 tracking-tight">
                    {authMode === 'login' ? 'Bienvenido' : 'Crea tu cuenta'}
                  </h2>
                  <p className="text-stone-500 text-sm mt-1">
                    {authMode === 'login' ? 'Identifícate para guardar tus puntuaciones.' : 'Juega sin límites y compite en el ranking.'}
                  </p>
                </div>
                <button onClick={() => setShowAuthModal(false)} className="p-2 hover:bg-stone-100 rounded-full transition-colors">
                  <X className="w-6 h-6 text-stone-400" />
                </button>
              </div>

              {authError && (
                <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-sm">
                  <Info className="w-4 h-4 shrink-0" />
                  <p>{authError}</p>
                </div>
              )}

              <form onSubmit={handleAuth} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-1.5 ml-1">Email</label>
                  <input 
                    type="email" 
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    placeholder="tu@email.com"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-1.5 ml-1">Contraseña</label>
                  <input 
                    type="password" 
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    placeholder="••••••••"
                  />
                </div>
                <button 
                  disabled={authLoading}
                  className="w-full bg-stone-900 hover:bg-stone-800 text-white font-black py-4 rounded-2xl transition-all shadow-lg hover:shadow-xl active:scale-95 disabled:opacity-50 mt-4"
                >
                  {authLoading ? 'Cargando...' : (authMode === 'login' ? 'ENTRAR' : 'REGISTRARSE')}
                </button>
                {authMode === 'signup' && (
                  <p className="text-[11px] text-stone-400 text-center leading-relaxed">
                    Al registrarte confirmas que has leído la{' '}
                    <Link to="/privacidad" onClick={() => setShowAuthModal(false)} className="underline hover:text-stone-700">Política de Privacidad</Link>.
                  </p>
                )}
              </form>

              <div className="mt-8 pt-8 border-t border-stone-100 text-center">
                <button 
                  onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                  className="text-sm font-bold text-stone-400 hover:text-stone-900 transition-colors"
                >
                  {authMode === 'login' ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Entra'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        .leaflet-container {
          cursor: crosshair !important;
        }
        .cursor-crosshair {
          cursor: crosshair !important;
        }
      `}</style>
    </div>
  );
}
