import type { FormaArea } from './types';

export interface CoordenadaTablero {
  /** Índice de columna (0 = A, 1 = B, ...). */
  col: number;
  /** Índice de fila (0 = fila 1, 1 = fila 2, ...). */
  fila: number;
}

export interface GeometriaTablero {
  ancho: number;
  alto: number;
  mascara: string[] | null;
}

/** Convierte una coordenada tipo "C3" en índices base-0 `{ col: 2, fila: 2 }`. */
export function parsearCoordenada(coord: string): CoordenadaTablero | null {
  const match = /^([A-Z])([1-9][0-9]?)$/.exec(coord.trim().toUpperCase());
  if (!match) return null;
  const col = match[1].charCodeAt(0) - 65;
  const fila = Number(match[2]) - 1;
  if (col < 0 || col > 25 || fila < 0 || fila > 25) return null;
  return { col, fila };
}

/** Convierte índices base-0 `{ col, fila }` a etiqueta "A1", "C3", etc. */
export function formatearCoordenada(col: number, fila: number): string {
  return `${String.fromCharCode(65 + col)}${fila + 1}`;
}

/** Comprueba si una coordenada es jugable dentro del tablero y no es un hueco (`.` en máscara). */
export function esCasillaJugable(
  coord: string,
  tablero: GeometriaTablero
): boolean {
  const c = parsearCoordenada(coord);
  if (!c) return false;
  if (c.col < 0 || c.col >= tablero.ancho || c.fila < 0 || c.fila >= tablero.alto) {
    return false;
  }
  if (!tablero.mascara) return true;
  const rowStr = tablero.mascara[c.fila];
  if (!rowStr) return false;
  return rowStr[c.col] === '#';
}

/**
 * Devuelve todas las casillas jugables del tablero en **orden de tablero**:
 * filas de arriba a abajo y, dentro de cada fila, columnas de izquierda a derecha (Cap. 2).
 */
export function calcularCasillasJugables(tablero: GeometriaTablero): string[] {
  const result: string[] = [];
  for (let fila = 0; fila < tablero.alto; fila++) {
    for (let col = 0; col < tablero.ancho; col++) {
      const coord = formatearCoordenada(col, fila);
      if (esCasillaJugable(coord, tablero)) {
        result.push(coord);
      }
    }
  }
  return result;
}

/** Ordena cualquier lista de coordenadas según el orden de tablero canónico. */
export function ordenarPorTablero(coords: string[]): string[] {
  return [...new Set(coords)].sort((a, b) => {
    const ca = parsearCoordenada(a);
    const cb = parsearCoordenada(b);
    if (!ca || !cb) return a.localeCompare(b);
    if (ca.fila !== cb.fila) return ca.fila - cb.fila;
    return ca.col - cb.col;
  });
}

/** Devuelve las casillas ortogonales jugables alrededor de `origen` (6.3 / Cap. 2). */
export function calcularAdyacentes(
  origen: string,
  tablero: GeometriaTablero
): string[] {
  return calcularArea(origen, 'cruz', 1, false, tablero);
}

/** Devuelve las casillas diagonales jugables alrededor de `origen` (6.3). */
export function calcularDiagonales(
  origen: string,
  tablero: GeometriaTablero
): string[] {
  const c = parsearCoordenada(origen);
  if (!c) return [];
  const deltas = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];
  const res: string[] = [];
  for (const [dc, df] of deltas) {
    const col = c.col + dc;
    const fila = c.fila + df;
    if (col >= 0 && col < tablero.ancho && fila >= 0 && fila < tablero.alto) {
      const coord = formatearCoordenada(col, fila);
      if (esCasillaJugable(coord, tablero)) {
        res.push(coord);
      }
    }
  }
  return ordenarPorTablero(res);
}

/**
 * Calcula las casillas pertenecientes a `area(X, forma, radio, centro)` (6.3),
 * recortadas en bordes y huecos, en orden de tablero.
 */
