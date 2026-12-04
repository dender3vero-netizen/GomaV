/**
 * Vocabulario del motor de Ositos de Goma (Especificación ejecutable v1.1).
 *
 * Define de forma estricta y sin ambigüedad todas las piezas del vocabulario
 * declarativo del motor: anatomía de reglas, acciones activas, eventos,
 * selectores, áreas geométricas, condiciones/expresiones, efectos,
 * modificadores de resolución, neblina/Rey, esquema de datos y contrato de extensión.
 */

// ---------------------------------------------------------------------------
// 1. Identificadores primitivos y constantes del vocabulario
// ---------------------------------------------------------------------------

/** Identificador de jugador en la partida. */
export type JugadorId = 'J1' | 'J2';

/** Ámbito relativo de jugador usado en selectores y filtros. */
export type AmbitoJugador = 'propio' | 'rival' | 'dueno';

/** Versión mayor soportada del esquema de paquetes de datos (cap. 5.6 / 11.4). */
export const ESQUEMA_MAYOR_SOPORTADO = 2 as const;

/** Fuentes de visibilidad que pueden disipar neblina (6.7 / 7.11). */
export const FUENTES_NEBLINA = ['impacto', 'explosion', 'revelar'] as const;
export type FuenteNeblina = (typeof FUENTES_NEBLINA)[number];

/** Atributos visibles de un osito en una casilla despejada (3 / 6.7). */
export const ATRIBUTOS_NEBLINA = [
  'tipo',
  'vida',
  'blindaje',
  'etiquetas',
  'modulos',
] as const;
export type AtributoNeblina = (typeof ATRIBUTOS_NEBLINA)[number];

/** Formas geométricas soportadas para áreas alrededor de una casilla (6.3). */
export const FORMAS_AREA = [
  'cruz',
  'cuadro',
  'cuadro_sin_esquinas',
  'fila',
  'columna',
] as const;
export type FormaArea = (typeof FORMAS_AREA)[number];

/** Direcciones cardinales ortogonales sobre el tablero (para EMPUJAR). */
export const DIRECCIONES_CARDINALES = [
  'arriba',
  'abajo',
  'izquierda',
  'derecha',
] as const;
export type DireccionCardinal = (typeof DIRECCIONES_CARDINALES)[number];

/** Causas posibles de destrucción o retiro de un osito (2 / 7.7 / 7.9). */
export const CAUSAS_DESTRUCCION = [
  'impacto',
  'explosion',
  'sacrificio',
  'lanzamiento',
  'efecto',
] as const;
export type CausaDestruccion = (typeof CAUSAS_DESTRUCCION)[number];

/** Causas válidas para `destruccion_enemiga.causas` (3 / 7.7). */
export type CausaDestruccionEnemiga = Exclude<CausaDestruccion, 'lanzamiento'>;

/** Composición tricolor [Rojo, Amarillo, Azul] de un osito de la rueda (5.3). */
export type ComposicionRAB = readonly [number, number, number];

/** Nivel cromático en la rueda (informativo/derivado). */
export type NivelCromatico = 'primario' | 'secundario' | 'terciario' | 'especial';

// ---------------------------------------------------------------------------
// 2. Anatomía de una regla (6.1) y Eventos (6.2)
// ---------------------------------------------------------------------------

/** Todos los eventos del vocabulario del motor (6.2 + extensiones). */
export const EVENTOS_VOCABULARIO = [
  'INICIO_TURNO',
  'FIN_TURNO',
  'AL_COLOCAR',
  'AL_TRANSFORMARSE',
  'AL_MOVERSE',
  'AL_LANZAR',
  'AL_SER_ATACADO',
  'AL_SER_IMPACTADO',
  'AL_IMPACTO_ADYACENTE',
  'AL_IMPACTO_FALLIDO',
  'AL_RECIBIR_DAÑO',
  'AL_ALCANZAR_UMBRAL',
  'AL_DESTRUIRSE',
  'AL_DESTRUIR_ENEMIGO',
  'AL_GANAR_RECURSO',
  'AL_DISIPARSE_ILUSION',
] as const;
export type EventoId = (typeof EVENTOS_VOCABULARIO)[number];

/** Eventos cuya semántica está fijada y lista para usarse (todos activados). */
export const EVENTOS_RESERVADOS: ReadonlySet<EventoId> = new Set();

/** De quién es el evento respecto al osito dueño de la regla (6.1 / 6.2). */
export const SUJETOS_EVENTO = [
  'self',
  'adyacente',
  'propio',
  'enemigo',
  'cualquiera',
] as const;
export type SujetoEvento = (typeof SUJETOS_EVENTO)[number];

/** Zona desde la que un osito puede escuchar o activar una regla. */
export const ZONAS_REGLA = ['tablero', 'almacen', 'fuera_tablero', 'cualquiera'] as const;
export type ZonaRegla = (typeof ZONAS_REGLA)[number];

/** Filtro de turno exclusivo para `INICIO_TURNO` y `FIN_TURNO` (6.2). */
export type InicioTurnoDe = 'propio' | 'rival' | 'cualquiera';

/** Qué ve el rival cuando se dispara una regla o acción (6.1 / 8.2). */
export const VISIBILIDADES_REGLA = ['privado', 'publico', 'atacante'] as const;
export type VisibilidadRegla = (typeof VISIBILIDADES_REGLA)[number];

/** Límite de disparos de una regla o acción por osito (6.1 / 7.4). */
export interface LimiteRegla {
  por: 'accion' | 'turno' | 'partida';
  max: number;
}

/** Duración para estados, ilusiones, condenas y bonos temporales (6.1). */
export interface DuracionTemporal {
  unidad:
    | 'turnos_propios'
    | 'turnos_rivales'
    | 'turnos_globales'
    | 'acciones'
    | 'este_turno_o_siguiente'
    | 'hasta_accion';
  cantidad: number;
}

/** Cadena DSL de selector (ej. "ocupadas(adyacentes(self))"). */
export type SelectorDSL = string;

