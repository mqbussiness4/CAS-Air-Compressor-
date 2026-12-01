import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Crosshair,
  ExternalLink,
  MessageCircle,
  Phone,
  Plus,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';
import { TechnicianMap } from '../components/TechnicianMap';
import {
  KSA_HUBS,
  SERVICED_BRANDS,
  formatKsaTelUri,
  sanitizeKsaWhatsAppNumber,
} from '../data/ksaLocations';
import { queryStaticTechnicians } from '../data/staticFallback';
import type { GooglePlaceWorkshop, Technician } from '../types/domain';

type SourceFilter = 'all' | 'linkedin' | 'google';

interface UnifiedEntry {
  key: string;
  kind: 'linkedin' | 'google';
  distanceKm: number;
  tech?: Technician;
  place?: GooglePlaceWorkshop;
}

export function TechniciansPage() {
  const { language, navigate, setQuotaExceeded } = useApp();

  const [selectedHubId, setSelectedHubId] = useState<string>('riyadh');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: KSA_HUBS[0].lat,
    lng: KSA_HUBS[0].lng,
  });
  const [geoStatus, setGeoStatus] = useState<string>('');
  const [brandFilter, setBrandFilter] = useState<string>('');
  const [emergencyOnly, setEmergencyOnly] = useState<boolean>(false);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);

  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [places, setPlaces] = useState<GooglePlaceWorkshop[]>([]);
  const [placesNote, setPlacesNote] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  const fetchDirectoryData = useCallback(async () => {
    setLoading(true);
    try {
      const techParams = new URLSearchParams({
        lat: String(coords.lat),
        lng: String(coords.lng),
      });
      if (brandFilter) techParams.set('brand', brandFilter);
      if (emergencyOnly) techParams.set('emergencyOnly', 'true');

      const placesParams = new URLSearchParams({
        lat: String(coords.lat),
        lng: String(coords.lng),
        lang: language,
        query: 'air compressor repair pneumatic service workshop',
      });

      const [techRes, placesRes] = await Promise.all([
        fetch(`/api/technicians?${techParams.toString()}`),
        fetch(`/api/places/search?${placesParams.toString()}`),
      ]);

      const techIsJson = techRes.headers.get('content-type')?.includes('application/json');
      if (techRes.ok && techIsJson) {
        const techData = (await techRes.json()) as { technicians?: Technician[] };
        setTechnicians(techData.technicians || []);
      } else {
        setTechnicians(
          queryStaticTechnicians({
            lat: coords.lat,
            lng: coords.lng,
            brand: brandFilter || undefined,
            emergencyOnly,
          })
        );
      }

      const placesIsJson = placesRes.headers.get('content-type')?.includes('application/json');
      if (placesRes.status === 429) {
        setQuotaExceeded(true);
        setPlaces([]);
        setPlacesNote(
          language === 'ar'
            ? 'تم بلوغ حد استخدام Google Places. يتم عرض المهندسين الموثقين عبر لينكدإن أدناه.'
            : 'Google Places daily quota reached. Displaying LinkedIn-verified specialists below.'
        );
      } else if (!placesIsJson) {
        setPlaces([]);
        setPlacesNote(
          language === 'ar'
            ? 'يتم عرض دليل المهندسين السعوديين الموثقين عبر لينكدإن في وضع الاستضافة الساكنة.'
            : 'Displaying LinkedIn-verified KSA specialists on static hosting (live Google Places queries require the Node backend).'
        );
      } else {
        const placesData = (await placesRes.json()) as {
          places?: GooglePlaceWorkshop[];
          quotaExceeded?: boolean;
          source?: string;
          error?: string;
        };
        if (placesData.quotaExceeded) {
          setQuotaExceeded(true);
        }
        if (placesRes.ok && Array.isArray(placesData.places)) {
          setPlaces(placesData.places);
          if (placesData.source === 'unconfigured') {
            setPlacesNote(
              language === 'ar'
                ? 'أضف مفتاح Google Places API لعرض الورش المحلية الحية بجانب الفنيين الموثقين.'
                : 'Configure a Google Places API key to display live local workshops alongside LinkedIn specialists.'
            );
          } else {
            setPlacesNote('');
          }
        } else {
          setPlaces([]);
          setPlacesNote(
            placesData.error ||
              (language === 'ar'
                ? 'تعذر جلب نتائج خرائط جوجل حالياً.'
                : 'Unable to fetch live Google Places results at this moment.')
          );
        }
      }
    } catch {
      setTechnicians(
        queryStaticTechnicians({
          lat: coords.lat,
          lng: coords.lng,
          brand: brandFilter || undefined,
          emergencyOnly,
        })
      );
      setPlaces([]);
    } finally {
      setLoading(false);
    }
  }, [coords.lat, coords.lng, brandFilter, emergencyOnly, language, setQuotaExceeded]);

  useEffect(() => {
    fetchDirectoryData();
  }, [fetchDirectoryData]);

  const handleSelectHub = (hubId: string) => {
    const hub = KSA_HUBS.find((h) => h.id === hubId);
    if (!hub) return;
    setSelectedHubId(hub.id);
    setCoords({ lat: hub.lat, lng: hub.lng });
    setGeoStatus('');
    setSelectedMarkerId(null);
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus(
        language === 'ar'
          ? 'تحديد الموقع غير مدعوم في هذا المتصفح.'
          : 'Geolocation is not supported by this browser.'
      );
      return;
    }
    setGeoStatus(language === 'ar' ? 'جاري تحديد موقعك...' : 'Detecting coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSelectedHubId('gps');
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoStatus(
          `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`
        );
      },
      () => {
        setGeoStatus(
          language === 'ar'
            ? 'تعذر الوصول للموقع؛ اختر أقرب مدينة صناعية.'
            : 'Location permission denied; select a Saudi industrial hub.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const unifiedResults = useMemo(() => {
    const list: UnifiedEntry[] = [];
    if (sourceFilter === 'all' || sourceFilter === 'linkedin') {
      for (const tech of technicians) {
        list.push({
          key: `tech-${tech.id}`,
          kind: 'linkedin',
          distanceKm: tech.distanceKm ?? 9999,
          tech,
        });
      }
    }
    // If brand filter or 24/7 filter is strictly active, keep LinkedIn specialists focused;
    // still include Google Places unless user selects 'linkedin' only
    if ((sourceFilter === 'all' || sourceFilter === 'google') && !brandFilter && !emergencyOnly) {
      for (const place of places) {
        list.push({
          key: `place-${place.id}`,
          kind: 'google',
          distanceKm: place.distanceKm ?? 9999,
          place,
        });
      }
    }
    list.sort((a, b) => a.distanceKm - b.distanceKm);
    return list;
  }, [technicians, places, sourceFilter, brandFilter, emergencyOnly]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SeoHead
        title="Saudi Arabia Air Compressor Service & Technician Locator – NajdAir"
        description="Find verified air compressor workshops via Google Places and independent LinkedIn-verified service engineers across Riyadh, Dammam, Jubail, Jeddah, and NEOM."
        canonicalPath="/technicians"
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            {language === 'ar'
              ? 'محدد مراكز الصيانة وفنيي ضواغط الهواء في السعودية'
              : 'Saudi Arabia Compressor Service & Technician Locator'}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl">
            {language === 'ar'
              ? 'يجمع بين نتائج خرائط جوجل المباشرة للورش المحلية وبين المهندسين المستقلين الموثقين عبر لينكدإن مرتبين حسب الأقرب لموقعك.'
              : 'Combines live Google Places repair workshops with independent LinkedIn-verified compressed air engineers sorted by distance.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/technicians/register')}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>
            {language === 'ar' ? 'انضم كفني / أضف ملفك' : 'Join as a Technician'}
          </span>
        </button>
      </div>

      {/* Geolocation + KSA Hub Quick Selectors */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDetectLocation}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                selectedHubId === 'gps'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'تحديد موقعي الحالي' : 'Use My GPS Location'}</span>
            </button>

            {KSA_HUBS.map((hub) => (
              <button
                key={hub.id}
                type="button"
                onClick={() => handleSelectHub(hub.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedHubId === hub.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {language === 'ar' ? hub.nameAr : hub.nameEn}
              </button>
            ))}
          </div>

          {geoStatus && (
            <span className="text-xs font-mono text-slate-500">{geoStatus}</span>
          )}
        </div>

        {/* Filters Row */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="h-9 px-3 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
            >
              <option value="">
                {language === 'ar' ? 'جميع العلامات التجارية' : 'All OEM Brands'}
              </option>
              {SERVICED_BRANDS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg">
              {(['all', 'linkedin', 'google'] as SourceFilter[]).map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setSourceFilter(src)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    sourceFilter === src
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {src === 'all'
                    ? language === 'ar'
                      ? 'الكل'
                      : 'All Sources'
                    : src === 'linkedin'
                    ? language === 'ar'
                      ? 'فنيو لينكدإن'
                      : 'LinkedIn Specialists'
                    : language === 'ar'
                    ? 'ورش جوجل'
                    : 'Google Places'}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={emergencyOnly}
                onChange={(e) => setEmergencyOnly(e.target.checked)}
                className="rounded border-slate-300 text-amber-600"
              />
              <span>
                {language === 'ar' ? 'طوارئ ٢٤/٧ فقط' : '24/7 Emergency Only'}
              </span>
            </label>
          </div>

          <div className="text-xs font-mono tabular-nums text-slate-500">
            {unifiedResults.length}{' '}
            {language === 'ar' ? 'نتائج مرتبة حسب الأقرب' : 'results sorted by distance'}
          </div>
        </div>
      </div>

      {placesNote && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-xs text-slate-600">
          {placesNote}
        </div>
      )}

      {/* Map + Results Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-20">
          <TechnicianMap
            center={coords}
            technicians={sourceFilter === 'google' ? [] : technicians}
            places={
              sourceFilter === 'linkedin' || brandFilter || emergencyOnly ? [] : places
            }
            selectedId={selectedMarkerId}
            onSelectId={setSelectedMarkerId}
          />
        </div>

        <div className="lg:col-span-6 space-y-4">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200 rounded-xl p-5 h-36 animate-pulse"
                />
              ))}
            </div>
          ) : unifiedResults.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-900">
                {language === 'ar'
                  ? 'لا توجد نتائج مطابقة للفلاتر المحددة'
                  : 'No workshops or specialists match the active filters'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setBrandFilter('');
                  setEmergencyOnly(false);
                  setSourceFilter('all');
                }}
                className="text-xs font-semibold text-sky-700 underline cursor-pointer"
              >
                {language === 'ar' ? 'مسح الفلاتر' : 'Clear filters'}
              </button>
            </div>
          ) : (
            unifiedResults.map((entry) => {
              if (entry.kind === 'linkedin' && entry.tech) {
                const tech = entry.tech;
                const name = language === 'ar' ? tech.full_name_ar : tech.full_name_en;
                const headline = language === 'ar' ? tech.headline_ar : tech.headline_en;
                const area =
                  language === 'ar' ? tech.industrial_area_ar : tech.industrial_area_en;

                return (
                  <article
                    key={entry.key}
                    onClick={() => setSelectedMarkerId(entry.key)}
                    className={`bg-white border rounded-xl p-5 space-y-3.5 transition-colors cursor-pointer ${
                      selectedMarkerId === entry.key
                        ? 'border-sky-600'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2 text-slate-600">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                          <ShieldCheck className="w-3.5 h-3.5 text-sky-700" />
                          {language === 'ar'
                            ? 'فني موثق عبر لينكدإن'
                            : 'LinkedIn Verified Specialist'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{tech.city}</span>
                        {tech.is_emergency_24_7 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-amber-700">
                              {language === 'ar' ? 'طوارئ ٢٤/٧' : '24/7 Emergency'}
                            </span>
                          </>
                        )}
                      </div>

                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {entry.distanceKm.toFixed(1)} km
                      </span>
                    </div>

                    <div>
                      <h2 className="text-base font-bold text-slate-900">{name}</h2>
                      <p className="text-xs text-slate-600 mt-0.5">{headline}</p>
                      <p className="text-xs text-slate-500 mt-1">{area}</p>
                    </div>

                    <div className="text-xs text-slate-600 space-y-1">
                      <div>
                        <span className="font-semibold text-slate-800">
                          {language === 'ar' ? 'العلامات:' : 'Brands:'}
                        </span>{' '}
                        {tech.brands.join(' · ')}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-800">
                          {language === 'ar' ? 'الشهادات:' : 'Certs:'}
                        </span>{' '}
                        {tech.certifications.join(' · ')} ({tech.years_experience} yrs)
                      </div>
                    </div>

                    <div
                      className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <a
                        href={formatKsaTelUri(tech.phone)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span className="font-mono tabular-nums" dir="ltr">
                          {tech.phone}
                        </span>
                      </a>

                      <a
                        href={`https://wa.me/${sanitizeKsaWhatsAppNumber(tech.whatsapp)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>

                      <a
                        href={tech.linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <span>LinkedIn</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </article>
                );
              }

              if (entry.kind === 'google' && entry.place) {
                const place = entry.place;
                return (
                  <article
                    key={entry.key}
                    onClick={() => setSelectedMarkerId(entry.key)}
                    className={`bg-white border rounded-xl p-5 space-y-3 transition-colors cursor-pointer ${
                      selectedMarkerId === entry.key
                        ? 'border-sky-600'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 text-slate-600">
                        <span className="font-semibold text-sky-700">
                          {language === 'ar'
                            ? 'ورشة موثقة من جوجل'
                            : 'Google Verified Workshop'}
                        </span>
                        {place.rating != null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-900">
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                              {place.rating.toFixed(1)} ({place.userRatingCount ?? 0})
                            </span>
                          </>
                        )}
                        {place.openNow != null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className={place.openNow ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                              {place.openNow
                                ? language === 'ar'
                                  ? 'مفتوح الآن'
                                  : 'Open Now'
                                : language === 'ar'
                                ? 'مغلق'
                                : 'Closed'}
                            </span>
                          </>
                        )}
                      </div>

                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {entry.distanceKm.toFixed(1)} km
                      </span>
                    </div>

                    <div>
                      <h2 className="text-base font-bold text-slate-900">{place.name}</h2>
                      <p className="text-xs text-slate-600 mt-0.5">{place.address}</p>
                    </div>

                    <div
                      className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {place.phone && (
                        <>
                          <a
                            href={formatKsaTelUri(place.phone)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span className="font-mono tabular-nums" dir="ltr">
                              {place.phone}
                            </span>
                          </a>
                          <a
                            href={`https://wa.me/${sanitizeKsaWhatsAppNumber(place.phone)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        </>
                      )}

                      {place.googleMapsUri && (
                        <a
                          href={place.googleMapsUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap"
                        >
                          <span>{language === 'ar' ? 'خرائط جوجل' : 'Google Maps'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              }

              return null;
            })
          )}
        </div>
      </div>
    </div>
  );
}
