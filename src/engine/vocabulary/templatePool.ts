import {
  SELECTOR_VISUAL_POR_DEFECTO,
  compilarSelectorVisual,
  type AtributoDestinoDrenaje,
  type AtributoDrenable,
  type AtributoModificable,
  type EstadoSelectorVisual,
} from './conceptualModel';
import type {
  AccionActiva,
  AmbitoJugador,
  CausaDestruccion,
  ColorCromatico,
  DireccionCardinal,
  DuracionTemporal,
  Efecto,
  EventoId,
  FormaArea,
  FuenteNeblina,
  HookModificador,
  InicioTurnoDe,
  ModificadorResolucion,
  ModoAtaque,
  ModoCondena,
  Regla,
  ReglaAura,
  SujetoEvento,
  TipoEfecto,
  VisibilidadRegla,
  ZonaRegla,
} from './types';

export type ModoEditor = 'regla' | 'accion' | 'modificador' | 'aura';

export type EfectoSecundarioPreset =
  | 'ninguno'
  | 'gastar_todas_acciones'
  | 'generar_cristal'
  | 'blindaje_self'
  | 'dano_self_temporal'
  | 'mod_dano_adyacentes'
  | 'revelar_rival';

export type IlusionAlDisiparsePreset =
  | 'ninguno'
  | 'danar_rival'
  | 'generar_cristal'
  | 'explotar_cruz';

export interface EstadoEditor {
  modo: ModoEditor;
  // Regla reactiva
  evento: EventoId;
  sujeto: SujetoEvento;
  deTurno: InicioTurnoDe;
  zona: ZonaRegla;
  opcional: boolean;
  prioridad: number;
  visibilidad: VisibilidadRegla;
  usarLimite: boolean;
  limitePor: 'accion' | 'turno' | 'partida';
  limiteMax: number;
  // Acción activa
  accionId: string;
  accionConsumeTurno: boolean;
  // Modificador
  modId: string;
  modHook: HookModificador;
  modModifica: string;
  // Condición visual
  usarCondicion: boolean;
  condicionAtributo: string;
  condicionOperador: '<' | '<=' | '==' | '>=' | '>' | '!=' | 'en';
  condicionValor: string;
  condicionLibre?: string;
  // Envoltura opcional de flujo SI
  envolverEnSi?: boolean;
  siCondicion?: string;
  siSinoPreset?: EfectoSecundarioPreset;
  // Coste previo
  tipoCoste: 'ninguno' | 'DESTRUIRSE' | 'GASTAR' | 'CAMBIAR_CONTADOR';
  costeCausa: CausaDestruccion;
  costeCantidad: number;
  costeCantidadExpr: string;
  costeEscalar: boolean;
  costeEscaladoFactor: number;
  costeEscaladoPor: 'osito' | 'jugador';
  costeEscaladoReinicio: 'turno' | 'partida' | 'nunca';
  costeContadorNombre: string;
  // Efecto principal
  tipoEfecto: TipoEfecto;
  recurso: string;
  cantidadModo: 'fijo' | 'contar_adyacentes' | 'expresion';
  cantidadNumero: number;
  cantidadExpresion: string;
  origenDano: string;
  anulable: boolean;
  generaImpacto: boolean;
  causaDestruccion: CausaDestruccion;
  transformarModo: 'con' | 'en';
  transformarTipo: string;
  tipoOsitoCrear: string;
  etiqueta: string;
  siPosible: boolean;
  modulo: string;
  estadoNombre: string;
  contadorNombre: string;
  deltaContador: number;
  deltaExpresion: string;
  alcanceMover: number;
  explosivo: boolean;
  duracionNeblina: number;
  fuenteNeblina: FuenteNeblina;
  formaExplotar: FormaArea;
  radioExplotar: number;
  // Parámetros extendidos
  efectoEscalar: boolean;
  atributoModificar: AtributoModificable;
  modoModificar: 'sumar' | 'fijar';
  usarDuracionEfecto: boolean;
  duracionUnidad: DuracionTemporal['unidad'];
  duracionCantidad: number;
  atributoOrigen: AtributoDrenable;
  atributoDestino: AtributoDestinoDrenaje;
  destinoSelector: string;
  absorberAtributos: AtributoDrenable[];
  colorRobar: ColorCromatico | 'aleatorio';
  soloSiOcupada: boolean;
  colocarHasta: 'hasta_accion' | 'turno_siguiente' | 'indefinido';
  ositoSecundarioSelector: string;
  recursoOtorgadoNeblina: string;
  danoEfecto: string;
  modoAtaque: ModoAtaque;
  maxCasillasSpray: number;
  pagarCosteLanzamiento: boolean;
  ositoAparente: string;
  suplantarReal: boolean;
  disiparAlGolpe: boolean;
  ilusionAlDisiparse: IlusionAlDisiparsePreset;
  modoCondena: ModoCondena;
  impedirSiMenor: boolean;
  destruirSiPresente: boolean;
  gastarTodasAcciones: boolean;
  // Movimiento / Impacto / Turno recién activados
  dirEmpujar: DireccionCardinal;
  nEmpujar: number;
  selectorB: string;
  jugadorSaltarTurno: AmbitoJugador;
  // Aura continua
  auraId: string;
  auraAtributo: ReglaAura['atributo'];
  // Efecto secundario encadenado
  efectoSecundario: EfectoSecundarioPreset;
  // Selector visual de objetivo / casilla
  selector: EstadoSelectorVisual;
}