/** Cadena DSL de expresión booleana o numérica (ej. "self.blindaje < 2"). */
export type ExpresionDSL = string;

/**
 * Regla reactiva evento -> efectos (6.1).
 * Un osito es una lista de estas reglas junto con sus acciones activas y módulos.
 */
export interface Regla {
  /** Qué evento dispara la regla (6.2). */
  evento: EventoId;
  /** De quién es el evento. Por defecto `'self'`. */
  sujeto?: SujetoEvento;
  /** Solo para `INICIO_TURNO` / `FIN_TURNO`: `'propio'` (por defecto), `'rival'` o `'cualquiera'`. */
  de?: InicioTurnoDe;
  /** Zona desde donde escucha la regla (`'tablero'` por defecto). */
  zona?: ZonaRegla;
  /** Expresión booleana (6.4). Si es falsa, la regla no se ejecuta. */
  condicion?: ExpresionDSL;
  /** Efectos que se pagan antes. Si alguno no se puede pagar, la regla no se ejecuta. */
  costes?: Efecto[];
  /** Lista ordenada de efectos (6.5). */
  efectos: Efecto[];
  /** Si es `true`, el dueño decide al resolver si la ejecuta (9.4). */
  opcional?: boolean;
  /** Orden de resolución: el menor reacciona antes. Por defecto `0`. */
  prioridad?: number;
  /** Tope de disparos por osito en el ámbito indicado. */
  limite?: LimiteRegla;
  /** Declara que la omisión de un efecto por precondición es esperada (6.5). */
  si_posible?: boolean;
  /** Solo para estados y módulos temporales. */
  duracion?: DuracionTemporal;
  /** Qué ve el rival: `'privado'` (por defecto), `'publico'` o `'atacante'`. */
  visibilidad?: VisibilidadRegla;
}

/**
 * Acción activa declarada por un osito (6.1).
 * Es una regla sin `evento`, con `id` y `objetivo`, ejecutada por el jugador mediante `ACCION`.
 */
export interface AccionActiva {
  /** Identificador de la acción (ej. `"LANZAR"`). */
  id: string;
  /** Selector de objetivos legales para la acción (ej. `"elegido(propio, tablero(rival))"`). */
  objetivo: SelectorDSL;
  /** Condición opcional para que la acción sea legal (7.3). */
  condicion?: ExpresionDSL;
  /** Tope de ejecuciones por osito (ej. comprar 1 acción por osito por turno). */
  limite?: LimiteRegla;
  /** Si la acción consume 1 acción de turno (por defecto `true`). */
  consume_accion?: boolean;
  /** Costes que paga el osito o jugador antes de resolver los efectos. */
  costes?: Efecto[];
  /** Efectos ejecutados en orden al resolver la acción. */
  efectos: Efecto[];
  /** Visibilidad pública o privada de la acción (8.2). */
  visibilidad?: VisibilidadRegla;
}

/**
 * Regla global del paquete de datos (ej. `explosion` en 5.6).
 */
export interface ReglaGlobal {
  id: string;
  evento: EventoId;
  sujeto?: SujetoEvento;
  condicion?: ExpresionDSL;
  /** Expresiones booleanas cuyas ocurrencias verdaderas suman fuentes (ej. explosión). */
  fuentes?: ExpresionDSL[];
  /** Definición paramétrica de área cuando la regla global proyecta un área. */
  forma?: {
    tipo: FormaArea;
    radio: ExpresionDSL | number;
    centro: boolean;
  };
  prioridad?: number;
  limite?: LimiteRegla;
  visibilidad?: VisibilidadRegla;
  efectos: Efecto[];
}

// ---------------------------------------------------------------------------
// 3. Modificadores de resolución (6.6)
// ---------------------------------------------------------------------------

/** Puntos de enganche oficiales del pipeline de resolución (6.6). */
export const HOOKS_MODIFICADOR = [
  'impacto.declarar',
  'impacto.reaccionar',
  'impacto.conectar',
  'dano.aplicar',
  'destruccion.confirmar',
  'recurso.generar',
  'movimiento.aplicar',
  'coste.calcular',
  'aura.atributos',
] as const;
export type HookModificador = (typeof HOOKS_MODIFICADOR)[number];

/**
 * Regla que intercepta un paso de resolución y altera sus parámetros
 * (prevenir, sustituir, aumentar o reducir) antes de aplicarlo (6.6).
 * No genera eventos propios.
 */
export interface ModificadorResolucion {
  id: string;
  hook: HookModificador;
  condicion?: ExpresionDSL;
  /** Transformación aplicada al contexto del hook (ej. `"absorber(objetivo.blindaje)"`). */
  modifica: string;
  /** Orden ascendente entre modificadores del mismo hook (desempate por orden de tablero). */
  prioridad?: number;
}

/**
 * Aura continua pasiva declarada por un osito mientras permanece en juego.
 * No dispara eventos propios y recalcula el atributo objetivo de forma declarativa.
 */
export interface ReglaAura {
  id: string;
  objetivo: SelectorDSL;
  atributo: AtributoModificable | 'coste' | 'coste_fusion';
  cantidad: CantidadExpr;
  condicion?: ExpresionDSL;
}

// ---------------------------------------------------------------------------
// 4. Selectores y áreas (6.3 y 6.7)
// ---------------------------------------------------------------------------

/** Nombres de funciones selectoras válidas en el DSL. */
export const SELECTORES_FUNCION = [
  'tablero',
  'almacen',
  'adyacentes',
  'diagonales',
  'espejo',
  'borde',
  'area',
  'spray',
  'ocupadas',
  'vacias',
  'con_etiqueta',
  'de_tipo',
  'despejadas',
  'nubladas',
  'filtrar',
  'minimo_por',
  'maximo_por',
  'ordenar_por',
  'elegido',
  'aleatorio',
  'union',
  'interseccion',
  'menos',
] as const;
export type SelectorFuncionNombre = (typeof SELECTORES_FUNCION)[number];

