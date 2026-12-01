import { ArrowRight, Calculator, Compass, Wrench } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LinkedInFeedShowcase } from '../components/LinkedInFeedShowcase';
import { SeoHead } from '../components/SeoHead';
import { COMPRESSOR_CATALOG } from '../data/compressors';

export function HomePage() {
  const { language, navigate, t, formatFlowRange, formatPressureRange } = useApp();

  const featuredSystems = COMPRESSOR_CATALOG.slice(0, 4);

  return (
    <div>
      <SeoHead
        title="NajdAir Industrial – Saudi Compressed Air Systems & Service Network"
        description="Industrial air compressors rated for 55°C Saudi ambient conditions, SAR efficiency calculators, and certified KSA service technicians."
        canonicalPath="/"
      />

      {/* Homepage Header LinkedIn Showcase */}
      <LinkedInFeedShowcase />

      {/* Hero Split Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs sm:text-sm font-semibold text-sky-700 tracking-wide">
                {t.hero.eyebrow}
              </p>

              <h1 className="text-[clamp(2.1rem,3.6vw,3.35rem)] font-bold text-slate-900 leading-[1.12] tracking-tight text-balance">
                {t.hero.title}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                {t.hero.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/technicians')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Compass className="w-4 h-4" />
                  <span>{t.hero.ctaPrimary}</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/compressors')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{t.hero.ctaSecondary}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] lg:min-h-[400px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/hero_ksa_compressor_plant_1796068307319.jpg"
                  alt={
                    language === 'ar'
                      ? 'غرفة ضواغط هواء صناعية في المملكة العربية السعودية'
                      : 'Industrial compressed air plant room engineered for Saudi Arabian ambient conditions'
                  }
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Engineering Benchmark Strip */}
          <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="text-xs font-medium text-slate-500">{t.metrics.ambientLabel}</div>
              <div className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {t.metrics.ambientVal}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">{t.metrics.ambientSub}</div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-500">{t.metrics.tariffLabel}</div>
              <div className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {t.metrics.tariffVal}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">{t.metrics.tariffSub}</div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-500">{t.metrics.purityLabel}</div>
              <div className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {t.metrics.purityVal}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">{t.metrics.puritySub}</div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-500">{t.metrics.coverageLabel}</div>
              <div className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {t.metrics.coverageVal}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">{t.metrics.coverageSub}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 01: Compressor Catalog Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-slate-200">
          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {t.home.catalogTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
              {t.home.catalogSub}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/compressors')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t.home.viewAllCatalog}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredSystems.map((sys) => (
            <article
              key={sys.id}
              onClick={() => navigate(`/compressors/${sys.slug}`)}
              className="group bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-sky-500 transition-colors cursor-pointer flex flex-col"
            >
              <div className="aspect-[4/3] bg-slate-100 overflow-hidden border-b border-slate-200">
                {sys.imageUrl ? (
                  <img
                    src={sys.imageUrl}
                    alt={language === 'ar' ? sys.nameAr : sys.nameEn}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-mono">
                    {sys.ambientRatingC}°C Rated
                  </div>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums mb-1.5">
                    {sys.ambientRatingC}°C Ambient · {sys.sectors[0]}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-sky-700 transition-colors">
                    {language === 'ar' ? sys.nameAr : sys.nameEn}
                  </h3>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-600 font-mono tabular-nums">
                  <div className="flex justify-between">
                    <span>{language === 'ar' ? 'التدفق' : 'Flow'}</span>
                    <span className="font-semibold text-slate-900">
                      {formatFlowRange(sys.flowM3MinMin, sys.flowM3MinMax)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{language === 'ar' ? 'الضغط' : 'Pressure'}</span>
                    <span className="font-semibold text-slate-900">
                      {formatPressureRange(sys.pressureBarMin, sys.pressureBarMax)}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Section 02 & 03: Asymmetric Calculators & Service Locator Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 bg-slate-900 text-white rounded-xl p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-400">
                <Calculator className="w-4 h-4" />
                <span>{language === 'ar' ? 'تدقيق الطاقة بالريال' : 'SAR Energy Audit Suite'}</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight">{t.home.calcTitle}</h2>
              <p className="text-sm text-slate-300 leading-relaxed">{t.home.calcSub}</p>
            </div>

            <div className="grid grid-cols-3 gap-4 py-4 border-y border-slate-800 text-xs font-mono tabular-nums">
              <div>
                <div className="text-slate-400">{language === 'ar' ? 'هبوط الضغط' : 'Pipe ΔP'}</div>
                <div className="text-base font-bold text-white mt-1">Darcy-Weisbach</div>
              </div>
              <div>
                <div className="text-slate-400">{language === 'ar' ? 'تسرب ٣ ملم' : '3mm Leak @ 7 Bar'}</div>
                <div className="text-base font-bold text-amber-400 mt-1">6,540 SAR/yr</div>
              </div>
              <div>
                <div className="text-slate-400">{language === 'ar' ? 'خفض ١ بار' : '-1 Bar Drop'}</div>
                <div className="text-base font-bold text-emerald-400 mt-1">~6.5% kWh</div>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => navigate('/calculators')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-900 bg-white hover:bg-sky-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.home.openCalculators}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700">
                <Wrench className="w-4 h-4" />
                <span>{language === 'ar' ? 'شبكة الخدمة الميدانية' : 'KSA Hybrid Field Network'}</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                {t.home.techTitle}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">{t.home.techSub}</p>
            </div>

            <div className="py-4 border-y border-slate-100 text-xs text-slate-600 space-y-2">
              <div>
                <strong className="text-slate-900">
                  {language === 'ar' ? 'المدن الصناعية المغطاة:' : 'Industrial Corridors:'}
                </strong>{' '}
                Riyadh 2nd Industrial · Jubail 2 · Dammam MODON · Al Khobar · Jeddah 3rd · Yanbu · NEOM · Qassim
              </div>
              <div>
                <strong className="text-slate-900">
                  {language === 'ar' ? 'العلامات التجارية:' : 'Serviced OEM Brands:'}
                </strong>{' '}
                Atlas Copco · Ingersoll Rand · Kaeser · Sullair · Gardner Denver
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/technicians')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.home.openDirectory}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/technicians/register')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.home.registerTech}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