export const ESTADO_EDITOR_INICIAL: EstadoEditor = {
  modo: 'regla',
  evento: 'INICIO_TURNO',
  sujeto: 'self',
  deTurno: 'propio',
  zona: 'tablero',
  opcional: false,
  prioridad: 0,
  visibilidad: 'privado',
  usarLimite: false,
  limitePor: 'accion',
  limiteMax: 1,
  accionId: 'COMPRAR_ACCION',
  accionConsumeTurno: true,
  modId: 'dano_vital',
  modHook: 'impacto.declarar',
  modModifica: 'dano = self.vida',
  usarCondicion: false,
  condicionAtributo: 'self.vida',
  condicionOperador: '==',
  condicionValor: '3',
  condicionLibre: '',
  envolverEnSi: false,
  siCondicion: 'self.blindaje < 2',
  siSinoPreset: 'ninguno',
  tipoCoste: 'ninguno',
  costeCausa: 'lanzamiento',
  costeCantidad: 1,
  costeCantidadExpr: '',
  costeEscalar: false,
  costeEscaladoFactor: 2,
  costeEscaladoPor: 'osito',
  costeEscaladoReinicio: 'turno',
  costeContadorNombre: 'cargas',
  tipoEfecto: 'GENERAR',
  recurso: 'cristal',
  cantidadModo: 'fijo',
  cantidadNumero: 1,
  cantidadExpresion: 'contar(ocupadas(adyacentes(self)))',
  origenDano: 'explosion',
  anulable: true,
  generaImpacto: true,
  causaDestruccion: 'efecto',
  transformarModo: 'con',
  transformarTipo: 'azul',
  tipoOsitoCrear: 'rojo',
  etiqueta: 'inflamable',
  siPosible: true,
  modulo: 'protector',
  estadoNombre: 'potenciado',
  contadorNombre: 'cargas',
  deltaContador: 1,
  deltaExpresion: '1',
  alcanceMover: 1,
  explosivo: false,
  duracionNeblina: 2,
  fuenteNeblina: 'revelar',
  formaExplotar: 'cuadro_sin_esquinas',
  radioExplotar: 1,
  efectoEscalar: false,
  atributoModificar: 'dano',
  modoModificar: 'sumar',
  usarDuracionEfecto: false,
  duracionUnidad: 'turnos_propios',
  duracionCantidad: 2,
  atributoOrigen: 'vida',
  atributoDestino: 'dano',
  destinoSelector: 'self',
  absorberAtributos: ['vida', 'dano', 'blindaje'],
  colorRobar: 'aleatorio',
  soloSiOcupada: true,
  colocarHasta: 'hasta_accion',
  ositoSecundarioSelector: 'elegido(propio, almacen(propio), 1)',
  recursoOtorgadoNeblina: 'cristal',
  danoEfecto: '1',
  modoAtaque: 'directo',
  maxCasillasSpray: 9,
  pagarCosteLanzamiento: true,
  ositoAparente: 'rojo',
  suplantarReal: true,
  disiparAlGolpe: true,
  ilusionAlDisiparse: 'ninguno',
  modoCondena: 'ambas',
  impedirSiMenor: true,
  destruirSiPresente: true,
  gastarTodasAcciones: false,
  dirEmpujar: 'arriba',
  nEmpujar: 1,
  selectorB: 'aleatorio(1, ocupadas(tablero(propio)))',
  jugadorSaltarTurno: 'rival',
  auraId: 'aura_valor',
  auraAtributo: 'dano',
  efectoSecundario: 'ninguno',
  selector: { ...SELECTOR_VISUAL_POR_DEFECTO },
};

export type CategoriaPoolPlantilla =
  | 'economia'
  | 'espiritu_atributos'
  | 'combate_lanzamiento'
  | 'almacen_mutacion'
  | 'neblina_ilusion_condena'
  | 'auras_geometria';

export interface InfoCategoriaPool {
  id: CategoriaPoolPlantilla;
  etiqueta: string;
  descripcion: string;
}

export const CATEGORIAS_POOL_PLANTILLAS: readonly InfoCategoriaPool[] = [
  {
    id: 'economia',
    etiqueta: 'Economía y Acciones',
    descripcion: 'Cristales por turno, compra con precio duplicado, gasto de acciones y botín al lanzar.',
  },
  {
    id: 'espiritu_atributos',
    etiqueta: 'Espíritu y Atributos',
    descripcion: 'Costes x+1 por espíritu, tributos de fin de turno, umbrales exactos y daño igual a vida.',
  },
  {
    id: 'combate_lanzamiento',
    etiqueta: 'Combate, Spray y Lanzamientos',
    descripcion: 'Daño según cristales generados, área spray 3×3 (máx. 9), lanzamientos automáticos y escucha multizona.',
  },
  {
    id: 'almacen_mutacion',
    etiqueta: 'Almacén, Devoración y Color',
    descripcion: 'Devorar y absorber estadísticas, drenaje, almacén de 3 ranuras (sin Rey) y robo de color.',
  },
  {
    id: 'neblina_ilusion_condena',
    etiqueta: 'Neblina, Ilusiones y Condenas',
    descripcion: 'Absorber, colocar y despejar neblina, ilusiones suplantadoras con secuela y casillas condenadas.',
  },
  {
    id: 'auras_geometria',
    etiqueta: 'Auras, Geometría y Eventos Activos',
    descripcion: 'Auras continuas, selectores espejo y borde, coste.calcular, empuje, redirección, robo y cruza_umbral.',
  },
];

export interface PlantillaEditor {
  id: string;
  categoria: CategoriaPoolPlantilla;
  etiqueta: string;
  resumenCorto: string;
  estado: Partial<EstadoEditor>;
}