/** Atributos numéricos filtrables u ordenables dentro de selectores. */
export const ATRIBUTOS_FILTRO_SELECTOR = [
  'vida',
  'vida_max',
  'blindaje',
  'dano',
  'espiritu',
] as const;
export type AtributoFiltroSelector = (typeof ATRIBUTOS_FILTRO_SELECTOR)[number];

export type DireccionOrdenSelector = 'asc' | 'desc';

/** Identificadores base válidos dentro de un selector. */
export const SELECTORES_IDENTIFICADOR = [
  'self',
  'dueno',
  'propio',
  'rival',
  'casilla_impactada',
  'area',
  '$objetivo',
  '$consumido',
  '$it',
  '$creado',
  '$elegido',
] as const;
export type SelectorIdentificador = (typeof SELECTORES_IDENTIFICADOR)[number];

/** AST tipado producido al parsear un `SelectorDSL`. */
export type SelectorAST =
  | { tipo: 'identificador'; nombre: SelectorIdentificador }
  | { tipo: 'tablero'; jugador: AmbitoJugador }
  | { tipo: 'almacen'; jugador: AmbitoJugador }
  | { tipo: 'adyacentes'; objetivo: SelectorAST }
  | { tipo: 'diagonales'; objetivo: SelectorAST }
  | { tipo: 'espejo'; objetivo: SelectorAST }
  | { tipo: 'borde'; conjunto: SelectorAST }
  | {
      tipo: 'area';
      origen: SelectorAST;
      forma: FormaArea;
      radio: number;
      centro: boolean;
    }
  | {
      tipo: 'spray';
      origen: SelectorAST;
      cantidad: ExpresionAST;
    }
  | { tipo: 'ocupadas'; conjunto: SelectorAST }
  | { tipo: 'vacias'; conjunto: SelectorAST }
  | { tipo: 'con_etiqueta'; conjunto: SelectorAST; etiqueta: string }
  | { tipo: 'de_tipo'; conjunto: SelectorAST; tipoOsito: string }
  | { tipo: 'despejadas'; conjunto: SelectorAST }
  | { tipo: 'nubladas'; conjunto: SelectorAST }
  | {
      tipo: 'filtrar';
      conjunto: SelectorAST;
      atributo: AtributoFiltroSelector;
      comparacion: Exclude<OperadorComparacion, 'en'>;
      valor: ExpresionAST;
    }
  | {
      tipo: 'minimo_por';
      conjunto: SelectorAST;
      atributo: AtributoFiltroSelector;
      cantidad?: ExpresionAST;
    }
  | {
      tipo: 'maximo_por';
      conjunto: SelectorAST;
      atributo: AtributoFiltroSelector;
      cantidad?: ExpresionAST;
    }
  | {
      tipo: 'ordenar_por';
      conjunto: SelectorAST;
      atributo: AtributoFiltroSelector;
      direccion: DireccionOrdenSelector;
      cantidad?: ExpresionAST;
    }
  | {
      tipo: 'elegido';
      quien: AmbitoJugador;
      conjunto: SelectorAST;
      cantidad: ExpresionAST;
    }
  | { tipo: 'aleatorio'; cantidad: ExpresionAST; conjunto: SelectorAST }
  | { tipo: 'union'; conjuntos: SelectorAST[] }
  | { tipo: 'interseccion'; izquierda: SelectorAST; derecha: SelectorAST }
  | { tipo: 'menos'; izquierda: SelectorAST; derecha: SelectorAST };

// ---------------------------------------------------------------------------
// 5. Condiciones, expresiones y contexto tipado por evento (6.4 y 6.7)
// ---------------------------------------------------------------------------

export interface CampoContextoEvento {
  ruta: string;
  tipo: 'string' | 'number' | 'boolean' | 'casilla';
  descripcion: string;
  valoresSugeridos?: readonly string[];
}

