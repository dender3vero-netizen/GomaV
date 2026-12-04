import { CONFIGURACION_POR_DEFECTO } from './rueda';
import type { ConfiguracionMotor, PaqueteDatos } from './types';

export interface SobrePaqueteExportado {
  formato: 'ositos-motor-paquete';
  versionExportador: 1;
  esquema: number;
  exportadoEn: string;
  configuracion: ConfiguracionMotor;
  paquete: PaqueteDatos;
}

/**
 * Serializa un paquete de datos junto con su configuración en JSON puro sin dependencias.
 */
export function exportarPaqueteJSON(
  paquete: PaqueteDatos,
  config: ConfiguracionMotor = CONFIGURACION_POR_DEFECTO
): string {
  const sobre: SobrePaqueteExportado = {
    formato: 'ositos-motor-paquete',
    versionExportador: 1,
    esquema: paquete.esquema,
    exportadoEn: new Date().toISOString(),
    configuracion: config,
    paquete,
  };
  return JSON.stringify(sobre, null, 2);
}

/**
 * Importa un JSON generado por exportarPaqueteJSON() o un PaqueteDatos directo.
 */
export function importarPaqueteJSON(raw: string): {
  paquete: PaqueteDatos;
  configuracion?: ConfiguracionMotor;
} {
  const parsed = JSON.parse(raw) as unknown;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('El JSON importado no contiene un objeto válido.');
  }
  const obj = parsed as Record<string, unknown>;
  if (
    obj.formato === 'ositos-motor-paquete' &&
    obj.paquete &&
    typeof obj.paquete === 'object'
  ) {
    return {
      paquete: obj.paquete as PaqueteDatos,
      configuracion:
        obj.configuracion && typeof obj.configuracion === 'object'
          ? (obj.configuracion as ConfiguracionMotor)
          : undefined,
    };
  }
  if (typeof obj.esquema === 'number' && Array.isArray(obj.ositos)) {
    return { paquete: obj as unknown as PaqueteDatos };
  }
  throw new Error(
    'Formato no reconocido: se esperaba un objeto con { esquema, ositos } o un sobre "ositos-motor-paquete".'
  );
}

/**
 * Genera un módulo ES (.mjs) completamente autónomo, sin importaciones ni dependencias externas,
 * listo para usarse offline en Node.js, Deno, Bun o navegadores modernos.
 */
