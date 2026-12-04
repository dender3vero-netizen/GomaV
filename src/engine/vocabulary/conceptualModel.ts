import { parsearExpresion, parsearSelector } from './parser';
import type {
  AccionActiva,
  AtributoDestinoDrenaje,
  AtributoDrenable,
  AtributoFiltroSelector,
  AtributoModificable,
  CausaDestruccion,
  ColorCromatico,
  DuracionTemporal,
  Efecto,
  EscaladoCoste,
  EventoId,
  ExpresionAST,
  FormaArea,
  FuenteNeblina,
  HookModificador,
  InicioTurnoDe,
  ModificadorResolucion,
  ModoAtaque,
  ModoCondena,
  Regla,
  ReglaAura,
  SelectorAST,
  SujetoEvento,
  TipoEfecto,
  VisibilidadRegla,
  ZonaRegla,
} from './types';

/**
 * Modelo conceptual del Vocabulario del Motor (reflexión arquitectónica y semántica).
 * Describe cómo se estructuran las piezas, qué parámetros habilita cada elección
 * y cómo se traduce cualquier regla declarativa a lenguaje natural y preciso.
 */

export interface PilarConceptual {
  id: string;
  orden: string;
  titulo: string;
  preguntaClave: string;
  definicion: string;
  piezas: string[];
  reglaMental: string;
}

export const PILARES_CONCEPTUALES: readonly PilarConceptual[] = [
  {
    id: 'identidad',
    orden: '01',
    titulo: 'Identidad del Osito (Datos estáticos)',
    preguntaClave: '¿Qué es y cómo entra al tablero?',
    definicion:
      'Un osito no contiene código: es una ficha de datos con composición tricolor [R, A, B], vida base, daño base opcional (literal o dinámico como la propia vida), coste de colocación o fusión, etiquetas heredadas y módulos reutilizables.',
    piezas: ['composicion', 'vida', 'dano', 'coste / coste_fusion', 'etiquetas', 'usa (módulos)', 'rey'],
    reglaMental:
      'La composición [R, A, B] define sus etiquetas de color y genera automáticamente sus recetas de fusión por suma.',
  },
  {
    id: 'disparador',
    orden: '02',
    titulo: 'Disparador: Evento + Sujeto + Zona',
    preguntaClave: '¿Qué momento y zona despiertan esta regla?',
    definicion:
      'El evento fija el punto exacto del algoritmo (inicio o fin de turno, colocación, lanzamiento, umbral de atributo, impacto, disipación de ilusión o destrucción). El sujeto filtra a quién le ocurrió y la zona permite escuchar incluso desde el almacén o fuera del tablero.',
    piezas: ['INICIO_TURNO / FIN_TURNO', 'AL_LANZAR', 'AL_ALCANZAR_UMBRAL', 'AL_DISIPARSE_ILUSION', 'AL_DESTRUIRSE', 'zona'],
    reglaMental:
      'Nada ocurre fuera de un evento o de una acción activa; el evento decide el instante, el sujeto el alcance y la zona dónde escucha.',
  },
  {
    id: 'filtro_y_coste',
    orden: '03',
    titulo: 'Guarda: Condición + Coste + Límites',
    preguntaClave: '¿Puede ejecutarse y qué exige antes?',
    definicion:
      'Antes de aplicar efectos, el motor evalúa la expresión booleana (condicion), consulta el límite de disparos por osito, pregunta al dueño si es opcional y cobra los costes previos (destruirse, consumir contador o gastar cristales incluso con precio multiplicador por compra).',
    piezas: ['condicion', 'costes (escalado)', 'opcional', 'prioridad', 'limite', 'visibilidad'],
    reglaMental:
      'Si la condición es falsa o un coste no puede pagarse, la regla completa se salta sin efectos parciales.',
  },
  {
    id: 'selectores',
    orden: '04',
    titulo: 'Selectores y Áreas (Tuberías de casillas u ositos)',
    preguntaClave: '¿Sobre quién, qué casillas o almacén actúa?',
    definicion:
      'Los selectores funcionan como filtros encadenados de adentro hacia afuera: parten de un origen (self, tablero(rival), almacen(propio), $it, $creado), proyectan vecindad, espejo en el tablero opuesto o perímetro de borde, aplican filtros numéricos o de estado y resuelven orden o selección.',
    piezas: ['tablero() / almacen()', 'espejo() / borde()', 'adyacentes() / area() / spray()', 'filtrar() / minimo_por()', '$it / $creado / $elegido'],
    reglaMental:
      'Un selector nunca modifica el juego: solo calcula el conjunto ordenado sobre el que actuará el efecto.',
  },
  {
    id: 'efectos_y_hooks',
    orden: '05',
    titulo: 'Efectos, Modificadores y Auras (Qué cambia en el estado)',
    preguntaClave: '¿Qué transformación produce, cómo se intercepta o qué proyecta?',
    definicion:
      'Los efectos ejecutan mutaciones atómicas en orden (combate, recursos, movimiento, empuje, neblina, ilusiones, condenas y flujo compuesto). Los modificadores interceptan hooks (incluyendo cálculo de costes) sin emitir eventos, y las auras continuas proyectan bonos pasivos reversibles mientras el portador siga vivo.',
    piezas: ['MODIFICAR / DRENAR / DEVORAR', 'MOVER / EMPUJAR / INTERCAMBIAR', 'CREAR_ILUSION / CONDENAR_CASILLA', 'REDIRIGIR / ROBAR / SALTAR_TURNO', 'Modificador (9 hooks)', 'Aura continua'],
    reglaMental:
      'Los efectos ejecutan cambios puntuales; los modificadores interceptan pasos del pipeline; las auras recalculan estado pasivo continuo.',
  },
];

export interface ComparativaPiezaMayor {
  tipo: 'Regla reactiva' | 'Acción activa' | 'Modificador de resolución' | 'Aura continua';
  iniciador: string;
  campoClave: string;
  cuandoActua: string;
  puedeAnidarEventos: string;
  ejemplo: string;
}

export const COMPARATIVA_PIEZAS_MAYORES: readonly ComparativaPiezaMayor[] = [
  {
    tipo: 'Regla reactiva',
    iniciador: 'Automática al ocurrir un evento (o con confirmación si opcional = true).',
    campoClave: 'evento + sujeto + zona + efectos',
    cuandoActua: 'En el lote de disparos de 7.4 (inicio/fin de turno, umbral, impacto, transformación, movimiento o destrucción).',
    puedeAnidarEventos: 'Sí, los efectos crean un lote posterior (salvo IMPACTAR/ATACAR que anidan al instante).',
    ejemplo: 'Ámbar: al destruirse un adyacente, genera 1 cristal.',
  },
  {
    tipo: 'Acción activa',
    iniciador: 'El jugador activo en su turno mediante el comando ACCION.',
    campoClave: 'id + objetivo + consume_accion + efectos',
    cuandoActua: 'Durante la fase de acciones del turno (consume 1 acción salvo si consume_accion = false).',
    puedeAnidarEventos: 'Sí, inicia la cadena de lanzamiento, ataque o compra de acción.',
    ejemplo: 'Rojo: LANZAR sobre una casilla del rival; o comprar 1 acción duplicando su coste.',
  },
  {
    tipo: 'Modificador de resolución',
    iniciador: 'Pasivo e interceptivo en cada operación que toque su hook.',
    campoClave: 'hook + condicion + modifica',
    cuandoActua: 'Justo antes de ejecutar el paso (ej. dano.aplicar o coste.calcular).',
    puedeAnidarEventos: 'No: por contrato nunca genera eventos propios.',
    ejemplo: 'Blindaje / Ignífugo / Descuento de coste: altera el valor calculado al vuelo.',
  },
  {
    tipo: 'Aura continua',
    iniciador: 'Pasiva y persistente mientras el osito portador esté activo.',
    campoClave: 'objetivo + atributo + cantidad + condicion',
    cuandoActua: 'Capa continua ligada a aura.atributos: se recalcula sin acumularse.',
    puedeAnidarEventos: 'No: su efecto se revierte de inmediato cuando el portador sale del tablero.',
    ejemplo: '+1 daño continuo a los ositos adyacentes mientras este osito permanezca vivo.',
  },
];

/**
 * Metadatos de los campos permitidos por cada evento para guiar al editor visual.
 */
export interface ConfigEventoEditor {
  evento: EventoId;
  etiqueta: string;
  estado: 'activo' | 'reservado';
  admiteSujeto: boolean;
  sujetosPermitidos: SujetoEvento[];
  usaFiltroDeTurno: boolean;
  momento: string;
  ejemploUso: string;
}

export const CONFIG_EVENTOS_EDITOR: readonly ConfigEventoEditor[] = [
  {
    evento: 'INICIO_TURNO',
    etiqueta: 'Inicio de turno',
    estado: 'activo',
    admiteSujeto: false,
    sujetosPermitidos: [],
    usaFiltroDeTurno: true,
    momento: 'Al empezar un turno, tras purgar neblina y cobrar ingreso base (7.2).',
    ejemploUso: 'Amarillo (+1 cristal), generar espíritu, absorber/colocar/quitar neblina o curar adyacentes.',
  },
  {
    evento: 'FIN_TURNO',
    etiqueta: 'Fin de turno',
    estado: 'activo',
    admiteSujeto: false,
    sujetosPermitidos: [],
    usaFiltroDeTurno: true,
    momento: 'Al cerrarse las acciones de un turno (7.2), antes de pasar el control al otro jugador.',
    ejemploUso: 'Otorgar blindaje, vida, cristal o daño por nivel de espíritu y comprobar condenas de fin de turno.',
  },
  {
    evento: 'AL_COLOCAR',
    etiqueta: 'Al colocar o fusionar',
    estado: 'activo',
    admiteSujeto: true,
    sujetosPermitidos: ['self', 'adyacente', 'propio', 'enemigo', 'cualquiera'],
    usaFiltroDeTurno: false,
    momento: 'Cuando un osito entra al tablero por colocación, creación, despliegue de almacén o fusión (7.3).',
    ejemploUso: 'Turquesa transforma adyacentes con un Azul; o activar condena de casilla al colocar.',
  },
  {
    evento: 'AL_LANZAR',
    etiqueta: 'Al lanzar',
    estado: 'activo',
    admiteSujeto: true,
    sujetosPermitidos: ['self', 'adyacente', 'propio', 'enemigo', 'cualquiera'],
    usaFiltroDeTurno: false,
    momento: 'Al activar LANZAR o LANZAR_OSITO, justo antes de ejecutar el coste de destruirse (7.3).',
    ejemploUso: 'Al lanzar un osito, ganar blindaje, vida, daño o cristal.',
  },
  {
    evento: 'AL_SER_ATACADO',
    etiqueta: 'Al ser atacado (declaración)',
    estado: 'activo',
    admiteSujeto: true,
    sujetosPermitidos: ['self', 'adyacente'],
    usaFiltroDeTurno: false,
    momento: 'Paso 0 de impacto (7.5): antes de comprobar si la casilla está vacía o anular.',
    ejemploUso: 'Bermellón contraataca antes de recibir el golpe y deja su casilla vacía.',
  },
  {
    evento: 'AL_IMPACTO_ADYACENTE',
    etiqueta: 'Al impacto adyacente (ventana de reacción)',
    estado: 'activo',
    admiteSujeto: true,
    sujetosPermitidos: ['self'],
    usaFiltroDeTurno: false,
    momento: 'Paso 2 de impacto (7.5): única ventana legal para ANULAR_IMPACTO.',
    ejemploUso: 'Chartreuse (prioridad 1, obligatorio) y módulo protector de Azul (prioridad 2, sacrificio).',
  },
  {
    evento: 'AL_SER_IMPACTADO',
    etiqueta: 'Al ser impactado (conexión)',
    estado: 'activo',
    admiteSujeto: true,
    sujetosPermitidos: ['self'],
    usaFiltroDeTurno: false,
    momento: 'Paso 4 de impacto (7.5): el golpe conectó y no fue anulado.',
    ejemploUso: 'Regla global de explosión o disipación de ilusión sin efecto al recibir golpe.',
  },
  {
    evento: 'AL_ALCANZAR_UMBRAL',
    etiqueta: 'Al alcanzar o igualar umbral',
    estado: 'activo',
    admiteSujeto: true,
    sujetosPermitidos: ['self', 'adyacente', 'propio', 'enemigo', 'cualquiera'],
    usaFiltroDeTurno: false,
    momento: 'Tras variar vida, vida_max, blindaje o daño, cuando la condición numérica de umbral pasa a cumplirse.',
    ejemploUso: 'Al alcanzar X de vida o igualar exactamente X de daño, disparar un efecto.',
  },
  {
    evento: 'AL_DESTRUIRSE',
    etiqueta: 'Al destruirse',
    estado: 'activo',
    admiteSujeto: true,
    sujetosPermitidos: ['self', 'adyacente', 'propio', 'enemigo', 'cualquiera'],
    usaFiltroDeTurno: false,
    momento: 'Paso 3.b del lote de destrucciones (7.7), usando el último estado y posición (escucha también fuera de tablero si se configura zona).',
    ejemploUso: 'Verde da blindaje diagonal; o si un osito aliado es destruido, aumentar +1 daño este turno o el próximo.',
  },
  {
    evento: 'AL_DESTRUIR_ENEMIGO',
    etiqueta: 'Al destruir enemigo',
    estado: 'activo',
    admiteSujeto: false,
    sujetosPermitidos: [],
    usaFiltroDeTurno: false,
    momento: 'Paso 3.c de 7.7: una vez por osito rival destruido por una causa permitida.',
    ejemploUso: 'Naranja gana +2 cristales por impacto, explosión o sacrificio enemigo.',
  },
  {
    evento: 'AL_DISIPARSE_ILUSION',
    etiqueta: 'Al disiparse una ilusión',
    estado: 'activo',
    admiteSujeto: true,
    sujetosPermitidos: ['self', 'propio', 'enemigo', 'cualquiera'],
    usaFiltroDeTurno: false,
    momento: 'Cuando una ilusión se disipa por recibir golpe/daño o al vencer su duración.',
    ejemploUso: 'Ejecutar efectos secundarios configurados al desaparecer la proyección ilusoria.',
  },
  {
    evento: 'AL_TRANSFORMARSE',
    etiqueta: 'Al transformarse',
    estado: 'activo',
    admiteSujeto: true,
    sujetosPermitidos: ['self', 'adyacente', 'propio', 'enemigo', 'cualquiera'],
    usaFiltroDeTurno: false,
    momento: 'Cuando un osito cambia de tipo mediante TRANSFORMAR (7.4 paso 4.d).',
    ejemploUso: 'Reaccionar cuando un aliado evoluciona sin haber sido destruido.',
  },
  {
    evento: 'AL_MOVERSE',
    etiqueta: 'Al moverse',
    estado: 'activo',
    admiteSujeto: true,
    sujetosPermitidos: ['self', 'adyacente', 'propio', 'enemigo', 'cualquiera'],
    usaFiltroDeTurno: false,
    momento: 'Al cambiar de casilla por MOVER, INTERCAMBIAR o EMPUJAR.',
    ejemploUso: 'Bonificar o activar reacciones al reposicionar ositos.',
  },
  {
    evento: 'AL_IMPACTO_FALLIDO',
    etiqueta: 'Al impacto fallido',
    estado: 'activo',
    admiteSujeto: false,
    sujetosPermitidos: [],
    usaFiltroDeTurno: false,
    momento: 'Paso 1 de 7.5: un lanzamiento del dueño cae en casilla vacía (FALLO).',
    ejemploUso: 'Compensar o explorar alrededor cuando un disparo falla.',
  },
  {
    evento: 'AL_RECIBIR_DAÑO',
    etiqueta: 'Al recibir daño',
    estado: 'activo',
    admiteSujeto: true,
    sujetosPermitidos: ['self', 'adyacente', 'propio', 'enemigo', 'cualquiera'],
    usaFiltroDeTurno: false,
    momento: 'En 7.8 tras aplicarse daño efectivo a blindaje o vida.',
    ejemploUso: 'Responder cuando evento.causa == "explosion" o evento.dano >= 2.',
  },
  {
    evento: 'AL_GANAR_RECURSO',
    etiqueta: 'Al ganar recurso',
    estado: 'activo',
    admiteSujeto: false,
    sujetosPermitidos: [],
    usaFiltroDeTurno: false,
    momento: 'Tras aumentar la reserva mediante GENERAR o ROBAR.',
    ejemploUso: 'Sinergias económicas al producir cristales.',
  },
];

