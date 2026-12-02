import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft, MousePointerClick, Ruler, Trophy, Layers, UserCheck, Map as MapIcon,
  Target, Gauge, Code2, Database, Cloud, Palette, Sparkles, EyeOff,
} from 'lucide-react';
import { Link } from '../lib/router';
import PageShell from '../components/PageShell';

const STEPS = [
  { icon: Layers, title: 'Elige un nivel', text: 'Del nivel 1 (solo localidades grandes) al 5 (todas). Cuanto más bajo el umbral de población, más difícil.' },
  { icon: Target, title: 'Localiza el municipio', text: 'Aparece el nombre de una localidad de España y tienes que señalar dónde está sobre un mapa sin etiquetas.' },
  { icon: Ruler, title: 'Mide el error', text: 'Al hacer clic se calcula la distancia en kilómetros entre tu respuesta y el punto real, y se dibuja la línea.' },
  { icon: Trophy, title: 'Compite', text: 'Cada ronda reparte hasta 1.000 puntos según lo cerca que estés. Tras 5 rondas, tu total (máx. 5.000) entra en el ranking de tu nivel.' },
];

const FEATURES = [
  { icon: EyeOff, title: 'Mapa sin pistas', text: 'La capa base no muestra nombres de lugares, así que solo cuenta lo que sabes.' },
  { icon: Gauge, title: 'Cinco niveles', text: 'Umbrales de población desde 20.000 hasta todas las localidades disponibles.' },
  { icon: MousePointerClick, title: 'Mapa interactivo', text: 'Arrastra para moverte y usa el zoom para afinar tu respuesta.' },
  { icon: Trophy, title: 'Ranking por nivel', text: 'Un Top 50 independiente para cada nivel, con los puntos más altos arriba. Al puntuar, tu fila aparece resaltada.' },
  { icon: UserCheck, title: 'Con o sin cuenta', text: 'Sin registrarte puedes guardar hasta 5 partidas al día; con cuenta no hay límite.' },
  { icon: MapIcon, title: 'Datos ligeros', text: 'Los límites provinciales se han simplificado para que el juego cargue rápido, también en móvil.' },
];

const LEVELS = [
  { n: 1, pop: '+20.000 hab.', count: '292' },
  { n: 2, pop: '+10.000 hab.', count: '630' },
  { n: 3, pop: '+5.000 hab.', count: '1.238' },
  { n: 4, pop: '+3.000 hab.', count: '1.876' },
  { n: 5, pop: 'Todas', count: '15.387' },
];

const STACK = [
  { icon: Code2, title: 'Interfaz', items: ['React 19', 'TypeScript', 'Vite 6', 'Tailwind CSS 4', 'Motion', 'Lucide'] },
  { icon: MapIcon, title: 'Mapas', items: ['Leaflet', 'React-Leaflet', 'GeoJSON', 'CARTO / Esri', 'OpenStreetMap'] },
  { icon: Database, title: 'Datos y cuentas', items: ['Supabase Auth', 'PostgreSQL', 'Row Level Security'] },
  { icon: Cloud, title: 'Infraestructura', items: ['Vercel', 'GitHub Actions'] },
];

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

function SectionTitle({ kicker, title, subtitle }: { kicker: string; title: string; subtitle?: string }) {
  return (
    <div className="mb-8">
      <p className="text-[11px] font-black uppercase tracking-[0.2em] text-emerald-600 mb-2">{kicker}</p>
      <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-stone-900">{title}</h2>
      {subtitle && <p className="mt-2 text-stone-500 max-w-2xl">{subtitle}</p>}
    </div>
  );
}

function Card({ children, className = 'p-6' }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      variants={item}
      className={`bg-white rounded-3xl border border-stone-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all ${className}`}
    >
      {children}
    </motion.div>
  );
}

