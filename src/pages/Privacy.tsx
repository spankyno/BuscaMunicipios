import React, { useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';
import PageShell from '../components/PageShell';
import { Link } from '../lib/router';

const EMAIL = 'blog.cottage627@passinbox.com';
const UPDATED = '02/12/2026';

const TOC = [
  'Responsable del tratamiento', 'Datos que recogemos', 'Finalidad del tratamiento', 'Base legal',
  'Conservación de los datos', 'Destinatarios y encargados', 'Transferencias internacionales',
  'Derechos de los interesados', 'Cookies y almacenamiento local', 'Seguridad', 'Cambios en la política',
];

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section id={`s${n}`} className="scroll-mt-24 bg-white rounded-3xl border border-stone-200 p-6 md:p-8 shadow-sm">
      <h2 className="flex items-center gap-3 text-xl font-bold text-stone-900 mb-4">
        <span className="flex-none w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 text-sm font-black flex items-center justify-center">{n}</span>
        {title}
      </h2>
      <div className="space-y-3 text-stone-600 leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_strong]:text-stone-800 [&_a]:underline [&_a:hover]:text-stone-900">
        {children}
      </div>
    </section>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4">
      <h3 className="font-bold text-stone-800 mb-2 text-sm">{title}</h3>
      {children}
    </div>
  );
}