/**
 * Definición estructurada de cada efecto para el editor visual de parámetros.
 */
export type FamiliaEfectoEditor =
  | 'recurso'
  | 'combate'
  | 'transformacion'
  | 'estado_etiqueta'
  | 'movimiento'
  | 'neblina'
  | 'impacto'
  | 'tablero_especial';

export type ParametroEditorRelevante =
  | 'recurso'
  | 'cantidad'
  | 'objetivo'
  | 'destino'
  | 'origen'
  | 'anulable'
  | 'genera_impacto'
  | 'causa'
  | 'modo_transformar'
  | 'tipo_osito'
  | 'etiqueta'
  | 'modulo'
  | 'estado_nombre'
  | 'contador_nombre'
  | 'delta'
  | 'delta_expr'
  | 'alcance'
  | 'casilla'
  | 'osito'
  | 'explosivo'
  | 'dano'
  | 'duracion_neblina'
  | 'fuente_neblina'
  | 'forma'
  | 'radio'
  | 'si_posible'
  | 'escalado'
  | 'atributo'
  | 'modo_modificar'
  | 'duracion'
  | 'atributo_origen'
  | 'atributo_destino'
  | 'absorber'
  | 'color_robar'
  | 'solo_si_ocupada'
  | 'colocar_hasta'
  | 'recurso_otorgado'
  | 'modo_ataque'
  | 'max_casillas'
  | 'pagar_coste'
  | 'osito_aparente'
  | 'suplantar_real'
  | 'disipar_al_golpe'
  | 'modo_condena'
  | 'impedir_si_menor'
  | 'destruir_si_presente'
  | 'gastar_todas'
  | 'dir_empujar'
  | 'n_empujar'
  | 'selector_b'
  | 'jugador_turno';

export interface SpecEfectoEditor {
  tipo: TipoEfecto;
  familia: FamiliaEfectoEditor;
  estado: 'activo' | 'reservado';
  resumen: string;
  precondicion: string;
  parametrosRelevantes: ReadonlyArray<ParametroEditorRelevante>;
}

export const SPECS_EFECTOS_EDITOR: readonly SpecEfectoEditor[] = [
  {
    tipo: 'GENERAR',
    familia: 'recurso',
    estado: 'activo',
    resumen: 'Suma cristales (u otro recurso) a la reserva del dueño.',
    precondicion: 'cantidad >= 0',
    parametrosRelevantes: ['recurso', 'cantidad'],
  },
  {
    tipo: 'GASTAR',
    familia: 'recurso',
    estado: 'activo',
    resumen: 'Resta recursos de la reserva del dueño, con escalado multiplicativo opcional por compra.',
    precondicion: 'reserva >= cantidad (multiplicada si tiene escalado)',
    parametrosRelevantes: ['recurso', 'cantidad', 'escalado'],
  },
  {
    tipo: 'ACCION_EXTRA',
    familia: 'recurso',
    estado: 'activo',
    resumen: 'Concede acciones adicionales en el turno actual (ej. al comprar 1 acción por osito).',
    precondicion: 'cantidad >= 0',
    parametrosRelevantes: ['cantidad'],
  },
  {
    tipo: 'GASTAR_ACCIONES',
    familia: 'recurso',
    estado: 'activo',
    resumen: 'Consume N acciones restantes del turno o todas ellas.',
    precondicion: 'turno.acciones_restantes >= 0',
    parametrosRelevantes: ['gastar_todas', 'cantidad'],
  },
  {
    tipo: 'ROBAR',
    familia: 'recurso',
    estado: 'activo',
    resumen: 'Transfiere hasta N unidades de recurso del rival al dueño.',
    precondicion: 'cantidad >= 0',
    parametrosRelevantes: ['recurso', 'cantidad'],
  },
  {
    tipo: 'SALTAR_TURNO',
    familia: 'recurso',
    estado: 'activo',
    resumen: 'Omite el próximo turno completo del jugador indicado (propio o rival).',
    precondicion: 'Jugador válido',
    parametrosRelevantes: ['jugador_turno'],
  },
  {
    tipo: 'DAÑAR',
    familia: 'combate',
    estado: 'activo',
    resumen: 'Aplica daño por algoritmo 7.8 (modificadores -> blindaje -> vida).',
    precondicion: 'Ninguna (conjunto vacío se ignora)',
    parametrosRelevantes: ['objetivo', 'cantidad', 'origen', 'anulable', 'genera_impacto'],
  },
  {
    tipo: 'CURAR',
    familia: 'combate',
    estado: 'activo',
    resumen: 'Restaura vida hasta el tope vida_max de cada osito del selector.',
    precondicion: 'cantidad >= 0',
    parametrosRelevantes: ['objetivo', 'cantidad'],
  },
  {
    tipo: 'AÑADIR_BLINDAJE',
    familia: 'combate',
    estado: 'activo',
    resumen: 'Suma puntos de blindaje que absorben impacto/explosión antes que la vida.',
    precondicion: 'Ninguna',
    parametrosRelevantes: ['objetivo', 'cantidad'],
  },
  {
    tipo: 'QUITAR_BLINDAJE',
    familia: 'combate',
    estado: 'activo',
    resumen: 'Reduce blindaje de los ositos objetivo (mínimo 0).',
    precondicion: 'Ninguna',
    parametrosRelevantes: ['objetivo', 'cantidad'],
  },
  {
    tipo: 'MODIFICAR_ATRIBUTO',
    familia: 'combate',
    estado: 'activo',
    resumen: 'Suma o fija vida, vida_max, blindaje o daño base (permanente o con duración temporal).',
    precondicion: 'Atributo válido y cantidad evaluable',
    parametrosRelevantes: ['objetivo', 'atributo', 'modo_modificar', 'cantidad', 'duracion'],
  },
  {
    tipo: 'DRENAR_ATRIBUTO',
    familia: 'combate',
    estado: 'activo',
    resumen: 'Absorbe vida, daño o blindaje de un osito origen y lo convierte en vida, daño, blindaje o cristal.',
    precondicion: 'Existe origen ocupado',
    parametrosRelevantes: ['objetivo', 'destino', 'atributo_origen', 'atributo_destino', 'cantidad'],
  },
  {
    tipo: 'DEVORAR',
    familia: 'combate',
    estado: 'activo',
    resumen: 'Destruye un osito objetivo y suma su vida, daño y/o blindaje al devorador.',
    precondicion: 'Existe osito objetivo elegible',
    parametrosRelevantes: ['objetivo', 'absorber', 'causa'],
  },
  {
    tipo: 'DESTRUIR',
    familia: 'combate',
    estado: 'activo',
    resumen: 'Retira ositos inmediatamente y los envía al lote de destrucciones con causa.',
    precondicion: 'Ninguna',
    parametrosRelevantes: ['objetivo', 'causa'],
  },
  {
    tipo: 'DESTRUIRSE',
    familia: 'combate',
    estado: 'activo',
    resumen: 'Retira a este propio osito (frecuente como coste de lanzamiento o sacrificio).',
    precondicion: 'Ninguna',
    parametrosRelevantes: ['causa'],
  },
  {
    tipo: 'TRANSFORMAR',
    familia: 'transformacion',
    estado: 'activo',
    resumen: 'Cambia cada osito del selector a un tipo fijo (en) o lo fusiona con otro tipo (con).',
    precondicion: 'Existe el tipo destino o la receta {su tipo, con}',
    parametrosRelevantes: ['objetivo', 'modo_transformar'],
  },
  {
    tipo: 'CREAR',
    familia: 'transformacion',
    estado: 'activo',
    resumen: 'Crea un osito del tipo indicado sobre una casilla vacía elegida.',
    precondicion: 'Casilla vacía y tipo existente',
    parametrosRelevantes: ['tipo_osito', 'casilla'],
  },
  {
    tipo: 'AÑADIR_ETIQUETA',
    familia: 'estado_etiqueta',
    estado: 'activo',
    resumen: 'Añade una etiqueta extra (ej. inflamable) a los ositos del selector.',
    precondicion: 'Etiqueta ausente (si_posible: true evita registrar omisión inesperada)',
    parametrosRelevantes: ['objetivo', 'etiqueta', 'si_posible'],
  },
  {
    tipo: 'QUITAR_ETIQUETA',
    familia: 'estado_etiqueta',
    estado: 'activo',
    resumen: 'Retira una etiqueta de etiquetas_extra (no elimina implicadas por color).',
    precondicion: 'Etiqueta presente en etiquetas_extra',
    parametrosRelevantes: ['objetivo', 'etiqueta', 'si_posible'],
  },
  {
    tipo: 'ROBAR_COLOR',
    familia: 'estado_etiqueta',
    estado: 'activo',
    resumen: 'Sustrae un color (rojo, amarillo, azul o aleatorio) de un osito en la casilla objetivo.',
    precondicion: 'Casilla ocupada por osito con ese color',
    parametrosRelevantes: ['objetivo', 'color_robar', 'destino', 'solo_si_ocupada'],
  },
  {
    tipo: 'AÑADIR_MODULO',
    familia: 'estado_etiqueta',
    estado: 'activo',
    resumen: 'Otorga un módulo de reglas dinámico (ej. protector) en modulos_extra.',
    precondicion: 'Módulo declarado en el paquete',
    parametrosRelevantes: ['objetivo', 'modulo'],
  },
  {
    tipo: 'APLICAR_ESTADO',
    familia: 'estado_etiqueta',
    estado: 'activo',
    resumen: 'Asigna un estado con duración temporal a los ositos del selector.',
    precondicion: 'Duración >= 1',
    parametrosRelevantes: ['objetivo', 'estado_nombre', 'duracion'],
  },
  {
    tipo: 'CAMBIAR_CONTADOR',
    familia: 'estado_etiqueta',
    estado: 'activo',
    resumen: 'Suma o resta delta a un contador con nombre en el osito.',
    precondicion: 'Ninguna',
    parametrosRelevantes: ['objetivo', 'contador_nombre', 'delta'],
  },
  {
    tipo: 'MOVER',
    familia: 'movimiento',
    estado: 'activo',
    resumen: 'El dueño elige una casilla propia vacía a distancia ortogonal <= alcance.',
    precondicion: 'Destino jugable, vacío y propio (respeta rey.movible)',
    parametrosRelevantes: ['objetivo', 'alcance'],
  },
  {
    tipo: 'EMPUJAR',
    familia: 'movimiento',
    estado: 'activo',
    resumen: 'Desplaza ositos N casillas en dirección cardinal hasta borde, hueco o casilla ocupada.',
    precondicion: 'Ositos elegibles y dirección válida (respeta rey.movible)',
    parametrosRelevantes: ['objetivo', 'dir_empujar', 'n_empujar'],
  },
  {
    tipo: 'INTERCAMBIAR',
    familia: 'movimiento',
    estado: 'activo',
    resumen: 'Permuta la posición de los ositos/casillas del selector A con el selector B.',
    precondicion: 'Ambos conjuntos válidos y sin Rey bloqueado',
    parametrosRelevantes: ['objetivo', 'selector_b'],
  },
  {
    tipo: 'ALMACENAR',
    familia: 'movimiento',
    estado: 'activo',
    resumen: 'Guarda un osito en el almacén (3 ranuras por defecto; el Rey no puede almacenarse).',
    precondicion: 'almacen.activo, espacio disponible y no es Rey',
    parametrosRelevantes: ['objetivo', 'colocar_hasta'],
  },
  {
    tipo: 'DESPLEGAR_ALMACEN',
    familia: 'movimiento',
    estado: 'activo',
    resumen: 'Saca un osito del almacén y lo coloca en una casilla vacía del tablero.',
    precondicion: 'Osito presente en almacén y casilla vacía',
    parametrosRelevantes: ['osito', 'casilla'],
  },
  {
    tipo: 'REVELAR',
    familia: 'neblina',
    estado: 'activo',
    resumen: 'Despeja casillas del rival en privado (o guarda instantánea si neblina apagada).',
    precondicion: 'Casillas jugables del tablero rival',
    parametrosRelevantes: ['objetivo'],
  },
  {
    tipo: 'DESPEJAR',
    familia: 'neblina',
    estado: 'activo',
    resumen: 'Disipa la neblina de casillas rivales durante X turnos globales con una fuente.',
    precondicion: 'neblina.activa y fuente en neblina.disipan',
    parametrosRelevantes: ['objetivo', 'duracion_neblina', 'fuente_neblina'],
  },
  {
    tipo: 'NUBLAR',
    familia: 'neblina',
    estado: 'activo',
    resumen: 'Coloca neblina en casillas propias o alrededor de un objetivo.',
    precondicion: 'Casillas jugables',
    parametrosRelevantes: ['objetivo', 'cantidad', 'duracion'],
  },
  {
    tipo: 'ABSORBER_NEBLINA',
    familia: 'neblina',
    estado: 'activo',
    resumen: 'Absorbe capas de neblina alrededor o del rival y opcionalmente otorga recurso o contador.',
    precondicion: 'Casilla con neblina disponible',
    parametrosRelevantes: ['objetivo', 'cantidad', 'recurso_otorgado'],
  },
  {
    tipo: 'IMPACTAR',
    familia: 'impacto',
    estado: 'activo',
    resumen: 'Inicia un impacto completo (7.5) sobre una casilla jugable del rival, con daño opcional.',
    precondicion: 'Casilla jugable del rival',
    parametrosRelevantes: ['origen', 'casilla', 'dano', 'explosivo'],
  },
  {
    tipo: 'ATACAR',
    familia: 'impacto',
    estado: 'activo',
    resumen: 'Ejecuta un ataque directo, en área spray 3×3 (max 9 casillas) o sobre casilla aleatoria.',
    precondicion: 'Casillas jugables válidas y max_casillas <= 9 en spray',
    parametrosRelevantes: ['casilla', 'modo_ataque', 'dano', 'max_casillas', 'explosivo'],
  },
  {
    tipo: 'LANZAR_OSITO',
    familia: 'impacto',
    estado: 'activo',
    resumen: 'Lanza automáticamente un osito desde una regla o condición hacia una casilla rival.',
    precondicion: 'Osito válido en tablero y casilla destino jugable',
    parametrosRelevantes: ['osito', 'casilla', 'explosivo', 'pagar_coste'],
  },
  {
    tipo: 'ANULAR_IMPACTO',
    familia: 'impacto',
    estado: 'activo',
    resumen: 'Cancela el impacto pendiente en la ventana de reacción (respuesta ABSORBIDO).',
    precondicion: 'Solo legal en AL_IMPACTO_ADYACENTE',
    parametrosRelevantes: [],
  },
  {
    tipo: 'REDIRIGIR_IMPACTO',
    familia: 'impacto',
    estado: 'activo',
    resumen: 'Redirige la casilla objetivo del impacto pendiente en curso hacia otra casilla.',
    precondicion: 'Impacto activo en curso (declaración o ventana de reacción)',
    parametrosRelevantes: ['casilla'],
  },
  {
    tipo: 'EXPLOTAR',
    familia: 'impacto',
    estado: 'activo',
    resumen: 'Dispara una explosión directa sin impacto previo sobre una forma y radio.',
    precondicion: 'Casilla jugable',
    parametrosRelevantes: ['casilla', 'forma', 'radio', 'cantidad'],
  },
  {
    tipo: 'MODIFICAR_ESPIRITU',
    familia: 'tablero_especial',
    estado: 'activo',
    resumen: 'Suma o resta niveles de espíritu directamente sobre las casillas seleccionadas.',
    precondicion: 'espiritu.activo y casillas jugables',
    parametrosRelevantes: ['casilla', 'delta_expr'],
  },
  {
    tipo: 'CREAR_ILUSION',
    familia: 'tablero_especial',
    estado: 'activo',
    resumen: 'Proyecta un osito ilusorio (o suplanta uno real) que se disipa sin efecto al recibir golpe o daño.',
    precondicion: 'osito_aparente existe en paquete y duracion >= 1',
    parametrosRelevantes: ['casilla', 'osito_aparente', 'duracion', 'suplantar_real', 'disipar_al_golpe'],
  },
  {
    tipo: 'CONDENAR_CASILLA',
    familia: 'tablero_especial',
    estado: 'activo',
    resumen: 'Marca una casilla enemiga con condena: daña al colocar o exige vida superior al fin de turno.',
    precondicion: 'modo_condena válido y dano >= 0',
    parametrosRelevantes: ['casilla', 'dano', 'modo_condena', 'impedir_si_menor', 'destruir_si_presente', 'duracion'],
  },
];

