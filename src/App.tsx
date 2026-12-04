import { useState } from 'react';
import { ConceptualVocabularyView } from './components/ConceptualVocabularyView';
import { VisualEditorSimulator } from './components/VisualEditorSimulator';
import { VocabularyExplorer } from './components/VocabularyExplorer';
import { CatalogInspector } from './components/CatalogInspector';
import { ValidatorAndGeometry } from './components/ValidatorAndGeometry';
import { ExtensionContractView } from './components/ExtensionContractView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';

type VistaActiva =
  | 'concepto'
  | 'editor'
  | 'diccionario'
  | 'catalogo'
  | 'validador';

export default function App() {
  const [vista, setVista] = useState<VistaActiva>('concepto');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Barra superior siguiendo el contrato de 3 zonas */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-6">
          <a
            href="#concepto"
            onClick={(e) => {
              e.preventDefault();
              setVista('concepto');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Ositos de Goma
          </a>

          <nav
            aria-label="Navegación principal"
            className="flex items-center gap-6 overflow-x-auto"
          >
            {(
              [
                { id: 'concepto', label: 'Concepto' },
                { id: 'editor', label: 'Editor visual' },
                { id: 'diccionario', label: 'Diccionario' },
                { id: 'catalogo', label: 'Catálogo rueda' },
                { id: 'validador', label: 'Validador y áreas' },
              ] as const
            ).map((navItem) => (
              <button
                key={navItem.id}
                type="button"
                onClick={() => setVista(navItem.id)}
                aria-current={vista === navItem.id ? 'page' : undefined}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  vista === navItem.id
                    ? 'text-blue-700 border-blue-700'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {navItem.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setVista('editor')}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Abrir editor
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
            Vocabulario del Motor
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Modelo conceptual, gramática de composición, editor visual de
            parámetros, exportación sin dependencias y diccionario completo.
          </p>
        </div>

        {vista === 'concepto' && (
          <div className="space-y-8">
            <ConceptualVocabularyView
              onAbrirEditor={() => setVista('editor')}
            />
            <ExtensionContractView />
          </div>
        )}
        {vista === 'editor' && <VisualEditorSimulator />}
        {vista === 'diccionario' && <VocabularyExplorer />}
        {vista === 'catalogo' && <CatalogInspector />}
        {vista === 'validador' && <ValidatorAndGeometry />}
      </main>
      <OfflineIndicator />
    </div>
  );
}
