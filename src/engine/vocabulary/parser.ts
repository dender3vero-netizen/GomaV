import {
  ATRIBUTOS_FILTRO_SELECTOR,
  FORMAS_AREA,
  SELECTORES_FUNCION,
  SELECTORES_IDENTIFICADOR,
  type AmbitoJugador,
  type AtributoFiltroSelector,
  type AtributoModificable,
  type DireccionOrdenSelector,
  type ExpresionAST,
  type FormaArea,
  type OperadorAritmetico,
  type OperadorComparacion,
  type PropiedadOsito,
  type SelectorAST,
  type SelectorIdentificador,
} from './types';

export type ResultadoParse<T> =
  | { ok: true; ast: T }
  | { ok: false; error: string; posicion: number };

interface Token {
  tipo:
    | 'ident'
    | 'numero'
    | 'cadena'
    | 'op'
    | 'lparen'
    | 'rparen'
    | 'coma'
    | 'punto'
    | 'eof';
  valor: string;
  pos: number;
}

const AMBITOS_VALIDOS = new Set<string>(['propio', 'rival', 'dueno']);
const FORMAS_SET = new Set<string>(FORMAS_AREA);
const SELECTORES_IDENT_SET = new Set<string>(SELECTORES_IDENTIFICADOR);
const SELECTORES_FN_SET = new Set<string>(SELECTORES_FUNCION);
const ATRIBUTOS_FILTRO_SET = new Set<string>(ATRIBUTOS_FILTRO_SELECTOR);
const OPERADORES_FILTRO_SET = new Set<string>(['<', '<=', '==', '!=', '>=', '>']);

const PROPIEDADES_OSITO = new Set<PropiedadOsito>([
  'vida',
  'vida_max',
  'blindaje',
  'dano',
  'espiritu',
  'tipo',
  'dueno',
  'es_rey',
  'es_ilusion',
  'compras_accion',
]);

const METODOS_OSITO = new Set(['tiene', 'contador', 'compras', 'estado']);
const ATRIBUTOS_UMBRAL_SET = new Set<AtributoModificable>([
  'vida',
  'vida_max',
  'blindaje',
  'dano',
]);

const FUNCIONES_ARITMETICAS_BINARIAS = new Set<OperadorAritmetico>([
  'suma',
  'resta',
  'producto',
  'division',
  'division_entera',
  'modulo',
  'min',
  'max',
  'potencia',
]);

const ALIAS_FUNCIONES_ARITMETICAS: Record<string, OperadorAritmetico> = {
  div: 'division_entera',
  mod: 'modulo',
  piso: 'piso',
  techo: 'techo',
};

const FUNCIONES_ARITMETICAS_UNARIAS = new Set<OperadorAritmetico>([
  'piso',
  'techo',
]);

function tokenizar(input: string): ResultadoParse<Token[]> {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ tipo: 'lparen', valor: '(', pos: i });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ tipo: 'rparen', valor: ')', pos: i });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ tipo: 'coma', valor: ',', pos: i });
      i++;
      continue;
    }
    if (ch === '.') {
      tokens.push({ tipo: 'punto', valor: '.', pos: i });
      i++;
      continue;
    }
    if (ch === '\'' || ch === '"') {
      const quote = ch;
      const start = i;
      i++;
      let val = '';
      while (i < input.length && input[i] !== quote) {
        if (input[i] === '\\' && i + 1 < input.length) {
          i++;
        }
        val += input[i];
        i++;
      }
      if (i >= input.length) {
        return {
          ok: false,
          error: 'Cadena sin cerrar en expresión/selector.',
          posicion: start,
        };
      }
      i++;
      tokens.push({ tipo: 'cadena', valor: val, pos: start });
      continue;
    }

    const twoChar = input.slice(i, i + 2);
    if (
      twoChar === '==' ||
      twoChar === '!=' ||
      twoChar === '<=' ||
      twoChar === '>=' ||
      twoChar === '//'
    ) {
      tokens.push({ tipo: 'op', valor: twoChar, pos: i });
      i += 2;
      continue;
    }
    if (
      ch === '<' ||
      ch === '>' ||
      ch === '+' ||
      ch === '-' ||
      ch === '*' ||
      ch === '/' ||
      ch === '%'
    ) {
      tokens.push({ tipo: 'op', valor: ch, pos: i });
      i++;
      continue;
    }

    if (/[0-9]/.test(ch)) {
      const start = i;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.' && input[i - 1] === '.') break;
        i++;
      }
      const raw = input.slice(start, i);
      if (Number.isNaN(Number(raw))) {
        return {
          ok: false,
          error: `Número inválido "${raw}".`,
          posicion: start,
        };
      }
      tokens.push({ tipo: 'numero', valor: raw, pos: start });
      continue;
    }

    if (/[$A-Za-z_ÁÉÍÓÚáéíóúÑñ]/.test(ch)) {
      const start = i;
      while (
        i < input.length &&
        /[$A-Za-z0-9_ÁÉÍÓÚáéíóúÑñ]/.test(input[i])
      ) {
        i++;
      }
      const ident = input.slice(start, i);
      tokens.push({ tipo: 'ident', valor: ident, pos: start });
      continue;
    }

    return {
      ok: false,
      error: `Carácter inesperado "${ch}".`,
      posicion: i,
    };
  }

  tokens.push({ tipo: 'eof', valor: '', pos: input.length });
  return { ok: true, ast: tokens };
}