/**
 * Estado del constructor visual de selectores (capas composicionales 6.3).
 */
export interface EstadoSelectorVisual {
  /** Qué conjunto base se toma antes de aplicar filtros o selección. */
  origenBase:
    | 'self'
    | '$objetivo'
    | '$it'
    | '$creado'
    | '$elegido'
    | 'tablero(propio)'
    | 'tablero(rival)'
    | 'almacen(propio)'
    | 'almacen(rival)'
    | 'adyacentes(self)'
    | 'diagonales(self)'
    | 'area(self)'
    | 'spray(self)';
  /** Proyección geométrica opcional sobre el conjunto base (espejo en tablero opuesto o perímetro). */
  proyeccion?: 'ninguna' | 'espejo' | 'borde';
  /** Parámetros usados cuando origenBase === 'area(self)'. */
  areaForma: FormaArea;
  areaRadio: number;
  areaCentro: boolean;
  /** Expresión de cantidad usada cuando origenBase === 'spray(self)'. */
  sprayCantidadExpr?: string;
  /** Filtro espacial/estado aplicado al conjunto base. */
  filtroContenido: 'ninguno' | 'ocupadas' | 'vacias' | 'despejadas' | 'nubladas';
  /** Filtro adicional por etiqueta o tipo de osito. */
  filtroSemantica: 'ninguno' | 'con_etiqueta' | 'de_tipo';
  filtroSemanticaValor: string;
  /** Filtro numérico opcional (filtrar(S, attr, op, val)). */
  filtroNumericoActivo?: boolean;
  filtroNumericoAtributo?: AtributoFiltroSelector;
  filtroNumericoOperador?: '<' | '<=' | '==' | '!=' | '>=' | '>';
  filtroNumericoValor?: string;
  /** Reducción por orden o extremo numérico antes/en lugar de aleatorio/elegido. */
  ordenSeleccion?:
    | 'ninguno'
    | 'minimo_por'
    | 'maximo_por'
    | 'ordenar_asc'
    | 'ordenar_desc';
  ordenAtributo?: AtributoFiltroSelector;
  ordenCantidad?: string;
  /** Cómo se reduce el conjunto resultante. */
  seleccion: 'todos' | 'elegido' | 'aleatorio';
  seleccionQuien: 'propio' | 'rival';
  seleccionCantidad: number;
  /** Expresión dinámica opcional para cantidad en elegido/aleatorio (ej. turno.cristales_generados). */
  seleccionCantidadExpr?: string;
  /** En qué orden se envuelve `ocupadas(...)` respecto a `elegido(...)` (caso Magenta vs Índigo). */
  ordenFiltroElegido: 'filtrar_antes_de_elegir' | 'elegir_a_ciegas_y_filtrar';
}

export const SELECTOR_VISUAL_POR_DEFECTO: EstadoSelectorVisual = {
  origenBase: 'adyacentes(self)',
  proyeccion: 'ninguna',
  areaForma: 'cuadro_sin_esquinas',
  areaRadio: 1,
  areaCentro: false,
  sprayCantidadExpr: 'min(self.dano, 9)',
  filtroContenido: 'ocupadas',
  filtroSemantica: 'ninguno',
  filtroSemanticaValor: 'inflamable',
  filtroNumericoActivo: false,
  filtroNumericoAtributo: 'vida',
  filtroNumericoOperador: '>=',
  filtroNumericoValor: '1',
  ordenSeleccion: 'ninguno',
  ordenAtributo: 'vida',
  ordenCantidad: '1',
  seleccion: 'todos',
  seleccionQuien: 'propio',
  seleccionCantidad: 1,
  seleccionCantidadExpr: '',
  ordenFiltroElegido: 'filtrar_antes_de_elegir',
};

/**
 * Compila un `EstadoSelectorVisual` a una cadena DSL canónica del vocabulario (6.3).
 */
export function compilarSelectorVisual(s: EstadoSelectorVisual): string {
  let base: string;
  if (s.origenBase === 'area(self)') {
    base = `area(self, ${s.areaForma}, ${s.areaRadio}, ${s.areaCentro})`;
  } else if (s.origenBase === 'spray(self)') {
    const expr = s.sprayCantidadExpr?.trim() || 'min(self.dano, 9)';
    base = `spray(tablero(rival), ${expr})`;
  } else {
    base = s.origenBase;
  }

  if (s.proyeccion === 'espejo') {
    base = `espejo(${base})`;
  } else if (s.proyeccion === 'borde') {
    base = `borde(${base})`;
  }

  const aplicarContenido = (expr: string): string => {
    if (s.filtroContenido === 'ninguno') return expr;
    return `${s.filtroContenido}(${expr})`;
  };

  const aplicarSemantica = (expr: string): string => {
    let cur = expr;
    if (s.filtroSemantica === 'con_etiqueta') {
      cur = `con_etiqueta(${cur}, ${s.filtroSemanticaValor || 'inflamable'})`;
    } else if (s.filtroSemantica === 'de_tipo') {
      cur = `de_tipo(${cur}, ${s.filtroSemanticaValor || 'rojo'})`;
    }
    if (s.filtroNumericoActivo) {
      const attr = s.filtroNumericoAtributo ?? 'vida';
      const op = s.filtroNumericoOperador ?? '>=';
      const val = s.filtroNumericoValor?.trim() || '1';
      cur = `filtrar(${cur}, ${attr}, ${op}, ${val})`;
    }
    return cur;
  };

  const aplicarOrden = (expr: string): string => {
    const orden = s.ordenSeleccion ?? 'ninguno';
    if (orden === 'ninguno') return expr;
    const attr = s.ordenAtributo ?? 'vida';
    const cant = s.ordenCantidad?.trim();
    if (orden === 'minimo_por') {
      return cant
        ? `minimo_por(${expr}, ${attr}, ${cant})`
        : `minimo_por(${expr}, ${attr})`;
    }
    if (orden === 'maximo_por') {
      return cant
        ? `maximo_por(${expr}, ${attr}, ${cant})`
        : `maximo_por(${expr}, ${attr})`;
    }
    const dir = orden === 'ordenar_asc' ? 'asc' : 'desc';
    return cant
      ? `ordenar_por(${expr}, ${attr}, ${dir}, ${cant})`
      : `ordenar_por(${expr}, ${attr}, ${dir})`;
  };

  const cantToken =
    s.seleccionCantidadExpr && s.seleccionCantidadExpr.trim().length > 0
      ? s.seleccionCantidadExpr.trim()
      : String(s.seleccionCantidad);

  if (s.seleccion === 'elegido') {
    if (s.ordenFiltroElegido === 'elegir_a_ciegas_y_filtrar') {
      const elegidoStr =
        cantToken === '1' && s.origenBase === 'tablero(rival)' && s.filtroContenido === 'ninguno' && (!s.proyeccion || s.proyeccion === 'ninguna')
          ? `elegido(${s.seleccionQuien}, ${base})`
          : `elegido(${s.seleccionQuien}, ${base}, ${cantToken})`;
      return aplicarOrden(aplicarSemantica(aplicarContenido(elegidoStr)));
    }
    const filtrado = aplicarOrden(aplicarSemantica(aplicarContenido(base)));
    return `elegido(${s.seleccionQuien}, ${filtrado}, ${cantToken})`;
  }

  const filtrado = aplicarOrden(aplicarSemantica(aplicarContenido(base)));
  if (s.seleccion === 'aleatorio') {
    return `aleatorio(${cantToken}, ${filtrado})`;
  }
  return filtrado;
}

