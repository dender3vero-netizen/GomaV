import { useEffect, useMemo, useState } from 'react';
import {
  ATRIBUTOS_FILTRO_SELECTOR,
  CATEGORIAS_POOL_PLANTILLAS,
  CONFIGURACION_POR_DEFECTO,
  CONFIG_EVENTOS_EDITOR,
  CONTEXTO_POR_EVENTO,
  ESTADO_EDITOR_INICIAL,
  FORMAS_AREA,
  HOOKS_MODIFICADOR,
  PAQUETE_RUEDA,
  POOL_PLANTILLAS,
  SELECTOR_VISUAL_POR_DEFECTO,
  SPECS_EFECTOS_EDITOR,
  ZONAS_REGLA,
  compilarArtefactoEditor,
  describirSelectorEnEspanol,
  explicarAccionEnEspanol,
  explicarAuraEnEspanol,
  explicarModificadorEnEspanol,
  explicarReglaEnEspanol,
  parsearExpresion,
  validarPaquete,
  type AccionActiva,
  type AmbitoJugador,
  type AtributoDestinoDrenaje,
  type AtributoDrenable,
  type AtributoFiltroSelector,
  type AtributoModificable,
  type CategoriaPoolPlantilla,
  type CausaDestruccion,
  type ColorCromatico,
  type DireccionCardinal,
  type DuracionTemporal,
  type EfectoSecundarioPreset,
  type EstadoEditor,
  type EstadoSelectorVisual,
  type EventoId,
  type FormaArea,
  type FuenteNeblina,
  type HookModificador,
  type IlusionAlDisiparsePreset,
  type InicioTurnoDe,
  type ModificadorResolucion,
  type ModoAtaque,
  type ModoCondena,
  type ModoEditor,
  type PaqueteDatos,
  type Regla,
  type ReglaAura,
  type SujetoEvento,
  type TipoEfecto,
  type VisibilidadRegla,
  type ZonaRegla,
} from '../engine/vocabulary';
import {
  ExpressionFieldWithChips,
  GuidedModificaBuilder,
  GuidedNumericOrFormula,
  PresetOrCustomSelect,
  type PresetOpcion,
} from './EditorGuidedControls';
import {
  OsitoPackageBuilder,
  STORAGE_KEY_PAQUETE_CUSTOM,
} from './OsitoPackageBuilder';

const PRESETS_ACCION_ID: readonly PresetOpcion[] = [
  { value: 'COMPRAR_ACCION', label: 'COMPRAR_ACCION — Comprar acción adicional' },
  { value: 'LANZAR', label: 'LANZAR — Lanzamiento estándar' },
  { value: 'LANZAR_SPRAY', label: 'LANZAR_SPRAY — Ataque spray 3×3' },
  { value: 'LANZAR_AZAR', label: 'LANZAR_AZAR — Lanzamiento aleatorio' },
  { value: 'LANZAR_CRISTAL', label: 'LANZAR_CRISTAL — Lluvia por cristales' },
  { value: 'ACTIVAR_ESPECIAL', label: 'ACTIVAR_ESPECIAL — Habilidad activa' },
];

const PRESETS_MOD_ID: readonly PresetOpcion[] = [
  { value: 'dano_vital', label: 'dano_vital — Daño igual a vida' },
  { value: 'ignifugo_escudo', label: 'ignifugo_escudo — Reducir/anular daño' },
  { value: 'aura_espiritu', label: 'aura_espiritu — Bono por espíritu' },
  { value: 'blindaje_reforzado', label: 'blindaje_reforzado — Absorción extra' },
  { value: 'descuento_cristal', label: 'descuento_cristal — Descuento de coste' },
];

const PRESETS_AURA_ID: readonly PresetOpcion[] = [
  { value: 'aura_valor', label: 'aura_valor — Bono de daño continuo' },
  { value: 'aura_escudo', label: 'aura_escudo — Bono de blindaje continuo' },
  { value: 'aura_vitalidad', label: 'aura_vitalidad — Bono de vida máxima' },
  { value: 'aura_descuento', label: 'aura_descuento — Reducción de coste' },
];

const PRESETS_SELECTOR_B: readonly PresetOpcion[] = [
  {
    value: 'aleatorio(1, ocupadas(tablero(propio)))',
    label: 'aleatorio(1, ocupadas(tablero(propio))) — Aliado al azar',
  },
  {
    value: 'aleatorio(1, ocupadas(tablero(rival)))',
    label: 'aleatorio(1, ocupadas(tablero(rival))) — Enemigo al azar',
  },
  {
    value: 'elegido(propio, ocupadas(tablero(propio)), 1)',
    label: 'elegido(propio, ocupadas(tablero(propio)), 1) — Aliado elegido',
  },
  { value: 'self', label: 'self — Este propio osito' },
];

const PRESETS_RECURSO: readonly PresetOpcion[] = [
  { value: 'cristal', label: 'cristal — Recurso principal de economía' },
  { value: 'energia', label: 'energia — Recurso auxiliar de activación' },
  { value: 'alma', label: 'alma — Recurso espiritual' },
];

const PRESETS_RECURSO_NEBLINA: readonly PresetOpcion[] = [
  { value: '', label: 'Ninguno (solo despeja / absorbe neblina)' },
  { value: 'cristal', label: 'cristal — Genera 1 cristal por capa absorbida' },
  { value: 'energia', label: 'energia — Genera 1 energía por capa absorbida' },
];

const PRESETS_ORIGEN_DANO: readonly PresetOpcion[] = [
  { value: 'explosion', label: 'explosion — Daño por área explosiva' },
  { value: 'impacto', label: 'impacto — Daño de impacto directo' },
  { value: 'efecto', label: 'efecto — Daño directo de habilidad' },
  { value: 'condena', label: 'condena — Daño por casilla condenada' },
  { value: 'veneno', label: 'veneno — Daño periódico o residual' },
];

const PRESETS_ESTADO_NOMBRE: readonly PresetOpcion[] = [
  { value: 'potenciado', label: 'potenciado — Bono temporal' },
  { value: 'marcado', label: 'marcado — Objetivo señalado' },
  { value: 'protegido', label: 'protegido — Cobertura temporal' },
  { value: 'congelado', label: 'congelado — Restricción temporal' },
];

const PRESETS_CONTADOR: readonly PresetOpcion[] = [
  { value: 'cargas', label: 'cargas — Contador genérico de cargas' },
  { value: 'almas', label: 'almas — Acumulador espiritual' },
  { value: 'marcas', label: 'marcas — Contador de marcas' },
  { value: 'cargas_escudo', label: 'cargas_escudo — Reservas defensivas' },
];

const PRESETS_SELECTOR_DESTINO: readonly PresetOpcion[] = [
  { value: 'self', label: 'self — Este propio osito' },
  { value: 'adyacentes(self)', label: 'adyacentes(self) — Casillas vecinas' },
  {
    value: 'elegido(propio, ocupadas(adyacentes(self)), 1)',
    label: 'elegido(propio, ocupadas(adyacentes(self)), 1) — Aliado adyacente',
  },
  {
    value: 'aleatorio(1, ocupadas(tablero(propio)))',
    label: 'aleatorio(1, ocupadas(tablero(propio))) — Aliado al azar',
  },
];

const PRESETS_SELECTOR_OSITO_SECUNDARIO: readonly PresetOpcion[] = [
  { value: 'self', label: 'self — Lanzarse a sí mismo' },
  {
    value: 'elegido(propio, almacen(propio), 1)',
    label: 'elegido(propio, almacen(propio), 1) — Elegir del almacén',
  },
  {
    value: 'aleatorio(1, ocupadas(adyacentes(self)))',
    label: 'aleatorio(1, ocupadas(adyacentes(self))) — Adyacente al azar',
  },
  {
    value: 'elegido(propio, ocupadas(adyacentes(self)), 1)',
    label: 'elegido(propio, ocupadas(adyacentes(self)), 1) — Adyacente elegido',
  },
];

const ETIQUETAS_ATRIBUTO_FILTRO: Record<AtributoFiltroSelector, string> = {
  vida: 'vida (vida actual)',
  vida_max: 'vida_max (vida máxima)',
  blindaje: 'blindaje (puntos de blindaje)',
  dano: 'dano (daño base)',
  espiritu: 'espiritu (nivel de espíritu)',
};

function cargarPaqueteInicial(): PaqueteDatos {
  if (typeof window === 'undefined') return PAQUETE_RUEDA;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PAQUETE_CUSTOM);
    if (!raw) return PAQUETE_RUEDA;
    const parsed = JSON.parse(raw) as PaqueteDatos;
    if (parsed && typeof parsed.esquema === 'number' && Array.isArray(parsed.ositos)) {
      return parsed;
    }
  } catch {
    // Si localStorage contiene un JSON corrupto, vuelve al paquete base.
  }
  return PAQUETE_RUEDA;
}

