import { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  APILoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import L from 'leaflet';
import { Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { GooglePlaceWorkshop, Technician } from '../types/domain';
import { formatKsaTelUri, sanitizeKsaWhatsAppNumber } from '../data/ksaLocations';

interface TechnicianMapProps {
  center: { lat: number; lng: number };
  technicians: Technician[];
  places: GooglePlaceWorkshop[];
  selectedId: string | null;
  onSelectId: (id: string | null) => void;
}

const GOOGLE_MAPS_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();

function GoogleMapCameraSync({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap();
  useEffect(() => {
    if (map) {
      map.panTo(center);
    }
  }, [map, center.lat, center.lng]);
  return null;
}

function TechAdvancedMarker({
  tech,
  isSelected,
  onSelect,
  language,
}: {
  tech: Technician;
  isSelected: boolean;
  onSelect: () => void;
  language: 'en' | 'ar';
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const name = language === 'ar' ? tech.full_name_ar : tech.full_name_en;
  const area = language === 'ar' ? tech.industrial_area_ar : tech.industrial_area_en;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: tech.lat, lng: tech.lng }}
        onClick={onSelect}
        title={name}
      >
        <Pin
          background={tech.is_emergency_24_7 ? '#D97706' : '#0F172A'}
          borderColor="#FFFFFF"
          glyphColor="#FFFFFF"
          scale={isSelected ? 1.25 : 1.0}
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={() => {}}>
          <div className="p-1 text-slate-900 space-y-1.5">
            <div className="text-xs font-semibold text-amber-700">
              {language === 'ar' ? 'فني موثق عبر لينكدإن' : 'LinkedIn Verified Specialist'}
            </div>
            <div className="text-sm font-bold">{name}</div>
            <div className="text-xs text-slate-600">{area}</div>
            <div className="flex items-center gap-2 pt-1">
              <a
                href={formatKsaTelUri(tech.phone)}
                className="text-xs font-semibold text-sky-700 underline"
              >
                {tech.phone}
              </a>
              <a
                href={`https://wa.me/${sanitizeKsaWhatsAppNumber(tech.whatsapp)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-emerald-700 underline"
              >
                WhatsApp
              </a>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function PlaceAdvancedMarker({
  place,
  isSelected,
  onSelect,
  language,
}: {
  place: GooglePlaceWorkshop;
  isSelected: boolean;
  onSelect: () => void;
  language: 'en' | 'ar';
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: place.lat, lng: place.lng }}
        onClick={onSelect}
        title={place.name}
      >
        <Pin
          background="#0284C7"
          borderColor="#FFFFFF"
          glyphColor="#FFFFFF"
          scale={isSelected ? 1.25 : 1.0}
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={() => {}}>
          <div className="p-1 text-slate-900 space-y-1.5">
            <div className="text-xs font-semibold text-sky-700">
              {language === 'ar' ? 'ورشة موثقة من خرائط جوجل' : 'Google Verified Workshop'}
            </div>
            <div className="text-sm font-bold">{place.name}</div>
            <div className="text-xs text-slate-600">{place.address}</div>
            {place.rating != null && (
              <div className="text-xs font-mono text-slate-700">
                ★ {place.rating.toFixed(1)} ({place.userRatingCount ?? 0})
              </div>
            )}
            {place.googleMapsUri && (
              <a
                href={place.googleMapsUri}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-xs font-semibold text-sky-700 underline pt-1"
              >
                {language === 'ar' ? 'فتح في خرائط جوجل' : 'Open in Google Maps'}
              </a>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function GoogleMapInner({
  center,
  technicians,
  places,
  selectedId,
  onSelectId,
  onFallbackNeeded,
  language,
}: TechnicianMapProps & { onFallbackNeeded: () => void; language: 'en' | 'ar' }) {
  const status = useApiLoadingStatus();
  const { setQuotaExceeded } = useApp();

  useEffect(() => {
    if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
      if (status === APILoadingStatus.AUTH_FAILURE) {
        setQuotaExceeded(true);
      }
      onFallbackNeeded();
    }
  }, [status, onFallbackNeeded, setQuotaExceeded]);

  return (
    <GoogleMap
      mapId="DEMO_MAP_ID"
      defaultCenter={center}
      defaultZoom={11}
      gestureHandling="greedy"
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      className="w-full h-full"
    >
      <GoogleMapCameraSync center={center} />

      <AdvancedMarker position={center} title="Selected Search Location">
        <div className="w-4 h-4 rounded-full bg-rose-600 border-2 border-white shadow-md" />
      </AdvancedMarker>

      {technicians.map((tech) => (
        <TechAdvancedMarker
          key={`tech-${tech.id}`}
          tech={tech}
          isSelected={selectedId === `tech-${tech.id}`}
          onSelect={() => onSelectId(`tech-${tech.id}`)}
          language={language}
        />
      ))}

      {places.map((place) => (
        <PlaceAdvancedMarker
          key={`place-${place.id}`}
          place={place}
          isSelected={selectedId === `place-${place.id}`}
          onSelect={() => onSelectId(`place-${place.id}`)}
          language={language}
        />
      ))}
    </GoogleMap>
  );
}

function LeafletFallbackMap({
  center,
  technicians,
  places,
  onSelectId,
  language,
}: TechnicianMapProps & { language: 'en' | 'ar' }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: 11,
      scrollWheelZoom: false,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    map.setView([center.lat, center.lng], 11, { animate: true });
    group.clearLayers();

    const originIcon = L.divIcon({
      className: '',
      html: '<div style="width:14px;height:14px;border-radius:9999px;background:#e11d48;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.4)"></div>',
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    });
    L.marker([center.lat, center.lng], { icon: originIcon })
      .addTo(group)
      .bindPopup(language === 'ar' ? 'نقطة البحث المحددة' : 'Selected Search Center');

    technicians.forEach((tech) => {
      const bg = tech.is_emergency_24_7 ? '#D97706' : '#0F172A';
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:18px;height:18px;border-radius:6px;background:${bg};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35)"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });

      const popupEl = document.createElement('div');
      popupEl.style.fontFamily = 'sans-serif';
      popupEl.style.fontSize = '12px';

      const badge = document.createElement('div');
      badge.style.color = '#B45309';
      badge.style.fontWeight = '600';
      badge.textContent =
        language === 'ar' ? 'فني موثق عبر لينكدإن' : 'LinkedIn Verified Specialist';

      const title = document.createElement('div');
      title.style.fontWeight = '700';
      title.style.marginTop = '2px';
      title.textContent = language === 'ar' ? tech.full_name_ar : tech.full_name_en;

      const area = document.createElement('div');
      area.style.color = '#475569';
      area.textContent = language === 'ar' ? tech.industrial_area_ar : tech.industrial_area_en;

      const phoneEl = document.createElement('a');
      phoneEl.href = formatKsaTelUri(tech.phone);
      phoneEl.style.display = 'inline-block';
      phoneEl.style.marginTop = '4px';
      phoneEl.style.color = '#0369A1';
      phoneEl.style.fontWeight = '600';
      phoneEl.textContent = tech.phone;

      popupEl.append(badge, title, area, phoneEl);

      const m = L.marker([tech.lat, tech.lng], { icon }).addTo(group);
      m.bindPopup(popupEl);
      m.on('click', () => onSelectId(`tech-${tech.id}`));
    });

    places.forEach((place) => {
      const icon = L.divIcon({
        className: '',
        html: '<div style="width:18px;height:18px;border-radius:9999px;background:#0284C7;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35)"></div>',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });

      const popupEl = document.createElement('div');
      popupEl.style.fontFamily = 'sans-serif';
      popupEl.style.fontSize = '12px';

      const badge = document.createElement('div');
      badge.style.color = '#0369A1';
      badge.style.fontWeight = '600';
      badge.textContent =
        language === 'ar' ? 'ورشة موثقة من خرائط جوجل' : 'Google Verified Workshop';

      const title = document.createElement('div');
      title.style.fontWeight = '700';
      title.style.marginTop = '2px';
      title.textContent = place.name;

      const addr = document.createElement('div');
      addr.style.color = '#475569';
      addr.textContent = place.address;

      popupEl.append(badge, title, addr);

      const m = L.marker([place.lat, place.lng], { icon }).addTo(group);
      m.bindPopup(popupEl);
      m.on('click', () => onSelectId(`place-${place.id}`));
    });
  }, [center.lat, center.lng, technicians, places, language, onSelectId]);

  return <div ref={containerRef} className="w-full h-full z-10" />;
}

export function TechnicianMap(props: TechnicianMapProps) {
  const { language, quotaExceeded } = useApp();
  const [useOsmFallback, setUseOsmFallback] = useState<boolean>(!GOOGLE_MAPS_KEY);

  const effectiveFallback = useOsmFallback || quotaExceeded || !GOOGLE_MAPS_KEY;

  return (
    <div className="relative w-full h-[420px] lg:h-[520px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
      {/* Map Engine Switcher & Legend Overlay */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 flex flex-wrap items-center gap-3 shadow-sm">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-600 inline-block" />
            <span>{language === 'ar' ? 'ورش جوجل' : 'Google Places'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-900 inline-block" />
            <span>{language === 'ar' ? 'فنيو لينكدإن' : 'LinkedIn Specialist'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" />
            <span>{language === 'ar' ? 'طوارئ ٢٤/٧' : '24/7 Emergency'}</span>
          </span>
        </div>

        {GOOGLE_MAPS_KEY && !quotaExceeded && (
          <button
            type="button"
            onClick={() => setUseOsmFallback((prev) => !prev)}
            className="pointer-events-auto inline-flex items-center gap-1.5 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 shadow-sm cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-sky-600" />
            <span>
              {effectiveFallback
                ? language === 'ar'
                  ? 'التبديل إلى خرائط جوجل'
                  : 'Switch to Google Maps'
                : language === 'ar'
                ? 'عرض خريطة OpenStreetMap'
                : 'OpenStreetMap View'}
            </span>
          </button>
        )}
      </div>

      {effectiveFallback ? (
        <LeafletFallbackMap {...props} language={language} />
      ) : (
        <APIProvider
          apiKey={GOOGLE_MAPS_KEY}
          libraries={['marker']}
          language={language}
          region="SA"
        >
          <GoogleMapInner
            {...props}
            language={language}
            onFallbackNeeded={() => setUseOsmFallback(true)}
          />
        </APIProvider>
      )}
    </div>
  );
}