// ---------------------------------------------------------------------------
// Traducción AST -> Español natural y sin ambigüedades
// ---------------------------------------------------------------------------

function produceOsitos(ast: SelectorAST): boolean {
  switch (ast.tipo) {
    case 'identificador':
      return (
        ast.nombre === 'self' ||
        ast.nombre === '$consumido' ||
        ast.nombre === '$creado' ||
        ast.nombre === '$it'
      );
    case 'almacen':
    case 'ocupadas':
    case 'con_etiqueta':
    case 'de_tipo':
      return true;
    case 'tablero':
    case 'adyacentes':
    case 'diagonales':
    case 'area':
    case 'spray':
    case 'espejo':
    case 'borde':
    case 'vacias':
    case 'despejadas':
    case 'nubladas':
      return false;
    case 'filtrar':
    case 'minimo_por':
    case 'maximo_por':
    case 'ordenar_por':
    case 'elegido':
    case 'aleatorio':
      return produceOsitos(ast.conjunto);
    case 'union':
      return ast.conjuntos.some(produceOsitos);
    case 'interseccion':
      return produceOsitos(ast.izquierda) || produceOsitos(ast.derecha);
    case 'menos':
      return produceOsitos(ast.izquierda);
  }
}

function traducirFormaArea(forma: FormaArea): string {
  switch (forma) {
    case 'cruz':
      return 'en forma de cruz ortogonal';
    case 'cuadro':
      return 'en cuadrado completo';
    case 'cuadro_sin_esquinas':
      return 'en cuadrado sin esquinas';
    case 'fila':
      return 'a lo largo de toda su fila';
    case 'columna':
      return 'a lo largo de toda su columna';
  }
}

function conA(frase: string): string {
  if (frase.startsWith('el ')) return `al ${frase.slice(3)}`;
  return `a ${frase}`;
}

function conDe(frase: string): string {
  if (frase.startsWith('el ')) return `del ${frase.slice(3)}`;
  return `de ${frase}`;
}

function formatearCantidadSelector(
  cantExpr: ExpresionAST,
  esOsito: boolean,
  modo: 'elegido' | 'aleatorio'
): string {
  const sufijo = modo === 'elegido' ? 'elegid' : 'elegid';
  const cola = modo === 'aleatorio' ? ' al azar' : '';
  if (cantExpr.tipo === 'literal' && typeof cantExpr.valor === 'number') {
    const n = cantExpr.valor;
    if (n === 1) {
      return esOsito
        ? `1 osito ${sufijo}o${cola}`
        : `1 casilla ${sufijo}a${cola}`;
    }
    return esOsito
      ? `un máximo de ${n} ositos ${sufijo}os${cola}`
      : `un máximo de ${n} casillas ${sufijo}as${cola}`;
  }
  const cantTxt = exprASTaEspanol(cantExpr, false);
  return esOsito
    ? `un número de ositos ${sufijo}os${cola} igual ${conA(cantTxt)}`
    : `un número de casillas ${sufijo}as${cola} igual ${conA(cantTxt)}`;
}

function traducirAtributoFiltroSelector(attr: AtributoFiltroSelector): string {
  switch (attr) {
    case 'vida':
      return 'vida actual';
    case 'vida_max':
      return 'vida máxima';
    case 'blindaje':
      return 'blindaje';
    case 'dano':
      return 'daño base';
    case 'espiritu':
      return 'nivel de espíritu';
  }
}

function traducirComparacionTexto(op: '<' | '<=' | '==' | '!=' | '>=' | '>'): string {
  switch (op) {
    case '<':
      return 'menor que';
    case '<=':
      return 'menor o igual que';
    case '==':
      return 'igual a';
    case '!=':
      return 'distinto de';
    case '>=':
      return 'mayor o igual que';
    case '>':
      return 'mayor que';
  }
}

function selectorASTaEspanol(ast: SelectorAST): string {
  switch (ast.tipo) {
    case 'identificador': {
      switch (ast.nombre) {
        case 'self':
          return 'este propio osito';
        case '$objetivo':
          return 'la casilla elegida como objetivo al activar la acción';
        case '$consumido':
          return 'el osito recién devorado';
        case '$it':
          return 'el elemento actual de la iteración';
        case '$creado':
          return 'el osito o ilusión recién creado';
        case '$elegido':
          return 'el elemento seleccionado en la elección';
        case 'casilla_impactada':
          return 'la casilla donde cayó el impacto';
        case 'area':
          return 'el área calculada por la regla';
        case 'dueno':
        case 'propio':
          return 'el propietario de este osito';
        case 'rival':
          return 'el jugador rival';
      }
      break;
    }

    case 'tablero':
      return ast.jugador === 'rival'
        ? 'las casillas jugables del tablero del rival'
        : 'las casillas jugables del tablero del propietario';

    case 'almacen':
      return ast.jugador === 'rival'
        ? 'los ositos guardados en el almacén del rival'
        : 'los ositos guardados en el almacén del propietario';

    case 'adyacentes':
      if (ast.objetivo.tipo === 'identificador' && ast.objetivo.nombre === 'self') {
        return 'las casillas ortogonalmente adyacentes (arriba, abajo, izquierda y derecha) a este osito';
      }
      return `las casillas ortogonalmente adyacentes ${conA(selectorASTaEspanol(ast.objetivo))}`;

    case 'diagonales':
      if (ast.objetivo.tipo === 'identificador' && ast.objetivo.nombre === 'self') {
        return 'las casillas diagonales inmediatas a este osito';
      }
      return `las casillas diagonales inmediatas ${conA(selectorASTaEspanol(ast.objetivo))}`;

    case 'area': {
      const formaTxt = traducirFormaArea(ast.forma);
      const centroTxt = ast.centro ? 'incluyendo su propia casilla' : 'sin incluir su propia casilla';
      const origenTxt =
        ast.origen.tipo === 'identificador' && ast.origen.nombre === 'self'
          ? 'alrededor de este osito'
          : `alrededor ${conDe(selectorASTaEspanol(ast.origen))}`;
      return `las casillas del área ${formaTxt} de radio ${ast.radio} ${origenTxt} (${centroTxt})`;
    }

    case 'espejo': {
      if (ast.objetivo.tipo === 'identificador' && ast.objetivo.nombre === 'self') {
        return 'la casilla espejo frente a este osito en el tablero contrario';
      }
      return `las casillas espejo en el tablero contrario correspondientes ${conA(selectorASTaEspanol(ast.objetivo))}`;
    }

    case 'borde':
      return `las casillas situadas en el borde exterior ${conDe(selectorASTaEspanol(ast.conjunto))}`;

    case 'spray': {
      const cantTxt =
        ast.cantidad.tipo === 'literal'
          ? String(ast.cantidad.valor)
          : exprASTaEspanol(ast.cantidad, false);
      const origenTxt =
        ast.origen.tipo === 'identificador' && ast.origen.nombre === 'self'
          ? 'centrado en este osito'
          : `tomando como zona ${selectorASTaEspanol(ast.origen)}`;
      return `hasta ${cantTxt} casillas en patrón spray dentro de un cuadro 3×3 (máximo 9 casillas), ${origenTxt}`;
    }

    case 'ocupadas': {
      if (ast.conjunto.tipo === 'elegido') {
        const el = ast.conjunto;
        const quien = el.quien === 'rival' ? 'el jugador rival' : 'el propietario de este osito';
        const esUno = el.cantidad.tipo === 'literal' && el.cantidad.valor === 1;
        const cantTxt = esUno
          ? '1 casilla elegida'
          : el.cantidad.tipo === 'literal'
          ? `un máximo de ${el.cantidad.valor} casillas elegidas`
          : `un número de casillas elegidas igual ${conA(exprASTaEspanol(el.cantidad, false))}`;
        const uniTxt = selectorASTaEspanol(el.conjunto);
        return `el osito que ocupe ${cantTxt} a ciegas por ${quien} entre ${uniTxt} (solo surte efecto si ${esUno ? 'esa casilla contiene un osito' : 'contienen un osito'})`;
      }
      if (ast.conjunto.tipo === 'tablero') {
        return ast.conjunto.jugador === 'rival'
          ? 'todos los ositos enemigos presentes en el tablero del rival'
          : 'todos los ositos aliados presentes en el tablero del propietario';
      }
      if (ast.conjunto.tipo === 'identificador' && ast.conjunto.nombre === 'area') {
        return 'todos los ositos situados dentro del área de efecto calculada';
      }
      return `todos los ositos que ocupan ${selectorASTaEspanol(ast.conjunto)}`;
    }

    case 'vacias': {
      if (ast.conjunto.tipo === 'elegido') {
        return `${selectorASTaEspanol(ast.conjunto)} (solo surte efecto si esa casilla está vacía)`;
      }
      return `todas las casillas vacías dentro de ${selectorASTaEspanol(ast.conjunto)}`;
    }

    case 'despejadas':
      return `las casillas visibles (sin neblina) dentro de ${selectorASTaEspanol(ast.conjunto)}`;

    case 'nubladas':
      return `las casillas aún ocultas bajo neblina dentro de ${selectorASTaEspanol(ast.conjunto)}`;

    case 'con_etiqueta':
      return `${selectorASTaEspanol(ast.conjunto)} que tengan la etiqueta «${ast.etiqueta}»`;

    case 'de_tipo':
      return `${selectorASTaEspanol(ast.conjunto)} que sean del tipo «${ast.tipoOsito}»`;

    case 'filtrar': {
      const attrTxt = traducirAtributoFiltroSelector(ast.atributo);
      const cmpTxt = traducirComparacionTexto(ast.comparacion);
      const valTxt = exprASTaEspanol(ast.valor, false);
      return `${selectorASTaEspanol(ast.conjunto)} cuyo atributo de ${attrTxt} sea ${cmpTxt} ${valTxt}`;
    }

    case 'minimo_por':
    case 'maximo_por': {
      const esOsito = produceOsitos(ast.conjunto);
      const attrTxt = traducirAtributoFiltroSelector(ast.atributo);
      const cual = ast.tipo === 'minimo_por' ? 'menor' : 'mayor';
      const esUno =
        !ast.cantidad ||
        (ast.cantidad.tipo === 'literal' && ast.cantidad.valor === 1);
      if (esUno) {
        return `${esOsito ? 'el osito' : 'la casilla'} con ${cual} ${attrTxt} de entre ${selectorASTaEspanol(ast.conjunto)}`;
      }
      const cantTxt =
        ast.cantidad?.tipo === 'literal'
          ? String(ast.cantidad.valor)
          : exprASTaEspanol(ast.cantidad!, false);
      return `los ${cantTxt} ${esOsito ? 'ositos' : 'casillas'} con ${cual} ${attrTxt} de entre ${selectorASTaEspanol(ast.conjunto)}`;
    }

    case 'ordenar_por': {
      const esOsito = produceOsitos(ast.conjunto);
      const attrTxt = traducirAtributoFiltroSelector(ast.atributo);
      const dirTxt =
        ast.direccion === 'asc' ? 'de menor a mayor' : 'de mayor a menor';
      const baseTxt = `${selectorASTaEspanol(ast.conjunto)} ordenados por ${attrTxt} ${dirTxt}`;
      if (!ast.cantidad) return baseTxt;
      const cantTxt =
        ast.cantidad.tipo === 'literal'
          ? String(ast.cantidad.valor)
          : exprASTaEspanol(ast.cantidad, false);
      return `los primeros ${cantTxt} ${esOsito ? 'ositos' : 'elementos'} de ${baseTxt}`;
    }

    case 'elegido': {
      const quien = ast.quien === 'rival' ? 'el jugador rival' : 'el propietario de este osito';
      const esOsito = produceOsitos(ast.conjunto);
      const sust = formatearCantidadSelector(ast.cantidad, esOsito, 'elegido');
      return `${sust} por ${quien} de entre ${selectorASTaEspanol(ast.conjunto)}`;
    }

    case 'aleatorio': {
      const esOsito = produceOsitos(ast.conjunto);
      const sust = formatearCantidadSelector(ast.cantidad, esOsito, 'aleatorio');
      return `${sust} de entre ${selectorASTaEspanol(ast.conjunto)}`;
    }

    case 'union':
      return `la combinación de ${ast.conjuntos.map(selectorASTaEspanol).join(' y ')}`;

    case 'interseccion':
      return `los elementos presentes tanto en ${selectorASTaEspanol(ast.izquierda)} como en ${selectorASTaEspanol(ast.derecha)}`;

    case 'menos':
      return `${selectorASTaEspanol(ast.izquierda)}, excluyendo ${selectorASTaEspanol(ast.derecha)}`;
  }
}

