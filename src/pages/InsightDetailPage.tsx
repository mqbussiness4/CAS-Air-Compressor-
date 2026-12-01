import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';
import { STATIC_LINKEDIN_POSTS } from '../data/staticFallback';
import type { LinkedInPost } from '../types/domain';

interface InsightDetailPageProps {
  slug?: string;
}

export function InsightDetailPage({ slug }: InsightDetailPageProps) {
  const { language, navigate } = useApp();
  const [posts, setPosts] = useState<LinkedInPost[]>([]);
  const [post, setPost] = useState<LinkedInPost | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [notFound, setNotFound] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    if (slug) {
      fetch(`/api/posts/${encodeURIComponent(slug)}`)
        .then(async (res) => {
          const isJson = res.headers.get('content-type')?.includes('application/json');
          if (!isJson) {
            const fallback = STATIC_LINKEDIN_POSTS.find((p) => p.slug === slug) || null;
            if (!cancelled) {
              setPost(fallback);
              setNotFound(!fallback);
            }
            return;
          }
          if (!res.ok) {
            if (!cancelled) setNotFound(true);
            return;
          }
          const data = (await res.json()) as { post?: LinkedInPost };
          if (!cancelled && data.post) setPost(data.post);
        })
        .catch(() => {
          const fallback = STATIC_LINKEDIN_POSTS.find((p) => p.slug === slug) || null;
          if (!cancelled) {
            setPost(fallback);
            setNotFound(!fallback);
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      fetch('/api/posts')
        .then(async (res) => {
          const isJson = res.headers.get('content-type')?.includes('application/json');
          if (!res.ok || !isJson) {
            if (!cancelled) setPosts(STATIC_LINKEDIN_POSTS);
            return;
          }
          const data = (await res.json()) as { posts?: LinkedInPost[] };
          if (!cancelled) setPosts(data.posts || STATIC_LINKEDIN_POSTS);
        })
        .catch(() => {
          if (!cancelled) setPosts(STATIC_LINKEDIN_POSTS);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (slug) {
    if (loading) {
      return (
        <div className="max-w-3xl mx-auto px-4 py-16">
          <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      );
    }
    if (notFound || !post) {
      return (
        <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">Insight Not Found</h1>
          <button
            type="button"
            onClick={() => navigate('/insights')}
            className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg cursor-pointer"
          >
            Back to Insights
          </button>
        </div>
      );
    }

    const title = language === 'ar' ? post.title_ar : post.title_en;
    const excerpt = language === 'ar' ? post.excerpt_ar : post.excerpt_en;
    const content = language === 'ar' ? post.content_ar : post.content_en;

    return (
      <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <SeoHead
          title={`${post.title_en} – NajdAir Industrial`}
          description={post.excerpt_en.slice(0, 155)}
          canonicalPath={`/insights/${post.slug}`}
          type="article"
          jsonLd={{
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: post.title_en,
            description: post.excerpt_en,
            datePublished: post.published_at,
            mainEntityOfPage: `https://compairsol.com/insights/${post.slug}`,
            publisher: {
              '@type': 'Organization',
              name: 'NajdAir Industrial',
              url: 'https://compairsol.com',
            },
            sameAs: post.linkedin_url,
          }}
        />

        <button
          type="button"
          onClick={() => navigate('/insights')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{language === 'ar' ? 'جميع المقالات الهندسية' : 'All Technical Insights'}</span>
        </button>

        <header className="space-y-3 pb-6 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-sky-700">{post.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{post.published_at}</span>
            <span aria-hidden="true">·</span>
            <span>NajdAir Engineering Brief</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 leading-tight tracking-tight text-balance">
            {title}
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">{excerpt}</p>
        </header>

        {post.image_url && (
          <div className="aspect-[16/9] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <img
              src={post.image_url}
              alt={title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4 text-slate-800 text-base leading-relaxed whitespace-pre-line">
          {content}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
          <a
            href={post.linkedin_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors"
          >
            <span>{language === 'ar' ? 'عرض المنشور الأصلي على لينكدإن' : 'View Original Post on LinkedIn'}</span>
            <ExternalLink className="w-4 h-4" />
          </a>

          <button
            type="button"
            onClick={() => navigate('/calculators')}
            className="text-sm font-semibold text-slate-700 hover:text-slate-900 underline cursor-pointer"
          >
            {language === 'ar' ? 'جرب حاسبة الوفورات' : 'Open Energy Calculators'}
          </button>
        </div>
      </article>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SeoHead
        title="Saudi Compressed Air Engineering Insights & LinkedIn Archive – NajdAir"
        description="SEO-indexed field engineering notes, KSA 55°C compressor sizing briefs, and SAR energy audit articles synced from our LinkedIn Company Page."
        canonicalPath="/insights"
      />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            {language === 'ar'
              ? 'الأبحاث والمقالات الهندسية (أرشيف لينكدإن)'
              : 'Engineering Insights & LinkedIn Briefs'}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            {language === 'ar'
              ? 'مقالات مفهرسة لمحركات البحث حول أنظمة الهواء المضغوط في المملكة العربية السعودية.'
              : 'SEO-indexed technical briefs synchronized from our LinkedIn Company feed into persistent SQLite storage.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/admin/linkedin-posts')}
          className="px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          {language === 'ar' ? 'إدارة النشر' : 'Publisher Console'}
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map((item) => {
            const title = language === 'ar' ? item.title_ar : item.title_en;
            const excerpt = language === 'ar' ? item.excerpt_ar : item.excerpt_en;
            return (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-sky-500 transition-colors"
              >
                <div>
                  {item.image_url && (
                    <div className="aspect-[16/9] bg-slate-100 border-b border-slate-200 overflow-hidden">
                      <img
                        src={item.image_url}
                        alt={title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-5 space-y-2.5">
                    <div className="text-xs text-slate-500 font-mono tabular-nums">
                      {item.category} · {item.published_at}
                    </div>
                    <h2 className="text-lg font-bold text-slate-900">
                      <a
                        href={`/insights/${item.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/insights/${item.slug}`);
                        }}
                        className="hover:text-sky-700 transition-colors"
                      >
                        {title}
                      </a>
                    </h2>
                    <p className="text-sm text-slate-600 line-clamp-3">{excerpt}</p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <a
                    href={`/insights/${item.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/insights/${item.slug}`);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-sky-700"
                  >
                    <span>{language === 'ar' ? 'قراءة المقال' : 'Read Article'}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </a>

                  <a
                    href={item.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline"
                  >
                    <span>LinkedIn</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