/** Variables `evento.*` tipadas y garantizadas en cada evento del vocabulario. */
export const CONTEXTO_POR_EVENTO: Record<EventoId, readonly CampoContextoEvento[]> = {
  INICIO_TURNO: [
    { ruta: 'evento.turno_numero', tipo: 'number', descripcion: 'Número global del turno que comienza.' },
    { ruta: 'evento.jugador_turno', tipo: 'string', descripcion: 'Jugador que inicia turno ("propio" o "rival").', valoresSugeridos: ['propio', 'rival'] },
  ],
  FIN_TURNO: [
    { ruta: 'evento.turno_numero', tipo: 'number', descripcion: 'Número global del turno que finaliza.' },
    { ruta: 'evento.jugador_turno', tipo: 'string', descripcion: 'Jugador cuyo turno finaliza ("propio" o "rival").', valoresSugeridos: ['propio', 'rival'] },
  ],
  AL_COLOCAR: [
    { ruta: 'evento.desde_almacen', tipo: 'boolean', descripcion: 'Verdadero si el osito entra desplegado desde el almacén.', valoresSugeridos: ['true', 'false'] },
    { ruta: 'evento.por_fusion', tipo: 'boolean', descripcion: 'Verdadero si entra como resultado de una fusión.', valoresSugeridos: ['true', 'false'] },
    { ruta: 'evento.por_creacion', tipo: 'boolean', descripcion: 'Verdadero si entra creado por un efecto CREAR.', valoresSugeridos: ['true', 'false'] },
    { ruta: 'evento.tipo_osito', tipo: 'string', descripcion: 'Identificador del tipo de osito colocado.' },
  ],
  AL_LANZAR: [
    { ruta: 'evento.explosivo', tipo: 'boolean', descripcion: 'Verdadero si el lanzamiento está marcado como explosivo.', valoresSugeridos: ['true', 'false'] },
    { ruta: 'evento.casilla_destino', tipo: 'casilla', descripcion: 'Coordenada de destino en el tablero rival.' },
  ],
  AL_SER_ATACADO: [
    { ruta: 'evento.origen', tipo: 'string', descripcion: 'Origen declarado del ataque.', valoresSugeridos: ['impacto', 'efecto'] },
    { ruta: 'evento.dano', tipo: 'number', descripcion: 'Daño base declarado para el ataque.' },
    { ruta: 'evento.explosivo', tipo: 'boolean', descripcion: 'Verdadero si el impacto entrante es explosivo.', valoresSugeridos: ['true', 'false'] },
    { ruta: 'evento.casilla_origen', tipo: 'casilla', descripcion: 'Casilla desde la que se originó el ataque.' },
  ],
  AL_IMPACTO_ADYACENTE: [
    { ruta: 'evento.dano', tipo: 'number', descripcion: 'Daño del impacto que está por conectar en la casilla vecina.' },
    { ruta: 'evento.explosivo', tipo: 'boolean', descripcion: 'Verdadero si el impacto es explosivo.', valoresSugeridos: ['true', 'false'] },
    { ruta: 'evento.casilla_origen', tipo: 'casilla', descripcion: 'Casilla atacante de origen.' },
  ],
  AL_SER_IMPACTADO: [
    { ruta: 'evento.dano', tipo: 'number', descripcion: 'Daño aplicado por el impacto que conectó.' },
    { ruta: 'evento.explosivo', tipo: 'boolean', descripcion: 'Verdadero si el impacto conectó como explosivo.', valoresSugeridos: ['true', 'false'] },
    { ruta: 'evento.casilla_origen', tipo: 'casilla', descripcion: 'Casilla desde la que partió el impacto.' },
  ],
  AL_IMPACTO_FALLIDO: [
    { ruta: 'evento.explosivo', tipo: 'boolean', descripcion: 'Verdadero si el impacto fallido era explosivo.', valoresSugeridos: ['true', 'false'] },
    { ruta: 'evento.casilla_destino', tipo: 'casilla', descripcion: 'Casilla vacía donde cayó el impacto.' },
  ],
  AL_RECIBIR_DAÑO: [
    { ruta: 'evento.causa', tipo: 'string', descripcion: 'Causa del daño recibido ("impacto", "explosion", "efecto", "condena").', valoresSugeridos: ['impacto', 'explosion', 'efecto', 'condena'] },
    { ruta: 'evento.dano', tipo: 'number', descripcion: 'Cantidad neta de daño recibido.' },
    { ruta: 'evento.anulable', tipo: 'boolean', descripcion: 'Verdadero si el daño admitía anulación.', valoresSugeridos: ['true', 'false'] },
  ],
  AL_ALCANZAR_UMBRAL: [
    { ruta: 'evento.atributo', tipo: 'string', descripcion: 'Atributo que cambió y activó el umbral ("vida", "vida_max", "blindaje", "dano").', valoresSugeridos: ['vida', 'vida_max', 'blindaje', 'dano'] },
    { ruta: 'evento.valor_anterior', tipo: 'number', descripcion: 'Valor del atributo antes del cambio.' },
    { ruta: 'evento.valor_nuevo', tipo: 'number', descripcion: 'Nuevo valor del atributo tras el cambio.' },
  ],
  AL_DESTRUIRSE: [
    { ruta: 'evento.causa', tipo: 'string', descripcion: 'Causa registrada de la destrucción.', valoresSugeridos: ['impacto', 'explosion', 'sacrificio', 'lanzamiento', 'efecto'] },
    { ruta: 'evento.tipo_osito', tipo: 'string', descripcion: 'Tipo del osito destruido.' },
  ],
  AL_DESTRUIR_ENEMIGO: [
    { ruta: 'evento.causa', tipo: 'string', descripcion: 'Causa por la que cayó el osito enemigo.', valoresSugeridos: ['impacto', 'explosion', 'sacrificio', 'efecto'] },
    { ruta: 'evento.tipo_osito', tipo: 'string', descripcion: 'Tipo del osito enemigo destruido.' },
  ],
  AL_DISIPARSE_ILUSION: [
    { ruta: 'evento.motivo_disipacion', tipo: 'string', descripcion: 'Razón por la que se disipó la ilusión ("golpe" o "expiracion").', valoresSugeridos: ['golpe', 'expiracion'] },
    { ruta: 'evento.osito_aparente', tipo: 'string', descripcion: 'Tipo aparente que mostraba la ilusión.' },
  ],
  AL_TRANSFORMARSE: [
    { ruta: 'evento.tipo_anterior', tipo: 'string', descripcion: 'Tipo que tenía el osito antes de transformarse.' },
    { ruta: 'evento.tipo_nuevo', tipo: 'string', descripcion: 'Tipo resultante tras la transformación.' },
  ],
  AL_MOVERSE: [
    { ruta: 'evento.casilla_origen', tipo: 'casilla', descripcion: 'Casilla desde la que partió el osito.' },
    { ruta: 'evento.casilla_destino', tipo: 'casilla', descripcion: 'Casilla donde terminó el desplazamiento.' },
    { ruta: 'evento.distancia', tipo: 'number', descripcion: 'Distancia ortogonal recorrida.' },
  ],
  AL_GANAR_RECURSO: [
    { ruta: 'evento.recurso', tipo: 'string', descripcion: 'Nombre del recurso ganado (ej. "cristal").', valoresSugeridos: ['cristal', 'energia', 'alma'] },
    { ruta: 'evento.cantidad', tipo: 'number', descripcion: 'Cantidad neta añadida a la reserva.' },
  ],
};

export type OperadorComparacion = '==' | '!=' | '<' | '<=' | '>' | '>=' | 'en';
export type OperadorLogicoBinario = 'y' | 'o';
export type OperadorAritmetico =
  | 'suma'
  | 'resta'
  | 'producto'
  | 'division'
  | 'division_entera'
  | 'modulo'
  | 'piso'
  | 'techo'
  | 'min'
  | 'max'
  | 'potencia';

export type PropiedadOsito =
  | 'vida'
  | 'vida_max'
  | 'blindaje'
  | 'dano'
  | 'espiritu'
  | 'tipo'
  | 'dueno'
  | 'es_rey'
  | 'es_ilusion'
  | 'compras_accion';