/**
 * Traduce cualquier cadena DSL de selector a español natural y preciso.
 */
export function explicarSelectorDSLEnEspanol(dsl: string): string {
  const res = parsearSelector(dsl);
  if (!res.ok) return dsl;
  return selectorASTaEspanol(res.ast);
}

/**
 * Describe en español natural qué significa un `EstadoSelectorVisual`.
 */
export function describirSelectorEnEspanol(s: EstadoSelectorVisual): string {
  return explicarSelectorDSLEnEspanol(compilarSelectorVisual(s));
}

function traducirObjetoDePoseedor(objeto: string): string {
  switch (objeto) {
    case 'self':
      return 'de este osito';
    case 'objetivo':
      return 'del osito objetivo';
    case 'origen':
      return 'del osito de origen';
    case '$consumido':
      return 'del osito recién devorado';
    default:
      return `de «${objeto}»`;
  }
}

function exprASTaEspanol(ast: ExpresionAST, enCondicion: boolean): string {
  switch (ast.tipo) {
    case 'literal': {
      if (typeof ast.valor === 'boolean') return ast.valor ? 'verdadero' : 'falso';
      if (typeof ast.valor === 'string') return `«${ast.valor}»`;
      return String(ast.valor);
    }

    case 'propiedad': {
      const pos = traducirObjetoDePoseedor(ast.objeto);
      switch (ast.campo) {
        case 'vida':
          return `la vida actual ${pos}`;
        case 'vida_max':
          return `la vida máxima ${pos}`;
        case 'blindaje':
          return `el blindaje actual ${pos}`;
        case 'dano':
          return `el daño base ${pos}`;
        case 'espiritu':
          return `el nivel de espíritu de la casilla ${pos}`;
        case 'tipo':
          return `el tipo ${pos}`;
        case 'dueno':
          return `el propietario ${pos}`;
        case 'es_rey':
          return `la condición de Rey ${pos}`;
        case 'es_ilusion':
          return `la condición de ilusión ${pos}`;
        case 'compras_accion':
          return `el número de compras de acción realizadas ${pos}`;
      }
      break;
    }

    case 'llamada_metodo': {
      const pos = traducirObjetoDePoseedor(ast.objeto);
      if (ast.metodo === 'tiene') {
        const quien = ast.objeto === 'self' ? 'este osito' : ast.objeto === 'objetivo' ? 'el osito objetivo' : ast.objeto;
        return enCondicion
          ? `${quien} tenga la etiqueta «${ast.argumento}»`
          : `si ${quien} tiene la etiqueta «${ast.argumento}»`;
      }
      if (ast.metodo === 'estado') {
        const quien = ast.objeto === 'self' ? 'este osito' : ast.objeto === 'objetivo' ? 'el osito objetivo' : ast.objeto;
        return enCondicion
          ? `${quien} mantenga activo el estado «${ast.argumento}»`
          : `si ${quien} tiene activo el estado «${ast.argumento}»`;
      }
      if (ast.metodo === 'compras') {
        return `el total de compras de «${ast.argumento}» realizadas ${pos}`;
      }
      return `el valor del contador «${ast.argumento}» ${pos}`;
    }

    case 'cruza_umbral': {
      const attrTxt = explicarNombreAtributo(ast.atributo);
      const valTxt = exprASTaEspanol(ast.valor, false);
      return enCondicion
        ? `el atributo de ${attrTxt} alcance por primera vez el umbral ${valTxt} (desde un valor distinto)`
        : `si el atributo de ${attrTxt} cruza al umbral ${valTxt}`;
    }

    case 'recurso_jugador': {
      const quien =
        ast.jugador === 'rival'
          ? 'en la reserva del rival'
          : 'en la reserva del propietario';
      return `la reserva de «${ast.recurso}» ${quien}`;
    }

    case 'espiritu_total':
      return ast.jugador === 'rival'
        ? 'la suma de niveles de espíritu en el tablero del rival'
        : 'la suma de niveles de espíritu en el tablero del propietario';

    case 'contar': {
      const inner = selectorASTaEspanol(ast.conjunto);
      const limpio = inner.startsWith('todos ') ? inner.slice(6) : inner;
      return `el número total de ${limpio}`;
    }

    case 'azar':
      return `una probabilidad de ${exprASTaEspanol(ast.probabilidad, false)}`;

    case 'identificador': {
      const path = ast.ruta.join('.');
      if (path === 'origen') return 'el origen del daño';
      if (path === 'turno.numero') return 'el número del turno actual';
      if (path === 'turno.cristales_generados') return 'el total de cristales generados hasta ahora en este turno';
      if (path === 'turno.acciones_restantes') return 'las acciones restantes disponibles en este turno';
      if (path === 'casilla.espiritu') return 'el nivel de espíritu de la casilla actual';
      if (path === 'casilla.tiene_neblina') return enCondicion ? 'la casilla actual esté cubierta por neblina' : 'si la casilla actual tiene neblina';
      if (path === 'casilla.condenada') return enCondicion ? 'la casilla actual esté condenada' : 'si la casilla actual está condenada';
      if (path === 'casilla.condena_dano') return 'el daño de la condena activa en esta casilla';
      if (path === 'almacen.espacio') return 'los espacios libres disponibles en el almacén';
      if (path === 'almacen.ocupados') return 'la cantidad de ositos guardados en el almacén';
      if (path === '$consumido.vida') return 'la vida que tenía el osito devorado';
      if (path === '$consumido.dano') return 'el daño que tenía el osito devorado';
      if (path === '$consumido.blindaje') return 'el blindaje que tenía el osito devorado';
      if (path === 'evento.causa') return 'la causa que disparó el evento';
      if (path === 'evento.turno_numero') return 'el número del turno del evento';
      if (path === 'evento.jugador_turno') return 'el jugador al que pertenece el turno';
      if (path === 'evento.desde_almacen') return 'el indicador de que el osito fue desplegado desde el almacén';
      if (path === 'evento.por_fusion') return 'el indicador de que el osito entró mediante fusión';
      if (path === 'evento.por_creacion') return 'el indicador de que el osito entró mediante creación';
      if (path === 'evento.tipo_osito') return 'el tipo del osito implicado en el evento';
      if (path === 'evento.explosivo') return 'el indicador de impacto explosivo';
      if (path === 'evento.casilla_destino') return 'la casilla de destino del evento';
      if (path === 'evento.casilla_origen') return 'la casilla de origen del evento';
      if (path === 'evento.origen') return 'el origen del ataque entrante';
      if (path === 'evento.dano') return 'el daño asociado al evento';
      if (path === 'evento.anulable') return 'si el daño del evento admite anulación';
      if (path === 'evento.atributo') return 'el atributo que varió al alcanzar el umbral';
      if (path === 'evento.valor_anterior') return 'el valor anterior del atributo';
      if (path === 'evento.valor_nuevo') return 'el valor nuevo del atributo';
      if (path === 'evento.motivo_disipacion') return 'el motivo por el que se disipó la ilusión';
      if (path === 'evento.osito_aparente') return 'el osito aparente que mostraba la ilusión';
      if (path === 'evento.tipo_anterior') return 'el tipo anterior del osito';
      if (path === 'evento.tipo_nuevo') return 'el tipo nuevo del osito';
      if (path === 'evento.distancia') return 'la distancia ortogonal recorrida';
      if (path === 'evento.recurso') return 'el recurso ganado en el evento';
      if (path === 'evento.cantidad') return 'la cantidad de recurso ganada';
      if (path === 'impacto.explosivo') {
        return enCondicion ? 'el impacto sea explosivo' : 'si el impacto es explosivo';
      }
      if (path === 'config.blindaje.absorbe') {
        return 'los tipos de daño que el blindaje absorbe según la configuración';
      }
      if (ast.ruta.length === 1) return `«${ast.ruta[0]}»`;
      return path;
    }

    case 'negacion':
      return `no se cumpla que ${exprASTaEspanol(ast.operando, enCondicion)}`;

    case 'logica': {
      const izq = exprASTaEspanol(ast.izquierda, enCondicion);
      const der = exprASTaEspanol(ast.derecha, enCondicion);
      return ast.operador === 'y' ? `${izq} y además ${der}` : `${izq} o bien ${der}`;
    }

    case 'comparacion': {
      const izq = exprASTaEspanol(ast.izquierda, false);
      const der = exprASTaEspanol(ast.derecha, false);
      const vSer = enCondicion ? 'sea' : 'es';
      const vPert = enCondicion ? 'pertenezca a' : 'pertenece a';
      switch (ast.operador) {
        case '<':
          return `${izq} ${vSer} menor que ${der}`;
        case '<=':
          return `${izq} ${vSer} menor o igual que ${der}`;
        case '==':
          return `${izq} ${vSer} exactamente igual a ${der}`;
        case '!=':
          return `${izq} ${vSer} distinto de ${der}`;
        case '>=':
          return `${izq} ${vSer} mayor o igual que ${der}`;
        case '>':
          return `${izq} ${vSer} mayor que ${der}`;
        case 'en':
          return `${izq} ${vPert} ${der}`;
      }
      break;
    }

    case 'aritmetica': {
      const ops = ast.operandos.map((o) => exprASTaEspanol(o, false));
      switch (ast.operador) {
        case 'suma':
          return ops.join(' más ');
        case 'resta':
          return ops.join(' menos ');
        case 'producto':
          return ops.join(' multiplicado por ');
        case 'division':
          return `${ops[0]} dividido entre ${ops[1]}`;
        case 'division_entera':
          return `el cociente entero de dividir ${ops[0]} entre ${ops[1]}`;
        case 'modulo':
          return `el resto de dividir ${ops[0]} entre ${ops[1]}`;
        case 'piso':
          return `el entero redondeado hacia abajo de ${ops[0]}`;
        case 'techo':
          return `el entero redondeado hacia arriba de ${ops[0]}`;
        case 'min':
          return `el mínimo entre ${ops.join(' y ')}`;
        case 'max':
          return `el máximo entre ${ops.join(' y ')}`;
        case 'potencia':
          return `${ops[0]} elevado a ${ops[1]}`;
      }
      break;
    }
  }
}

/**
 * Traduce cualquier expresión o condición DSL a español natural y sin código crudo.
 */
export function explicarExpresionDSLEnEspanol(
  dsl: string,
  enCondicion = true
): string {
  const res = parsearExpresion(dsl);
  if (!res.ok) return dsl;
  return exprASTaEspanol(res.ast, enCondicion);
}

function formatearRecursoCantidad(
  recurso: string,
  cantidad: number | string
): string {
  if (typeof cantidad === 'number') {
    if (recurso === 'cristal') {
      return cantidad === 1 ? '1 cristal' : `${cantidad} cristales`;
    }
    return cantidad === 1
      ? `1 unidad de «${recurso}»`
      : `${cantidad} unidades de «${recurso}»`;
  }
  const cantTxt = explicarExpresionDSLEnEspanol(cantidad, false);
  if (recurso === 'cristal') {
    return `una cantidad de cristales igual ${conA(cantTxt)}`;
  }
  return `una cantidad de «${recurso}» igual ${conA(cantTxt)}`;
}

function formatearCantidadPuntos(cantidad: number | string, singular: string, plural: string): string {
  if (typeof cantidad === 'number') {
    return cantidad === 1 ? `1 ${singular}` : `${cantidad} ${plural}`;
  }
  return `una cantidad de ${plural} igual ${conA(explicarExpresionDSLEnEspanol(cantidad, false))}`;
}