export function VisualEditorSimulator() {
  const [paqueteActivo, setPaqueteActivo] = useState<PaqueteDatos>(cargarPaqueteInicial);
  const [st, setSt] = useState<EstadoEditor>(() => ({
    ...ESTADO_EDITOR_INICIAL,
    ...POOL_PLANTILLAS[0].estado,
    selector: {
      ...SELECTOR_VISUAL_POR_DEFECTO,
      ...(POOL_PLANTILLAS[0].estado.selector ?? {}),
    },
  }));
  const [plantillaId, setPlantillaId] = useState<string>(POOL_PLANTILLAS[0].id);
  const [categoriaPool, setCategoriaPool] = useState<
    CategoriaPoolPlantilla | 'todas'
  >('todas');
  const [jsonCopiado, setJsonCopiado] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY_PAQUETE_CUSTOM,
        JSON.stringify(paqueteActivo)
      );
    } catch {
      // Ignorar cuotas llenas sin romper la sesión.
    }
  }, [paqueteActivo]);

  const configEvento = useMemo(
    () =>
      CONFIG_EVENTOS_EDITOR.find((e) => e.evento === st.evento) ??
      CONFIG_EVENTOS_EDITOR[0],
    [st.evento]
  );

  const camposContextoEvento = useMemo(
    () => (st.modo === 'regla' ? CONTEXTO_POR_EVENTO[st.evento] ?? [] : []),
    [st.modo, st.evento]
  );

  const specEfecto = useMemo(
    () =>
      SPECS_EFECTOS_EDITOR.find((ef) => ef.tipo === st.tipoEfecto) ??
      SPECS_EFECTOS_EDITOR[0],
    [st.tipoEfecto]
  );

  const { artefacto: artefactoGenerado, selectorCompilado, condicionDsl } =
    useMemo(() => compilarArtefactoEditor(st), [st]);

  const descripcionSelector = useMemo(
    () => describirSelectorEnEspanol(st.selector),
    [st.selector]
  );

  const validacionCondicion = useMemo(() => {
    if (!condicionDsl) return null;
    const res = parsearExpresion(condicionDsl);
    return res.ok ? { ok: true, msg: 'Condición sintácticamente válida' } : { ok: false, msg: res.error };
  }, [condicionDsl]);

  const validacionSiCondicion = useMemo(() => {
    if (!st.envolverEnSi) return null;
    const t = (st.siCondicion ?? '').trim();
    if (!t) return { ok: false, msg: 'Falta la condición del bloque SI' };
    const res = parsearExpresion(t);
    return res.ok ? { ok: true, msg: 'Condición del bloque SI válida' } : { ok: false, msg: res.error };
  }, [st.envolverEnSi, st.siCondicion]);

  const presetsEtiquetas = useMemo<PresetOpcion[]>(() => {
    const base = new Set<string>([
      'inflamable',
      'rojo',
      'amarillo',
      'azul',
      ...Object.keys(paqueteActivo.etiquetas ?? {}),
    ]);
    return Array.from(base).map((et) => ({
      value: et,
      label: et,
    }));
  }, [paqueteActivo.etiquetas]);

  const presetsModulos = useMemo<PresetOpcion[]>(() => {
    const lista = paqueteActivo.modulos ?? [];
    if (lista.length === 0) {
      return [{ value: 'protector', label: 'protector' }];
    }
    return lista.map((m) => ({
      value: m.id,
      label: `${m.id} (${m.reglas.length} regla/s)`,
    }));
  }, [paqueteActivo.modulos]);

  const plantillasFiltradas = useMemo(
    () =>
      categoriaPool === 'todas'
        ? POOL_PLANTILLAS
        : POOL_PLANTILLAS.filter((p) => p.categoria === categoriaPool),
    [categoriaPool]
  );

  const explicacionConceptual = useMemo(() => {
    if (st.modo === 'regla') {
      return explicarReglaEnEspanol(artefactoGenerado as Regla);
    }
    if (st.modo === 'accion') {
      return explicarAccionEnEspanol(artefactoGenerado as AccionActiva);
    }
    if (st.modo === 'aura') {
      return explicarAuraEnEspanol(artefactoGenerado as ReglaAura);
    }
    return explicarModificadorEnEspanol(
      artefactoGenerado as ModificadorResolucion
    );
  }, [st.modo, artefactoGenerado]);

  // Validación en vivo incrustando la pieza creada en un osito de prueba sobre el paquete activo
  const validacionEnVivo = useMemo(() => {
    const paquetePrueba: PaqueteDatos = {
      ...paqueteActivo,
      ositos: [
        ...paqueteActivo.ositos,
        {
          id: '__osito_editor_prueba__',
          composicion: [9, 9, 9],
          vida: 2,
          dano: 'self.vida',
          coste_fusion: 99,
          ...(st.modo === 'regla'
            ? { reglas: [artefactoGenerado as Regla] }
            : {}),
          ...(st.modo === 'accion'
            ? { acciones: [artefactoGenerado as AccionActiva] }
            : {}),
          ...(st.modo === 'modificador'
            ? { modificadores: [artefactoGenerado as ModificadorResolucion] }
            : {}),
          ...(st.modo === 'aura'
            ? { auras: [artefactoGenerado as ReglaAura] }
            : {}),
        },
      ],
    };
    return validarPaquete(paquetePrueba, CONFIGURACION_POR_DEFECTO);
  }, [paqueteActivo, st.modo, artefactoGenerado]);

  const cargarPlantilla = (id: string) => {
    setPlantillaId(id);
    const encontrada = POOL_PLANTILLAS.find((p) => p.id === id);
    if (!encontrada) return;
    setSt({
      ...ESTADO_EDITOR_INICIAL,
      ...encontrada.estado,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        ...(encontrada.estado.selector ?? {}),
      },
    });
  };

  const actualizarSelector = (patch: Partial<EstadoSelectorVisual>) => {
    setSt((prev) => ({
      ...prev,
      selector: { ...prev.selector, ...patch },
    }));
  };

  const toggleAbsorber = (attr: AtributoDrenable) => {
    setSt((prev) => {
      const existe = prev.absorberAtributos.includes(attr);
      const next = existe
        ? prev.absorberAtributos.filter((a) => a !== attr)
        : [...prev.absorberAtributos, attr];
      return {
        ...prev,
        absorberAtributos: next.length > 0 ? next : [attr],
      };
    });
  };

  const necesitaSelector =
    st.modo === 'aura' ||
    specEfecto.parametrosRelevantes.some(
      (p) => p === 'objetivo' || p === 'casilla'
    );

  const esPredicadoUnarioCondicion = useMemo(
    () =>
      st.condicionAtributo.startsWith('cruza_umbral(') ||
      st.condicionAtributo.startsWith('self.tiene(') ||
      st.condicionAtributo.startsWith('self.estado(') ||
      st.condicionAtributo.startsWith('objetivo.tiene('),
    [st.condicionAtributo]
  );

  const esCondicionBooleana = useMemo(() => {
    const campoEvento = camposContextoEvento.find(
      (c) => c.ruta === st.condicionAtributo
    );
    if (campoEvento?.tipo === 'boolean') return true;
    return (
      st.condicionAtributo === 'self.es_ilusion' ||
      st.condicionAtributo === 'self.es_rey' ||
      st.condicionAtributo === 'casilla.tiene_neblina' ||
      st.condicionAtributo === 'casilla.condenada'
    );
  }, [camposContextoEvento, st.condicionAtributo]);

  const valoresSugeridosCondicion = useMemo(() => {
    const campoEvento = camposContextoEvento.find(
      (c) => c.ruta === st.condicionAtributo
    );
    if (campoEvento?.valoresSugeridos) return campoEvento.valoresSugeridos;
    if (st.condicionOperador === 'en') return ['config.blindaje.absorbe'];
    if (esCondicionBooleana) return ['true', 'false'];
    return null;
  }, [
    camposContextoEvento,
    st.condicionAtributo,
    st.condicionOperador,
    esCondicionBooleana,
  ]);

  const umbralMatch = useMemo(
    () =>
      st.condicionAtributo.match(
        /^cruza_umbral\(\s*(vida|vida_max|blindaje|dano)\s*,\s*(\d+)\s*\)$/i
      ),
    [st.condicionAtributo]
  );

  return (
    <div className="space-y-6">
      {/* Barra superior del simulador + Pool de plantillas */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Editor Visual Declarativo de Reglas
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Elige una de las {POOL_PLANTILLAS.length} plantillas o configura paso a
              paso disparador, condición, efecto, orden numérico y flujo condicional.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label htmlFor="editor-plantilla" className="sr-only">
                Cargar plantilla del pool
              </label>
              <select
                id="editor-plantilla"
                value={plantillaId}
                onChange={(e) => cargarPlantilla(e.target.value)}
                className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              >
                {CATEGORIAS_POOL_PLANTILLAS.map((cat) => (
                  <optgroup key={cat.id} label={cat.etiqueta}>
                    {POOL_PLANTILLAS.filter((p) => p.categoria === cat.id).map(
                      (p) => (
                        <option key={p.id} value={p.id}>
                          {p.etiqueta}
                        </option>
                      )
                    )}
                  </optgroup>
                ))}
              </select>
            </div>

            <div
              role="group"
              aria-label="Tipo de comportamiento a construir"
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              {(
                [
                  { id: 'regla', label: 'Regla reactiva' },
                  { id: 'accion', label: 'Acción activa' },
                  { id: 'modificador', label: 'Modificador' },
                  { id: 'aura', label: 'Aura continua' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={st.modo === m.id}
                  onClick={() =>
                    setSt((prev) => ({ ...prev, modo: m.id as ModoEditor }))
                  }
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                    st.modo === m.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Pool interactivo de plantillas por capacidad */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Filtrar pool de plantillas por capacidad"
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                aria-pressed={categoriaPool === 'todas'}
                onClick={() => setCategoriaPool('todas')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  categoriaPool === 'todas'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Todas ({POOL_PLANTILLAS.length})
              </button>
              {CATEGORIAS_POOL_PLANTILLAS.map((cat) => {
                const count = POOL_PLANTILLAS.filter(
                  (p) => p.categoria === cat.id
                ).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={categoriaPool === cat.id}
                    onClick={() => setCategoriaPool(cat.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                      categoriaPool === cat.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat.etiqueta} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {plantillasFiltradas.map((p) => {
              const activa = plantillaId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`pool-tpl-${p.id}`}
                  aria-pressed={activa}
                  onClick={() => cargarPlantilla(p.id)}
                  className={`text-left px-3 py-2 rounded-lg border transition-colors ${
                    activa
                      ? 'border-blue-600 bg-blue-50/70 text-slate-900'
                      : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100 text-slate-800'
                  }`}
                >
                  <div className="text-xs font-semibold leading-snug truncate">
                    {p.etiqueta}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5 truncate">
                    {p.resumenCorto}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cuerpo principal: Constructor visual a la izquierda + Salida conceptual y JSON a la derecha */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {/* PASO 1: Disparador / Hook */}
          <section
            aria-label="Paso 1: Disparador o punto de entrada"
            className="p-5 space-y-4"
          >
            <div className="flex items-baseline justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                01.{' '}
                {st.modo === 'regla'
                  ? 'Disparador (¿Cuándo y dónde se activa?)'
                  : st.modo === 'accion'
                  ? 'Identidad de la Acción Activa'
                  : st.modo === 'aura'
                  ? 'Proyección de Aura Continua'
                  : 'Punto de interceptación (Modificador)'}
              </h3>
              <span className="text-xs text-slate-500">
                {st.modo === 'regla'
                  ? 'Evento activo'
                  : st.modo === 'aura'
                  ? 'Contrato 6.1 · Aura'
                  : 'Contrato 6.1 / 6.6'}
              </span>
            </div>

            {st.modo === 'regla' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="ed-evento"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Evento disparador
                    </label>
                    <select
                      id="ed-evento"
                      value={st.evento}
                      onChange={(e) => {
                        const nuevoEv = e.target.value as EventoId;
                        const cfg = CONFIG_EVENTOS_EDITOR.find(
                          (x) => x.evento === nuevoEv
                        );
                        setSt((prev) => ({
                          ...prev,
                          evento: nuevoEv,
                          sujeto: cfg?.sujetosPermitidos.includes(prev.sujeto)
                            ? prev.sujeto
                            : cfg?.sujetosPermitidos[0] ?? 'self',
                        }));
                      }}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                    >
                      {CONFIG_EVENTOS_EDITOR.map((ev) => (
                        <option key={ev.evento} value={ev.evento}>
                          {ev.etiqueta} ({ev.evento})
                        </option>
                      ))}
                    </select>
                  </div>

                  {configEvento.admiteSujeto ? (
                    <div>
                      <label
                        htmlFor="ed-sujeto"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Quién dispara el evento
                      </label>
                      <select
                        id="ed-sujeto"
                        value={st.sujeto}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            sujeto: e.target.value as SujetoEvento,
                          }))
                        }
                        className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                      >
                        {configEvento.sujetosPermitidos.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : configEvento.usaFiltroDeTurno ? (
                    <div>
                      <label
                        htmlFor="ed-deturno"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Turno en que dispara
                      </label>
                      <select
                        id="ed-deturno"
                        value={st.deTurno}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            deTurno: e.target.value as InicioTurnoDe,
                          }))
                        }
                        className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                      >
                        <option value="propio">propio (por defecto)</option>
                        <option value="rival">rival</option>
                        <option value="cualquiera">cualquiera</option>
                      </select>
                    </div>
                  ) : (
                    <div className="flex items-end pb-2 text-xs text-slate-500">
                      Este evento siempre se evalúa sin filtro de sujeto.
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="ed-zona"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Zona de escucha
                    </label>
                    <select
                      id="ed-zona"
                      value={st.zona}
                      onChange={(e) =>
                        setSt((prev) => ({
                          ...prev,
                          zona: e.target.value as ZonaRegla,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                    >
                      {ZONAS_REGLA.map((z) => (
                        <option key={z} value={z}>
                          {z}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 space-y-1">
                  <div>
                    <strong className="font-medium text-slate-800">
                      Momento exacto:
                    </strong>{' '}
                    {configEvento.momento}
                  </div>
                  {camposContextoEvento.length > 0 && (
                    <div className="text-[11px] text-slate-500">
                      Contexto disponible:{' '}
                      <span className="font-mono text-slate-700">
                        {camposContextoEvento.map((c) => c.ruta).join(' · ')}
                      </span>
                    </div>
                  )}
                </div>
              </>
            )}

            {st.modo === 'accion' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <PresetOrCustomSelect
                  id="ed-accion-id"
                  label="Identificador de acción (id)"
                  value={st.accionId}
                  presets={PRESETS_ACCION_ID}
                  placeholder="Ej. MI_ACCION"
                  onChange={(v) =>
                    setSt((prev) => ({
                      ...prev,
                      accionId: v.toUpperCase(),
                    }))
                  }
                />
                <div className="pt-6">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={st.accionConsumeTurno}
                      onChange={(e) =>
                        setSt((prev) => ({
                          ...prev,
                          accionConsumeTurno: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Consume 1 acción de turno (desmarcar para compras gratuitas)
                  </label>
                </div>
              </div>
            )}

            {st.modo === 'aura' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <PresetOrCustomSelect
                  id="ed-aura-id"
                  label="Identificador del aura (id)"
                  value={st.auraId}
                  presets={PRESETS_AURA_ID}
                  placeholder="Ej. aura_valor"
                  onChange={(v) => setSt((prev) => ({ ...prev, auraId: v }))}
                />
                <div>
                  <label
                    htmlFor="ed-aura-attr"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Atributo proyectado continuamente
                  </label>
                  <select
                    id="ed-aura-attr"
                    value={st.auraAtributo}
                    onChange={(e) =>
                      setSt((prev) => ({
                        ...prev,
                        auraAtributo: e.target.value as ReglaAura['atributo'],
                      }))
                    }
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  >
                    <option value="dano">dano (daño base)</option>
                    <option value="vida_max">vida_max (vida máxima)</option>
                    <option value="vida">vida (bono temporal de vida)</option>
                    <option value="blindaje">blindaje (blindaje pasivo)</option>
                    <option value="coste">coste (descuento/ajuste de colocación)</option>
                    <option value="coste_fusion">coste_fusion (ajuste de fusión)</option>
                  </select>
                </div>
              </div>
            )}

            {st.modo === 'modificador' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <PresetOrCustomSelect
                    id="ed-mod-id"
                    label="Identificador del modificador"
                    value={st.modId}
                    presets={PRESETS_MOD_ID}
                    placeholder="Ej. escudo_dinamico"
                    onChange={(v) => setSt((prev) => ({ ...prev, modId: v }))}
                  />
                  <div>
                    <label
                      htmlFor="ed-mod-hook"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Punto del pipeline (hook)
                    </label>
                    <select
                      id="ed-mod-hook"
                      value={st.modHook}
                      onChange={(e) =>
                        setSt((prev) => ({
                          ...prev,
                          modHook: e.target.value as HookModificador,
                        }))
                      }
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                    >
                      {HOOKS_MODIFICADOR.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <GuidedModificaBuilder
                  id="ed-mod-modifica"
                  hook={st.modHook}
                  value={st.modModifica}
                  onChange={(v) => setSt((prev) => ({ ...prev, modModifica: v }))}
                />
              </div>
            )}
          </section>

          {/* PASO 2: Condición, Costes y Restricciones */}
          <section
            aria-label="Paso 2: Condición y restricciones"
            className="p-5 space-y-4"
          >
            <h3 className="text-sm font-semibold text-slate-900">
              02. Guarda (Condición previa, Costes y Límites)
            </h3>

            {/* Condición booleana */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={st.usarCondicion}
                    onChange={(e) =>
                      setSt((prev) => ({
                        ...prev,
                        usarCondicion: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-blue-600"
                  />
                  Exigir condición booleana previa
                </label>

                {st.usarCondicion && (
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(st.condicionLibre?.trim())}
                      onChange={(e) =>
                        setSt((prev) => ({
                          ...prev,
                          condicionLibre: e.target.checked
                            ? `${prev.condicionAtributo} ${prev.condicionOperador} ${prev.condicionValor}`
                            : '',
                        }))
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Modo expresión compuesta (y / o)
                  </label>
                )}
              </div>

              {st.usarCondicion &&
                (st.condicionLibre && st.condicionLibre.trim().length > 0 ? (
                  <ExpressionFieldWithChips
                    id="ed-cond-libre"
                    label="Condición booleana completa"
                    value={st.condicionLibre}
                    onChange={(v) =>
                      setSt((prev) => ({ ...prev, condicionLibre: v }))
                    }
                    chips={[
                      {
                        label: 'blindaje > 0 y absorbe',
                        value: 'objetivo.blindaje > 0 y origen en config.blindaje.absorbe',
                      },
                      {
                        label: 'turno par',
                        value: 'mod(turno.numero, 2) == 0',
                      },
                      {
                        label: 'vida >= 3 o espíritu >= 2',
                        value: 'self.vida >= 3 o self.espiritu >= 2',
                      },
                    ]}
                  />
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 items-start">
                      <select
                        aria-label="Atributo o expresión de condición"
                        value={st.condicionAtributo}
                        onChange={(e) => {
                          const nextAttr = e.target.value;
                          const isBool =
                            nextAttr === 'self.es_ilusion' ||
                            nextAttr === 'self.es_rey' ||
                            nextAttr === 'casilla.tiene_neblina' ||
                            nextAttr === 'casilla.condenada' ||
                            camposContextoEvento.find((c) => c.ruta === nextAttr)
                              ?.tipo === 'boolean';
                          setSt((prev) => ({
                            ...prev,
                            condicionAtributo: nextAttr,
                            ...(isBool
                              ? { condicionOperador: '==', condicionValor: 'true' }
                              : {}),
                          }));
                        }}
                        className="px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                      >
                        <optgroup label="Umbral (AL_ALCANZAR_UMBRAL)">
                          <option value="cruza_umbral(vida, 3)">
                            cruza_umbral(vida, ...) — Cruza umbral de vida
                          </option>
                          <option value="cruza_umbral(dano, 3)">
                            cruza_umbral(dano, ...) — Cruza umbral de daño
                          </option>
                          <option value="cruza_umbral(blindaje, 2)">
                            cruza_umbral(blindaje, ...) — Cruza umbral de blindaje
                          </option>
                          <option value="cruza_umbral(vida_max, 4)">
                            cruza_umbral(vida_max, ...) — Cruza umbral de vida máxima
                          </option>
                        </optgroup>
                        {camposContextoEvento.length > 0 && (
                          <optgroup label={`Contexto de ${st.evento}`}>
                            {camposContextoEvento.map((c) => (
                              <option key={c.ruta} value={c.ruta}>
                                {c.ruta} ({c.tipo})
                              </option>
                            ))}
                          </optgroup>
                        )}
                        <optgroup label="Estado de este osito">
                          <option value="self.vida">self.vida</option>
                          <option value="self.vida_max">self.vida_max</option>
                          <option value="self.blindaje">self.blindaje</option>
                          <option value="self.dano">self.dano</option>
                          <option value="self.espiritu">self.espiritu</option>
                          <option value="self.es_ilusion">self.es_ilusion</option>
                          <option value="self.tiene('inflamable')">
                            self.tiene(&apos;inflamable&apos;)
                          </option>
                          <option value="self.estado('potenciado')">
                            self.estado(&apos;potenciado&apos;)
                          </option>
                          <option value="self.contador(cargas)">
                            self.contador(cargas)
                          </option>
                        </optgroup>
                        <optgroup label="Casilla, turno y almacén">
                          <option value="casilla.espiritu">
                            casilla.espiritu
                          </option>
                          <option value="casilla.tiene_neblina">
                            casilla.tiene_neblina
                          </option>
                          <option value="casilla.condenada">
                            casilla.condenada
                          </option>
                          <option value="casilla.condena_dano">
                            casilla.condena_dano
                          </option>
                          <option value="jugador.recurso(cristal)">
                            jugador.recurso(cristal)
                          </option>
                          <option value="turno.numero">turno.numero</option>
                          <option value="mod(turno.numero, 2)">
                            mod(turno.numero, 2)
                          </option>
                          <option value="turno.cristales_generados">
                            turno.cristales_generados
                          </option>
                          <option value="turno.acciones_restantes">
                            turno.acciones_restantes
                          </option>
                          <option value="espiritu_total(propio)">
                            espiritu_total(propio)
                          </option>
                          <option value="almacen.espacio">almacen.espacio</option>
                          <option value="almacen.ocupados">almacen.ocupados</option>
                        </optgroup>
                        <optgroup label="Interceptación de impacto">
                          <option value="objetivo.blindaje">
                            objetivo.blindaje
                          </option>
                          <option value="origen">origen</option>
                        </optgroup>
                      </select>

                      {esPredicadoUnarioCondicion ? (
                        umbralMatch ? (
                          <>
                            <select
                              aria-label="Atributo del umbral"
                              value={umbralMatch[1]}
                              onChange={(e) =>
                                setSt((prev) => ({
                                  ...prev,
                                  condicionAtributo: `cruza_umbral(${e.target.value}, ${umbralMatch[2]})`,
                                }))
                              }
                              className="px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                            >
                              <option value="vida">Atributo: vida</option>
                              <option value="dano">Atributo: dano</option>
                              <option value="blindaje">Atributo: blindaje</option>
                              <option value="vida_max">Atributo: vida_max</option>
                            </select>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-600 whitespace-nowrap">
                                Umbral &ge;
                              </span>
                              <input
                                aria-label="Valor numérico del umbral"
                                type="number"
                                min={1}
                                max={20}
                                value={Number(umbralMatch[2])}
                                onChange={(e) =>
                                  setSt((prev) => ({
                                    ...prev,
                                    condicionAtributo: `cruza_umbral(${umbralMatch[1]}, ${Math.max(1, Number(e.target.value))})`,
                                  }))
                                }
                                className="w-20 px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                              />
                            </div>
                          </>
                        ) : (
                          <div className="sm:col-span-2 flex items-center gap-2">
                            <select
                              aria-label="Polaridad del predicado"
                              value={
                                st.condicionOperador === '==' &&
                                st.condicionValor === 'false'
                                  ? 'false'
                                  : 'true'
                              }
                              onChange={(e) =>
                                setSt((prev) => ({
                                  ...prev,
                                  condicionOperador: '==',
                                  condicionValor: e.target.value,
                                }))
                              }
                              className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                            >
                              <option value="true">Se cumple (verdadero)</option>
                              <option value="false">No se cumple (no ...)</option>
                            </select>
                          </div>
                        )
                      ) : (
                        <>
                          <select
                            aria-label="Operador de comparación"
                            value={st.condicionOperador}
                            onChange={(e) =>
                              setSt((prev) => ({
                                ...prev,
                                condicionOperador: e.target
                                  .value as EstadoEditor['condicionOperador'],
                              }))
                            }
                            className="px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                          >
                            <option value="==">== (igual a)</option>
                            <option value="!=">!= (distinto de)</option>
                            <option value="<">&lt; (menor que)</option>
                            <option value="<=">&lt;= (menor o igual)</option>
                            <option value=">=">&gt;= (mayor o igual)</option>
                            <option value=">">&gt; (mayor que)</option>
                            <option value="en">en (pertenece a lista)</option>
                          </select>

                          {valoresSugeridosCondicion ? (
                            <select
                              aria-label="Valor de comparación"
                              value={
                                valoresSugeridosCondicion.includes(
                                  st.condicionValor
                                )
                                  ? st.condicionValor
                                  : valoresSugeridosCondicion[0]
                              }
                              onChange={(e) =>
                                setSt((prev) => ({
                                  ...prev,
                                  condicionValor: e.target.value,
                                }))
                              }
                              className="px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                            >
                              {valoresSugeridosCondicion.map((val) => (
                                <option key={val} value={val}>
                                  {val}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <GuidedNumericOrFormula
                              id="ed-cond-val-guiado"
                              value={st.condicionValor}
                              compact
                              min={0}
                              max={30}
                              onChange={(val) =>
                                setSt((prev) => ({
                                  ...prev,
                                  condicionValor: val,
                                }))
                              }
                            />
                          )}
                        </>
                      )}
                    </div>

                    {validacionCondicion && (
                      <div
                        className={`text-[11px] font-medium ${
                          validacionCondicion.ok
                            ? 'text-emerald-700'
                            : 'text-red-700'
                        }`}
                      >
                        {validacionCondicion.ok ? '✓ ' : '⚠ '}
                        {validacionCondicion.msg}
                      </div>
                    )}
                  </div>
                ))}
            </div>

            {st.modo !== 'modificador' && st.modo !== 'aura' && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="ed-coste"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Coste previo obligatorio
                    </label>
                    <select
                      id="ed-coste"
                      value={st.tipoCoste}
                      onChange={(e) =>
                        setSt((prev) => ({
                          ...prev,
                          tipoCoste: e.target.value as EstadoEditor['tipoCoste'],
                        }))
                      }
                      className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                    >
                      <option value="ninguno">Sin coste previo</option>
                      <option value="DESTRUIRSE">
                        DESTRUIRSE (retirar este osito)
                      </option>
                      <option value="GASTAR">GASTAR (pagar recursos)</option>
                      <option value="CAMBIAR_CONTADOR">
                        Consumir contador propio
                      </option>
                    </select>
                  </div>

                  {st.tipoCoste === 'DESTRUIRSE' && (
                    <div>
                      <label
                        htmlFor="ed-coste-causa"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Causa del retiro
                      </label>
                      <select
                        id="ed-coste-causa"
                        value={st.costeCausa}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            costeCausa: e.target.value as CausaDestruccion,
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                      >
                        <option value="lanzamiento">lanzamiento</option>
                        <option value="sacrificio">sacrificio</option>
                        <option value="efecto">efecto</option>
                      </select>
                    </div>
                  )}

                  {st.tipoCoste === 'GASTAR' && (
                    <ExpressionFieldWithChips
                      id="ed-coste-cant"
                      label="Cantidad o fórmula de coste"
                      value={st.costeCantidadExpr || String(st.costeCantidad)}
                      chips={[
                        { label: '1', value: '1' },
                        { label: 'espíritu + 1', value: 'self.espiritu + 1' },
                        {
                          label: '×2 por compra',
                          value: '1 * potencia(2, self.compras_accion)',
                        },
                      ]}
                      onChange={(v) =>
                        setSt((prev) => ({
                          ...prev,
                          costeCantidadExpr: v,
                          costeCantidad: /^\d+$/.test(v)
                            ? Math.max(1, Number(v))
                            : prev.costeCantidad,
                        }))
                      }
                    />
                  )}

                  {st.tipoCoste === 'CAMBIAR_CONTADOR' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <PresetOrCustomSelect
                        id="ed-coste-cnt-nombre"
                        label="Nombre del contador"
                        value={st.costeContadorNombre}
                        presets={PRESETS_CONTADOR}
                        placeholder="Ej. energia_interna"
                        onChange={(v) =>
                          setSt((prev) => ({ ...prev, costeContadorNombre: v }))
                        }
                      />
                      <div>
                        <label
                          htmlFor="ed-coste-cnt"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Cargas a consumir
                        </label>
                        <input
                          id="ed-coste-cnt"
                          type="number"
                          min={1}
                          value={st.costeCantidad}
                          onChange={(e) =>
                            setSt((prev) => ({
                              ...prev,
                              costeCantidad: Math.max(1, Number(e.target.value)),
                            }))
                          }
                          className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {st.tipoCoste === 'GASTAR' && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-2">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={st.costeEscalar}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            costeEscalar: e.target.checked,
                          }))
                        }
                        className="rounded border-slate-300 text-blue-600"
                      />
                      Escalar precio multiplicando por cada compra
                    </label>
                    {st.costeEscalar && (
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label
                            htmlFor="ed-esc-factor"
                            className="block text-[11px] text-slate-600 mb-0.5"
                          >
                            Factor
                          </label>
                          <input
                            id="ed-esc-factor"
                            type="number"
                            min={1}
                            value={st.costeEscaladoFactor}
                            onChange={(e) =>
                              setSt((prev) => ({
                                ...prev,
                                costeEscaladoFactor: Math.max(
                                  1,
                                  Number(e.target.value)
                                ),
                              }))
                            }
                            className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="ed-esc-por"
                            className="block text-[11px] text-slate-600 mb-0.5"
                          >
                            Por
                          </label>
                          <select
                            id="ed-esc-por"
                            value={st.costeEscaladoPor}
                            onChange={(e) =>
                              setSt((prev) => ({
                                ...prev,
                                costeEscaladoPor: e.target.value as
                                  | 'osito'
                                  | 'jugador',
                              }))
                            }
                            className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md"
                          >
                            <option value="osito">osito</option>
                            <option value="jugador">jugador</option>
                          </select>
                        </div>
                        <div>
                          <label
                            htmlFor="ed-esc-rein"
                            className="block text-[11px] text-slate-600 mb-0.5"
                          >
                            Reinicio
                          </label>
                          <select
                            id="ed-esc-rein"
                            value={st.costeEscaladoReinicio}
                            onChange={(e) =>
                              setSt((prev) => ({
                                ...prev,
                                costeEscaladoReinicio: e.target.value as
                                  | 'turno'
                                  | 'partida'
                                  | 'nunca',
                              }))
                            }
                            className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md"
                          >
                            <option value="turno">turno</option>
                            <option value="partida">partida</option>
                            <option value="nunca">nunca</option>
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {(st.modo === 'regla' || st.modo === 'accion') && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
                {st.modo === 'regla' && (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={st.opcional}
                      onChange={(e) =>
                        setSt((prev) => ({ ...prev, opcional: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Opcional
                  </label>
                )}

                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={st.usarLimite}
                    onChange={(e) =>
                      setSt((prev) => ({
                        ...prev,
                        usarLimite: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-blue-600"
                  />
                  Con límite
                </label>

                {st.modo === 'regla' && (
                  <>
                    <div>
                      <label
                        htmlFor="ed-prioridad"
                        className="block text-[11px] font-medium text-slate-600 mb-0.5"
                      >
                        Prioridad
                      </label>
                      <input
                        id="ed-prioridad"
                        type="number"
                        value={st.prioridad}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            prioridad: Number(e.target.value),
                          }))
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="ed-visibilidad"
                        className="block text-[11px] font-medium text-slate-600 mb-0.5"
                      >
                        Visibilidad
                      </label>
                      <select
                        id="ed-visibilidad"
                        value={st.visibilidad}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            visibilidad: e.target.value as VisibilidadRegla,
                          }))
                        }
                        className="w-full px-2 py-1 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md"
                      >
                        <option value="privado">privado</option>
                        <option value="publico">publico</option>
                        <option value="atacante">atacante</option>
                      </select>
                    </div>
                  </>
                )}

                {st.usarLimite && (
                  <div className="col-span-2 sm:col-span-4 flex flex-wrap items-center gap-3 pt-1">
                    <span className="text-xs text-slate-600">Límite por osito:</span>
                    <input
                      aria-label="Máximo de disparos"
                      type="number"
                      min={1}
                      value={st.limiteMax}
                      onChange={(e) =>
                        setSt((prev) => ({
                          ...prev,
                          limiteMax: Math.max(1, Number(e.target.value)),
                        }))
                      }
                      className="w-16 px-2 py-1 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md"
                    />
                    <span className="text-xs text-slate-600">por</span>
                    <select
                      aria-label="Ámbito del límite"
                      value={st.limitePor}
                      onChange={(e) =>
                        setSt((prev) => ({
                          ...prev,
                          limitePor: e.target.value as
                            | 'accion'
                            | 'turno'
                            | 'partida',
                        }))
                      }
                      className="px-2 py-1 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md"
                    >
                      <option value="accion">accion</option>
                      <option value="turno">turno</option>
                      <option value="partida">partida</option>
                    </select>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* PASO 3: Efecto y Selector en cascada */}
          {st.modo !== 'modificador' && (
            <section
              aria-label="Paso 3: Efecto y selector de objetivo"
              className="p-5 space-y-4"
            >
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  {st.modo === 'aura'
                    ? '03. Magnitud y Alcance del Aura'
                    : '03. Efecto y Selección de Objetivos'}
                </h3>
                <span className="text-xs text-slate-500">
                  {st.modo === 'aura' ? 'Aura continua' : 'Efecto activo'}
                </span>
              </div>

              {st.modo === 'aura' ? (
                <div className="space-y-2">
                  <label
                    htmlFor="ed-cant-modo"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Magnitud del bono o ajuste continuo
                  </label>
                  <div className="flex flex-wrap gap-2 items-start">
                    <select
                      id="ed-cant-modo"
                      value={st.cantidadModo}
                      onChange={(e) =>
                        setSt((prev) => ({
                          ...prev,
                          cantidadModo: e.target
                            .value as EstadoEditor['cantidadModo'],
                        }))
                      }
                      className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                    >
                      <option value="fijo">Valor numérico fijo</option>
                      <option value="contar_adyacentes">
                        contar(ocupadas(adyacentes(self)))
                      </option>
                      <option value="expresion">Fórmula / expresión</option>
                    </select>
                    {st.cantidadModo === 'fijo' ? (
                      <input
                        aria-label="Valor numérico del aura"
                        type="number"
                        min={-10}
                        max={20}
                        value={st.cantidadNumero}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            cantidadNumero: Number(e.target.value),
                          }))
                        }
                        className="w-24 px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    ) : st.cantidadModo === 'expresion' ? (
                      <div className="flex-1 min-w-[240px]">
                        <ExpressionFieldWithChips
                          id="ed-cant-expr"
                          label="Fórmula de magnitud"
                          value={st.cantidadExpresion}
                          onChange={(v) =>
                            setSt((prev) => ({ ...prev, cantidadExpresion: v }))
                          }
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : (
                <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="ed-efecto"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Tipo de efecto
                  </label>
                  <select
                    id="ed-efecto"
                    value={st.tipoEfecto}
                    onChange={(e) =>
                      setSt((prev) => ({
                        ...prev,
                        tipoEfecto: e.target.value as TipoEfecto,
                      }))
                    }
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  >
                    {SPECS_EFECTOS_EDITOR.map((ef) => (
                      <option key={ef.tipo} value={ef.tipo}>
                        {ef.tipo}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-700">
                  <div>{specEfecto.resumen}</div>
                  <div className="text-slate-500 mt-1">
                    Precondición: {specEfecto.precondicion}
                  </div>
                </div>
              </div>

              {/* Parámetros dinámicos específicos del efecto elegido */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                {specEfecto.parametrosRelevantes.includes('recurso') && (
                  <PresetOrCustomSelect
                    id="ed-recurso"
                    label="Recurso"
                    value={st.recurso}
                    presets={PRESETS_RECURSO}
                    placeholder="Ej. polen"
                    onChange={(v) => setSt((prev) => ({ ...prev, recurso: v }))}
                  />
                )}

                {specEfecto.parametrosRelevantes.includes('gastar_todas') && (
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={st.gastarTodasAcciones}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            gastarTodasAcciones: e.target.checked,
                          }))
                        }
                        className="rounded border-slate-300 text-blue-600"
                      />
                      Gastar todas las acciones restantes (&quot;todas&quot;)
                    </label>
                  </div>
                )}

                {specEfecto.parametrosRelevantes.includes('cantidad') &&
                  !(
                    st.tipoEfecto === 'GASTAR_ACCIONES' && st.gastarTodasAcciones
                  ) && (
                    <div className="sm:col-span-2 space-y-2">
                      <label
                        htmlFor="ed-cant-modo"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Cantidad (valor fijo, conteo o fórmula)
                      </label>
                      <div className="flex flex-wrap gap-2 items-start">
                        <select
                          id="ed-cant-modo"
                          value={st.cantidadModo}
                          onChange={(e) =>
                            setSt((prev) => ({
                              ...prev,
                              cantidadModo: e.target
                                .value as EstadoEditor['cantidadModo'],
                            }))
                          }
                          className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                        >
                          <option value="fijo">Valor numérico fijo</option>
                          <option value="contar_adyacentes">
                            contar(ocupadas(adyacentes(self)))
                          </option>
                          <option value="expresion">Fórmula / expresión</option>
                        </select>
                        {st.cantidadModo === 'fijo' ? (
                          <input
                            aria-label="Valor numérico de cantidad"
                            type="number"
                            min={0}
                            value={st.cantidadNumero}
                            onChange={(e) =>
                              setSt((prev) => ({
                                ...prev,
                                cantidadNumero: Math.max(0, Number(e.target.value)),
                              }))
                            }
                            className="w-24 px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                          />
                        ) : st.cantidadModo === 'expresion' ? (
                          <div className="flex-1 min-w-[240px]">
                            <ExpressionFieldWithChips
                              id="ed-cant-expr"
                              label="Fórmula de cantidad"
                              value={st.cantidadExpresion}
                              onChange={(v) =>
                                setSt((prev) => ({ ...prev, cantidadExpresion: v }))
                              }
                            />
                          </div>
                        ) : null}
                      </div>
                    </div>
                  )}

                {specEfecto.parametrosRelevantes.includes('atributo') && (
                  <>
                    <div>
                      <label
                        htmlFor="ed-attr-mod"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Atributo a modificar
                      </label>
                      <select
                        id="ed-attr-mod"
                        value={st.atributoModificar}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            atributoModificar: e.target
                              .value as AtributoModificable,
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="dano">dano (daño base)</option>
                        <option value="vida">vida (vida actual)</option>
                        <option value="vida_max">vida_max (tope de vida)</option>
                        <option value="blindaje">blindaje (protección)</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="ed-attr-modo"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Operación
                      </label>
                      <select
                        id="ed-attr-modo"
                        value={st.modoModificar}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            modoModificar: e.target.value as 'sumar' | 'fijar',
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="sumar">sumar (+ / -)</option>
                        <option value="fijar">fijar (igual a valor)</option>
                      </select>
                    </div>
                  </>
                )}

                {specEfecto.parametrosRelevantes.includes('atributo_origen') && (
                  <>
                    <div>
                      <label
                        htmlFor="ed-dren-orig"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Atributo absorbido (origen)
                      </label>
                      <select
                        id="ed-dren-orig"
                        value={st.atributoOrigen}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            atributoOrigen: e.target.value as AtributoDrenable,
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="vida">vida</option>
                        <option value="dano">dano</option>
                        <option value="blindaje">blindaje</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="ed-dren-dest"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Atributo obtenido (destino)
                      </label>
                      <select
                        id="ed-dren-dest"
                        value={st.atributoDestino}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            atributoDestino: e.target
                              .value as AtributoDestinoDrenaje,
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="vida">vida</option>
                        <option value="dano">dano</option>
                        <option value="blindaje">blindaje</option>
                        <option value="cristal">cristal</option>
                      </select>
                    </div>
                  </>
                )}

                {specEfecto.parametrosRelevantes.includes('absorber') && (
                  <div>
                    <span className="block text-xs font-medium text-slate-700 mb-1.5">
                      Atributos absorbidos al devorar
                    </span>
                    <div className="flex flex-wrap gap-3">
                      {(['vida', 'dano', 'blindaje'] as const).map((attr) => (
                        <label
                          key={attr}
                          className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={st.absorberAtributos.includes(attr)}
                            onChange={() => toggleAbsorber(attr)}
                            className="rounded border-slate-300 text-blue-600"
                          />
                          {attr}
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {specEfecto.parametrosRelevantes.includes('color_robar') && (
                  <>
                    <div>
                      <label
                        htmlFor="ed-color-robar"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Color a robar
                      </label>
                      <select
                        id="ed-color-robar"
                        value={st.colorRobar}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            colorRobar: e.target.value as
                              | ColorCromatico
                              | 'aleatorio',
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="aleatorio">aleatorio</option>
                        <option value="rojo">rojo</option>
                        <option value="amarillo">amarillo</option>
                        <option value="azul">azul</option>
                      </select>
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={st.soloSiOcupada}
                          onChange={(e) =>
                            setSt((prev) => ({
                              ...prev,
                              soloSiOcupada: e.target.checked,
                            }))
                          }
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Solo si la casilla tiene osito
                      </label>
                    </div>
                  </>
                )}

                {specEfecto.parametrosRelevantes.includes('destino') && (
                  <PresetOrCustomSelect
                    id="ed-destino-sel"
                    label="Selector destinatario"
                    value={st.destinoSelector}
                    presets={PRESETS_SELECTOR_DESTINO}
                    validateAs="selector"
                    placeholder="Ej. ocupadas(adyacentes(self))"
                    onChange={(v) =>
                      setSt((prev) => ({ ...prev, destinoSelector: v }))
                    }
                  />
                )}

                {specEfecto.parametrosRelevantes.includes('modo_ataque') && (
                  <>
                    <div>
                      <label
                        htmlFor="ed-modo-ataque"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Modo de ataque
                      </label>
                      <select
                        id="ed-modo-ataque"
                        value={st.modoAtaque}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            modoAtaque: e.target.value as ModoAtaque,
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="directo">directo</option>
                        <option value="spray">spray (cuadro 3×3)</option>
                        <option value="aleatorio">aleatorio</option>
                      </select>
                    </div>
                    {st.modoAtaque === 'spray' && (
                      <div>
                        <label
                          htmlFor="ed-max-casillas"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Máximo casillas spray (1–9)
                        </label>
                        <input
                          id="ed-max-casillas"
                          type="number"
                          min={1}
                          max={9}
                          value={st.maxCasillasSpray}
                          onChange={(e) =>
                            setSt((prev) => ({
                              ...prev,
                              maxCasillasSpray: Math.min(
                                9,
                                Math.max(1, Number(e.target.value))
                              ),
                            }))
                          }
                          className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                        />
                      </div>
                    )}
                  </>
                )}

                {specEfecto.parametrosRelevantes.includes('dano') && (
                  <ExpressionFieldWithChips
                    id="ed-efecto-dano"
                    label="Daño (vacío = daño base del osito)"
                    value={st.danoEfecto}
                    allowEmpty
                    chips={[
                      { label: '1', value: '1' },
                      { label: 'self.dano', value: 'self.dano' },
                      { label: 'self.vida', value: 'self.vida' },
                      {
                        label: 'piso(self.vida / 2)',
                        value: 'piso(self.vida / 2)',
                      },
                    ]}
                    onChange={(v) => setSt((prev) => ({ ...prev, danoEfecto: v }))}
                  />
                )}

                {specEfecto.parametrosRelevantes.includes('osito_aparente') && (
                  <>
                    <div>
                      <label
                        htmlFor="ed-osito-aparente"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Osito aparente de la ilusión
                      </label>
                      <select
                        id="ed-osito-aparente"
                        value={st.ositoAparente}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            ositoAparente: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        {paqueteActivo.ositos
                          .filter((o) => !o.rey)
                          .map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.id}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div className="flex flex-col justify-end gap-1.5 pb-1">
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={st.suplantarReal}
                          onChange={(e) =>
                            setSt((prev) => ({
                              ...prev,
                              suplantarReal: e.target.checked,
                            }))
                          }
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Suplantar identidad del osito real en la casilla
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={st.disiparAlGolpe}
                          onChange={(e) =>
                            setSt((prev) => ({
                              ...prev,
                              disiparAlGolpe: e.target.checked,
                            }))
                          }
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Disipar sin efecto al recibir golpe o daño
                      </label>
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="ed-ilusion-secuela"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Efecto al disiparse la ilusión (al_disiparse)
                      </label>
                      <select
                        id="ed-ilusion-secuela"
                        value={st.ilusionAlDisiparse}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            ilusionAlDisiparse: e.target
                              .value as IlusionAlDisiparsePreset,
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="ninguno">Sin efecto al disiparse</option>
                        <option value="danar_rival">
                          Dañar 2 a 1 enemigo aleatorio (explosión)
                        </option>
                        <option value="generar_cristal">
                          Generar 1 cristal al disiparse
                        </option>
                        <option value="explotar_cruz">
                          Explotar en cruz de radio 1 (daño 1)
                        </option>
                      </select>
                    </div>
                  </>
                )}

                {specEfecto.parametrosRelevantes.includes('modo_condena') && (
                  <>
                    <div>
                      <label
                        htmlFor="ed-modo-condena"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Modo de condena
                      </label>
                      <select
                        id="ed-modo-condena"
                        value={st.modoCondena}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            modoCondena: e.target.value as ModoCondena,
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="ambas">ambas (colocar y fin turno)</option>
                        <option value="danar_al_colocar">danar_al_colocar</option>
                        <option value="exigir_vida_mayor_fin_turno">
                          exigir_vida_mayor_fin_turno
                        </option>
                      </select>
                    </div>
                    <div className="flex flex-col justify-end gap-1.5 pb-1">
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={st.impedirSiMenor}
                          onChange={(e) =>
                            setSt((prev) => ({
                              ...prev,
                              impedirSiMenor: e.target.checked,
                            }))
                          }
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Impedir colocar si vida &lt; condena
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={st.destruirSiPresente}
                          onChange={(e) =>
                            setSt((prev) => ({
                              ...prev,
                              destruirSiPresente: e.target.checked,
                            }))
                          }
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Destruir osito ya presente si vida insuficiente
                      </label>
                    </div>
                  </>
                )}

                {specEfecto.parametrosRelevantes.includes('colocar_hasta') && (
                  <div>
                    <label
                      htmlFor="ed-colocar-hasta"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Plazo en almacén (colocar_hasta)
                    </label>
                    <select
                      id="ed-colocar-hasta"
                      value={st.colocarHasta}
                      onChange={(e) =>
                        setSt((prev) => ({
                          ...prev,
                          colocarHasta: e.target
                            .value as EstadoEditor['colocarHasta'],
                        }))
                      }
                      className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                    >
                      <option value="hasta_accion">hasta_accion</option>
                      <option value="turno_siguiente">turno_siguiente</option>
                      <option value="indefinido">indefinido</option>
                    </select>
                  </div>
                )}

                {specEfecto.parametrosRelevantes.includes('delta_expr') && (
                  <ExpressionFieldWithChips
                    id="ed-delta-expr"
                    label="Variación de espíritu (delta)"
                    value={st.deltaExpresion}
                    chips={[
                      { label: '+1', value: '1' },
                      { label: '-1', value: '-1' },
                      { label: 'espíritu propio', value: 'self.espiritu' },
                    ]}
                    onChange={(v) =>
                      setSt((prev) => ({ ...prev, deltaExpresion: v }))
                    }
                  />
                )}

                {specEfecto.parametrosRelevantes.includes('osito') && (
                  <PresetOrCustomSelect
                    id="ed-osito-sec"
                    label="Selector de osito a lanzar o desplegar"
                    value={st.ositoSecundarioSelector}
                    presets={PRESETS_SELECTOR_OSITO_SECUNDARIO}
                    validateAs="selector"
                    placeholder="Ej. elegido(propio, almacen(propio), 1)"
                    onChange={(v) =>
                      setSt((prev) => ({ ...prev, ositoSecundarioSelector: v }))
                    }
                  />
                )}

                {specEfecto.parametrosRelevantes.includes('recurso_otorgado') && (
                  <PresetOrCustomSelect
                    id="ed-rec-neblina"
                    label="Recurso otorgado por neblina absorbida"
                    value={st.recursoOtorgadoNeblina}
                    presets={PRESETS_RECURSO_NEBLINA}
                    placeholder="Ej. cristal"
                    onChange={(v) =>
                      setSt((prev) => ({ ...prev, recursoOtorgadoNeblina: v }))
                    }
                  />
                )}

                {specEfecto.parametrosRelevantes.includes('duracion') && (
                  <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-700">
                        Duración temporal
                      </span>
                      {st.tipoEfecto !== 'CREAR_ILUSION' &&
                        st.tipoEfecto !== 'APLICAR_ESTADO' && (
                          <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={st.usarDuracionEfecto}
                              onChange={(e) =>
                                setSt((prev) => ({
                                  ...prev,
                                  usarDuracionEfecto: e.target.checked,
                                }))
                              }
                              className="rounded border-slate-300 text-blue-600"
                            />
                            Activar duración limitada
                          </label>
                        )}
                    </div>
                    {(st.usarDuracionEfecto ||
                      st.tipoEfecto === 'CREAR_ILUSION' ||
                      st.tipoEfecto === 'APLICAR_ESTADO') && (
                      <div className="grid grid-cols-2 gap-3">
                        <select
                          aria-label="Unidad de duración"
                          value={st.duracionUnidad}
                          onChange={(e) =>
                            setSt((prev) => ({
                              ...prev,
                              duracionUnidad: e.target
                                .value as DuracionTemporal['unidad'],
                            }))
                          }
                          className="px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md"
                        >
                          <option value="turnos_propios">turnos_propios</option>
                          <option value="turnos_rivales">turnos_rivales</option>
                          <option value="turnos_globales">turnos_globales</option>
                          <option value="acciones">acciones</option>
                          <option value="este_turno_o_siguiente">
                            este_turno_o_siguiente
                          </option>
                          <option value="hasta_accion">hasta_accion</option>
                        </select>
                        <input
                          aria-label="Cantidad de duración"
                          type="number"
                          min={1}
                          value={st.duracionCantidad}
                          onChange={(e) =>
                            setSt((prev) => ({
                              ...prev,
                              duracionCantidad: Math.max(
                                1,
                                Number(e.target.value)
                              ),
                            }))
                          }
                          className="px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md"
                        />
                      </div>
                    )}
                  </div>
                )}

                {specEfecto.parametrosRelevantes.includes('modo_transformar') && (
                  <>
                    <div>
                      <label
                        htmlFor="ed-trans-modo"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Modo de transformación
                      </label>
                      <select
                        id="ed-trans-modo"
                        value={st.transformarModo}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            transformarModo: e.target.value as 'con' | 'en',
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="con">
                          con (fusionar con otro tipo si hay receta)
                        </option>
                        <option value="en">en (cambiar a un tipo fijo)</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="ed-trans-tipo"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Osito ({st.transformarModo})
                      </label>
                      <select
                        id="ed-trans-tipo"
                        value={st.transformarTipo}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            transformarTipo: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        {paqueteActivo.ositos
                          .filter((o) => !o.rey)
                          .map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.id}
                            </option>
                          ))}
                      </select>
                    </div>
                  </>
                )}

                {specEfecto.parametrosRelevantes.includes('tipo_osito') && (
                  <div>
                    <label
                      htmlFor="ed-tipo-crear"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Tipo de osito a crear
                    </label>
                    <select
                      id="ed-tipo-crear"
                      value={st.tipoOsitoCrear}
                      onChange={(e) =>
                        setSt((prev) => ({
                          ...prev,
                          tipoOsitoCrear: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                    >
                      {paqueteActivo.ositos
                        .filter((o) => !o.rey)
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.id}
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                {specEfecto.parametrosRelevantes.includes('etiqueta') && (
                  <>
                    <PresetOrCustomSelect
                      id="ed-etiqueta"
                      label="Etiqueta"
                      value={st.etiqueta}
                      presets={presetsEtiquetas}
                      placeholder="Ej. escudo_lunar"
                      onChange={(v) =>
                        setSt((prev) => ({ ...prev, etiqueta: v }))
                      }
                    />
                    <div className="flex items-end pb-2">
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={st.siPosible}
                          onChange={(e) =>
                            setSt((prev) => ({
                              ...prev,
                              siPosible: e.target.checked,
                            }))
                          }
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Omitir sin fallo si ya no aplica (si_posible)
                      </label>
                    </div>
                  </>
                )}

                {specEfecto.parametrosRelevantes.includes('modulo') && (
                  <PresetOrCustomSelect
                    id="ed-modulo"
                    label="Módulo del paquete"
                    value={st.modulo}
                    presets={presetsModulos}
                    placeholder="Ej. protector"
                    onChange={(v) => setSt((prev) => ({ ...prev, modulo: v }))}
                  />
                )}

                {specEfecto.parametrosRelevantes.includes('estado_nombre') && (
                  <PresetOrCustomSelect
                    id="ed-estado-nombre"
                    label="Nombre del estado"
                    value={st.estadoNombre}
                    presets={PRESETS_ESTADO_NOMBRE}
                    placeholder="Ej. energizado"
                    onChange={(v) =>
                      setSt((prev) => ({ ...prev, estadoNombre: v }))
                    }
                  />
                )}

                {specEfecto.parametrosRelevantes.includes('explosivo') && (
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={st.explosivo}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            explosivo: e.target.checked,
                          }))
                        }
                        className="rounded border-slate-300 text-blue-600"
                      />
                      Impacto explosivo (+1 fuente de explosión)
                    </label>
                  </div>
                )}

                {specEfecto.parametrosRelevantes.includes('pagar_coste') && (
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={st.pagarCosteLanzamiento}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            pagarCosteLanzamiento: e.target.checked,
                          }))
                        }
                        className="rounded border-slate-300 text-blue-600"
                      />
                      Pagar coste de destrucción al lanzar
                    </label>
                  </div>
                )}

                {specEfecto.parametrosRelevantes.includes('alcance') && (
                  <div>
                    <label
                      htmlFor="ed-alcance"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Alcance ortogonal
                    </label>
                    <input
                      id="ed-alcance"
                      type="number"
                      min={1}
                      max={5}
                      value={st.alcanceMover}
                      onChange={(e) =>
                        setSt((prev) => ({
                          ...prev,
                          alcanceMover: Math.max(1, Number(e.target.value)),
                        }))
                      }
                      className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>
                )}

                {specEfecto.parametrosRelevantes.includes('duracion_neblina') && (
                  <>
                    <div>
                      <label
                        htmlFor="ed-neblina-dur"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Duración (turnos globales)
                      </label>
                      <input
                        id="ed-neblina-dur"
                        type="number"
                        min={1}
                        value={st.duracionNeblina}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            duracionNeblina: Math.max(1, Number(e.target.value)),
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="ed-neblina-fuente"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Fuente de neblina
                      </label>
                      <select
                        id="ed-neblina-fuente"
                        value={st.fuenteNeblina}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            fuenteNeblina: e.target.value as FuenteNeblina,
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="revelar">revelar (privada)</option>
                        <option value="impacto">impacto (pública)</option>
                        <option value="explosion">explosion (pública)</option>
                      </select>
                    </div>
                  </>
                )}

                {specEfecto.parametrosRelevantes.includes('origen') &&
                  st.tipoEfecto === 'DAÑAR' && (
                    <PresetOrCustomSelect
                      id="ed-origen-dano"
                      label="Origen del daño"
                      value={st.origenDano}
                      presets={PRESETS_ORIGEN_DANO}
                      placeholder="Ej. reflejo"
                      onChange={(v) =>
                        setSt((prev) => ({ ...prev, origenDano: v }))
                      }
                    />
                  )}

                {specEfecto.parametrosRelevantes.includes('anulable') &&
                  st.tipoEfecto === 'DAÑAR' && (
                    <div className="flex flex-col justify-end gap-1.5 pb-1">
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={st.anulable}
                          onChange={(e) =>
                            setSt((prev) => ({
                              ...prev,
                              anulable: e.target.checked,
                            }))
                          }
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Puede anularse en ventana de reacción (anulable)
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={st.generaImpacto}
                          onChange={(e) =>
                            setSt((prev) => ({
                              ...prev,
                              generaImpacto: e.target.checked,
                            }))
                          }
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Genera evento de impacto (genera_impacto)
                      </label>
                    </div>
                  )}

                {specEfecto.parametrosRelevantes.includes('causa') && (
                  <div>
                    <label
                      htmlFor="ed-causa-dest"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Causa de destrucción
                    </label>
                    <select
                      id="ed-causa-dest"
                      value={st.causaDestruccion}
                      onChange={(e) =>
                        setSt((prev) => ({
                          ...prev,
                          causaDestruccion: e.target.value as CausaDestruccion,
                        }))
                      }
                      className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                    >
                      <option value="efecto">efecto</option>
                      <option value="sacrificio">sacrificio</option>
                      <option value="lanzamiento">lanzamiento</option>
                      <option value="impacto">impacto</option>
                      <option value="explosion">explosion</option>
                    </select>
                  </div>
                )}

                {specEfecto.parametrosRelevantes.includes('contador_nombre') && (
                  <>
                    <PresetOrCustomSelect
                      id="ed-cnt-nombre"
                      label="Nombre del contador"
                      value={st.contadorNombre}
                      presets={PRESETS_CONTADOR}
                      placeholder="Ej. cargas_fuego"
                      onChange={(v) =>
                        setSt((prev) => ({ ...prev, contadorNombre: v }))
                      }
                    />
                    <div>
                      <label
                        htmlFor="ed-cnt-delta"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Delta (+ suma, - resta)
                      </label>
                      <input
                        id="ed-cnt-delta"
                        type="number"
                        value={st.deltaContador}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            deltaContador: Number(e.target.value),
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </>
                )}

                {specEfecto.parametrosRelevantes.includes('forma') && (
                  <>
                    <div>
                      <label
                        htmlFor="ed-exp-forma"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Forma del área
                      </label>
                      <select
                        id="ed-exp-forma"
                        value={st.formaExplotar}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            formaExplotar: e.target.value as FormaArea,
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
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
                        htmlFor="ed-exp-radio"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Radio
                      </label>
                      <input
                        id="ed-exp-radio"
                        type="number"
                        min={1}
                        max={4}
                        value={st.radioExplotar}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            radioExplotar: Math.max(1, Number(e.target.value)),
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </>
                )}
                {specEfecto.parametrosRelevantes.includes('dir_empujar') && (
                  <>
                    <div>
                      <label
                        htmlFor="ed-dir-empujar"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Dirección de empuje
                      </label>
                      <select
                        id="ed-dir-empujar"
                        value={st.dirEmpujar}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            dirEmpujar: e.target.value as DireccionCardinal,
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="arriba">arriba</option>
                        <option value="abajo">abajo</option>
                        <option value="izquierda">izquierda</option>
                        <option value="derecha">derecha</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="ed-n-empujar"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Casillas a empujar (n)
                      </label>
                      <input
                        id="ed-n-empujar"
                        type="number"
                        min={1}
                        max={6}
                        value={st.nEmpujar}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            nEmpujar: Math.max(1, Number(e.target.value)),
                          }))
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </>
                )}

                {specEfecto.parametrosRelevantes.includes('selector_b') && (
                  <PresetOrCustomSelect
                    id="ed-selector-b"
                    label="Segundo objetivo del intercambio (b)"
                    value={st.selectorB}
                    presets={PRESETS_SELECTOR_B}
                    validateAs="selector"
                    onChange={(v) => setSt((prev) => ({ ...prev, selectorB: v }))}
                  />
                )}

                {specEfecto.parametrosRelevantes.includes('jugador_turno') && (
                  <div>
                    <label
                      htmlFor="ed-jugador-turno"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Turno a saltar (jugador)
                    </label>
                    <select
                      id="ed-jugador-turno"
                      value={st.jugadorSaltarTurno}
                      onChange={(e) =>
                        setSt((prev) => ({
                          ...prev,
                          jugadorSaltarTurno: e.target.value as AmbitoJugador,
                        }))
                      }
                      className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                    >
                      <option value="rival">rival (salta el próximo turno del oponente)</option>
                      <option value="propio">propio (salta el propio próximo turno)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Segundo efecto encadenado + Envoltura condicional SI */}
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div>
                  <label
                    htmlFor="ed-efecto-sec"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Efecto encadenado adicional (opcional)
                  </label>
                  <select
                    id="ed-efecto-sec"
                    value={st.efectoSecundario}
                    onChange={(e) =>
                      setSt((prev) => ({
                        ...prev,
                        efectoSecundario: e.target
                          .value as EfectoSecundarioPreset,
                      }))
                    }
                    className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="ninguno">Sin efecto encadenado</option>
                    <option value="gastar_todas_acciones">
                      GASTAR_ACCIONES(todas) — consume las acciones restantes
                    </option>
                    <option value="generar_cristal">
                      GENERAR(cristal, 1) — suma 1 cristal adicional
                    </option>
                    <option value="blindaje_self">
                      AÑADIR_BLINDAJE(self, 1) — +1 blindaje propio
                    </option>
                    <option value="dano_self_temporal">
                      MODIFICAR_ATRIBUTO(self, dano +1, 1 turno)
                    </option>
                    <option value="mod_dano_adyacentes">
                      MODIFICAR_ATRIBUTO(ocupadas(adyacentes(self)), dano +1, 1 turno)
                    </option>
                    <option value="revelar_rival">
                      REVELAR(aleatorio(1, tablero(rival)))
                    </option>
                  </select>
                </div>

                {/* Envolver efectos en condicional SI (ramas entonces / sino) */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(st.envolverEnSi)}
                      onChange={(e) =>
                        setSt((prev) => ({
                          ...prev,
                          envolverEnSi: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Envolver efectos en condicional SI (entonces / sino)
                  </label>

                  {st.envolverEnSi && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <ExpressionFieldWithChips
                          id="ed-si-cond"
                          label="Condición del SI"
                          value={st.siCondicion ?? ''}
                          chips={[
                            { label: 'blindaje < 2', value: 'self.blindaje < 2' },
                            { label: 'vida >= 3', value: 'self.vida >= 3' },
                            {
                              label: 'turno par',
                              value: 'mod(turno.numero, 2) == 0',
                            },
                          ]}
                          onChange={(v) =>
                            setSt((prev) => ({ ...prev, siCondicion: v }))
                          }
                        />
                        {validacionSiCondicion && (
                          <div
                            className={`text-[11px] font-medium mt-1 ${
                              validacionSiCondicion.ok
                                ? 'text-emerald-700'
                                : 'text-red-700'
                            }`}
                          >
                            {validacionSiCondicion.ok ? '✓ ' : '⚠ '}
                            {validacionSiCondicion.msg}
                          </div>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="ed-si-sino"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Rama alternativa (sino, opcional)
                        </label>
                        <select
                          id="ed-si-sino"
                          value={st.siSinoPreset ?? 'ninguno'}
                          onChange={(e) =>
                            setSt((prev) => ({
                              ...prev,
                              siSinoPreset: e.target
                                .value as EfectoSecundarioPreset,
                            }))
                          }
                          className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                        >
                          <option value="ninguno">Sin rama alternativa</option>
                          <option value="generar_cristal">
                            GENERAR(cristal, 1)
                          </option>
                          <option value="blindaje_self">
                            AÑADIR_BLINDAJE(self, 1)
                          </option>
                          <option value="dano_self_temporal">
                            MODIFICAR_ATRIBUTO(self, dano +1, 1 turno)
                          </option>
                          <option value="revelar_rival">
                            REVELAR(aleatorio(1, tablero(rival)))
                          </option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </div>
                </>
              )}

              {/* Sub-constructor visual de Selectores en capas */}
              {necesitaSelector && (
                <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="text-xs font-semibold text-slate-900">
                      Constructor visual del Selector (tubería de conjuntos)
                    </h4>
                    <span className="text-xs font-mono text-blue-700 truncate">
                      {selectorCompilado}
                    </span>
                  </div>

                  {/* Capa 1, 2, 3: Origen, Proyección / Filtro, Selección */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label
                        htmlFor="sel-origen"
                        className="block text-[11px] font-medium text-slate-600 mb-1"
                      >
                        1. Conjunto base
                      </label>
                      <select
                        id="sel-origen"
                        value={st.selector.origenBase}
                        onChange={(e) =>
                          actualizarSelector({
                            origenBase: e.target
                              .value as EstadoSelectorVisual['origenBase'],
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="self">self (este osito)</option>
                        {st.modo === 'accion' && (
                          <option value="$objetivo">
                            $objetivo (objetivo de acción)
                          </option>
                        )}
                        <option value="$it">$it (elemento de bucle)</option>
                        <option value="$creado">$creado (recién creado)</option>
                        <option value="$elegido">$elegido (elección actual)</option>
                        <option value="adyacentes(self)">
                          adyacentes(self)
                        </option>
                        <option value="diagonales(self)">
                          diagonales(self)
                        </option>
                        <option value="area(self)">area(self, ...)</option>
                        <option value="spray(self)">spray 3×3 (máx 9)</option>
                        <option value="tablero(propio)">tablero(propio)</option>
                        <option value="tablero(rival)">tablero(rival)</option>
                        <option value="almacen(propio)">almacen(propio)</option>
                        <option value="almacen(rival)">almacen(rival)</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="sel-filtro"
                        className="block text-[11px] font-medium text-slate-600 mb-1"
                      >
                        2. Filtro espacial / estado
                      </label>
                      <select
                        id="sel-filtro"
                        value={st.selector.filtroContenido}
                        onChange={(e) =>
                          actualizarSelector({
                            filtroContenido: e.target
                              .value as EstadoSelectorVisual['filtroContenido'],
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="ninguno">Sin filtro</option>
                        <option value="ocupadas">ocupadas()</option>
                        <option value="vacias">vacias()</option>
                        <option value="despejadas">despejadas()</option>
                        <option value="nubladas">nubladas()</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="sel-proyeccion"
                        className="block text-[11px] font-medium text-slate-600 mb-1"
                      >
                        Proyección espejo / borde
                      </label>
                      <select
                        id="sel-proyeccion"
                        value={st.selector.proyeccion ?? 'ninguna'}
                        onChange={(e) =>
                          actualizarSelector({
                            proyeccion: e.target.value as
                              | 'ninguna'
                              | 'espejo'
                              | 'borde',
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="ninguna">Sin proyección</option>
                        <option value="espejo">
                          espejo() — tablero contrario
                        </option>
                        <option value="borde">
                          borde() — perímetro / bordes
                        </option>
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label
                        htmlFor="sel-seleccion"
                        className="block text-[11px] font-medium text-slate-600 mb-1"
                      >
                        5. Modo de selección
                      </label>
                      <select
                        id="sel-seleccion"
                        value={st.selector.seleccion}
                        onChange={(e) =>
                          actualizarSelector({
                            seleccion: e.target
                              .value as EstadoSelectorVisual['seleccion'],
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="todos">Todo el conjunto</option>
                        <option value="elegido">elegido() (decisión)</option>
                        <option value="aleatorio">aleatorio() (7.10)</option>
                      </select>
                    </div>
                  </div>

                  {/* Capa 3 & 4: Filtro semántico, filtro numérico (filtrar) y ordenación (minimo_por / maximo_por / ordenar_por) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <div>
                      <label
                        htmlFor="sel-semantica"
                        className="block text-[11px] font-medium text-slate-600 mb-1"
                      >
                        3. Filtro por etiqueta o tipo (opcional)
                      </label>
                      <div className="flex gap-2">
                        <select
                          id="sel-semantica"
                          value={st.selector.filtroSemantica}
                          onChange={(e) =>
                            actualizarSelector({
                              filtroSemantica: e.target
                                .value as EstadoSelectorVisual['filtroSemantica'],
                              filtroSemanticaValor:
                                e.target.value === 'de_tipo'
                                  ? paqueteActivo.ositos[0]?.id ?? 'rojo'
                                  : 'inflamable',
                            })
                          }
                          className="px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                        >
                          <option value="ninguno">Ninguno</option>
                          <option value="con_etiqueta">con_etiqueta()</option>
                          <option value="de_tipo">de_tipo()</option>
                        </select>

                        {st.selector.filtroSemantica !== 'ninguno' && (
                          <select
                            aria-label="Valor de filtro semántico"
                            value={st.selector.filtroSemanticaValor}
                            onChange={(e) =>
                              actualizarSelector({
                                filtroSemanticaValor: e.target.value,
                              })
                            }
                            className="flex-1 px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md"
                          >
                            {st.selector.filtroSemantica === 'con_etiqueta'
                              ? presetsEtiquetas.map((et) => (
                                  <option key={et.value} value={et.value}>
                                    {et.value}
                                  </option>
                                ))
                              : paqueteActivo.ositos.map((o) => (
                                  <option key={o.id} value={o.id}>
                                    {o.id}
                                  </option>
                                ))}
                          </select>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="sel-orden-sel"
                        className="block text-[11px] font-medium text-slate-600 mb-1"
                      >
                        4. Orden o extremo numérico (minimo_por / maximo_por)
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        <select
                          id="sel-orden-sel"
                          value={st.selector.ordenSeleccion ?? 'ninguno'}
                          onChange={(e) =>
                            actualizarSelector({
                              ordenSeleccion: e.target
                                .value as EstadoSelectorVisual['ordenSeleccion'],
                            })
                          }
                          className="flex-1 min-w-[120px] px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md"
                        >
                          <option value="ninguno">Sin ordenar</option>
                          <option value="minimo_por">minimo_por (menor)</option>
                          <option value="maximo_por">maximo_por (mayor)</option>
                          <option value="ordenar_asc">
                            ordenar_por asc (menor a mayor)
                          </option>
                          <option value="ordenar_desc">
                            ordenar_por desc (mayor a menor)
                          </option>
                        </select>

                        {st.selector.ordenSeleccion &&
                          st.selector.ordenSeleccion !== 'ninguno' && (
                            <>
                              <select
                                aria-label="Atributo de ordenación"
                                value={st.selector.ordenAtributo ?? 'vida'}
                                onChange={(e) =>
                                  actualizarSelector({
                                    ordenAtributo: e.target
                                      .value as AtributoFiltroSelector,
                                  })
                                }
                                className="px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md"
                              >
                                {ATRIBUTOS_FILTRO_SELECTOR.map((a) => (
                                  <option key={a} value={a}>
                                    {a}
                                  </option>
                                ))}
                              </select>
                              <select
                                aria-label="Cantidad límite de ordenación (N)"
                                value={st.selector.ordenCantidad ?? '1'}
                                onChange={(e) =>
                                  actualizarSelector({
                                    ordenCantidad: e.target.value,
                                  })
                                }
                                className="px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md"
                              >
                                <option value="1">1</option>
                                <option value="2">2</option>
                                <option value="3">3</option>
                                <option value="todos">todos</option>
                                <option value="self.espiritu">self.espiritu</option>
                                <option value="turno.cristales_generados">
                                  turno.cristales_generados
                                </option>
                              </select>
                            </>
                          )}
                      </div>
                    </div>

                    <div className="sm:col-span-2 pt-2 border-t border-slate-200 space-y-2">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(st.selector.filtroNumericoActivo)}
                          onChange={(e) =>
                            actualizarSelector({
                              filtroNumericoActivo: e.target.checked,
                            })
                          }
                          className="rounded border-slate-300 text-blue-600"
                        />
                        Aplicar filtro numérico sobre atributos (filtrar)
                      </label>

                      {st.selector.filtroNumericoActivo && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-start">
                          <select
                            aria-label="Atributo numérico del filtro"
                            value={st.selector.filtroNumericoAtributo ?? 'vida'}
                            onChange={(e) =>
                              actualizarSelector({
                                filtroNumericoAtributo: e.target
                                  .value as AtributoFiltroSelector,
                              })
                            }
                            className="px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md"
                          >
                            {ATRIBUTOS_FILTRO_SELECTOR.map((a) => (
                              <option key={a} value={a}>
                                {ETIQUETAS_ATRIBUTO_FILTRO[a]}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label="Comparación del filtro numérico"
                            value={st.selector.filtroNumericoOperador ?? '>='}
                            onChange={(e) =>
                              actualizarSelector({
                                filtroNumericoOperador: e.target
                                  .value as EstadoSelectorVisual['filtroNumericoOperador'],
                              })
                            }
                            className="px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md"
                          >
                            <option value=">=">&gt;= (al menos)</option>
                            <option value=">">&gt; (mayor que)</option>
                            <option value="==">== (igual a)</option>
                            <option value="!=">!= (distinto de)</option>
                            <option value="<=">&lt;= (como mucho)</option>
                            <option value="<">&lt; (menor que)</option>
                          </select>

                          <GuidedNumericOrFormula
                            id="sel-filtro-num-val"
                            value={st.selector.filtroNumericoValor ?? '1'}
                            compact
                            min={0}
                            max={20}
                            onChange={(val) =>
                              actualizarSelector({ filtroNumericoValor: val })
                            }
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {st.selector.origenBase === 'area(self)' && (
                    <div className="grid grid-cols-3 gap-2.5 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                      <select
                        aria-label="Forma del selector area"
                        value={st.selector.areaForma}
                        onChange={(e) =>
                          actualizarSelector({
                            areaForma: e.target.value as FormaArea,
                          })
                        }
                        className="px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md"
                      >
                        {FORMAS_AREA.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                      <input
                        aria-label="Radio del selector area"
                        type="number"
                        min={1}
                        max={4}
                        value={st.selector.areaRadio}
                        onChange={(e) =>
                          actualizarSelector({
                            areaRadio: Math.max(1, Number(e.target.value)),
                          })
                        }
                        className="px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md"
                      />
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={st.selector.areaCentro}
                          onChange={(e) =>
                            actualizarSelector({ areaCentro: e.target.checked })
                          }
                          className="rounded border-slate-300 text-blue-600"
                        />
                        centro
                      </label>
                    </div>
                  )}

                  {st.selector.origenBase === 'spray(self)' && (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                      <ExpressionFieldWithChips
                        id="sel-spray-expr"
                        label="Número de casillas del spray (máximo 9)"
                        value={
                          st.selector.sprayCantidadExpr ?? 'min(self.dano, 9)'
                        }
                        chips={[
                          { label: 'min(self.dano, 9)', value: 'min(self.dano, 9)' },
                          {
                            label: 'min(self.espiritu + 1, 9)',
                            value: 'min(self.espiritu + 1, 9)',
                          },
                          { label: '3 casillas', value: '3' },
                        ]}
                        onChange={(v) =>
                          actualizarSelector({ sprayCantidadExpr: v })
                        }
                      />
                    </div>
                  )}

                  {st.selector.seleccion !== 'todos' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-slate-50 border border-slate-200 rounded-lg p-2.5 items-start">
                      <div className={st.selector.seleccion === 'aleatorio' ? 'sm:col-span-3' : ''}>
                        <GuidedNumericOrFormula
                          id="sel-cant"
                          label="Cantidad (n o expresión)"
                          compact
                          min={1}
                          max={9}
                          value={
                            st.selector.seleccionCantidadExpr?.trim()
                              ? st.selector.seleccionCantidadExpr
                              : String(st.selector.seleccionCantidad)
                          }
                          onChange={(raw) => {
                            if (/^\d+$/.test(raw.trim())) {
                              actualizarSelector({
                                seleccionCantidad: Math.max(1, Number(raw)),
                                seleccionCantidadExpr: '',
                              });
                            } else {
                              actualizarSelector({
                                seleccionCantidadExpr: raw,
                              });
                            }
                          }}
                        />
                      </div>

                      {st.selector.seleccion === 'elegido' && (
                        <>
                          <div>
                            <label
                              htmlFor="sel-quien"
                              className="block text-[11px] text-slate-600 mb-0.5"
                            >
                              Quién decide
                            </label>
                            <select
                              id="sel-quien"
                              value={st.selector.seleccionQuien}
                              onChange={(e) =>
                                actualizarSelector({
                                  seleccionQuien: e.target.value as
                                    | 'propio'
                                    | 'rival',
                                })
                              }
                              className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md"
                            >
                              <option value="propio">propio</option>
                              <option value="rival">rival</option>
                            </select>
                          </div>

                          <div>
                            <label
                              htmlFor="sel-orden"
                              className="block text-[11px] text-slate-600 mb-0.5"
                            >
                              Orden de filtro
                            </label>
                            <select
                              id="sel-orden"
                              value={st.selector.ordenFiltroElegido}
                              onChange={(e) =>
                                actualizarSelector({
                                  ordenFiltroElegido: e.target
                                    .value as EstadoSelectorVisual['ordenFiltroElegido'],
                                })
                              }
                              className="w-full px-2 py-1 text-xs bg-white border border-slate-200 rounded-md"
                            >
                              <option value="filtrar_antes_de_elegir">
                                Filtrar primero (visible)
                              </option>
                              <option value="elegir_a_ciegas_y_filtrar">
                                Elegir a ciegas, filtrar luego
                              </option>
                            </select>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  <p className="text-xs text-slate-600">
                    <strong className="font-medium text-slate-800">
                      Lectura del selector:
                    </strong>{' '}
                    {descripcionSelector}.
                  </p>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Columna derecha: Lectura conceptual en tiempo real + JSON + Validación 11.4 */}
        <aside
          aria-label="Resultado conceptual y JSON generado"
          className="lg:col-span-5 space-y-4 lg:sticky lg:top-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900">
                Lectura conceptual resultante
              </h3>
              <span
                className={`text-xs font-medium ${
                  validacionEnVivo.valido ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {validacionEnVivo.valido
                  ? 'Contrato 11.4 válido'
                  : `${validacionEnVivo.diagnosticos.length} error(es) 11.4`}
              </span>
            </div>
            <p className="text-sm text-slate-900 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
              {explicacionConceptual}
            </p>

            {!validacionEnVivo.valido && (
              <ul className="space-y-1.5 pt-1">
                {validacionEnVivo.diagnosticos.map((d, i) => (
                  <li
                    key={`${d.codigo}-${i}`}
                    className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5"
                  >
                    <strong className="font-mono">{d.codigo}:</strong>{' '}
                    {d.mensaje}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900">
                Estructura declarativa JSON generada
              </h3>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(
                    JSON.stringify(artefactoGenerado, null, 2)
                  );
                  setJsonCopiado(true);
                  setTimeout(() => setJsonCopiado(false), 1600);
                }}
                className="text-xs font-medium text-blue-700 hover:text-blue-900"
              >
                {jsonCopiado ? '✓ Copiado' : 'Copiar pieza'}
              </button>
            </div>
            <pre className="p-3.5 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono whitespace-pre-wrap break-words leading-relaxed max-h-[420px] overflow-y-auto">
              {JSON.stringify(artefactoGenerado, null, 2)}
            </pre>
          </div>
        </aside>
      </div>

      {/* Compositor completo de ositos y exportación/importación sin dependencias */}
      <OsitoPackageBuilder
        paqueteActivo={paqueteActivo}
        onCambiarPaquete={setPaqueteActivo}
        artefactoActual={artefactoGenerado}
        modoActual={st.modo}
      />
    </div>
  );
}
