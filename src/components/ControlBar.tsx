import { Globe, Gauge } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ControlBar() {
  const { language, setLanguage, unitSystem, setUnitSystem, t } = useApp();

  return (
    <div className="bg-slate-50 border-b border-slate-200 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="font-medium text-slate-800 whitespace-nowrap shrink-0">
            {language === 'ar' ? 'المملكة العربية السعودية · ٥٥°م' : 'Kingdom of Saudi Arabia · 55°C Spec'}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="whitespace-nowrap shrink-0 font-mono tabular-nums">
            {t.controls.currency}: SAR
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Unit System Segmented Control */}
          <div
            className="inline-flex items-center p-0.5 bg-slate-200/75 rounded-lg"
            role="group"
            aria-label="Unit system"
          >
            <Gauge className="w-3.5 h-3.5 text-slate-500 mx-2 shrink-0" />
            <button
              type="button"
              onClick={() => setUnitSystem('metric')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                unitSystem === 'metric'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.controls.metric}
            </button>
            <button
              type="button"
              onClick={() => setUnitSystem('imperial')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                unitSystem === 'imperial'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.controls.imperial}
            </button>
          </div>

          {/* Language Switcher */}
          <div
            className="inline-flex items-center p-0.5 bg-slate-200/75 rounded-lg"
            role="group"
            aria-label="Language"
          >
            <Globe className="w-3.5 h-3.5 text-slate-500 mx-2 shrink-0" />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'en'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ar')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'ar'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              العربية
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
