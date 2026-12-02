import { StrictMode, Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { usePath } from './lib/router';
import './index.css';

// Las páginas secundarias se cargan bajo demanda (chunk aparte).
const About = lazy(() => import('./pages/About'));
const Privacy = lazy(() => import('./pages/Privacy'));

const PAGES: Record<string, React.LazyExoticComponent<() => React.JSX.Element>> = {
  '/acerca-de': About,
  '/privacidad': Privacy,
};

function Root() {
  const path = usePath();
  const Page = PAGES[path];
  const onPage = Boolean(Page);

  // El juego se mantiene montado (oculto) al visitar otra página, para no perder la partida
  // en curso. Si se entra directamente en una página, no se monta (ni descarga el mapa) hasta volver.
  const [gameMounted, setGameMounted] = useState(!onPage);
  useEffect(() => {
    if (!onPage) setGameMounted(true);
  }, [onPage]);

  // Leaflet no recalcula su tamaño al pasar de display:none a visible; un resize lo fuerza.
  useEffect(() => {
    if (!onPage && gameMounted) {
      const id = requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
      return () => cancelAnimationFrame(id);
    }
  }, [onPage, gameMounted]);

  return (
    <>
      {gameMounted && (
        <div className={onPage ? 'hidden' : 'contents'}>
          <App />
        </div>
      )}
      {Page && (
        <Suspense fallback={<div className="h-screen bg-stone-50" />}>
          <Page />
        </Suspense>
      )}
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