class CursorTokens {
  public index = 0;
  constructor(private readonly tokens: Token[]) {}

  peek(offset = 0): Token {
    return (
      this.tokens[this.index + offset] ??
      this.tokens[this.tokens.length - 1]
    );
  }

  consume(): Token {
    const t = this.peek();
    this.index++;
    return t;
  }

  expect(tipo: Token['tipo'], mensaje: string): Token {
    const t = this.peek();
    if (t.tipo !== tipo) {
      throw new ParseError(mensaje, t.pos);
    }
    this.index++;
    return t;
  }
}

class ParseError extends Error {
  constructor(
    message: string,
    public readonly posicion: number
  ) {
    super(message);
  }
}

// ---------------------------------------------------------------------------
// Parser de Selectores (6.3 y 6.7)
// ---------------------------------------------------------------------------

function parseNombreSimple(cursor: CursorTokens, contexto: string): string {
  const t = cursor.peek();
  if (t.tipo === 'cadena' || t.tipo === 'ident') {
    cursor.consume();
    return t.valor;
  }
  throw new ParseError(`Se esperaba un identificador o cadena para ${contexto}.`, t.pos);
}

function parseNumeroEntero(cursor: CursorTokens, contexto: string): number {
  const t = cursor.peek();
  if (t.tipo !== 'numero') {
    throw new ParseError(`Se esperaba un número para ${contexto}.`, t.pos);
  }
  cursor.consume();
  const n = Number(t.valor);
  if (!Number.isInteger(n) || n < 0) {
    throw new ParseError(`${contexto} debe ser un entero >= 0.`, t.pos);
  }
  return n;
}

function parseBooleanoOIncluir(cursor: CursorTokens): boolean {
  const t = cursor.peek();
  if (t.tipo === 'ident' || t.tipo === 'cadena') {
    cursor.consume();
    if (t.valor === 'true' || t.valor === 'incluir') return true;
    if (t.valor === 'false' || t.valor === 'excluir') return false;
  }
  throw new ParseError(
    'El parámetro centro de area() debe ser true/false o incluir/excluir.',
    t.pos
  );
}

