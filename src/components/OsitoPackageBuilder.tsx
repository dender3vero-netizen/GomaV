import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  CONFIGURACION_POR_DEFECTO,
  PAQUETE_RUEDA,
  exportarDocumentoHTMLAutocontenido,
  exportarModuloJSSinDependencias,
  exportarPaqueteJSON,
  importarPaqueteJSON,
  validarPaquete,
  type AccionActiva,
  type DefinicionOsito,
  type ModificadorResolucion,
  type ModoEditor,
  type PaqueteDatos,
  type Regla,
  type ReglaAura,
} from '../engine/vocabulary';

export const STORAGE_KEY_PAQUETE_CUSTOM = 'ositos_motor_paquete_custom_v1';

interface OsitoPackageBuilderProps {
  paqueteActivo: PaqueteDatos;
  onCambiarPaquete: (next: PaqueteDatos) => void;
  artefactoActual: Regla | AccionActiva | ModificadorResolucion | ReglaAura;
  modoActual: ModoEditor;
}

function descargarTextoArchivo(
  contenido: string,
  nombreArchivo: string,
  mime: string
) {
  const blob = new Blob([contenido], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function OsitoPackageBuilder({
  paqueteActivo,
  onCambiarPaquete,
  artefactoActual,
  modoActual,
}: OsitoPackageBuilderProps) {
  const [ositoSelId, setOsitoSelId] = useState<string>('custom_editor');
  const [draftId, setDraftId] = useState<string>('custom_editor');
  const [compR, setCompR] = useState<number>(2);
  const [compA, setCompA] = useState<number>(2);
  const [compB, setCompB] = useState<number>(1);
  const [vida, setVida] = useState<number>(3);
  const [danoExpr, setDanoExpr] = useState<string>('self.vida');
  const [coste, setCoste] = useState<string>('2');
  const [costeFusion, setCosteFusion] = useState<string>('3');
  const [etiquetasSel, setEtiquetasSel] = useState<string[]>(['inflamable']);
  const [nuevaEtiqueta, setNuevaEtiqueta] = useState<string>('');
  const [usaModulos, setUsaModulos] = useState<string[]>([]);
  const [esRey, setEsRey] = useState<boolean>(false);

  const [mensajeEstado, setMensajeEstado] = useState<string | null>(null);
  const [errorImport, setErrorImport] = useState<string | null>(null);
  const [mostrarPegarJson, setMostrarPegarJson] = useState<boolean>(false);
  const [jsonPegado, setJsonPegado] = useState<string>('');
  const [copiado, setCopiado] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validacionPaquete = useMemo(
    () => validarPaquete(paqueteActivo, CONFIGURACION_POR_DEFECTO),
    [paqueteActivo]
  );

  const cargarOsitoEnBorrador = (id: string) => {
    setOsitoSelId(id);
    if (id === '__nuevo__') {
      setDraftId(`osito_${paqueteActivo.ositos.length + 1}`);
      setCompR(2);
      setCompA(1);
      setCompB(1);
      setVida(3);
      setDanoExpr('1');
      setCoste('2');
      setCosteFusion('');
      setEtiquetasSel([]);
      setUsaModulos([]);
      setEsRey(false);
      return;
    }
    const found = paqueteActivo.ositos.find((o) => o.id === id);
    if (!found) return;
    setDraftId(found.id);
    setCompR(found.composicion?.[0] ?? 0);
    setCompA(found.composicion?.[1] ?? 0);
    setCompB(found.composicion?.[2] ?? 0);
    setVida(found.vida);
    setDanoExpr(found.dano !== undefined ? String(found.dano) : '');
    setCoste(found.coste !== undefined ? String(found.coste) : '');
    setCosteFusion(
      found.coste_fusion !== undefined ? String(found.coste_fusion) : ''
    );
    setEtiquetasSel(found.etiquetas ?? []);
    setUsaModulos(found.usa ?? []);
    setEsRey(Boolean(found.rey));
  };

  const construirOsitoDesdeBorrador = (
    existente?: DefinicionOsito
  ): DefinicionOsito => {
    const idLimpio = draftId.trim() || 'custom_editor';
    const etiquetas = Array.from(
      new Set(etiquetasSel.map((s) => s.trim()).filter(Boolean))
    );
    const danoTrim = danoExpr.trim();
    const danoParsed =
      danoTrim === ''
        ? undefined
        : /^\d+$/.test(danoTrim)
        ? Number(danoTrim)
        : danoTrim;

    return {
      ...(existente ?? {}),
      id: idLimpio,
      ...(esRey ? { rey: true } : { composicion: [compR, compA, compB] }),
      vida: Math.max(1, vida),
      ...(danoParsed !== undefined ? { dano: danoParsed } : {}),
      ...(coste.trim() !== '' && /^\d+$/.test(coste.trim())
        ? { coste: Number(coste.trim()) }
        : {}),
      ...(costeFusion.trim() !== '' && /^\d+$/.test(costeFusion.trim())
        ? { coste_fusion: Number(costeFusion.trim()) }
        : {}),
      ...(etiquetas.length > 0 ? { etiquetas } : {}),
      ...(usaModulos.length > 0 ? { usa: usaModulos } : {}),
    };
  };

  const guardarOsitoYAnadirArtefacto = (incluirArtefactoActual: boolean) => {
    const idLimpio = draftId.trim() || 'custom_editor';
    const idx = paqueteActivo.ositos.findIndex((o) => o.id === idLimpio);
    const existente = idx >= 0 ? paqueteActivo.ositos[idx] : undefined;
    const base = construirOsitoDesdeBorrador(existente);

    if (incluirArtefactoActual) {
      if (modoActual === 'regla') {
        base.reglas = [...(existente?.reglas ?? []), artefactoActual as Regla];
      } else if (modoActual === 'accion') {
        base.acciones = [
          ...(existente?.acciones ?? []),
          artefactoActual as AccionActiva,
        ];
      } else if (modoActual === 'aura') {
        base.auras = [
          ...(existente?.auras ?? []),
          artefactoActual as ReglaAura,
        ];
      } else {
        base.modificadores = [
          ...(existente?.modificadores ?? []),
          artefactoActual as ModificadorResolucion,
        ];
      }
    }

    const nuevosOsitos =
      idx >= 0
        ? paqueteActivo.ositos.map((o, i) => (i === idx ? base : o))
        : [...paqueteActivo.ositos, base];

    onCambiarPaquete({ ...paqueteActivo, ositos: nuevosOsitos });
    setOsitoSelId(idLimpio);
    setMensajeEstado(
      incluirArtefactoActual
        ? `Pieza agregada a «${idLimpio}» y guardada en el paquete.`
        : `Ficha de «${idLimpio}» guardada en el paquete.`
    );
  };

  const eliminarOsito = (id: string) => {
    const filtrados = paqueteActivo.ositos.filter((o) => o.id !== id);
    onCambiarPaquete({ ...paqueteActivo, ositos: filtrados });
    setMensajeEstado(`Osito «${id}» eliminado del paquete.`);
    if (ositoSelId === id) {
      setOsitoSelId('custom_editor');
      setDraftId('custom_editor');
    }
  };

  const toggleModulo = (modId: string) => {
    setUsaModulos((prev) =>
      prev.includes(modId) ? prev.filter((m) => m !== modId) : [...prev, modId]
    );
  };

  const manejarArchivoImportado = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      const { paquete } = importarPaqueteJSON(txt);
      onCambiarPaquete(paquete);
      setErrorImport(null);
      setMensajeEstado(`Paquete «${paquete.paquete}» importado desde ${file.name}.`);
    } catch (err) {
      setErrorImport(
        err instanceof Error ? err.message : 'No se pudo leer el archivo JSON.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const importarDesdeTexto = () => {
    try {
      const { paquete } = importarPaqueteJSON(jsonPegado);
      onCambiarPaquete(paquete);
      setErrorImport(null);
      setMostrarPegarJson(false);
      setJsonPegado('');
      setMensajeEstado(`Paquete «${paquete.paquete}» importado correctamente.`);
    } catch (err) {
      setErrorImport(
        err instanceof Error ? err.message : 'El texto pegado no es un JSON válido.'
      );
    }
  };

  const ositoActivoEnPaquete = paqueteActivo.ositos.find(
    (o) => o.id === draftId.trim()
  );

  const etiquetasDisponibles = useMemo(() => {
    const base = new Set<string>([
      'inflamable',
      'rojo',
      'amarillo',
      'azul',
      ...Object.keys(paqueteActivo.etiquetas ?? {}),
      ...etiquetasSel,
    ]);
    return Array.from(base);
  }, [paqueteActivo.etiquetas, etiquetasSel]);

  const toggleEtiqueta = (et: string) => {
    setEtiquetasSel((prev) =>
      prev.includes(et) ? prev.filter((x) => x !== et) : [...prev, et]
    );
  };

  const danoModoActual = useMemo(() => {
    const t = danoExpr.trim();
    if (t === '') return 'ninguno';
    if (/^\d+$/.test(t)) return 'fijo';
    if (
      t === 'self.vida' ||
      t === 'self.blindaje' ||
      t === 'piso(self.vida / 2)' ||
      t === 'self.dano + self.espiritu'
    ) {
      return t;
    }
    return 'fijo';
  }, [danoExpr]);

  return (
    <section
      aria-label="Compositor de osito completo y exportación sin dependencias"
      className="bg-white border border-slate-200 rounded-xl p-5 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Compositor de Osito y Paquete Autoexportable
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Ensambla la ficha completa de un osito, acumula sus reglas o acciones y
            exporta el paquete sin dependencias para usarlo sin internet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`text-xs font-medium ${
              validacionPaquete.valido ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {validacionPaquete.valido
              ? `Paquete válido · ${paqueteActivo.ositos.length} ositos · ${validacionPaquete.recetasDerivadas.length} recetas`
              : `${validacionPaquete.diagnosticos.length} error(es) en paquete`}
          </span>
        </div>
      </div>

      {/* Controles de ficha del osito */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="comp-osito-sel"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Editar osito del paquete o crear uno nuevo
              </label>
              <select
                id="comp-osito-sel"
                value={ositoSelId}
                onChange={(e) => cargarOsitoEnBorrador(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              >
                <option value="custom_editor">
                  Nuevo osito en borrador ({draftId})
                </option>
                <option value="__nuevo__">+ Crear nuevo osito limpio...</option>
                {paqueteActivo.ositos.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.id} ({o.composicion ? o.composicion.join('·') : 'Rey'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="comp-osito-id"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Identificador del osito (id)
              </label>
              <input
                id="comp-osito-id"
                type="text"
                value={draftId}
                onChange={(e) => setDraftId(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
            {!esRey && (
              <>
                <div>
                  <label
                    htmlFor="comp-r"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    Rojo [R]
                  </label>
                  <input
                    id="comp-r"
                    type="number"
                    min={0}
                    value={compR}
                    onChange={(e) => setCompR(Math.max(0, Number(e.target.value)))}
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label
                    htmlFor="comp-a"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    Amarillo [A]
                  </label>
                  <input
                    id="comp-a"
                    type="number"
                    min={0}
                    value={compA}
                    onChange={(e) => setCompA(Math.max(0, Number(e.target.value)))}
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label
                    htmlFor="comp-b"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    Azul [B]
                  </label>
                  <input
                    id="comp-b"
                    type="number"
                    min={0}
                    value={compB}
                    onChange={(e) => setCompB(Math.max(0, Number(e.target.value)))}
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="comp-vida"
                className="block text-[11px] font-medium text-slate-600 mb-1"
              >
                Vida base
              </label>
              <input
                id="comp-vida"
                type="number"
                min={1}
                value={vida}
                onChange={(e) => setVida(Math.max(1, Number(e.target.value)))}
                className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label
                htmlFor="comp-coste"
                className="block text-[11px] font-medium text-slate-600 mb-1"
              >
                Coste colocar
              </label>
              <select
                id="comp-coste"
                value={coste}
                onChange={(e) => setCoste(e.target.value)}
                className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="">Sin coste</option>
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <option key={n} value={String(n)}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="comp-fusion"
                className="block text-[11px] font-medium text-slate-600 mb-1"
              >
                Coste fusión
              </label>
              <select
                id="comp-fusion"
                value={costeFusion}
                onChange={(e) => setCosteFusion(e.target.value)}
                className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="">Sin fusión</option>
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <option key={n} value={String(n)}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="comp-dano"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Daño base (guiado o número)
              </label>
              <div className="flex items-center gap-2">
                <select
                  id="comp-dano"
                  value={danoModoActual}
                  onChange={(e) => {
                    const m = e.target.value;
                    if (m === 'ninguno') setDanoExpr('');
                    else if (m === 'fijo')
                      setDanoExpr(/^\d+$/.test(danoExpr.trim()) ? danoExpr : '1');
                    else setDanoExpr(m);
                  }}
                  className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                >
                  <option value="ninguno">Sin daño propio</option>
                  <option value="fijo">Valor numérico fijo</option>
                  <option value="self.vida">Igual a su vida (self.vida)</option>
                  <option value="self.blindaje">
                    Igual a su blindaje (self.blindaje)
                  </option>
                  <option value="piso(self.vida / 2)">
                    Mitad de su vida (piso)
                  </option>
                  <option value="self.dano + self.espiritu">
                    Daño + espíritu
                  </option>
                </select>
                {danoModoActual === 'fijo' && (
                  <input
                    aria-label="Valor numérico de daño base"
                    type="number"
                    min={0}
                    max={20}
                    value={/^\d+$/.test(danoExpr.trim()) ? Number(danoExpr) : 1}
                    onChange={(e) =>
                      setDanoExpr(String(Math.max(0, Number(e.target.value))))
                    }
                    className="w-20 px-2 py-1.5 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                  />
                )}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1">
                Etiquetas del osito (selección por ficha)
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {etiquetasDisponibles.map((et) => {
                  const activa = etiquetasSel.includes(et);
                  return (
                    <button
                      key={et}
                      type="button"
                      aria-pressed={activa}
                      onClick={() => toggleEtiqueta(et)}
                      className={`px-2 py-1 text-[11px] font-mono rounded-md border transition-colors ${
                        activa
                          ? 'bg-blue-50 text-blue-800 border-blue-300 font-semibold'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {activa ? '✓ ' : ''}
                      {et}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <input
                  aria-label="Nueva etiqueta personalizada"
                  type="text"
                  value={nuevaEtiqueta}
                  placeholder="Añadir otra etiqueta..."
                  onChange={(e) => setNuevaEtiqueta(e.target.value)}
                  className="flex-1 px-2 py-1 text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-md"
                />
                <button
                  type="button"
                  onClick={() => {
                    const limpia = nuevaEtiqueta.trim().toLowerCase();
                    if (!limpia) return;
                    if (!etiquetasSel.includes(limpia)) {
                      setEtiquetasSel((prev) => [...prev, limpia]);
                    }
                    setNuevaEtiqueta('');
                  }}
                  className="px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md"
                >
                  + Añadir
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={esRey}
                onChange={(e) => setEsRey(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              Es pieza Rey (sin composición)
            </label>

            {(paqueteActivo.modulos ?? []).map((m) => (
              <label
                key={m.id}
                className="inline-flex items-center gap-1.5 font-mono cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={usaModulos.includes(m.id)}
                  onChange={() => toggleModulo(m.id)}
                  className="rounded border-slate-300 text-blue-600"
                />
                usa: {m.id}
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => guardarOsitoYAnadirArtefacto(true)}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              Añadir {modoActual} actual al osito «{draftId || 'custom_editor'}»
            </button>

            <button
              type="button"
              onClick={() => guardarOsitoYAnadirArtefacto(false)}
              className="px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors"
            >
              Guardar solo ficha
            </button>

            {ositoActivoEnPaquete &&
              !PAQUETE_RUEDA.ositos.some((r) => r.id === ositoActivoEnPaquete.id) && (
                <button
                  type="button"
                  onClick={() => eliminarOsito(ositoActivoEnPaquete.id)}
                  className="px-3 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors"
                >
                  Eliminar «{ositoActivoEnPaquete.id}»
                </button>
              )}
          </div>
        </div>

        {/* Panel derecho: Exportación / Importación sin dependencias */}
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-slate-900">
              Exportación e Importación (0 dependencias)
            </h4>
            <button
              type="button"
              onClick={() => {
                onCambiarPaquete(PAQUETE_RUEDA);
                setMensajeEstado('Paquete restablecido al catálogo normativo Rueda.');
                setErrorImport(null);
              }}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
            >
              Restaurar Rueda
            </button>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Descarga tu paquete como JSON editable, módulo ES autoejecutable
            (<code className="font-mono">.mjs</code> sin imports) o documento web
            autocontenido (<code className="font-mono">.html</code> utilizable sin
            internet).
          </p>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                descargarTextoArchivo(
                  exportarPaqueteJSON(paqueteActivo, CONFIGURACION_POR_DEFECTO),
                  `${paqueteActivo.paquete || 'ositos'}.json`,
                  'application/json'
                );
                setMensajeEstado('Paquete descargado en formato .json.');
              }}
              className="px-3 py-2 text-xs font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-left"
            >
              Descargar .JSON
            </button>

            <button
              type="button"
              onClick={() => {
                descargarTextoArchivo(
                  exportarModuloJSSinDependencias(
                    paqueteActivo,
                    CONFIGURACION_POR_DEFECTO
                  ),
                  `${paqueteActivo.paquete || 'ositos'}.mjs`,
                  'text/javascript'
                );
                setMensajeEstado('Módulo .mjs sin dependencias descargado.');
              }}
              className="px-3 py-2 text-xs font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-left"
            >
              Descargar .MJS (ES)
            </button>

            <button
              type="button"
              onClick={() => {
                descargarTextoArchivo(
                  exportarDocumentoHTMLAutocontenido(
                    paqueteActivo,
                    CONFIGURACION_POR_DEFECTO
                  ),
                  `${paqueteActivo.paquete || 'ositos'}_offline.html`,
                  'text/html'
                );
                setMensajeEstado('Visor HTML único descargado para usar sin internet.');
              }}
              className="px-3 py-2 text-xs font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-left"
            >
              Descargar .HTML offline
            </button>

            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(
                  exportarPaqueteJSON(paqueteActivo, CONFIGURACION_POR_DEFECTO)
                );
                setCopiado(true);
                setTimeout(() => setCopiado(false), 1800);
              }}
              className="px-3 py-2 text-xs font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-left"
            >
              {copiado ? '✓ JSON copiado' : 'Copiar JSON'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={manejarArchivoImportado}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg"
            >
              Importar archivo .JSON
            </button>
            <button
              type="button"
              onClick={() => setMostrarPegarJson((v) => !v)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg"
            >
              {mostrarPegarJson ? 'Ocultar pegado JSON' : 'Pegar JSON manualmente'}
            </button>
          </div>

          {mostrarPegarJson && (
            <div className="space-y-2 pt-1">
              <textarea
                aria-label="Pegar paquete JSON para importar"
                rows={4}
                value={jsonPegado}
                onChange={(e) => setJsonPegado(e.target.value)}
                placeholder='{"esquema": 2, "paquete": "mi_set", "ositos": [...]}'
                className="w-full p-2 text-xs font-mono bg-white border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                onClick={importarDesdeTexto}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
              >
                Aplicar JSON importado
              </button>
            </div>
          )}

          {mensajeEstado && (
            <p className="text-xs text-emerald-700 font-medium">{mensajeEstado}</p>
          )}
          {errorImport && (
            <p className="text-xs text-red-700 font-medium">{errorImport}</p>
          )}
        </div>
      </div>

      {ositoActivoEnPaquete && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-semibold text-slate-900 font-mono">
              {ositoActivoEnPaquete.id}
            </span>{' '}
            <span className="text-slate-600">
              · {ositoActivoEnPaquete.reglas?.length ?? 0} regla(s) ·{' '}
              {ositoActivoEnPaquete.acciones?.length ?? 0} acción(es) ·{' '}
              {ositoActivoEnPaquete.modificadores?.length ?? 0} modificador(es) ·{' '}
              {ositoActivoEnPaquete.auras?.length ?? 0} aura(s)
            </span>
          </div>
          {!validacionPaquete.valido && (
            <span className="text-red-700 font-medium">
              {validacionPaquete.diagnosticos[0]?.mensaje}
            </span>
          )}
        </div>
      )}
    </section>
  );
}
