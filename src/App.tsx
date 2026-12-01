import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { ControlBar } from './components/ControlBar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { CalculatorsPage } from './pages/CalculatorsPage';
import { TechniciansPage } from './pages/TechniciansPage';
import { TechnicianRegisterPage } from './pages/TechnicianRegisterPage';
import { InsightDetailPage } from './pages/InsightDetailPage';
import { AdminPage } from './pages/AdminPage';

function QuotaBanner() {
  const { quotaExceeded } = useApp();
  if (!quotaExceeded) return null;

  return (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  );
}

function RouterView() {
  const { route } = useApp();
  const clean = route.replace(/\/+$/, '') || '/';

  if (clean === '/') return <HomePage />;
  if (clean === '/compressors') return <CatalogPage />;
  if (clean.startsWith('/compressors/')) {
    const slug = clean.replace('/compressors/', '');
    return <CatalogPage slug={slug} />;
  }
  if (clean === '/calculators') return <CalculatorsPage />;
  if (clean === '/technicians') return <TechniciansPage />;
  if (clean === '/technicians/register') return <TechnicianRegisterPage />;
  if (clean === '/insights') return <InsightDetailPage />;
  if (clean.startsWith('/insights/')) {
    const slug = clean.replace('/insights/', '');
    return <InsightDetailPage slug={slug} />;
  }
  if (clean === '/admin/linkedin-posts') return <AdminPage defaultTab="posts" />;
  if (clean === '/admin') return <AdminPage defaultTab="technicians" />;

  return <HomePage />;
}

export default function App() {
  return (
    <AppProvider>
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
        <QuotaBanner />
        <Navbar />
        <ControlBar />
        <main className="flex-1">
          <RouterView />
        </main>
        <Footer />
      </div>
    </AppProvider>
  );
}