export function calcularArea(
  origen: string,
  forma: FormaArea,
  radio: number,
  centro: boolean,
  tablero: GeometriaTablero
): string[] {
  const c = parsearCoordenada(origen);
  if (!c) return [];
  if (radio < 0) return [];

  const result: string[] = [];
  for (let fila = 0; fila < tablero.alto; fila++) {
    for (let col = 0; col < tablero.ancho; col++) {
      const dx = Math.abs(col - c.col);
      const dy = Math.abs(fila - c.fila);

      if (!centro && dx === 0 && dy === 0) continue;

      let dentro = false;
      switch (forma) {
        case 'cruz':
          dentro = dx + dy <= radio;
          break;
        case 'cuadro':
          dentro = Math.max(dx, dy) <= radio;
          break;
        case 'cuadro_sin_esquinas': {
          const maxD = Math.max(dx, dy);
          const esEsquina = radio > 0 && dx === radio && dy === radio;
          dentro = maxD <= radio && !esEsquina;
          break;
        }
        case 'fila':
          dentro = dy === 0;
          break;
        case 'columna':
          dentro = dx === 0;
          break;
      }

      if (dentro) {
        const coord = formatearCoordenada(col, fila);
        if (esCasillaJugable(coord, tablero)) {
          result.push(coord);
        }
      }
    }
  }
  return result;
}

/**
 * Calcula el conjunto candidato 3x3 (máximo 9 casillas jugables) para un ataque en `spray`.
 */
export function calcularAreaSpray(
  origen: string,
  tablero: GeometriaTablero
): string[] {
  return calcularArea(origen, 'cuadro', 1, true, tablero).slice(0, 9);
}

/**
 * Proyecta una coordenada sobre la misma posición en el tablero opuesto (`espejo(X)`).
 * Comprueba que la coordenada sea jugable dentro de la geometría del tablero.
 */
export function calcularEspejoCoord(
  coord: string,
  tablero: GeometriaTablero
): string | null {
  const c = parsearCoordenada(coord);
  if (!c) return null;
  const normalizada = formatearCoordenada(c.col, c.fila);
  return esCasillaJugable(normalizada, tablero) ? normalizada : null;
}

/**
 * Proyecta una lista de coordenadas en espejo sobre el tablero opuesto,
 * manteniendo el orden de tablero canónico.
 */
export function calcularEspejo(
  coords: string[],
  tablero: GeometriaTablero
): string[] {
  const out: string[] = [];
  for (const coord of coords) {
    const m = calcularEspejoCoord(coord, tablero);
    if (m) out.push(m);
  }
  return ordenarPorTablero(out);
}

/**
 * Devuelve las casillas jugables del perímetro exterior (`borde(S)`):
 * casillas en el borde del grid o inmediatamente adyacentes ortogonalmente a un hueco `.` de la máscara.
 */
export function calcularBorde(
  tablero: GeometriaTablero,
  conjunto?: string[]
): string[] {
  const universo = conjunto
    ? ordenarPorTablero(conjunto).filter((c) => esCasillaJugable(c, tablero))
    : calcularCasillasJugables(tablero);

  const deltas = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  const out: string[] = [];
  for (const coord of universo) {
    const c = parsearCoordenada(coord);
    if (!c) continue;
    const enBordeGrid =
      c.col === 0 ||
      c.col === tablero.ancho - 1 ||
      c.fila === 0 ||
      c.fila === tablero.alto - 1;
    if (enBordeGrid) {
      out.push(coord);
      continue;
    }
    const juntoAHueco = deltas.some(([dc, df]) => {
      const vecina = formatearCoordenada(c.col + dc, c.fila + df);
      return !esCasillaJugable(vecina, tablero);
    });
    if (juntoAHueco) {
      out.push(coord);
    }
  }
  return ordenarPorTablero(out);
}
