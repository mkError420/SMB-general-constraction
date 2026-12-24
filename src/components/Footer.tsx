import { Lock, Mail, Phone, Globe } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import type { PageRoute } from '../types/smb';

export function Footer() {
  const { siteData, lang, navigate, toggleLang } = useSite();
  const s = siteData?.settings;

  const links: { route: PageRoute; en: string; ar: string }[] = [
    { route: 'home', en: 'Home', ar: 'الرئيسية' },
    { route: 'about', en: 'About Us', ar: 'عن المؤسسة' },
    { route: 'services', en: 'Our Services', ar: 'خدماتنا' },
    { route: 'manpower', en: 'Available Manpower', ar: 'القوى العاملة المتاحة' },
    { route: 'certifications', en: 'Documentation & ISO', ar: 'الوثائق والشهادات' },
    { route: 'clients', en: 'Our Clients', ar: 'عملاؤنا' },
    { route: 'contact', en: 'Contact Us', ar: 'تواصل معنا' },
  ];

  return (
    <footer className="bg-[#0B112B] text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Company column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <img
                src={s?.logoLightUrl || '/assets/smb/smb-logo-light.png'}
                alt="SMB Logo"
                className="h-14 w-auto object-contain shrink-0"
                referrerPolicy="no-referrer"
              />
              <div>
                <p className="font-bold text-base leading-snug text-white">
                  {lang === 'ar'
                    ? s?.companyNameAr ?? 'مؤسسة سليمان محمد صالح المريس للمقاولات العامة'
                    : s?.companyNameEn ?? 'Suliman Muhammed Saleh Almurays General Cont. Est.'}
                </p>
                <p className="text-xs text-[#EAB308] mt-0.5">
                  {lang === 'ar' ? s?.taglineAr : s?.taglineEn}
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              {lang === 'ar' ? s?.addressAr : s?.addressEn}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 font-mono-num">
              <span>CR: {s?.crNumber ?? '2512005213'}</span>
              <span aria-hidden="true">·</span>
              <span>VAT: {s?.vatNumber ?? '300914792100003'}</span>
              <span aria-hidden="true">·</span>
              <span>Aramco: {s?.aramcoVendorCode ?? '10114827'}</span>
            </div>
          </div>

          {/* Navigation column */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">
              {lang === 'ar' ? 'روابط سريعة' : 'Navigation'}
            </h3>
            <ul className="space-y-2">
              {links.map((item) => (
                <li key={item.route}>
                  <button
                    type="button"
                    onClick={() => navigate(item.route)}
                    className="text-sm text-slate-300 hover:text-[#EAB308] transition-colors text-start"
                  >
                    {lang === 'ar' ? item.ar : item.en}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Vision 2030 column */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-sm font-semibold text-white">
              {lang === 'ar' ? 'التواصل المباشر' : 'Direct Contact'}
            </h3>
            <div className="space-y-2.5 text-sm text-slate-300">
              <a
                href={`tel:${(s?.primaryPhone ?? '').replace(/\s+/g, '')}`}
                className="flex items-center gap-2.5 hover:text-[#EAB308] transition-colors"
                dir="ltr"
              >
                <Phone className="w-4 h-4 text-[#EAB308] shrink-0" aria-hidden="true" />
                <span className="font-mono-num">
                  {s?.primaryPhone ?? '+966 57 972 2886'}
                </span>
              </a>
              <a
                href={`mailto:${s?.primaryEmail ?? ''}`}
                className="flex items-center gap-2.5 hover:text-[#EAB308] transition-colors break-all"
                dir="ltr"
              >
                <Mail className="w-4 h-4 text-[#EAB308] shrink-0" aria-hidden="true" />
                <span>{s?.primaryEmail ?? 'smbsulaimanalmurays@gmail.com'}</span>
              </a>
              <div className="flex items-center gap-2.5" dir="ltr">
                <Globe className="w-4 h-4 text-[#EAB308] shrink-0" aria-hidden="true" />
                <span>{s?.website ?? 'www.smbarc.com'}</span>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-4">
              <img
                src="/assets/smb/vision-2030.png"
                alt="Saudi Vision 2030"
                className="h-14 w-auto object-contain opacity-90"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()}{' '}
            {lang === 'ar'
              ? s?.companyNameAr ?? 'مؤسسة سليمان محمد صالح المريس للمقاولات العامة'
              : s?.companyNameEn ?? 'SMB General Contracting Est.'}
            . {lang === 'ar' ? 'جميع الحقوق محفوظة.' : 'All rights reserved.'}
          </p>

          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={toggleLang}
              className="hover:text-white transition-colors"
            >
              {lang === 'ar' ? 'English' : 'العربية'}
            </button>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-[#EAB308] transition-colors"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'ar' ? 'لوحة الإدارة' : 'Admin Dashboard'}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
