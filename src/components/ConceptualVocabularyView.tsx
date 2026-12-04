import { useState } from 'react';
import {
  COMPARATIVA_PIEZAS_MAYORES,
  CONFIG_EVENTOS_EDITOR,
  CONTEXTO_POR_EVENTO,
  PILARES_CONCEPTUALES,
  SPECS_EFECTOS_EDITOR,
  type FamiliaEfectoEditor,
} from '../engine/vocabulary';

const FAMILIAS_EFECTO: ReadonlyArray<{
  id: FamiliaEfectoEditor | 'todas';
  label: string;
}> = [
  { id: 'todas', label: 'Todas las familias' },
  { id: 'recurso', label: 'Economía y recursos' },
  { id: 'combate', label: 'Daño, blindaje y destrucción' },
  { id: 'transformacion', label: 'Transformación' },
  { id: 'estado_etiqueta', label: 'Etiquetas, módulos y contadores' },
  { id: 'movimiento', label: 'Movimiento' },
  { id: 'neblina', label: 'Neblina y revelación' },
  { id: 'impacto', label: 'Impacto y explosión' },
  { id: 'tablero_especial', label: 'Espíritu, almacén, ilusiones y condenas' },
];

export function ConceptualVocabularyView({
  onAbrirEditor,
}: {
  onAbrirEditor: () => void;
}) {
  const [pilarActivoId, setPilarActivoId] = useState<string>(
    PILARES_CONCEPTUALES[0].id
  );
  const [familiaEfecto, setFamiliaEfecto] = useState<
    FamiliaEfectoEditor | 'todas'
  >('todas');
  const [filtroEstadoEvento, setFiltroEstadoEvento] = useState<
    'todos' | 'activo' | 'reservado'
  >('todos');

  const pilarActivo =
    PILARES_CONCEPTUALES.find((p) => p.id === pilarActivoId) ??
    PILARES_CONCEPTUALES[0];

  const eventosFiltrados = CONFIG_EVENTOS_EDITOR.filter(
    (e) => filtroEstadoEvento === 'todos' || e.estado === filtroEstadoEvento
  );

  const efectosFiltrados = SPECS_EFECTOS_EDITOR.filter(
    (ef) => familiaEfecto === 'todas' || ef.familia === familiaEfecto
  );

  return (
    <div className="space-y-8">
      {/* Sección 1: Cómo se lee una regla conceptualmente */}
      <section
        aria-label="Gramática conceptual de una regla"
        className="bg-white border border-slate-200 rounded-xl p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="max-w-3xl">
            <h2 className="text-lg font-semibold text-slate-900">
              Gramática Conceptual del Motor
            </h2>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              En Ositos de Goma ningún osito tiene código imperativo propio:
              cada comportamiento es una oración declarativa compuesta por cinco
              bloques independientes que el motor ensambla y resuelve en un único
              orden determinista.
            </p>
          </div>
          <button
            type="button"
            onClick={onAbrirEditor}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Simular en editor visual
          </button>
        </div>

        {/* Cadena de lectura de la gramática */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 pt-5">
          {PILARES_CONCEPTUALES.map((pilar) => {
            const activo = pilar.id === pilarActivo.id;
            return (
              <button
                key={pilar.id}
                type="button"
                onClick={() => setPilarActivoId(pilar.id)}
                aria-pressed={activo}
                className={`text-left p-4 rounded-xl border transition-colors ${
                  activo
                    ? 'bg-blue-50/80 border-blue-300'
                    : 'bg-slate-50 border-slate-200 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-500">
                  <span>{pilar.orden}</span>
                  <span>{activo ? 'Seleccionado' : ''}</span>
                </div>
                <div
                  className={`text-sm font-semibold mt-1.5 ${
                    activo ? 'text-blue-800' : 'text-slate-900'
                  }`}
                >
                  {pilar.titulo}
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  {pilar.preguntaClave}
                </p>
              </button>
            );
          })}
        </div>

        {/* Detalle del pilar seleccionado */}
        <div className="mt-5 pt-5 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-2">
            <div className="text-xs font-mono text-blue-700 font-semibold">
              Pilar {pilarActivo.orden} · {pilarActivo.preguntaClave}
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              {pilarActivo.titulo}
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              {pilarActivo.definicion}
            </p>
            <p className="text-xs text-slate-600 pt-1">
              <strong className="font-semibold text-slate-800">
                Principio clave:
              </strong>{' '}
              {pilarActivo.reglaMental}
            </p>
          </div>
          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="text-xs font-semibold text-slate-800 mb-2">
              Piezas que pertenecen a este bloque
            </div>
            <ul className="space-y-1.5">
              {pilarActivo.piezas.map((pieza) => (
                <li
                  key={pieza}
                  className="text-xs font-mono text-slate-700 flex items-center gap-2"
                >
                  <span className="text-slate-400" aria-hidden="true">
                    ·
                  </span>
                  <span>{pieza}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Sección 2: Regla reactiva vs Acción activa vs Modificador */}
      <section
        aria-label="Diferencia entre regla, acción activa y modificador"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Las cuatro formas de comportamiento (6.1 y 6.6)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Distinción arquitectónica entre reaccionar a un evento, ejecutar una
            acción voluntaria, interceptar un paso de resolución y proyectar un aura continua.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-5 font-medium">Pieza</th>
                <th className="py-2.5 px-4 font-medium">Quién la dispara</th>
                <th className="py-2.5 px-4 font-medium">Estructura</th>
                <th className="py-2.5 px-4 font-medium">Cuándo actúa</th>
                <th className="py-2.5 px-4 font-medium">¿Anida eventos?</th>
                <th className="py-2.5 px-5 font-medium">Ejemplo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {COMPARATIVA_PIEZAS_MAYORES.map((row) => (
                <tr key={row.tipo} className="align-top">
                  <td className="py-3 px-5 font-semibold text-slate-900 whitespace-nowrap">
                    {row.tipo}
                  </td>
                  <td className="py-3 px-4 text-slate-700">{row.iniciador}</td>
                  <td className="py-3 px-4 font-mono text-blue-700 whitespace-nowrap">
                    {row.campoClave}
                  </td>
                  <td className="py-3 px-4 text-slate-700">{row.cuandoActua}</td>
                  <td className="py-3 px-4 text-slate-700">
                    {row.puedeAnidarEventos}
                  </td>
                  <td className="py-3 px-5 text-slate-600">{row.ejemplo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sección 3: Mapa conceptual de Eventos y Efectos */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          aria-label="Mapa conceptual de eventos"
          className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Mapa de Eventos (6.2)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Todos los eventos del ciclo de juego están activos con contexto
                tipado validable.
              </p>
            </div>
            <span className="text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
              {CONFIG_EVENTOS_EDITOR.length} eventos activos
            </span>
          </div>
          <ul className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
            {eventosFiltrados.map((ev) => {
              const camposCtx = CONTEXTO_POR_EVENTO[ev.evento] ?? [];
              return (
                <li key={ev.evento} className="px-5 py-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {ev.etiqueta}
                      </span>
                      <span className="text-xs font-mono text-slate-500">
                        {ev.evento}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-medium shrink-0 ${
                        ev.estado === 'reservado'
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {ev.estado === 'reservado' ? 'Reservado' : 'Activo'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 mt-1">{ev.momento}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1.5">
                    <span>
                      {ev.admiteSujeto
                        ? `Sujeto: ${ev.sujetosPermitidos.join(', ')}`
                        : ev.usaFiltroDeTurno
                        ? 'Filtro: de (propio, rival, cualquiera)'
                        : 'Sin sujeto'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.ejemploUso}</span>
                  </div>
                  {camposCtx.length > 0 && (
                    <div className="text-[11px] text-slate-500 mt-1.5">
                      Contexto tipado:{' '}
                      <span className="font-mono text-slate-700">
                        {camposCtx
                          .map((c) => `${c.ruta} (${c.tipo})`)
                          .join(' · ')}
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section
          aria-label="Mapa conceptual de efectos"
          className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Familias de Efectos (6.5 y 6.7)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Cada familia expone únicamente los parámetros que necesita su
                operación.
              </p>
            </div>
            <select
              aria-label="Filtrar efectos por familia"
              value={familiaEfecto}
              onChange={(e) =>
                setFamiliaEfecto(e.target.value as FamiliaEfectoEditor | 'todas')
              }
              className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            >
              {FAMILIAS_EFECTO.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <ul className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
            {efectosFiltrados.map((ef) => (
              <li key={ef.tipo} className="px-5 py-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-mono font-semibold text-slate-900">
                    {ef.tipo}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      ef.estado === 'reservado'
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {ef.estado === 'reservado' ? 'Reservado' : 'Activo'}
                  </span>
                </div>
                <p className="text-xs text-slate-700 mt-1">{ef.resumen}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1.5">
                  <span>Precondición: {ef.precondicion}</span>
                  {ef.parametrosRelevantes.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">
                        Campos: {ef.parametrosRelevantes.join(', ')}
                      </span>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
