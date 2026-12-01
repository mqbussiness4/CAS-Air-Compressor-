import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { db } from './server/db.ts';
import { COMPRESSOR_CATALOG } from './src/data/compressors.ts';
import { haversineDistanceKm } from './src/data/ksaLocations.ts';

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Ephemeral fallback secret for HMAC session signing if SESSION_SECRET is unset
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

function getBaseUrl(req: Request): string {
  const custom = (process.env.CUSTOM_DOMAIN || '').trim().replace(/\/+$/, '');
  if (custom && /^https?:\/\//i.test(custom)) return custom;
  const appUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (appUrl && appUrl !== 'MY_APP_URL' && /^https?:\/\//i.test(appUrl)) return appUrl;
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.get('host') || 'najdair.sa';
  return `${proto}://${host}`;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80) || `insight-${Date.now()}`;
}

function isSafeHttpsUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeLinkedInUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    return host === 'linkedin.com' || host.endsWith('.linkedin.com');
  } catch {
    return false;
  }
}

function isSafeImagePathOrUrl(raw: string | null | undefined): boolean {
  if (!raw) return true;
  if (raw.startsWith('/src/assets/')) return true;
  return isSafeHttpsUrl(raw);
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return timingSafeMatch(derived, hash);
}

function signAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + 1000 * 60 * 60 * 12,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!timingSafeMatch(sig, expectedSig)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function getBearerToken(req: Request): string | undefined {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return undefined;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = getBearerToken(req);
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Unauthorized admin session' });
    return;
  }
  next();
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---------- HEALTH ----------
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

// ---------- LINKEDIN POSTS & INSIGHTS ----------
app.get('/api/posts', (_req: Request, res: Response) => {
  const rows = db
    .prepare('SELECT * FROM linkedin_posts ORDER BY published_at DESC, id DESC')
    .all();
  res.json({ posts: rows });
});

app.get('/api/posts/:slug', (req: Request, res: Response) => {
  const slug = String(req.params.slug || '');
  const row = db.prepare('SELECT * FROM linkedin_posts WHERE slug = ?').get(slug);
  if (!row) {
    res.status(404).json({ error: 'Article not found' });
    return;
  }
  res.json({ post: row });
});

