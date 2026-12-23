import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, FileText, ShieldCheck } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { ImageWithFallback } from '../components/ImageWithFallback';

export function HomePage() {
  const { siteData, lang, isRtl, navigate, openQuote } = useSite();
  const [slideIndex, setSlideIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  const rawServices = siteData?.services ?? [];
  const heroSlides = rawServices
    .filter((s) => s.active && s.imageUrl && s.imageUrl.trim().length > 0)
    .sort((a, b) => a.order - b.order)
    .map((s) => ({
      id: s.id,
      code: s.code,
      imageUrl: s.imageUrl,
      titleEn: s.titleEn,
      titleAr: s.titleAr,
    }));

  const effectiveSlides =
    heroSlides.length > 0
      ? heroSlides
      : [
          {
            id: 'default-hero',
            code: '',
            imageUrl: '/assets/smb/hero-refinery.jpg',
            titleEn: 'Industrial refinery facility and field engineer at sunset',
            titleAr: 'منشأة بتروكيماوية ومهندس ميداني عند الغروب',
          },
        ];

  const hasMultipleSlides = effectiveSlides.length > 1;
  const trackSlides = hasMultipleSlides
    ? [...effectiveSlides, effectiveSlides[0]]
    : effectiveSlides;
  const activeDotIndex = slideIndex % effectiveSlides.length;

  useEffect(() => {
    setSlideIndex(0);
    setIsTransitioning(false);
    const id = window.requestAnimationFrame(() => setIsTransitioning(true));
    return () => window.cancelAnimationFrame(id);
  }, [effectiveSlides.length]);

  useEffect(() => {
    if (!hasMultipleSlides || isPaused) return;
    const timer = window.setInterval(() => {
      setIsTransitioning(true);
      setSlideIndex((prev) => (prev >= effectiveSlides.length ? 0 : prev + 1));
    }, 4000);
    return () => window.clearInterval(timer);
  }, [hasMultipleSlides, isPaused, effectiveSlides.length]);

  const handleTrackTransitionEnd = () => {
    if (hasMultipleSlides && slideIndex >= effectiveSlides.length) {
      setIsTransitioning(false);
      setSlideIndex(0);
    }
  };

  useEffect(() => {
    if (!isTransitioning) {
      const id = window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setIsTransitioning(true));
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [isTransitioning]);

  const goToSlide = (targetIndex: number) => {
    setIsTransitioning(true);
    setSlideIndex(targetIndex);
  };

  const handlePrevSlide = () => {
    if (!hasMultipleSlides) return;
    if (slideIndex === 0) {
      setIsTransitioning(false);
      setSlideIndex(effectiveSlides.length);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setIsTransitioning(true);
          setSlideIndex(effectiveSlides.length - 1);
        });
      });
      return;
    }
    setIsTransitioning(true);
    setSlideIndex((prev) => prev - 1);
  };

  const handleNextSlide = () => {
    if (!hasMultipleSlides) return;
    setIsTransitioning(true);
    setSlideIndex((prev) => (prev >= effectiveSlides.length ? 0 : prev + 1));
  };

  if (!siteData) return null;

  const { settings, services, manpowerCategories, certifications, sections } = siteData;
  const activeServices = services.filter((s) => s.active).slice(0, 4);
  const sortedCategories = [...manpowerCategories].sort((a, b) => a.order - b.order);
  const totalRoles = sortedCategories.reduce((sum, cat) => sum + cat.roles.length, 0);
  const tickerDurationSec = Math.max(45, totalRoles * 2.2);
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const currentSlide = effectiveSlides[activeDotIndex];

  return (
    <div className="bg-[#F5F7FA]">
      {/* Hero Section: Asymmetric Split with real SMB refinery sunset photograph */}
      <section className="smb-hero-backdrop text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <p className="text-xs sm:text-sm font-medium text-[#EAB308] tracking-wide">
                {lang === 'ar'
                  ? `الجبيل، المملكة العربية السعودية · منذ ${settings.establishedYear} · مورد معتمد لدى أرامكو السعودية`
                  : `Al Jubail, Saudi Arabia · Est. ${settings.establishedYear} · Saudi Aramco Registered Vendor`}
              </p>

              <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-bold leading-[1.12] tracking-tight text-white">
                {lang === 'ar' ? settings.heroTitleAr : settings.heroTitleEn}
              </h1>

              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
                {lang === 'ar' ? settings.heroSubtitleAr : settings.heroSubtitleEn}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => openQuote()}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md whitespace-nowrap transition-colors duration-150"
                >
                  <span>{lang === 'ar' ? settings.heroCtaAr : settings.heroCtaEn}</span>
                  <ArrowIcon className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('manpower')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white border border-white/25 hover:border-[#EAB308] hover:text-[#EAB308] rounded-md whitespace-nowrap transition-colors duration-150"
                >
                  {lang === 'ar' ? 'استعراض التخصصات المتاحة' : 'Browse Manpower Trades'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div
                dir="ltr"
                className="group relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-white/15 bg-[#0B112B]"
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                aria-roledescription="carousel"
                aria-label={lang === 'ar' ? 'صور الخدمات' : 'Service showcase'}
              >
                <div
                  className={`flex w-full h-full ${
                    isTransitioning ? 'transition-transform duration-700 ease-in-out' : ''
                  }`}
                  style={{ transform: `translateX(-${slideIndex * 100}%)` }}
                  onTransitionEnd={handleTrackTransitionEnd}
                >
                  {trackSlides.map((slide, idx) => (
                    <div key={`${slide.id}-${idx}`} className="w-full h-full shrink-0">
                      <ImageWithFallback
                        src={slide.imageUrl}
                        alt={lang === 'ar' ? slide.titleAr : slide.titleEn}
                        loading="eager"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B112B]/85 via-[#0B112B]/15 to-[#0B112B]/25" />

                {currentSlide?.code && (
                  <div
                    dir={isRtl ? 'rtl' : 'ltr'}
                    className="pointer-events-none absolute top-4 inset-x-4 flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B112B]/65 backdrop-blur-sm border border-white/15 text-xs font-medium text-white max-w-full truncate">
                      <span className="font-mono-num text-[#EAB308]">{currentSlide.code}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">
                        {lang === 'ar' ? currentSlide.titleAr : currentSlide.titleEn}
                      </span>
                    </span>
                  </div>
                )}

                {hasMultipleSlides && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrevSlide}
                      aria-label={lang === 'ar' ? 'الصورة السابقة' : 'Previous service image'}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#0B112B]/60 hover:bg-[#0B112B]/85 border border-white/20 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextSlide}
                      aria-label={lang === 'ar' ? 'الصورة التالية' : 'Next service image'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#0B112B]/60 hover:bg-[#0B112B]/85 border border-white/20 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </>
                )}

                <div dir={isRtl ? 'rtl' : 'ltr'} className="absolute bottom-5 inset-x-5 space-y-3">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-300">
                        {lang === 'ar' ? 'رمز مورد أرامكو السعودية' : 'Saudi Aramco Vendor Code'}
                      </p>
                      <p className="text-xl font-bold text-white font-mono-num">
                        {settings.aramcoVendorCode}
                      </p>
                    </div>
                    <img
                      src="/assets/smb/vision-2030.png"
                      alt="Saudi Vision 2030"
                      className="h-11 w-auto object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  {hasMultipleSlides && (
                    <div className="flex items-center justify-center gap-1.5" role="tablist">
                      {effectiveSlides.map((slide, idx) => {
                        const active = idx === activeDotIndex;
                        return (
                          <button
                            key={slide.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            aria-label={lang === 'ar' ? slide.titleAr : slide.titleEn}
                            onClick={() => goToSlide(idx)}
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                              active
                                ? 'w-6 bg-[#EAB308]'
                                : 'w-1.5 bg-white/50 hover:bg-white/80'
                            }`}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Manpower Category & Sub-Category Infinite Ticker */}
      {sortedCategories.length > 0 && (
        <section
          aria-label={
            lang === 'ar'
              ? 'شريط فئات وتخصصات القوى العاملة'
              : 'Manpower categories and trades ticker'
          }
          className="bg-[#070B1E] text-white border-y border-white/10 overflow-hidden"
        >
          <div className="flex items-stretch">
            <button
              type="button"
              onClick={() => navigate('manpower')}
              className="shrink-0 z-10 bg-[#EAB308] hover:bg-[#D49F06] text-[#0B112B] px-3.5 sm:px-5 py-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-[#0B112B] animate-pulse" aria-hidden="true" />
              <span>{lang === 'ar' ? 'القوى العاملة' : 'Manpower'}</span>
            </button>

            <div
              dir="ltr"
              className="smb-ticker-wrapper relative flex-1 min-w-0 overflow-hidden flex items-center py-2.5"
            >
              <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[#070B1E] to-transparent z-10" />
              <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#070B1E] to-transparent z-10" />

              <div
                className={`smb-ticker-track ${isRtl ? 'smb-ticker-track--rtl' : ''}`}
                style={{ animationDuration: `${tickerDurationSec}s` }}
              >
                {[0, 1].map((dupIdx) => (
                  <div
                    key={dupIdx}
                    aria-hidden={dupIdx === 1}
                    className="flex items-center gap-6 pr-6 shrink-0"
                  >
                    {sortedCategories.map((cat) => (
                      <div
                        key={`${dupIdx}-${cat.id}`}
                        dir={isRtl ? 'rtl' : 'ltr'}
                        className="flex items-center gap-2.5 shrink-0"
                      >
                        <button
                          type="button"
                          onClick={() => navigate('manpower')}
                          tabIndex={dupIdx === 1 ? -1 : 0}
                          className="text-xs font-bold text-[#EAB308] hover:underline whitespace-nowrap"
                        >
                          {lang === 'ar' ? cat.titleAr : cat.titleEn}
                        </button>
                        {cat.roles.length > 0 && (
                          <>
                            <span className="text-white/30" aria-hidden="true">
                              :
                            </span>
                            <div className="flex items-center gap-2.5">
                              {cat.roles.map((role) => (
                                <span
                                  key={`${dupIdx}-${cat.id}-${role.id}`}
                                  className="inline-flex items-center gap-2.5 whitespace-nowrap"
                                >
                                  <button
                                    type="button"
                                    onClick={() => navigate('manpower')}
                                    tabIndex={dupIdx === 1 ? -1 : 0}
                                    className="text-xs text-slate-200 hover:text-white transition-colors whitespace-nowrap"
                                  >
                                    {lang === 'ar' ? role.nameAr : role.nameEn}
                                  </button>
                                  <span
                                    className="w-1 h-1 rounded-full bg-white/30 shrink-0"
                                    aria-hidden="true"
                                  />
                                </span>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Full-width Quantitative Trust Strip */}
      <section className="bg-white border-b border-[#E2E7F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E7F0]">
            <div className="pt-4 lg:pt-0 lg:px-4 first:pt-0">
              <p className="text-3xl font-bold text-[#0B112B] font-mono-num">
                {settings.establishedYear}
              </p>
              <p className="text-sm text-[#4B5973] mt-1">
                {lang === 'ar' ? 'سنة التأسيس في مدينة الجبيل' : 'Established in Al Jubail, KSA'}
              </p>
            </div>
            <div className="pt-4 lg:pt-0 lg:px-6">
              <p className="text-3xl font-bold text-[#0B112B] font-mono-num">100+</p>
              <p className="text-sm text-[#4B5973] mt-1">
                {lang === 'ar' ? 'كوادر ماهرة جاهزة للحشد' : 'Skilled Workforce Ready'}
              </p>
            </div>
            <div className="pt-4 lg:pt-0 lg:px-6">
              <p className="text-3xl font-bold text-[#0B112B] font-mono-num">{totalRoles}+</p>
              <p className="text-sm text-[#4B5973] mt-1">
                {lang === 'ar' ? 'تخصصاً عبر 7 قطاعات مهنية' : 'Trades Across 7 Categories'}
              </p>
            </div>
            <div className="pt-4 lg:pt-0 lg:px-6">
              <p className="text-3xl font-bold text-[#0B112B] font-mono-num">3</p>
              <p className="text-sm text-[#4B5973] mt-1">
                {lang === 'ar' ? 'شهادات ISO معتمدة دولياً' : 'Accredited ISO Certifications'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Services Section (Numbered Editorial Grid) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-22">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[#1B3E7A]">
              {lang === 'ar' ? 'قدراتنا الأساسية' : 'Core Capabilities'}
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0B112B] tracking-tight">
              {lang === 'ar'
                ? 'أربعة قطاعات تشغيلية لدعم مشاريعكم'
                : 'Four Operational Divisions Supporting Your Projects'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('services')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B3E7A] hover:text-[#0B112B] whitespace-nowrap shrink-0 transition-colors"
          >
            <span>{lang === 'ar' ? 'عرض جميع الخدمات والحلول' : 'View All Services & Solutions'}</span>
            <ArrowIcon className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {activeServices.map((srv) => (
            <article
              key={srv.id}
              className="group bg-white border border-[#E2E7F0] rounded-lg overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/9] overflow-hidden bg-[#0B112B]">
                <ImageWithFallback
                  src={srv.imageUrl}
                  alt={lang === 'ar' ? srv.titleAr : srv.titleEn}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono-num text-sm font-medium text-[#8F6800]">
                      {srv.code}.
                    </span>
                    <h3 className="text-xl font-bold text-[#0B112B]">
                      {lang === 'ar' ? srv.titleAr : srv.titleEn}
                    </h3>
                  </div>
                  <p className="text-sm text-[#4B5973] leading-relaxed">
                    {lang === 'ar' ? srv.descriptionAr : srv.descriptionEn}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E2E7F0] flex items-center justify-between gap-4">
                  <span className="text-xs text-[#4B5973]">
                    {(lang === 'ar' ? srv.highlightsAr[0] : srv.highlightsEn[0]) ?? ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => openQuote({ serviceType: srv.titleEn })}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B3E7A] hover:text-[#0B112B] whitespace-nowrap shrink-0"
                  >
                    <span>{lang === 'ar' ? 'اطلب الخدمة' : 'Inquire'}</span>
                    <ArrowIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Manpower Directory Preview (High-Contrast Royal Navy Band) */}
      <section className="bg-[#0B112B] text-white py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold text-[#EAB308]">
                {lang === 'ar' ? 'الكوادر المتوفرة' : 'Available Workforce'}
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight">
                {lang === 'ar'
                  ? 'تغطية شاملة لكافة التخصصات الهندسية والفنية والمساندة'
                  : 'Verified Trades Across Engineering, Piping, Electrical & Civil Scopes'}
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {lang === 'ar' ? sections.manpowerNoteAr : sections.manpowerNoteEn}
              </p>
              <button
                type="button"
                onClick={() => navigate('manpower')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md transition-colors"
              >
                <span>
                  {lang === 'ar'
                    ? `استعراض جميع التخصصات (${totalRoles})`
                    : `Explore All ${totalRoles} Trades`}
                </span>
                <ArrowIcon className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {manpowerCategories.slice(0, 6).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate('manpower')}
                  className="text-start p-5 rounded-lg bg-white/5 border border-white/10 hover:border-[#EAB308]/70 hover:bg-white/[0.08] transition-colors space-y-2"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-base font-bold text-white">
                      {lang === 'ar' ? cat.titleAr : cat.titleEn}
                    </h3>
                    <span className="text-xs font-mono-num text-[#EAB308] shrink-0">
                      {cat.roles.length}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {cat.roles
                      .slice(0, 3)
                      .map((r) => (lang === 'ar' ? r.nameAr : r.nameEn))
                      .join(' · ')}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Safety & Compliance Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-22">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 space-y-6 flex flex-col justify-center">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#1B3E7A]">
                {lang === 'ar' ? 'الصحة والسلامة والبيئة' : 'Health, Safety & Environment'}
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold text-[#0B112B] tracking-tight">
                {lang === 'ar' ? sections.hseHeadlineAr : sections.hseHeadlineEn}
              </h2>
            </div>

            <p className="text-sm sm:text-base text-[#4B5973] leading-relaxed">
              {lang === 'ar' ? sections.hseBodyAr : sections.hseBodyEn}
            </p>

            <ul className="space-y-2.5">
              {(lang === 'ar' ? sections.hsePointsAr : sections.hsePointsEn).map((pt) => (
                <li key={pt} className="flex items-start gap-2.5 text-sm text-[#121B33]">
                  <Check className="w-4 h-4 text-[#1B3E7A] mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('certifications')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1B3E7A] hover:bg-[#0B112B] rounded-md transition-colors"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>
                  {lang === 'ar' ? 'عرض الشهادات والاعتمادات' : 'View Certificates & Aramco Approval'}
                </span>
              </button>
              <a
                href={settings.prospectusUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#121B33] hover:text-[#1B3E7A] transition-colors"
              >
                <FileText className="w-4 h-4" aria-hidden="true" />
                <span>{lang === 'ar' ? 'تحميل الملف التعريفي PDF' : 'Company Profile PDF'}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 gap-4">
            <div className="rounded-lg overflow-hidden border border-[#E2E7F0] bg-white aspect-[16/7]">
              <ImageWithFallback
                src="/assets/smb/hse-ppe.jpg"
                alt={lang === 'ar' ? 'معدات الوقاية الشخصية والسلامة' : 'Safety PPE equipment'}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {certifications.slice(0, 3).map((cert) => (
                <button
                  key={cert.id}
                  type="button"
                  onClick={() => navigate('certifications')}
                  className="text-start bg-white border border-[#E2E7F0] hover:border-[#1B3E7A] rounded-lg p-3.5 transition-colors space-y-1"
                >
                  <p className="text-xs font-mono-num text-[#8F6800]">
                    {cert.category.toUpperCase()}
                  </p>
                  <p className="text-xs font-semibold text-[#0B112B] leading-snug line-clamp-2">
                    {lang === 'ar' ? cert.titleAr : cert.titleEn}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Strip */}
      <section className="bg-[#1B3E7A] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {lang === 'ar'
                ? 'جاهزون لدعم مشروعكم القادم في المملكة'
                : 'Ready to Support Your Next Industrial Project'}
            </h2>
            <p className="text-sm text-slate-200">
              {lang === 'ar'
                ? 'تواصل مع فريقنا في الجبيل للحصول على عرض سعر سريع للقوى العاملة أو المعدات أو المواد.'
                : 'Connect with our Al Jubail team for rapid manpower, equipment, material, or logistics mobilization.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openQuote()}
              className="px-6 py-3 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md whitespace-nowrap transition-colors"
            >
              {lang === 'ar' ? 'اطلب عرض سعر الآن' : 'Request a Quotation'}
            </button>
            <button
              type="button"
              onClick={() => navigate('contact')}
              className="px-5 py-3 text-sm font-medium text-white border border-white/30 hover:border-white rounded-md whitespace-nowrap transition-colors"
            >
              {lang === 'ar' ? 'تواصل معنا' : 'Contact Team'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
