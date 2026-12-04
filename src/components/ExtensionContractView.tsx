import { CONTRATO_EXTENSION_11_3 } from '../engine/vocabulary';

const REGLAS_VALIDACION_11_4: ReadonlyArray<{
  regla: string;
  detalle: string;
}> = [
  {
    regla: 'Piezas y referencias existentes',
    detalle:
      'Rechaza eventos, selectores, efectos, operadores de condición, hooks o formas desconocidas, así como referencias a ositos, módulos o etiquetas inexistentes.',
  },
  {
    regla: 'Unicidad de composición y recetas',
    detalle:
      'Rechaza composiciones [R, A, B] duplicadas dentro de un paquete o parejas de ositos cuya suma produce más de un resultado (receta ambigua).',
  },
  {
    regla: 'Prevención de bucles sin límite',
    detalle:
      'Rechaza bucles posibles (TRANSFORMAR, AL_COLOCAR o IMPACTAR que se llamen entre sí) sin campo limite. En ejecución actúa además limites.profundidad.',
  },
  {
    regla: 'Rangos de configuración',
    detalle:
      'Tablero 3..26; máscara válida con casillas suficientes para minimo_ositos (+ Rey); ingreso_base no vacío >= 0; turno.acciones >= 1; pasar automatico|opcional; 0 <= radio_base <= radio_max; rey.vida >= 1; neblina.duracion >= 1; fuentes y atributos de neblina conocidos.',
  },
  {
    regla: 'Unicidad del Osito Rey y versión mayor',
    detalle:
      'Con rey.activo = true exige exactamente un tipo con rey: true. Rechaza paquetes cuyo esquema declarado sea de otra versión mayor (esquema != 2).',
  },
];

export function ExtensionContractView() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section
        aria-label="Contrato para añadir una pieza"
        className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Contrato de Extensión del Vocabulario (11.3)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Toda pieza nueva (evento, selector, condición, efecto, modificador,
            forma de área, estado o modo) debe completar estos 9 puntos para
            entrar en el vocabulario.
          </p>
        </div>

        <ol className="divide-y divide-slate-100">
          {CONTRATO_EXTENSION_11_3.map((item) => (
            <li key={item.numero} className="px-5 py-3.5 flex gap-4">
              <span className="font-mono tabular-nums text-xs font-semibold text-blue-700 w-6 shrink-0 pt-0.5">
                {String(item.numero).padStart(2, '0')}
              </span>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {item.campo}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  {item.requisito}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-label="Validación obligatoria al cargar"
        className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Validación Estática al Cargar (11.4)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Regla de oro 8: si la validación falla, la partida no se inicia.
          </p>
        </div>

        <ul className="divide-y divide-slate-100">
          {REGLAS_VALIDACION_11_4.map((item) => (
            <li key={item.regla} className="px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-900">
                {item.regla}
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {item.detalle}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
