import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, SlidersHorizontal, Wrench } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';
import { COMPRESSOR_CATALOG } from '../data/compressors';
import type { CompressorCategory, CompressorSystem, SectorType } from '../types/domain';

interface CatalogPageProps {
  slug?: string;
}

const SECTORS: Array<'All' | SectorType> = [
  'All',
  'Oil & Gas',
  'Petrochemicals',
  'Manufacturing',
  'Food & Pharma',
];

const CATEGORIES: Array<{ id: 'all' | CompressorCategory; labelEn: string; labelAr: string }> = [
  { id: 'all', labelEn: 'All Systems', labelAr: 'جميع الأنظمة' },
  { id: 'rotary-screw-vsd', labelEn: 'Rotary Screw VSD', labelAr: 'لولبي متغير السرعة' },
  { id: 'rotary-screw-fixed', labelEn: 'Rotary Screw Fixed', labelAr: 'لولبي ثابت السرعة' },
  { id: 'oil-free', labelEn: 'Oil-Free Scroll & Tooth', labelAr: 'خالٍ من الزيت' },
  { id: 'reciprocating', labelEn: 'Reciprocating Piston', labelAr: 'مكبسي / ترددي' },
  { id: 'centrifugal', labelEn: 'Centrifugal Turbo', labelAr: 'طارد مركزي' },
  { id: 'portable-diesel', labelEn: 'Portable Diesel', labelAr: 'ديزل متنقل' },
  { id: 'dryers', labelEn: 'Air Dryers', labelAr: 'مجففات الهواء' },
  { id: 'filters-receivers', labelEn: 'Filters & Receivers', labelAr: 'فلاتر وخزانات' },
];

function TechnicalSchematicSvg({ category }: { category: CompressorCategory }) {
  return (
    <svg
      viewBox="0 0 360 220"
      className="w-full h-full bg-slate-50 text-slate-700"
      aria-label={`Technical schematic for ${category}`}
    >
      <defs>
        <pattern id="gridPattern" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth="0.8" />
        </pattern>
      </defs>
      <rect width="360" height="220" fill="url(#gridPattern)" />
      {/* Inlet Filter */}
      <rect x="28" y="88" width="42" height="44" rx="4" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
      <text x="49" y="114" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#0f172a">INLET</text>
      <line x1="70" y1="110" x2="105" y2="110" stroke="#0284c7" strokeWidth="2.5" />
      {/* Compression Stage */}
      <circle cx="145" cy="110" r="38" fill="#0f172a" />
      <circle cx="145" cy="110" r="24" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="4 3" />
      <text x="145" y="113" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#ffffff">STAGE</text>
      {/* Discharge to Cooler */}
      <line x1="183" y1="110" x2="220" y2="110" stroke="#d97706" strokeWidth="2.5" />
      <rect x="220" y="78" width="46" height="64" rx="4" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
      <line x1="228" y1="92" x2="258" y2="92" stroke="#94a3b8" strokeWidth="1.2" />
      <line x1="228" y1="104" x2="258" y2="104" stroke="#94a3b8" strokeWidth="1.2" />
      <line x1="228" y1="116" x2="258" y2="116" stroke="#94a3b8" strokeWidth="1.2" />
      <line x1="228" y1="128" x2="258" y2="128" stroke="#94a3b8" strokeWidth="1.2" />
      <text x="243" y="156" textAnchor="middle" fontSize="8" fontFamily="monospace" fill="#475569">55°C COOLER</text>
      {/* Receiver */}
      <line x1="266" y1="110" x2="292" y2="110" stroke="#0284c7" strokeWidth="2.5" />
      <rect x="292" y="64" width="38" height="92" rx="14" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
      <text x="311" y="113" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#0369a1">AIR</text>
    </svg>
  );
}

