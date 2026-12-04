import {
  ATRIBUTOS_NEBLINA,
  CAUSAS_DESTRUCCION,
  CONTEXTO_POR_EVENTO,
  DIRECCIONES_CARDINALES,
  EFECTOS_VOCABULARIO,
  ESQUEMA_MAYOR_SOPORTADO,
  EVENTOS_VOCABULARIO,
  FORMAS_AREA,
  FUENTES_NEBLINA,
  HOOKS_MODIFICADOR,
  SUJETOS_EVENTO,
  VISIBILIDADES_REGLA,
  ZONAS_REGLA,
  type AccionActiva,
  type ConfiguracionMotor,
  type DefinicionOsito,
  type Efecto,
  type EventoId,
  type ExpresionAST,
  type ModificadorResolucion,
  type PaqueteDatos,
  type Regla,
  type ReglaAura,
  type ReglaGlobal,
  type SelectorAST,
} from './types';
import {
  extraerReferenciasExpresion,
  extraerReferenciasSelector,
  parsearExpresion,
  parsearSelector,
  validarSintaxisModifica,
} from './parser';
import { calcularCasillasJugables } from './geometry';

export type CodigoDiagnostico =
  | 'ESQUEMA_INCOMPATIBLE'
  | 'EVENTO_DESCONOCIDO'
  | 'SUJETO_INVALIDO'
  | 'VISIBILIDAD_INVALIDA'
  | 'SELECTOR_INVALIDO'
  | 'EXPRESION_INVALIDA'
  | 'DIVISION_POR_CERO'
  | 'CONTEXTO_ILEGAL'
  | 'MODIFICADOR_INVALIDO'
  | 'EFECTO_DESCONOCIDO'
  | 'EFECTO_INCOMPLETO'
  | 'HOOK_DESCONOCIDO'
  | 'FORMA_DESCONOCIDA'
  | 'REFERENCIA_OSITO_INEXISTENTE'
  | 'REFERENCIA_MODULO_INEXISTENTE'
  | 'REFERENCIA_ETIQUETA_INEXISTENTE'
  | 'COMPOSICION_INVALIDA'
  | 'COMPOSICION_DUPLICADA'
  | 'RECETA_AMBIGUA'
  | 'BUCLE_SIN_LIMITE'
  | 'CONFIG_FUERA_DE_RANGO'
  | 'REY_INVALIDO';

export interface DiagnosticoValidacion {
  severidad: 'error';
  codigo: CodigoDiagnostico;
  ruta: string;
  mensaje: string;
}

export interface RecetaDerivada {
  ingredientes: [string, string];
  resultado: string;
  coste: number;
}

export interface ResultadoValidacion {
  valido: boolean;
  diagnosticos: DiagnosticoValidacion[];
  recetasDerivadas: RecetaDerivada[];
}

const EVENTOS_SET = new Set<string>(EVENTOS_VOCABULARIO);
const SUJETOS_SET = new Set<string>(SUJETOS_EVENTO);
const ZONAS_SET = new Set<string>(ZONAS_REGLA);
const VISIBILIDADES_SET = new Set<string>(VISIBILIDADES_REGLA);
const EFECTOS_SET = new Set<string>(EFECTOS_VOCABULARIO);
const HOOKS_SET = new Set<string>(HOOKS_MODIFICADOR);
const FORMAS_SET = new Set<string>(FORMAS_AREA);
const CAUSAS_SET = new Set<string>(CAUSAS_DESTRUCCION);
const FUENTES_NEBLINA_SET = new Set<string>(FUENTES_NEBLINA);
const ATRIBUTOS_NEBLINA_SET = new Set<string>(ATRIBUTOS_NEBLINA);
const ATRIBUTOS_MODIFICABLES_SET = new Set<string>([
  'vida',
  'vida_max',
  'blindaje',
  'dano',
]);
const ATRIBUTOS_DRENABLES_SET = new Set<string>(['vida', 'dano', 'blindaje']);
const ATRIBUTOS_DESTINO_DRENAJE_SET = new Set<string>([
  'vida',
  'dano',
  'blindaje',
  'cristal',
]);
const COLORES_ROBO_SET = new Set<string>([
  'rojo',
  'amarillo',
  'azul',
  'aleatorio',
]);
const MODOS_CONDENA_SET = new Set<string>([
  'danar_al_colocar',
  'exigir_vida_mayor_fin_turno',
  'ambas',
]);
const MODOS_ATAQUE_SET = new Set<string>(['directo', 'spray', 'aleatorio']);
const DIRECCIONES_SET = new Set<string>(DIRECCIONES_CARDINALES);
const CASILLA_CAMPOS_SET = new Set<string>([
  'espiritu',
  'tiene_neblina',
  'condenada',
  'condena_dano',
]);
const AMBITOS_JUGADOR_SET = new Set<string>(['propio', 'rival', 'dueno']);

function claveComposicion(c: readonly [number, number, number]): string {
  return `${c[0]}·${c[1]}·${c[2]}`;
}

/**
 * Ejecuta el algoritmo normativo de derivación de recetas (5.4).
 * Reporta error si una pareja de tipos produce más de un resultado posible.
 */
export function derivarRecetas(
  ositos: DefinicionOsito[],
  diagnosticos: DiagnosticoValidacion[]
): RecetaDerivada[] {
  const porComposicion = new Map<string, DefinicionOsito[]>();

  for (const o of ositos) {
    if (!o.composicion) continue;
    const k = claveComposicion(o.composicion);
    const list = porComposicion.get(k) ?? [];
    list.push(o);
    porComposicion.set(k, list);
  }

  const recetas: RecetaDerivada[] = [];
  const conComp = ositos.filter((o) => Boolean(o.composicion));

  for (let i = 0; i < conComp.length; i++) {
    for (let j = i; j < conComp.length; j++) {
      const a = conComp[i];
      const b = conComp[j];
      const ca = a.composicion!;
      const cb = b.composicion!;
      const suma: [number, number, number] = [
        ca[0] + cb[0],
        ca[1] + cb[1],
        ca[2] + cb[2],
      ];
      const matches = porComposicion.get(claveComposicion(suma)) ?? [];
      if (matches.length > 1) {
        diagnosticos.push({
          severidad: 'error',
          codigo: 'RECETA_AMBIGUA',
          ruta: `recetas.${a.id}+${b.id}`,
          mensaje: `La pareja {${a.id}, ${b.id}} produce múltiples resultados (${matches.map((m) => m.id).join(', ')}).`,
        });
      } else if (matches.length === 1) {
        const res = matches[0];
        recetas.push({
          ingredientes: [a.id, b.id],
          resultado: res.id,
          coste: res.coste_fusion ?? res.coste ?? 0,
        });
      }
    }
  }

  return recetas;
}

/**
 * Valida la configuración del motor según los rangos normativos de 11.4.
 */