/** AST tipado producido al parsear una `ExpresionDSL`. */
export type ExpresionAST =
  | { tipo: 'literal'; valor: number | boolean | string }
  | { tipo: 'identificador'; ruta: string[] }
  | {
      tipo: 'propiedad';
      objeto: string;
      campo: PropiedadOsito;
    }
  | {
      tipo: 'llamada_metodo';
      objeto: string;
      metodo: 'tiene' | 'contador' | 'compras' | 'estado';
      argumento: string;
    }
  | {
      tipo: 'cruza_umbral';
      atributo: AtributoModificable;
      valor: ExpresionAST;
    }
  | { tipo: 'recurso_jugador'; jugador?: string; recurso: string }
  | { tipo: 'espiritu_total'; jugador: AmbitoJugador }
  | { tipo: 'contar'; conjunto: SelectorAST }
  | { tipo: 'azar'; probabilidad: ExpresionAST }
  | { tipo: 'negacion'; operando: ExpresionAST }
  | {
      tipo: 'logica';
      operador: OperadorLogicoBinario;
      izquierda: ExpresionAST;
      derecha: ExpresionAST;
    }
  | {
      tipo: 'comparacion';
      operador: OperadorComparacion;
      izquierda: ExpresionAST;
      derecha: ExpresionAST;
    }
  | {
      tipo: 'aritmetica';
      operador: OperadorAritmetico;
      operandos: ExpresionAST[];
    };

// ---------------------------------------------------------------------------
// 6. Efectos (6.5 y 6.7)
// ---------------------------------------------------------------------------

/** Todos los tipos de efecto del vocabulario del motor (6.5 + 6.7 + extensiones). */
export const EFECTOS_VOCABULARIO = [
  'GENERAR',
  'GASTAR',
  'ROBAR',
  'DAÑAR',
  'CURAR',
  'AÑADIR_BLINDAJE',
  'QUITAR_BLINDAJE',
  'MODIFICAR_ATRIBUTO',
  'DRENAR_ATRIBUTO',
  'DEVORAR',
  'DESTRUIR',
  'DESTRUIRSE',
  'TRANSFORMAR',
  'CREAR',
  'AÑADIR_ETIQUETA',
  'QUITAR_ETIQUETA',
  'ROBAR_COLOR',
  'AÑADIR_MODULO',
  'QUITAR_MODULO',
  'APLICAR_ESTADO',
  'CAMBIAR_CONTADOR',
  'MODIFICAR_ESPIRITU',
  'MOVER',
  'INTERCAMBIAR',
  'EMPUJAR',
  'ALMACENAR',
  'DESPLEGAR_ALMACEN',
  'REVELAR',
  'DESPEJAR',
  'NUBLAR',
  'ABSORBER_NEBLINA',
  'IMPACTAR',
  'ATACAR',
  'LANZAR_OSITO',
  'ANULAR_IMPACTO',
  'REDIRIGIR_IMPACTO',
  'EXPLOTAR',
  'CREAR_ILUSION',
  'CONDENAR_CASILLA',
  'SECUENCIA',
  'SI',
  'PARA_CADA',
  'REPETIR',
  'ELEGIR',
  'ACCION_EXTRA',
  'GASTAR_ACCIONES',
  'SALTAR_TURNO',
] as const;
export type TipoEfecto = (typeof EFECTOS_VOCABULARIO)[number];

/** Efectos reservados para expansiones futuras (todos los del vocabulario v1.1+ están activos). */
export const EFECTOS_RESERVADOS: ReadonlySet<TipoEfecto> = new Set();

/** Valor numérico literal o expresión DSL evaluable en tiempo de ejecución. */
export type CantidadExpr = number | ExpresionDSL;

export type AtributoModificable = 'vida' | 'vida_max' | 'blindaje' | 'dano';
export type AtributoDrenable = 'vida' | 'dano' | 'blindaje';
export type AtributoDestinoDrenaje = 'vida' | 'dano' | 'blindaje' | 'cristal';
export type ColorCromatico = 'rojo' | 'amarillo' | 'azul';
export type ModoCondena = 'danar_al_colocar' | 'exigir_vida_mayor_fin_turno' | 'ambas';
export type ModoAtaque = 'directo' | 'spray' | 'aleatorio';

export interface EscaladoCoste {
  /** Factor multiplicador por cada compra previa (ej. 2 para duplicar). */
  factor: number;
  /** Ámbito de conteo de compras previas. */
  por: 'osito' | 'jugador';
  /** Cuándo se reinicia el contador de escalado. */
  reinicio: 'turno' | 'partida' | 'nunca';
}

export interface EfectoBase {
  /** Declara que la omisión por precondición incumplida es esperada (6.5). */
  si_posible?: boolean;
}

export interface EfectoGenerar extends EfectoBase {
  tipo: 'GENERAR';
  recurso: string;
  cantidad: CantidadExpr;
}

export interface EfectoGastar extends EfectoBase {
  tipo: 'GASTAR';
  recurso: string;
  cantidad: CantidadExpr;
  /** Escalado multiplicativo opcional (ej. x * 2^compras). */
  escalado?: EscaladoCoste;
}

export interface EfectoRobar extends EfectoBase {
  tipo: 'ROBAR';
  recurso: string;
  cantidad: CantidadExpr;
}

export interface EfectoDanar extends EfectoBase {
  tipo: 'DAÑAR';
  objetivo: SelectorDSL;
  cantidad: CantidadExpr;
  origen: string;
  anulable?: boolean;
  genera_impacto?: boolean;
}

export interface EfectoCurar extends EfectoBase {
  tipo: 'CURAR';
  objetivo: SelectorDSL;
  cantidad: CantidadExpr;
}

export interface EfectoAnadirBlindaje extends EfectoBase {
  tipo: 'AÑADIR_BLINDAJE';
  objetivo: SelectorDSL;
  cantidad: CantidadExpr;
}