export const POOL_PLANTILLAS: readonly PlantillaEditor[] = [
  // 1. Economía y Acciones
  {
    id: 'cristal_inicio',
    categoria: 'economia',
    etiqueta: 'Cristal al inicio de turno',
    resumenCorto: 'INICIO_TURNO · +1 cristal',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'INICIO_TURNO',
      deTurno: 'propio',
      tipoEfecto: 'GENERAR',
      recurso: 'cristal',
      cantidadModo: 'fijo',
      cantidadNumero: 1,
    },
  },
  {
    id: 'comprar_accion_duplicada',
    categoria: 'economia',
    etiqueta: 'Comprar 1 acción (precio ×2)',
    resumenCorto: 'ACCION · coste escalado por compra',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'accion',
      accionId: 'COMPRAR_ACCION',
      accionConsumeTurno: false,
      usarLimite: true,
      limitePor: 'turno',
      limiteMax: 1,
      tipoCoste: 'GASTAR',
      recurso: 'cristal',
      costeCantidad: 1,
      costeCantidadExpr: '1 * potencia(2, self.compras_accion)',
      costeEscalar: true,
      costeEscaladoFactor: 2,
      costeEscaladoPor: 'osito',
      costeEscaladoReinicio: 'turno',
      tipoEfecto: 'ACCION_EXTRA',
      cantidadModo: 'fijo',
      cantidadNumero: 1,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'self',
        filtroContenido: 'ninguno',
        seleccion: 'todos',
      },
    },
  },
  {
    id: 'blindaje_gastar_acciones',
    categoria: 'economia',
    etiqueta: 'Blindaje por acciones y gastarlas',
    resumenCorto: 'FIN_TURNO · encadena gastar todas',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'FIN_TURNO',
      deTurno: 'propio',
      tipoEfecto: 'AÑADIR_BLINDAJE',
      cantidadModo: 'expresion',
      cantidadExpresion: 'turno.acciones_restantes',
      efectoSecundario: 'gastar_todas_acciones',
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'adyacentes(self)',
        filtroContenido: 'ocupadas',
        seleccion: 'aleatorio',
        seleccionCantidad: 1,
      },
    },
  },
  {
    id: 'bono_al_lanzar',
    categoria: 'economia',
    etiqueta: 'Ganar atributos al lanzar osito',
    resumenCorto: 'AL_LANZAR · blindaje + cristal',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'AL_LANZAR',
      sujeto: 'propio',
      tipoEfecto: 'MODIFICAR_ATRIBUTO',
      atributoModificar: 'blindaje',
      modoModificar: 'sumar',
      cantidadModo: 'fijo',
      cantidadNumero: 1,
      efectoSecundario: 'generar_cristal',
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'self',
        filtroContenido: 'ninguno',
        seleccion: 'todos',
      },
    },
  },

  // 2. Espíritu y Atributos
  {
    id: 'espiritu_adyacente',
    categoria: 'espiritu_atributos',
    etiqueta: 'Aura de espíritu (x+1 cristal)',
    resumenCorto: 'INICIO_TURNO · +1 espíritu adyacente',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'INICIO_TURNO',
      deTurno: 'propio',
      tipoCoste: 'GASTAR',
      recurso: 'cristal',
      costeCantidad: 2,
      costeCantidadExpr: 'self.espiritu + 1',
      tipoEfecto: 'MODIFICAR_ESPIRITU',
      deltaExpresion: '1',
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'adyacentes(self)',
        filtroContenido: 'ninguno',
        seleccion: 'todos',
      },
    },
  },
  {
    id: 'cosecha_espiritu_fin',
    categoria: 'espiritu_atributos',
    etiqueta: 'Tributo por nivel de espíritu',
    resumenCorto: 'FIN_TURNO · +daño = casilla.espiritu',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'FIN_TURNO',
      deTurno: 'propio',
      tipoEfecto: 'MODIFICAR_ATRIBUTO',
      atributoModificar: 'dano',
      modoModificar: 'sumar',
      cantidadModo: 'expresion',
      cantidadExpresion: 'casilla.espiritu',
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'adyacentes(self)',
        filtroContenido: 'ocupadas',
        seleccion: 'aleatorio',
        seleccionCantidad: 1,
      },
    },
  },
  {
    id: 'curar_y_potenciar_adyacentes',
    categoria: 'espiritu_atributos',
    etiqueta: 'Curar y potenciar X adyacentes',
    resumenCorto: 'INICIO_TURNO · cura +1 vida y +1 daño',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'INICIO_TURNO',
      deTurno: 'propio',
      tipoEfecto: 'CURAR',
      cantidadModo: 'fijo',
      cantidadNumero: 1,
      efectoSecundario: 'mod_dano_adyacentes',
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'adyacentes(self)',
        filtroContenido: 'ocupadas',
        seleccion: 'elegido',
        seleccionQuien: 'propio',
        seleccionCantidad: 2,
      },
    },
  },
  {
    id: 'umbral_vida_exacta',
    categoria: 'espiritu_atributos',
    etiqueta: 'Efecto al alcanzar umbral exacto',
    resumenCorto: 'AL_ALCANZAR_UMBRAL · vida == 3',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'AL_ALCANZAR_UMBRAL',
      sujeto: 'self',
      usarCondicion: true,
      condicionAtributo: 'self.vida',
      condicionOperador: '==',
      condicionValor: '3',
      usarLimite: true,
      limitePor: 'partida',
      limiteMax: 1,
      tipoEfecto: 'AÑADIR_BLINDAJE',
      cantidadModo: 'fijo',
      cantidadNumero: 2,
      efectoSecundario: 'generar_cristal',
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'self',
        filtroContenido: 'ninguno',
        seleccion: 'todos',
      },
    },
  },
  {
    id: 'dano_igual_vida',
    categoria: 'espiritu_atributos',
    etiqueta: 'Daño igual a su vida actual',
    resumenCorto: 'Modificador · impacto.declarar',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'modificador',
      modId: 'dano_vital',
      modHook: 'impacto.declarar',
      usarCondicion: false,
      modModifica: 'dano = self.vida',
    },
  },

  // 3. Combate, Spray y Lanzamientos
  {
    id: 'lluvia_cristales',
    categoria: 'combate_lanzamiento',
    etiqueta: 'Daño a n casillas = cristales turno',
    resumenCorto: 'ACCION · n dinámico aleatorio',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'accion',
      accionId: 'LANZAR_CRISTAL',
      accionConsumeTurno: true,
      tipoCoste: 'DESTRUIRSE',
      costeCausa: 'lanzamiento',
      tipoEfecto: 'DAÑAR',
      cantidadModo: 'fijo',
      cantidadNumero: 1,
      origenDano: 'impacto',
      anulable: true,
      generaImpacto: true,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'tablero(rival)',
        filtroContenido: 'ninguno',
        seleccion: 'aleatorio',
        seleccionCantidad: 1,
        seleccionCantidadExpr: 'turno.cristales_generados',
      },
    },
  },
  {
    id: 'spray_3x3_vital',
    categoria: 'combate_lanzamiento',
    etiqueta: 'Ataque Spray 3×3 (máx. 9 casillas)',
    resumenCorto: 'ACCION · ATACAR modo spray',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'accion',
      accionId: 'LANZAR_SPRAY',
      accionConsumeTurno: true,
      tipoCoste: 'DESTRUIRSE',
      costeCausa: 'lanzamiento',
      tipoEfecto: 'ATACAR',
      modoAtaque: 'spray',
      danoEfecto: '1',
      maxCasillasSpray: 9,
      explosivo: false,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'spray(self)',
        sprayCantidadExpr: 'min(self.dano, 9)',
        filtroContenido: 'ninguno',
        seleccion: 'todos',
      },
    },
  },
  {
    id: 'lanzar_aleatorio',
    categoria: 'combate_lanzamiento',
    etiqueta: 'Lanzarse y atacar casilla aleatoria',
    resumenCorto: 'ACCION · ATACAR aleatorio con self.dano',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'accion',
      accionId: 'LANZAR_AZAR',
      accionConsumeTurno: true,
      tipoCoste: 'DESTRUIRSE',
      costeCausa: 'lanzamiento',
      tipoEfecto: 'ATACAR',
      modoAtaque: 'aleatorio',
      danoEfecto: 'self.dano',
      explosivo: true,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'tablero(rival)',
        filtroContenido: 'ninguno',
        seleccion: 'aleatorio',
        seleccionCantidad: 1,
      },
    },
  },
  {
    id: 'auto_lanzar_inicio',
    categoria: 'combate_lanzamiento',
    etiqueta: 'Lanzar un osito por condición',
    resumenCorto: 'INICIO_TURNO · LANZAR_OSITO',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'INICIO_TURNO',
      deTurno: 'propio',
      usarCondicion: true,
      condicionAtributo: 'turno.cristales_generados',
      condicionOperador: '>=',
      condicionValor: '2',
      tipoEfecto: 'LANZAR_OSITO',
      ositoSecundarioSelector: 'aleatorio(1, ocupadas(adyacentes(self)))',
      pagarCosteLanzamiento: true,
      explosivo: false,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'tablero(rival)',
        filtroContenido: 'ninguno',
        seleccion: 'aleatorio',
        seleccionCantidad: 1,
      },
    },
  },
  {
    id: 'venganza_multizona',
    categoria: 'combate_lanzamiento',
    etiqueta: '+1 daño al morir aliado (multizona)',
    resumenCorto: 'AL_DESTRUIRSE · zona cualquiera',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'AL_DESTRUIRSE',
      sujeto: 'propio',
      zona: 'cualquiera',
      tipoEfecto: 'MODIFICAR_ATRIBUTO',
      atributoModificar: 'dano',
      modoModificar: 'sumar',
      cantidadModo: 'fijo',
      cantidadNumero: 1,
      usarDuracionEfecto: true,
      duracionUnidad: 'este_turno_o_siguiente',
      duracionCantidad: 1,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'self',
        filtroContenido: 'ninguno',
        seleccion: 'todos',
      },
    },
  },

  // 4. Almacén, Devoración y Color
  {
    id: 'devorar_adyacente',
    categoria: 'almacen_mutacion',
    etiqueta: 'Devorar adyacente y absorber stats',
    resumenCorto: 'INICIO_TURNO · DEVORAR vida/daño/blindaje',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'INICIO_TURNO',
      deTurno: 'propio',
      opcional: true,
      tipoEfecto: 'DEVORAR',
      absorberAtributos: ['vida', 'dano', 'blindaje'],
      causaDestruccion: 'sacrificio',
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'adyacentes(self)',
        filtroContenido: 'ocupadas',
        seleccion: 'elegido',
        seleccionQuien: 'propio',
        seleccionCantidad: 1,
      },
    },
  },
  {
    id: 'drenar_adyacente',
    categoria: 'almacen_mutacion',
    etiqueta: 'Absorber vida hacia daño propio',
    resumenCorto: 'INICIO_TURNO · DRENAR_ATRIBUTO',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'INICIO_TURNO',
      deTurno: 'propio',
      tipoEfecto: 'DRENAR_ATRIBUTO',
      atributoOrigen: 'vida',
      atributoDestino: 'dano',
      destinoSelector: 'self',
      cantidadModo: 'fijo',
      cantidadNumero: 1,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'adyacentes(self)',
        filtroContenido: 'ocupadas',
        seleccion: 'elegido',
        seleccionQuien: 'propio',
        seleccionCantidad: 1,
      },
    },
  },
  {
    id: 'almacen_tactico',
    categoria: 'almacen_mutacion',
    etiqueta: 'Guardar en almacén (3 ranuras)',
    resumenCorto: 'AL_COLOCAR · excluye al Rey',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'AL_COLOCAR',
      sujeto: 'self',
      tipoEfecto: 'ALMACENAR',
      colocarHasta: 'hasta_accion',
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'adyacentes(self)',
        filtroContenido: 'ocupadas',
        seleccion: 'elegido',
        seleccionQuien: 'propio',
        seleccionCantidad: 1,
      },
    },
  },
  {
    id: 'desplegar_almacen_inicio',
    categoria: 'almacen_mutacion',
    etiqueta: 'Desplegar osito del almacén',
    resumenCorto: 'INICIO_TURNO · DESPLEGAR_ALMACEN',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'INICIO_TURNO',
      deTurno: 'propio',
      usarCondicion: true,
      condicionAtributo: 'almacen.espacio',
      condicionOperador: '<',
      condicionValor: '3',
      tipoEfecto: 'DESPLEGAR_ALMACEN',
      ositoSecundarioSelector: 'elegido(propio, almacen(propio), 1)',
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'tablero(propio)',
        filtroContenido: 'vacias',
        seleccion: 'elegido',
        seleccionQuien: 'propio',
        seleccionCantidad: 1,
      },
    },
  },
  {
    id: 'robar_color_rival',
    categoria: 'almacen_mutacion',
    etiqueta: 'Robar color a casilla ocupada',
    resumenCorto: 'AL_COLOCAR · ROBAR_COLOR aleatorio',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'AL_COLOCAR',
      sujeto: 'self',
      tipoEfecto: 'ROBAR_COLOR',
      colorRobar: 'aleatorio',
      soloSiOcupada: true,
      destinoSelector: 'self',
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'tablero(rival)',
        filtroContenido: 'ocupadas',
        seleccion: 'elegido',
        seleccionQuien: 'propio',
        seleccionCantidad: 1,
      },
    },
  },

  // 5. Neblina, Ilusiones y Condenas
  {
    id: 'absorber_neblina_cercana',
    categoria: 'neblina_ilusion_condena',
    etiqueta: 'Absorber neblina alrededor',
    resumenCorto: 'INICIO_TURNO · ABSORBER_NEBLINA',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'INICIO_TURNO',
      deTurno: 'propio',
      tipoEfecto: 'ABSORBER_NEBLINA',
      cantidadModo: 'fijo',
      cantidadNumero: 1,
      recursoOtorgadoNeblina: 'cristal',
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'area(self)',
        areaForma: 'cuadro',
        areaRadio: 1,
        areaCentro: false,
        filtroContenido: 'nubladas',
        seleccion: 'todos',
      },
    },
  },
  {
    id: 'colocar_neblina_propia',
    categoria: 'neblina_ilusion_condena',
    etiqueta: 'Colocar neblina a su alrededor',
    resumenCorto: 'INICIO_TURNO · NUBLAR entorno',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'INICIO_TURNO',
      deTurno: 'propio',
      tipoEfecto: 'NUBLAR',
      cantidadModo: 'fijo',
      cantidadNumero: 1,
      usarDuracionEfecto: true,
      duracionUnidad: 'turnos_globales',
      duracionCantidad: 2,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'area(self)',
        areaForma: 'cuadro',
        areaRadio: 1,
        areaCentro: false,
        filtroContenido: 'ninguno',
        seleccion: 'todos',
      },
    },
  },
  {
    id: 'quitar_neblina_enemiga',
    categoria: 'neblina_ilusion_condena',
    etiqueta: 'Quitar neblina del enemigo',
    resumenCorto: 'INICIO_TURNO · DESPEJAR rival',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'INICIO_TURNO',
      deTurno: 'propio',
      tipoEfecto: 'DESPEJAR',
      duracionNeblina: 2,
      fuenteNeblina: 'revelar',
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'tablero(rival)',
        filtroContenido: 'nubladas',
        seleccion: 'elegido',
        seleccionQuien: 'propio',
        seleccionCantidad: 1,
      },
    },
  },
  {
    id: 'ilusion_suplantadora_explosiva',
    categoria: 'neblina_ilusion_condena',
    etiqueta: 'Ilusión suplantadora con secuela',
    resumenCorto: 'AL_COLOCAR · al disiparse daña rival',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'AL_COLOCAR',
      sujeto: 'self',
      tipoEfecto: 'CREAR_ILUSION',
      ositoAparente: 'rojo',
      suplantarReal: true,
      disiparAlGolpe: true,
      duracionUnidad: 'turnos_globales',
      duracionCantidad: 2,
      ilusionAlDisiparse: 'danar_rival',
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'tablero(propio)',
        filtroContenido: 'ocupadas',
        seleccion: 'elegido',
        seleccionQuien: 'propio',
        seleccionCantidad: 1,
      },
    },
  },
  {
    id: 'condenar_casilla_mortal',
    categoria: 'neblina_ilusion_condena',
    etiqueta: 'Condenar casilla enemiga',
    resumenCorto: 'INICIO_TURNO · daño al colocar / fin turno',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'INICIO_TURNO',
      deTurno: 'propio',
      tipoEfecto: 'CONDENAR_CASILLA',
      danoEfecto: '3',
      modoCondena: 'ambas',
      impedirSiMenor: true,
      destruirSiPresente: true,
      usarDuracionEfecto: true,
      duracionUnidad: 'turnos_rivales',
      duracionCantidad: 2,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'tablero(rival)',
        filtroContenido: 'ninguno',
        seleccion: 'elegido',
        seleccionQuien: 'propio',
        seleccionCantidad: 1,
      },
    },
  },

  // 6. Nuevas plantillas con orden, filtro numérico, módulo y contexto tipado de evento
  {
    id: 'curar_mas_herido',
    categoria: 'espiritu_atributos',
    etiqueta: 'Curar al adyacente más herido',
    resumenCorto: 'INICIO_TURNO · minimo_por(vida, 1)',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'INICIO_TURNO',
      deTurno: 'propio',
      tipoEfecto: 'CURAR',
      cantidadModo: 'fijo',
      cantidadNumero: 1,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'adyacentes(self)',
        filtroContenido: 'ocupadas',
        ordenSeleccion: 'minimo_por',
        ordenAtributo: 'vida',
        ordenCantidad: '1',
        seleccion: 'todos',
      },
    },
  },
  {
    id: 'disparo_al_mas_blindado',
    categoria: 'combate_lanzamiento',
    etiqueta: 'Romper blindaje al más blindado',
    resumenCorto: 'INICIO_TURNO · filtrar + maximo_por',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'INICIO_TURNO',
      deTurno: 'propio',
      tipoEfecto: 'QUITAR_BLINDAJE',
      cantidadModo: 'fijo',
      cantidadNumero: 1,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'tablero(rival)',
        filtroContenido: 'ocupadas',
        filtroNumericoActivo: true,
        filtroNumericoAtributo: 'blindaje',
        filtroNumericoOperador: '>=',
        filtroNumericoValor: '1',
        ordenSeleccion: 'maximo_por',
        ordenAtributo: 'blindaje',
        ordenCantidad: '1',
        seleccion: 'todos',
      },
    },
  },
  {
    id: 'diezmo_cristales_modulo',
    categoria: 'economia',
    etiqueta: 'Diezmo en turnos pares (div / mod)',
    resumenCorto: 'FIN_TURNO · mod(turno,2)==0 · div(...,2)',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'FIN_TURNO',
      deTurno: 'propio',
      usarCondicion: true,
      condicionAtributo: 'mod(turno.numero, 2)',
      condicionOperador: '==',
      condicionValor: '0',
      tipoEfecto: 'GENERAR',
      recurso: 'cristal',
      cantidadModo: 'expresion',
      cantidadExpresion: 'div(turno.cristales_generados, 2)',
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'self',
        filtroContenido: 'ninguno',
        seleccion: 'todos',
      },
    },
  },
  {
    id: 'emboscada_desde_almacen',
    categoria: 'almacen_mutacion',
    etiqueta: 'Emboscada al salir del almacén',
    resumenCorto: 'AL_COLOCAR · evento.desde_almacen',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'AL_COLOCAR',
      sujeto: 'self',
      usarCondicion: true,
      condicionAtributo: 'evento.desde_almacen',
      condicionOperador: '==',
      condicionValor: 'true',
      tipoEfecto: 'MODIFICAR_ATRIBUTO',
      atributoModificar: 'dano',
      modoModificar: 'sumar',
      cantidadModo: 'fijo',
      cantidadNumero: 2,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'self',
        filtroContenido: 'ninguno',
        seleccion: 'todos',
      },
    },
  },

  // 7. Auras continuas, Geometría Espejo/Borde, Costes y Eventos/Efectos activos
  {
    id: 'aura_dano_adyacente',
    categoria: 'auras_geometria',
    etiqueta: 'Aura continua +1 daño adyacente',
    resumenCorto: 'AURA · ocupadas(adyacentes(self))',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'aura',
      auraId: 'aura_valor',
      auraAtributo: 'dano',
      cantidadModo: 'fijo',
      cantidadNumero: 1,
      usarCondicion: false,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'adyacentes(self)',
        proyeccion: 'ninguna',
        filtroContenido: 'ocupadas',
        seleccion: 'todos',
      },
    },
  },
  {
    id: 'descuento_coste_cristal',
    categoria: 'auras_geometria',
    etiqueta: 'Descuento -1 cristal al colocar',
    resumenCorto: 'Modificador · hook coste.calcular',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'modificador',
      modId: 'descuento_coste',
      modHook: 'coste.calcular',
      usarCondicion: false,
      modModifica: 'coste = max(0, coste - 1)',
    },
  },
  {
    id: 'impacto_espejo_frontal',
    categoria: 'auras_geometria',
    etiqueta: 'Disparo exacto a casilla espejo',
    resumenCorto: 'ACCION · IMPACTAR sobre espejo(self)',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'accion',
      accionId: 'DISPARO_ESPEJO',
      accionConsumeTurno: true,
      tipoCoste: 'GASTAR',
      recurso: 'cristal',
      costeCantidad: 1,
      tipoEfecto: 'IMPACTAR',
      danoEfecto: 'self.dano',
      explosivo: false,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'self',
        proyeccion: 'espejo',
        filtroContenido: 'ninguno',
        seleccion: 'todos',
      },
    },
  },
  {
    id: 'muralla_borde_tablero',
    categoria: 'auras_geometria',
    etiqueta: 'Blindaje a ositos del borde',
    resumenCorto: 'INICIO_TURNO · borde(tablero(propio))',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'INICIO_TURNO',
      deTurno: 'propio',
      tipoEfecto: 'AÑADIR_BLINDAJE',
      cantidadModo: 'fijo',
      cantidadNumero: 1,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'tablero(propio)',
        proyeccion: 'borde',
        filtroContenido: 'ocupadas',
        seleccion: 'todos',
      },
    },
  },
  {
    id: 'cruza_umbral_vida_limpio',
    categoria: 'auras_geometria',
    etiqueta: 'Cruce exacto de umbral sin re-disparo',
    resumenCorto: 'AL_ALCANZAR_UMBRAL · cruza_umbral(vida, 3)',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'AL_ALCANZAR_UMBRAL',
      sujeto: 'self',
      usarCondicion: true,
      condicionAtributo: 'cruza_umbral(vida, 3)',
      tipoEfecto: 'AÑADIR_BLINDAJE',
      cantidadModo: 'fijo',
      cantidadNumero: 2,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'self',
        filtroContenido: 'ninguno',
        seleccion: 'todos',
      },
    },
  },
  {
    id: 'empuje_tactico_colocar',
    categoria: 'auras_geometria',
    etiqueta: 'Empujar adyacentes al colocarse',
    resumenCorto: 'AL_COLOCAR · EMPUJAR arriba 1 casilla',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'AL_COLOCAR',
      sujeto: 'self',
      tipoEfecto: 'EMPUJAR',
      dirEmpujar: 'arriba',
      nEmpujar: 1,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'adyacentes(self)',
        filtroContenido: 'ocupadas',
        seleccion: 'todos',
      },
    },
  },
  {
    id: 'redirigir_escudo_vivo',
    categoria: 'auras_geometria',
    etiqueta: 'Redirigir impacto hacia sí mismo',
    resumenCorto: 'AL_IMPACTO_ADYACENTE · REDIRIGIR_IMPACTO',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'AL_IMPACTO_ADYACENTE',
      sujeto: 'self',
      tipoEfecto: 'REDIRIGIR_IMPACTO',
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'self',
        filtroContenido: 'ninguno',
        seleccion: 'todos',
      },
    },
  },
  {
    id: 'emboscada_neblina_robar',
    categoria: 'auras_geometria',
    etiqueta: 'Robar cristal al moverse bajo neblina',
    resumenCorto: 'AL_MOVERSE · casilla.tiene_neblina -> ROBAR',
    estado: {
      ...ESTADO_EDITOR_INICIAL,
      modo: 'regla',
      evento: 'AL_MOVERSE',
      sujeto: 'self',
      usarCondicion: true,
      condicionAtributo: 'casilla.tiene_neblina',
      condicionOperador: '==',
      condicionValor: 'true',
      tipoEfecto: 'ROBAR',
      recurso: 'cristal',
      cantidadModo: 'fijo',
      cantidadNumero: 1,
      selector: {
        ...SELECTOR_VISUAL_POR_DEFECTO,
        origenBase: 'self',
        filtroContenido: 'ninguno',
        seleccion: 'todos',
      },
    },
  },
];