export function validarConfiguracion(
  config: ConfiguracionMotor,
  paquete?: PaqueteDatos
): DiagnosticoValidacion[] {
  const diags: DiagnosticoValidacion[] = [];

  if (
    !Number.isInteger(config.tablero.ancho) ||
    config.tablero.ancho < 3 ||
    config.tablero.ancho > 26
  ) {
    diags.push({
      severidad: 'error',
      codigo: 'CONFIG_FUERA_DE_RANGO',
      ruta: 'config.tablero.ancho',
      mensaje: 'tablero.ancho debe ser un entero entre 3 y 26.',
    });
  }

  if (
    !Number.isInteger(config.tablero.alto) ||
    config.tablero.alto < 3 ||
    config.tablero.alto > 26
  ) {
    diags.push({
      severidad: 'error',
      codigo: 'CONFIG_FUERA_DE_RANGO',
      ruta: 'config.tablero.alto',
      mensaje: 'tablero.alto debe ser un entero entre 3 y 26.',
    });
  }

  if (config.tablero.mascara !== null) {
    if (
      !Array.isArray(config.tablero.mascara) ||
      config.tablero.mascara.length !== config.tablero.alto
    ) {
      diags.push({
        severidad: 'error',
        codigo: 'CONFIG_FUERA_DE_RANGO',
        ruta: 'config.tablero.mascara',
        mensaje: `tablero.mascara debe tener exactamente ${config.tablero.alto} filas.`,
      });
    } else {
      for (let i = 0; i < config.tablero.mascara.length; i++) {
        const row = config.tablero.mascara[i];
        if (row.length !== config.tablero.ancho || !/^[#.]+$/.test(row)) {
          diags.push({
            severidad: 'error',
            codigo: 'CONFIG_FUERA_DE_RANGO',
            ruta: `config.tablero.mascara[${i}]`,
            mensaje: `Cada fila de la máscara debe tener ${config.tablero.ancho} caracteres '#' o '.'.`,
          });
        }
      }
    }
  }

  const jugables = calcularCasillasJugables(config.tablero);
  const requeridas =
    config.preparacion.minimo_ositos + (config.rey.activo ? 1 : 0);
  if (jugables.length < requeridas) {
    diags.push({
      severidad: 'error',
      codigo: 'CONFIG_FUERA_DE_RANGO',
      ruta: 'config.preparacion.minimo_ositos',
      mensaje: `Casillas jugables (${jugables.length}) insuficientes para minimo_ositos (${config.preparacion.minimo_ositos})${config.rey.activo ? ' más el Rey' : ''}.`,
    });
  }

  const ingresos = config.economia.ingreso_base.valores;
  if (
    !Array.isArray(ingresos) ||
    ingresos.length === 0 ||
    ingresos.some((v) => !Number.isInteger(v) || v < 0)
  ) {
    diags.push({
      severidad: 'error',
      codigo: 'CONFIG_FUERA_DE_RANGO',
      ruta: 'config.economia.ingreso_base.valores',
      mensaje: 'ingreso_base.valores debe ser una lista no vacía de enteros >= 0.',
    });
  }

  if (!Number.isInteger(config.turno.acciones) || config.turno.acciones < 1) {
    diags.push({
      severidad: 'error',
      codigo: 'CONFIG_FUERA_DE_RANGO',
      ruta: 'config.turno.acciones',
      mensaje: 'turno.acciones debe ser un entero >= 1.',
    });
  }

  if (
    config.turno.pasar !== 'automatico' &&
    config.turno.pasar !== 'opcional'
  ) {
    diags.push({
      severidad: 'error',
      codigo: 'CONFIG_FUERA_DE_RANGO',
      ruta: 'config.turno.pasar',
      mensaje: 'turno.pasar debe ser "automatico" u "opcional".',
    });
  }

  if (
    config.explosion.radio_base < 0 ||
    config.explosion.radio_base > config.explosion.radio_max
  ) {
    diags.push({
      severidad: 'error',
      codigo: 'CONFIG_FUERA_DE_RANGO',
      ruta: 'config.explosion.radio_base',
      mensaje: 'Debe cumplirse 0 <= explosion.radio_base <= explosion.radio_max.',
    });
  }

  if (!FORMAS_SET.has(config.explosion.forma)) {
    diags.push({
      severidad: 'error',
      codigo: 'FORMA_DESCONOCIDA',
      ruta: 'config.explosion.forma',
      mensaje: `Forma de explosión desconocida "${config.explosion.forma}".`,
    });
  }

  if (!Number.isInteger(config.rey.vida) || config.rey.vida < 1) {
    diags.push({
      severidad: 'error',
      codigo: 'CONFIG_FUERA_DE_RANGO',
      ruta: 'config.rey.vida',
      mensaje: 'rey.vida debe ser un entero >= 1.',
    });
  }

  if (typeof config.neblina.duracion === 'number') {
    if (
      !Number.isInteger(config.neblina.duracion) ||
      config.neblina.duracion < 1
    ) {
      diags.push({
        severidad: 'error',
        codigo: 'CONFIG_FUERA_DE_RANGO',
        ruta: 'config.neblina.duracion',
        mensaje: 'neblina.duracion debe ser un entero >= 1.',
      });
    }
  } else {
    for (const [k, v] of Object.entries(config.neblina.duracion)) {
      if (!FUENTES_NEBLINA_SET.has(k) || !Number.isInteger(v) || (v ?? 0) < 1) {
        diags.push({
          severidad: 'error',
          codigo: 'CONFIG_FUERA_DE_RANGO',
          ruta: `config.neblina.duracion.${k}`,
          mensaje: 'Cada entrada de neblina.duracion debe tener fuente conocida y entero >= 1.',
        });
      }
    }
  }

  for (const f of config.neblina.disipan) {
    if (!FUENTES_NEBLINA_SET.has(f)) {
      diags.push({
        severidad: 'error',
        codigo: 'CONFIG_FUERA_DE_RANGO',
        ruta: 'config.neblina.disipan',
        mensaje: `Fuente de neblina desconocida "${f}" en neblina.disipan.`,
      });
    }
  }

  for (const attr of config.neblina.muestra) {
    if (!ATRIBUTOS_NEBLINA_SET.has(attr)) {
      diags.push({
        severidad: 'error',
        codigo: 'CONFIG_FUERA_DE_RANGO',
        ruta: 'config.neblina.muestra',
        mensaje: `Atributo de neblina desconocido "${attr}" en neblina.muestra.`,
      });
    }
  }

  if (config.suministro.tipos !== null && paquete) {
    const porId = new Map(paquete.ositos.map((o) => [o.id, o]));
    for (const t of config.suministro.tipos) {
      const def = porId.get(t);
      if (!def) {
        diags.push({
          severidad: 'error',
          codigo: 'REFERENCIA_OSITO_INEXISTENTE',
          ruta: 'config.suministro.tipos',
          mensaje: `suministro.tipos referencia al osito inexistente "${t}".`,
        });
      } else if (def.coste === undefined) {
        diags.push({
          severidad: 'error',
          codigo: 'CONFIG_FUERA_DE_RANGO',
          ruta: 'config.suministro.tipos',
          mensaje: `suministro.tipos solo puede incluir ositos colocables ("${t}" no tiene coste).`,
        });
      }
    }
  }

  if (config.almacen) {
    if (
      !Number.isInteger(config.almacen.capacidad) ||
      config.almacen.capacidad < 1
    ) {
      diags.push({
        severidad: 'error',
        codigo: 'CONFIG_FUERA_DE_RANGO',
        ruta: 'config.almacen.capacidad',
        mensaje: 'almacen.capacidad debe ser un entero >= 1.',
      });
    }
  }

  if (config.espiritu) {
    if (
      !Number.isInteger(config.espiritu.max_por_casilla) ||
      config.espiritu.max_por_casilla < 1
    ) {
      diags.push({
        severidad: 'error',
        codigo: 'CONFIG_FUERA_DE_RANGO',
        ruta: 'config.espiritu.max_por_casilla',
        mensaje: 'espiritu.max_por_casilla debe ser un entero >= 1.',
      });
    }
  }

  return diags;
}

interface ContextoValidacion {
  ositosIds: Set<string>;
  modulosIds: Set<string>;
  etiquetasIds: Set<string>;
  diagnosticos: DiagnosticoValidacion[];
}

interface AlcanceSemantico {
  origen: 'regla' | 'accion' | 'modificador' | 'osito';
  evento?: EventoId;
  permiteConsumido: boolean;
  permiteIterado?: boolean;
  variableIterado?: string;
  permiteCreado?: boolean;
  permiteElegido?: boolean;
}

const ALCANCE_OSITO: AlcanceSemantico = {
  origen: 'osito',
  permiteConsumido: false,
};

const EVENTOS_IMPACTO_SET = new Set<EventoId>([
  'AL_SER_ATACADO',
  'AL_IMPACTO_ADYACENTE',
  'AL_SER_IMPACTADO',
  'AL_IMPACTO_FALLIDO',
]);

function validarObjetoAlcanceExpresion(
  objeto: string,
  ruta: string,
  ctx: ContextoValidacion,
  alcance: AlcanceSemantico
): void {
  if (objeto === '$consumido' && !alcance.permiteConsumido) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'CONTEXTO_ILEGAL',
      ruta,
      mensaje:
        'La referencia "$consumido" solo puede usarse tras ejecutar DEVORAR o DESTRUIRSE.',
    });
  } else if (
    (objeto === '$it' || (alcance.variableIterado && objeto === alcance.variableIterado)) &&
    !alcance.permiteIterado
  ) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'CONTEXTO_ILEGAL',
      ruta,
      mensaje: `La referencia de iteración "${objeto}" solo puede usarse dentro de un bloque PARA_CADA.`,
    });
  } else if (objeto === '$creado' && !alcance.permiteCreado) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'CONTEXTO_ILEGAL',
      ruta,
      mensaje:
        'La referencia "$creado" solo está disponible en una SECUENCIA tras CREAR, CREAR_ILUSION o DESPLEGAR_ALMACEN.',
    });
  } else if (objeto === '$elegido' && !alcance.permiteElegido) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'CONTEXTO_ILEGAL',
      ruta,
      mensaje:
        'La referencia "$elegido" solo está disponible dentro o después de un bloque ELEGIR o selección previa.',
    });
  }
}

