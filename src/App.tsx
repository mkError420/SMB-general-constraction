import { SiteProvider, useSite } from './context/SiteContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { QuoteModal } from './components/QuoteModal';
import { SeoHead } from './components/SeoHead';
import { CustomCursor } from './components/CustomCursor';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ServicesPage } from './pages/ServicesPage';
import { ManpowerPage } from './pages/ManpowerPage';
import { CertificationsPage } from './pages/CertificationsPage';
import { ClientsPage } from './pages/ClientsPage';
import { ContactPage } from './pages/ContactPage';
import { AdminPage } from './pages/AdminPage';
import { ComingSoonPage } from './pages/ComingSoonPage';

function AppShell() {
  const { route, siteData, loading, error, refreshSiteData, lang, adminAuth, adminToken } = useSite();

  if (route === 'admin') {
    return (
      <>
        <SeoHead />
        <AdminPage />
      </>
    );
  }

  const isAdminSignedIn = adminAuth.authenticated && Boolean(adminToken);
  if (!loading && !error && siteData?.settings.comingSoon?.enabled && !isAdminSignedIn) {
    return (
      <>
        <SeoHead />
        <ComingSoonPage />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#121B33]">
      <SeoHead />
      <Navbar />
      <main className="flex-1">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-6">
            <div className="h-10 w-72 bg-[#E2E7F0] rounded animate-pulse" />
            <div className="h-5 w-full max-w-xl bg-[#E2E7F0] rounded animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
              <div className="h-64 bg-[#E2E7F0] rounded-lg animate-pulse" />
              <div className="h-64 bg-[#E2E7F0] rounded-lg animate-pulse" />
            </div>
          </div>
        ) : error ? (
          <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
            <h1 className="text-xl font-bold text-[#0B112B]">
              {lang === 'ar' ? 'تعذر تحميل البيانات' : 'Unable to Load Content'}
            </h1>
            <p className="text-sm text-[#4B5973]">{error}</p>
            <button
              type="button"
              onClick={refreshSiteData}
              className="px-5 py-2.5 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md"
            >
              {lang === 'ar' ? 'إعادة المحاولة' : 'Try Again'}
            </button>
          </div>
        ) : (
          <>
            {route === 'home' && <HomePage />}
            {route === 'about' && <AboutPage />}
            {route === 'services' && <ServicesPage />}
            {route === 'manpower' && <ManpowerPage />}
            {route === 'certifications' && <CertificationsPage />}
            {route === 'clients' && <ClientsPage />}
            {route === 'contact' && <ContactPage />}
          </>
        )}
      </main>
      <Footer />
      <QuoteModal />
    </div>
  );
}

export default function App() {
  return (
    <SiteProvider>
      <CustomCursor />
      <AppShell />
    </SiteProvider>
  );
}
