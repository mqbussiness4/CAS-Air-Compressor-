import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Crosshair } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';
import { KSA_HUBS, SERVICED_BRANDS } from '../data/ksaLocations';

export function TechnicianRegisterPage() {
  const { language, navigate } = useApp();

  const [fullNameEn, setFullNameEn] = useState('');
  const [fullNameAr, setFullNameAr] = useState('');
  const [headlineEn, setHeadlineEn] = useState('');
  const [headlineAr, setHeadlineAr] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [phone, setPhone] = useState('+966 5');
  const [whatsapp, setWhatsapp] = useState('+9665');
  const [city, setCity] = useState('Riyadh');
  const [industrialAreaEn, setIndustrialAreaEn] = useState('');
  const [industrialAreaAr, setIndustrialAreaAr] = useState('');
  const [lat, setLat] = useState<number>(KSA_HUBS[0].lat);
  const [lng, setLng] = useState<number>(KSA_HUBS[0].lng);
  const [yearsExp, setYearsExp] = useState<number>(6);
  const [certificationsText, setCertificationsText] = useState('');
  const [selectedBrands, setSelectedBrands] = useState<string[]>(['Atlas Copco']);
  const [isEmergency, setIsEmergency] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const handleCityChange = (selectedCity: string) => {
    setCity(selectedCity);
    const match = KSA_HUBS.find(
      (h) => h.nameEn.toLowerCase().includes(selectedCity.toLowerCase())
    );
    if (match) {
      setLat(match.lat);
      setLng(match.lng);
    }
  };

  const handleCaptureGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setLat(Number(pos.coords.latitude.toFixed(4)));
      setLng(Number(pos.coords.longitude.toFixed(4)));
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (selectedBrands.length === 0) {
      setErrorMsg(
        language === 'ar'
          ? 'يرجى اختيار علامة تجارية واحدة على الأقل.'
          : 'Please select at least one serviced compressor brand.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const certs = certificationsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      const res = await fetch('/api/technicians/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name_en: fullNameEn,
          full_name_ar: fullNameAr || fullNameEn,
          headline_en: headlineEn,
          headline_ar: headlineAr || headlineEn,
          linkedin_url: linkedinUrl,
          phone,
          whatsapp: whatsapp || phone,
          city,
          industrial_area_en: industrialAreaEn || city,
          industrial_area_ar: industrialAreaAr || industrialAreaEn || city,
          lat,
          lng,
          years_experience: yearsExp,
          certifications: certs,
          brands: selectedBrands,
          is_emergency_24_7: isEmergency,
        }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || 'Submission failed');
        return;
      }
      setSubmitted(true);
    } catch {
      setErrorMsg('Network error submitting your profile.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <SeoHead
        title="Register as a Saudi Compressed Air Technician – NajdAir Industrial"
        description="Submit your LinkedIn profile, +966 contact number, certifications, and serviced compressor brands to appear in the KSA technician locator."
        canonicalPath="/technicians/register"
      />

      <button
        type="button"
        onClick={() => navigate('/technicians')}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        <span>{language === 'ar' ? 'العودة إلى الدليل' : 'Back to Locator'}</span>
      </button>

      {submitted ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
          <h1 className="text-2xl font-bold text-slate-900">
            {language === 'ar'
              ? 'تم استلام ملفك وهو قيد المراجعة'
              : 'Technician Profile Submitted for Verification'}
          </h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {language === 'ar'
              ? 'تم حفظ بياناتك في قاعدة البيانات بنجاح. سيظهر ملفك في الدليل فور اعتماده من لوحة الإدارة.'
              : 'Your LinkedIn profile and Saudi contact details are stored securely. Once verified by an administrator in /admin, your listing will appear live on the map.'}
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/technicians')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg cursor-pointer"
            >
              {language === 'ar' ? 'عرض الدليل' : 'Return to Directory'}
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
        >
          <div className="space-y-1 pb-4 border-b border-slate-200">
            <h1 className="text-2xl font-bold text-slate-900">
              {language === 'ar'
                ? 'سجل كفني أو مهندس ضواغط هواء في السعودية'
                : 'List Your Independent Compressor Engineer Profile'}
            </h1>
            <p className="text-sm text-slate-600">
              {language === 'ar'
                ? 'مخصص لمهندسي وفنيي الهواء المضغوط المستقلين داخل المملكة العربية السعودية عبر ملفهم الشخصي في لينكدإن.'
                : 'Compliant self-registration for independent compressed air specialists in Saudi Arabia using your public LinkedIn profile URL.'}
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Name (English) *
              </label>
              <input
                type="text"
                required
                placeholder="Eng. Mohammed Al-Otaibi"
                value={fullNameEn}
                onChange={(e) => setFullNameEn(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                الاسم الكامل (بالعربية)
              </label>
              <input
                type="text"
                placeholder="م. محمد العتيبي"
                value={fullNameAr}
                onChange={(e) => setFullNameAr(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                LinkedIn Profile URL *
              </label>
              <input
                type="url"
                required
                placeholder="https://www.linkedin.com/in/your-profile"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Technical Specialty Headline (English) *
              </label>
              <input
                type="text"
                required
                placeholder="VSD Rotary Screw Overhaul & Desiccant Dryer Commissioning"
                value={headlineEn}
                onChange={(e) => setHeadlineEn(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                التخصص الفني (بالعربية)
              </label>
              <input
                type="text"
                placeholder="صيانة الضواغط اللولبية ومجففات الامتزاز"
                value={headlineAr}
                onChange={(e) => setHeadlineAr(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Saudi Mobile (+966) *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                WhatsApp (+966)
              </label>
              <input
                type="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                City / Hub *
              </label>
              <select
                value={city}
                onChange={(e) => handleCityChange(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="Riyadh">Riyadh</option>
                <option value="Dammam">Dammam</option>
                <option value="Jubail">Jubail</option>
                <option value="Al Khobar">Al Khobar</option>
                <option value="Jeddah">Jeddah</option>
                <option value="Yanbu">Yanbu</option>
                <option value="NEOM / Tabuk">NEOM / Tabuk</option>
                <option value="Qassim">Qassim</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Years of Experience
              </label>
              <input
                type="number"
                min={1}
                max={45}
                value={yearsExp}
                onChange={(e) => setYearsExp(Number(e.target.value) || 1)}
                className="w-full h-10 px-3 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Industrial Area (English)
              </label>
              <input
                type="text"
                placeholder="2nd Industrial City"
                value={industrialAreaEn}
                onChange={(e) => setIndustrialAreaEn(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                المنطقة الصناعية (بالعربية)
              </label>
              <input
                type="text"
                placeholder="المدينة الصناعية الثانية"
                value={industrialAreaAr}
                onChange={(e) => setIndustrialAreaAr(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Service Base Coordinates (KSA)
                </label>
                <button
                  type="button"
                  onClick={handleCaptureGps}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800 cursor-pointer"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>Use My Current GPS</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  step="0.0001"
                  value={lat}
                  onChange={(e) => setLat(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                />
                <input
                  type="number"
                  step="0.0001"
                  value={lng}
                  onChange={(e) => setLng(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Serviced Compressor Brands *
              </label>
              <div className="flex flex-wrap gap-2">
                {SERVICED_BRANDS.map((brand) => {
                  const active = selectedBrands.includes(brand);
                  return (
                    <button
                      key={brand}
                      type="button"
                      onClick={() => toggleBrand(brand)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {brand}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Certifications (comma-separated)
              </label>
              <input
                type="text"
                placeholder="SCE Mechanical Engineer, ISO 11011 Auditor, CAGi Specialist"
                value={certificationsText}
                onChange={(e) => setCertificationsText(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isEmergency}
                  onChange={(e) => setIsEmergency(e.target.checked)}
                  className="rounded border-slate-300 text-amber-600"
                />
                <span>
                  {language === 'ar'
                    ? 'متاح لنداءات الطوارئ الصناعية ٢٤/٧'
                    : 'Available for 24/7 Emergency Plant Breakdown Callouts'}
                </span>
              </label>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-6 py-3 text-sm font-semibold text-white bg-slate-900 hover:bg-sky-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {submitting
                ? language === 'ar'
                  ? 'جاري الإرسال...'
                  : 'Submitting...'
                : language === 'ar'
                ? 'إرسال طلب الانضمام'
                : 'Submit Profile for Verification'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