export function exportarModuloJSSinDependencias(
  paquete: PaqueteDatos,
  config: ConfiguracionMotor = CONFIGURACION_POR_DEFECTO
): string {
  const pkgJson = JSON.stringify(paquete, null, 2);
  const cfgJson = JSON.stringify(config, null, 2);

  return `// Módulo autónomo exportado por Ositos de Goma — Vocabulario del Motor
// Cero dependencias externas. Compatible con Node.js, Deno, Bun y navegadores ES2022+.

export const ESQUEMA_SOPORTADO = ${paquete.esquema};

export const CONFIGURACION = ${cfgJson};

export const PAQUETE_DATOS = ${pkgJson};

export function derivarRecetasLocal(ositos = PAQUETE_DATOS.ositos) {
  const porClave = new Map();
  const conComp = [];
  for (const o of ositos) {
    if (!Array.isArray(o.composicion) || o.composicion.length !== 3) continue;
    conComp.push(o);
    const k = o.composicion.join(':');
    const lista = porClave.get(k) || [];
    lista.push(o);
    porClave.set(k, lista);
  }
  const recetas = [];
  const ambiguas = [];
  for (let i = 0; i < conComp.length; i++) {
    for (let j = i; j < conComp.length; j++) {
      const a = conComp[i];
      const b = conComp[j];
      const suma = [
        a.composicion[0] + b.composicion[0],
        a.composicion[1] + b.composicion[1],
        a.composicion[2] + b.composicion[2],
      ].join(':');
      const matches = porClave.get(suma) || [];
      if (matches.length === 1) {
        const res = matches[0];
        recetas.push({
          ingredientes: [a.id, b.id],
          resultado: res.id,
          coste: res.coste_fusion ?? res.coste ?? 0,
        });
      } else if (matches.length > 1) {
        ambiguas.push({ ingredientes: [a.id, b.id], candidatos: matches.map((m) => m.id) });
      }
    }
  }
  return { recetas, ambiguas };
}

export function validarPaqueteBasico(paquete = PAQUETE_DATOS) {
  const errores = [];
  if (paquete.esquema !== ESQUEMA_SOPORTADO) {
    errores.push('Esquema incompatible: ' + paquete.esquema);
  }
  const vistas = new Map();
  let reyes = 0;
  for (const o of paquete.ositos || []) {
    if (o.rey) {
      reyes++;
      continue;
    }
    if (!Array.isArray(o.composicion) || o.composicion.length !== 3) {
      errores.push('Osito sin composición válida: ' + o.id);
      continue;
    }
    const k = o.composicion.join(':');
    if (vistas.has(k)) {
      errores.push('Composición duplicada ' + k + ' entre ' + vistas.get(k) + ' y ' + o.id);
    } else {
      vistas.set(k, o.id);
    }
  }
  if (CONFIGURACION.rey?.activo && reyes !== 1) {
    errores.push('Se requiere exactamente 1 Rey (encontrados: ' + reyes + ')');
  }
  const { ambiguas } = derivarRecetasLocal(paquete.ositos || []);
  for (const amb of ambiguas) {
    errores.push('Receta ambigua: ' + amb.ingredientes.join(' + '));
  }
  return { valido: errores.length === 0, errores };
}

export function listarResumenOsitos(paquete = PAQUETE_DATOS) {
  return (paquete.ositos || []).map((o) => ({
    id: o.id,
    composicion: o.composicion || null,
    vida: o.vida,
    dano: o.dano ?? null,
    reglas: (o.reglas || []).length,
    acciones: (o.acciones || []).length,
    modificadores: (o.modificadores || []).length,
    auras: (o.auras || []).length,
  }));
}

export default {
  ESQUEMA_SOPORTADO,
  CONFIGURACION,
  PAQUETE_DATOS,
  derivarRecetasLocal,
  validarPaqueteBasico,
  listarResumenOsitos,
};
`;
}

