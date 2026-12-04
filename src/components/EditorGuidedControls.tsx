import { useMemo, useState } from 'react';
import {
  OBJETIVOS_MODIFICA,
  parsearExpresion,
  parsearSelector,
  validarSintaxisModifica,
  type HookModificador,
  type ObjetivoModifica,
} from '../engine/vocabulary';

export interface PresetOpcion {
  value: string;
  label: string;
}

export const EXPRESIONES_GUIADAS_COMUNES: readonly PresetOpcion[] = [
  { value: 'self.vida', label: 'self.vida — Vida actual de este osito' },
  { value: 'self.vida_max', label: 'self.vida_max — Vida máxima de este osito' },
  { value: 'self.dano', label: 'self.dano — Daño actual de este osito' },
  { value: 'self.blindaje', label: 'self.blindaje — Blindaje actual de este osito' },
  { value: 'self.espiritu', label: 'self.espiritu — Espíritu en su casilla' },
  { value: 'self.espiritu + 1', label: 'self.espiritu + 1 — Espíritu más 1' },
  { value: 'turno.cristales_generados', label: 'turno.cristales_generados — Cristales del turno' },
  { value: 'turno.acciones_restantes', label: 'turno.acciones_restantes — Acciones restantes' },
  { value: 'turno.numero', label: 'turno.numero — Número del turno actual' },
  { value: 'casilla.espiritu', label: 'casilla.espiritu — Espíritu de la casilla' },
  { value: 'contar(ocupadas(adyacentes(self)))', label: 'contar(ocupadas(adyacentes(self))) — Aliados vecinos' },
  { value: 'piso(self.vida / 2)', label: 'piso(self.vida / 2) — Mitad de la vida (abajo)' },
  { value: 'techo(self.dano / 2)', label: 'techo(self.dano / 2) — Mitad del daño (arriba)' },
  { value: 'min(self.dano, 9)', label: 'min(self.dano, 9) — Daño topado a 9' },
  { value: 'div(turno.cristales_generados, 2)', label: 'div(turno.cristales_generados, 2) — Mitad entera de cristales' },
  { value: 'mod(turno.numero, 2)', label: 'mod(turno.numero, 2) — Paridad del turno (0 o 1)' },
  { value: '1 * potencia(2, self.compras_accion)', label: '1 * potencia(2, self.compras_accion) — Coste ×2 por compra' },
];

interface PresetOrCustomSelectProps {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  presets: readonly PresetOpcion[];
  placeholder?: string;
  validateAs?: 'expresion' | 'selector' | 'none';
}

export function PresetOrCustomSelect({
  id,
  label,
  value,
  onChange,
  presets,
  placeholder = 'Escribe valor personalizado...',
  validateAs = 'none',
}: PresetOrCustomSelectProps) {
  const esPreset = presets.some((p) => p.value === value);
  const [modoManual, setModoManual] = useState<boolean>(!esPreset && value.length > 0);
  const selectValue = !modoManual && esPreset ? value : '__custom__';

  const checkResult = useMemo(() => {
    const t = value.trim();
    if (!t || validateAs === 'none') return null;
    if (validateAs === 'expresion') {
      const r = parsearExpresion(t);
      return r.ok ? { ok: true, msg: 'Sintaxis válida' } : { ok: false, msg: r.error };
    }
    const r = parsearSelector(t);
    return r.ok ? { ok: true, msg: 'Selector válido' } : { ok: false, msg: r.error };
  }, [value, validateAs]);

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-medium text-slate-700">
        {label}
      </label>
      <select
        id={id}
        value={selectValue}
        onChange={(e) => {
          const v = e.target.value;
          if (v === '__custom__') {
            setModoManual(true);
          } else {
            setModoManual(false);
            onChange(v);
          }
        }}
        className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
      >
        {presets.map((p) => (
          <option key={p.value} value={p.value}>
            {p.label}
          </option>
        ))}
        <option value="__custom__">Ajuste manual personalizado...</option>
      </select>

      {(modoManual || !esPreset) && (
        <input
          aria-label={`${label} (valor personalizado)`}
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
        />
      )}

      {checkResult && (
        <div
          className={`text-[11px] font-medium ${
            checkResult.ok ? 'text-emerald-700' : 'text-red-700'
          }`}
        >
          {checkResult.ok ? '✓ ' : '⚠ '}
          {checkResult.msg}
        </div>
      )}
    </div>
  );
}