function parsearNumeroOExpr(val: string, fallback = 1): number | string {
  const t = val.trim();
  if (!t) return fallback;
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  return t;
}

function construirAlDisiparse(preset: IlusionAlDisiparsePreset): Efecto[] | undefined {
  switch (preset) {
    case 'ninguno':
      return undefined;
    case 'danar_rival':
      return [
        {
          tipo: 'DAÑAR',
          objetivo: 'aleatorio(1, ocupadas(tablero(rival)))',
          cantidad: 2,
          origen: 'explosion',
          anulable: false,
          genera_impacto: false,
        },
      ];
    case 'generar_cristal':
      return [{ tipo: 'GENERAR', recurso: 'cristal', cantidad: 1 }];
    case 'explotar_cruz':
      return [
        {
          tipo: 'EXPLOTAR',
          casilla: 'self',
          forma: 'cruz',
          radio: 1,
          dano: 1,
        },
      ];
  }
}

function construirEfectoSecundario(preset: EfectoSecundarioPreset): Efecto | null {
  switch (preset) {
    case 'ninguno':
      return null;
    case 'gastar_todas_acciones':
      return { tipo: 'GASTAR_ACCIONES', cantidad: 'todas' };
    case 'generar_cristal':
      return { tipo: 'GENERAR', recurso: 'cristal', cantidad: 1 };
    case 'blindaje_self':
      return { tipo: 'AÑADIR_BLINDAJE', objetivo: 'self', cantidad: 1 };
    case 'dano_self_temporal':
      return {
        tipo: 'MODIFICAR_ATRIBUTO',
        objetivo: 'self',
        atributo: 'dano',
        modo: 'sumar',
        cantidad: 1,
        duracion: { unidad: 'turnos_propios', cantidad: 1 },
      };
    case 'mod_dano_adyacentes':
      return {
        tipo: 'MODIFICAR_ATRIBUTO',
        objetivo: 'ocupadas(adyacentes(self))',
        atributo: 'dano',
        modo: 'sumar',
        cantidad: 1,
        duracion: { unidad: 'turnos_propios', cantidad: 1 },
      };
    case 'revelar_rival':
      return {
        tipo: 'REVELAR',
        objetivo: 'aleatorio(1, tablero(rival))',
      };
  }
}