function formatearDuracion(d: DuracionTemporal): string {
  switch (d.unidad) {
    case 'acciones':
      return `durante ${d.cantidad} ${d.cantidad === 1 ? 'acción' : 'acciones'}`;
    case 'turnos_propios':
      return `durante ${d.cantidad} ${d.cantidad === 1 ? 'turno del propietario' : 'turnos del propietario'}`;
    case 'turnos_rivales':
      return `durante ${d.cantidad} ${d.cantidad === 1 ? 'turno del rival' : 'turnos del rival'}`;
    case 'turnos_globales':
      return `durante ${d.cantidad} ${d.cantidad === 1 ? 'turno global' : 'turnos globales'}`;
    case 'este_turno_o_siguiente':
      return 'durante este turno si el osito está en el tablero, o durante su próximo turno si está fuera de él';
    case 'hasta_accion':
      return 'como límite hasta realizar una acción';
  }
}

function explicarNombreAtributo(
  attr: AtributoModificable | AtributoDrenable | AtributoDestinoDrenaje | 'coste' | 'coste_fusion'
): string {
  switch (attr) {
    case 'vida':
      return 'vida';
    case 'vida_max':
      return 'vida máxima';
    case 'blindaje':
      return 'blindaje';
    case 'dano':
      return 'daño base';
    case 'coste':
      return 'coste de colocación';
    case 'coste_fusion':
      return 'coste de fusión';
    case 'cristal':
      return 'cristales';
  }
}

function explicarZonaRegla(zona: ZonaRegla | undefined): string | null {
  switch (zona) {
    case undefined:
    case 'tablero':
      return null;
    case 'almacen':
      return 'mientras este osito se encuentre en el almacén';
    case 'fuera_tablero':
      return 'mientras este osito se encuentre fuera del tablero';
    case 'cualquiera':
      return 'tanto si este osito está en el tablero como si se encuentra fuera de él (almacén o reserva)';
  }
}

function explicarDisparadorRegla(regla: Regla): string {
  const sujeto: SujetoEvento = regla.sujeto ?? 'self';

  switch (regla.evento) {
    case 'INICIO_TURNO': {
      const de = regla.de ?? 'propio';
      if (de === 'propio') {
        return 'Al comenzar cada turno del propietario de este osito (tras actualizar la neblina y cobrar el ingreso base)';
      }
      if (de === 'rival') {
        return 'Al comenzar cada turno del jugador rival (tras actualizar la neblina y cobrar su ingreso base)';
      }
      return 'Al comenzar cualquier turno de la partida, tanto del propietario como del rival (tras actualizar la neblina y cobrar el ingreso base)';
    }

    case 'FIN_TURNO': {
      const de = regla.de ?? 'propio';
      if (de === 'propio') {
        return 'Al finalizar cada turno del propietario de este osito (al cerrarse las acciones del turno)';
      }
      if (de === 'rival') {
        return 'Al finalizar cada turno del jugador rival (al cerrarse sus acciones)';
      }
      return 'Al finalizar cualquier turno de la partida (al cerrarse las acciones del turno)';
    }

    case 'AL_COLOCAR': {
      switch (sujeto) {
        case 'self':
          return 'Justo cuando este osito entra al tablero (por colocación directa, creación, despliegue o fusión)';
        case 'adyacente':
          return 'Cuando entra al tablero otro osito en una casilla ortogonalmente adyacente a este osito';
        case 'propio':
          return 'Cuando entra al tablero cualquier osito aliado del mismo propietario';
        case 'enemigo':
          return 'Cuando entra al tablero un osito del jugador rival';
        case 'cualquiera':
          return 'Cuando entra al tablero cualquier osito, ya sea aliado o enemigo';
      }
      break;
    }

    case 'AL_SER_ATACADO': {
      if (sujeto === 'adyacente') {
        return 'Al declararse un ataque contra una casilla ortogonalmente adyacente a este osito (antes de comprobar si está vacía o si puede anularse)';
      }
      return 'Al declararse un ataque contra la casilla de este osito (antes de comprobar si la casilla sigue ocupada o si puede anularse)';
    }

    case 'AL_IMPACTO_ADYACENTE':
      return 'Cuando un ataque se dirige contra una casilla ortogonalmente adyacente a este osito (dentro de la ventana de reacción previa a que el golpe conecte)';

    case 'AL_SER_IMPACTADO':
      return 'Cuando un impacto conecta directamente sobre este osito tras superar la ventana de reacción sin haber sido anulado';

    case 'AL_ALCANZAR_UMBRAL': {
      switch (sujeto) {
        case 'self':
          return 'En el instante en que un atributo de este propio osito alcanza o iguala el umbral especificado';
        case 'adyacente':
          return 'Cuando un atributo de un osito ortogonalmente adyacente alcanza o iguala el umbral especificado';
        case 'propio':
          return 'Cuando un atributo de cualquier osito aliado alcanza o iguala el umbral especificado';
        case 'enemigo':
          return 'Cuando un atributo de un osito enemigo alcanza o iguala el umbral especificado';
        case 'cualquiera':
          return 'Cuando un atributo de cualquier osito del tablero alcanza o iguala el umbral especificado';
      }
      break;
    }

    case 'AL_DESTRUIRSE': {
      switch (sujeto) {
        case 'self':
          return 'Cuando este osito es destruido (tomando como referencia su última posición y estado antes de retirarse del tablero)';
        case 'adyacente':
          return 'Cuando es destruido un osito que ocupaba una casilla ortogonalmente adyacente a este osito';
        case 'propio':
          return 'Cuando es destruido cualquier osito aliado del mismo propietario';
        case 'enemigo':
          return 'Cuando es destruido un osito del jugador rival';
        case 'cualquiera':
          return 'Cuando es destruido cualquier osito del tablero, ya sea aliado o enemigo';
      }
      break;
    }

    case 'AL_DESTRUIR_ENEMIGO':
      return 'Cada vez que se destruye un osito del jugador rival por una causa permitida en las reglas de la partida';

    case 'AL_LANZAR': {
      switch (sujeto) {
        case 'self':
          return 'Justo al activar el lanzamiento de este osito (antes de pagar su coste de destruirse)';
        case 'adyacente':
          return 'Justo al activarse el lanzamiento de un osito ortogonalmente adyacente a este osito';
        case 'propio':
          return 'Justo al activarse el lanzamiento de cualquier osito aliado del mismo propietario';
        case 'enemigo':
          return 'Justo al activarse el lanzamiento de un osito del jugador rival';
        case 'cualquiera':
          return 'Justo al activarse el lanzamiento de cualquier osito del tablero';
      }
      break;
    }

    case 'AL_DISIPARSE_ILUSION': {
      switch (sujeto) {
        case 'self':
          return 'Cuando la ilusión asociada a este osito se disipa (por recibir golpe o expirar)';
        case 'adyacente':
          return 'Cuando se disipa una ilusión en una casilla ortogonalmente adyacente';
        case 'propio':
          return 'Cuando se disipa cualquier ilusión del propietario';
        case 'enemigo':
          return 'Cuando se disipa cualquier ilusión del rival';
        case 'cualquiera':
          return 'Cuando se disipa cualquier ilusión en el tablero';
      }
      break;
    }

    case 'AL_TRANSFORMARSE':
      return `Cuando ${
        sujeto === 'self'
          ? 'este osito'
          : sujeto === 'adyacente'
          ? 'un osito ortogonalmente adyacente a este osito'
          : sujeto === 'propio'
          ? 'un osito aliado'
          : sujeto === 'enemigo'
          ? 'un osito enemigo'
          : 'cualquier osito'
      } cambia de tipo mediante una transformación`;

    case 'AL_MOVERSE':
      return `Cuando ${
        sujeto === 'self'
          ? 'este osito'
          : sujeto === 'adyacente'
          ? 'un osito ortogonalmente adyacente a este osito'
          : sujeto === 'propio'
          ? 'un osito aliado'
          : sujeto === 'enemigo'
          ? 'un osito enemigo'
          : 'cualquier osito'
      } cambia de casilla por un movimiento o empuje`;

    case 'AL_IMPACTO_FALLIDO':
      return 'Cuando un lanzamiento del propietario de este osito cae sobre una casilla rival vacía y falla';

    case 'AL_RECIBIR_DAÑO':
      return `Justo después de que ${
        sujeto === 'self'
          ? 'este osito'
          : sujeto === 'adyacente'
          ? 'un osito ortogonalmente adyacente a este osito'
          : sujeto === 'propio'
          ? 'un osito aliado'
          : sujeto === 'enemigo'
          ? 'un osito enemigo'
          : 'cualquier osito'
      } reciba daño efectivo sobre su blindaje o vida`;

    case 'AL_GANAR_RECURSO':
      return 'Justo después de que la reserva del propietario aumente al generar o robar recursos';
  }
}

function explicarEscaladoCoste(escalado: EscaladoCoste): string {
  const ambito = escalado.por === 'osito' ? 'por este osito' : 'por el jugador';
  const rein =
    escalado.reinicio === 'turno'
      ? 'reiniciando el precio en cada turno'
      : escalado.reinicio === 'partida'
      ? 'acumulando el incremento durante toda la partida'
      : 'sin reiniciarse';
  return `multiplicando el precio por ${escalado.factor} en cada compra previa ${ambito} (${rein})`;
}

function explicarCosteInfinitivo(c: Efecto): string {
  switch (c.tipo) {
    case 'DESTRUIRSE':
      return `destruirse a sí mismo (causa registrada: «${c.causa}»)`;
    case 'GASTAR': {
      const base = `gastar ${formatearRecursoCantidad(c.recurso, c.cantidad)} de su reserva`;
      return c.escalado ? `${base} (${explicarEscaladoCoste(c.escalado)})` : base;
    }
    case 'CAMBIAR_CONTADOR': {
      const n = typeof c.delta === 'number' ? Math.abs(c.delta) : c.delta;
      const unidad = n === 1 ? 'carga' : 'cargas';
      return `consumir ${n} ${unidad} de su contador «${c.nombre}»`;
    }
    default:
      return explicarEfectoEnEspanol(c);
  }
}

function unirListaNatural(partes: string[]): string {
  if (partes.length === 0) return '';
  if (partes.length === 1) return partes[0];
  if (partes.length === 2) return `${partes[0]} y, a continuación, ${partes[1]}`;
  return `${partes.slice(0, -1).join('; ')}; y, por último, ${partes[partes.length - 1]}`;
}

/**
 * Traduce cualquier regla declarativa del motor a una explicación en español
 * natural, precisa e inequívoca.
 */
export function explicarReglaEnEspanol(regla: Regla): string {
  const clausulas: string[] = [explicarDisparadorRegla(regla)];

  const zonaTxt = explicarZonaRegla(regla.zona);
  if (zonaTxt) {
    clausulas.push(zonaTxt);
  }

  if (regla.condicion) {
    clausulas.push(`siempre que ${explicarExpresionDSLEnEspanol(regla.condicion, true)}`);
  }

  if (regla.limite) {
    const porTxt =
      regla.limite.por === 'accion'
        ? 'acción'
        : regla.limite.por === 'turno'
        ? 'turno'
        : 'partida';
    const vezTxt = regla.limite.max === 1 ? '1 vez' : `${regla.limite.max} veces`;
    clausulas.push(`con un límite máximo de ${vezTxt} por ${porTxt} para este osito`);
  }

  let apertura = `${clausulas.join(', ')}: `;

  if (regla.opcional) {
    apertura += 'su propietario decide libremente si desea activarla; ';
  } else if (regla.evento === 'AL_IMPACTO_ADYACENTE') {
    apertura += 'se activa de forma automática y obligatoria; ';
  }

  if (regla.costes && regla.costes.length > 0) {
    const costesTxt = regla.costes.map(explicarCosteInfinitivo).join(' y ');
    apertura += `para aplicarla debe pagar primero como coste obligatorio ${costesTxt} (si no puede pagarlo, toda la regla se omite sin efecto); después, `;
  }

  const cuerpoEfectos =
    regla.efectos.length > 0
      ? unirListaNatural(regla.efectos.map((e) => explicarEfectoEnEspanol(e)))
      : 'no ejecuta ningún efecto configurado';

  const extras: string[] = [];
  if (regla.prioridad !== undefined && regla.prioridad !== 0) {
    extras.push(
      `Se resuelve con prioridad ${regla.prioridad} (los valores numéricos menores actúan antes).`
    );
  }
  if (regla.visibilidad === 'publico') {
    extras.push('Su activación y resultado son públicos para ambos jugadores.');
  } else if (regla.visibilidad === 'atacante') {
    extras.push('Solo el atacante recibe notificación de su resultado.');
  }

  const textoPrincipal = `${apertura}${cuerpoEfectos}.`;
  return extras.length > 0 ? `${textoPrincipal} ${extras.join(' ')}` : textoPrincipal;
}

/**
 * Traduce cualquier acción activa a lenguaje natural y preciso.
 */
