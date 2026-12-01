export type Language = 'en' | 'ar';
export type UnitSystem = 'metric' | 'imperial';

export type SectorType =
  | 'Oil & Gas'
  | 'Petrochemicals'
  | 'Manufacturing'
  | 'Food & Pharma';

export type CompressorCategory =
  | 'rotary-screw-fixed'
  | 'rotary-screw-vsd'
  | 'oil-free'
  | 'reciprocating'
  | 'centrifugal'
  | 'portable-diesel'
  | 'dryers'
  | 'filters-receivers';

export interface CompressorSystem {
  id: string;
  slug: string;
  category: CompressorCategory;
  imageUrl?: string;
  nameEn: string;
  nameAr: string;
  subtitleEn: string;
  subtitleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  powerKwMin: number;
  powerKwMax: number;
  flowM3MinMin: number;
  flowM3MinMax: number;
  pressureBarMin: number;
  pressureBarMax: number;
  ambientRatingC: number;
  oilClass: string;
  noiseDb: string;
  coolingTypeEn: string;
  coolingTypeAr: string;
  sectors: SectorType[];
  ksaHighlightsEn: string[];
  ksaHighlightsAr: string[];
  maintenanceIntervalHours: number;
}

export interface LinkedInPost {
  id: number;
  slug: string;
  title_en: string;
  title_ar: string;
  excerpt_en: string;
  excerpt_ar: string;
  content_en: string;
  content_ar: string;
  linkedin_url: string;
  image_url: string | null;
  category: string;
  published_at: string;
  created_at: string;
}

export interface Technician {
  id: number;
  full_name_en: string;
  full_name_ar: string;
  headline_en: string;
  headline_ar: string;
  linkedin_url: string;
  phone: string;
  whatsapp: string;
  city: string;
  industrial_area_en: string;
  industrial_area_ar: string;
  lat: number;
  lng: number;
  certifications: string[];
  brands: string[];
  is_emergency_24_7: boolean;
  years_experience: number;
  status: 'approved' | 'pending' | 'rejected';
  created_at: string;
  distanceKm?: number;
}

export interface GooglePlaceWorkshop {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating: number | null;
  userRatingCount: number | null;
  phone: string | null;
  websiteUri: string | null;
  googleMapsUri: string | null;
  openNow: boolean | null;
  businessStatus: string | null;
  distanceKm?: number;
}
