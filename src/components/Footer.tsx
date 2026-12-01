import { useApp } from '../context/AppContext';

export function Footer() {
  const { navigate, t } = useApp();

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 mt-20 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-slate-800">
          <div className="md:col-span-2 space-y-3">
            <div className="text-lg font-bold text-white tracking-tight">{t.brand}</div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              {t.footer.copy}
            </p>
            <p className="text-xs text-slate-500">
              Riyadh · Dammam · Jubail · Al Khobar · Jeddah · Yanbu · NEOM · Qassim
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="text-xs font-semibold text-slate-400">{t.nav.compressors} & Tools</div>
            <ul className="space-y-2">
              <li>
                <a href="/compressors" onClick={(e) => handleLink(e, '/compressors')} className="hover:text-white transition-colors">
                  {t.nav.compressors}
                </a>
              </li>
              <li>
                <a href="/calculators" onClick={(e) => handleLink(e, '/calculators')} className="hover:text-white transition-colors">
                  {t.nav.calculators}
                </a>
              </li>
              <li>
                <a href="/insights" onClick={(e) => handleLink(e, '/insights')} className="hover:text-white transition-colors">
                  {t.nav.insights}
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="text-xs font-semibold text-slate-400">{t.nav.technicians} & SEO</div>
            <ul className="space-y-2">
              <li>
                <a href="/technicians" onClick={(e) => handleLink(e, '/technicians')} className="hover:text-white transition-colors">
                  {t.nav.technicians}
                </a>
              </li>
              <li>
                <a href="/technicians/register" onClick={(e) => handleLink(e, '/technicians/register')} className="hover:text-white transition-colors">
                  {t.footer.register}
                </a>
              </li>
              <li>
                <a href="/admin/linkedin-posts" onClick={(e) => handleLink(e, '/admin/linkedin-posts')} className="hover:text-white transition-colors">
                  {t.footer.admin}
                </a>
              </li>
              <li>
                <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                  {t.footer.sitemap}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} {t.brand}</span>
          <span>
            Maps powered by Google Maps Platform &amp; OpenStreetMap fallback · Subject to{' '}
            <a
              href="https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-slate-300"
            >
              Google Maps Platform Terms
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