export function explicarAccionEnEspanol(accion: AccionActiva): string {
  const objetivoTxt = explicarSelectorDSLEnEspanol(accion.objetivo);
  const oraciones: string[] = [];
  const consumoTxt =
    accion.consume_accion === false
      ? 'sin consumir acciones de turno'
      : 'consumiendo 1 acción';

  let cabecera = `Durante su turno (${consumoTxt}), el jugador propietario de este osito puede activar la acción «${accion.id}» sobre ${objetivoTxt}`;
  if (accion.limite) {
    const porTxt =
      accion.limite.por === 'accion'
        ? 'acción'
        : accion.limite.por === 'turno'
        ? 'turno'
        : 'partida';
    const vezTxt = accion.limite.max === 1 ? '1 vez' : `${accion.limite.max} veces`;
    cabecera += `, con un límite de ${vezTxt} por ${porTxt} para este osito`;
  }
  oraciones.push(`${cabecera}.`);

  if (accion.condicion) {
    oraciones.push(
      `Esta acción solo es legal cuando ${explicarExpresionDSLEnEspanol(accion.condicion, true)}.`
    );
  }

  const pasos: string[] = [];
  if (accion.costes && accion.costes.length > 0) {
    const costesTxt = accion.costes.map(explicarCosteInfinitivo).join(' y ');
    pasos.push(
      `Primero debe pagar como coste obligatorio ${costesTxt} (si no puede pagarse, la acción no puede ejecutarse)`
    );
  }

  const efectosTxt =
    accion.efectos.length > 0
      ? unirListaNatural(accion.efectos.map((e) => explicarEfectoEnEspanol(e)))
      : 'no produce ningún efecto';

  if (pasos.length > 0) {
    oraciones.push(`${pasos.join('; ')}; a continuación, ${efectosTxt}.`);
  } else {
    const capEfectos = efectosTxt.charAt(0).toUpperCase() + efectosTxt.slice(1);
    oraciones.push(`${capEfectos}.`);
  }

  if (accion.visibilidad === 'publico') {
    oraciones.push('Su ejecución y efecto son visibles para ambos jugadores.');
  }

  return oraciones.join(' ');
}

function explicarHookModificador(hook: HookModificador): string {
  switch (hook) {
    case 'impacto.declarar':
      return 'el momento de declararse un impacto (paso 0 de resolución)';
    case 'impacto.reaccionar':
      return 'la ventana de reacción frente a un impacto (paso 2 de resolución)';
    case 'impacto.conectar':
      return 'el instante en que un impacto conecta con su objetivo (paso 4 de resolución)';
    case 'dano.aplicar':
      return 'el cálculo de daño justo antes de descontar puntos de blindaje o vida';
    case 'destruccion.confirmar':
      return 'la confirmación previa a retirar un osito destruido del tablero';
    case 'recurso.generar':
      return 'el cálculo de la cantidad de recursos que se va a generar';
    case 'movimiento.aplicar':
      return 'la validación y ejecución de un desplazamiento sobre el tablero';
    case 'coste.calcular':
      return 'el cálculo del coste en cristales antes de verificar si la reserva puede pagarlo';
    case 'aura.atributos':
      return 'la proyección continua pasiva de atributos sobre los ositos cubiertos';
  }
}

function explicarOperacionModificador(modifica: string): string {
  const norm = modifica.trim().replace(/\s+/g, ' ');
  if (norm === 'dano = 0') {
    return 'reducir el daño entrante a 0 (anulándolo por completo)';
  }
  if (norm === 'dano = self.vida') {
    return 'hacer que el daño causado sea igual a la vida actual de este osito';
  }
  if (norm === 'dano = dano + self.espiritu') {
    return 'sumar al daño el nivel de espíritu de la casilla de este osito';
  }
  if (norm === 'cantidad = cantidad + self.espiritu') {
    return 'sumar a la cantidad el nivel de espíritu de la casilla de este osito';
  }
  if (norm === 'absorber(objetivo.blindaje)') {
    return 'hacer que el blindaje del osito objetivo absorba todo el daño posible antes de afectar a su vida';
  }
  if (norm === 'dano = max(0, dano - 1)') {
    return 'reducir el daño entrante en 1 punto (sin bajar de 0)';
  }
  if (norm === 'coste = max(0, coste - 1)') {
    return 'reducir el coste de cristales en 1 punto (sin bajar de 0)';
  }
  if (norm === 'coste = max(0, coste - 2)') {
    return 'reducir el coste de cristales en 2 puntos (sin bajar de 0)';
  }
  if (norm === 'coste_fusion = max(0, coste_fusion - 1)') {
    return 'reducir el coste de fusión en 1 cristal (sin bajar de 0)';
  }
  if (norm === 'dano = dano + 1') {
    return 'incrementar el daño entrante en 1 punto adicional';
  }
  if (norm === 'cantidad = cantidad + 1') {
    return 'incrementar la cantidad resultante en 1 unidad adicional';
  }
  const mAsig = norm.match(
    /^(dano|cantidad|coste|coste_fusion|vida|vida_max|blindaje|radio|alcance)\s*(=|\+=|-=)\s*(.+)$/
  );
  if (mAsig) {
    const [, target, op, rhs] = mAsig;
    const nombreObjetivo =
      target === 'dano'
        ? 'el daño'
        : target === 'cantidad'
        ? 'la cantidad'
        : target === 'coste'
        ? 'el coste de colocación'
        : target === 'coste_fusion'
        ? 'el coste de fusión'
        : target === 'vida'
        ? 'la vida'
        : target === 'vida_max'
        ? 'la vida máxima'
        : target === 'blindaje'
        ? 'el blindaje'
        : target === 'radio'
        ? 'el radio del área'
        : 'el alcance de movimiento';
    const verbo =
      op === '+=' ? 'incrementar en' : op === '-=' ? 'reducir en' : 'fijar a';
    const rhsTxt = explicarExpresionDSLEnEspanol(rhs, false);
    return `${verbo} ${nombreObjetivo} (${rhsTxt})`;
  }
  return `ajustar los parámetros de la operación aplicando «${modifica}»`;
}

/**
 * Traduce cualquier modificador de resolución a lenguaje natural y preciso.
 */
export function explicarModificadorEnEspanol(mod: ModificadorResolucion): string {
  const hookTxt = explicarHookModificador(mod.hook);
  const condTxt = mod.condicion
    ? `, siempre que ${explicarExpresionDSLEnEspanol(mod.condicion, true)},`
    : '';
  const opTxt = explicarOperacionModificador(mod.modifica);
  const prioTxt =
    mod.prioridad !== undefined && mod.prioridad !== 0
      ? ` Se aplica con orden de prioridad ${mod.prioridad}.`
      : '';

  return `Modificador pasivo «${mod.id}»: intercepta ${hookTxt}${condTxt} para ${opTxt}. Al tratarse de un modificador, actúa sin consumir acciones y nunca genera eventos propios.${prioTxt}`;
}

/**
 * Traduce cualquier aura continua a lenguaje natural y preciso.
 */
export function explicarAuraEnEspanol(aura: ReglaAura): string {
  const objTxt = explicarSelectorDSLEnEspanol(aura.objetivo);
  const attrTxt = explicarNombreAtributo(aura.atributo);
  const cantTxt =
    typeof aura.cantidad === 'number'
      ? aura.cantidad >= 0
        ? `+${aura.cantidad}`
        : String(aura.cantidad)
      : explicarExpresionDSLEnEspanol(aura.cantidad, false);
  const condTxt = aura.condicion
    ? `, siempre que ${explicarExpresionDSLEnEspanol(aura.condicion, true)},`
    : '';
  return `Aura continua «${aura.id}»: mientras este osito permanezca vivo${condTxt}, aplica de forma pasiva ${cantTxt} en ${attrTxt} ${conA(objTxt)} (se revierte automáticamente si el portador abandona el tablero o deja de cumplirse la condición).`;
}