export interface EfectoQuitarBlindaje extends EfectoBase {
  tipo: 'QUITAR_BLINDAJE';
  objetivo: SelectorDSL;
  cantidad: CantidadExpr;
}

export interface EfectoDestruir extends EfectoBase {
  tipo: 'DESTRUIR';
  objetivo: SelectorDSL;
  causa: CausaDestruccion;
}

export interface EfectoDestruirse extends EfectoBase {
  tipo: 'DESTRUIRSE';
  causa: CausaDestruccion;
}

export interface EfectoTransformar extends EfectoBase {
  tipo: 'TRANSFORMAR';
  objetivo: SelectorDSL;
  /** Transformación directa a un tipo concreto (`TRANSFORMAR(S, en)`). */
  en?: string;
  /** Transformación por receta combinando con otro tipo (`TRANSFORMAR(S, con)`). */
  con?: string;
}

export interface EfectoCrear extends EfectoBase {
  tipo: 'CREAR';
  tipo_osito: string;
  casilla: SelectorDSL;
}

export interface EfectoAnadirEtiqueta extends EfectoBase {
  tipo: 'AÑADIR_ETIQUETA';
  objetivo: SelectorDSL;
  etiqueta: string;
}

export interface EfectoQuitarEtiqueta extends EfectoBase {
  tipo: 'QUITAR_ETIQUETA';
  objetivo: SelectorDSL;
  etiqueta: string;
}

export interface EfectoAnadirModulo extends EfectoBase {
  tipo: 'AÑADIR_MODULO';
  objetivo: SelectorDSL;
  modulo: string;
}

export interface EfectoQuitarModulo extends EfectoBase {
  tipo: 'QUITAR_MODULO';
  objetivo: SelectorDSL;
  modulo: string;
}

export interface EfectoAplicarEstado extends EfectoBase {
  tipo: 'APLICAR_ESTADO';
  objetivo: SelectorDSL;
  estado: string;
  duracion: DuracionTemporal;
}

export interface EfectoCambiarContador extends EfectoBase {
  tipo: 'CAMBIAR_CONTADOR';
  objetivo: SelectorDSL;
  nombre: string;
  delta: CantidadExpr;
}

export interface EfectoMover extends EfectoBase {
  tipo: 'MOVER';
  osito: SelectorDSL;
  alcance?: number;
}

export interface EfectoIntercambiar extends EfectoBase {
  tipo: 'INTERCAMBIAR';
  a: SelectorDSL;
  b: SelectorDSL;
}

export interface EfectoEmpujar extends EfectoBase {
  tipo: 'EMPUJAR';
  objetivo: SelectorDSL;
  dir: DireccionCardinal;
  n?: number;
}

export interface EfectoRevelar extends EfectoBase {
  tipo: 'REVELAR';
  objetivo: SelectorDSL;
}

export interface EfectoDespejar extends EfectoBase {
  tipo: 'DESPEJAR';
  objetivo: SelectorDSL;
  duracion?: number;
  fuente?: FuenteNeblina;
}

export interface EfectoNublar extends EfectoBase {
  tipo: 'NUBLAR';
  objetivo: SelectorDSL;
  /** Cantidad máxima de casillas a cubrir dentro de objetivo (opcional). */
  cantidad?: CantidadExpr;
  /** Duración opcional de la neblina colocada. */
  duracion?: DuracionTemporal;
}

export interface EfectoAbsorberNeblina extends EfectoBase {
  tipo: 'ABSORBER_NEBLINA';
  objetivo: SelectorDSL;
  cantidad?: CantidadExpr;
  /** Recurso opcional generado por cada neblina absorbida. */
  recurso_otorgado?: string;
}

export interface EfectoImpactar extends EfectoBase {
  tipo: 'IMPACTAR';
  origen: 'self' | string;
  casilla: SelectorDSL;
  explosivo?: boolean;
  /** Daño específico del impacto; si se omite usa `self.dano` o `config.dano.impacto`. */
  dano?: CantidadExpr;
}

export interface EfectoAtacar extends EfectoBase {
  tipo: 'ATACAR';
  origen?: 'self' | string;
  casilla: SelectorDSL;
  /** Daño por impacto (en modo `spray`, puede ser `1` por casilla mientras el total de casillas sigue `min(self.dano, 9)`). */
  dano?: CantidadExpr;
  modo?: ModoAtaque;
  /** Máximo de casillas cuando `modo === 'spray'` (tope normativo 9 en cuadro 3x3). */
  max_casillas?: number;
  explosivo?: boolean;
}

export interface EfectoLanzarOsito extends EfectoBase {
  tipo: 'LANZAR_OSITO';
  osito: SelectorDSL;
  casilla: SelectorDSL;
  explosivo?: boolean;
  /** Si el lanzamiento ejecuta el coste de destrucción del osito lanzado (por defecto `true`). */
  pagar_coste?: boolean;
}

export interface EfectoModificarAtributo extends EfectoBase {
  tipo: 'MODIFICAR_ATRIBUTO';
  objetivo: SelectorDSL;
  atributo: AtributoModificable;
  cantidad: CantidadExpr;
  modo?: 'sumar' | 'fijar';
  duracion?: DuracionTemporal;
}

export interface EfectoDrenarAtributo extends EfectoBase {
  tipo: 'DRENAR_ATRIBUTO';
  origen: SelectorDSL;
  destino: SelectorDSL;
  atributo_origen: AtributoDrenable;
  atributo_destino: AtributoDestinoDrenaje;
  cantidad: CantidadExpr;
}

export interface EfectoDevorar extends EfectoBase {
  tipo: 'DEVORAR';
  objetivo: SelectorDSL;
  /** Estadísticas del osito destruido que se suman al devorador. */
  absorber: AtributoDrenable[];
  /** Causa registrada al destruir al objetivo (por defecto `'sacrificio'`). */
  causa?: CausaDestruccion;
}

