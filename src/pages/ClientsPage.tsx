import { useMemo, useState } from 'react';
import { Building2, ExternalLink } from 'lucide-react';
import { useSite } from '../context/SiteContext';

export function ClientsPage() {
  const { siteData, lang, openQuote } = useSite();
  const [selectedSector, setSelectedSector] = useState<string>('all');

  const clients = useMemo(
    () =>
      (siteData?.clients ?? [])
        .filter((c) => c.active !== false)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [siteData?.clients],
  );

  const sectors = useMemo(() => {
    const map = new Map<string, { en: string; ar: string }>();
    for (const c of clients) {
      const key = (c.sectorEn || c.sectorAr || '').trim();
      if (key && !map.has(key)) {
        map.set(key, {
          en: c.sectorEn || c.sectorAr,
          ar: c.sectorAr || c.sectorEn,
        });
      }
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, ...label }));
  }, [clients]);

  const visibleClients =
    selectedSector === 'all'
      ? clients
      : clients.filter((c) => (c.sectorEn || c.sectorAr || '').trim() === selectedSector);

  if (!siteData) return null;
  const { sections, settings } = siteData;

  const eyebrow =
    lang === 'ar'
      ? sections.clientsBannerEyebrowAr || 'شركاء النجاح'
      : sections.clientsBannerEyebrowEn || 'Trusted Partners';
  const title =
    lang === 'ar'
      ? sections.clientsBannerTitleAr || 'عملاؤنا'
      : sections.clientsBannerTitleEn || 'Our Clients';
  const subtitle =
    lang === 'ar'
      ? sections.clientsBannerSubtitleAr ||
        'نفخر بثقة كبرى الشركات الصناعية ومشاريع الطاقة والمقاولات في المملكة العربية السعودية.'
      : sections.clientsBannerSubtitleEn ||
        'We are proud to support leading industrial, energy, and contracting organizations across the Kingdom of Saudi Arabia.';

  return (
    <div className="bg-[#F5F7FA]">
      {/* Page Banner */}
      <section className="relative bg-[#0B112B] text-white overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{ backgroundImage: "url('/assets/smb/solutions-network.jpg')" }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B112B] via-[#0B112B]/85 to-[#0B112B]/60" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 space-y-3">
          <p className="text-xs font-semibold text-[#EAB308]">{eyebrow}</p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl">{title}</h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        </div>
      </section>

      {/* Clients Directory */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        {sectors.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedSector('all')}
              className={`px-4 py-2 text-xs font-semibold rounded-full transition-colors ${
                selectedSector === 'all'
                  ? 'bg-[#0B112B] text-white'
                  : 'bg-white border border-[#E2E7F0] text-[#4B5973] hover:text-[#0B112B]'
              }`}
            >
              {lang === 'ar' ? `الكل (${clients.length})` : `All Sectors (${clients.length})`}
            </button>
            {sectors.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setSelectedSector(s.key)}
                className={`px-4 py-2 text-xs font-semibold rounded-full transition-colors ${
                  selectedSector === s.key
                    ? 'bg-[#0B112B] text-white'
                    : 'bg-white border border-[#E2E7F0] text-[#4B5973] hover:text-[#0B112B]'
                }`}
              >
                {lang === 'ar' ? s.ar : s.en}
              </button>
            ))}
          </div>
        )}

        {visibleClients.length === 0 ? (
          <div className="bg-white border border-[#E2E7F0] rounded-xl p-12 text-center space-y-3">
            <Building2 className="w-10 h-10 text-[#1B3E7A]/40 mx-auto" />
            <h2 className="text-lg font-bold text-[#0B112B]">
              {lang === 'ar' ? 'سيتم إضافة قائمة العملاء قريباً' : 'Client Portfolio Coming Soon'}
            </h2>
            <p className="text-sm text-[#4B5973] max-w-md mx-auto">
              {lang === 'ar'
                ? `تقدم ${settings.shortNameAr} خدماتها للعديد من الشركات الصناعية ومشاريع الطاقة في المملكة.`
                : `${settings.shortNameEn} serves industrial, energy, and contracting clients across Saudi Arabia.`}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleClients.map((client) => {
              const name = lang === 'ar' ? client.nameAr : client.nameEn;
              const sector = lang === 'ar' ? client.sectorAr : client.sectorEn;
              const desc = lang === 'ar' ? client.descriptionAr : client.descriptionEn;
              return (
                <div
                  key={client.id}
                  className="bg-white border border-[#E2E7F0] rounded-xl p-6 flex flex-col justify-between gap-5 hover:border-[#1B3E7A]/40 hover:shadow-sm transition-all"
                >
                  <div className="space-y-4">
                    <div className="h-24 rounded-lg bg-[#F5F7FA] border border-[#E2E7F0] flex items-center justify-center p-4 overflow-hidden">
                      {client.logoUrl ? (
                        <img
                          src={client.logoUrl}
                          alt={name}
                          className="max-h-full max-w-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="flex items-center gap-2 text-[#1B3E7A]">
                          <Building2 className="w-7 h-7" />
                          <span className="text-sm font-bold text-[#0B112B]">{name}</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      {sector && (
                        <span className="inline-block text-[11px] font-semibold text-[#8F6800] bg-[#EAB308]/15 px-2.5 py-0.5 rounded-full">
                          {sector}
                        </span>
                      )}
                      <h3 className="text-lg font-bold text-[#0B112B]">{name}</h3>
                      {desc && (
                        <p className="text-sm text-[#4B5973] leading-relaxed">{desc}</p>
                      )}
                    </div>
                  </div>

                  {client.websiteUrl && (
                    <a
                      href={client.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      dir="ltr"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B3E7A] hover:text-[#0B112B] pt-3 border-t border-[#E2E7F0] transition-colors"
                    >
                      <span>{lang === 'ar' ? 'زيارة الموقع' : 'Visit Website'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* CTA Banner */}
        <div className="bg-[#0B112B] text-white rounded-xl p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl font-bold">
              {lang === 'ar' ? 'هل تبحث عن شريك موثوق لمشروعك؟' : 'Partner With SMB on Your Next Project'}
            </h2>
            <p className="text-sm text-slate-300">
              {lang === 'ar'
                ? 'تواصل معنا اليوم للحصول على عرض سعر سريع للقوى العاملة أو المعدات أو خدمات المقاولات.'
                : 'Get a fast quotation for skilled manpower, equipment rental, materials, or industrial contracting.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openQuote({ serviceType: 'Partnership / Client Inquiry' })}
            className="px-6 py-3 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md whitespace-nowrap shrink-0 transition-colors"
          >
            {lang === 'ar' ? 'اطلب عرض سعر' : 'Request Quote'}
          </button>
        </div>
      </section>
    </div>
  );
}
