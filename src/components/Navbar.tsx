import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import type { PageRoute } from '../types/smb';

const NAV_ITEMS: { route: PageRoute; en: string; ar: string }[] = [
  { route: 'about', en: 'About', ar: 'عن المؤسسة' },
  { route: 'services', en: 'Services', ar: 'الخدمات' },
  { route: 'manpower', en: 'Manpower', ar: 'القوى العاملة' },
  { route: 'certifications', en: 'Documents', ar: 'الاعتمادات' },
  { route: 'clients', en: 'Our Clients', ar: 'عملاؤنا' },
  { route: 'contact', en: 'Contact', ar: 'اتصل بنا' },
];

export function Navbar() {
  const { siteData, lang, toggleLang, route, navigate, openQuote } = useSite();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    const handleResize = () => {
      if (window.innerWidth >= 1024) setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileOpen]);

  const logoUrl = siteData?.settings.logoUrl || '/assets/smb/smb-logo.png';
  const brandName =
    lang === 'ar'
      ? siteData?.settings.shortNameAr ?? 'إس إم بي للمقاولات'
      : siteData?.settings.shortNameEn ?? 'SMB Contracting';

  const handleNav = (target: PageRoute) => {
    setMobileOpen(false);
    navigate(target);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E7F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-6">
          {/* Zone 1: Brand mark (single-line) */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center gap-3 text-start whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3E7A] rounded-sm"
          >
            <img
              src={logoUrl}
              alt="SMB Logo"
              className="h-12 sm:h-14 w-auto object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
            <span className="text-lg font-bold tracking-tight text-[#0B112B] whitespace-nowrap shrink-0">
              {brandName}
            </span>
          </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Primary Navigation'}
          className="hidden lg:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3E7A] rounded-sm ${
                  active ? 'text-[#0B112B] font-semibold' : 'text-[#4B5973] hover:text-[#0B112B]'
                }`}
              >
                {lang === 'ar' ? item.ar : item.en}
                <span
                  className={`absolute inset-x-0 -bottom-0.5 h-0.5 bg-[#EAB308] transition-transform duration-150 origin-center ${
                    active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language switch + primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            className="px-2.5 py-2 text-xs font-semibold text-[#1B3E7A] hover:text-[#0B112B] whitespace-nowrap shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3E7A] rounded-sm"
            aria-label={lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
          >
            {lang === 'ar' ? 'English' : 'العربية'}
          </button>

          <button
            type="button"
            onClick={() => openQuote()}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md whitespace-nowrap shrink-0 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B112B]"
          >
            {lang === 'ar' ? 'اطلب عرض سعر' : 'Request Quote'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden relative inline-flex items-center justify-center w-11 h-11 rounded-md text-[#0B112B] hover:bg-[#F5F7FA] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3E7A]"
            aria-label={lang === 'ar' ? 'فتح القائمة' : 'Toggle menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-primary-nav"
          >
            <Menu
              className={`w-5 h-5 transition-all duration-300 ease-out ${
                mobileOpen ? 'opacity-0 rotate-90 scale-75' : 'opacity-100 rotate-0 scale-100'
              }`}
              aria-hidden="true"
            />
            <X
              className={`w-5 h-5 absolute transition-all duration-300 ease-out ${
                mobileOpen ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-75'
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Mobile Drawer with smooth expand/collapse animation */}
      <div
        id="mobile-primary-nav"
        aria-hidden={!mobileOpen}
        className={`lg:hidden absolute inset-x-0 top-full grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-out bg-white ${
          mobileOpen
            ? 'grid-rows-[1fr] opacity-100 visible border-t border-[#E2E7F0] shadow-lg'
            : 'grid-rows-[0fr] opacity-0 invisible pointer-events-none'
        }`}
      >
        <div className="overflow-hidden">
          <nav
            aria-label={lang === 'ar' ? 'قائمة الجوال' : 'Mobile Navigation'}
            className={`max-w-7xl mx-auto px-4 py-3 flex flex-col divide-y divide-[#E2E7F0]/70 transition-transform duration-300 ease-out ${
              mobileOpen ? 'translate-y-0' : '-translate-y-2'
            }`}
          >
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`py-3 text-start text-sm font-medium transition-colors ${
                route === 'home' ? 'text-[#1B3E7A] font-semibold' : 'text-[#121B33]'
              }`}
            >
              {lang === 'ar' ? 'الرئيسية' : 'Home'}
            </button>
            {NAV_ITEMS.map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`py-3 text-start text-sm font-medium transition-colors ${
                  route === item.route ? 'text-[#1B3E7A] font-semibold' : 'text-[#121B33]'
                }`}
              >
                {lang === 'ar' ? item.ar : item.en}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="py-3 text-start text-sm font-medium text-[#4B5973] transition-colors"
            >
              {lang === 'ar' ? 'لوحة الإدارة' : 'Admin Dashboard'}
            </button>
            <div className="pt-3 pb-1">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openQuote();
                }}
                className="w-full py-2.5 px-4 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md transition-colors"
              >
                {lang === 'ar' ? 'اطلب عرض سعر' : 'Request Quote'}
              </button>
            </div>
          </nav>
        </div>
      </div>
      </header>

      {/* Backdrop: clicking anywhere on the display smoothly closes the mobile menu */}
      <div
        aria-hidden="true"
        onClick={() => setMobileOpen(false)}
        className={`lg:hidden fixed inset-0 top-[72px] z-30 bg-[#0B112B]/35 backdrop-blur-[1px] transition-opacity duration-300 ease-out ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />
    </>
  );
}
