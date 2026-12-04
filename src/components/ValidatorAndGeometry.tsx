import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  CONFIGURACION_POR_DEFECTO,
  FORMAS_AREA,
  PAQUETE_RUEDA,
  calcularArea,
  calcularBorde,
  calcularCasillasJugables,
  calcularEspejo,
  exportarDocumentoHTMLAutocontenido,
  exportarModuloJSSinDependencias,
  exportarPaqueteJSON,
  formatearCoordenada,
  importarPaqueteJSON,
  parsearExpresion,
  parsearSelector,
  validarPaquete,
  type FormaArea,
  type PaqueteDatos,
} from '../engine/vocabulary';

type PresetId =
  | 'rueda_valido'
  | 'error_evento'
  | 'error_bucle'
  | 'error_receta_ambigua';

const PRESETS: Record<PresetId, { label: string; json: string }> = {
  rueda_valido: {
    label: 'Paquete rueda válido',
    json: JSON.stringify(PAQUETE_RUEDA, null, 2),
  },
  error_evento: {
    label: 'Error 11.4 · Evento y referencia desconocida',
    json: JSON.stringify(
      {
        ...PAQUETE_RUEDA,
        ositos: [
          ...PAQUETE_RUEDA.ositos,
          {
            id: 'osito_invalido',
            composicion: [3, 0, 0],
            vida: 1,
            usa: ['modulo_fantasma'],
            reglas: [
              {
                evento: 'EVENTO_INEXISTENTE',
                efectos: [{ tipo: 'GENERAR', recurso: 'cristal', cantidad: 1 }],
              },
            ],
          },
        ],
      },
      null,
      2
    ),
  },
  error_bucle: {
    label: 'Error 11.4 · Bucle IMPACTAR sin límite',
    json: JSON.stringify(
      {
        ...PAQUETE_RUEDA,
        ositos: [
          ...PAQUETE_RUEDA.ositos,
          {
            id: 'espejo_infinito',
            composicion: [3, 1, 0],
            vida: 2,
            reglas: [
              {
                evento: 'AL_SER_ATACADO',
                efectos: [
                  {
                    tipo: 'IMPACTAR',
                    origen: 'self',
                    casilla: 'elegido(propio, tablero(rival))',
                    explosivo: false,
                  },
                ],
              },
            ],
          },
        ],
      },
      null,
      2
    ),
  },
  error_receta_ambigua: {
    label: 'Error 11.4 · Composición duplicada / receta ambigua',
    json: JSON.stringify(
      {
        ...PAQUETE_RUEDA,
        ositos: [
          ...PAQUETE_RUEDA.ositos,
          {
            id: 'naranja_duplicado',
            composicion: [1, 1, 0],
            vida: 2,
            coste_fusion: 2,
          },
        ],
      },
      null,
      2
    ),
  },
};