export function construirCostesEditor(st: EstadoEditor): Efecto[] {
  if (st.tipoCoste === 'ninguno') return [];
  if (st.tipoCoste === 'DESTRUIRSE') {
    return [{ tipo: 'DESTRUIRSE', causa: st.costeCausa }];
  }
  if (st.tipoCoste === 'GASTAR') {
    const cantidad =
      st.costeCantidadExpr.trim().length > 0
        ? parsearNumeroOExpr(st.costeCantidadExpr, st.costeCantidad)
        : st.costeCantidad;
    return [
      {
        tipo: 'GASTAR',
        recurso: st.recurso || 'cristal',
        cantidad,
        ...(st.costeEscalar
          ? {
              escalado: {
                factor: st.costeEscaladoFactor,
                por: st.costeEscaladoPor,
                reinicio: st.costeEscaladoReinicio,
              },
            }
          : {}),
      },
    ];
  }
  return [
    {
      tipo: 'CAMBIAR_CONTADOR',
      objetivo: 'self',
      nombre: st.costeContadorNombre || 'cargas',
      delta: -Math.abs(st.costeCantidad),
    },
  ];
}

export function construirEfectoPrincipalEditor(
  st: EstadoEditor,
  selectorCompilado: string
): Efecto {
  const cantidadCompilada: number | string =
    st.cantidadModo === 'contar_adyacentes'
      ? 'contar(ocupadas(adyacentes(self)))'
      : st.cantidadModo === 'expresion'
      ? st.cantidadExpresion || '1'
      : st.cantidadNumero;

  const duracionConstruida: DuracionTemporal = {
    unidad: st.duracionUnidad,
    cantidad: Math.max(1, st.duracionCantidad),
  };

  switch (st.tipoEfecto) {
    case 'GENERAR':
      return {
        tipo: 'GENERAR',
        recurso: st.recurso || 'cristal',
        cantidad: cantidadCompilada,
      };
    case 'ROBAR':
      return {
        tipo: 'ROBAR',
        recurso: st.recurso || 'cristal',
        cantidad: cantidadCompilada,
      };
    case 'GASTAR':
      return {
        tipo: 'GASTAR',
        recurso: st.recurso || 'cristal',
        cantidad: cantidadCompilada,
        ...(st.efectoEscalar
          ? {
              escalado: {
                factor: st.costeEscaladoFactor,
                por: st.costeEscaladoPor,
                reinicio: st.costeEscaladoReinicio,
              },
            }
          : {}),
      };
    case 'ACCION_EXTRA':
      return {
        tipo: 'ACCION_EXTRA',
        cantidad: cantidadCompilada,
      };
    case 'GASTAR_ACCIONES':
      return {
        tipo: 'GASTAR_ACCIONES',
        cantidad: st.gastarTodasAcciones ? 'todas' : cantidadCompilada,
      };
    case 'DAÑAR':
      return {
        tipo: 'DAÑAR',
        objetivo: selectorCompilado,
        cantidad: cantidadCompilada,
        origen: st.origenDano,
        anulable: st.anulable,
        genera_impacto: st.generaImpacto,
      };
    case 'CURAR':
      return {
        tipo: 'CURAR',
        objetivo: selectorCompilado,
        cantidad: cantidadCompilada,
      };
    case 'AÑADIR_BLINDAJE':
      return {
        tipo: 'AÑADIR_BLINDAJE',
        objetivo: selectorCompilado,
        cantidad: cantidadCompilada,
      };
    case 'QUITAR_BLINDAJE':
      return {
        tipo: 'QUITAR_BLINDAJE',
        objetivo: selectorCompilado,
        cantidad: cantidadCompilada,
      };
    case 'MODIFICAR_ATRIBUTO':
      return {
        tipo: 'MODIFICAR_ATRIBUTO',
        objetivo: selectorCompilado,
        atributo: st.atributoModificar,
        modo: st.modoModificar,
        cantidad: cantidadCompilada,
        ...(st.usarDuracionEfecto ? { duracion: duracionConstruida } : {}),
      };
    case 'DRENAR_ATRIBUTO':
      return {
        tipo: 'DRENAR_ATRIBUTO',
        origen: selectorCompilado,
        destino: st.destinoSelector || 'self',
        atributo_origen: st.atributoOrigen,
        atributo_destino: st.atributoDestino,
        cantidad: cantidadCompilada,
      };
    case 'DEVORAR':
      return {
        tipo: 'DEVORAR',
        objetivo: selectorCompilado,
        absorber:
          st.absorberAtributos.length > 0 ? st.absorberAtributos : ['vida'],
        causa: st.causaDestruccion,
      };
    case 'DESTRUIR':
      return {
        tipo: 'DESTRUIR',
        objetivo: selectorCompilado,
        causa: st.causaDestruccion,
      };
    case 'DESTRUIRSE':
      return { tipo: 'DESTRUIRSE', causa: st.causaDestruccion };
    case 'TRANSFORMAR':
      return st.transformarModo === 'con'
        ? {
            tipo: 'TRANSFORMAR',
            objetivo: selectorCompilado,
            con: st.transformarTipo,
          }
        : {
            tipo: 'TRANSFORMAR',
            objetivo: selectorCompilado,
            en: st.transformarTipo,
          };
    case 'CREAR':
      return {
        tipo: 'CREAR',
        tipo_osito: st.tipoOsitoCrear || 'rojo',
        casilla: selectorCompilado,
      };
    case 'AÑADIR_ETIQUETA':
      return {
        tipo: 'AÑADIR_ETIQUETA',
        objetivo: selectorCompilado,
        etiqueta: st.etiqueta,
        ...(st.siPosible ? { si_posible: true } : {}),
      };
    case 'QUITAR_ETIQUETA':
      return {
        tipo: 'QUITAR_ETIQUETA',
        objetivo: selectorCompilado,
        etiqueta: st.etiqueta,
        ...(st.siPosible ? { si_posible: true } : {}),
      };
    case 'ROBAR_COLOR':
      return {
        tipo: 'ROBAR_COLOR',
        objetivo: selectorCompilado,
        color: st.colorRobar,
        ...(st.destinoSelector ? { otorgar_a: st.destinoSelector } : {}),
        solo_si_ocupada: st.soloSiOcupada,
      };
    case 'AÑADIR_MODULO':
      return {
        tipo: 'AÑADIR_MODULO',
        objetivo: selectorCompilado,
        modulo: st.modulo,
      };
    case 'QUITAR_MODULO':
      return {
        tipo: 'QUITAR_MODULO',
        objetivo: selectorCompilado,
        modulo: st.modulo,
      };
    case 'APLICAR_ESTADO':
      return {
        tipo: 'APLICAR_ESTADO',
        objetivo: selectorCompilado,
        estado: st.estadoNombre || 'potenciado',
        duracion: duracionConstruida,
      };
    case 'CAMBIAR_CONTADOR':
      return {
        tipo: 'CAMBIAR_CONTADOR',
        objetivo: selectorCompilado,
        nombre: st.contadorNombre || 'cargas',
        delta: st.deltaContador,
      };
    case 'MODIFICAR_ESPIRITU':
      return {
        tipo: 'MODIFICAR_ESPIRITU',
        casilla: selectorCompilado,
        delta: parsearNumeroOExpr(st.deltaExpresion, 1),
      };
    case 'MOVER':
      return {
        tipo: 'MOVER',
        osito: selectorCompilado,
        alcance: st.alcanceMover,
      };
    case 'EMPUJAR':
      return {
        tipo: 'EMPUJAR',
        objetivo: selectorCompilado,
        dir: st.dirEmpujar || 'arriba',
        n: Math.max(1, st.nEmpujar || 1),
      };
    case 'INTERCAMBIAR':
      return {
        tipo: 'INTERCAMBIAR',
        a: selectorCompilado,
        b: st.selectorB || 'aleatorio(1, ocupadas(tablero(propio)))',
      };
    case 'SALTAR_TURNO':
      return {
        tipo: 'SALTAR_TURNO',
        jugador: st.jugadorSaltarTurno || 'rival',
      };
    case 'ALMACENAR':
      return {
        tipo: 'ALMACENAR',
        objetivo: selectorCompilado,
        colocar_hasta: st.colocarHasta,
      };
    case 'DESPLEGAR_ALMACEN':
      return {
        tipo: 'DESPLEGAR_ALMACEN',
        osito: st.ositoSecundarioSelector || 'elegido(propio, almacen(propio), 1)',
        casilla: selectorCompilado,
      };
    case 'REVELAR':
      return { tipo: 'REVELAR', objetivo: selectorCompilado };
    case 'NUBLAR':
      return {
        tipo: 'NUBLAR',
        objetivo: selectorCompilado,
        cantidad: cantidadCompilada,
        ...(st.usarDuracionEfecto ? { duracion: duracionConstruida } : {}),
      };
    case 'ABSORBER_NEBLINA':
      return {
        tipo: 'ABSORBER_NEBLINA',
        objetivo: selectorCompilado,
        cantidad: cantidadCompilada,
        ...(st.recursoOtorgadoNeblina.trim()
          ? { recurso_otorgado: st.recursoOtorgadoNeblina.trim() }
          : {}),
      };
    case 'DESPEJAR':
      return {
        tipo: 'DESPEJAR',
        objetivo: selectorCompilado,
        duracion: st.duracionNeblina,
        fuente: st.fuenteNeblina,
      };
    case 'IMPACTAR':
      return {
        tipo: 'IMPACTAR',
        origen: 'self',
        casilla:
          st.modo === 'accion' &&
          st.selector.origenBase === '$objetivo' &&
          (!st.selector.proyeccion || st.selector.proyeccion === 'ninguna')
            ? '$objetivo'
            : selectorCompilado,
        ...(st.danoEfecto.trim()
          ? { dano: parsearNumeroOExpr(st.danoEfecto, 1) }
          : {}),
        explosivo: st.explosivo,
      };
    case 'ATACAR':
      return {
        tipo: 'ATACAR',
        origen: 'self',
        casilla: selectorCompilado,
        modo: st.modoAtaque,
        ...(st.danoEfecto.trim()
          ? { dano: parsearNumeroOExpr(st.danoEfecto, 1) }
          : {}),
        ...(st.modoAtaque === 'spray'
          ? { max_casillas: Math.min(9, Math.max(1, st.maxCasillasSpray)) }
          : {}),
        explosivo: st.explosivo,
      };
    case 'LANZAR_OSITO':
      return {
        tipo: 'LANZAR_OSITO',
        osito: st.ositoSecundarioSelector || 'self',
        casilla: selectorCompilado,
        explosivo: st.explosivo,
        pagar_coste: st.pagarCosteLanzamiento,
      };
    case 'ANULAR_IMPACTO':
      return { tipo: 'ANULAR_IMPACTO' };
    case 'REDIRIGIR_IMPACTO':
      return {
        tipo: 'REDIRIGIR_IMPACTO',
        casilla: selectorCompilado,
      };
    case 'EXPLOTAR':
      return {
        tipo: 'EXPLOTAR',
        casilla: selectorCompilado,
        forma: st.formaExplotar,
        radio: st.radioExplotar,
        dano: cantidadCompilada,
      };
    case 'CREAR_ILUSION': {
      const alDisiparse = construirAlDisiparse(st.ilusionAlDisiparse);
      return {
        tipo: 'CREAR_ILUSION',
        casilla: selectorCompilado,
        osito_aparente: st.ositoAparente || 'rojo',
        duracion: duracionConstruida,
        suplantar_real: st.suplantarReal,
        disipar_al_golpe: st.disiparAlGolpe,
        ...(alDisiparse ? { al_disiparse: alDisiparse } : {}),
      };
    }
    case 'CONDENAR_CASILLA':
      return {
        tipo: 'CONDENAR_CASILLA',
        casilla: selectorCompilado,
        dano: parsearNumeroOExpr(st.danoEfecto, 2),
        modo_condena: st.modoCondena,
        impedir_si_menor: st.impedirSiMenor,
        destruir_si_presente: st.destruirSiPresente,
        ...(st.usarDuracionEfecto ? { duracion: duracionConstruida } : {}),
      };
    default:
      return { tipo: 'ANULAR_IMPACTO' };
  }
}

