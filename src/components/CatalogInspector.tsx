import { useMemo, useState } from 'react';
import {
  CONFIGURACION_POR_DEFECTO,
  EJEMPLOS_EXTENSION_11_1,
  PAQUETE_RUEDA,
  parsearExpresion,
  parsearSelector,
  validarPaquete,
  type DefinicionOsito,
} from '../engine/vocabulary';

export function CatalogInspector() {
  const [grupo, setGrupo] = useState<'rueda' | 'extensiones'>('rueda');
  const [ositoId, setOsitoId] = useState<string>('rojo');

  const ositosDisponibles: DefinicionOsito[] =
    grupo === 'rueda' ? PAQUETE_RUEDA.ositos : EJEMPLOS_EXTENSION_11_1.ositos;

  const ositoActivo =
    ositosDisponibles.find((o) => o.id === ositoId) ?? ositosDisponibles[0];

  const validacion = useMemo(() => {
    const paquete =
      grupo === 'rueda'
        ? PAQUETE_RUEDA
        : {
            ...PAQUETE_RUEDA,
            ositos: [...PAQUETE_RUEDA.ositos, ...EJEMPLOS_EXTENSION_11_1.ositos],
            modificadores: [
              ...(PAQUETE_RUEDA.modificadores ?? []),
              ...EJEMPLOS_EXTENSION_11_1.modificadores,
            ],
          };
    return validarPaquete(paquete, CONFIGURACION_POR_DEFECTO);
  }, [grupo]);

  const analisisAst = useMemo(() => {
    const nodos: Array<{ etiqueta: string; dsl: string; ast: unknown }> = [];
    for (const ac of ositoActivo.acciones ?? []) {
      nodos.push({
        etiqueta: `Acción ${ac.id} · objetivo`,
        dsl: ac.objetivo,
        ast: parsearSelector(ac.objetivo),
      });
      if (ac.condicion) {
        nodos.push({
          etiqueta: `Acción ${ac.id} · condicion`,
          dsl: ac.condicion,
          ast: parsearExpresion(ac.condicion),
        });
      }
    }
    for (const [idx, regla] of (ositoActivo.reglas ?? []).entries()) {
      if (regla.condicion) {
        nodos.push({
          etiqueta: `Regla ${idx + 1} (${regla.evento}) · condicion`,
          dsl: regla.condicion,
          ast: parsearExpresion(regla.condicion),
        });
      }
      for (const ef of regla.efectos) {
        if ('objetivo' in ef && typeof ef.objetivo === 'string') {
          nodos.push({
            etiqueta: `Efecto ${ef.tipo} · objetivo`,
            dsl: ef.objetivo,
            ast: parsearSelector(ef.objetivo),
          });
        }
        if ('osito' in ef && typeof ef.osito === 'string') {
          nodos.push({
            etiqueta: `Efecto ${ef.tipo} · osito`,
            dsl: ef.osito,
            ast: parsearSelector(ef.osito),
          });
        }
        if ('casilla' in ef && typeof ef.casilla === 'string') {
          nodos.push({
            etiqueta: `Efecto ${ef.tipo} · casilla`,
            dsl: ef.casilla,
            ast: parsearSelector(ef.casilla),
          });
        }
        if ('cantidad' in ef && typeof ef.cantidad === 'string') {
          nodos.push({
            etiqueta: `Efecto ${ef.tipo} · cantidad`,
            dsl: ef.cantidad,
            ast: parsearExpresion(ef.cantidad),
          });
        }
      }
    }
    return nodos;
  }, [ositoActivo]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Catálogo Normativo y Recetas Derivadas
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Todos los ositos se expresan íntegramente con el vocabulario del
            Capítulo 6 sin lógica especial en el motor.
          </p>
        </div>

        <div
          role="group"
          aria-label="Seleccionar conjunto de ositos"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
        >
          <button
            type="button"
            onClick={() => {
              setGrupo('rueda');
              setOsitoId('rojo');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              grupo === 'rueda'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Paquete rueda (13)
          </button>
          <button
            type="button"
            onClick={() => {
              setGrupo('extensiones');
              setOsitoId('ceniza');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              grupo === 'extensiones'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ejemplos 11.1 (6)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 font-medium">Osito</th>
                <th className="py-2.5 px-3 font-medium">R·A·B</th>
                <th className="py-2.5 px-3 font-medium text-right">Vida</th>
                <th className="py-2.5 px-3 font-medium text-right">Coste</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ositosDisponibles.map((osito) => {
                const selected = ositoActivo.id === osito.id;
                return (
                  <tr
                    key={osito.id}
                    className={selected ? 'bg-blue-50/70' : 'hover:bg-slate-50'}
                  >
                    <td className="p-0">
                      <button
                        type="button"
                        onClick={() => setOsitoId(osito.id)}
                        className={`w-full py-2 px-3 font-mono font-semibold text-left hover:underline ${
                          selected ? 'text-blue-700' : 'text-slate-900'
                        }`}
                      >
                        {osito.id}
                      </button>
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-600">
                      {osito.composicion
                        ? osito.composicion.join('·')
                        : 'especial'}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700">
                      {osito.vida}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700">
                      {osito.coste !== undefined
                        ? osito.coste
                        : osito.coste_fusion !== undefined
                        ? `fusión ${osito.coste_fusion}`
                        : 'gratis'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
            <div>
              <h3 className="text-lg font-semibold font-mono text-slate-900">
                {ositoActivo.id}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {ositoActivo.rey
                  ? 'Osito Rey · sin composición · derrota inmediata si se destruye'
                  : ositoActivo.coste !== undefined
                  ? `Colocable · composición ${ositoActivo.composicion?.join('·')}`
                  : `Fusión · composición ${ositoActivo.composicion?.join('·')}`}
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-700 font-medium">
              Validación 11.4: {validacion.valido ? 'correcta' : 'con errores'}
            </span>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-900 mb-2">
              Definición declarativa JSON
            </h4>
            <pre className="p-3 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto leading-relaxed">
              {JSON.stringify(ositoActivo, null, 2).replace(
                /\[\s+(\d+),\s+(\d+),\s+(\d+)\s+\]/g,
                '[$1, $2, $3]'
              )}
            </pre>
          </div>

          {analisisAst.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-slate-900 mb-2">
                AST parseado del vocabulario (Selectores y Expresiones)
              </h4>
              <div className="space-y-2">
                {analisisAst.map((item, i) => (
                  <div
                    key={`${item.etiqueta}-${i}`}
                    className="border border-slate-200 rounded-lg p-3 bg-slate-50"
                  >
                    <div className="text-xs font-medium text-slate-700">
                      {item.etiqueta}
                    </div>
                    <div className="text-xs font-mono text-blue-700 mt-1">
                      {item.dsl}
                    </div>
                    <pre className="text-xs font-mono text-slate-700 mt-2 overflow-x-auto">
                      {JSON.stringify(item.ast, null, 2)}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabla de recetas derivadas (5.4) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Recetas derivadas automáticamente por suma de composiciones (5.4)
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {validacion.recetasDerivadas.length} recetas activas
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2 px-4 font-medium">Ingrediente A</th>
                <th className="py-2 px-4 font-medium">Ingrediente B</th>
                <th className="py-2 px-4 font-medium">Resultado</th>
                <th className="py-2 px-4 font-medium text-right">
                  Coste fusión
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {validacion.recetasDerivadas.map((rec, idx) => (
                <tr key={`${rec.resultado}-${idx}`} className="hover:bg-slate-50">
                  <td className="py-2 px-4 font-mono text-slate-800">
                    {rec.ingredientes[0]}
                  </td>
                  <td className="py-2 px-4 font-mono text-slate-800">
                    {rec.ingredientes[1]}
                  </td>
                  <td className="py-2 px-4 font-mono font-semibold text-blue-700">
                    {rec.resultado}
                  </td>
                  <td className="py-2 px-4 font-mono tabular-nums text-right text-slate-700">
                    {rec.coste}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
