import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';

type CalcTab = 'pressure-drop' | 'leakage-sar' | 'power-savings';

const PIPE_ROUGHNESS_MM: Record<string, { labelEn: string; labelAr: string; roughness: number }> = {
  aluminum: { labelEn: 'Modular Aluminum Piping', labelAr: 'أنابيب الألمنيوم المعيارية', roughness: 0.005 },
  stainless: { labelEn: 'Stainless Steel (304/316)', labelAr: 'فولاذ مقاوم للصدأ', roughness: 0.015 },
  galvanized: { labelEn: 'Galvanized Steel', labelAr: 'حديد مجلفن', roughness: 0.15 },
  blackiron: { labelEn: 'Black Iron / Carbon Steel', labelAr: 'حديد أسود / صلب كربوني', roughness: 0.25 },
};

export function CalculatorsPage() {
  const { language, unitSystem } = useApp();
  const [activeTab, setActiveTab] = useState<CalcTab>('leakage-sar');

  // 1. Pipe Pressure Drop State (stored internally in Metric)
  const [pipeMaterial, setPipeMaterial] = useState<string>('aluminum');
  const [pipeDiameterMm, setPipeDiameterMm] = useState<number>(50);
  const [pipeLengthM, setPipeLengthM] = useState<number>(120);
  const [pipeFlowM3Min, setPipeFlowM3Min] = useState<number>(12);
  const [pipePressureBar, setPipePressureBar] = useState<number>(7.5);
  const [fittingsCount, setFittingsCount] = useState<number>(8);

  // 2. Air Leakage State
  const [leakDiameterMm, setLeakDiameterMm] = useState<number>(3);
  const [leakCount, setLeakCount] = useState<number>(5);
  const [leakPressureBar, setLeakPressureBar] = useState<number>(7.5);
  const [operatingHoursYear, setOperatingHoursYear] = useState<number>(8000);
  const [specificPowerKwPerM3, setSpecificPowerKwPerM3] = useState<number>(6.5);
  const [tariffSarKwh, setTariffSarKwh] = useState<number>(0.18);

  // 3. Pressure Reduction & Specific Power Savings State
  const [plantFlowM3Min, setPlantFlowM3Min] = useState<number>(28);
  const [installedPowerKw, setInstalledPowerKw] = useState<number>(185);
  const [currentPressureBar, setCurrentPressureBar] = useState<number>(8.5);
  const [targetPressureBar, setTargetPressureBar] = useState<number>(7.0);
  const [leakRecoveryPct, setLeakRecoveryPct] = useState<number>(75);

  // Calculations 1: Pipe Pressure Drop (Compressed air Darcy-Weisbach approximation)
  const pipeResults = useMemo(() => {
    const dM = Math.max(0.01, pipeDiameterMm / 1000);
    const pAbsBar = Math.max(1.1, pipePressureBar + 1.013);
    const qActualM3s = (pipeFlowM3Min / 60) * (1.013 / pAbsBar);
    const area = Math.PI * (dM / 2) * (dM / 2);
    const velocityMs = qActualM3s / area;

    // Equivalent length for elbows/tees/valves (~30 * diameter per fitting)
    const eqLengthM = pipeLengthM + fittingsCount * 30 * dM;
    const roughnessMm = PIPE_ROUGHNESS_MM[pipeMaterial]?.roughness ?? 0.045;
    const relRoughness = (roughnessMm / 1000) / dM;
    // Swamee-Jain friction factor approximation for turbulent compressed air
    const reynolds = Math.max(4000, (velocityMs * dM * pAbsBar * 1.2) / 1.85e-5);
    const friction =
      0.25 /
      Math.pow(Math.log10(relRoughness / 3.7 + 5.74 / Math.pow(reynolds, 0.9)), 2);

    const rho = 1.204 * (pAbsBar / 1.013);
    const deltaPa = friction * (eqLengthM / dM) * (0.5 * rho * velocityMs * velocityMs);
    const deltaBar = deltaPa / 100000;
    const deltaPsi = deltaBar * 14.5038;

    return {
      velocityMs,
      eqLengthM,
      deltaBar,
      deltaPsi,
      acceptable: deltaBar <= 0.3,
    };
  }, [pipeMaterial, pipeDiameterMm, pipeLengthM, pipeFlowM3Min, pipePressureBar, fittingsCount]);

  // Calculations 2: Air Leakage Flow & SAR Cost (sonic orifice flow)
  const leakResults = useMemo(() => {
    const pAbsBar = Math.max(1.5, leakPressureBar + 1.013);
    const dMm = Math.max(0.5, leakDiameterMm);
    const orificeAreaMm2 = Math.PI * Math.pow(dMm / 2, 2);
    // Standard compressed air sonic discharge formula (Cd = 0.72) -> m3/min FAD per single hole
    const singleHoleM3Min = 0.0086 * orificeAreaMm2 * pAbsBar;
    const totalLeakM3Min = singleHoleM3Min * Math.max(1, leakCount);
    const totalLeakCfm = totalLeakM3Min * 35.3147;
    const wastedKw = totalLeakM3Min * specificPowerKwPerM3;
    const annualKwh = wastedKw * operatingHoursYear;
    const annualCostSar = annualKwh * tariffSarKwh;
    const co2Tons = (annualKwh * 0.65) / 1000; // KSA grid emission factor approx 0.65 kg/kWh

    return {
      totalLeakM3Min,
      totalLeakCfm,
      wastedKw,
      annualKwh,
      annualCostSar,
      co2Tons,
    };
  }, [leakDiameterMm, leakCount, leakPressureBar, operatingHoursYear, specificPowerKwPerM3, tariffSarKwh]);

  // Calculations 3: Pressure Reduction & Specific Power Savings
  const savingsResults = useMemo(() => {
    const specificPower = plantFlowM3Min > 0 ? installedPowerKw / plantFlowM3Min : 0;
    const barReduction = Math.max(0, currentPressureBar - targetPressureBar);
    // ~6.5% energy reduction per 1 Bar reduction
    const pressureSavingsPct = Math.min(35, barReduction * 6.5);
    const pressureSavedKw = installedPowerKw * (pressureSavingsPct / 100);
    const pressureSavedKwh = pressureSavedKw * operatingHoursYear;
    const pressureSavedSar = pressureSavedKwh * tariffSarKwh;

    const leakRepairSavedSar = leakResults.annualCostSar * (leakRecoveryPct / 100);
    const leakRepairSavedKwh = leakResults.annualKwh * (leakRecoveryPct / 100);

    const totalSavedSar = pressureSavedSar + leakRepairSavedSar;
    const totalSavedKwh = pressureSavedKwh + leakRepairSavedKwh;

    return {
      specificPower,
      barReduction,
      pressureSavingsPct,
      pressureSavedKw,
      pressureSavedSar,
      leakRepairSavedSar,
      totalSavedSar,
      totalSavedKwh,
    };
  }, [
    plantFlowM3Min,
    installedPowerKw,
    currentPressureBar,
    targetPressureBar,
    operatingHoursYear,
    tariffSarKwh,
    leakResults,
    leakRecoveryPct,
  ]);

  const handleDownloadAudit = () => {
    const lines = [
      'NAJDAIR INDUSTRIAL — SAUDI COMPRESSED AIR EFFICIENCY AUDIT SUMMARY',
      `Generated: ${new Date().toISOString().slice(0, 10)}`,
      `Tariff Basis: ${tariffSarKwh.toFixed(2)} SAR/kWh | Operating Hours: ${operatingHoursYear} hrs/yr`,
      '------------------------------------------------------------------',
      '1. PIPE PRESSURE DROP ESTIMATE',
      `   Material: ${PIPE_ROUGHNESS_MM[pipeMaterial]?.labelEn}`,
      `   Pipe ID: ${pipeDiameterMm} mm | Length: ${pipeLengthM} m (+${fittingsCount} fittings = ${pipeResults.eqLengthM.toFixed(1)} m eq.)`,
      `   Flow: ${pipeFlowM3Min} m3/min @ ${pipePressureBar} Bar`,
      `   Velocity: ${pipeResults.velocityMs.toFixed(2)} m/s`,
      `   Estimated Loss: ${pipeResults.deltaBar.toFixed(3)} Bar (${pipeResults.deltaPsi.toFixed(2)} PSI)`,
      '',
      '2. AIR LEAKAGE WASTE ESTIMATE',
      `   Leaks: ${leakCount} x ${leakDiameterMm} mm orifice @ ${leakPressureBar} Bar`,
      `   Air Loss: ${leakResults.totalLeakM3Min.toFixed(2)} m3/min (${leakResults.totalLeakCfm.toFixed(1)} CFM)`,
      `   Wasted Power: ${leakResults.wastedKw.toFixed(2)} kW`,
      `   Annual Waste: ${Math.round(leakResults.annualKwh).toLocaleString()} kWh -> ${Math.round(leakResults.annualCostSar).toLocaleString()} SAR/yr`,
      '',
      '3. SPECIFIC POWER & PRESSURE REDUCTION SAVINGS',
      `   Plant Specific Power: ${savingsResults.specificPower.toFixed(2)} kW/(m3/min)`,
      `   Discharge Drop: ${currentPressureBar} Bar -> ${targetPressureBar} Bar (-${savingsResults.barReduction.toFixed(1)} Bar / ~${savingsResults.pressureSavingsPct.toFixed(1)}% kW)`,
      `   Pressure Reduction Savings: ${Math.round(savingsResults.pressureSavedSar).toLocaleString()} SAR/yr`,
      `   Leak Repair Recovery (${leakRecoveryPct}%): ${Math.round(savingsResults.leakRepairSavedSar).toLocaleString()} SAR/yr`,
      `   TOTAL COMBINED SAVINGS: ${Math.round(savingsResults.totalSavedSar).toLocaleString()} SAR/yr (${Math.round(savingsResults.totalSavedKwh).toLocaleString()} kWh/yr)`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `najdair-ksa-air-audit-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SeoHead
        title="Compressed Air Efficiency & SAR Cost Calculators – NajdAir Industrial"
        description="Calculate pipe pressure drop, ultrasonic air leakage cost in Saudi Riyals (0.18 SAR/kWh), and specific power savings."
        canonicalPath="/calculators"
      />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            {language === 'ar'
              ? 'حاسبات كفاءة الهواء المضغوط (بالريال السعودي)'
              : 'Compressed Air Engineering & SAR Audit Calculators'}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl">
            {language === 'ar'
              ? 'أدوات حساب دقيقة لتقدير هبوط الضغط في الأنابيب، وخسائر تسرب الهواء بالريال السعودي، ووفورات خفض ضغط التشغيل.'
              : 'Quantify network pressure drop, annual air-leakage waste at Saudi industrial electricity tariffs, and discharge pressure reduction savings.'}
          </p>
        </div>

        <div className="flex items-center gap-2 no-print shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{language === 'ar' ? 'طباعة التقرير' : 'Print Audit'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadAudit}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{language === 'ar' ? 'تصدير الملخص' : 'Export Summary'}</span>
          </button>
        </div>
      </div>

      {/* Left-Hand Calculator Tabs Panel + Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside
          aria-label={language === 'ar' ? 'وحدات الحساب' : 'Calculator Modules'}
          className="lg:col-span-3 lg:sticky lg:top-20 bg-white border border-slate-200 rounded-xl p-2.5 flex flex-col gap-1 no-print"
        >
          <div className="px-3 py-1.5 text-xs font-semibold text-slate-500">
            {language === 'ar' ? 'الحاسبات الهندسية' : 'Calculators'}
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('pressure-drop')}
            className={`w-full text-start px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              activeTab === 'pressure-drop'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {language === 'ar' ? '١. هبوط الضغط في الأنابيب' : '01. Pipe Pressure Drop Estimator'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('leakage-sar')}
            className={`w-full text-start px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              activeTab === 'leakage-sar'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {language === 'ar' ? '٢. خسائر التسربات بالريال' : '02. Air Leakage & SAR Cost'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('power-savings')}
            className={`w-full text-start px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              activeTab === 'power-savings'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {language === 'ar'
              ? '٣. القدرة النوعية ووفورات خفض الضغط'
              : '03. Specific Power & Pressure Savings'}
          </button>
        </aside>

        <div className="lg:col-span-9 space-y-8">
          {/* Calculator 1: Pipe Pressure Drop */}
          {activeTab === 'pressure-drop' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-slate-900">
              {language === 'ar' ? 'معطيات شبكة الأنابيب' : 'Piping Network Parameters'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {language === 'ar' ? 'مادة الأنبوب' : 'Pipe Material'}
                </label>
                <select
                  value={pipeMaterial}
                  onChange={(e) => setPipeMaterial(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                >
                  {Object.entries(PIPE_ROUGHNESS_MM).map(([key, item]) => (
                    <option key={key} value={key}>
                      {language === 'ar' ? item.labelAr : item.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {unitSystem === 'metric'
                    ? language === 'ar'
                      ? 'القطر الداخلي (مم)'
                      : 'Inner Diameter (mm)'
                    : 'Inner Diameter (inch)'}
                </label>
                <input
                  type="number"
                  min={10}
                  max={300}
                  step={unitSystem === 'metric' ? 1 : 0.1}
                  value={
                    unitSystem === 'metric'
                      ? pipeDiameterMm
                      : Number((pipeDiameterMm / 25.4).toFixed(2))
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value) || 10;
                    setPipeDiameterMm(unitSystem === 'metric' ? val : val * 25.4);
                  }}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {unitSystem === 'metric'
                    ? language === 'ar'
                      ? 'طول الخط (متر)'
                      : 'Pipe Run Length (m)'
                    : 'Pipe Run Length (ft)'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={5000}
                  value={
                    unitSystem === 'metric'
                      ? pipeLengthM
                      : Math.round(pipeLengthM * 3.28084)
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value) || 1;
                    setPipeLengthM(unitSystem === 'metric' ? val : val / 3.28084);
                  }}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {unitSystem === 'metric'
                    ? language === 'ar'
                      ? 'معدل التدفق (م³/دقيقة)'
                      : 'Flow Rate (m³/min)'
                    : 'Flow Rate (CFM)'}
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={400}
                  step={0.5}
                  value={
                    unitSystem === 'metric'
                      ? pipeFlowM3Min
                      : Math.round(pipeFlowM3Min * 35.3147)
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value) || 1;
                    setPipeFlowM3Min(unitSystem === 'metric' ? val : val / 35.3147);
                  }}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {unitSystem === 'metric'
                    ? language === 'ar'
                      ? 'ضغط التشغيل (بار)'
                      : 'Operating Pressure (Bar)'
                    : 'Operating Pressure (PSI)'}
                </label>
                <input
                  type="number"
                  min={2}
                  max={40}
                  step={0.5}
                  value={
                    unitSystem === 'metric'
                      ? pipePressureBar
                      : Math.round(pipePressureBar * 14.5038)
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value) || 2;
                    setPipePressureBar(unitSystem === 'metric' ? val : val / 14.5038);
                  }}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {language === 'ar' ? 'عدد الأكواع والصمامات' : '90° Elbows & Valves Count'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={fittingsCount}
                  onChange={(e) => setFittingsCount(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="xl:col-span-5 bg-slate-900 text-white rounded-xl p-6 space-y-6">
            <h2 className="text-lg font-bold">
              {language === 'ar' ? 'نتيجة هبوط الضغط' : 'Calculated Pressure Loss'}
            </h2>

            <div className="space-y-4">
              <div>
                <div className="text-xs text-slate-400">
                  {language === 'ar' ? 'هبوط الضغط المقدر (ΔP)' : 'Estimated Pressure Drop (ΔP)'}
                </div>
                <div className="mt-1 text-4xl font-bold font-mono tabular-nums text-sky-400">
                  {unitSystem === 'metric'
                    ? `${pipeResults.deltaBar.toFixed(3)} Bar`
                    : `${pipeResults.deltaPsi.toFixed(2)} PSI`}
                </div>
                <div className="text-xs text-slate-400 font-mono tabular-nums mt-1">
                  {unitSystem === 'metric'
                    ? `${pipeResults.deltaPsi.toFixed(2)} PSI`
                    : `${pipeResults.deltaBar.toFixed(3)} Bar`}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 grid grid-cols-2 gap-4 text-xs font-mono tabular-nums">
                <div>
                  <div className="text-slate-400">
                    {language === 'ar' ? 'سرعة الهواء' : 'Air Velocity'}
                  </div>
                  <div className="text-lg font-semibold mt-0.5">
                    {pipeResults.velocityMs.toFixed(1)} m/s
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">
                    {language === 'ar' ? 'الطول المكافئ' : 'Equivalent Length'}
                  </div>
                  <div className="text-lg font-semibold mt-0.5">
                    {pipeResults.eqLengthM.toFixed(1)} m
                  </div>
                </div>
              </div>

              <div
                className={`p-3.5 rounded-lg text-xs font-medium border ${
                  pipeResults.acceptable
                    ? 'bg-emerald-950/60 border-emerald-700 text-emerald-200'
                    : 'bg-amber-950/60 border-amber-600 text-amber-200'
                }`}
              >
                {pipeResults.acceptable
                  ? language === 'ar'
                    ? 'ضمن الحدود الصناعية الموصى بها (≤ ٠.٣ بار). القطر مناسب.'
                    : 'Nominal: within industrial header target (≤ 0.30 Bar / 4.3 PSI).'
                  : language === 'ar'
                  ? 'تحذير: هبوط الضغط مرتفع! يوصى بزيادة قطر الأنبوب أو استخدام أنابيب الألمنيوم.'
                  : 'High Loss Warning: Pressure drop exceeds 0.30 Bar. Upsize pipe diameter or switch to smooth aluminum ring main.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Calculator 2: Air Leakage & SAR Cost */}
      {activeTab === 'leakage-sar' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-slate-900">
              {language === 'ar' ? 'معطيات التسرب وتعرفة الكهرباء' : 'Leakage & Saudi Electricity Tariff'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                  <span>{language === 'ar' ? 'قطر الثقب (١–١٠ مم)' : 'Leak Orifice (1–10 mm)'}</span>
                  <span className="font-mono tabular-nums text-sky-700">
                    {leakDiameterMm} mm ({(leakDiameterMm / 25.4).toFixed(3)} in)
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={leakDiameterMm}
                  onChange={(e) => setLeakDiameterMm(Number(e.target.value))}
                  className="w-full accent-sky-600 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {language === 'ar' ? 'عدد التسربات المكتشفة' : 'Number of Leaks'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={leakCount}
                  onChange={(e) => setLeakCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {unitSystem === 'metric'
                    ? language === 'ar'
                      ? 'ضغط الشبكة (بار)'
                      : 'System Pressure (Bar)'
                    : 'System Pressure (PSI)'}
                </label>
                <input
                  type="number"
                  min={3}
                  max={20}
                  step={0.5}
                  value={
                    unitSystem === 'metric'
                      ? leakPressureBar
                      : Math.round(leakPressureBar * 14.5038)
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value) || 3;
                    setLeakPressureBar(unitSystem === 'metric' ? val : val / 14.5038);
                  }}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {language === 'ar' ? 'ساعات التشغيل السنوية' : 'Annual Operating Hours'}
                </label>
                <input
                  type="number"
                  min={500}
                  max={8760}
                  step={100}
                  value={operatingHoursYear}
                  onChange={(e) =>
                    setOperatingHoursYear(Math.max(100, Math.min(8760, Number(e.target.value) || 8000)))
                  }
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {language === 'ar' ? 'تعرفة الكهرباء (ريال / ك.و.س)' : 'Saudi Tariff (SAR / kWh)'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0.05}
                    max={1.0}
                    step={0.01}
                    value={tariffSarKwh}
                    onChange={(e) => setTariffSarKwh(Math.max(0.01, Number(e.target.value) || 0.18))}
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => setTariffSarKwh(0.18)}
                    className="px-2.5 text-xs font-mono bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    0.18 Ind
                  </button>
                  <button
                    type="button"
                    onClick={() => setTariffSarKwh(0.3)}
                    className="px-2.5 text-xs font-mono bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    0.30 Com
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {language === 'ar' ? 'القدرة النوعية (ك.و لكل م³/د)' : 'Specific Power (kW per m³/min)'}
                </label>
                <input
                  type="number"
                  min={4.5}
                  max={11}
                  step={0.1}
                  value={specificPowerKwPerM3}
                  onChange={(e) => setSpecificPowerKwPerM3(Math.max(3, Number(e.target.value) || 6.5))}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="xl:col-span-5 bg-slate-900 text-white rounded-xl p-6 space-y-6">
            <h2 className="text-lg font-bold">
              {language === 'ar' ? 'الخسارة المالية السنوية' : 'Annual Financial Waste (SAR)'}
            </h2>

            <div>
              <div className="text-xs text-slate-400">
                {language === 'ar' ? 'التكلفة السنوية للهواء المتسرب' : 'Annual Electricity Waste'}
              </div>
              <div className="mt-1 text-4xl font-bold font-mono tabular-nums text-amber-400">
                {Math.round(leakResults.annualCostSar).toLocaleString()} SAR
              </div>
              <div className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                {Math.round(leakResults.annualKwh).toLocaleString()} kWh/yr ·{' '}
                {leakResults.co2Tons.toFixed(1)} t CO₂
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 grid grid-cols-2 gap-4 text-xs font-mono tabular-nums">
              <div>
                <div className="text-slate-400">
                  {language === 'ar' ? 'كمية الهواء المهدر' : 'Air Loss Rate'}
                </div>
                <div className="text-lg font-semibold mt-0.5">
                  {unitSystem === 'metric'
                    ? `${leakResults.totalLeakM3Min.toFixed(2)} m³/min`
                    : `${leakResults.totalLeakCfm.toFixed(1)} CFM`}
                </div>
              </div>
              <div>
                <div className="text-slate-400">
                  {language === 'ar' ? 'القدرة المهدرة' : 'Wasted Load'}
                </div>
                <div className="text-lg font-semibold mt-0.5">
                  {leakResults.wastedKw.toFixed(2)} kW
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Calculator 3: Specific Power & Pressure Reduction Savings */}
      {activeTab === 'power-savings' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-slate-900">
              {language === 'ar'
                ? 'بيانات المحطة وخفض الضغط'
                : 'Compressor Station & Pressure Setpoint'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {unitSystem === 'metric'
                    ? language === 'ar'
                      ? 'إجمالي التدفق الفعلي (م³/دقيقة)'
                      : 'Total Plant Flow (m³/min)'
                    : 'Total Plant Flow (CFM)'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  step={0.5}
                  value={
                    unitSystem === 'metric'
                      ? plantFlowM3Min
                      : Math.round(plantFlowM3Min * 35.3147)
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value) || 1;
                    setPlantFlowM3Min(unitSystem === 'metric' ? val : val / 35.3147);
                  }}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {unitSystem === 'metric'
                    ? language === 'ar'
                      ? 'القدرة الكهربائية المستهلكة (ك.و)'
                      : 'Measured Compressor Power (kW)'
                    : 'Measured Compressor Power (HP)'}
                </label>
                <input
                  type="number"
                  min={5}
                  max={5000}
                  value={
                    unitSystem === 'metric'
                      ? installedPowerKw
                      : Math.round(installedPowerKw * 1.34102)
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value) || 5;
                    setInstalledPowerKw(unitSystem === 'metric' ? val : val / 1.34102);
                  }}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {unitSystem === 'metric'
                    ? language === 'ar'
                      ? 'ضغط الطرد الحالي (بار)'
                      : 'Current Discharge Pressure (Bar)'
                    : 'Current Discharge Pressure (PSI)'}
                </label>
                <input
                  type="number"
                  min={4}
                  max={16}
                  step={0.2}
                  value={
                    unitSystem === 'metric'
                      ? currentPressureBar
                      : Math.round(currentPressureBar * 14.5038)
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value) || 4;
                    setCurrentPressureBar(unitSystem === 'metric' ? val : val / 14.5038);
                  }}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {unitSystem === 'metric'
                    ? language === 'ar'
                      ? 'ضغط الطرد المستهدف (بار)'
                      : 'Target Discharge Pressure (Bar)'
                    : 'Target Discharge Pressure (PSI)'}
                </label>
                <input
                  type="number"
                  min={4}
                  max={15}
                  step={0.2}
                  value={
                    unitSystem === 'metric'
                      ? targetPressureBar
                      : Math.round(targetPressureBar * 14.5038)
                  }
                  onChange={(e) => {
                    const val = Number(e.target.value) || 4;
                    setTargetPressureBar(unitSystem === 'metric' ? val : val / 14.5038);
                  }}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                  <span>
                    {language === 'ar'
                      ? 'نسبة إصلاح التسربات المستهدفة'
                      : 'Target Leak Repair Recovery'}
                  </span>
                  <span className="font-mono tabular-nums text-sky-700">{leakRecoveryPct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={leakRecoveryPct}
                  onChange={(e) => setLeakRecoveryPct(Number(e.target.value))}
                  className="w-full accent-sky-600 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="xl:col-span-5 bg-slate-900 text-white rounded-xl p-6 space-y-5">
            <h2 className="text-lg font-bold">
              {language === 'ar' ? 'إجمالي الوفورات السنوية' : 'Projected Annual Savings'}
            </h2>

            <div>
              <div className="text-xs text-slate-400">
                {language === 'ar' ? 'إجمالي التوفير (خفض الضغط + إصلاح التسرب)' : 'Combined Annual Savings'}
              </div>
              <div className="mt-1 text-4xl font-bold font-mono tabular-nums text-emerald-400">
                {Math.round(savingsResults.totalSavedSar).toLocaleString()} SAR
              </div>
              <div className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                {Math.round(savingsResults.totalSavedKwh).toLocaleString()} kWh/yr saved
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 space-y-2.5 text-xs font-mono tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">
                  {language === 'ar' ? 'القدرة النوعية الحالية' : 'Plant Specific Power'}
                </span>
                <span className="font-semibold text-white">
                  {savingsResults.specificPower.toFixed(2)} kW/(m³/min)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">
                  {language === 'ar' ? 'وفورات خفض الضغط' : 'Pressure Reduction Savings'}
                </span>
                <span className="font-semibold text-sky-400">
                  {Math.round(savingsResults.pressureSavedSar).toLocaleString()} SAR (-
                  {savingsResults.pressureSavingsPct.toFixed(1)}%)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">
                  {language === 'ar' ? 'وفورات إصلاح التسرب' : 'Leak Repair Recovery'}
                </span>
                <span className="font-semibold text-amber-400">
                  {Math.round(savingsResults.leakRepairSavedSar).toLocaleString()} SAR
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Audit Summary Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 print-only-clean space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">
            {language === 'ar'
              ? 'ملخص تدقيق كفاءة الهواء المضغوط (جاهز للطباعة)'
              : 'Facility Compressed Air Efficiency Audit Summary'}
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {tariffSarKwh.toFixed(2)} SAR/kWh · {operatingHoursYear.toLocaleString()} hrs/yr
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
          <div>
            <div className="text-xs text-slate-500">
              {language === 'ar' ? 'هبوط ضغط الشبكة' : 'Network Pressure Drop'}
            </div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {pipeResults.deltaBar.toFixed(3)} Bar ({pipeResults.deltaPsi.toFixed(2)} PSI)
            </div>
            <div className="text-xs text-slate-600 mt-0.5">
              {PIPE_ROUGHNESS_MM[pipeMaterial]?.labelEn} · {Math.round(pipeDiameterMm)} mm ID
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500">
              {language === 'ar' ? 'تكلفة التسرب السنوية' : 'Annual Air Leakage Waste'}
            </div>
            <div className="text-xl font-bold font-mono tabular-nums text-amber-700 mt-1">
              {Math.round(leakResults.annualCostSar).toLocaleString()} SAR/yr
            </div>
            <div className="text-xs text-slate-600 mt-0.5">
              {leakCount} leaks @ {leakDiameterMm} mm ({leakResults.totalLeakM3Min.toFixed(2)} m³/min)
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500">
              {language === 'ar' ? 'الوفورات السنوية المتوقعة' : 'Total Optimization Savings'}
            </div>
            <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
              {Math.round(savingsResults.totalSavedSar).toLocaleString()} SAR/yr
            </div>
            <div className="text-xs text-slate-600 mt-0.5">
              {Math.round(savingsResults.totalSavedKwh).toLocaleString()} kWh/yr recovered
            </div>
          </div>
        </div>
      </section>
        </div>
      </div>
    </div>
  );
}
