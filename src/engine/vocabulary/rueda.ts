import type {
  ConfiguracionMotor,
  DefinicionOsito,
  ModificadorResolucion,
  PaqueteDatos,
} from './types';

/**
 * Configuración por defecto normativa del motor (Capítulo 3).
 */
export const CONFIGURACION_POR_DEFECTO: ConfiguracionMotor = {
  catalogo: { paquetes: ['rueda'] },
  tablero: { ancho: 6, alto: 6, mascara: null },
  suministro: { modo: 'libre', tipos: null, limite_por_tipo: {} },
  preparacion: { primer_jugador: 'J1', minimo_ositos: 1 },
  rey: { activo: true, vida: 3, movible: true },
  neblina: {
    activa: true,
    duracion: 3,
    disipan: ['impacto', 'explosion', 'revelar'],
    muestra: ['tipo', 'vida'],
    revela_rey: true,
  },
  economia: {
    cristales_iniciales: 10,
    bono_j2: 1,
    ingreso_base: { valores: [0] },
  },
  turno: {
    acciones: 1,
    pasar: 'automatico',
    sin_accion_legal: 'saltar',
  },
  empate: { turnos_sin_accion: 3 },
  fusion: {
    recetas: 'derivadas',
    max_ingredientes: 2,
    vida_resultado: 'completa',
    hereda_estados: false,
  },
  transformacion: { dispara_al_colocar: false },
  reaccion: { modo: 'primero' },
  destruccion_enemiga: { causas: ['impacto', 'explosion', 'sacrificio'] },
  explosion: {
    radio_base: 1,
    incremento_por_fuente: 1,
    radio_max: 3,
    forma: 'cuadro_sin_esquinas',
    centro: false,
  },
  blindaje: { absorbe: ['impacto', 'explosion'] },
  dano: { impacto: 1, explosion: 1 },
  aleatorio: { modo: 'semilla', semilla: 1 },
  orden_triggers_propios: 'tablero',
  limites: { profundidad: 16 },
  informacion: {
    respuestas: 'parcial',
    ositos_vivos_publicos: true,
    cristales_publicos: false,
    blindaje_visible: false,
    explosion: 'detalle',
    marcas: false,
  },
  fin: { autoeliminacion: true, confirmar_ultimo_osito: true },
  almacen: {
    activo: false,
    capacidad: 3,
    permite_rey: false,
    limite_despliegue: 'hasta_accion',
  },
  espiritu: {
    activo: false,
    max_por_casilla: 9,
  },
};

/**
 * Paquete normativo `rueda` (Capítulo 5.6), tipado íntegramente con el vocabulario del motor.
 */