export function ValidatorAndGeometry() {
  const [preset, setPreset] = useState<PresetId>('rueda_valido');
  const [jsonTexto, setJsonTexto] = useState<string>(PRESETS.rueda_valido.json);
  const [avisoExport, setAvisoExport] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const descargar = (texto: string, nombre: string, tipo: string) => {
    const blob = new Blob([texto], { type: tipo });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const manejarImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const txt = await f.text();
      const { paquete } = importarPaqueteJSON(txt);
      setJsonTexto(JSON.stringify(paquete, null, 2));
      setAvisoExport(`Archivo «${f.name}» cargado para validar.`);
    } catch (err) {
      setAvisoExport(
        err instanceof Error ? err.message : 'No se pudo importar el JSON.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const [dslModo, setDslModo] = useState<'selector' | 'expresion'>('selector');
  const [dslInput, setDslInput] = useState<string>(
    'aleatorio(2, ocupadas(diagonales(self)))'
  );

  // Estado del probador geométrico de áreas (6.3)
  const [tableroModo, setTableroModo] = useState<'6x6' | '5x5_mascara'>('6x6');
  const [geoModo, setGeoModo] = useState<'area' | 'borde' | 'espejo'>('area');
  const [forma, setForma] = useState<FormaArea>('cuadro_sin_esquinas');
  const [radio, setRadio] = useState<number>(1);
  const [centro, setCentro] = useState<boolean>(false);
  const [origen, setOrigen] = useState<string>('C3');

  const resultadoPaquete = useMemo(() => {
    try {
      const parsed = JSON.parse(jsonTexto) as PaqueteDatos;
      return {
        parseError: null as string | null,
        validacion: validarPaquete(parsed, CONFIGURACION_POR_DEFECTO),
      };
    } catch (err) {
      return {
        parseError:
          err instanceof Error ? err.message : 'JSON sintácticamente inválido.',
        validacion: null,
      };
    }
  }, [jsonTexto]);

  const resultadoDsl = useMemo(() => {
    return dslModo === 'selector'
      ? parsearSelector(dslInput)
      : parsearExpresion(dslInput);
  }, [dslModo, dslInput]);

  const geometria = useMemo(() => {
    if (tableroModo === '5x5_mascara') {
      return {
        ancho: 5,
        alto: 5,
        mascara: ['.###.', '#####', '#####', '#####', '.###.'],
      };
    }
    return { ancho: 6, alto: 6, mascara: null };
  }, [tableroModo]);

  const jugablesSet = useMemo(
    () => new Set(calcularCasillasJugables(geometria)),
    [geometria]
  );

  const areaSeleccionada = useMemo(() => {
    if (geoModo === 'borde') {
      return calcularBorde(geometria);
    }
    if (geoModo === 'espejo') {
      return calcularEspejo([origen], geometria);
    }
    return calcularArea(origen, forma, radio, centro, geometria);
  }, [geoModo, origen, forma, radio, centro, geometria]);

  const areaSet = useMemo(() => new Set(areaSeleccionada), [areaSeleccionada]);

  const manejarPreset = (id: PresetId) => {
    setPreset(id);
    setJsonTexto(PRESETS[id].json);
  };

  return (
    <div className="space-y-6">
      {/* Bloque 1: Validador DSL individual (Selectores y Expresiones) */}
      <section
        aria-label="Probador sintáctico DSL"
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Parser DSL de Selectores y Expresiones (6.3 · 6.4)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Convierte cadenas declarativas en un AST tipado y verifica sus
              operadores y parámetros.
            </p>
          </div>
          <div
            role="group"
            aria-label="Modo de parser DSL"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              onClick={() => {
                setDslModo('selector');
                setDslInput('aleatorio(2, ocupadas(diagonales(self)))');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                dslModo === 'selector'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Selector
            </button>
            <button
              type="button"
              onClick={() => {
                setDslModo('expresion');
                setDslInput(
                  'objetivo.blindaje > 0 y origen en config.blindaje.absorbe'
                );
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                dslModo === 'expresion'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Expresión / Condición
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="dsl-input"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Entrada DSL ({dslModo})
            </label>
            <input
              id="dsl-input"
              type="text"
              value={dslInput}
              onChange={(e) => setDslInput(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {(dslModo === 'selector'
                ? [
                    'ocupadas(adyacentes(self))',
                    'espejo(adyacentes(self))',
                    'borde(tablero(propio))',
                    'minimo_por(ocupadas(adyacentes(self)), vida, 1)',
                    'maximo_por(filtrar(ocupadas(tablero(rival)), blindaje, >=, 1), blindaje, 1)',
                    'area(casilla_impactada, cuadro_sin_esquinas, 2, false)',
                    'nubladas(tablero(rival))',
                  ]
                : [
                    'self.blindaje < 2',
                    'cruza_umbral(vida, 3)',
                    "self.estado('potenciado')",
                    'casilla.tiene_neblina',
                    'div(turno.cristales_generados, 2)',
                    'mod(turno.numero, 2) == 0',
                    'contar(ocupadas(adyacentes(self)))',
                  ]
              ).map((ej) => (
                <button
                  key={ej}
                  type="button"
                  onClick={() => setDslInput(ej)}
                  className="px-2.5 py-1 text-xs font-mono text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                >
                  {ej}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-slate-700">
                Resultado del parser
              </span>
              <span
                className={`text-xs font-medium ${
                  resultadoDsl.ok ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {resultadoDsl.ok ? 'AST válido' : 'Error sintáctico'}
              </span>
            </div>
            <pre className="p-3 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto max-h-64">
              {JSON.stringify(resultadoDsl, null, 2)}
            </pre>
          </div>
        </div>
      </section>

      {/* Bloque 2: Validador estático 11.4 y Geometría de áreas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Validador de paquete JSON */}
        <section
          aria-label="Validador de paquete 11.4"
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Validador de Paquete al Cargar (11.4)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Comprueba esquema, referencias, composiciones, recetas ambiguas y
                bucles sin límite.
              </p>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="preset-paquete"
                className="text-xs font-medium text-slate-700"
              >
                Caso de prueba para validar
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  ref={importRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={manejarImportJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => importRef.current?.click()}
                  className="px-2.5 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md"
                >
                  Importar .JSON
                </button>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      const { paquete } = importarPaqueteJSON(jsonTexto);
                      descargar(
                        exportarPaqueteJSON(paquete, CONFIGURACION_POR_DEFECTO),
                        `${paquete.paquete || 'paquete'}.json`,
                        'application/json'
                      );
                      setAvisoExport('JSON descargado.');
                    } catch {
                      setAvisoExport('Corrige la sintaxis JSON antes de exportar.');
                    }
                  }}
                  className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md"
                >
                  .JSON
                </button>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      const { paquete } = importarPaqueteJSON(jsonTexto);
                      descargar(
                        exportarModuloJSSinDependencias(
                          paquete,
                          CONFIGURACION_POR_DEFECTO
                        ),
                        `${paquete.paquete || 'paquete'}.mjs`,
                        'text/javascript'
                      );
                      setAvisoExport('Módulo .mjs sin dependencias descargado.');
                    } catch {
                      setAvisoExport('Corrige la sintaxis JSON antes de exportar.');
                    }
                  }}
                  className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md"
                >
                  .MJS
                </button>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      const { paquete } = importarPaqueteJSON(jsonTexto);
                      descargar(
                        exportarDocumentoHTMLAutocontenido(
                          paquete,
                          CONFIGURACION_POR_DEFECTO
                        ),
                        `${paquete.paquete || 'paquete'}_offline.html`,
                        'text/html'
                      );
                      setAvisoExport('Visor .html autocontenido descargado.');
                    } catch {
                      setAvisoExport('Corrige la sintaxis JSON antes de exportar.');
                    }
                  }}
                  className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md"
                >
                  .HTML offline
                </button>
              </div>
            </div>
            {avisoExport && (
              <p className="text-[11px] text-slate-600 mb-1.5">{avisoExport}</p>
            )}
            <select
              id="preset-paquete"
              value={preset}
              onChange={(e) => manejarPreset(e.target.value as PresetId)}
              className="w-full px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              {(Object.keys(PRESETS) as PresetId[]).map((id) => (
                <option key={id} value={id}>
                  {PRESETS[id].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="paquete-json-editor"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              JSON del paquete de datos
            </label>
            <textarea
              id="paquete-json-editor"
              value={jsonTexto}
              onChange={(e) => setJsonTexto(e.target.value)}
              rows={12}
              spellCheck={false}
              className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div
            aria-live="polite"
            className="border border-slate-200 rounded-lg p-4 bg-slate-50"
          >
            {resultadoPaquete.parseError ? (
              <div className="text-xs text-red-700">
                <strong className="font-semibold">Error JSON:</strong>{' '}
                {resultadoPaquete.parseError}
              </div>
            ) : resultadoPaquete.validacion?.valido ? (
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-700">
                  Paquete válido · 0 errores detectados
                </span>
                <span className="font-mono tabular-nums text-slate-600">
                  {resultadoPaquete.validacion.recetasDerivadas.length} recetas
                  derivadas
                </span>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-red-700">
                  Paquete rechazado (
                  {resultadoPaquete.validacion?.diagnosticos.length ?? 0}{' '}
                  errores)
                </div>
                <ul className="space-y-1.5">
                  {resultadoPaquete.validacion?.diagnosticos.map((d, idx) => (
                    <li
                      key={`${d.codigo}-${idx}`}
                      className="text-xs bg-white border border-red-200 rounded-md p-2.5"
                    >
                      <div className="flex items-center gap-2 font-mono text-red-700 font-semibold">
                        <span>{d.codigo}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-500 font-normal">
                          {d.ruta}
                        </span>
                      </div>
                      <p className="text-slate-700 mt-1">{d.mensaje}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* Geometría interactiva de áreas y máscaras */}
        <section
          aria-label="Probador geométrico de áreas"
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Geometría de Áreas, Bordes y Espejo (6.3)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Pulsa cualquier casilla jugable para comprobar áreas radiales,
                bordes por máscara o la coordenada espejo.
              </p>
            </div>
            <div
              role="group"
              aria-label="Modo de proyección geométrica"
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              {(
                [
                  { id: 'area', label: 'Área' },
                  { id: 'borde', label: 'Borde' },
                  { id: 'espejo', label: 'Espejo' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={geoModo === m.id}
                  onClick={() => setGeoModo(m.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    geoModo === m.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="geo-tablero"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Tablero
              </label>
              <select
                id="geo-tablero"
                value={tableroModo}
                onChange={(e) => {
                  const next = e.target.value as '6x6' | '5x5_mascara';
                  setTableroModo(next);
                  setOrigen('C3');
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              >
                <option value="6x6">6×6 completo</option>
                <option value="5x5_mascara">5×5 sin esquinas (T8)</option>
              </select>
            </div>

            {geoModo === 'area' ? (
              <>
                <div>
                  <label
                    htmlFor="geo-forma"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Forma
                  </label>
                  <select
                    id="geo-forma"
                    value={forma}
                    onChange={(e) => setForma(e.target.value as FormaArea)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  >
                    {FORMAS_AREA.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="geo-radio"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Radio ({radio})
                  </label>
                  <input
                    id="geo-radio"
                    type="range"
                    min={0}
                    max={3}
                    value={radio}
                    onChange={(e) => setRadio(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div className="flex items-end pb-1">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={centro}
                      onChange={(e) => setCentro(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Incluir centro
                  </label>
                </div>
              </>
            ) : (
              <div className="flex items-end pb-1 text-xs text-slate-600">
                {geoModo === 'borde'
                  ? 'Resalta el perímetro exterior y casillas contiguas a huecos.'
                  : `Reflejo en el tablero contrario desde ${origen}.`}
              </div>
            )}
          </div>

          {/* Cuadrícula del tablero */}
          <div className="flex flex-col items-center py-2">
            <div
              className="grid gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${geometria.ancho}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({ length: geometria.alto }).map((_, filaIdx) =>
                Array.from({ length: geometria.ancho }).map((__, colIdx) => {
                  const coord = formatearCoordenada(colIdx, filaIdx);
                  const jugable = jugablesSet.has(coord);
                  const esOrigen = coord === origen;
                  const enArea = areaSet.has(coord);

                  if (!jugable) {
                    return (
                      <div
                        key={coord}
                        aria-label={`${coord} hueco`}
                        title={`${coord} (hueco)`}
                        className="w-10 h-10 rounded-md bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-xs font-mono text-slate-400"
                      >
                        ·
                      </div>
                    );
                  }

                  return (
                    <button
                      key={coord}
                      type="button"
                      onClick={() => setOrigen(coord)}
                      aria-label={`Seleccionar casilla ${coord}`}
                      aria-pressed={esOrigen}
                      className={`w-10 h-10 rounded-md text-xs font-mono tabular-nums font-medium border transition-colors ${
                        esOrigen
                          ? 'bg-blue-700 text-white border-blue-800'
                          : enArea
                          ? 'bg-blue-100 text-blue-900 border-blue-300'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {coord}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-slate-700">
                {geoModo === 'borde'
                  ? `borde(${tableroModo})`
                  : geoModo === 'espejo'
                  ? `espejo(${origen})`
                  : `area(${origen}, ${forma}, ${radio}, ${String(centro)})`}
              </span>
              <span className="font-mono tabular-nums font-semibold text-blue-700">
                {areaSeleccionada.length} casillas
              </span>
            </div>
            <p className="font-mono text-slate-600 break-words">
              {areaSeleccionada.length > 0
                ? areaSeleccionada.join(', ')
                : '(conjunto vacío)'}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
