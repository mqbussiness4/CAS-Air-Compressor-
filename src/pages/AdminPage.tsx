import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Lock, Trash2, Webhook, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';
import type { LinkedInPost, Technician } from '../types/domain';

type AdminTab = 'posts' | 'technicians';

export function AdminPage({ defaultTab = 'posts' }: { defaultTab?: AdminTab }) {
  const { language, adminToken, setAdminToken, navigate } = useApp();

  const [tab, setTab] = useState<AdminTab>(defaultTab);
  const [adminStatus, setAdminStatus] = useState<{
    configuredViaEnv: boolean;
    claimed: boolean;
  } | null>(null);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // LinkedIn Publisher State
  const [posts, setPosts] = useState<LinkedInPost[]>([]);
  const [titleEn, setTitleEn] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [excerptEn, setExcerptEn] = useState('');
  const [excerptAr, setExcerptAr] = useState('');
  const [contentEn, setContentEn] = useState('');
  const [contentAr, setContentAr] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('https://www.linkedin.com/feed/update/');
  const [imageUrl, setImageUrl] = useState('/src/assets/images/compressor_rotary_screw_1796068307905.jpg');
  const [category, setCategory] = useState('Engineering');
  const [postMsg, setPostMsg] = useState('');
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  // Technicians Moderation State
  const [technicians, setTechnicians] = useState<Technician[]>([]);

  useEffect(() => {
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data: { configuredViaEnv: boolean; claimed: boolean }) => setAdminStatus(data))
      .catch(() => {});
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!adminToken) return;
    const [postsRes, techsRes] = await Promise.all([
      fetch('/api/posts'),
      fetch('/api/technicians?includeAll=true', {
        headers: { Authorization: `Bearer ${adminToken}` },
      }),
    ]);

    if (postsRes.ok) {
      const pData = (await postsRes.json()) as { posts?: LinkedInPost[] };
      setPosts(pData.posts || []);
    }
    if (techsRes.ok) {
      const tData = (await techsRes.json()) as { technicians?: Technician[] };
      setTechnicians(tData.technicians || []);
    }
  }, [adminToken]);

  useEffect(() => {
    if (adminToken) {
      loadAdminData();
    }
  }, [adminToken, loadAdminData]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = adminStatus?.claimed ? '/api/admin/login' : '/api/admin/claim';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed');
        return;
      }
      setAdminToken(data.token);
      setPassword('');
    } catch {
      setAuthError('Network error during authentication');
    }
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setPostMsg('');

    const res = await fetch('/api/admin/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title_en: titleEn,
        title_ar: titleAr || titleEn,
        excerpt_en: excerptEn,
        excerpt_ar: excerptAr || excerptEn,
        content_en: contentEn || excerptEn,
        content_ar: contentAr || contentEn || excerptEn,
        linkedin_url: linkedinUrl,
        image_url: imageUrl || null,
        category,
      }),
    });

    const data = (await res.json()) as { post?: LinkedInPost; error?: string };
    if (!res.ok) {
      setPostMsg(data.error || 'Failed to publish post');
      return;
    }

    setTitleEn('');
    setTitleAr('');
    setExcerptEn('');
    setExcerptAr('');
    setContentEn('');
    setContentAr('');
    setPostMsg(
      data.post
        ? `Published SEO route: /insights/${data.post.slug}`
        : 'Published successfully'
    );
    loadAdminData();
  };

  const handleDeletePost = async (id: number) => {
    if (!adminToken) return;
    await fetch(`/api/admin/posts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    loadAdminData();
  };

  const handleUpdateTechStatus = async (
    id: number,
    status: 'approved' | 'pending' | 'rejected'
  ) => {
    if (!adminToken) return;
    await fetch(`/api/admin/technicians/${id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status }),
    });
    loadAdminData();
  };

  const webhookEndpointUrl = `${window.location.origin}/api/webhooks/linkedin`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SeoHead
        title="Publisher & Directory Moderation Console – NajdAir Industrial"
        description="Manage SEO-indexed LinkedIn Company posts, Make.com/RSS.app webhooks, and KSA technician profile approvals."
        canonicalPath="/admin/linkedin-posts"
      />

      {!adminToken ? (
        <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5 text-slate-900">
            <Lock className="w-5 h-5 text-sky-700" />
            <h1 className="text-xl font-bold">
              {adminStatus && !adminStatus.claimed
                ? language === 'ar'
                  ? 'تعيين كلمة مرور الإدارة لأول مرة'
                  : 'Claim Admin Access (First-Run Setup)'
                : language === 'ar'
                ? 'تسجيل دخول لوحة الإدارة'
                : 'Admin Console Sign In'}
            </h1>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {adminStatus && !adminStatus.claimed
              ? 'No ADMIN_PASSCODE environment secret is set yet. Choose an initial admin password (8+ characters) to secure LinkedIn publishing and technician approvals.'
              : 'Sign in with your administrator passcode to publish SEO-indexed LinkedIn posts and verify Saudi technician profiles.'}
          </p>

          {authError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {adminStatus && !adminStatus.claimed ? 'Create Admin Password' : 'Admin Passcode'}
              </label>
              <input
                type="password"
                required
                minLength={adminStatus && !adminStatus.claimed ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg cursor-pointer"
            >
              {adminStatus && !adminStatus.claimed ? 'Claim & Enter Console' : 'Sign In'}
            </button>
          </form>
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                {language === 'ar'
                  ? 'لوحة نشر لينكدإن واعتماد الفنيين'
                  : 'LinkedIn SEO Publisher & Directory Moderation'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Every published post automatically updates /insights/[slug] and /sitemap.xml.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setTab('posts')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    tab === 'posts'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  LinkedIn Posts ({posts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('technicians')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    tab === 'technicians'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Technician Approvals (
                  {technicians.filter((t) => t.status === 'pending').length} pending)
                </button>
              </div>

              <button
                type="button"
                onClick={() => setAdminToken(null)}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>

          {tab === 'posts' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handlePublishPost}
                className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <h2 className="text-lg font-bold text-slate-900">
                  Publish LinkedIn Post to SEO Insights
                </h2>

                {postMsg && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900">
                    {postMsg}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Title (English) *
                    </label>
                    <input
                      type="text"
                      required
                      value={titleEn}
                      onChange={(e) => setTitleEn(e.target.value)}
                      placeholder="Sizing 55°C Air Receivers for Yanbu Refineries"
                      className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      العنوان (بالعربية)
                    </label>
                    <input
                      type="text"
                      value={titleAr}
                      onChange={(e) => setTitleAr(e.target.value)}
                      placeholder="تحجيم خزانات الهواء لدرجة ٥٥ مئوية في مصافي ينبع"
                      className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      LinkedIn Post URL *
                    </label>
                    <input
                      type="url"
                      required
                      value={linkedinUrl}
                      onChange={(e) => setLinkedinUrl(e.target.value)}
                      className="w-full h-10 px-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Category
                    </label>
                    <input
                      type="text"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Image Path or HTTPS URL
                    </label>
                    <input
                      type="text"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      className="w-full h-10 px-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      SEO Meta Excerpt (English) *
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={excerptEn}
                      onChange={(e) => setExcerptEn(e.target.value)}
                      className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      الملخص (بالعربية)
                    </label>
                    <textarea
                      rows={2}
                      value={excerptAr}
                      onChange={(e) => setExcerptAr(e.target.value)}
                      className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Article Body (English)
                    </label>
                    <textarea
                      rows={4}
                      value={contentEn}
                      onChange={(e) => setContentEn(e.target.value)}
                      className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      نص المقال الكامل (بالعربية)
                    </label>
                    <textarea
                      rows={3}
                      value={contentAr}
                      onChange={(e) => setContentAr(e.target.value)}
                      className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg cursor-pointer"
                >
                  Publish to Homepage & Sitemap
                </button>
              </form>

              <div className="lg:col-span-5 space-y-6">
                {/* Make.com / RSS.app Webhook Card */}
                <div className="bg-slate-900 text-white rounded-xl p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-sky-400">
                    <Webhook className="w-4 h-4" />
                    <span>Make.com / RSS.app Automation Webhook</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Connect Make.com or RSS.app to POST new LinkedIn Company Page updates directly into SQLite for automatic SEO indexing:
                  </p>
                  <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs font-mono">
                    <span className="truncate flex-1">{webhookEndpointUrl}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(webhookEndpointUrl);
                        setCopiedWebhook(true);
                        setTimeout(() => setCopiedWebhook(false), 2000);
                      }}
                      className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
                      aria-label="Copy webhook URL"
                    >
                      {copiedWebhook ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <pre className="text-[11px] font-mono text-slate-300 bg-slate-950 border border-slate-800 rounded-lg p-3 overflow-x-auto">
{`POST /api/webhooks/linkedin
Headers: { "x-webhook-secret": "<LINKEDIN_WEBHOOK_SECRET>" }
Body: {
  "title": "...",
  "excerpt": "...",
  "content": "...",
  "linkedin_url": "https://www.linkedin.com/feed/update/..."
}`}
                  </pre>
                </div>

                {/* Indexed Posts List */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Indexed Posts ({posts.length})
                  </h3>
                  <div className="divide-y divide-slate-100">
                    {posts.map((p) => (
                      <div key={p.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <a
                            href={`/insights/${p.slug}`}
                            onClick={(e) => {
                              e.preventDefault();
                              navigate(`/insights/${p.slug}`);
                            }}
                            className="text-sm font-semibold text-slate-900 hover:text-sky-700 block truncate"
                          >
                            {p.title_en}
                          </a>
                          <span className="text-xs font-mono text-slate-500">
                            /insights/{p.slug} · {p.published_at}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeletePost(p.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                          aria-label="Delete post"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'technicians' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="divide-y divide-slate-200">
                {technicians.map((tech) => (
                  <div
                    key={tech.id}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={`font-semibold ${
                            tech.status === 'approved'
                              ? 'text-emerald-700'
                              : tech.status === 'pending'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {tech.status.toUpperCase()}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-600">{tech.city}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-slate-600">{tech.phone}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">
                        {tech.full_name_en}
                      </h3>
                      <p className="text-xs text-slate-600">{tech.headline_en}</p>
                      <a
                        href={tech.linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-mono text-sky-700 underline inline-block"
                      >
                        {tech.linkedin_url}
                      </a>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleUpdateTechStatus(tech.id, 'approved')}
                        disabled={tech.status === 'approved'}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 rounded-lg cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateTechStatus(tech.id, 'rejected')}
                        disabled={tech.status === 'rejected'}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-rose-100 hover:text-rose-800 disabled:opacity-40 rounded-lg cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