export function compilarArtefactoEditor(st: EstadoEditor): {
  artefacto: Regla | AccionActiva | ModificadorResolucion | ReglaAura;
  selectorCompilado: string;
  condicionDsl?: string;
} {
  const selectorCompilado = compilarSelectorVisual(st.selector);
  const esPredicadoUnario =
    st.condicionAtributo.startsWith('cruza_umbral(') ||
    st.condicionAtributo.startsWith('self.tiene(') ||
    st.condicionAtributo.startsWith('self.estado(') ||
    st.condicionAtributo.startsWith('objetivo.tiene(');
  const condicionDsl = st.usarCondicion
    ? st.condicionLibre && st.condicionLibre.trim().length > 0
      ? st.condicionLibre.trim()
      : esPredicadoUnario
      ? st.condicionOperador === '==' && st.condicionValor === 'false'
        ? `no ${st.condicionAtributo}`
        : st.condicionAtributo
      : `${st.condicionAtributo} ${st.condicionOperador} ${st.condicionValor}`
    : undefined;
  const costesConstruidos = construirCostesEditor(st);
  const efectoPrincipal = construirEfectoPrincipalEditor(st, selectorCompilado);
  const efectoSec = construirEfectoSecundario(st.efectoSecundario);
  const efectosBase: Efecto[] = efectoSec
    ? [efectoPrincipal, efectoSec]
    : [efectoPrincipal];
  const efectoSino =
    st.siSinoPreset && st.siSinoPreset !== 'ninguno'
      ? construirEfectoSecundario(st.siSinoPreset)
      : null;
  const efectos: Efecto[] =
    st.envolverEnSi && st.siCondicion && st.siCondicion.trim().length > 0
      ? [
          {
            tipo: 'SI',
            condicion: st.siCondicion.trim(),
            entonces: efectosBase,
            ...(efectoSino ? { sino: [efectoSino] } : {}),
          },
        ]
      : efectosBase;

  if (st.modo === 'regla') {
    const admiteSujeto =
      st.evento !== 'INICIO_TURNO' &&
      st.evento !== 'FIN_TURNO' &&
      st.evento !== 'AL_DESTRUIR_ENEMIGO' &&
      st.evento !== 'AL_IMPACTO_FALLIDO' &&
      st.evento !== 'AL_GANAR_RECURSO';
    const usaFiltroDeTurno =
      st.evento === 'INICIO_TURNO' || st.evento === 'FIN_TURNO';

    const regla: Regla = {
      evento: st.evento,
      ...(admiteSujeto && st.sujeto !== 'self' ? { sujeto: st.sujeto } : {}),
      ...(usaFiltroDeTurno && st.deTurno !== 'propio'
        ? { de: st.deTurno }
        : {}),
      ...(st.zona !== 'tablero' ? { zona: st.zona } : {}),
      ...(condicionDsl ? { condicion: condicionDsl } : {}),
      ...(st.opcional ? { opcional: true } : {}),
      ...(st.prioridad !== 0 ? { prioridad: st.prioridad } : {}),
      ...(st.usarLimite
        ? { limite: { por: st.limitePor, max: st.limiteMax } }
        : {}),
      ...(st.visibilidad !== 'privado' ? { visibilidad: st.visibilidad } : {}),
      ...(costesConstruidos.length > 0 ? { costes: costesConstruidos } : {}),
      efectos,
    };
    return { artefacto: regla, selectorCompilado, condicionDsl };
  }

  if (st.modo === 'accion') {
    const accion: AccionActiva = {
      id: st.accionId || 'ACCION_CUSTOM',
      objetivo:
        st.selector.origenBase === '$objetivo'
          ? 'elegido(propio, tablero(rival))'
          : selectorCompilado,
      ...(condicionDsl ? { condicion: condicionDsl } : {}),
      ...(st.usarLimite
        ? { limite: { por: st.limitePor, max: st.limiteMax } }
        : {}),
      ...(!st.accionConsumeTurno ? { consume_accion: false } : {}),
      ...(costesConstruidos.length > 0 ? { costes: costesConstruidos } : {}),
      efectos,
    };
    return { artefacto: accion, selectorCompilado, condicionDsl };
  }

  if (st.modo === 'aura') {
    const cantidadAura: number | string =
      st.cantidadModo === 'contar_adyacentes'
        ? 'contar(ocupadas(adyacentes(self)))'
        : st.cantidadModo === 'expresion'
        ? st.cantidadExpresion || '1'
        : st.cantidadNumero;
    const aura: ReglaAura = {
      id: st.auraId || 'aura_custom',
      objetivo: selectorCompilado,
      atributo: st.auraAtributo || 'dano',
      cantidad: cantidadAura,
      ...(condicionDsl ? { condicion: condicionDsl } : {}),
    };
    return { artefacto: aura, selectorCompilado, condicionDsl };
  }

  const mod: ModificadorResolucion = {
    id: st.modId || 'mod_custom',
    hook: st.modHook,
    ...(condicionDsl ? { condicion: condicionDsl } : {}),
    modifica: st.modModifica || 'dano = 0',
    ...(st.prioridad !== 0 ? { prioridad: st.prioridad } : {}),
  };
  return { artefacto: mod, selectorCompilado, condicionDsl };
}