// Webhook endpoint compatible with Make.com / RSS.app
app.post('/api/webhooks/linkedin', (req: Request, res: Response) => {
  const configuredSecret = (process.env.LINKEDIN_WEBHOOK_SECRET || '').trim();
  if (configuredSecret) {
    const headerSecret =
      String(req.headers['x-webhook-secret'] || '').trim() ||
      (getBearerToken(req) || '');
    if (!headerSecret || !timingSafeMatch(headerSecret, configuredSecret)) {
      res.status(401).json({ error: 'Invalid webhook secret' });
      return;
    }
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const titleEn = String(body.title_en || body.title || '').trim();
  const titleAr = String(body.title_ar || titleEn).trim();
  const excerptEn = String(body.excerpt_en || body.excerpt || body.description || '').trim();
  const excerptAr = String(body.excerpt_ar || excerptEn).trim();
  const contentEn = String(body.content_en || body.content || excerptEn).trim();
  const contentAr = String(body.content_ar || contentEn).trim();
  const linkedinUrl = String(body.linkedin_url || body.url || body.link || '').trim();
  const imageUrl = body.image_url ? String(body.image_url).trim() : body.image ? String(body.image).trim() : null;
  const category = String(body.category || 'LinkedIn Update').trim().slice(0, 60);
  const publishedAt = String(body.published_at || new Date().toISOString().slice(0, 10)).slice(0, 10);

  if (!titleEn || titleEn.length < 4 || !excerptEn || !linkedinUrl) {
    res.status(400).json({ error: 'Missing required fields: title, excerpt, and linkedin_url' });
    return;
  }
  if (!isSafeLinkedInUrl(linkedinUrl)) {
    res.status(400).json({ error: 'linkedin_url must be a valid https://linkedin.com URL' });
    return;
  }
  if (!isSafeImagePathOrUrl(imageUrl)) {
    res.status(400).json({ error: 'Invalid image_url scheme' });
    return;
  }

  const baseSlug = slugify(String(body.slug || titleEn));
  const existing = db.prepare('SELECT id FROM linkedin_posts WHERE slug = ?').get(baseSlug);
  const finalSlug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
  const now = new Date().toISOString();

  const result = db
    .prepare(
      `INSERT INTO linkedin_posts (
        slug, title_en, title_ar, excerpt_en, excerpt_ar,
        content_en, content_ar, linkedin_url, image_url, category, published_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      finalSlug,
      titleEn,
      titleAr,
      excerptEn,
      excerptAr,
      contentEn,
      contentAr,
      linkedinUrl,
      imageUrl,
      category,
      publishedAt,
      now
    );

  const created = db
    .prepare('SELECT * FROM linkedin_posts WHERE id = ?')
    .get(result.lastInsertRowid);

  res.status(201).json({
    post: created,
    seoUrl: `${getBaseUrl(req)}/insights/${finalSlug}`,
  });
});

// ---------- TECHNICIANS DIRECTORY ----------
interface TechnicianDbRow {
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
  certifications: string;
  brands: string;
  is_emergency_24_7: number;
  years_experience: number;
  status: 'approved' | 'pending' | 'rejected';
  created_at: string;
}

function mapTechRow(row: TechnicianDbRow, originLat?: number, originLng?: number) {
  let certifications: string[] = [];
  let brands: string[] = [];
  try {
    certifications = JSON.parse(row.certifications);
  } catch {
    certifications = [];
  }
  try {
    brands = JSON.parse(row.brands);
  } catch {
    brands = [];
  }

  const distanceKm =
    typeof originLat === 'number' &&
    typeof originLng === 'number' &&
    Number.isFinite(originLat) &&
    Number.isFinite(originLng)
      ? haversineDistanceKm(originLat, originLng, row.lat, row.lng)
      : undefined;

  return {
    ...row,
    certifications,
    brands,
    is_emergency_24_7: Boolean(row.is_emergency_24_7),
    distanceKm,
  };
}

app.get('/api/technicians', (req: Request, res: Response) => {
  const latParam = req.query.lat ? Number(req.query.lat) : undefined;
  const lngParam = req.query.lng ? Number(req.query.lng) : undefined;
  const brand = String(req.query.brand || '').trim();
  const city = String(req.query.city || '').trim();
  const emergencyOnly = req.query.emergencyOnly === 'true' || req.query.emergencyOnly === '1';
  const includeAll =
    req.query.includeAll === 'true' && verifyAdminToken(getBearerToken(req));

  const rows = (includeAll
    ? db.prepare('SELECT * FROM technicians ORDER BY id DESC').all()
    : db
        .prepare("SELECT * FROM technicians WHERE status = 'approved' ORDER BY id DESC")
        .all()) as TechnicianDbRow[];

  let mapped = rows.map((r) => mapTechRow(r, latParam, lngParam));

  if (brand) {
    mapped = mapped.filter((t) =>
      t.brands.some((b) => b.toLowerCase() === brand.toLowerCase())
    );
  }
  if (city) {
    mapped = mapped.filter((t) =>
      t.city.toLowerCase().includes(city.toLowerCase())
    );
  }
  if (emergencyOnly) {
    mapped = mapped.filter((t) => t.is_emergency_24_7);
  }

  if (typeof latParam === 'number' && Number.isFinite(latParam)) {
    mapped.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  }

  res.json({ technicians: mapped });
});

app.post('/api/technicians/register', (req: Request, res: Response) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const fullNameEn = String(body.full_name_en || '').trim();
  const fullNameAr = String(body.full_name_ar || fullNameEn).trim();
  const headlineEn = String(body.headline_en || '').trim();
  const headlineAr = String(body.headline_ar || headlineEn).trim();
  const linkedinUrl = String(body.linkedin_url || '').trim();
  const phone = String(body.phone || '').trim();
  const whatsapp = String(body.whatsapp || phone).trim();
  const city = String(body.city || '').trim();
  const industrialAreaEn = String(body.industrial_area_en || city).trim();
  const industrialAreaAr = String(body.industrial_area_ar || industrialAreaEn).trim();
  const lat = Number(body.lat);
  const lng = Number(body.lng);
  const yearsExperience = Math.max(1, Math.min(50, Number(body.years_experience || 5)));
  const isEmergency = Boolean(body.is_emergency_24_7);

  const certifications = Array.isArray(body.certifications)
    ? body.certifications.map((x) => String(x).trim()).filter(Boolean).slice(0, 10)
    : [];
  const brands = Array.isArray(body.brands)
    ? body.brands.map((x) => String(x).trim()).filter(Boolean).slice(0, 10)
    : [];

  if (!fullNameEn || fullNameEn.length < 3 || !headlineEn || !phone || !city) {
    res.status(400).json({ error: 'Please complete all required technician fields.' });
    return;
  }
  if (!isSafeLinkedInUrl(linkedinUrl)) {
    res.status(400).json({ error: 'Please enter a valid https://www.linkedin.com/... profile URL.' });
    return;
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 15 || lat > 33 || lng < 34 || lng > 56) {
    res.status(400).json({ error: 'Coordinates must fall within Saudi Arabia (lat 15..33, lng 34..56).' });
    return;
  }

  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO technicians (
        full_name_en, full_name_ar, headline_en, headline_ar, linkedin_url,
        phone, whatsapp, city, industrial_area_en, industrial_area_ar,
        lat, lng, certifications, brands, is_emergency_24_7, years_experience, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    )
    .run(
      fullNameEn,
      fullNameAr,
      headlineEn,
      headlineAr,
      linkedinUrl,
      phone,
      whatsapp,
      city,
      industrialAreaEn,
      industrialAreaAr,
      lat,
      lng,
      JSON.stringify(certifications),
      JSON.stringify(brands),
      isEmergency ? 1 : 0,
      yearsExperience,
      now
    );

  res.status(201).json({
    id: result.lastInsertRowid,
    status: 'pending',
    message: 'Profile submitted and pending admin verification.',
  });
});

// ---------- GOOGLE PLACES API (NEW) SERVER PROXY ----------
interface GooglePlaceNewResult {
  id?: string;
  displayName?: { text?: string; languageCode?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  rating?: number;
  userRatingCount?: number;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  googleMapsUri?: string;
  currentOpeningHours?: { openNow?: boolean };
  businessStatus?: string;
}

app.get('/api/places/search', async (req: Request, res: Response) => {
  const lat = Number(req.query.lat ?? 24.5446);
  const lng = Number(req.query.lng ?? 46.9065);
  const radius = Math.max(2000, Math.min(50000, Number(req.query.radius ?? 45000)));
  const query = String(
    req.query.query || 'air compressor repair pneumatic service workshop'
  )
    .trim()
    .slice(0, 120);
  const lang = req.query.lang === 'ar' ? 'ar' : 'en';

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    res.status(400).json({ error: 'Invalid coordinates' });
    return;
  }

  // Round coordinates to 2 decimal places (~1km) for efficient TTL caching
  const cacheKey = `${lat.toFixed(2)}:${lng.toFixed(2)}:${radius}:${lang}:${query.toLowerCase()}`;
  const nowMs = Date.now();
  const cached = db
    .prepare('SELECT payload, expires_at FROM places_cache WHERE cache_key = ?')
    .get(cacheKey) as { payload: string; expires_at: number } | undefined;

  if (cached && cached.expires_at > nowMs) {
    try {
      const parsed = JSON.parse(cached.payload) as Array<Record<string, unknown>>;
      const withDistance = parsed
        .map((p) => ({
          ...p,
          distanceKm: haversineDistanceKm(lat, lng, Number(p.lat), Number(p.lng)),
        }))
        .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
      res.json({ places: withDistance, source: 'cache' });
      return;
    } catch {
      // fall through to live query
    }
  }

  const apiKey = (
    process.env.GOOGLE_MAPS_SERVER_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    ''
  ).trim();

  if (!apiKey) {
    res.json({
      places: [],
      source: 'unconfigured',
      message: 'Google Places API key is not configured on the server.',
    });
    return;
  }

  try {
    // Google Places API (New) Text Search
    const endpoint = 'https://places.googleapis.com/v1/places:searchText';
    const fieldMask = [
      'places.id',
      'places.displayName',
      'places.formattedAddress',
      'places.location',
      'places.rating',
      'places.userRatingCount',
      'places.nationalPhoneNumber',
      'places.internationalPhoneNumber',
      'places.websiteUri',
      'places.googleMapsUri',
      'places.currentOpeningHours',
      'places.businessStatus',
    ].join(',');

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': fieldMask,
        'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
      },
      body: JSON.stringify({
        textQuery: `${query} Saudi Arabia`,
        languageCode: lang,
        regionCode: 'SA',
        pageSize: 12,
        locationBias: {
          circle: {
            center: { latitude: lat, longitude: lng },
            radius,
          },
        },
      }),
    });

    if (response.status === 429) {
      res.status(429).json({ error: 'QUOTA_EXCEEDED', quotaExceeded: true, places: [] });
      return;
    }

    const payload = (await response.json()) as {
      places?: GooglePlaceNewResult[];
      error?: { status?: string; message?: string };
    };

    if (!response.ok) {
      if (payload.error?.status === 'RESOURCE_EXHAUSTED') {
        res.status(429).json({ error: 'QUOTA_EXCEEDED', quotaExceeded: true, places: [] });
        return;
      }
      res.status(502).json({
        error: payload.error?.message || 'Unable to query Google Places API',
        places: [],
      });
      return;
    }

    const mapped = (payload.places || [])
      .filter((p) => p.location?.latitude != null && p.location?.longitude != null)
      .map((p) => {
        const pLat = p.location!.latitude!;
        const pLng = p.location!.longitude!;
        return {
          id: p.id || `place-${Math.random().toString(36).slice(2, 9)}`,
          name: p.displayName?.text || 'Industrial Air Service Workshop',
          address: p.formattedAddress || 'Saudi Arabia',
          lat: pLat,
          lng: pLng,
          rating: typeof p.rating === 'number' ? p.rating : null,
          userRatingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : null,
          phone: p.internationalPhoneNumber || p.nationalPhoneNumber || null,
          websiteUri: p.websiteUri || null,
          googleMapsUri: p.googleMapsUri || null,
          openNow: typeof p.currentOpeningHours?.openNow === 'boolean' ? p.currentOpeningHours.openNow : null,
          businessStatus: p.businessStatus || null,
          distanceKm: haversineDistanceKm(lat, lng, pLat, pLng),
        };
      })
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));

    // Cache for 24 hours (well under Google Maps 30-day ToS ceiling)
    const ttlMs = 1000 * 60 * 60 * 24;
    db.prepare(
      `INSERT INTO places_cache (cache_key, payload, fetched_at, expires_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(cache_key) DO UPDATE SET
         payload = excluded.payload,
         fetched_at = excluded.fetched_at,
         expires_at = excluded.expires_at`
    ).run(cacheKey, JSON.stringify(mapped), nowMs, nowMs + ttlMs);

    res.json({ places: mapped, source: 'live' });
  } catch (err) {
    console.error('Google Places proxy error:', err);
    res.status(502).json({ error: 'Network error contacting Google Places API', places: [] });
  }
});

// ---------- ADMIN AUTH & MANAGEMENT ----------
app.get('/api/admin/status', (_req: Request, res: Response) => {
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  const row = db
    .prepare("SELECT value FROM admin_settings WHERE key = 'admin_password_hash'")
    .get() as { value: string } | undefined;

  res.json({
    configuredViaEnv: Boolean(envPass),
    claimed: Boolean(envPass || row?.value),
  });
});

app.post('/api/admin/claim', (req: Request, res: Response) => {
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPass) {
    res.status(409).json({ error: 'Admin passcode is already configured via environment variable.' });
    return;
  }
  const existing = db
    .prepare("SELECT value FROM admin_settings WHERE key = 'admin_password_hash'")
    .get() as { value: string } | undefined;
  if (existing?.value) {
    res.status(409).json({ error: 'Admin access has already been claimed. Please sign in.' });
    return;
  }

  const password = String((req.body as Record<string, unknown>)?.password || '');
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters.' });
    return;
  }

  const hashed = hashPassword(password);
  db.prepare("INSERT INTO admin_settings (key, value) VALUES ('admin_password_hash', ?)").run(
    hashed
  );
  res.json({ token: signAdminToken() });
});

app.post('/api/admin/login', (req: Request, res: Response) => {
  const password = String((req.body as Record<string, unknown>)?.password || '');
  const envPass = (process.env.ADMIN_PASSCODE || '').trim();

  if (envPass) {
    if (!timingSafeMatch(password, envPass)) {
      res.status(401).json({ error: 'Invalid admin passcode' });
      return;
    }
    res.json({ token: signAdminToken() });
    return;
  }

  const row = db
    .prepare("SELECT value FROM admin_settings WHERE key = 'admin_password_hash'")
    .get() as { value: string } | undefined;
  if (!row?.value) {
    res.status(400).json({ error: 'Admin password not yet claimed' });
    return;
  }
  if (!verifyPassword(password, row.value)) {
    res.status(401).json({ error: 'Invalid admin password' });
    return;
  }
  res.json({ token: signAdminToken() });
});

app.post('/api/admin/posts', requireAdmin, (req: Request, res: Response) => {
  const body = (req.body || {}) as Record<string, unknown>;
  const titleEn = String(body.title_en || '').trim();
  const titleAr = String(body.title_ar || titleEn).trim();
  const excerptEn = String(body.excerpt_en || '').trim();
  const excerptAr = String(body.excerpt_ar || excerptEn).trim();
  const contentEn = String(body.content_en || excerptEn).trim();
  const contentAr = String(body.content_ar || contentEn).trim();
  const linkedinUrl = String(body.linkedin_url || '').trim();
  const imageUrl = body.image_url ? String(body.image_url).trim() : null;
  const category = String(body.category || 'Engineering').trim().slice(0, 60);
  const publishedAt = String(body.published_at || new Date().toISOString().slice(0, 10)).slice(0, 10);

  if (!titleEn || !excerptEn || !linkedinUrl) {
    res.status(400).json({ error: 'Title, excerpt, and LinkedIn post URL are required.' });
    return;
  }
  if (!isSafeLinkedInUrl(linkedinUrl)) {
    res.status(400).json({ error: 'LinkedIn URL must be https://www.linkedin.com/...' });
    return;
  }
  if (!isSafeImagePathOrUrl(imageUrl)) {
    res.status(400).json({ error: 'Image URL must be a valid https URL or local asset path.' });
    return;
  }

  const baseSlug = slugify(String(body.slug || titleEn));
  const exists = db.prepare('SELECT id FROM linkedin_posts WHERE slug = ?').get(baseSlug);
  const finalSlug = exists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
  const now = new Date().toISOString();

  const result = db
    .prepare(
      `INSERT INTO linkedin_posts (
        slug, title_en, title_ar, excerpt_en, excerpt_ar,
        content_en, content_ar, linkedin_url, image_url, category, published_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      finalSlug,
      titleEn,
      titleAr,
      excerptEn,
      excerptAr,
      contentEn,
      contentAr,
      linkedinUrl,
      imageUrl,
      category,
      publishedAt,
      now
    );

  const post = db.prepare('SELECT * FROM linkedin_posts WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ post });
});

app.delete('/api/admin/posts/:id', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid post ID' });
    return;
  }
  db.prepare('DELETE FROM linkedin_posts WHERE id = ?').run(id);
  res.json({ deleted: true });
});

app.patch('/api/admin/technicians/:id/status', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const status = String((req.body as Record<string, unknown>)?.status || '');
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid technician ID' });
    return;
  }
  if (status !== 'approved' && status !== 'pending' && status !== 'rejected') {
    res.status(400).json({ error: 'Status must be approved, pending, or rejected' });
    return;
  }
  db.prepare('UPDATE technicians SET status = ? WHERE id = ?').run(status, id);
  res.json({ updated: true, status });
});