interface GuidedNumericOrFormulaProps {
  id: string;
  label?: string;
  value: string;
  onChange: (next: string) => void;
  min?: number;
  max?: number;
  allowEmpty?: boolean;
  emptyLabel?: string;
  extraPresets?: readonly PresetOpcion[];
  compact?: boolean;
}

export function GuidedNumericOrFormula({
  id,
  label,
  value,
  onChange,
  min = 0,
  max = 99,
  allowEmpty = false,
  emptyLabel = 'Valor por defecto del efecto',
  extraPresets = [],
  compact = false,
}: GuidedNumericOrFormulaProps) {
  const trimmed = value.trim();
  const isEmpty = trimmed === '';
  const isPureInt = /^-?\d+$/.test(trimmed);

  const formulaPresets = useMemo(() => {
    const vistos = new Set<string>();
    const combined: PresetOpcion[] = [];
    for (const p of [...extraPresets, ...EXPRESIONES_GUIADAS_COMUNES]) {
      if (!vistos.has(p.value)) {
        vistos.add(p.value);
        combined.push(p);
      }
    }
    return combined;
  }, [extraPresets]);

  const matchesFormulaPreset = formulaPresets.some((p) => p.value === trimmed);
  const [forceManual, setForceManual] = useState<boolean>(false);

  const modoActual: 'vacio' | 'numero' | 'formula' | 'manual' = forceManual
    ? 'manual'
    : allowEmpty && isEmpty
    ? 'vacio'
    : isPureInt
    ? 'numero'
    : matchesFormulaPreset || trimmed === ''
    ? 'formula'
    : 'manual';

  const validacion = useMemo(() => {
    if (allowEmpty && isEmpty) return { ok: true, msg: emptyLabel };
    if (!trimmed) return { ok: false, msg: 'Selecciona un valor o fórmula' };
    const r = parsearExpresion(trimmed);
    return r.ok ? { ok: true, msg: 'Válido' } : { ok: false, msg: r.error };
  }, [allowEmpty, isEmpty, emptyLabel, trimmed]);

  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={id} className="text-xs font-medium text-slate-700">
            {label}
          </label>
          {!compact && (
            <span
              className={`text-[11px] font-medium ${
                validacion.ok ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {validacion.ok ? '✓ ' : '⚠ '}
              {validacion.msg}
            </span>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <select
          id={id}
          aria-label={label ? `${label} (tipo)` : 'Tipo de valor'}
          value={modoActual}
          onChange={(e) => {
            const m = e.target.value as typeof modoActual;
            if (m === 'vacio') {
              setForceManual(false);
              onChange('');
            } else if (m === 'numero') {
              setForceManual(false);
              onChange(isPureInt ? trimmed : String(Math.max(min, 1)));
            } else if (m === 'formula') {
              setForceManual(false);
              onChange(matchesFormulaPreset ? trimmed : formulaPresets[0].value);
            } else {
              setForceManual(true);
            }
          }}
          className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900"
        >
          {allowEmpty && <option value="vacio">{emptyLabel}</option>}
          <option value="numero">Número fijo</option>
          <option value="formula">Atributo / fórmula guiada</option>
          <option value="manual">Expresión manual...</option>
        </select>

        {modoActual === 'numero' && (
          <input
            aria-label={label ? `${label} (número)` : 'Valor numérico'}
            type="number"
            min={min}
            max={max}
            value={isPureInt ? Number(trimmed) : min}
            onChange={(e) => {
              const n = Number(e.target.value);
              const clamped = Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));
              onChange(String(clamped));
            }}
            className="w-20 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md text-slate-900"
          />
        )}

        {modoActual === 'formula' && (
          <select
            aria-label={label ? `${label} (fórmula)` : 'Seleccionar fórmula'}
            value={matchesFormulaPreset ? trimmed : formulaPresets[0].value}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 min-w-[180px] px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md text-slate-900"
          >
            {formulaPresets.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        )}

        {modoActual === 'manual' && (
          <input
            aria-label={label ? `${label} (texto)` : 'Expresión manual'}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Ej. self.vida + 1"
            className="flex-1 min-w-[180px] px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
          />
        )}
      </div>
    </div>
  );
}

interface ExpressionFieldWithChipsProps {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  chips?: readonly { label: string; value: string }[];
  placeholder?: string;
  allowEmpty?: boolean;
}

const DEFAULT_EXPR_CHIPS: ReadonlyArray<{ label: string; value: string }> = [
  { label: 'espíritu propio', value: 'self.espiritu' },
  { label: 'cristales turno', value: 'turno.cristales_generados' },
  { label: 'div(x, 2)', value: 'div(turno.cristales_generados, 2)' },
  { label: 'mod(turno, 2)', value: 'mod(turno.numero, 2)' },
  { label: 'piso(vida/2)', value: 'piso(self.vida / 2)' },
  { label: 'techo(daño/2)', value: 'techo(self.dano / 2)' },
];

export function ExpressionFieldWithChips({
  id,
  label,
  value,
  onChange,
  chips = DEFAULT_EXPR_CHIPS,
  placeholder = 'Ej. self.espiritu + 1',
  allowEmpty = false,
}: ExpressionFieldWithChipsProps) {
  const opcSelect = useMemo(() => {
    const vistos = new Set<string>();
    const res: { value: string; label: string }[] = [];
    for (const c of chips) {
      if (!vistos.has(c.value)) {
        vistos.add(c.value);
        res.push({ value: c.value, label: `${c.label} (${c.value})` });
      }
    }
    for (const g of EXPRESIONES_GUIADAS_COMUNES) {
      if (!vistos.has(g.value)) {
        vistos.add(g.value);
        res.push(g);
      }
    }
    return res;
  }, [chips]);

  const esValorEnLista = opcSelect.some((o) => o.value === value.trim());
  const [mostrarManual, setMostrarManual] = useState<boolean>(
    !esValorEnLista && value.trim().length > 0
  );

  const validacion = useMemo(() => {
    const t = value.trim();
    if (!t) {
      return allowEmpty
        ? { ok: true, msg: 'Usa el valor por defecto del efecto' }
        : { ok: false, msg: 'Selecciona una expresión válida' };
    }
    const r = parsearExpresion(t);
    return r.ok ? { ok: true, msg: 'Expresión válida' } : { ok: false, msg: r.error };
  }, [value, allowEmpty]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-slate-700">
          {label}
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMostrarManual((v) => !v)}
            className="text-[11px] font-medium text-blue-700 hover:text-blue-900 underline"
          >
            {mostrarManual ? 'Ocultar edición manual' : 'Editar manualmente'}
          </button>
          <span
            className={`text-[11px] font-medium ${
              validacion.ok ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {validacion.ok ? '✓ ' : '⚠ '}
            {validacion.msg}
          </span>
        </div>
      </div>

      <select
        id={id}
        value={esValorEnLista ? value.trim() : '__custom__'}
        onChange={(e) => {
          const v = e.target.value;
          if (v === '__custom__') {
            setMostrarManual(true);
          } else {
            onChange(v);
          }
        }}
        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
      >
        {allowEmpty && <option value="">(Valor por defecto)</option>}
        {opcSelect.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
        {!esValorEnLista && value.trim() !== '' && (
          <option value="__custom__">Expresión actual: {value}</option>
        )}
      </select>

      {mostrarManual && (
        <input
          aria-label={`${label} (edición manual)`}
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
        />
      )}

      <div className="flex flex-wrap gap-1.5">
        {chips.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => onChange(c.value)}
            className={`px-2 py-0.5 text-[11px] font-mono border rounded transition-colors ${
              value.trim() === c.value
                ? 'bg-blue-50 text-blue-800 border-blue-300'
                : 'text-slate-700 bg-slate-100 hover:bg-slate-200 border-slate-200'
            }`}
            title={c.value}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const PRESETS_MODIFICA_UI: readonly PresetOpcion[] = [
  { value: 'dano = self.vida', label: 'dano = self.vida (daño igual a vida actual)' },
  { value: 'dano = 0', label: 'dano = 0 (anula el daño entrante)' },
  { value: 'absorber(objetivo.blindaje)', label: 'absorber(objetivo.blindaje) (el blindaje absorbe primero)' },
  { value: 'dano = dano + self.espiritu', label: 'dano = dano + self.espiritu (suma espíritu propio)' },
  { value: 'dano = max(0, dano - 1)', label: 'dano = max(0, dano - 1) (reduce 1 de daño)' },
  { value: 'coste = max(0, coste - 1)', label: 'coste = max(0, coste - 1) (descuento de 1 cristal)' },
  { value: 'coste_fusion = max(0, coste_fusion - 1)', label: 'coste_fusion = max(0, coste_fusion - 1)' },
  { value: 'cantidad = cantidad + 1', label: 'cantidad = cantidad + 1 (suma 1 a la cantidad)' },
];

const VALORES_MODIFICA_GUIADOS: readonly PresetOpcion[] = [
  { value: '0', label: '0' },
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '3', label: '3' },
  { value: 'self.vida', label: 'self.vida (vida actual)' },
  { value: 'self.dano', label: 'self.dano (daño actual)' },
  { value: 'self.blindaje', label: 'self.blindaje (blindaje actual)' },
  { value: 'self.espiritu', label: 'self.espiritu (espíritu propio)' },
  { value: 'turno.cristales_generados', label: 'turno.cristales_generados' },
  { value: 'piso(self.vida / 2)', label: 'piso(self.vida / 2)' },
];

type ModoOpModifica = 'fijar' | 'sumar' | 'restar' | 'absorber';

function descomponerModifica(expr: string): {
  objetivo: ObjetivoModifica;
  op: ModoOpModifica;
  valor: string;
} {
  const t = expr.trim();
  if (/^absorber\(/i.test(t)) {
    return { objetivo: 'dano', op: 'absorber', valor: '1' };
  }
  const m = t.match(/^([a-z_]+)\s*=\s*(.+)$/i);
  if (!m) return { objetivo: 'dano', op: 'fijar', valor: 'self.vida' };
  const objRaw = m[1].toLowerCase() as ObjetivoModifica;
  const objetivo: ObjetivoModifica = (OBJETIVOS_MODIFICA as readonly string[]).includes(
    objRaw
  )
    ? objRaw
    : 'dano';
  const rhs = m[2].trim();

  const mResta = rhs.match(
    new RegExp(`^max\\(\\s*0\\s*,\\s*${objetivo}\\s*-\\s*(.+)\\)$`, 'i')
  );
  if (mResta) {
    return { objetivo, op: 'restar', valor: mResta[1].trim() };
  }
  const mSuma = rhs.match(new RegExp(`^${objetivo}\\s*\\+\\s*(.+)$`, 'i'));
  if (mSuma) {
    return { objetivo, op: 'sumar', valor: mSuma[1].trim() };
  }
  return { objetivo, op: 'fijar', valor: rhs };
}

function componerModifica(
  objetivo: ObjetivoModifica,
  op: ModoOpModifica,
  valor: string
): string {
  const v = valor.trim() || '1';
  if (op === 'absorber') return 'absorber(objetivo.blindaje)';
  if (op === 'sumar') return `${objetivo} = ${objetivo} + ${v}`;
  if (op === 'restar') return `${objetivo} = max(0, ${objetivo} - ${v})`;
  return `${objetivo} = ${v}`;
}

export function GuidedModificaBuilder({
  id,
  value,
  onChange,
  hook,
}: {
  id: string;
  value: string;
  onChange: (next: string) => void;
  hook: HookModificador;
}) {
  const { objetivo, op, valor } = useMemo(() => descomponerModifica(value), [value]);
  const [mostrarManual, setMostrarManual] = useState(false);

  const esPreset = PRESETS_MODIFICA_UI.some((p) => p.value === value.trim());
  const validacion = useMemo(() => validarSintaxisModifica(value), [value]);

  const defaultObjHook: ObjetivoModifica =
    hook === 'coste.calcular' ? 'coste' : 'dano';

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-slate-700">
          Operación de interceptación (modifica)
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMostrarManual((v) => !v)}
            className="text-[11px] font-medium text-blue-700 hover:text-blue-900 underline"
          >
            {mostrarManual ? 'Ocultar edición manual' : 'Editar manualmente'}
          </button>
          <span
            className={`text-[11px] font-medium ${
              validacion.ok ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {validacion.ok ? '✓ Válida' : `⚠ ${validacion.error}`}
          </span>
        </div>
      </div>

      <select
        id={id}
        value={esPreset ? value.trim() : '__builder__'}
        onChange={(e) => {
          if (e.target.value !== '__builder__') {
            onChange(e.target.value);
          } else {
            onChange(`${defaultObjHook} = max(0, ${defaultObjHook} - 1)`);
          }
        }}
        className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
      >
        {PRESETS_MODIFICA_UI.map((p) => (
          <option key={p.value} value={p.value}>
            {p.label}
          </option>
        ))}
        {!esPreset && (
          <option value="__builder__">Constructor guiado ({value})</option>
        )}
      </select>

      {/* Constructor visual de 3 pasos sin escritura manual */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
        <div>
          <label
            htmlFor={`${id}-obj`}
            className="block text-[11px] text-slate-600 mb-1"
          >
            Campo a interceptar
          </label>
          <select
            id={`${id}-obj`}
            value={objetivo}
            disabled={op === 'absorber'}
            onChange={(e) =>
              onChange(componerModifica(e.target.value as ObjetivoModifica, op, valor))
            }
            className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md disabled:opacity-50"
          >
            {OBJETIVOS_MODIFICA.map((obj) => (
              <option key={obj} value={obj}>
                {obj}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${id}-op`}
            className="block text-[11px] text-slate-600 mb-1"
          >
            Operación
          </label>
          <select
            id={`${id}-op`}
            value={op}
            onChange={(e) =>
              onChange(componerModifica(objetivo, e.target.value as ModoOpModifica, valor))
            }
            className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
          >
            <option value="fijar">Fijar (=)</option>
            <option value="sumar">Sumar (+ N)</option>
            <option value="restar">Restar (- N sin bajar de 0)</option>
            <option value="absorber">Absorber con blindaje</option>
          </select>
        </div>

        <div>
          <label
            htmlFor={`${id}-val`}
            className="block text-[11px] text-slate-600 mb-1"
          >
            Valor o atributo
          </label>
          {op === 'absorber' ? (
            <div className="px-2 py-1.5 text-xs font-mono text-slate-600 bg-white border border-slate-200 rounded-md">
              objetivo.blindaje
            </div>
          ) : (
            <select
              id={`${id}-val`}
              value={
                VALORES_MODIFICA_GUIADOS.some((v) => v.value === valor)
                  ? valor
                  : '__custom__'
              }
              onChange={(e) => {
                if (e.target.value !== '__custom__') {
                  onChange(componerModifica(objetivo, op, e.target.value));
                }
              }}
              className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md"
            >
              {VALORES_MODIFICA_GUIADOS.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
              {!VALORES_MODIFICA_GUIADOS.some((v) => v.value === valor) && (
                <option value="__custom__">{valor}</option>
              )}
            </select>
          )}
        </div>
      </div>

      {mostrarManual && (
        <input
          aria-label="Operación modifica manual"
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900"
        />
      )}
    </div>
  );
}