function validarSemanticaExpresionAST(
  ast: ExpresionAST,
  ruta: string,
  ctx: ContextoValidacion,
  alcance: AlcanceSemantico
): void {
  function visitarExpr(n: ExpresionAST): void {
    switch (n.tipo) {
      case 'literal':
      case 'recurso_jugador':
      case 'espiritu_total':
        return;

      case 'cruza_umbral':
        if (alcance.origen !== 'regla' || alcance.evento !== 'AL_ALCANZAR_UMBRAL') {
          ctx.diagnosticos.push({
            severidad: 'error',
            codigo: 'CONTEXTO_ILEGAL',
            ruta,
            mensaje:
              'La función "cruza_umbral(...)" solo es válida en reglas del evento AL_ALCANZAR_UMBRAL.',
          });
        }
        visitarExpr(n.valor);
        return;

      case 'identificador': {
        if (n.ruta[0] === 'evento') {
          const full = n.ruta.join('.');
          if (alcance.origen !== 'regla' || !alcance.evento) {
            ctx.diagnosticos.push({
              severidad: 'error',
              codigo: 'CONTEXTO_ILEGAL',
              ruta,
              mensaje: `La variable de contexto "${full}" solo es válida dentro de una regla reactiva con evento.`,
            });
            return;
          }
          const permitidos = CONTEXTO_POR_EVENTO[alcance.evento] ?? [];
          if (!permitidos.some((c) => c.ruta === full)) {
            ctx.diagnosticos.push({
              severidad: 'error',
              codigo: 'CONTEXTO_ILEGAL',
              ruta,
              mensaje: `El campo "${full}" no pertenece al contexto del evento ${alcance.evento}.`,
            });
          }
        } else if (n.ruta[0] === 'casilla') {
          if (n.ruta.length !== 2 || !CASILLA_CAMPOS_SET.has(n.ruta[1])) {
            ctx.diagnosticos.push({
              severidad: 'error',
              codigo: 'EXPRESION_INVALIDA',
              ruta,
              mensaje: `Campo de casilla desconocido "${n.ruta.join('.')}" (use espiritu, tiene_neblina, condenada o condena_dano).`,
            });
          }
        } else {
          validarObjetoAlcanceExpresion(n.ruta[0], ruta, ctx, alcance);
        }
        return;
      }

      case 'propiedad':
      case 'llamada_metodo':
        validarObjetoAlcanceExpresion(n.objeto, ruta, ctx, alcance);
        return;

      case 'contar':
        validarSemanticaSelectorAST(n.conjunto, ruta, ctx, alcance);
        return;

      case 'azar':
        visitarExpr(n.probabilidad);
        return;

      case 'negacion':
        visitarExpr(n.operando);
        return;

      case 'logica':
      case 'comparacion':
        visitarExpr(n.izquierda);
        visitarExpr(n.derecha);
        return;

      case 'aritmetica':
        if (
          (n.operador === 'division' ||
            n.operador === 'division_entera' ||
            n.operador === 'modulo') &&
          n.operandos.length >= 2
        ) {
          for (let i = 1; i < n.operandos.length; i++) {
            const div = n.operandos[i];
            if (div.tipo === 'literal' && div.valor === 0) {
              ctx.diagnosticos.push({
                severidad: 'error',
                codigo: 'DIVISION_POR_CERO',
                ruta,
                mensaje:
                  'División o módulo por cero literal detectado en expresión.',
              });
            }
          }
        }
        n.operandos.forEach(visitarExpr);
        return;
    }
  }

  visitarExpr(ast);
}

function validarSemanticaSelectorAST(
  ast: SelectorAST,
  ruta: string,
  ctx: ContextoValidacion,
  alcance: AlcanceSemantico
): void {
  function visitar(n: SelectorAST): void {
    switch (n.tipo) {
      case 'identificador':
        if (n.nombre === '$objetivo' && alcance.origen !== 'accion') {
          ctx.diagnosticos.push({
            severidad: 'error',
            codigo: 'CONTEXTO_ILEGAL',
            ruta,
            mensaje:
              'El identificador "$objetivo" solo está disponible dentro de una acción activa.',
          });
        } else if (n.nombre === '$consumido' && !alcance.permiteConsumido) {
          ctx.diagnosticos.push({
            severidad: 'error',
            codigo: 'CONTEXTO_ILEGAL',
            ruta,
            mensaje:
              'El identificador "$consumido" solo está disponible tras DEVORAR o DESTRUIRSE.',
          });
        } else if (n.nombre === '$it' && !alcance.permiteIterado) {
          ctx.diagnosticos.push({
            severidad: 'error',
            codigo: 'CONTEXTO_ILEGAL',
            ruta,
            mensaje:
              'El identificador "$it" solo está disponible dentro de un bloque PARA_CADA.',
          });
        } else if (n.nombre === '$creado' && !alcance.permiteCreado) {
          ctx.diagnosticos.push({
            severidad: 'error',
            codigo: 'CONTEXTO_ILEGAL',
            ruta,
            mensaje:
              'El identificador "$creado" solo está disponible en una SECUENCIA tras CREAR, CREAR_ILUSION o DESPLEGAR_ALMACEN.',
          });
        } else if (n.nombre === '$elegido' && !alcance.permiteElegido) {
          ctx.diagnosticos.push({
            severidad: 'error',
            codigo: 'CONTEXTO_ILEGAL',
            ruta,
            mensaje:
              'El identificador "$elegido" solo está disponible dentro o después de un bloque ELEGIR o selección previa.',
          });
        } else if (
          n.nombre === 'casilla_impactada' &&
          (alcance.origen !== 'regla' ||
            !alcance.evento ||
            !EVENTOS_IMPACTO_SET.has(alcance.evento))
        ) {
          ctx.diagnosticos.push({
            severidad: 'error',
            codigo: 'CONTEXTO_ILEGAL',
            ruta,
            mensaje:
              'La referencia "casilla_impactada" solo es válida en eventos de impacto.',
          });
        }
        return;
      case 'tablero':
      case 'almacen':
        return;
      case 'adyacentes':
      case 'diagonales':
      case 'espejo':
      case 'area':
        visitar(n.tipo === 'area' ? n.origen : n.objetivo);
        return;
      case 'borde':
        visitar(n.conjunto);
        return;
      case 'spray':
        visitar(n.origen);
        validarSemanticaExpresionAST(n.cantidad, ruta, ctx, alcance);
        return;
      case 'ocupadas':
      case 'vacias':
      case 'despejadas':
      case 'nubladas':
      case 'con_etiqueta':
      case 'de_tipo':
        visitar(n.conjunto);
        return;
      case 'filtrar':
        visitar(n.conjunto);
        validarSemanticaExpresionAST(n.valor, ruta, ctx, alcance);
        return;
      case 'minimo_por':
      case 'maximo_por':
      case 'ordenar_por':
        visitar(n.conjunto);
        if (n.cantidad) {
          validarSemanticaExpresionAST(n.cantidad, ruta, ctx, alcance);
        }
        return;
      case 'elegido':
      case 'aleatorio':
        validarSemanticaExpresionAST(n.cantidad, ruta, ctx, alcance);
        visitar(n.conjunto);
        return;
      case 'union':
        n.conjuntos.forEach(visitar);
        return;
      case 'interseccion':
      case 'menos':
        visitar(n.izquierda);
        visitar(n.derecha);
        return;
    }
  }

  visitar(ast);
}