export interface EfectoModificarEspiritu extends EfectoBase {
  tipo: 'MODIFICAR_ESPIRITU';
  casilla: SelectorDSL;
  delta: CantidadExpr;
}

export interface EfectoAlmacenar extends EfectoBase {
  tipo: 'ALMACENAR';
  objetivo: SelectorDSL;
  /** Cuándo debe o puede colocarse desde el almacén (por defecto `'hasta_accion'`). */
  colocar_hasta?: 'hasta_accion' | 'turno_siguiente' | 'indefinido';
}

export interface EfectoDesplegarAlmacen extends EfectoBase {
  tipo: 'DESPLEGAR_ALMACEN';
  osito: SelectorDSL;
  casilla: SelectorDSL;
}

export interface EfectoCrearIlusion extends EfectoBase {
  tipo: 'CREAR_ILUSION';
  casilla: SelectorDSL;
  /** Tipo de osito que el rival ve en la casilla ilusoria. */
  osito_aparente: string;
  /** Cuánto tiempo permanece activa la ilusión antes de disiparse. */
  duracion: DuracionTemporal;
  /** Si es `true`, suplanta la identidad del osito real que ya ocupa la casilla. */
  suplantar_real?: boolean;
  /** Si es `true` (defecto), se disipa sin efecto al recibir golpe o daño. */
  disipar_al_golpe?: boolean;
  /** Efectos ejecutados cuando la ilusión se disipa (por golpe o expiración). */
  al_disiparse?: Efecto[];
}

export interface EfectoCondenarCasilla extends EfectoBase {
  tipo: 'CONDENAR_CASILLA';
  casilla: SelectorDSL;
  dano: CantidadExpr;
  modo_condena: ModoCondena;
  /** Si el osito que intenta colocarse tiene menos vida que la condena, impide colocarlo. */
  impedir_si_menor?: boolean;
  /** Si ya había un osito con vida insuficiente al fin de turno, lo destruye. */
  destruir_si_presente?: boolean;
  duracion?: DuracionTemporal;
}

export interface EfectoRobarColor extends EfectoBase {
  tipo: 'ROBAR_COLOR';
  objetivo: SelectorDSL;
  color: ColorCromatico | 'aleatorio';
  otorgar_a?: SelectorDSL;
  solo_si_ocupada?: boolean;
}

export interface EfectoAnularImpacto extends EfectoBase {
  tipo: 'ANULAR_IMPACTO';
}

export interface EfectoRedirigirImpacto extends EfectoBase {
  tipo: 'REDIRIGIR_IMPACTO';
  casilla: SelectorDSL;
}

export interface EfectoExplotar extends EfectoBase {
  tipo: 'EXPLOTAR';
  casilla: SelectorDSL;
  forma: FormaArea;
  radio: CantidadExpr;
  dano: CantidadExpr;
}

export interface EfectoSecuencia extends EfectoBase {
  tipo: 'SECUENCIA';
  efectos: Efecto[];
}

export interface EfectoSi extends EfectoBase {
  tipo: 'SI';
  condicion: ExpresionDSL;
  entonces: Efecto[];
  sino?: Efecto[];
}

export interface EfectoParaCada extends EfectoBase {
  tipo: 'PARA_CADA';
  objetivo: SelectorDSL;
  variable?: string;
  efectos: Efecto[];
}

export interface EfectoRepetir extends EfectoBase {
  tipo: 'REPETIR';
  veces: CantidadExpr;
  efectos: Efecto[];
}

export interface OpcionElegirEfecto {
  id: string;
  etiqueta?: string;
  efectos: Efecto[];
}

export interface EfectoElegir extends EfectoBase {
  tipo: 'ELEGIR';
  opciones: OpcionElegirEfecto[];
  cantidad?: number;
}

export interface EfectoAccionExtra extends EfectoBase {
  tipo: 'ACCION_EXTRA';
  cantidad: CantidadExpr;
}

export interface EfectoGastarAcciones extends EfectoBase {
  tipo: 'GASTAR_ACCIONES';
  cantidad: CantidadExpr | 'todas';
}

export interface EfectoSaltarTurno extends EfectoBase {
  tipo: 'SALTAR_TURNO';
  jugador: AmbitoJugador;
}

/** Unión discriminada exhaustiva de todos los efectos del vocabulario (6.5 + 6.7 + extensiones). */
export type Efecto =
  | EfectoGenerar
  | EfectoGastar
  | EfectoRobar
  | EfectoDanar
  | EfectoCurar
  | EfectoAnadirBlindaje
  | EfectoQuitarBlindaje
  | EfectoModificarAtributo
  | EfectoDrenarAtributo
  | EfectoDevorar
  | EfectoDestruir
  | EfectoDestruirse
  | EfectoTransformar
  | EfectoCrear
  | EfectoAnadirEtiqueta
  | EfectoQuitarEtiqueta
  | EfectoRobarColor
  | EfectoAnadirModulo
  | EfectoQuitarModulo
  | EfectoAplicarEstado
  | EfectoCambiarContador
  | EfectoModificarEspiritu
  | EfectoMover
  | EfectoIntercambiar
  | EfectoEmpujar
  | EfectoAlmacenar
  | EfectoDesplegarAlmacen
  | EfectoRevelar
  | EfectoDespejar
  | EfectoNublar
  | EfectoAbsorberNeblina
  | EfectoImpactar
  | EfectoAtacar
  | EfectoLanzarOsito
  | EfectoAnularImpacto
  | EfectoRedirigirImpacto
  | EfectoExplotar
  | EfectoCrearIlusion
  | EfectoCondenarCasilla
  | EfectoSecuencia
  | EfectoSi
  | EfectoParaCada
  | EfectoRepetir
  | EfectoElegir
  | EfectoAccionExtra
  | EfectoGastarAcciones
  | EfectoSaltarTurno;

// ---------------------------------------------------------------------------
// 7. Datos, paquetes y configuración normativa (Cap. 3 y Cap. 5)
// ---------------------------------------------------------------------------

