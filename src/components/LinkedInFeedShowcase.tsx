import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STATIC_LINKEDIN_POSTS } from '../data/staticFallback';
import type { LinkedInPost } from '../types/domain';

export function LinkedInFeedShowcase() {
  const { language, navigate, t } = useApp();
  const [posts, setPosts] = useState<LinkedInPost[]>(STATIC_LINKEDIN_POSTS);
  const [activeIndex, setActiveIndex] = useState(0);
  const [imgError, setImgError] = useState<Record<number, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    fetch('/api/posts')
      .then(async (res) => {
        if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
          return;
        }
        const data = (await res.json()) as { posts?: LinkedInPost[] };
        if (!cancelled && Array.isArray(data.posts) && data.posts.length > 0) {
          setPosts(data.posts);
        }
      })
      .catch(() => {
        // Keep static fallback posts when hosted on static GitHub Pages
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (posts.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % posts.length);
    }, 7500);
    return () => clearInterval(timer);
  }, [posts.length]);

  if (posts.length === 0) return null;

  const current = posts[activeIndex % posts.length];
  const title = language === 'ar' ? current.title_ar : current.title_en;
  const excerpt = language === 'ar' ? current.excerpt_ar : current.excerpt_en;

  const prevSlide = () => setActiveIndex((prev) => (prev - 1 + posts.length) % posts.length);
  const nextSlide = () => setActiveIndex((prev) => (prev + 1) % posts.length);

  return (
    <section
      aria-label={t.controls.linkedinFeed}
      className="bg-white border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
            {current.image_url && !imgError[current.id] ? (
              <img
                src={current.image_url}
                alt={title}
                referrerPolicy="no-referrer"
                onError={() => setImgError((prev) => ({ ...prev, [current.id]: true }))}
                className="w-20 h-14 sm:w-24 sm:h-16 object-cover rounded-lg border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-20 h-14 sm:w-24 sm:h-16 rounded-lg bg-slate-900 text-white flex items-center justify-center text-xs font-mono shrink-0">
                LinkedIn
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                <span className="font-semibold text-sky-700">{t.controls.linkedinFeed}</span>
                <span aria-hidden="true">·</span>
                <span>{current.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{current.published_at}</span>
              </div>

              <h2 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                <a
                  href={`/insights/${current.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/insights/${current.slug}`);
                  }}
                  className="hover:text-sky-700 transition-colors"
                >
                  {title}
                </a>
              </h2>
              <p className="text-xs text-slate-600 line-clamp-1 mt-0.5">{excerpt}</p>
            </div>
          </div>

          <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
            <a
              href={`/insights/${current.slug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/insights/${current.slug}`);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-sky-700 whitespace-nowrap shrink-0 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors"
            >
              <span>{t.controls.readArticle}</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </a>

            <a
              href={current.linkedin_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 hover:text-sky-800 whitespace-nowrap shrink-0 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 transition-colors"
            >
              <span>{t.controls.viewOnLinkedIn}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Previous LinkedIn post"
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
              </button>
              <span className="text-xs font-mono tabular-nums text-slate-500 px-1.5">
                {activeIndex + 1}/{posts.length}
              </span>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next LinkedIn post"
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