function CompressorDetailView({
  system,
  onBack,
}: {
  system: CompressorSystem;
  onBack: () => void;
}) {
  const { language, navigate, formatFlowRange, formatPressureRange, formatPowerRange } = useApp();
  const name = language === 'ar' ? system.nameAr : system.nameEn;
  const subtitle = language === 'ar' ? system.subtitleAr : system.subtitleEn;
  const desc = language === 'ar' ? system.descriptionAr : system.descriptionEn;
  const highlights = language === 'ar' ? system.ksaHighlightsAr : system.ksaHighlightsEn;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SeoHead
        title={`${system.nameEn} – NajdAir Industrial`}
        description={system.descriptionEn.slice(0, 155)}
        canonicalPath={`/compressors/${system.slug}`}
      />

      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        <span>{language === 'ar' ? 'العودة إلى الكتالوج' : 'Back to Catalog'}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-white">
            {system.imageUrl ? (
              <img
                src={system.imageUrl}
                alt={name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <TechnicalSchematicSvg category={system.category} />
            )}
          </div>
          {system.imageUrl && (
            <div className="rounded-xl overflow-hidden border border-slate-200 h-44">
              <TechnicalSchematicSvg category={system.category} />
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <div className="text-xs font-mono text-sky-700 mb-2">
              {system.ambientRatingC}°C KSA Spec · {system.sectors.join(' · ')}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {name}
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-500">{subtitle}</p>
          </div>

          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{desc}</p>

          {/* Spec Table */}
          <div className="border-t border-b border-slate-200 divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-slate-500">{language === 'ar' ? 'نطاق القدرة' : 'Motor Power'}</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {formatPowerRange(system.powerKwMin, system.powerKwMax)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-slate-500">{language === 'ar' ? 'معدل التدفق (FAD)' : 'Free Air Delivery'}</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {formatFlowRange(system.flowM3MinMin, system.flowM3MinMax)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-slate-500">{language === 'ar' ? 'ضغط التشغيل' : 'Operating Pressure'}</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {formatPressureRange(system.pressureBarMin, system.pressureBarMax)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-slate-500">{language === 'ar' ? 'التحمل الحراري المحيط' : 'Max Ambient Temp'}</span>
              <span className="font-mono tabular-nums font-semibold text-amber-700">
                {system.ambientRatingC}°C Continuous
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-slate-500">{language === 'ar' ? 'معيار نقاء الهواء' : 'Air Quality Class'}</span>
              <span className="font-medium text-slate-900">{system.oilClass}</span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-slate-500">{language === 'ar' ? 'نظام التبريد' : 'Cooling Architecture'}</span>
              <span className="font-medium text-slate-900">
                {language === 'ar' ? system.coolingTypeAr : system.coolingTypeEn}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-slate-500">{language === 'ar' ? 'فترة الصيانة' : 'PM Interval'}</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {system.maintenanceIntervalHours.toLocaleString()} hrs
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900">
              {language === 'ar'
                ? 'مواصفات التشغيل في البيئة السعودية:'
                : 'Saudi Climate & Industrial Specifications:'}
            </h2>
            <ul className="space-y-2">
              {highlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <Check className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/technicians')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg transition-colors cursor-pointer"
            >
              <Wrench className="w-4 h-4" />
              <span>
                {language === 'ar'
                  ? 'ابحث عن فني معتمد لهذا النظام'
                  : 'Find Certified KSA Technician'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/calculators')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <span>{language === 'ar' ? 'احسب كفاءة الشبكة' : 'Run Efficiency Audit'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CatalogPage({ slug }: CatalogPageProps) {
  const {
    language,
    unitSystem,
    navigate,
    formatFlowRange,
    formatPressureRange,
    formatPowerRange,
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<'all' | CompressorCategory>('all');
  const [selectedSector, setSelectedSector] = useState<'All' | SectorType>('All');
  const [requiredFlowM3, setRequiredFlowM3] = useState<number>(0);
  const [requiredPressureBar, setRequiredPressureBar] = useState<number>(0);
  const [highAmbientOnly, setHighAmbientOnly] = useState<boolean>(false);

  if (slug) {
    const found = COMPRESSOR_CATALOG.find((c) => c.slug === slug);
    if (found) {
      return <CompressorDetailView system={found} onBack={() => navigate('/compressors')} />;
    }
  }

  const filtered = useMemo(() => {
    return COMPRESSOR_CATALOG.filter((sys) => {
      if (selectedCategory !== 'all' && sys.category !== selectedCategory) return false;
      if (selectedSector !== 'All' && !sys.sectors.includes(selectedSector)) return false;
      if (requiredFlowM3 > 0 && sys.flowM3MinMax < requiredFlowM3) return false;
      if (requiredPressureBar > 0 && sys.pressureBarMax < requiredPressureBar) return false;
      if (highAmbientOnly && sys.ambientRatingC < 52) return false;
      return true;
    });
  }, [selectedCategory, selectedSector, requiredFlowM3, requiredPressureBar, highAmbientOnly]);

  const flowDisplayValue =
    unitSystem === 'metric' ? requiredFlowM3 : Math.round(requiredFlowM3 * 35.3147);
  const pressureDisplayValue =
    unitSystem === 'metric' ? requiredPressureBar : Math.round(requiredPressureBar * 14.5038);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SeoHead
        title="Air Compressors & Dryers Catalog (55°C KSA Spec) – NajdAir Industrial"
        description="Compare VSD rotary screw, Class 0 oil-free, centrifugal turbo, portable diesel compressors, and desiccant air dryers rated for 55°C Saudi ambient conditions."
        canonicalPath="/compressors"
      />

      <div className="space-y-2 pb-6 border-b border-slate-200">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
          {language === 'ar'
            ? 'كتالوج ضواغط الهواء ومعالجة الهواء الصناعية'
            : 'Industrial Air Compressor & Treatment Catalog'}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-3xl">
          {language === 'ar'
            ? 'قارن جميع أنواع الضواغط ومجففات الهواء المصممة للعمل في درجات حرارة ٥٠–٥٥ درجة مئوية حسب التدفق والضغط والقطاع الصناعي.'
            : 'Filter all compressor architectures and air treatment equipment engineered for 50°C–55°C Saudi industrial environments.'}
        </p>
      </div>

      {/* Left-Hand Category Panel + Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside
          aria-label={language === 'ar' ? 'تصنيفات الأنظمة' : 'System Categories'}
          className="lg:col-span-3 lg:sticky lg:top-20 bg-white border border-slate-200 rounded-xl p-2.5 flex flex-col gap-1"
        >
          <div className="px-3 py-1.5 text-xs font-semibold text-slate-500">
            {language === 'ar' ? 'تصنيفات الأنظمة' : 'System Categories'}
          </div>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`w-full text-start px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap truncate cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {language === 'ar' ? cat.labelAr : cat.labelEn}
            </button>
          ))}
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {/* Engineering Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-5 items-end">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {language === 'ar' ? 'القطاع الصناعي' : 'Industrial Sector'}
          </label>
          <select
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value as 'All' | SectorType)}
            className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
          >
            {SECTORS.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
            <span>
              {language === 'ar' ? 'الحد الأدنى للتدفق' : 'Min Required Flow'}
            </span>
            <span className="font-mono tabular-nums text-sky-700">
              {requiredFlowM3 === 0
                ? language === 'ar'
                  ? 'الكل'
                  : 'Any'
                : unitSystem === 'metric'
                ? `${flowDisplayValue} m³/min`
                : `${flowDisplayValue} CFM`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={60}
            step={1}
            value={requiredFlowM3}
            onChange={(e) => setRequiredFlowM3(Number(e.target.value))}
            className="w-full accent-sky-600 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
            <span>
              {language === 'ar' ? 'ضغط التشغيل المطلوب' : 'Target Pressure'}
            </span>
            <span className="font-mono tabular-nums text-sky-700">
              {requiredPressureBar === 0
                ? language === 'ar'
                  ? 'الكل'
                  : 'Any'
                : unitSystem === 'metric'
                ? `${pressureDisplayValue} Bar`
                : `${pressureDisplayValue} PSI`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={40}
            step={1}
            value={requiredPressureBar}
            onChange={(e) => setRequiredPressureBar(Number(e.target.value))}
            className="w-full accent-sky-600 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={highAmbientOnly}
              onChange={(e) => setHighAmbientOnly(e.target.checked)}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-600"
            />
            <span>
              {language === 'ar' ? 'تصنيف ٥٢°م – ٥٥°م فقط' : '52°C–55°C Desert Spec'}
            </span>
          </label>

          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSelectedSector('All');
              setRequiredFlowM3(0);
              setRequiredPressureBar(0);
              setHighAmbientOnly(false);
            }}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 underline cursor-pointer"
          >
            {language === 'ar' ? 'إعادة ضبط' : 'Reset'}
          </button>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>
            {filtered.length} {language === 'ar' ? 'أنظمة مطابقة' : 'matching systems'}
          </span>
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">
            {language === 'ar'
              ? 'لا توجد أنظمة مطابقة لمعايير التصفية الحالية'
              : 'No compressor systems match those exact flow/pressure thresholds'}
          </p>
          <p className="text-sm text-slate-600">
            {language === 'ar'
              ? 'جرّب تقليل الحد الأدنى للتدفق أو إعادة ضبط الفلاتر.'
              : 'Adjust the flow/pressure sliders or reset filters to view all 8 industrial categories.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((sys) => (
            <article
              key={sys.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-sky-500 transition-colors"
            >
              <div>
                <div className="aspect-[4/3] bg-slate-100 border-b border-slate-200 overflow-hidden">
                  {sys.imageUrl ? (
                    <img
                      src={sys.imageUrl}
                      alt={language === 'ar' ? sys.nameAr : sys.nameEn}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <TechnicalSchematicSvg category={sys.category} />
                  )}
                </div>

                <div className="p-5 space-y-3">
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    {sys.ambientRatingC}°C Rated · {sys.sectors.join(' / ')}
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {language === 'ar' ? sys.nameAr : sys.nameEn}
                  </h2>
                  <p className="text-xs font-medium text-sky-700">
                    {language === 'ar' ? sys.subtitleAr : sys.subtitleEn}
                  </p>
                  <p className="text-sm text-slate-600 line-clamp-2">
                    {language === 'ar' ? sys.descriptionAr : sys.descriptionEn}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 space-y-4">
                <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs font-mono tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-500">{language === 'ar' ? 'القدرة' : 'Power'}</span>
                    <span className="font-semibold text-slate-900">
                      {formatPowerRange(sys.powerKwMin, sys.powerKwMax)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">{language === 'ar' ? 'التدفق' : 'Flow'}</span>
                    <span className="font-semibold text-slate-900">
                      {formatFlowRange(sys.flowM3MinMin, sys.flowM3MinMax)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">{language === 'ar' ? 'الضغط' : 'Pressure'}</span>
                    <span className="font-semibold text-slate-900">
                      {formatPressureRange(sys.pressureBarMin, sys.pressureBarMax)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/compressors/${sys.slug}`)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg transition-colors cursor-pointer"
                >
                  <span>{language === 'ar' ? 'عرض المواصفات الفنية' : 'View Technical Datasheet'}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