function validarSelectorEnRuta(
  dsl: string,
  ruta: string,
  ctx: ContextoValidacion,
  alcance: AlcanceSemantico = ALCANCE_OSITO
): void {
  const res = parsearSelector(dsl);
  if (!res.ok) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'SELECTOR_INVALIDO',
      ruta,
      mensaje: `Selector inválido "${dsl}" (pos ${res.posicion}): ${res.error}`,
    });
    return;
  }

  const refs = extraerReferenciasSelector(res.ast);
  for (const e of refs.etiquetas) {
    if (!ctx.etiquetasIds.has(e)) {
      ctx.diagnosticos.push({
        severidad: 'error',
        codigo: 'REFERENCIA_ETIQUETA_INEXISTENTE',
        ruta,
        mensaje: `El selector referencia la etiqueta inexistente "${e}".`,
      });
    }
  }
  for (const t of refs.tiposOsito) {
    if (!ctx.ositosIds.has(t)) {
      ctx.diagnosticos.push({
        severidad: 'error',
        codigo: 'REFERENCIA_OSITO_INEXISTENTE',
        ruta,
        mensaje: `El selector referencia el osito inexistente "${t}".`,
      });
    }
  }
  validarSemanticaSelectorAST(res.ast, ruta, ctx, alcance);
}

function validarExpresionEnRuta(
  dsl: string,
  ruta: string,
  ctx: ContextoValidacion,
  alcance: AlcanceSemantico = ALCANCE_OSITO
): void {
  const res = parsearExpresion(dsl);
  if (!res.ok) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'EXPRESION_INVALIDA',
      ruta,
      mensaje: `Expresión inválida "${dsl}" (pos ${res.posicion}): ${res.error}`,
    });
    return;
  }

  const refs = extraerReferenciasExpresion(res.ast);
  for (const e of refs.etiquetas) {
    if (!ctx.etiquetasIds.has(e)) {
      ctx.diagnosticos.push({
        severidad: 'error',
        codigo: 'REFERENCIA_ETIQUETA_INEXISTENTE',
        ruta,
        mensaje: `La expresión referencia la etiqueta inexistente "${e}".`,
      });
    }
  }
  for (const t of refs.tiposOsito) {
    if (!ctx.ositosIds.has(t)) {
      ctx.diagnosticos.push({
        severidad: 'error',
        codigo: 'REFERENCIA_OSITO_INEXISTENTE',
        ruta,
        mensaje: `La expresión referencia el osito inexistente "${t}".`,
      });
    }
  }
  validarSemanticaExpresionAST(res.ast, ruta, ctx, alcance);
}

function validarCantidadEnRuta(
  cantidad: number | string | undefined,
  ruta: string,
  ctx: ContextoValidacion,
  alcance: AlcanceSemantico = ALCANCE_OSITO
): void {
  if (typeof cantidad === 'number') {
    if (Number.isNaN(cantidad)) {
      ctx.diagnosticos.push({
        severidad: 'error',
        codigo: 'EFECTO_INCOMPLETO',
        ruta,
        mensaje: 'La cantidad numérica es NaN.',
      });
    }
    return;
  }
  if (typeof cantidad === 'string') {
    validarExpresionEnRuta(cantidad, ruta, ctx, alcance);
    return;
  }
  ctx.diagnosticos.push({
    severidad: 'error',
    codigo: 'EFECTO_INCOMPLETO',
    ruta,
    mensaje: 'Falta el campo numérico/expresión requerido.',
  });
}

