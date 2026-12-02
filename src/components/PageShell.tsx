import React from 'react';
import { ArrowLeft, Navigation2 } from 'lucide-react';
import { Link } from '../lib/router';

/** Marco común de las páginas secundarias: cabecera fija con "Volver al juego" y contenedor con scroll propio. */
export default function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-screen overflow-y-auto bg-stone-50">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-100 p-2 rounded-lg">
              <Navigation2 className="w-5 h-5 text-emerald-600 fill-emerald-600" />
            </div>
            <span className="font-bold tracking-tight text-stone-900">GeoMunicipios</span>
          </div>
          <Link
            to="/"
            className="flex items-center gap-2 px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-bold hover:bg-stone-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Volver al juego
          </Link>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-6 pb-20">{children}</main>
    </div>
  );
}