function parseSelectorDesdeCursor(cursor: CursorTokens): SelectorAST {
  const t = cursor.peek();
  if (t.tipo !== 'ident') {
    throw new ParseError(
      `Se esperaba un selector válido, se encontró "${t.valor || 'fin de entrada'}".`,
      t.pos
    );
  }

  cursor.consume();
  const nombre = t.valor;

  // Llamada a función selectora: nombre(...)
  if (cursor.peek().tipo === 'lparen') {
    if (!SELECTORES_FN_SET.has(nombre)) {
      throw new ParseError(`Selector desconocido "${nombre}".`, t.pos);
    }
    cursor.consume(); // '('

    let nodo: SelectorAST;

    switch (nombre) {
      case 'tablero': {
        const jugador = parseNombreSimple(cursor, 'tablero(jugador)');
        if (!AMBITOS_VALIDOS.has(jugador)) {
          throw new ParseError(
            `Jugador de tablero inválido "${jugador}" (use propio, rival o dueno).`,
            t.pos
          );
        }
        nodo = { tipo: 'tablero', jugador: jugador as AmbitoJugador };
        break;
      }

      case 'almacen': {
        const jugador = parseNombreSimple(cursor, 'almacen(jugador)');
        if (!AMBITOS_VALIDOS.has(jugador)) {
          throw new ParseError(
            `Jugador de almacén inválido "${jugador}" (use propio, rival o dueno).`,
            t.pos
          );
        }
        nodo = { tipo: 'almacen', jugador: jugador as AmbitoJugador };
        break;
      }

      case 'adyacentes': {
        const objetivo = parseSelectorDesdeCursor(cursor);
        nodo = { tipo: 'adyacentes', objetivo };
        break;
      }

      case 'diagonales': {
        const objetivo = parseSelectorDesdeCursor(cursor);
        nodo = { tipo: 'diagonales', objetivo };
        break;
      }

      case 'espejo': {
        const objetivo = parseSelectorDesdeCursor(cursor);
        nodo = { tipo: 'espejo', objetivo };
        break;
      }

      case 'borde': {
        const conjunto = parseSelectorDesdeCursor(cursor);
        nodo = { tipo: 'borde', conjunto };
        break;
      }

      case 'area': {
        const origen = parseSelectorDesdeCursor(cursor);
        cursor.expect('coma', 'Se esperaba coma tras el origen en area().');
        const formaRaw = parseNombreSimple(cursor, 'forma de area()');
        if (!FORMAS_SET.has(formaRaw)) {
          throw new ParseError(`Forma de área desconocida "${formaRaw}".`, t.pos);
        }
        cursor.expect('coma', 'Se esperaba coma tras la forma en area().');
        const radio = parseNumeroEntero(cursor, 'radio de area()');
        let centro = false;
        if (cursor.peek().tipo === 'coma') {
          cursor.consume();
          centro = parseBooleanoOIncluir(cursor);
        }
        nodo = {
          tipo: 'area',
          origen,
          forma: formaRaw as FormaArea,
          radio,
          centro,
        };
        break;
      }

      case 'spray': {
        const origen = parseSelectorDesdeCursor(cursor);
        cursor.expect('coma', 'Se esperaba coma tras el origen en spray().');
        const cantidad = parseOr(cursor);
        nodo = { tipo: 'spray', origen, cantidad };
        break;
      }

      case 'ocupadas': {
        const conjunto = parseSelectorDesdeCursor(cursor);
        nodo = { tipo: 'ocupadas', conjunto };
        break;
      }

      case 'vacias': {
        const conjunto = parseSelectorDesdeCursor(cursor);
        nodo = { tipo: 'vacias', conjunto };
        break;
      }

      case 'despejadas': {
        const conjunto = parseSelectorDesdeCursor(cursor);
        nodo = { tipo: 'despejadas', conjunto };
        break;
      }

      case 'nubladas': {
        const conjunto = parseSelectorDesdeCursor(cursor);
        nodo = { tipo: 'nubladas', conjunto };
        break;
      }

      case 'con_etiqueta': {
        const conjunto = parseSelectorDesdeCursor(cursor);
        cursor.expect('coma', 'Se esperaba coma tras el conjunto en con_etiqueta().');
        const etiqueta = parseNombreSimple(cursor, 'etiqueta en con_etiqueta()');
        nodo = { tipo: 'con_etiqueta', conjunto, etiqueta };
        break;
      }

      case 'de_tipo': {
        const conjunto = parseSelectorDesdeCursor(cursor);
        cursor.expect('coma', 'Se esperaba coma tras el conjunto en de_tipo().');
        const tipoOsito = parseNombreSimple(cursor, 'tipo en de_tipo()');
        nodo = { tipo: 'de_tipo', conjunto, tipoOsito };
        break;
      }

      case 'filtrar': {
        const conjunto = parseSelectorDesdeCursor(cursor);
        cursor.expect('coma', 'Se esperaba coma tras el conjunto en filtrar().');
        const attrTok = cursor.peek();
        const atributo = parseNombreSimple(cursor, 'atributo numérico en filtrar()');
        if (!ATRIBUTOS_FILTRO_SET.has(atributo)) {
          throw new ParseError(
            `Atributo inválido "${atributo}" en filtrar() (use vida, vida_max, blindaje, dano o espiritu).`,
            attrTok.pos
          );
        }
        cursor.expect('coma', 'Se esperaba coma tras el atributo en filtrar().');
        const opTok = cursor.peek();
        let cmpRaw = '';
        if (opTok.tipo === 'op' || opTok.tipo === 'cadena') {
          cursor.consume();
          cmpRaw = opTok.valor;
        } else {
          throw new ParseError(
            'Se esperaba operador de comparación (<, <=, ==, !=, >=, >) en filtrar().',
            opTok.pos
          );
        }
        if (!OPERADORES_FILTRO_SET.has(cmpRaw)) {
          throw new ParseError(
            `Operador de comparación inválido "${cmpRaw}" en filtrar().`,
            opTok.pos
          );
        }
        cursor.expect('coma', 'Se esperaba coma tras el operador en filtrar().');
        const valor = parseOr(cursor);
        nodo = {
          tipo: 'filtrar',
          conjunto,
          atributo: atributo as AtributoFiltroSelector,
          comparacion: cmpRaw as Exclude<OperadorComparacion, 'en'>,
          valor,
        };
        break;
      }

      case 'minimo_por':
      case 'maximo_por': {
        const conjunto = parseSelectorDesdeCursor(cursor);
        cursor.expect('coma', `Se esperaba coma tras el conjunto en ${nombre}().`);
        const attrTok = cursor.peek();
        const atributo = parseNombreSimple(cursor, `atributo en ${nombre}()`);
        if (!ATRIBUTOS_FILTRO_SET.has(atributo)) {
          throw new ParseError(
            `Atributo inválido "${atributo}" en ${nombre}() (use vida, vida_max, blindaje, dano o espiritu).`,
            attrTok.pos
          );
        }
        let cantidad: ExpresionAST | undefined;
        if (cursor.peek().tipo === 'coma') {
          cursor.consume();
          cantidad = parseOr(cursor);
          if (
            cantidad.tipo === 'literal' &&
            typeof cantidad.valor === 'number' &&
            cantidad.valor < 1
          ) {
            throw new ParseError(`La cantidad en ${nombre}() debe ser >= 1.`, t.pos);
          }
        }
        nodo = {
          tipo: nombre,
          conjunto,
          atributo: atributo as AtributoFiltroSelector,
          ...(cantidad ? { cantidad } : {}),
        };
        break;
      }

      case 'ordenar_por': {
        const conjunto = parseSelectorDesdeCursor(cursor);
        cursor.expect('coma', 'Se esperaba coma tras el conjunto en ordenar_por().');
        const attrTok = cursor.peek();
        const atributo = parseNombreSimple(cursor, 'atributo en ordenar_por()');
        if (!ATRIBUTOS_FILTRO_SET.has(atributo)) {
          throw new ParseError(
            `Atributo inválido "${atributo}" en ordenar_por() (use vida, vida_max, blindaje, dano o espiritu).`,
            attrTok.pos
          );
        }
        let direccion: DireccionOrdenSelector = 'desc';
        let cantidad: ExpresionAST | undefined;
        if (cursor.peek().tipo === 'coma') {
          cursor.consume();
          const dirTok = cursor.peek();
          const dirRaw = parseNombreSimple(cursor, 'dirección (asc/desc) en ordenar_por()');
          if (dirRaw !== 'asc' && dirRaw !== 'desc') {
            throw new ParseError(
              `Dirección inválida "${dirRaw}" en ordenar_por() (use asc o desc).`,
              dirTok.pos
            );
          }
          direccion = dirRaw;
          if (cursor.peek().tipo === 'coma') {
            cursor.consume();
            cantidad = parseOr(cursor);
            if (
              cantidad.tipo === 'literal' &&
              typeof cantidad.valor === 'number' &&
              cantidad.valor < 1
            ) {
              throw new ParseError('La cantidad en ordenar_por() debe ser >= 1.', t.pos);
            }
          }
        }
        nodo = {
          tipo: 'ordenar_por',
          conjunto,
          atributo: atributo as AtributoFiltroSelector,
          direccion,
          ...(cantidad ? { cantidad } : {}),
        };
        break;
      }

      case 'elegido': {
        const quien = parseNombreSimple(cursor, 'decisor en elegido()');
        if (!AMBITOS_VALIDOS.has(quien)) {
          throw new ParseError(
            `Decisor inválido en elegido(): "${quien}" (use propio, rival o dueno).`,
            t.pos
          );
        }
        cursor.expect('coma', 'Se esperaba coma tras quien en elegido().');
        const conjunto = parseSelectorDesdeCursor(cursor);
        let cantidad: ExpresionAST = { tipo: 'literal', valor: 1 };
        if (cursor.peek().tipo === 'coma') {
          cursor.consume();
          cantidad = parseOr(cursor);
          if (
            cantidad.tipo === 'literal' &&
            typeof cantidad.valor === 'number' &&
            cantidad.valor < 1
          ) {
            throw new ParseError('La cantidad en elegido() debe ser >= 1.', t.pos);
          }
        }
        nodo = {
          tipo: 'elegido',
          quien: quien as AmbitoJugador,
          conjunto,
          cantidad,
        };
        break;
      }

      case 'aleatorio': {
        const cantidad = parseOr(cursor);
        if (
          cantidad.tipo === 'literal' &&
          typeof cantidad.valor === 'number' &&
          cantidad.valor < 0
        ) {
          throw new ParseError('La cantidad en aleatorio() debe ser >= 0.', t.pos);
        }
        cursor.expect('coma', 'Se esperaba coma tras la cantidad en aleatorio().');
        const conjunto = parseSelectorDesdeCursor(cursor);
        nodo = { tipo: 'aleatorio', cantidad, conjunto };
        break;
      }

      case 'union': {
        const conjuntos: SelectorAST[] = [parseSelectorDesdeCursor(cursor)];
        while (cursor.peek().tipo === 'coma') {
          cursor.consume();
          conjuntos.push(parseSelectorDesdeCursor(cursor));
        }
        if (conjuntos.length < 2) {
          throw new ParseError('union() requiere al menos 2 conjuntos.', t.pos);
        }
        nodo = { tipo: 'union', conjuntos };
        break;
      }

      case 'interseccion': {
        const izquierda = parseSelectorDesdeCursor(cursor);
        cursor.expect('coma', 'Se esperaba coma en interseccion().');
        const derecha = parseSelectorDesdeCursor(cursor);
        nodo = { tipo: 'interseccion', izquierda, derecha };
        break;
      }

      case 'menos': {
        const izquierda = parseSelectorDesdeCursor(cursor);
        cursor.expect('coma', 'Se esperaba coma en menos().');
        const derecha = parseSelectorDesdeCursor(cursor);
        nodo = { tipo: 'menos', izquierda, derecha };
        break;
      }

      default:
        throw new ParseError(`Selector desconocido "${nombre}".`, t.pos);
    }

    cursor.expect('rparen', `Se esperaba ")" para cerrar ${nombre}().`);
    return nodo;
  }

  // Identificador base sin paréntesis
  if (!SELECTORES_IDENT_SET.has(nombre)) {
    throw new ParseError(`Identificador de selector desconocido "${nombre}".`, t.pos);
  }
  return { tipo: 'identificador', nombre: nombre as SelectorIdentificador };
}