app.delete('/api/admin/technicians/:id', requireAdmin, (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid technician ID' });
    return;
  }
  db.prepare('DELETE FROM technicians WHERE id = ?').run(id);
  res.json({ deleted: true });
});

// ---------- DYNAMIC SEO ROUTES: /robots.txt & /sitemap.xml ----------
app.get('/robots.txt', (req: Request, res: Response) => {
  const base = getBaseUrl(req);
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', (req: Request, res: Response) => {
  const base = getBaseUrl(req);
  const posts = db
    .prepare('SELECT slug, published_at FROM linkedin_posts ORDER BY published_at DESC')
    .all() as Array<{ slug: string; published_at: string }>;
  const techs = db
    .prepare("SELECT id, created_at FROM technicians WHERE status = 'approved'")
    .all() as Array<{ id: number; created_at: string }>;

  const urls: Array<{ loc: string; lastmod?: string; priority: string }> = [
    { loc: `${base}/`, priority: '1.0' },
    { loc: `${base}/compressors`, priority: '0.9' },
    { loc: `${base}/calculators`, priority: '0.9' },
    { loc: `${base}/technicians`, priority: '0.9' },
    { loc: `${base}/technicians/register`, priority: '0.7' },
    ...COMPRESSOR_CATALOG.map((c) => ({
      loc: `${base}/compressors/${c.slug}`,
      priority: '0.8',
    })),
    ...posts.map((p) => ({
      loc: `${base}/insights/${p.slug}`,
      lastmod: p.published_at,
      priority: '0.8',
    })),
    ...techs.map((t) => ({
      loc: `${base}/technicians?highlight=${t.id}`,
      lastmod: t.created_at.slice(0, 10),
      priority: '0.6',
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `\n    <lastmod>${escapeXml(u.lastmod)}</lastmod>` : ''}
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  res.type('application/xml').send(xml);
});

function buildSsrMetaForUrl(urlPath: string, baseUrl: string): string {
  const cleanPath = urlPath.split('?')[0];
  const canonicalUrl = `${baseUrl}${cleanPath === '/' ? '' : cleanPath}`;

  if (cleanPath.startsWith('/insights/')) {
    const slug = cleanPath.replace('/insights/', '').replace(/\/+$/, '');
    const post = db
      .prepare('SELECT * FROM linkedin_posts WHERE slug = ?')
      .get(slug) as
      | {
          slug: string;
          title_en: string;
          excerpt_en: string;
          content_en: string;
          linkedin_url: string;
          image_url: string | null;
          published_at: string;
        }
      | undefined;

    if (post) {
      const ld = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: post.title_en,
        description: post.excerpt_en,
        datePublished: post.published_at,
        mainEntityOfPage: canonicalUrl,
        publisher: {
          '@type': 'Organization',
          name: 'NajdAir Industrial',
          url: baseUrl,
        },
        sameAs: post.linkedin_url,
      };
      const safeLd = JSON.stringify(ld).replace(/</g, '\\u003c');
      return `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />
    <meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />
    <meta property="article:published_time" content="${escapeHtmlAttr(post.published_at)}" />
    <script type="application/ld+json">${safeLd}</script>`;
    }
  }

  const orgLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'NajdAir Industrial',
    url: canonicalUrl,
    applicationCategory: 'BusinessApplication',
    areaServed: 'SA',
    description:
      'Saudi Arabia B2B compressed air systems catalog, SAR efficiency calculators, and certified technician locator.',
  };
  const safeOrgLd = JSON.stringify(orgLd).replace(/</g, '\\u003c');
  return `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />
    <meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />
    <script type="application/ld+json">${safeOrgLd}</script>`;
}

// ---------- VITE / STATIC SERVING ----------
async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    app.use(vite.middlewares);

    app.get('*', async (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        let template = fs.readFileSync(indexPath, 'utf-8');
        const baseUrl = getBaseUrl(req);
        const ssrMeta = buildSsrMetaForUrl(req.originalUrl, baseUrl);
        template = template.replace('<!--SSR_HEAD_META-->', ssrMeta);

        if (req.path.startsWith('/insights/')) {
          const slug = req.path.replace('/insights/', '').replace(/\/+$/, '');
          const post = db
            .prepare('SELECT title_en, excerpt_en FROM linkedin_posts WHERE slug = ?')
            .get(slug) as { title_en: string; excerpt_en: string } | undefined;
          if (post) {
            template = template
              .replace(
                /<title>.*?<\/title>/,
                `<title>${escapeHtmlAttr(post.title_en)} – NajdAir Industrial</title>`
              )
              .replace(
                /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
                `<meta name="description" content="${escapeHtmlAttr(post.excerpt_en)}" />`
              )
              .replace(
                /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
                `<meta property="og:title" content="${escapeHtmlAttr(post.title_en)}" />`
              )
              .replace(
                /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
                `<meta property="og:description" content="${escapeHtmlAttr(post.excerpt_en)}" />`
              );
          }
        }

        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));

    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexPath = path.join(distDir, 'index.html');
      let html = fs.readFileSync(indexPath, 'utf-8');
      const baseUrl = getBaseUrl(req);
      const ssrMeta = buildSsrMetaForUrl(req.originalUrl, baseUrl);
      html = html.replace('<!--SSR_HEAD_META-->', ssrMeta);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NajdAir Industrial server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