function escaparHTML(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Genera un documento HTML único completamente autocontenido (CSS + JS inline, 0 peticiones externas)
 * para consultar y validar el paquete offline desde cualquier navegador.
 */
export function exportarDocumentoHTMLAutocontenido(
  paquete: PaqueteDatos,
  config: ConfiguracionMotor = CONFIGURACION_POR_DEFECTO
): string {
  const safeJson = JSON.stringify({ paquete, configuracion: config }).replace(
    /</g,
    '\\u003c'
  );
  const titulo = escaparHTML(`Ositos de Goma — Paquete ${paquete.paquete}`);

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${titulo}</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: #f8fafc; color: #0f172a; line-height: 1.5; }
  header { background: #ffffff; border-bottom: 1px solid #e2e8f0; padding: 16px 24px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
  h1 { margin: 0; font-size: 18px; }
  .meta { font-size: 13px; color: #475569; }
  main { max-width: 1120px; margin: 24px auto; padding: 0 20px 48px; display: grid; gap: 20px; }
  .card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; }
  .toolbar { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; }
  input[type="search"] { padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px; min-width: 240px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 14px; }
  .osito { border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; background: #f8fafc; }
  .osito h3 { margin: 0 0 6px; font-size: 15px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .stats { font-size: 12px; color: #334155; margin-bottom: 8px; }
  pre { background: #0f172a; color: #e2e8f0; padding: 12px; border-radius: 8px; overflow-x: auto; font-size: 12px; margin: 8px 0 0; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
  th { background: #f8fafc; color: #475569; font-weight: 600; }
</style>
</head>
<body>
<header>
  <div>
    <h1>${titulo}</h1>
    <div class="meta">Documento autónomo sin dependencias externas · Esquema v${paquete.esquema} · Funciona 100% sin conexión</div>
  </div>
  <input id="q" type="search" placeholder="Buscar osito, regla o efecto..." aria-label="Buscar en paquete" />
</header>
<main>
  <section class="card">
    <div class="toolbar">
      <strong>Resumen del paquete</strong>
      <span id="status" class="meta"></span>
    </div>
  </section>
  <section class="card">
    <h2 style="margin-top:0;font-size:16px">Ositos definidos</h2>
    <div id="ositos" class="grid"></div>
  </section>
  <section class="card">
    <h2 style="margin-top:0;font-size:16px">Recetas derivadas por composición</h2>
    <table>
      <thead><tr><th>Ingrediente A</th><th>Ingrediente B</th><th>Resultado</th><th>Coste fusión</th></tr></thead>
      <tbody id="recetas"></tbody>
    </table>
  </section>
</main>
<script>
(function(){
  var data = ${safeJson};
  var pkg = data.paquete;
  var ositosEl = document.getElementById('ositos');
  var recetasEl = document.getElementById('recetas');
  var statusEl = document.getElementById('status');
  var qEl = document.getElementById('q');

  function derivar() {
    var mapa = new Map();
    var lista = [];
    for (var i = 0; i < pkg.ositos.length; i++) {
      var o = pkg.ositos[i];
      if (!o.composicion) continue;
      lista.push(o);
      var k = o.composicion.join(':');
      var arr = mapa.get(k) || [];
      arr.push(o);
      mapa.set(k, arr);
    }
    var res = [];
    for (var i = 0; i < lista.length; i++) {
      for (var j = i; j < lista.length; j++) {
        var a = lista[i], b = lista[j];
        var sum = (a.composicion[0]+b.composicion[0]) + ':' + (a.composicion[1]+b.composicion[1]) + ':' + (a.composicion[2]+b.composicion[2]);
        var m = mapa.get(sum) || [];
        if (m.length === 1) res.push({ a: a.id, b: b.id, r: m[0].id, c: m[0].coste_fusion ?? m[0].coste ?? 0 });
      }
    }
    return res;
  }

  function esc(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  var recetas = derivar();
  statusEl.textContent = pkg.ositos.length + ' ositos · ' + recetas.length + ' recetas · ' + (pkg.modulos || []).length + ' módulos';

  function render() {
    var term = (qEl.value || '').trim().toLowerCase();
    var html = '';
    for (var i = 0; i < pkg.ositos.length; i++) {
      var o = pkg.ositos[i];
      var jsonTxt = JSON.stringify(o, null, 2);
      if (term && jsonTxt.toLowerCase().indexOf(term) === -1) continue;
      html += '<article class="osito">'
        + '<h3>' + esc(o.id) + '</h3>'
        + '<div class="stats">Composición: ' + (o.composicion ? o.composicion.join('·') : 'Rey/Especial')
        + ' · Vida: ' + esc(o.vida)
        + (o.dano !== undefined ? ' · Daño: ' + esc(o.dano) : '')
        + (o.auras && o.auras.length ? ' · Auras: ' + o.auras.length : '') + '</div>'
        + '<pre>' + esc(jsonTxt) + '</pre>'
        + '</article>';
    }
    ositosEl.innerHTML = html || '<p class="meta">Sin coincidencias.</p>';
  }

  recetasEl.innerHTML = recetas.map(function(r){
    return '<tr><td><code>' + esc(r.a) + '</code></td><td><code>' + esc(r.b) + '</code></td><td><strong>' + esc(r.r) + '</strong></td><td>' + esc(r.c) + '</td></tr>';
  }).join('') || '<tr><td colspan="4">Sin recetas derivadas.</td></tr>';

  qEl.addEventListener('input', render);
  render();
})();
</script>
</body>
</html>`;
}