/**
 * Parsea una cadena DSL de selector (6.3 / 6.7) en un `SelectorAST` tipado.
 */
export function parsearSelector(dsl: string): ResultadoParse<SelectorAST> {
  const trimmed = dsl.trim();
  if (!trimmed) {
    return { ok: false, error: 'El selector está vacío.', posicion: 0 };
  }
  const tokRes = tokenizar(trimmed);
  if (!tokRes.ok) return tokRes;

  const cursor = new CursorTokens(tokRes.ast);
  try {
    const ast = parseSelectorDesdeCursor(cursor);
    const sobrante = cursor.peek();
    if (sobrante.tipo !== 'eof') {
      return {
        ok: false,
        error: `Token inesperado "${sobrante.valor}" después del selector.`,
        posicion: sobrante.pos,
      };
    }
    return { ok: true, ast };
  } catch (err) {
    if (err instanceof ParseError) {
      return { ok: false, error: err.message, posicion: err.posicion };
    }
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Parser de Expresiones y Condiciones (6.4 y 6.7)
// ---------------------------------------------------------------------------

function parseOr(cursor: CursorTokens): ExpresionAST {
  let left = parseAnd(cursor);
  while (cursor.peek().tipo === 'ident' && cursor.peek().valor === 'o') {
    cursor.consume();
    const right = parseAnd(cursor);
    left = { tipo: 'logica', operador: 'o', izquierda: left, derecha: right };
  }
  return left;
}

function parseAnd(cursor: CursorTokens): ExpresionAST {
  let left = parseNot(cursor);
  while (cursor.peek().tipo === 'ident' && cursor.peek().valor === 'y') {
    cursor.consume();
    const right = parseNot(cursor);
    left = { tipo: 'logica', operador: 'y', izquierda: left, derecha: right };
  }
  return left;
}

function parseNot(cursor: CursorTokens): ExpresionAST {
  if (cursor.peek().tipo === 'ident' && cursor.peek().valor === 'no') {
    cursor.consume();
    return { tipo: 'negacion', operando: parseNot(cursor) };
  }
  return parseComparison(cursor);
}

function parseComparison(cursor: CursorTokens): ExpresionAST {
  let left = parseAdditive(cursor);
  const next = cursor.peek();
  const isEn = next.tipo === 'ident' && next.valor === 'en';
  const isCmpOp =
    next.tipo === 'op' &&
    (next.valor === '==' ||
      next.valor === '!=' ||
      next.valor === '<' ||
      next.valor === '<=' ||
      next.valor === '>' ||
      next.valor === '>=');

  if (isEn || isCmpOp) {
    cursor.consume();
    const right = parseAdditive(cursor);
    left = {
      tipo: 'comparacion',
      operador: next.valor as OperadorComparacion,
      izquierda: left,
      derecha: right,
    };
  }
  return left;
}

function parseAdditive(cursor: CursorTokens): ExpresionAST {
  let left = parseMultiplicative(cursor);
  while (
    cursor.peek().tipo === 'op' &&
    (cursor.peek().valor === '+' || cursor.peek().valor === '-')
  ) {
    const op = cursor.consume().valor;
    const right = parseMultiplicative(cursor);
    left = {
      tipo: 'aritmetica',
      operador: op === '+' ? 'suma' : 'resta',
      operandos: [left, right],
    };
  }
  return left;
}

function parseMultiplicative(cursor: CursorTokens): ExpresionAST {
  let left = parsePrimaryExpr(cursor);
  while (
    cursor.peek().tipo === 'op' &&
    (cursor.peek().valor === '*' ||
      cursor.peek().valor === '/' ||
      cursor.peek().valor === '//' ||
      cursor.peek().valor === '%')
  ) {
    const op = cursor.consume().valor;
    const right = parsePrimaryExpr(cursor);
    const operador: OperadorAritmetico =
      op === '*'
        ? 'producto'
        : op === '/'
        ? 'division'
        : op === '//'
        ? 'division_entera'
        : 'modulo';
    left = {
      tipo: 'aritmetica',
      operador,
      operandos: [left, right],
    };
  }
  return left;
}

function parsePrimaryExpr(cursor: CursorTokens): ExpresionAST {
  const t = cursor.peek();

  if (t.tipo === 'lparen') {
    cursor.consume();
    const expr = parseOr(cursor);
    cursor.expect('rparen', 'Se esperaba ")" para cerrar agrupación.');
    return expr;
  }

  if (t.tipo === 'op' && t.valor === '-') {
    cursor.consume();
    const next = cursor.peek();
    if (next.tipo === 'numero') {
      cursor.consume();
      return { tipo: 'literal', valor: -Number(next.valor) };
    }
    const inner = parsePrimaryExpr(cursor);
    return {
      tipo: 'aritmetica',
      operador: 'resta',
      operandos: [{ tipo: 'literal', valor: 0 }, inner],
    };
  }

  if (t.tipo === 'numero') {
    cursor.consume();
    return { tipo: 'literal', valor: Number(t.valor) };
  }

  if (t.tipo === 'cadena') {
    cursor.consume();
    return { tipo: 'literal', valor: t.valor };
  }

  if (t.tipo === 'ident') {
    cursor.consume();
    if (t.valor === 'true' || t.valor === 'false') {
      return { tipo: 'literal', valor: t.valor === 'true' };
    }

    // Funciones especiales del lenguaje de expresiones
    if (cursor.peek().tipo === 'lparen') {
      if (t.valor === 'contar') {
        cursor.consume();
        const conjunto = parseSelectorDesdeCursor(cursor);
        cursor.expect('rparen', 'Se esperaba ")" en contar().');
        return { tipo: 'contar', conjunto };
      }

      if (t.valor === 'azar') {
        cursor.consume();
        const probabilidad = parseOr(cursor);
        cursor.expect('rparen', 'Se esperaba ")" en azar().');
        return { tipo: 'azar', probabilidad };
      }

      if (t.valor === 'espiritu_total') {
        cursor.consume();
        const jugador = parseNombreSimple(cursor, 'espiritu_total(jugador)');
        if (!AMBITOS_VALIDOS.has(jugador)) {
          throw new ParseError(
            `Jugador inválido en espiritu_total(): "${jugador}".`,
            t.pos
          );
        }
        cursor.expect('rparen', 'Se esperaba ")" en espiritu_total().');
        return { tipo: 'espiritu_total', jugador: jugador as AmbitoJugador };
      }

      if (t.valor === 'cruza_umbral') {
        cursor.consume();
        const attrTok = cursor.peek();
        const attr = parseNombreSimple(cursor, 'atributo en cruza_umbral()');
        if (!ATRIBUTOS_UMBRAL_SET.has(attr as AtributoModificable)) {
          throw new ParseError(
            `Atributo inválido "${attr}" en cruza_umbral() (use vida, vida_max, blindaje o dano).`,
            attrTok.pos
          );
        }
        cursor.expect('coma', 'Se esperaba coma tras el atributo en cruza_umbral().');
        const valor = parseOr(cursor);
        cursor.expect('rparen', 'Se esperaba ")" en cruza_umbral().');
        return {
          tipo: 'cruza_umbral',
          atributo: attr as AtributoModificable,
          valor,
        };
      }

      const opMapeado =
        ALIAS_FUNCIONES_ARITMETICAS[t.valor] ??
        (FUNCIONES_ARITMETICAS_BINARIAS.has(t.valor as OperadorAritmetico)
          ? (t.valor as OperadorAritmetico)
          : undefined);

      if (opMapeado) {
        cursor.consume();
        if (FUNCIONES_ARITMETICAS_UNARIAS.has(opMapeado)) {
          const arg = parseOr(cursor);
          cursor.expect('rparen', `Se esperaba ")" en ${t.valor}().`);
          return { tipo: 'aritmetica', operador: opMapeado, operandos: [arg] };
        }
        const operandos: ExpresionAST[] = [parseOr(cursor)];
        while (cursor.peek().tipo === 'coma') {
          cursor.consume();
          operandos.push(parseOr(cursor));
        }
        if (operandos.length < 2) {
          throw new ParseError(
            `${t.valor}() requiere al menos 2 operandos.`,
            t.pos
          );
        }
        cursor.expect('rparen', `Se esperaba ")" en ${t.valor}().`);
        return { tipo: 'aritmetica', operador: opMapeado, operandos };
      }

      throw new ParseError(`Función de expresión desconocida "${t.valor}".`, t.pos);
    }

    // Rutas con punto: x.vida, x.tiene('e'), jugador.recurso('r'), config.blindaje.absorbe
    const ruta: string[] = [t.valor];
    while (cursor.peek().tipo === 'punto') {
      cursor.consume();
      const seg = cursor.expect('ident', 'Se esperaba identificador tras ".".').valor;

      if (cursor.peek().tipo === 'lparen') {
        cursor.consume();
        const arg = parseNombreSimple(cursor, `argumento de ${ruta.join('.')}.${seg}()`);
        cursor.expect('rparen', `Se esperaba ")" en ${seg}().`);

        if (seg === 'recurso' && ruta.length === 1) {
          return { tipo: 'recurso_jugador', jugador: ruta[0], recurso: arg };
        }
        if (METODOS_OSITO.has(seg) && ruta.length === 1) {
          return {
            tipo: 'llamada_metodo',
            objeto: ruta[0],
            metodo: seg as 'tiene' | 'contador' | 'compras' | 'estado',
            argumento: arg,
          };
        }
        throw new ParseError(
          `Método desconocido "${ruta.join('.')}.${seg}()".`,
          t.pos
        );
      }

      ruta.push(seg);
    }

    if (
      ruta.length === 2 &&
      PROPIEDADES_OSITO.has(ruta[1] as PropiedadOsito) &&
      ruta[0] !== 'casilla' &&
      ruta[0] !== 'turno' &&
      ruta[0] !== 'almacen'
    ) {
      return {
        tipo: 'propiedad',
        objeto: ruta[0],
        campo: ruta[1] as PropiedadOsito,
      };
    }

    return { tipo: 'identificador', ruta };
  }

  throw new ParseError(
    `Expresión inesperada cerca de "${t.valor || 'fin de entrada'}".`,
    t.pos
  );
}

/**
 * Parsea una expresión o condición DSL (6.4 / 6.7) en un `ExpresionAST` tipado.
 */
export function parsearExpresion(dsl: string): ResultadoParse<ExpresionAST> {
  const trimmed = dsl.trim();
  if (!trimmed) {
    return { ok: false, error: 'La expresión está vacía.', posicion: 0 };
  }
  const tokRes = tokenizar(trimmed);
  if (!tokRes.ok) return tokRes;

  const cursor = new CursorTokens(tokRes.ast);
  try {
    const ast = parseOr(cursor);
    const sobrante = cursor.peek();
    if (sobrante.tipo !== 'eof') {
      return {
        ok: false,
        error: `Token inesperado "${sobrante.valor}" después de la expresión.`,
        posicion: sobrante.pos,
      };
    }
    return { ok: true, ast };
  } catch (err) {
    if (err instanceof ParseError) {
      return { ok: false, error: err.message, posicion: err.posicion };
    }
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Extractores de referencias para validación estática (11.4)
// ---------------------------------------------------------------------------

export interface ReferenciasSelector {
  etiquetas: string[];
  tiposOsito: string[];
}

export function extraerReferenciasSelector(ast: SelectorAST): ReferenciasSelector {
  const etiquetas: string[] = [];
  const tiposOsito: string[] = [];

  function visitarExpr(e: ExpresionAST): void {
    const refs = extraerReferenciasExpresion(e);
    etiquetas.push(...refs.etiquetas);
    tiposOsito.push(...refs.tiposOsito);
  }

  function visitar(n: SelectorAST): void {
    switch (n.tipo) {
      case 'identificador':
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
        visitarExpr(n.cantidad);
        return;
      case 'ocupadas':
      case 'vacias':
      case 'despejadas':
      case 'nubladas':
        visitar(n.conjunto);
        return;
      case 'aleatorio':
        visitarExpr(n.cantidad);
        visitar(n.conjunto);
        return;
      case 'elegido':
        visitarExpr(n.cantidad);
        visitar(n.conjunto);
        return;
      case 'con_etiqueta':
        etiquetas.push(n.etiqueta);
        visitar(n.conjunto);
        return;
      case 'de_tipo':
        tiposOsito.push(n.tipoOsito);
        visitar(n.conjunto);
        return;
      case 'filtrar':
        visitar(n.conjunto);
        visitarExpr(n.valor);
        return;
      case 'minimo_por':
      case 'maximo_por':
      case 'ordenar_por':
        visitar(n.conjunto);
        if (n.cantidad) visitarExpr(n.cantidad);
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
  return { etiquetas, tiposOsito };
}

export function extraerReferenciasExpresion(ast: ExpresionAST): ReferenciasSelector {
  const etiquetas: string[] = [];
  const tiposOsito: string[] = [];

  function visitar(n: ExpresionAST): void {
    switch (n.tipo) {
      case 'literal':
      case 'identificador':
      case 'propiedad':
      case 'recurso_jugador':
      case 'espiritu_total':
        return;
      case 'llamada_metodo':
        if (n.metodo === 'tiene') {
          etiquetas.push(n.argumento);
        }
        return;
      case 'contar': {
        const refs = extraerReferenciasSelector(n.conjunto);
        etiquetas.push(...refs.etiquetas);
        tiposOsito.push(...refs.tiposOsito);
        return;
      }
      case 'cruza_umbral':
        visitar(n.valor);
        return;
      case 'azar':
        visitar(n.probabilidad);
        return;
      case 'negacion':
        visitar(n.operando);
        return;
      case 'logica':
      case 'comparacion':
        visitar(n.izquierda);
        visitar(n.derecha);
        return;
      case 'aritmetica':
        n.operandos.forEach(visitar);
        return;
    }
  }

  visitar(ast);
  return { etiquetas, tiposOsito };
}

export const OBJETIVOS_MODIFICA = [
  'dano',
  'cantidad',
  'coste',
  'coste_fusion',
  'vida',
  'vida_max',
  'blindaje',
  'radio',
  'alcance',
] as const;
export type ObjetivoModifica = (typeof OBJETIVOS_MODIFICA)[number];

const OBJETIVOS_MODIFICA_SET = new Set<string>(OBJETIVOS_MODIFICA);

/**
 * Valida la sintaxis declarativa del campo `modifica` de un `ModificadorResolucion`.
 */
export function validarSintaxisModifica(
  modifica: string
): { ok: true } | { ok: false; error: string } {
  const norm = modifica.trim();
  if (!norm) {
    return { ok: false, error: 'El campo modifica no puede estar vacío.' };
  }
  if (norm === 'absorber(objetivo.blindaje)') {
    return { ok: true };
  }
  const eqIdx = norm.indexOf('=');
  if (eqIdx === -1) {
    return {
      ok: false,
      error:
        'Formato inválido: use "<parametro> = <expresión>" (ej. "dano = self.vida") o "absorber(objetivo.blindaje)".',
    };
  }
  const lhs = norm.slice(0, eqIdx).trim();
  const rhs = norm.slice(eqIdx + 1).trim();
  if (!OBJETIVOS_MODIFICA_SET.has(lhs)) {
    return {
      ok: false,
      error: `Parámetro modificable desconocido "${lhs}" (use dano, cantidad, coste, coste_fusion, vida, vida_max, blindaje, radio o alcance).`,
    };
  }
  const exprRes = parsearExpresion(rhs);
  if (!exprRes.ok) {
    return {
      ok: false,
      error: `Expresión derecha inválida en modifica ("${rhs}"): ${exprRes.error}`,
    };
  }
  return { ok: true };
}
