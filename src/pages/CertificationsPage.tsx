import { useEffect, useState } from 'react';
import { Download, Eye, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { ImageWithFallback } from '../components/ImageWithFallback';
import type { CertificationItem } from '../types/smb';

type CertFilter = 'all' | 'aramco' | 'iso' | 'government' | 'chamber';

export function CertificationsPage() {
  const { siteData, lang } = useSite();
  const [filter, setFilter] = useState<CertFilter>('all');
  const [activeDoc, setActiveDoc] = useState<CertificationItem | null>(null);

  useEffect(() => {
    if (!activeDoc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveDoc(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDoc]);

  if (!siteData) return null;

  const { certifications, settings } = siteData;
  const visible = certifications.filter((c) => filter === 'all' || c.category === filter);

  const filterButtons: { id: CertFilter; en: string; ar: string }[] = [
    { id: 'all', en: 'All Documents', ar: 'جميع الوثائق' },
    { id: 'aramco', en: 'Saudi Aramco', ar: 'أرامكو السعودية' },
    { id: 'iso', en: 'ISO Certificates', ar: 'شهادات ISO' },
    { id: 'government', en: 'Commercial Reg.', ar: 'السجل التجاري' },
    { id: 'chamber', en: 'Chamber', ar: 'غرفة الشرقية' },
  ];

  return (
    <div className="bg-[#F5F7FA] min-h-[70vh]">
      {/* Header */}
      <section className="bg-[#0B112B] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-18 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <p className="text-xs font-semibold text-[#EAB308]">
              {lang === 'ar'
                ? 'الوثائق الرسمية والاعتمادات'
                : 'Official Documentation & Compliance'}
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight">
              {lang === 'ar'
                ? 'الشهادات والتراخيص والاعتماد الرسمي'
                : 'Certifications, Registrations & Aramco Approval'}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {lang === 'ar'
                ? 'اطلع على المستندات الرسمية السارية لمؤسسة سليمان محمد صالح المريس للمقاولات العامة.'
                : 'Review verified registrations, Saudi Aramco supplier approval, and ISO management certificates.'}
            </p>
          </div>

          <a
            href={settings.prospectusUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md whitespace-nowrap shrink-0 transition-colors self-start lg:self-auto"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{lang === 'ar' ? 'تحميل الملف التعريفي PDF' : 'Download Full Prospectus (PDF)'}</span>
          </a>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="bg-white border-b border-[#E2E7F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center gap-1.5">
          {filterButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilter(btn.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filter === btn.id
                  ? 'bg-[#0B112B] text-white'
                  : 'bg-[#F5F7FA] text-[#4B5973] hover:text-[#0B112B]'
              }`}
            >
              {lang === 'ar' ? btn.ar : btn.en}
            </button>
          ))}
        </div>
      </section>

      {/* Document Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visible.map((doc) => (
            <article
              key={doc.id}
              className="bg-white border border-[#E2E7F0] rounded-lg overflow-hidden flex flex-col"
            >
              <button
                type="button"
                onClick={() => setActiveDoc(doc)}
                className="group relative aspect-[4/3] w-full bg-[#F5F7FA] border-b border-[#E2E7F0] overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3E7A]"
              >
                <ImageWithFallback
                  src={doc.imageUrl}
                  alt={lang === 'ar' ? doc.titleAr : doc.titleEn}
                  className="w-full h-full object-contain p-3 group-hover:scale-[1.03] transition-transform duration-200"
                />
                <div className="absolute inset-0 bg-[#0B112B]/0 group-hover:bg-[#0B112B]/35 transition-colors flex items-center justify-center">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white text-[#0B112B] text-xs font-semibold shadow-sm">
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    {lang === 'ar' ? 'معاينة المستند' : 'View Document'}
                  </span>
                </div>
              </button>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-mono-num text-[#8F6800]">
                    {doc.certificateNumber}
                  </p>
                  <h2 className="text-base font-bold text-[#0B112B] leading-snug">
                    {lang === 'ar' ? doc.titleAr : doc.titleEn}
                  </h2>
                  <p className="text-xs text-[#4B5973]">
                    {lang === 'ar' ? doc.issuerAr : doc.issuerEn}
                  </p>
                  <p className="text-sm text-[#4B5973] leading-relaxed">
                    {lang === 'ar' ? doc.scopeAr : doc.scopeEn}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E2E7F0] flex items-center justify-between text-xs text-[#4B5973] font-mono-num">
                  <span>{doc.issueDate}</span>
                  <span>{doc.expiryDate}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Lightbox Viewer */}
      {activeDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cert-lightbox-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B112B]/85 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveDoc(null);
          }}
        >
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="px-5 py-3.5 bg-[#0B112B] text-white flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 id="cert-lightbox-title" className="text-sm sm:text-base font-bold truncate">
                  {lang === 'ar' ? activeDoc.titleAr : activeDoc.titleEn}
                </h3>
                <p className="text-xs text-slate-300 font-mono-num">
                  {activeDoc.certificateNumber} · {activeDoc.issueDate} — {activeDoc.expiryDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md text-slate-300 hover:text-white hover:bg-white/10 shrink-0"
                aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-auto bg-[#F5F7FA] flex-1 flex items-center justify-center">
              <img
                src={activeDoc.imageUrl}
                alt={lang === 'ar' ? activeDoc.titleAr : activeDoc.titleEn}
                className="max-h-[75vh] w-auto object-contain rounded border border-[#E2E7F0] bg-white"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