function explicarEfectoEnEspanol(e: Efecto): string {
  switch (e.tipo) {
    case 'GENERAR':
      return `genera ${formatearRecursoCantidad(e.recurso, e.cantidad)} en la reserva del propietario`;

    case 'GASTAR': {
      const base = `descuenta ${formatearRecursoCantidad(e.recurso, e.cantidad)} de la reserva del propietario`;
      return e.escalado ? `${base} (${explicarEscaladoCoste(e.escalado)})` : base;
    }

    case 'ROBAR':
      return `transfiere hasta ${formatearRecursoCantidad(e.recurso, e.cantidad)} desde la reserva del rival a la del propietario (sin dejar saldo negativo)`;

    case 'DAÑAR': {
      const obj = explicarSelectorDSLEnEspanol(e.objetivo);
      const pts = formatearCantidadPuntos(e.cantidad, 'punto de daño', 'puntos de daño');
      const flags: string[] = [];
      if (e.anulable === false) flags.push('sin poder anularse en reacción');
      if (e.genera_impacto === false) flags.push('sin generar un evento de impacto');
      const flagTxt = flags.length > 0 ? ` (${flags.join(' y ')})` : '';
      return `inflige ${pts} con origen «${e.origen}»${flagTxt} ${conA(obj)}`;
    }

    case 'CURAR':
      return `restaura hasta ${formatearCantidadPuntos(e.cantidad, 'punto de vida', 'puntos de vida')} (sin superar su máximo) ${conA(explicarSelectorDSLEnEspanol(e.objetivo))}`;

    case 'AÑADIR_BLINDAJE':
      return `otorga ${formatearCantidadPuntos(e.cantidad, 'punto de blindaje adicional', 'puntos de blindaje adicionales')} ${conA(explicarSelectorDSLEnEspanol(e.objetivo))}`;

    case 'QUITAR_BLINDAJE':
      return `retira ${formatearCantidadPuntos(e.cantidad, 'punto de blindaje', 'puntos de blindaje')} (sin bajar de 0) ${conA(explicarSelectorDSLEnEspanol(e.objetivo))}`;

    case 'MODIFICAR_ATRIBUTO': {
      const obj = explicarSelectorDSLEnEspanol(e.objetivo);
      const attr = explicarNombreAtributo(e.atributo);
      const cantTxt =
        typeof e.cantidad === 'number'
          ? String(e.cantidad)
          : explicarExpresionDSLEnEspanol(e.cantidad, false);
      const accion =
        e.modo === 'fijar'
          ? `fija el atributo de ${attr} igual ${conA(cantTxt)}`
          : `modifica en ${cantTxt} el atributo de ${attr}`;
      const dur = e.duracion ? ` (${formatearDuracion(e.duracion)})` : '';
      return `${accion} ${conA(obj)}${dur}`;
    }

    case 'DRENAR_ATRIBUTO': {
      const orig = explicarSelectorDSLEnEspanol(e.origen);
      const dest = explicarSelectorDSLEnEspanol(e.destino);
      const cantTxt =
        typeof e.cantidad === 'number'
          ? `${e.cantidad} punto(s)`
          : explicarExpresionDSLEnEspanol(e.cantidad, false);
      const attrOrig = explicarNombreAtributo(e.atributo_origen);
      const attrDest = explicarNombreAtributo(e.atributo_destino);
      return `absorbe hasta ${cantTxt} de ${attrOrig} ${conDe(orig)} y se los suma como ${attrDest} ${conA(dest)}`;
    }

    case 'DEVORAR': {
      const obj = explicarSelectorDSLEnEspanol(e.objetivo);
      const lista = e.absorber.map(explicarNombreAtributo);
      const attrs =
        lista.length <= 1
          ? lista.join('')
          : `${lista.slice(0, -1).join(', ')} y ${lista[lista.length - 1]}`;
      return `devora (destruye con causa «${e.causa ?? 'sacrificio'}») ${conA(obj)} y obtiene un incremento en su propio osito igual a ${attrs} que poseía el osito devorado`;
    }

    case 'DESTRUIR':
      return `destruye de inmediato ${conA(explicarSelectorDSLEnEspanol(e.objetivo))} (causa registrada: «${e.causa}»)`;

    case 'DESTRUIRSE':
      return `destruye y retira del tablero a este propio osito (causa registrada: «${e.causa}»)`;

    case 'TRANSFORMAR': {
      const obj = explicarSelectorDSLEnEspanol(e.objetivo);
      return e.con
        ? `transforma ${conA(obj)}, combinando cada osito según su receta de fusión con un osito de tipo «${e.con}»`
        : `transforma directamente ${conA(obj)} en ositos de tipo fijo «${e.en ?? '?'}»`;
    }

    case 'CREAR':
      return `crea un nuevo osito de tipo «${e.tipo_osito}» sobre ${explicarSelectorDSLEnEspanol(e.casilla)}`;

    case 'AÑADIR_ETIQUETA': {
      const objTxt = explicarSelectorDSLEnEspanol(e.objetivo);
      if (objTxt.endsWith(')')) {
        return e.si_posible
          ? `añade la etiqueta «${e.etiqueta}» ${conA(objTxt.slice(0, -1))}; si está vacía o ya la tenía, se omite sin error)`
          : `añade la etiqueta «${e.etiqueta}» ${conA(objTxt.slice(0, -1))}; exige que el osito objetivo no posea ya esa etiqueta)`;
      }
      const notaSiPosible = e.si_posible
        ? ' (si no hay osito o ya tenía esa etiqueta, se omite sin error)'
        : ' (exige que el osito objetivo no posea ya esa etiqueta)';
      return `añade la etiqueta «${e.etiqueta}» ${conA(objTxt)}${notaSiPosible}`;
    }

    case 'QUITAR_ETIQUETA': {
      const notaSiPosible = e.si_posible
        ? ' (solo retira etiquetas añadidas dinámicamente y se omite sin error si no la tenía)'
        : ' (solo retira etiquetas añadidas dinámicamente; no elimina las heredadas por color)';
      return `retira la etiqueta «${e.etiqueta}» ${conDe(explicarSelectorDSLEnEspanol(e.objetivo))}${notaSiPosible}`;
    }

    case 'ROBAR_COLOR': {
      const obj = explicarSelectorDSLEnEspanol(e.objetivo);
      const colorTxt =
        e.color === 'aleatorio'
          ? 'un color elegido al azar entre los que posea'
          : `el componente de color «${e.color}»`;
      const condOcup = e.solo_si_ocupada === false ? '' : ' únicamente si la casilla tiene un osito';
      const destTxt = e.otorgar_a
        ? ` y lo transfiere ${conA(explicarSelectorDSLEnEspanol(e.otorgar_a))}`
        : ' y lo entrega al propietario';
      return `roba ${colorTxt} ${conDe(obj)}${condOcup}${destTxt}`;
    }

    case 'AÑADIR_MODULO':
      return `otorga el módulo de reglas «${e.modulo}» ${conA(explicarSelectorDSLEnEspanol(e.objetivo))}`;

    case 'QUITAR_MODULO':
      return `retira el módulo dinámico «${e.modulo}» ${conDe(explicarSelectorDSLEnEspanol(e.objetivo))}`;

    case 'APLICAR_ESTADO':
      return `aplica el estado «${e.estado}» ${formatearDuracion(e.duracion)} ${conA(explicarSelectorDSLEnEspanol(e.objetivo))}`;

    case 'CAMBIAR_CONTADOR': {
      const obj = explicarSelectorDSLEnEspanol(e.objetivo);
      if (typeof e.delta === 'number') {
        const accion = e.delta >= 0 ? `suma +${e.delta}` : `resta ${Math.abs(e.delta)}`;
        return `${accion} al contador «${e.nombre}» ${conDe(obj)}`;
      }
      return `modifica el contador «${e.nombre}» en ${explicarExpresionDSLEnEspanol(e.delta, false)} sobre ${obj}`;
    }

    case 'MODIFICAR_ESPIRITU': {
      const cas = explicarSelectorDSLEnEspanol(e.casilla);
      const deltaTxt =
        typeof e.delta === 'number'
          ? e.delta >= 0
            ? `aumenta en +${e.delta}`
            : `reduce en ${Math.abs(e.delta)}`
          : `ajusta en ${explicarExpresionDSLEnEspanol(e.delta, false)}`;
      return `${deltaTxt} el nivel de espíritu de ${cas}`;
    }

    case 'MOVER': {
      const alc = e.alcance ?? 1;
      const casTxt = alc === 1 ? '1 casilla ortogonal' : `un máximo de ${alc} casillas ortogonales`;
      return `permite trasladar ${conA(explicarSelectorDSLEnEspanol(e.osito))} hacia una casilla propia vacía elegida por su propietario (a una distancia máxima de ${casTxt})`;
    }

    case 'INTERCAMBIAR':
      return `intercambia las posiciones entre ${explicarSelectorDSLEnEspanol(e.a)} y ${explicarSelectorDSLEnEspanol(e.b)}`;

    case 'EMPUJAR':
      return `empuja hacia «${e.dir}» (${e.n ?? 1} casilla/s) ${conA(explicarSelectorDSLEnEspanol(e.objetivo))}`;

    case 'ALMACENAR': {
      const obj = explicarSelectorDSLEnEspanol(e.objetivo);
      const plazo =
        e.colocar_hasta === 'turno_siguiente'
          ? 'disponible para desplegar hasta el turno siguiente'
          : e.colocar_hasta === 'indefinido'
          ? 'de forma indefinida hasta ser desplegado'
          : 'hasta ejecutar una acción (el Rey nunca puede ser almacenado)';
      return `guarda en el almacén ${conA(obj)}, ${plazo}`;
    }

    case 'DESPLEGAR_ALMACEN':
      return `despliega ${conA(explicarSelectorDSLEnEspanol(e.osito))} desde el almacén colocándolo sobre ${explicarSelectorDSLEnEspanol(e.casilla)}`;

    case 'REVELAR':
      return `revela de forma privada para su propietario ${explicarSelectorDSLEnEspanol(e.objetivo)}`;

    case 'DESPEJAR': {
      const dur = e.duracion ?? 3;
      const turnoTxt = dur === 1 ? '1 turno global' : `${dur} turnos globales`;
      const fuenteTxt = e.fuente ?? 'revelar';
      return `disipa la neblina sobre ${explicarSelectorDSLEnEspanol(e.objetivo)} durante ${turnoTxt} usando la fuente «${fuenteTxt}»`;
    }

    case 'NUBLAR': {
      const cantTxt =
        e.cantidad !== undefined
          ? ` (hasta ${typeof e.cantidad === 'number' ? e.cantidad : explicarExpresionDSLEnEspanol(e.cantidad, false)} casillas)`
          : '';
      const durTxt = e.duracion ? ` ${formatearDuracion(e.duracion)}` : '';
      return `coloca neblina sobre ${explicarSelectorDSLEnEspanol(e.objetivo)}${cantTxt}${durTxt} para ocultar su contenido al rival`;
    }

    case 'ABSORBER_NEBLINA': {
      const cantTxt =
        e.cantidad !== undefined
          ? typeof e.cantidad === 'number'
            ? `${e.cantidad} capa(s)`
            : explicarExpresionDSLEnEspanol(e.cantidad, false)
          : 'la neblina presente';
      const recTxt = e.recurso_otorgado
        ? `, generando 1 unidad de «${e.recurso_otorgado}» por cada neblina absorbida`
        : '';
      return `absorbe ${cantTxt} de neblina desde ${explicarSelectorDSLEnEspanol(e.objetivo)}${recTxt}`;
    }

    case 'IMPACTAR': {
      const casillaTxt = explicarSelectorDSLEnEspanol(e.casilla);
      const danoTxt =
        e.dano !== undefined
          ? ` infligiendo ${formatearCantidadPuntos(e.dano, 'punto de daño', 'puntos de daño')}`
          : '';
      const notaExpl = e.explosivo
        ? 'marcado como explosivo (detonará aunque el osito alcanzado no sea inflamable)'
        : 'no explosivo por sí mismo (solo detonará si el osito alcanzado tiene la etiqueta «inflamable»)';
      return `inicia un impacto completo ${notaExpl}${danoTxt} sobre ${casillaTxt}`;
    }

    case 'ATACAR': {
      const casillaTxt = explicarSelectorDSLEnEspanol(e.casilla);
      const danoTxt =
        e.dano !== undefined
          ? formatearCantidadPuntos(e.dano, 'punto de daño', 'puntos de daño')
          : 'su daño base';
      const modoTxt =
        e.modo === 'spray'
          ? `en modo spray sobre un cuadro 3×3 (máximo ${e.max_casillas ?? 9} casillas)`
          : e.modo === 'aleatorio'
          ? 'sobre un objetivo elegido al azar'
          : 'de forma directa';
      return `lanza un ataque ${modoTxt} que inflige ${danoTxt} sobre ${casillaTxt}`;
    }

    case 'LANZAR_OSITO': {
      const costeNota =
        e.pagar_coste === false
          ? 'sin destruir al osito lanzado'
          : 'aplicando el coste habitual de lanzamiento';
      return `lanza ${conA(explicarSelectorDSLEnEspanol(e.osito))} sobre ${explicarSelectorDSLEnEspanol(e.casilla)} (${costeNota})`;
    }

    case 'ANULAR_IMPACTO':
      return 'anula el impacto pendiente antes de que conecte (el jugador atacante recibe la respuesta «ABSORBIDO»)';

    case 'REDIRIGIR_IMPACTO':
      return `redirige el impacto pendiente hacia ${explicarSelectorDSLEnEspanol(e.casilla)}`;

    case 'EXPLOTAR': {
      const formaTxt = traducirFormaArea(e.forma);
      const radioTxt =
        typeof e.radio === 'number'
          ? String(e.radio)
          : explicarExpresionDSLEnEspanol(e.radio, false);
      const danoTxt = formatearCantidadPuntos(e.dano, 'punto de daño', 'puntos de daño');
      return `provoca una explosión directa (${formaTxt} de radio ${radioTxt}) que inflige ${danoTxt} tomando como centro ${explicarSelectorDSLEnEspanol(e.casilla)}`;
    }

    case 'CREAR_ILUSION': {
      const casTxt = explicarSelectorDSLEnEspanol(e.casilla);
      const suplantarTxt = e.suplantar_real
        ? 'suplantando visualmente la identidad del osito real presente en la casilla'
        : 'ocupando aparentemente la casilla ante la vista del rival';
      const golpeTxt =
        e.disipar_al_golpe === false
          ? 'permaneciendo activa tras recibir un impacto'
          : 'disipándose sin sufrir efecto al recibir un golpe o daño';
      const alDis =
        e.al_disiparse && e.al_disiparse.length > 0
          ? `; al disiparse, ${unirListaNatural(e.al_disiparse.map(explicarEfectoEnEspanol))}`
          : '';
      return `genera una ilusión con aspecto de «${e.osito_aparente}» sobre ${casTxt} (${suplantarTxt}, ${formatearDuracion(e.duracion)}, ${golpeTxt})${alDis}`;
    }

    case 'CONDENAR_CASILLA': {
      const casTxt = explicarSelectorDSLEnEspanol(e.casilla);
      const danoTxt = formatearCantidadPuntos(e.dano, 'punto de daño', 'puntos de daño');
      const reglasModo: string[] = [];
      if (e.modo_condena === 'danar_al_colocar' || e.modo_condena === 'ambas') {
        reglasModo.push(`todo osito colocado en ella recibe ${danoTxt}`);
      }
      if (e.modo_condena === 'exigir_vida_mayor_fin_turno' || e.modo_condena === 'ambas') {
        reglasModo.push(
          `al finalizar el turno exige tener más vida que ${danoTxt}${
            e.destruir_si_presente !== false ? ' (destruyendo al osito presente si tiene menos)' : ''
          }`
        );
      }
      if (e.impedir_si_menor) {
        reglasModo.push('impide colocar ositos cuya vida sea inferior a la condena');
      }
      const durTxt = e.duracion ? ` ${formatearDuracion(e.duracion)}` : '';
      return `condena ${casTxt} con ${danoTxt}${durTxt}: ${reglasModo.join('; ')}`;
    }

    case 'SECUENCIA':
      return unirListaNatural(e.efectos.map(explicarEfectoEnEspanol));

    case 'SI': {
      const cond = explicarExpresionDSLEnEspanol(e.condicion, true);
      const ent = unirListaNatural(e.entonces.map(explicarEfectoEnEspanol));
      if (e.sino && e.sino.length > 0) {
        return `si ${cond}, ${ent}; en caso contrario, ${unirListaNatural(e.sino.map(explicarEfectoEnEspanol))}`;
      }
      return `si ${cond}, ${ent}`;
    }

    case 'PARA_CADA':
      return `para cada elemento de ${explicarSelectorDSLEnEspanol(e.objetivo)}, ${unirListaNatural(e.efectos.map(explicarEfectoEnEspanol))}`;

    case 'REPETIR': {
      const vecesTxt =
        typeof e.veces === 'number'
          ? `${e.veces} ${e.veces === 1 ? 'vez' : 'veces'}`
          : `${explicarExpresionDSLEnEspanol(e.veces, false)} veces`;
      return `repite ${vecesTxt}: ${unirListaNatural(e.efectos.map(explicarEfectoEnEspanol))}`;
    }

    case 'ELEGIR':
      return `el propietario elige ${e.cantidad ?? 1} opción/es entre: ${e.opciones.map((o) => o.etiqueta ?? o.id).join(' / ')}`;

    case 'ACCION_EXTRA':
      return `concede ${formatearCantidadPuntos(e.cantidad, 'acción adicional', 'acciones adicionales')} en el turno`;

    case 'GASTAR_ACCIONES':
      return e.cantidad === 'todas'
        ? 'gasta todas las acciones restantes del turno actual'
        : `gasta ${formatearCantidadPuntos(e.cantidad, 'acción restante', 'acciones restantes')} del turno actual`;

    case 'SALTAR_TURNO':
      return `hace que ${e.jugador === 'rival' ? 'el jugador rival' : 'el propietario'} pierda su próximo turno`;
  }
}

/** Re-export de tipos útiles para el editor visual. */
export type {
  AtributoDestinoDrenaje,
  AtributoDrenable,
  AtributoFiltroSelector,
  AtributoModificable,
  CausaDestruccion,
  ColorCromatico,
  DuracionTemporal,
  FuenteNeblina,
  HookModificador,
  InicioTurnoDe,
  ModoAtaque,
  ModoCondena,
  VisibilidadRegla,
  ZonaRegla,
};
