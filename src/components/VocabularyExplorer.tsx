import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  CATALOGO_VOCABULARIO,
  type CategoriaPiezaVocabulario,
  type FichaPiezaVocabulario,
} from '../engine/vocabulary';

const CATEGORIAS: ReadonlyArray<{
  id: CategoriaPiezaVocabulario | 'todas';
  etiqueta: string;
}> = [
  { id: 'todas', etiqueta: 'Todas' },
  { id: 'anatomia', etiqueta: 'Anatomía (6.1)' },
  { id: 'evento', etiqueta: 'Eventos (6.2)' },
  { id: 'selector', etiqueta: 'Selectores (6.3)' },
  { id: 'forma_area', etiqueta: 'Áreas (6.3)' },
  { id: 'expresion', etiqueta: 'Expresiones (6.4)' },
  { id: 'efecto', etiqueta: 'Efectos (6.5)' },
  { id: 'modificador', etiqueta: 'Modificadores (6.6)' },
  { id: 'neblina_rey', etiqueta: 'Neblina y Rey (6.7)' },
];

type FiltroEstado = 'todos' | 'activo' | 'reservado';

export function VocabularyExplorer() {
  const [categoria, setCategoria] = useState<CategoriaPiezaVocabulario | 'todas'>('todas');
  const [estado, setEstado] = useState<FiltroEstado>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [seleccionadaId, setSeleccionadaId] = useState<string>(
    CATALOGO_VOCABULARIO[0].id
  );

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return CATALOGO_VOCABULARIO.filter((item) => {
      if (categoria !== 'todas' && item.categoria !== categoria) return false;
      if (estado !== 'todos' && item.estado !== estado) return false;
      if (!q) return true;
      return (
        item.nombre.toLowerCase().includes(q) ||
        item.semantica.toLowerCase().includes(q) ||
        item.capasSpec.toLowerCase().includes(q) ||
        item.ejemploJSON.toLowerCase().includes(q)
      );
    });
  }, [categoria, estado, busqueda]);

  const piezaActiva: FichaPiezaVocabulario | undefined = useMemo(() => {
    return (
      filtradas.find((p) => p.id === seleccionadaId) ??
      filtradas[0] ??
      CATALOGO_VOCABULARIO.find((p) => p.id === seleccionadaId)
    );
  }, [filtradas, seleccionadaId]);

  const conteosPorCategoria = useMemo(() => {
    const mapa = new Map<string, number>();
    mapa.set('todas', CATALOGO_VOCABULARIO.length);
    for (const p of CATALOGO_VOCABULARIO) {
      mapa.set(p.categoria, (mapa.get(p.categoria) ?? 0) + 1);
    }
    return mapa;
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Columna izquierda: categorías y filtros */}
      <aside
        aria-label="Categorías del vocabulario"
        className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4"
      >
        <div className="mb-4">
          <label
            htmlFor="vocab-search"
            className="block text-xs font-medium text-slate-600 mb-1.5"
          >
            Buscar en el vocabulario
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              id="vocab-search"
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Ej. ANULAR_IMPACTO, 7.5..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>

        <div className="mb-4">
          <span className="block text-xs font-medium text-slate-600 mb-1.5">
            Estado de implementación
          </span>
          <div
            role="group"
            aria-label="Filtrar por estado"
            className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'activo', label: 'Activos' },
                { id: 'reservado', label: 'Reservados' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setEstado(opt.id)}
                className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  estado === opt.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <nav aria-label="Secciones del Capítulo 6">
          <span className="block text-xs font-medium text-slate-600 mb-1.5">
            Categorías
          </span>
          <ul className="space-y-0.5">
            {CATEGORIAS.map((cat) => {
              const activa = categoria === cat.id;
              const total = conteosPorCategoria.get(cat.id) ?? 0;
              return (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => setCategoria(cat.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors text-left ${
                      activa
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    <span className="truncate">{cat.etiqueta}</span>
                    <span className="text-xs font-mono tabular-nums text-slate-500 ml-2 shrink-0">
                      {total}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      {/* Columna central: índice de piezas filtradas */}
      <section
        aria-label="Lista de piezas del vocabulario"
        className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Piezas definidas
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {filtradas.length} resultados
          </span>
        </div>

        {filtradas.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-sm text-slate-600 mb-3">
              Ninguna pieza coincide con los filtros actuales.
            </p>
            <button
              type="button"
              onClick={() => {
                setBusqueda('');
                setCategoria('todas');
                setEstado('todos');
              }}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              Restablecer filtros
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
            {filtradas.map((pieza) => {
              const isSelected = piezaActiva?.id === pieza.id;
              return (
                <li key={pieza.id}>
                  <button
                    type="button"
                    onClick={() => setSeleccionadaId(pieza.id)}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`w-full text-left px-4 py-3 transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-sm font-mono font-semibold truncate ${
                          isSelected ? 'text-blue-700' : 'text-slate-900'
                        }`}
                      >
                        {pieza.nombre}
                      </span>
                      <span className="text-xs text-slate-500 font-mono tabular-nums shrink-0">
                        {pieza.capasSpec}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                      {pieza.semantica}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-500">
                      <span>
                        {CATEGORIAS.find((c) => c.id === pieza.categoria)?.etiqueta ??
                          pieza.categoria}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          pieza.estado === 'reservado'
                            ? 'text-amber-700 font-medium'
                            : 'text-emerald-700 font-medium'
                        }
                      >
                        {pieza.estado === 'reservado' ? 'Reservado' : 'Activo'}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Columna derecha: ficha técnica completa (Contrato 11.3) */}
      <section
        aria-label="Especificación de pieza"
        className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6"
      >
        {piezaActiva ? (
          <div className="space-y-6">
            <header className="pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                <span>
                  {CATEGORIAS.find((c) => c.id === piezaActiva.categoria)
                    ?.etiqueta ?? piezaActiva.categoria}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Sección {piezaActiva.capasSpec}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    piezaActiva.estado === 'reservado'
                      ? 'text-amber-700 font-medium'
                      : 'text-emerald-700 font-medium'
                  }
                >
                  {piezaActiva.estado === 'reservado'
                    ? 'Reservado (semántica fijada)'
                    : 'Activo en catálogo'}
                </span>
              </div>
              <h2 className="text-xl font-semibold text-slate-900 font-mono break-words">
                {piezaActiva.nombre}
              </h2>
              <p className="text-sm text-slate-700 mt-2 leading-relaxed">
                {piezaActiva.semantica}
              </p>
            </header>

            {piezaActiva.parametros.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-slate-900 mb-2">
                  Parámetros y tipos
                </h3>
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3 font-medium">Campo</th>
                        <th className="py-2 px-3 font-medium">Tipo</th>
                        <th className="py-2 px-3 font-medium">Defecto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {piezaActiva.parametros.map((param) => (
                        <tr key={param.nombre}>
                          <td className="py-2 px-3 align-top">
                            <div className="font-mono font-medium text-slate-900">
                              {param.nombre}
                            </div>
                            <div className="text-slate-600 mt-0.5">
                              {param.descripcion}
                            </div>
                          </td>
                          <td className="py-2 px-3 align-top font-mono text-slate-700">
                            {param.tipo}
                          </td>
                          <td className="py-2 px-3 align-top font-mono text-slate-600">
                            {param.requerido
                              ? 'requerido'
                              : param.porDefecto ?? 'opcional'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <dl className="grid grid-cols-1 gap-3 text-sm border-t border-slate-200 pt-4">
              {piezaActiva.precondicion && (
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Precondición
                  </dt>
                  <dd className="text-slate-900 mt-0.5">
                    {piezaActiva.precondicion}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Paso exacto de resolución
                </dt>
                <dd className="text-slate-900 mt-0.5">
                  {piezaActiva.pasoExacto}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Orden y determinismo
                </dt>
                <dd className="text-slate-900 mt-0.5">
                  {piezaActiva.determinismo}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Información y visibilidad
                </dt>
                <dd className="text-slate-900 mt-0.5">
                  {piezaActiva.visibilidad}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Interacciones
                </dt>
                <dd className="text-slate-900 mt-0.5">
                  {piezaActiva.interacciones}
                </dd>
              </div>
              {piezaActiva.clavesConfig && piezaActiva.clavesConfig.length > 0 && (
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Claves de configuración asociadas
                  </dt>
                  <dd className="text-slate-900 mt-0.5 font-mono text-xs">
                    {piezaActiva.clavesConfig.join(' · ')}
                  </dd>
                </div>
              )}
            </dl>

            <div className="border-t border-slate-200 pt-4">
              <h3 className="text-xs font-semibold text-slate-900 mb-2">
                Representación JSON normativa
              </h3>
              <pre className="p-3 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto leading-relaxed">
                {(() => {
                  try {
                    return JSON.stringify(
                      JSON.parse(piezaActiva.ejemploJSON),
                      null,
                      2
                    );
                  } catch {
                    return piezaActiva.ejemploJSON;
                  }
                })()}
              </pre>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