export default function Privacy() {
  useEffect(() => {
    const prev = document.title;
    document.title = 'Política de privacidad - Busca municipios';
    return () => { document.title = prev; };
  }, []);

  return (
    <PageShell>
      <section className="mt-10 rounded-[2rem] bg-stone-900 text-white p-8 md:p-12 relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-emerald-500/30 blur-3xl" aria-hidden />
        <div className="relative">
          <span className="inline-flex items-center gap-2 bg-white/10 border border-white/10 rounded-full px-3 py-1 text-xs font-bold text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5" /> Privacidad
          </span>
          <h1 className="mt-4 text-3xl md:text-5xl font-black tracking-tight">Política de Privacidad</h1>
          <p className="mt-3 text-stone-300">Última actualización: {UPDATED}</p>
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-[240px_1fr] items-start">
        {/* Índice */}
        <nav aria-label="Índice" className="hidden lg:block sticky top-24 bg-white rounded-3xl border border-stone-200 p-5 shadow-sm">
          <p className="text-[11px] font-black uppercase tracking-[0.2em] text-stone-400 mb-3">Contenido</p>
          <ol className="space-y-1.5 text-sm">
            {TOC.map((t, i) => (
              <li key={t}>
                <a href={`#s${i + 1}`} className="text-stone-500 hover:text-stone-900 transition-colors">{i + 1}. {t}</a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="space-y-5">
          <Section n={1} title="Responsable del tratamiento">
            <p>El responsable del tratamiento de los datos personales es:</p>
            <p>
              <strong>Aitor Sánchez Gutiérrez</strong><br />
              Correo electrónico de contacto: <a href={`mailto:${EMAIL}`}>{EMAIL}</a><br />
              Sitio web: <a href="https://aitorsanchez.pages.dev/contacto" target="_blank" rel="noopener noreferrer">https://aitorsanchez.pages.dev/contacto</a>
            </p>
          </Section>

          <Section n={2} title="Datos que recogemos">
            <p>Según cómo uses Busca municipios, se tratan los siguientes datos:</p>
            <Group title="Al visitar el sitio (analítica privada)">
              <p className="text-sm mb-2">Mediante un script de analítica propio, alojado en Cloudflare Workers, se recoge:</p>
              <ul className="text-sm">
                <li>Dirección IP</li>
                <li>Navegador y sistema operativo (extraídos del User-Agent)</li>
                <li>URL de la página visitada</li>
                <li>Fecha y hora de la visita / última actividad</li>
                <li>Identificador de sesión generado a partir de un hash (SHA-256 de <code className="text-xs bg-stone-200/60 px-1 rounded">app_id + IP + User-Agent</code>)</li>
              </ul>
            </Group>
            <Group title="Si creas una cuenta (opcional)">
              <ul className="text-sm">
                <li>Correo electrónico y contraseña. La contraseña se almacena cifrada (hash) en el servicio de autenticación; no tenemos acceso a ella en texto claro.</li>
                <li>Identificador interno de usuario y fechas de registro y de acceso.</li>
              </ul>
            </Group>
            <Group title="Al guardar una puntuación">
              <ul className="text-sm">
                <li>Nivel jugado, puntuación (distancia media en km) y fecha y hora.</li>
                <li>Tu identificador de usuario y tu correo electrónico, si has iniciado sesión.</li>
                <li>Tu dirección IP, que se almacena en el servidor para prevenir abusos y falsificaciones del ranking. No se muestra públicamente.</li>
              </ul>
            </Group>
            <Group title="Lo que es público en el ranking">
              <p className="text-sm">
                Nivel, puntuación, fecha y un seudónimo formado por las dos primeras letras de tu correo seguidas
                de asteriscos (por ejemplo, <code className="text-xs bg-stone-200/60 px-1 rounded">ju***</code>), o «Anónimo» si jugaste sin cuenta.
                Tu correo completo y tu IP nunca se publican.
              </p>
            </Group>
            <p>
              Fuera de lo anterior no se recogen nombres, datos de formularios ni ninguna otra información identificativa
              directa, salvo que la facilites voluntariamente a través de los medios de contacto.
            </p>
            <p>
              Además, al cargar la página tu navegador solicita recursos a proveedores externos (fuentes tipográficas de
              Google y teselas del mapa de CARTO o Esri), que reciben tu dirección IP como cualquier servidor web (ver apartado 6).
            </p>
          </Section>

          <Section n={3} title="Finalidad del tratamiento">
            <p>Los datos se tratan exclusivamente con las siguientes finalidades:</p>
            <ul>
              <li>Elaborar estadísticas de uso del sitio web (número de visitas, páginas más vistas, navegadores, sistemas operativos y países de origen).</li>
              <li>Gestionar tu cuenta y mostrar tus puntuaciones en el ranking.</li>
              <li>Aplicar el límite de partidas diarias a los usuarios sin cuenta.</li>
              <li>Detectar y prevenir abusos, usos indebidos y manipulaciones del ranking.</li>
              <li>Mejorar el funcionamiento y la experiencia del sitio.</li>
            </ul>
            <p>No se utilizan con fines publicitarios ni se venden a terceros.</p>
          </Section>

          <Section n={4} title="Base legal">
            <p>
              El tratamiento de los datos de analítica y de seguridad (incluida la IP asociada a las puntuaciones) se basa en el
              <strong> interés legítimo</strong> del responsable (artículo 6.1.f del RGPD) para conocer el uso del sitio, mejorar el
              servicio y proteger la integridad del ranking, siempre que no prevalezcan los derechos e intereses del interesado.
            </p>
            <p>
              La gestión de tu cuenta y de tus puntuaciones se basa en la <strong>ejecución del servicio que solicitas</strong> al
              registrarte (artículo 6.1.b del RGPD).
            </p>
            <p>Si en el futuro se solicitara consentimiento explícito para alguna finalidad, se indicará en esta política.</p>
          </Section>

          <Section n={5} title="Conservación de los datos">
            <ul>
              <li><strong>Datos de visitas (analítica):</strong> el tiempo necesario para cumplir las finalidades descritas y, como máximo, <strong>24 meses</strong> desde la última actividad registrada. Después se eliminan o se anonimizan de forma irreversible.</li>
              <li><strong>Dirección IP asociada a puntuaciones:</strong> hasta <strong>90 días</strong>; transcurrido ese plazo se elimina y la puntuación se conserva sin IP.</li>
              <li><strong>Cuenta:</strong> mientras mantengas la cuenta activa o hasta que solicites su supresión.</li>
              <li><strong>Puntuaciones:</strong> mientras exista el ranking o hasta que solicites su supresión.</li>
            </ul>
          </Section>

          <Section n={6} title="Destinatarios y encargados del tratamiento">
            <p>Los datos se almacenan y procesan con los siguientes proveedores, que actúan como encargados del tratamiento:</p>
            <ul>
              <li><strong>Cloudflare, Inc.</strong> — Workers y base de datos D1 (analítica de visitas).</li>
              <li><strong>Supabase, Inc.</strong> — autenticación y base de datos (cuentas y puntuaciones).</li>
              <li><strong>Vercel Inc.</strong> — alojamiento de la aplicación (recibe la IP y los datos técnicos de cada petición).</li>
            </ul>
            <p>
              Además, tu navegador se conecta directamente con <strong>Google Fonts</strong> (tipografías) y con <strong>CARTO</strong> o
              <strong> Esri</strong> (mapa base), que reciben tu IP y la zona del mapa solicitada para servir esos recursos.
            </p>
            <p>No se ceden datos a otros terceros, salvo obligación legal.</p>
          </Section>

          <Section n={7} title="Transferencias internacionales">
            <p>
              Estos proveedores cuentan con servidores en Estados Unidos y en otros países. Las transferencias se realizan con las
              garantías previstas en el RGPD (Cláusulas Contractuales Tipo de la Comisión Europea, decisión de adecuación cuando el
              proveedor esté adherido al Marco de Privacidad de Datos UE-EE. UU., y demás medidas complementarias).
            </p>
          </Section>

          <Section n={8} title="Derechos de los interesados">
            <p>Puedes ejercer en cualquier momento los siguientes derechos:</p>
            <ul>
              <li>Acceso</li>
              <li>Rectificación</li>
              <li>Supresión («derecho al olvido»), incluida la eliminación de tu cuenta y de tus puntuaciones</li>
              <li>Limitación del tratamiento</li>
              <li>Oposición</li>
              <li>Portabilidad</li>
            </ul>
            <p>
              Para ejercerlos, envía un correo a <a href={`mailto:${EMAIL}`}>{EMAIL}</a> indicando el derecho que deseas ejercer y
              aportando la información necesaria para localizar tus datos (por ejemplo, el correo de tu cuenta, la dirección IP o el
              periodo aproximado de la visita).
            </p>
            <p>
              También tienes derecho a presentar una reclamación ante la Agencia Española de Protección de Datos (
              <a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">www.aepd.es</a>).
            </p>
          </Section>

          <Section n={9} title="Cookies y almacenamiento local">
            <p>Este sitio utiliza únicamente almacenamiento técnico propio, necesario para su funcionamiento:</p>
            <div className="overflow-x-auto rounded-2xl border border-stone-200">
              <table className="w-full text-sm text-left">
                <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Nombre</th>
                    <th className="px-4 py-3">Finalidad</th>
                    <th className="px-4 py-3">Duración</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  <tr>
                    <td className="px-4 py-3 font-mono text-xs">cookie_consent</td>
                    <td className="px-4 py-3">Recuerda que has visto el aviso de cookies.</td>
                    <td className="px-4 py-3 whitespace-nowrap">365 días</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-mono text-xs">games_AAAA-MM-DD</td>
                    <td className="px-4 py-3">Cuenta las partidas del día para aplicar el límite a usuarios sin cuenta.</td>
                    <td className="px-4 py-3 whitespace-nowrap">1 día</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-mono text-xs">sb-…-auth-token</td>
                    <td className="px-4 py-3">Mantiene tu sesión si has iniciado sesión (almacenamiento local del navegador).</td>
                    <td className="px-4 py-3 whitespace-nowrap">Hasta cerrar sesión</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              El script de seguimiento propio se carga desde el dominio del panel de analítica. No instala cookies de terceros ni
              realiza seguimiento publicitario.
            </p>
            <p>
              Si el navegador tiene activado el bloqueo de scripts o se utiliza una extensión de privacidad, el seguimiento puede
              no ejecutarse. Puedes borrar las cookies y el almacenamiento local desde los ajustes de tu navegador.
            </p>
          </Section>

          <Section n={10} title="Seguridad">
            <p>
              Se aplican medidas técnicas y organizativas adecuadas para proteger los datos contra el acceso no autorizado, la
              pérdida o la alteración, entre ellas: comunicaciones cifradas (HTTPS), cabeceras de seguridad y política de seguridad
              de contenidos, reglas de acceso a nivel de fila en la base de datos, ranking público alimentado desde una vista que no
              contiene correos ni IP, y en la analítica el uso de API keys de alta entropía, sentencias preparadas y rate limiting.
            </p>
          </Section>

          <Section n={11} title="Cambios en la política">
            <p>
              Nos reservamos el derecho a modificar esta Política de Privacidad para adaptarla a cambios legislativos o de
              funcionamiento. La versión actualizada se publicará en esta misma página con la fecha de la última revisión.
            </p>
          </Section>

          <p className="text-center text-sm text-stone-400 pt-4">
            <Link to="/acerca-de" className="underline hover:text-stone-700">Acerca de</Link>
            {' · '}
            <Link to="/" className="underline hover:text-stone-700">Volver al juego</Link>
          </p>
        </div>
      </div>
    </PageShell>
  );
}