export const PAQUETE_RUEDA: PaqueteDatos = {
  esquema: 2,
  paquete: 'rueda',
  ositos: [
    {
      id: 'rojo',
      composicion: [1, 0, 0],
      vida: 1,
      coste: 1,
      acciones: [
        {
          id: 'LANZAR',
          objetivo: 'elegido(propio, tablero(rival))',
          costes: [{ tipo: 'DESTRUIRSE', causa: 'lanzamiento' }],
          efectos: [
            {
              tipo: 'IMPACTAR',
              origen: 'self',
              casilla: '$objetivo',
              explosivo: false,
            },
          ],
        },
      ],
    },
    {
      id: 'amarillo',
      composicion: [0, 1, 0],
      vida: 1,
      coste: 3,
      reglas: [
        {
          evento: 'INICIO_TURNO',
          efectos: [{ tipo: 'GENERAR', recurso: 'cristal', cantidad: 1 }],
        },
      ],
    },
    {
      id: 'azul',
      composicion: [0, 0, 1],
      vida: 1,
      coste: 2,
      usa: ['protector'],
    },
    {
      id: 'naranja',
      composicion: [1, 1, 0],
      vida: 2,
      coste_fusion: 2,
      reglas: [
        {
          evento: 'AL_DESTRUIR_ENEMIGO',
          efectos: [{ tipo: 'GENERAR', recurso: 'cristal', cantidad: 2 }],
        },
      ],
    },
    {
      id: 'violeta',
      composicion: [1, 0, 1],
      vida: 2,
      coste_fusion: 2,
      reglas: [
        {
          evento: 'INICIO_TURNO',
          efectos: [
            { tipo: 'REVELAR', objetivo: 'elegido(propio, tablero(rival), 1)' },
          ],
        },
      ],
    },
    {
      id: 'verde',
      composicion: [0, 1, 1],
      vida: 2,
      coste_fusion: 2,
      reglas: [
        {
          evento: 'AL_DESTRUIRSE',
          sujeto: 'self',
          efectos: [
            {
              tipo: 'AÑADIR_BLINDAJE',
              objetivo: 'aleatorio(2, ocupadas(diagonales(self)))',
              cantidad: 1,
            },
          ],
        },
      ],
    },
    {
      id: 'bermellon',
      composicion: [2, 1, 0],
      vida: 2,
      coste_fusion: 3,
      reglas: [
        {
          evento: 'AL_SER_ATACADO',
          limite: { por: 'accion', max: 1 },
          costes: [{ tipo: 'DESTRUIRSE', causa: 'lanzamiento' }],
          efectos: [
            {
              tipo: 'IMPACTAR',
              origen: 'self',
              casilla: 'elegido(propio, tablero(rival))',
              explosivo: true,
            },
          ],
        },
      ],
    },
    {
      id: 'ambar',
      composicion: [1, 2, 0],
      vida: 2,
      coste_fusion: 3,
      reglas: [
        {
          evento: 'AL_DESTRUIRSE',
          sujeto: 'adyacente',
          efectos: [{ tipo: 'GENERAR', recurso: 'cristal', cantidad: 1 }],
        },
        {
          evento: 'AL_DESTRUIRSE',
          sujeto: 'self',
          efectos: [{ tipo: 'GENERAR', recurso: 'cristal', cantidad: 1 }],
        },
      ],
    },
    {
      id: 'chartreuse',
      composicion: [0, 2, 1],
      vida: 2,
      coste_fusion: 3,
      reglas: [
        {
          evento: 'AL_IMPACTO_ADYACENTE',
          opcional: false,
          prioridad: 1,
          efectos: [
            { tipo: 'ANULAR_IMPACTO' },
            { tipo: 'GENERAR', recurso: 'cristal', cantidad: 1 },
          ],
        },
      ],
    },
    {
      id: 'turquesa',
      alias: ['aguamarina'],
      composicion: [0, 1, 2],
      vida: 2,
      coste_fusion: 3,
      reglas: [
        {
          evento: 'AL_COLOCAR',
          sujeto: 'self',
          efectos: [
            {
              tipo: 'TRANSFORMAR',
              objetivo: 'ocupadas(adyacentes(self))',
              con: 'azul',
            },
          ],
        },
      ],
    },
    {
      id: 'indigo',
      composicion: [1, 0, 2],
      vida: 2,
      coste_fusion: 3,
      reglas: [
        {
          evento: 'INICIO_TURNO',
          opcional: true,
          efectos: [
            {
              tipo: 'MOVER',
              osito: 'elegido(propio, ocupadas(tablero(propio)), 1)',
              alcance: 1,
            },
          ],
        },
      ],
    },
    {
      id: 'magenta',
      composicion: [2, 0, 1],
      vida: 2,
      coste_fusion: 3,
      reglas: [
        {
          evento: 'INICIO_TURNO',
          opcional: true,
          efectos: [
            {
              tipo: 'AÑADIR_ETIQUETA',
              objetivo: 'ocupadas(elegido(propio, tablero(rival), 1))',
              etiqueta: 'inflamable',
              si_posible: true,
            },
          ],
        },
      ],
    },
    {
      id: 'rey',
      rey: true,
      vida: 3,
    },
  ],
  modulos: [
    {
      id: 'protector',
      reglas: [
        {
          evento: 'AL_IMPACTO_ADYACENTE',
          opcional: true,
          prioridad: 2,
          costes: [{ tipo: 'DESTRUIRSE', causa: 'sacrificio' }],
          efectos: [{ tipo: 'ANULAR_IMPACTO' }],
        },
      ],
    },
  ],
  etiquetas: {
    rojo: { clase: 'color', implica: ['inflamable'] },
    amarillo: { clase: 'color' },
    azul: { clase: 'color' },
    inflamable: { clase: 'rasgo' },
  },
  recetas_explicitas: [],
  modificadores: [
    {
      id: 'blindaje',
      hook: 'dano.aplicar',
      condicion: 'objetivo.blindaje > 0 y origen en config.blindaje.absorbe',
      modifica: 'absorber(objetivo.blindaje)',
    },
  ],
  reglas_globales: [
    {
      id: 'explosion',
      evento: 'AL_SER_IMPACTADO',
      fuentes: ["objetivo.tiene('inflamable')", 'impacto.explosivo'],
      forma: {
        tipo: 'cuadro_sin_esquinas',
        radio: 'min(radio_base + (fuentes - 1) * incremento_por_fuente, radio_max)',
        centro: false,
      },
      efectos: [
        {
          tipo: 'DAÑAR',
          objetivo: 'ocupadas(area)',
          cantidad: 1,
          origen: 'explosion',
          anulable: false,
          genera_impacto: false,
        },
      ],
    },
  ],
};

/**
 * Ejemplos normativos de extensibilidad sin tocar el motor (Sección 11.1).
 */