export default function About() {
  useEffect(() => {
    const prev = document.title;
    document.title = 'Acerca de - Busca municipios';
    return () => { document.title = prev; };
  }, []);

  return (
    <PageShell>
        {/* Hero */}
        <section className="relative overflow-hidden mt-10 rounded-[2rem] bg-stone-900 text-white p-8 md:p-14">
          <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-emerald-500/30 blur-3xl" aria-hidden />
          <div className="absolute -bottom-32 -left-16 w-72 h-72 rounded-full bg-amber-400/20 blur-3xl" aria-hidden />
          <div className="relative">
            <span className="inline-flex items-center gap-2 bg-white/10 border border-white/10 rounded-full px-3 py-1 text-xs font-bold text-emerald-300">
              <Sparkles className="w-3.5 h-3.5" /> Juego de geografía
            </span>
            <h1 className="mt-5 text-4xl md:text-6xl font-black tracking-tight">Acerca de<br />Busca municipios</h1>
            <p className="mt-5 max-w-2xl text-stone-300 text-lg">
              ¿Cuánto conoces el mapa de España? Sitúa localidades, mide tu error en kilómetros y
              compara tu puntería con la de otros jugadores.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {['5 rondas por partida', '5 niveles', '+15.000 localidades', 'Gratis'].map((t) => (
                <span key={t} className="bg-white/10 border border-white/10 rounded-xl px-4 py-2 text-sm font-semibold">{t}</span>
              ))}
            </div>
          </div>
        </section>

        {/* Vista previa (misma imagen que Open Graph, con tamaños adaptables) */}
        <section className="mt-10">
          <motion.figure
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.4 }}
            className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm"
          >
            <img
              src="/og-image.png"
              srcSet="/og-image-600.webp 600w, /og-image-900.webp 900w, /og-image-1200.webp 1200w"
              sizes="(min-width: 896px) 896px, calc(100vw - 3rem)"
              width={1200}
              height={630}
              loading="lazy"
              decoding="async"
              alt="Vista previa del juego: el mapa de España con la pregunta «¿Dónde está Cuenca?», el punto marcado y la distancia de 47 km"
              className="block w-full h-auto"
            />
            <figcaption className="px-6 py-3 text-xs text-stone-400 text-center">
              Así se ve una ronda: señalas el municipio y el juego mide cuántos kilómetros te has desviado.
            </figcaption>
          </motion.figure>
        </section>

        {/* Cómo funciona */}
        <section className="mt-16">
          <SectionTitle kicker="Funcionamiento" title="Cómo se juega" subtitle="Cada partida consta de cinco rondas y dura apenas unos minutos." />
          <motion.div variants={container} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <Card key={s.title}>
                <div className="flex items-center justify-between mb-5">
                  <div className="bg-emerald-100 text-emerald-600 w-11 h-11 rounded-2xl flex items-center justify-center">
                    <s.icon className="w-5 h-5" />
                  </div>
                  <span className="text-3xl font-black text-stone-200">{i + 1}</span>
                </div>
                <h3 className="font-bold text-stone-900 mb-1">{s.title}</h3>
                <p className="text-sm text-stone-500 leading-relaxed">{s.text}</p>
              </Card>
            ))}
          </motion.div>
        </section>

        {/* Niveles */}
        <section className="mt-16">
          <SectionTitle kicker="Dificultad" title="Niveles" subtitle="El nivel decide qué localidades pueden aparecer, según su población." />
          <motion.div variants={container} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}
            className="grid gap-4 grid-cols-2 md:grid-cols-5">
            {LEVELS.map((l) => (
              <Card key={l.n} className="text-center p-5">
                <div className="text-xs font-black uppercase tracking-widest text-stone-400">Nivel</div>
                <div className="text-4xl font-black text-stone-900 my-1">{l.n}</div>
                <div className="text-sm font-bold text-emerald-600">{l.pop}</div>
                <div className="text-xs text-stone-400 mt-1">{l.count} localidades</div>
              </Card>
            ))}
          </motion.div>
        </section>

        {/* Características */}
        <section className="mt-16">
          <SectionTitle kicker="Características" title="Qué incluye" />
          <motion.div variants={container} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <Card key={f.title}>
                <div className="bg-amber-100 text-amber-600 w-11 h-11 rounded-2xl flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-stone-900 mb-1">{f.title}</h3>
                <p className="text-sm text-stone-500 leading-relaxed">{f.text}</p>
              </Card>
            ))}
          </motion.div>
        </section>

        {/* Puntuación */}
        <section className="mt-16">
          <SectionTitle kicker="Puntuación" title="Cómo se puntúa" />
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm">
              <p className="text-stone-600 leading-relaxed">
                La distancia entre tu clic y la localidad real se calcula con la fórmula de Haversine, que
                tiene en cuenta la curvatura de la Tierra. Cada ronda vale hasta <strong>1.000 puntos</strong> y
                decrecen de forma exponencial con la distancia. Tu puntuación final es la <strong>suma de las
                cinco rondas</strong> (máximo 5.000): cuantos más puntos, mejor posición.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
                {[['0 km', 1000], ['50 km', 717], ['100 km', 513], ['300 km', 135], ['500 km', 36]].map(([km, pts]) => (
                  <span key={km} className="px-3 py-1.5 bg-stone-100 rounded-xl text-stone-600">
                    {km} <span className="text-emerald-600">→ {pts} pts</span>
                  </span>
                ))}
              </div>
              <p className="text-stone-600 leading-relaxed mt-4">
                En caso de empate gana quien lo consiguió antes.
              </p>
            </div>
            <div className="bg-stone-900 rounded-3xl p-6 text-stone-200 font-mono text-sm leading-7 overflow-x-auto">
              <div className="text-stone-500">// R = 6371 km</div>
              <div>a = sin²(Δφ/2) + cos φ₁ · cos φ₂ · sin²(Δλ/2)</div>
              <div>d = 2R · atan2(√a, √(1 − a))</div>
              <div className="mt-2">puntos_ronda = round( 1000 · e^(−d / 150) )</div>
              <div>total = Σ puntos_ronda   // 5 rondas, máx. 5000</div>
            </div>
          </div>
        </section>

        {/* Stack */}
        <section className="mt-16">
          <SectionTitle kicker="Tecnología" title="Stack tecnológico" subtitle="Una aplicación web estática: todo el juego se ejecuta en tu navegador." />
          <motion.div variants={container} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STACK.map((g) => (
              <Card key={g.title}>
                <div className="bg-stone-100 text-stone-700 w-11 h-11 rounded-2xl flex items-center justify-center mb-4">
                  <g.icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-stone-900 mb-3">{g.title}</h3>
                <div className="flex flex-wrap gap-2">
                  {g.items.map((it) => (
                    <span key={it} className="px-2.5 py-1 bg-stone-100 rounded-lg text-xs font-semibold text-stone-600">{it}</span>
                  ))}
                </div>
              </Card>
            ))}
          </motion.div>
        </section>

        {/* Créditos */}
        <section className="mt-16">
          <SectionTitle kicker="Créditos" title="Datos y autoría" />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="bg-emerald-100 text-emerald-600 w-10 h-10 rounded-2xl flex items-center justify-center"><MapIcon className="w-5 h-5" /></div>
                <h3 className="font-bold text-stone-900">Mapas y datos</h3>
              </div>
              <ul className="text-sm text-stone-500 space-y-2 leading-relaxed">
                <li>Mapa base: © <a className="underline hover:text-stone-800" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">colaboradores de OpenStreetMap</a> y <a className="underline hover:text-stone-800" href="https://carto.com/attributions" target="_blank" rel="noopener noreferrer">CARTO</a>; o Esri cuando se usa su capa gris.</li>
                <li>Límites provinciales derivados de <a className="underline hover:text-stone-800" href="https://gadm.org" target="_blank" rel="noopener noreferrer">GADM</a>, simplificados para la web.</li>
              </ul>
            </div>
            <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="bg-amber-100 text-amber-600 w-10 h-10 rounded-2xl flex items-center justify-center"><Palette className="w-5 h-5" /></div>
                <h3 className="font-bold text-stone-900">Autor</h3>
              </div>
              <p className="text-sm text-stone-500 leading-relaxed">
                Diseñado y desarrollado por Aitor Sánchez Gutiérrez.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
                <a className="px-3 py-1.5 bg-stone-100 rounded-xl hover:bg-stone-200 transition-colors" href="https://aitorsanchez.pages.dev/" target="_blank" rel="noopener noreferrer">Blog</a>
                <a className="px-3 py-1.5 bg-stone-100 rounded-xl hover:bg-stone-200 transition-colors" href="https://aitorsanchez.pages.dev/contacto/" target="_blank" rel="noopener noreferrer">Contacto</a>
                <a className="px-3 py-1.5 bg-stone-100 rounded-xl hover:bg-stone-200 transition-colors" href="https://aitorhub.vercel.app/" target="_blank" rel="noopener noreferrer">Más apps</a>
                <Link to="/privacidad" className="px-3 py-1.5 bg-stone-100 rounded-xl hover:bg-stone-200 transition-colors">Privacidad</Link>
              </div>
            </div>
          </div>
        </section>

        <div className="mt-14 text-center">
          <Link to="/" className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-colors shadow-sm">
            <ArrowLeft className="w-4 h-4" /> Volver al juego
          </Link>
          <p className="mt-6 text-[11px] uppercase tracking-widest text-stone-400">Aitor Sánchez Gutiérrez © 2026</p>
        </div>
    </PageShell>
  );
}