function validarEfecto(
  efecto: Efecto,
  ruta: string,
  ctx: ContextoValidacion,
  alcance: AlcanceSemantico = ALCANCE_OSITO
): void {
  if (!efecto || typeof efecto !== 'object' || !EFECTOS_SET.has(efecto.tipo)) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'EFECTO_DESCONOCIDO',
      ruta,
      mensaje: `Efecto desconocido "${(efecto as { tipo?: string })?.tipo ?? 'undefined'}".`,
    });
    return;
  }

  switch (efecto.tipo) {
    case 'GENERAR':
    case 'GASTAR':
    case 'ROBAR':
      if (!efecto.recurso) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.recurso`,
          mensaje: `${efecto.tipo} requiere el campo "recurso".`,
        });
      }
      validarCantidadEnRuta(efecto.cantidad, `${ruta}.cantidad`, ctx, alcance);
      if (efecto.tipo === 'GASTAR' && efecto.escalado) {
        if (
          typeof efecto.escalado.factor !== 'number' ||
          efecto.escalado.factor <= 0
        ) {
          ctx.diagnosticos.push({
            severidad: 'error',
            codigo: 'CONFIG_FUERA_DE_RANGO',
            ruta: `${ruta}.escalado.factor`,
            mensaje: 'escalado.factor en GASTAR debe ser > 0.',
          });
        }
      }
      break;

    case 'DAÑAR':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      validarCantidadEnRuta(efecto.cantidad, `${ruta}.cantidad`, ctx, alcance);
      if (!efecto.origen) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.origen`,
          mensaje: 'DAÑAR requiere el campo "origen".',
        });
      }
      break;

    case 'CURAR':
    case 'AÑADIR_BLINDAJE':
    case 'QUITAR_BLINDAJE':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      validarCantidadEnRuta(efecto.cantidad, `${ruta}.cantidad`, ctx, alcance);
      break;

    case 'DESTRUIR':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      if (!CAUSAS_SET.has(efecto.causa)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.causa`,
          mensaje: `Causa de destrucción inválida "${efecto.causa}".`,
        });
      }
      break;

    case 'DESTRUIRSE':
      if (!CAUSAS_SET.has(efecto.causa)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.causa`,
          mensaje: `Causa de destrucción inválida "${efecto.causa}".`,
        });
      }
      break;

    case 'TRANSFORMAR':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      if (!efecto.en && !efecto.con) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta,
          mensaje: 'TRANSFORMAR requiere "en" o "con".',
        });
      }
      if (efecto.en && !ctx.ositosIds.has(efecto.en)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'REFERENCIA_OSITO_INEXISTENTE',
          ruta: `${ruta}.en`,
          mensaje: `TRANSFORMAR referencia el tipo inexistente "${efecto.en}".`,
        });
      }
      if (efecto.con && !ctx.ositosIds.has(efecto.con)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'REFERENCIA_OSITO_INEXISTENTE',
          ruta: `${ruta}.con`,
          mensaje: `TRANSFORMAR referencia el tipo inexistente "${efecto.con}".`,
        });
      }
      break;

    case 'CREAR':
      if (!ctx.ositosIds.has(efecto.tipo_osito)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'REFERENCIA_OSITO_INEXISTENTE',
          ruta: `${ruta}.tipo_osito`,
          mensaje: `CREAR referencia el tipo inexistente "${efecto.tipo_osito}".`,
        });
      }
      validarSelectorEnRuta(efecto.casilla, `${ruta}.casilla`, ctx, alcance);
      break;

    case 'AÑADIR_ETIQUETA':
    case 'QUITAR_ETIQUETA':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      if (!ctx.etiquetasIds.has(efecto.etiqueta)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'REFERENCIA_ETIQUETA_INEXISTENTE',
          ruta: `${ruta}.etiqueta`,
          mensaje: `${efecto.tipo} referencia la etiqueta inexistente "${efecto.etiqueta}".`,
        });
      }
      break;

    case 'AÑADIR_MODULO':
    case 'QUITAR_MODULO':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      if (!ctx.modulosIds.has(efecto.modulo)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'REFERENCIA_MODULO_INEXISTENTE',
          ruta: `${ruta}.modulo`,
          mensaje: `${efecto.tipo} referencia el módulo inexistente "${efecto.modulo}".`,
        });
      }
      break;

    case 'APLICAR_ESTADO':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      if (!efecto.estado || !efecto.duracion) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta,
          mensaje: 'APLICAR_ESTADO requiere "estado" y "duracion".',
        });
      }
      break;

    case 'CAMBIAR_CONTADOR':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      if (!efecto.nombre) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.nombre`,
          mensaje: 'CAMBIAR_CONTADOR requiere "nombre".',
        });
      }
      validarCantidadEnRuta(efecto.delta, `${ruta}.delta`, ctx, alcance);
      break;

    case 'MOVER':
      validarSelectorEnRuta(efecto.osito, `${ruta}.osito`, ctx, alcance);
      break;

    case 'INTERCAMBIAR':
      validarSelectorEnRuta(efecto.a, `${ruta}.a`, ctx, alcance);
      validarSelectorEnRuta(efecto.b, `${ruta}.b`, ctx, alcance);
      break;

    case 'MODIFICAR_ATRIBUTO':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      if (!ATRIBUTOS_MODIFICABLES_SET.has(efecto.atributo)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.atributo`,
          mensaje: `Atributo inválido "${efecto.atributo}" en MODIFICAR_ATRIBUTO.`,
        });
      }
      validarCantidadEnRuta(efecto.cantidad, `${ruta}.cantidad`, ctx, alcance);
      break;

    case 'DRENAR_ATRIBUTO':
      validarSelectorEnRuta(efecto.origen, `${ruta}.origen`, ctx, alcance);
      validarSelectorEnRuta(efecto.destino, `${ruta}.destino`, ctx, alcance);
      if (!ATRIBUTOS_DRENABLES_SET.has(efecto.atributo_origen)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.atributo_origen`,
          mensaje: `Atributo de origen inválido "${efecto.atributo_origen}" en DRENAR_ATRIBUTO.`,
        });
      }
      if (!ATRIBUTOS_DESTINO_DRENAJE_SET.has(efecto.atributo_destino)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.atributo_destino`,
          mensaje: `Atributo de destino inválido "${efecto.atributo_destino}" en DRENAR_ATRIBUTO.`,
        });
      }
      validarCantidadEnRuta(efecto.cantidad, `${ruta}.cantidad`, ctx, alcance);
      break;

    case 'DEVORAR':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      if (
        !Array.isArray(efecto.absorber) ||
        efecto.absorber.length === 0 ||
        efecto.absorber.some((a) => !ATRIBUTOS_DRENABLES_SET.has(a))
      ) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.absorber`,
          mensaje: 'DEVORAR requiere una lista no vacía de atributos válidos (vida, dano, blindaje).',
        });
      }
      if (efecto.causa && !CAUSAS_SET.has(efecto.causa)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.causa`,
          mensaje: `Causa de destrucción inválida "${efecto.causa}".`,
        });
      }
      break;

    case 'MODIFICAR_ESPIRITU':
      validarSelectorEnRuta(efecto.casilla, `${ruta}.casilla`, ctx, alcance);
      validarCantidadEnRuta(efecto.delta, `${ruta}.delta`, ctx, alcance);
      break;

    case 'ROBAR_COLOR':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      if (!COLORES_ROBO_SET.has(efecto.color)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.color`,
          mensaje: `Color inválido "${efecto.color}" en ROBAR_COLOR (use rojo, amarillo, azul o aleatorio).`,
        });
      }
      if (efecto.otorgar_a) {
        validarSelectorEnRuta(efecto.otorgar_a, `${ruta}.otorgar_a`, ctx, alcance);
      }
      break;

    case 'ALMACENAR':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      break;

    case 'DESPLEGAR_ALMACEN':
      validarSelectorEnRuta(efecto.osito, `${ruta}.osito`, ctx, alcance);
      validarSelectorEnRuta(efecto.casilla, `${ruta}.casilla`, ctx, alcance);
      break;

    case 'EMPUJAR':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      if (!DIRECCIONES_SET.has(efecto.dir)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.dir`,
          mensaje: `Dirección inválida "${efecto.dir}" en EMPUJAR (use arriba, abajo, izquierda o derecha).`,
        });
      }
      if (
        efecto.n !== undefined &&
        (!Number.isInteger(efecto.n) || efecto.n < 1)
      ) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'CONFIG_FUERA_DE_RANGO',
          ruta: `${ruta}.n`,
          mensaje: 'La distancia "n" de EMPUJAR debe ser un entero >= 1.',
        });
      }
      break;

    case 'REVELAR':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      break;

    case 'NUBLAR':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      if (efecto.cantidad !== undefined) {
        validarCantidadEnRuta(efecto.cantidad, `${ruta}.cantidad`, ctx, alcance);
      }
      break;

    case 'ABSORBER_NEBLINA':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      if (efecto.cantidad !== undefined) {
        validarCantidadEnRuta(efecto.cantidad, `${ruta}.cantidad`, ctx, alcance);
      }
      break;

    case 'DESPEJAR':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      if (efecto.fuente && !FUENTES_NEBLINA_SET.has(efecto.fuente)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'CONFIG_FUERA_DE_RANGO',
          ruta: `${ruta}.fuente`,
          mensaje: `Fuente de neblina desconocida "${efecto.fuente}".`,
        });
      }
      break;

    case 'IMPACTAR':
      validarSelectorEnRuta(efecto.casilla, `${ruta}.casilla`, ctx, alcance);
      if (efecto.dano !== undefined) {
        validarCantidadEnRuta(efecto.dano, `${ruta}.dano`, ctx, alcance);
      }
      break;

    case 'ATACAR':
      validarSelectorEnRuta(efecto.casilla, `${ruta}.casilla`, ctx, alcance);
      if (efecto.dano !== undefined) {
        validarCantidadEnRuta(efecto.dano, `${ruta}.dano`, ctx, alcance);
      }
      if (efecto.modo && !MODOS_ATAQUE_SET.has(efecto.modo)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.modo`,
          mensaje: `Modo de ataque inválido "${efecto.modo}" en ATACAR.`,
        });
      }
      if (
        efecto.max_casillas !== undefined &&
        (!Number.isInteger(efecto.max_casillas) ||
          efecto.max_casillas < 1 ||
          efecto.max_casillas > 9)
      ) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'CONFIG_FUERA_DE_RANGO',
          ruta: `${ruta}.max_casillas`,
          mensaje: 'max_casillas en ATACAR spray debe estar entre 1 y 9.',
        });
      }
      break;

    case 'LANZAR_OSITO':
      validarSelectorEnRuta(efecto.osito, `${ruta}.osito`, ctx, alcance);
      validarSelectorEnRuta(efecto.casilla, `${ruta}.casilla`, ctx, alcance);
      break;

    case 'CREAR_ILUSION':
      validarSelectorEnRuta(efecto.casilla, `${ruta}.casilla`, ctx, alcance);
      if (!ctx.ositosIds.has(efecto.osito_aparente)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'REFERENCIA_OSITO_INEXISTENTE',
          ruta: `${ruta}.osito_aparente`,
          mensaje: `CREAR_ILUSION referencia el tipo inexistente "${efecto.osito_aparente}".`,
        });
      }
      if (!efecto.duracion || efecto.duracion.cantidad < 1) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.duracion`,
          mensaje: 'CREAR_ILUSION requiere una duración válida (>= 1).',
        });
      }
      efecto.al_disiparse?.forEach((sub, idx) =>
        validarEfecto(sub, `${ruta}.al_disiparse[${idx}]`, ctx, alcance)
      );
      break;

    case 'CONDENAR_CASILLA':
      validarSelectorEnRuta(efecto.casilla, `${ruta}.casilla`, ctx, alcance);
      validarCantidadEnRuta(efecto.dano, `${ruta}.dano`, ctx, alcance);
      if (!MODOS_CONDENA_SET.has(efecto.modo_condena)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.modo_condena`,
          mensaje: `Modo de condena inválido "${efecto.modo_condena}".`,
        });
      }
      break;

    case 'ANULAR_IMPACTO':
      if (alcance.origen !== 'regla' || alcance.evento !== 'AL_IMPACTO_ADYACENTE') {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'CONTEXTO_ILEGAL',
          ruta,
          mensaje:
            'ANULAR_IMPACTO solo es legal dentro de una regla con evento AL_IMPACTO_ADYACENTE.',
        });
      }
      break;

    case 'REDIRIGIR_IMPACTO':
      validarSelectorEnRuta(efecto.casilla, `${ruta}.casilla`, ctx, alcance);
      break;

    case 'EXPLOTAR':
      validarSelectorEnRuta(efecto.casilla, `${ruta}.casilla`, ctx, alcance);
      if (!FORMAS_SET.has(efecto.forma)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'FORMA_DESCONOCIDA',
          ruta: `${ruta}.forma`,
          mensaje: `Forma desconocida "${efecto.forma}" en EXPLOTAR.`,
        });
      }
      validarCantidadEnRuta(efecto.radio, `${ruta}.radio`, ctx, alcance);
      validarCantidadEnRuta(efecto.dano, `${ruta}.dano`, ctx, alcance);
      break;

    case 'SECUENCIA': {
      let permite = alcance.permiteConsumido;
      let permiteCreado = Boolean(alcance.permiteCreado);
      let permiteElegido = Boolean(alcance.permiteElegido);
      efecto.efectos.forEach((e, i) => {
        validarEfecto(e, `${ruta}.efectos[${i}]`, ctx, {
          ...alcance,
          permiteConsumido: permite,
          permiteCreado,
          permiteElegido,
        });
        if (e.tipo === 'DEVORAR' || e.tipo === 'DESTRUIRSE') permite = true;
        if (
          e.tipo === 'CREAR' ||
          e.tipo === 'CREAR_ILUSION' ||
          e.tipo === 'DESPLEGAR_ALMACEN'
        ) {
          permiteCreado = true;
        }
        if (e.tipo === 'ELEGIR') permiteElegido = true;
      });
      break;
    }

    case 'SI':
      validarExpresionEnRuta(efecto.condicion, `${ruta}.condicion`, ctx, alcance);
      efecto.entonces.forEach((e, i) =>
        validarEfecto(e, `${ruta}.entonces[${i}]`, ctx, alcance)
      );
      efecto.sino?.forEach((e, i) =>
        validarEfecto(e, `${ruta}.sino[${i}]`, ctx, alcance)
      );
      break;

    case 'PARA_CADA':
      validarSelectorEnRuta(efecto.objetivo, `${ruta}.objetivo`, ctx, alcance);
      efecto.efectos.forEach((e, i) =>
        validarEfecto(e, `${ruta}.efectos[${i}]`, ctx, {
          ...alcance,
          permiteIterado: true,
          variableIterado: efecto.variable || '$it',
        })
      );
      break;

    case 'REPETIR':
      validarCantidadEnRuta(efecto.veces, `${ruta}.veces`, ctx, alcance);
      efecto.efectos.forEach((e, i) =>
        validarEfecto(e, `${ruta}.efectos[${i}]`, ctx, alcance)
      );
      break;

    case 'ELEGIR':
      efecto.opciones.forEach((op, oi) =>
        op.efectos.forEach((e, ei) =>
          validarEfecto(
            e,
            `${ruta}.opciones[${oi}].efectos[${ei}]`,
            ctx,
            { ...alcance, permiteElegido: true }
          )
        )
      );
      break;

    case 'ACCION_EXTRA':
      validarCantidadEnRuta(efecto.cantidad, `${ruta}.cantidad`, ctx, alcance);
      break;

    case 'GASTAR_ACCIONES':
      if (efecto.cantidad !== 'todas') {
        validarCantidadEnRuta(efecto.cantidad, `${ruta}.cantidad`, ctx, alcance);
      }
      break;

    case 'SALTAR_TURNO':
      if (!AMBITOS_JUGADOR_SET.has(efecto.jugador)) {
        ctx.diagnosticos.push({
          severidad: 'error',
          codigo: 'EFECTO_INCOMPLETO',
          ruta: `${ruta}.jugador`,
          mensaje: `Jugador inválido "${efecto.jugador}" en SALTAR_TURNO (use propio, rival o dueno).`,
        });
      }
      break;
  }
}

function contieneEfecto(efectos: Efecto[], tipos: Set<string>): boolean {
  for (const e of efectos) {
    if (tipos.has(e.tipo)) return true;
    if (e.tipo === 'SECUENCIA' && contieneEfecto(e.efectos, tipos)) return true;
    if (
      e.tipo === 'SI' &&
      (contieneEfecto(e.entonces, tipos) ||
        (e.sino ? contieneEfecto(e.sino, tipos) : false))
    ) {
      return true;
    }
    if (e.tipo === 'PARA_CADA' && contieneEfecto(e.efectos, tipos)) return true;
    if (e.tipo === 'REPETIR' && contieneEfecto(e.efectos, tipos)) return true;
    if (
      e.tipo === 'ELEGIR' &&
      e.opciones.some((o) => contieneEfecto(o.efectos, tipos))
    ) {
      return true;
    }
    if (
      e.tipo === 'CREAR_ILUSION' &&
      e.al_disiparse &&
      contieneEfecto(e.al_disiparse, tipos)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Valida una regla reactiva (6.1 + 11.4), incluyendo la detección de bucles sin `limite`.
 */
function validarReglaInterna(
  regla: Regla | ReglaGlobal,
  ruta: string,
  ctx: ContextoValidacion,
  config?: ConfiguracionMotor
): void {
  if (!EVENTOS_SET.has(regla.evento)) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'EVENTO_DESCONOCIDO',
      ruta: `${ruta}.evento`,
      mensaje: `Evento desconocido "${regla.evento}".`,
    });
  }

  if (regla.sujeto && !SUJETOS_SET.has(regla.sujeto)) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'SUJETO_INVALIDO',
      ruta: `${ruta}.sujeto`,
      mensaje: `Sujeto inválido "${regla.sujeto}".`,
    });
  }

  if ('zona' in regla && regla.zona && !ZONAS_SET.has(regla.zona)) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'SUJETO_INVALIDO',
      ruta: `${ruta}.zona`,
      mensaje: `Zona de escucha inválida "${regla.zona}".`,
    });
  }

  if (regla.visibilidad && !VISIBILIDADES_SET.has(regla.visibilidad)) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'VISIBILIDAD_INVALIDA',
      ruta: `${ruta}.visibilidad`,
      mensaje: `Visibilidad inválida "${regla.visibilidad}".`,
    });
  }

  const alcanceBase: AlcanceSemantico = {
    origen: 'regla',
    evento: regla.evento,
    permiteConsumido: false,
  };

  if (regla.condicion) {
    validarExpresionEnRuta(regla.condicion, `${ruta}.condicion`, ctx, alcanceBase);
  }

  let permiteConsumido = false;
  let permiteCreado = false;
  let permiteElegido = false;
  if ('costes' in regla && regla.costes) {
    regla.costes.forEach((c, i) => {
      validarEfecto(c, `${ruta}.costes[${i}]`, ctx, {
        ...alcanceBase,
        permiteConsumido,
        permiteCreado,
        permiteElegido,
      });
      if (c.tipo === 'DEVORAR' || c.tipo === 'DESTRUIRSE') {
        permiteConsumido = true;
      }
    });
  }

  if ('fuentes' in regla && regla.fuentes) {
    regla.fuentes.forEach((f, i) =>
      validarExpresionEnRuta(f, `${ruta}.fuentes[${i}]`, ctx, alcanceBase)
    );
  }

  if ('forma' in regla && regla.forma) {
    if (!FORMAS_SET.has(regla.forma.tipo)) {
      ctx.diagnosticos.push({
        severidad: 'error',
        codigo: 'FORMA_DESCONOCIDA',
        ruta: `${ruta}.forma.tipo`,
        mensaje: `Forma desconocida "${regla.forma.tipo}".`,
      });
    }
    validarCantidadEnRuta(regla.forma.radio, `${ruta}.forma.radio`, ctx, alcanceBase);
  }

  regla.efectos.forEach((e, i) => {
    validarEfecto(e, `${ruta}.efectos[${i}]`, ctx, {
      ...alcanceBase,
      permiteConsumido,
      permiteCreado,
      permiteElegido,
    });
    if (e.tipo === 'DEVORAR' || e.tipo === 'DESTRUIRSE') {
      permiteConsumido = true;
    }
    if (
      e.tipo === 'CREAR' ||
      e.tipo === 'CREAR_ILUSION' ||
      e.tipo === 'DESPLEGAR_ALMACEN'
    ) {
      permiteCreado = true;
    }
    if (e.tipo === 'ELEGIR') {
      permiteElegido = true;
    }
  });

  // Detección de bucles posibles sin límite (11.4):
  // 1) AL_COLOCAR -> TRANSFORMAR cuando transformacion.dispara_al_colocar = true
  // 2) AL_COLOCAR -> CREAR
  // 3) AL_SER_ATACADO / AL_SER_IMPACTADO / AL_IMPACTO_ADYACENTE -> IMPACTAR / ATACAR sin `limite`
  const tieneLimite = Boolean(regla.limite && regla.limite.max >= 1);
  if (!tieneLimite) {
    if (
      regla.evento === 'AL_COLOCAR' &&
      ((config?.transformacion.dispara_al_colocar &&
        contieneEfecto(regla.efectos, new Set(['TRANSFORMAR']))) ||
        contieneEfecto(regla.efectos, new Set(['CREAR'])))
    ) {
      ctx.diagnosticos.push({
        severidad: 'error',
        codigo: 'BUCLE_SIN_LIMITE',
        ruta,
        mensaje: `Posible bucle infinito: ${regla.evento} dispara TRANSFORMAR/CREAR sin "limite".`,
      });
    }

    if (
      (regla.evento === 'AL_SER_ATACADO' ||
        regla.evento === 'AL_SER_IMPACTADO' ||
        regla.evento === 'AL_IMPACTO_ADYACENTE') &&
      contieneEfecto(regla.efectos, new Set(['IMPACTAR', 'ATACAR']))
    ) {
      ctx.diagnosticos.push({
        severidad: 'error',
        codigo: 'BUCLE_SIN_LIMITE',
        ruta,
        mensaje: `Posible bucle infinito: ${regla.evento} ejecuta IMPACTAR/ATACAR sin "limite".`,
      });
    }
  }
}

function validarAccionInterna(
  accion: AccionActiva,
  ruta: string,
  ctx: ContextoValidacion
): void {
  const alcanceAccion: AlcanceSemantico = {
    origen: 'accion',
    permiteConsumido: false,
  };
  if (!accion.id) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'EFECTO_INCOMPLETO',
      ruta: `${ruta}.id`,
      mensaje: 'Toda acción activa requiere un "id".',
    });
  }
  validarSelectorEnRuta(accion.objetivo, `${ruta}.objetivo`, ctx, alcanceAccion);
  if (accion.condicion) {
    validarExpresionEnRuta(accion.condicion, `${ruta}.condicion`, ctx, alcanceAccion);
  }
  if (accion.visibilidad && !VISIBILIDADES_SET.has(accion.visibilidad)) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'VISIBILIDAD_INVALIDA',
      ruta: `${ruta}.visibilidad`,
      mensaje: `Visibilidad inválida "${accion.visibilidad}".`,
    });
  }
  let permiteConsumido = false;
  accion.costes?.forEach((c, i) => {
    validarEfecto(c, `${ruta}.costes[${i}]`, ctx, {
      ...alcanceAccion,
      permiteConsumido,
    });
    if (c.tipo === 'DEVORAR' || c.tipo === 'DESTRUIRSE') {
      permiteConsumido = true;
    }
  });
  accion.efectos.forEach((e, i) => {
    validarEfecto(e, `${ruta}.efectos[${i}]`, ctx, {
      ...alcanceAccion,
      permiteConsumido,
    });
    if (e.tipo === 'DEVORAR' || e.tipo === 'DESTRUIRSE') {
      permiteConsumido = true;
    }
  });
}

function validarModificadorInterno(
  mod: ModificadorResolucion,
  ruta: string,
  ctx: ContextoValidacion
): void {
  const alcanceMod: AlcanceSemantico = {
    origen: 'modificador',
    permiteConsumido: false,
  };
  if (!HOOKS_SET.has(mod.hook)) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'HOOK_DESCONOCIDO',
      ruta: `${ruta}.hook`,
      mensaje: `Hook de modificador desconocido "${mod.hook}".`,
    });
  }
  if (mod.condicion) {
    validarExpresionEnRuta(mod.condicion, `${ruta}.condicion`, ctx, alcanceMod);
  }
  const modRes = validarSintaxisModifica(mod.modifica);
  if (!modRes.ok) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'MODIFICADOR_INVALIDO',
      ruta: `${ruta}.modifica`,
      mensaje: modRes.error,
    });
  }
}

function validarAuraInterna(
  aura: ReglaAura,
  ruta: string,
  ctx: ContextoValidacion
): void {
  if (!aura.id) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'EFECTO_INCOMPLETO',
      ruta: `${ruta}.id`,
      mensaje: 'Toda aura continua requiere un "id".',
    });
  }
  validarSelectorEnRuta(aura.objetivo, `${ruta}.objetivo`, ctx, ALCANCE_OSITO);
  if (!ATRIBUTOS_MODIFICABLES_SET.has(aura.atributo)) {
    ctx.diagnosticos.push({
      severidad: 'error',
      codigo: 'EFECTO_INCOMPLETO',
      ruta: `${ruta}.atributo`,
      mensaje: `Atributo inválido "${aura.atributo}" en aura continua (use vida, vida_max, blindaje o dano).`,
    });
  }
  validarCantidadEnRuta(aura.cantidad, `${ruta}.cantidad`, ctx, ALCANCE_OSITO);
  if (aura.condicion) {
    validarExpresionEnRuta(aura.condicion, `${ruta}.condicion`, ctx, ALCANCE_OSITO);
  }
}

/**
 * Validación integral de paquete de datos + configuración al cargar la partida (11.4).
 */
export function validarPaquete(
  paquete: PaqueteDatos,
  config?: ConfiguracionMotor
): ResultadoValidacion {
  const diagnosticos: DiagnosticoValidacion[] = [];

  if (paquete.esquema !== ESQUEMA_MAYOR_SOPORTADO) {
    diagnosticos.push({
      severidad: 'error',
      codigo: 'ESQUEMA_INCOMPATIBLE',
      ruta: 'esquema',
      mensaje: `El esquema declarado (${paquete.esquema}) no coincide con la versión mayor soportada (${ESQUEMA_MAYOR_SOPORTADO}).`,
    });
  }

  const ositosIds = new Set(paquete.ositos.map((o) => o.id));
  const modulosIds = new Set((paquete.modulos ?? []).map((m) => m.id));
  const etiquetasIds = new Set([
    ...Object.keys(paquete.etiquetas ?? {}),
    'rojo',
    'amarillo',
    'azul',
    'inflamable',
  ]);

  const ctx: ContextoValidacion = {
    ositosIds,
    modulosIds,
    etiquetasIds,
    diagnosticos,
  };

  // Validar composiciones únicas y Rey (5.6 / 11.4)
  const composicionesVistas = new Map<string, string>();
  let cantidadReyes = 0;

  for (const osito of paquete.ositos) {
    const rutaOsito = `ositos.${osito.id}`;

    if (osito.rey) {
      cantidadReyes++;
    } else if (!osito.composicion) {
      diagnosticos.push({
        severidad: 'error',
        codigo: 'COMPOSICION_INVALIDA',
        ruta: `${rutaOsito}.composicion`,
        mensaje: `El osito "${osito.id}" debe declarar composicion [R, A, B] al no tener rey: true.`,
      });
    } else {
      const [r, a, b] = osito.composicion;
      const validNums =
        Number.isInteger(r) &&
        Number.isInteger(a) &&
        Number.isInteger(b) &&
        r >= 0 &&
        a >= 0 &&
        b >= 0 &&
        r + a + b > 0;
      if (!validNums) {
        diagnosticos.push({
          severidad: 'error',
          codigo: 'COMPOSICION_INVALIDA',
          ruta: `${rutaOsito}.composicion`,
          mensaje: `Composición inválida en "${osito.id}": debe ser [R, A, B] enteros >= 0 no todos 0.`,
        });
      } else {
        const key = claveComposicion(osito.composicion);
        const previa = composicionesVistas.get(key);
        if (previa) {
          diagnosticos.push({
            severidad: 'error',
            codigo: 'COMPOSICION_DUPLICADA',
            ruta: `${rutaOsito}.composicion`,
            mensaje: `Composición ${key} duplicada entre "${previa}" y "${osito.id}".`,
          });
        } else {
          composicionesVistas.set(key, osito.id);
        }
      }
    }

    if (osito.extiende && !ositosIds.has(osito.extiende)) {
      diagnosticos.push({
        severidad: 'error',
        codigo: 'REFERENCIA_OSITO_INEXISTENTE',
        ruta: `${rutaOsito}.extiende`,
        mensaje: `"${osito.id}" extiende a un osito inexistente "${osito.extiende}".`,
      });
    }

    for (const modId of osito.usa ?? []) {
      if (!modulosIds.has(modId)) {
        diagnosticos.push({
          severidad: 'error',
          codigo: 'REFERENCIA_MODULO_INEXISTENTE',
          ruta: `${rutaOsito}.usa`,
          mensaje: `"${osito.id}" usa el módulo inexistente "${modId}".`,
        });
      }
    }

    for (const etiq of osito.etiquetas ?? []) {
      if (!etiquetasIds.has(etiq)) {
        diagnosticos.push({
          severidad: 'error',
          codigo: 'REFERENCIA_ETIQUETA_INEXISTENTE',
          ruta: `${rutaOsito}.etiquetas`,
          mensaje: `"${osito.id}" declara la etiqueta inexistente "${etiq}".`,
        });
      }
    }

    if (osito.dano !== undefined) {
      validarCantidadEnRuta(osito.dano, `${rutaOsito}.dano`, ctx);
    }

    osito.reglas?.forEach((r, idx) =>
      validarReglaInterna(r, `${rutaOsito}.reglas[${idx}]`, ctx, config)
    );
    osito.acciones?.forEach((a, idx) =>
      validarAccionInterna(a, `${rutaOsito}.acciones[${idx}]`, ctx)
    );
    osito.modificadores?.forEach((m, idx) =>
      validarModificadorInterno(m, `${rutaOsito}.modificadores[${idx}]`, ctx)
    );
    osito.auras?.forEach((au, idx) =>
      validarAuraInterna(au, `${rutaOsito}.auras[${idx}]`, ctx)
    );
  }

  if (config?.rey.activo && cantidadReyes !== 1) {
    diagnosticos.push({
      severidad: 'error',
      codigo: 'REY_INVALIDO',
      ruta: 'ositos',
      mensaje: `Con rey.activo = true debe haber exactamente 1 tipo con rey: true (encontrados: ${cantidadReyes}).`,
    });
  }

  for (const mod of paquete.modulos ?? []) {
    mod.reglas.forEach((r, idx) =>
      validarReglaInterna(r, `modulos.${mod.id}.reglas[${idx}]`, ctx, config)
    );
    mod.modificadores?.forEach((m, idx) =>
      validarModificadorInterno(
        m,
        `modulos.${mod.id}.modificadores[${idx}]`,
        ctx
      )
    );
  }

  for (const [nombreEtiq, def] of Object.entries(paquete.etiquetas ?? {})) {
    for (const imp of def.implica ?? []) {
      if (!etiquetasIds.has(imp)) {
        diagnosticos.push({
          severidad: 'error',
          codigo: 'REFERENCIA_ETIQUETA_INEXISTENTE',
          ruta: `etiquetas.${nombreEtiq}.implica`,
          mensaje: `La etiqueta "${nombreEtiq}" implica una etiqueta inexistente "${imp}".`,
        });
      }
    }
  }

  paquete.modificadores?.forEach((m, idx) =>
    validarModificadorInterno(m, `modificadores[${idx}]`, ctx)
  );

  paquete.reglas_globales?.forEach((rg, idx) =>
    validarReglaInterna(rg, `reglas_globales[${idx}]`, ctx, config)
  );

  const recetasDerivadas = derivarRecetas(paquete.ositos, diagnosticos);

  if (config) {
    diagnosticos.push(...validarConfiguracion(config, paquete));
  }

  return {
    valido: diagnosticos.length === 0,
    diagnosticos,
    recetasDerivadas,
  };
}