export const EJEMPLOS_EXTENSION_11_1: {
  ositos: DefinicionOsito[];
  modificadores: ModificadorResolucion[];
} = {
  ositos: [
    {
      id: 'ceniza',
      composicion: [1, 1, 1],
      vida: 2,
      coste_fusion: 3,
    },
    {
      id: 'carmesi',
      composicion: [2, 0, 0],
      vida: 2,
      coste_fusion: 2,
      acciones: [
        {
          id: 'LANZAR',
          objetivo: 'elegido(propio, tablero(rival))',
          costes: [{ tipo: 'DESTRUIRSE', causa: 'lanzamiento' }],
          efectos: [
            {
              tipo: 'IMPACTAR',
              origen: 'self',
              casilla: '$objetivo',
              explosivo: true,
            },
          ],
        },
      ],
    },
    {
      id: 'herrero',
      composicion: [0, 2, 0],
      vida: 2,
      coste_fusion: 2,
      reglas: [
        {
          evento: 'INICIO_TURNO',
          condicion: 'self.blindaje < 2',
          efectos: [
            { tipo: 'AÑADIR_BLINDAJE', objetivo: 'self', cantidad: 1 },
          ],
        },
      ],
    },
    {
      id: 'banco',
      composicion: [0, 3, 0],
      vida: 2,
      coste_fusion: 4,
      reglas: [
        {
          evento: 'INICIO_TURNO',
          efectos: [
            {
              tipo: 'GENERAR',
              recurso: 'cristal',
              cantidad: 'contar(ocupadas(adyacentes(self)))',
            },
          ],
        },
      ],
    },
    {
      id: 'faro',
      composicion: [1, 0, 3],
      vida: 2,
      coste_fusion: 4,
      reglas: [
        {
          evento: 'AL_SER_ATACADO',
          efectos: [
            {
              tipo: 'REVELAR',
              objetivo: 'aleatorio(1, ocupadas(tablero(rival)))',
            },
          ],
        },
      ],
    },
    {
      id: 'cantera',
      composicion: [2, 2, 0],
      vida: 2,
      coste_fusion: 4,
      reglas: [
        {
          evento: 'AL_DESTRUIR_ENEMIGO',
          efectos: [
            {
              tipo: 'CAMBIAR_CONTADOR',
              objetivo: 'self',
              nombre: 'cargas',
              delta: 1,
            },
          ],
        },
      ],
      acciones: [
        {
          id: 'DESCARGAR',
          objetivo: 'elegido(propio, tablero(rival))',
          condicion: 'self.contador(cargas) >= 3',
          costes: [
            {
              tipo: 'CAMBIAR_CONTADOR',
              objetivo: 'self',
              nombre: 'cargas',
              delta: -3,
            },
          ],
          efectos: [
            {
              tipo: 'IMPACTAR',
              origen: 'self',
              casilla: '$objetivo',
              explosivo: true,
            },
          ],
        },
      ],
    },
  ],
  modificadores: [
    {
      id: 'ignifugo',
      hook: 'dano.aplicar',
      condicion: 'origen == explosion',
      modifica: 'dano = 0',
    },
  ],
};

/**
 * Los 9 puntos obligatorios del Contrato de Extensión del Vocabulario (11.3).
 */
export const CONTRATO_EXTENSION_11_3: ReadonlyArray<{
  numero: number;
  campo: string;
  requisito: string;
}> = [
  {
    numero: 1,
    campo: 'Nombre y categoría',
    requisito:
      'Identificador único y categoría exacta (evento, selector, condición, efecto, modificador, forma de área, estado o modo).',
  },
  {
    numero: 2,
    campo: 'Parámetros',
    requisito: 'Lista de parámetros con tipo estricto y valor por defecto.',
  },
  {
    numero: 3,
    campo: 'Semántica y paso exacto',
    requisito:
      'Descripción en una frase y el paso exacto del algoritmo en el que actúa (7.2, 7.4 o 7.5).',
  },
  {
    numero: 4,
    campo: 'Orden y determinismo',
    requisito:
      'Si consulta al azar (solo mediante el generador de 7.10), a decisiones del jugador o al orden de tablero.',
  },
  {
    numero: 5,
    campo: 'Información',
    requisito: 'Qué ve el rival y cuándo (visibilidad).',
  },
  {
    numero: 6,
    campo: 'Interacciones',
    requisito:
      'Comportamiento frente a anulación, blindaje, límites y anidamiento. ¿Puede iniciar impacto, destruir o encadenar?',
  },
  {
    numero: 7,
    campo: 'Configuración',
    requisito:
      'Claves y valores por defecto. Si cambia reglas existentes, la pieza debe venir apagada por defecto.',
  },
  {
    numero: 8,
    campo: 'Pruebas',
    requisito:
      'Al menos 3 casos nuevos en el capítulo 10 y una simulación de regresión con semilla fija.',
  },
  {
    numero: 9,
    campo: 'Compatibilidad',
    requisito:
      'No cambia el significado de los datos existentes; si lo hiciera, exige subir la versión mayor del esquema.',
  },
];