/** Definición de una etiqueta de color o rasgo (5.1 / 5.6). */
export interface DefinicionEtiqueta {
  clase: 'color' | 'rasgo';
  implica?: string[];
}

/** Paquete de reglas reutilizable con nombre que un osito usa o recibe (5.2). */
export interface DefinicionModulo {
  id: string;
  reglas: Regla[];
  modificadores?: ModificadorResolucion[];
}

/** Receta explícita de fusión (5.4). */
export interface RecetaExplicita {
  ingredientes: string[];
  resultado: string;
  coste: number;
  requisito?: 'adyacentes_conectados' | string;
}

/** Definición declarativa de un tipo de osito en un paquete (5.6). */
export interface DefinicionOsito {
  id: string;
  alias?: string[];
  /** Obligatoria salvo en el tipo marcado con `rey: true`. */
  composicion?: ComposicionRAB;
  rey?: boolean;
  etiquetas?: string[];
  vida: number;
  /** Daño base de ataque o lanzamiento (literal o expresión como `"self.vida"`). */
  dano?: CantidadExpr;
  /** Si tiene `coste`, es colocable mediante `COLOCAR`. */
  coste?: number;
  /** Coste de fusión cuando se obtiene por receta derivada. */
  coste_fusion?: number;
  /** Hereda campos de otro osito y sobrescribe los declarados. */
  extiende?: string;
  /** Módulos usados por el osito. */
  usa?: string[];
  reglas?: Regla[];
  acciones?: AccionActiva[];
  modificadores?: ModificadorResolucion[];
  auras?: ReglaAura[];
}

/** Paquete completo de datos del motor (5.6). */
export interface PaqueteDatos {
  esquema: number;
  paquete: string;
  ositos: DefinicionOsito[];
  modulos?: DefinicionModulo[];
  etiquetas?: Record<string, DefinicionEtiqueta>;
  recetas_explicitas?: RecetaExplicita[];
  modificadores?: ModificadorResolucion[];
  reglas_globales?: ReglaGlobal[];
}

/** Configuración de partida (Cap. 3). */
export interface ConfiguracionMotor {
  catalogo: {
    paquetes: string[];
  };
  tablero: {
    ancho: number;
    alto: number;
    mascara: string[] | null;
  };
  suministro: {
    modo: 'libre' | string;
    tipos: string[] | null;
    limite_por_tipo: Record<string, number>;
  };
  preparacion: {
    primer_jugador: 'J1' | 'aleatorio';
    minimo_ositos: number;
  };
  rey: {
    activo: boolean;
    vida: number;
    movible: boolean;
  };
  neblina: {
    activa: boolean;
    duracion: number | Partial<Record<FuenteNeblina, number>>;
    disipan: FuenteNeblina[];
    muestra: AtributoNeblina[];
    revela_rey: boolean;
  };
  economia: {
    cristales_iniciales: number;
    bono_j2: number;
    ingreso_base: {
      valores: number[];
    };
  };
  turno: {
    acciones: number;
    pasar: 'automatico' | 'opcional';
    sin_accion_legal: 'saltar' | 'perder';
  };
  empate: {
    turnos_sin_accion: number;
  };
  fusion: {
    recetas: 'derivadas' | 'explicitas' | 'ambas';
    max_ingredientes: number;
    vida_resultado: 'completa' | 'heredada';
    hereda_estados: boolean;
  };
  transformacion: {
    dispara_al_colocar: boolean;
  };
  reaccion: {
    modo: 'primero' | 'todos';
  };
  destruccion_enemiga: {
    causas: CausaDestruccionEnemiga[];
  };
  explosion: {
    radio_base: number;
    incremento_por_fuente: number;
    radio_max: number;
    forma: FormaArea;
    centro: boolean;
  };
  blindaje: {
    absorbe: string[];
  };
  dano: {
    impacto: number;
    explosion: number;
  };
  aleatorio: {
    modo: 'semilla' | 'lista' | 'jugador_elige';
    semilla: number;
  };
  orden_triggers_propios: 'tablero' | 'jugador';
  limites: {
    profundidad: number;
  };
  informacion: {
    respuestas: 'parcial' | 'completa';
    ositos_vivos_publicos: boolean;
    cristales_publicos: boolean;
    blindaje_visible: boolean;
    explosion: 'detalle' | 'resumen';
    marcas: boolean;
  };
  fin: {
    autoeliminacion: boolean;
    confirmar_ultimo_osito: boolean;
  };
  /** Configuración opcional de almacén (apagado por defecto según Contrato 11.3.7). */
  almacen?: {
    activo: boolean;
    capacidad: number;
    permite_rey: boolean;
    limite_despliegue: 'hasta_accion' | 'en_turno';
  };
  /** Configuración opcional de niveles de espíritu por casilla (apagado por defecto según 11.3.7). */
  espiritu?: {
    activo: boolean;
    max_por_casilla: number;
  };
}

// ---------------------------------------------------------------------------
// 8. Contrato de extensión del vocabulario (11.3)
// ---------------------------------------------------------------------------

export type CategoriaPiezaVocabulario =
  | 'anatomia'
  | 'evento'
  | 'selector'
  | 'forma_area'
  | 'expresion'
  | 'efecto'
  | 'modificador'
  | 'neblina_rey';

export interface ParametroPiezaSpec {
  nombre: string;
  tipo: string;
  requerido: boolean;
  porDefecto?: string;
  descripcion: string;
}

/**
 * Ficha normativa del contrato de extensión (11.3).
 * Ninguna pieza nueva entra en el vocabulario sin completar esta ficha.
 */
export interface FichaPiezaVocabulario {
  id: string;
  nombre: string;
  categoria: CategoriaPiezaVocabulario;
  estado: 'activo' | 'reservado';
  capasSpec: string;
  parametros: ParametroPiezaSpec[];
  semantica: string;
  pasoExacto: string;
  determinismo: string;
  visibilidad: string;
  precondicion?: string;
  interacciones: string;
  clavesConfig?: string[];
  ejemploJSON: string;
}
