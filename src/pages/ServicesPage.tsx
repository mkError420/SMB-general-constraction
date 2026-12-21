import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { ImageWithFallback } from '../components/ImageWithFallback';

export function ServicesPage() {
  const { siteData, lang, isRtl, openQuote } = useSite();
  if (!siteData) return null;

  const { services, sections } = siteData;
  const activeServices = services.filter((s) => s.active);
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div className="bg-[#F5F7FA]">
      {/* Banner */}
      <section className="relative bg-[#0B112B] text-white overflow-hidden">
        <div className="absolute inset-0 opacity-35">
          <ImageWithFallback
            src="/assets/smb/services-offshore.jpg"
            alt={lang === 'ar' ? 'منصة بحرية للنفط والغاز' : 'Offshore oil and gas platform'}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B112B] via-[#0B112B]/85 to-[#0B112B]/55" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 space-y-3">
          <p className="text-xs font-semibold text-[#EAB308]">
            {lang === 'ar' ? 'خدماتنا وحلولنا' : 'Services & Solutions'}
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl">
            {lang === 'ar'
              ? 'حلول متكاملة للقوى العاملة والمعدات والمواد والنقل'
              : 'Integrated Workforce, Equipment, Materials & Logistics'}
          </h1>
        </div>
      </section>

      {/* Detailed Services */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        {activeServices.map((srv, idx) => {
          const reverse = idx % 2 === 1;
          const highlights = lang === 'ar' ? srv.highlightsAr : srv.highlightsEn;

          return (
            <article
              key={srv.id}
              className="bg-white border border-[#E2E7F0] rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
            >
              <div
                className={`lg:col-span-5 min-h-[260px] bg-[#0B112B] ${
                  reverse ? 'lg:order-2' : ''
                }`}
              >
                <ImageWithFallback
                  src={srv.imageUrl}
                  alt={lang === 'ar' ? srv.titleAr : srv.titleEn}
                  className="w-full h-full object-cover"
                />
              </div>

              <div
                className={`lg:col-span-7 p-7 sm:p-10 flex flex-col justify-between gap-6 ${
                  reverse ? 'lg:order-1' : ''
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono-num text-sm font-medium text-[#8F6800]">
                      {srv.code}.
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-bold text-[#0B112B]">
                      {lang === 'ar' ? srv.titleAr : srv.titleEn}
                    </h2>
                  </div>

                  <p className="text-base text-[#4B5973] leading-relaxed">
                    {lang === 'ar' ? srv.descriptionAr : srv.descriptionEn}
                  </p>

                  {highlights.length > 0 && (
                    <ul className="space-y-2 pt-2">
                      {highlights.map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-sm text-[#121B33]">
                          <Check
                            className="w-4 h-4 text-[#1B3E7A] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => openQuote({ serviceType: srv.titleEn })}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md transition-colors"
                  >
                    <span>
                      {lang === 'ar'
                        ? `طلب عرض سعر لـ ${srv.titleAr}`
                        : `Request Quote: ${srv.titleEn}`}
                    </span>
                    <ArrowIcon className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Innovation Section */}
      <section className="bg-white border-y border-[#E2E7F0] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-semibold text-[#1B3E7A]">
                {lang === 'ar' ? 'الابتكار والتطوير' : 'Innovation'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B112B]">
                {lang === 'ar'
                  ? 'التطوير المستمر لرفع كفاءة وسلامة المواقع'
                  : 'Continuous Improvement for Modern Industrial Sites'}
              </h2>
              <p className="text-base text-[#4B5973] leading-relaxed">
                {lang === 'ar' ? sections.innovationIntroAr : sections.innovationIntroEn}
              </p>
            </div>
            <div className="lg:col-span-6 rounded-lg overflow-hidden border border-[#E2E7F0] aspect-[16/9]">
              <ImageWithFallback
                src="/assets/smb/innovation-engineers.jpg"
                alt={lang === 'ar' ? 'مهندسون يشرفون على المشاريع الحديثة' : 'Engineers overseeing modern industrial project'}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-4 border-t border-[#E2E7F0]">
            {sections.innovationPillars.map((pillar, i) => (
              <div key={pillar.id} className="space-y-2">
                <span className="font-mono-num text-xs text-[#8F6800]">
                  0{i + 1}.
                </span>
                <h3 className="text-base font-bold text-[#0B112B]">
                  {lang === 'ar' ? pillar.titleAr : pillar.titleEn}
                </h3>
                <p className="text-sm text-[#4B5973] leading-relaxed">
                  {lang === 'ar' ? pillar.bodyAr : pillar.bodyEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Solutions & HSE Dark Split */}
      <section className="bg-[#0B112B] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 rounded-lg overflow-hidden border border-white/10 min-h-[260px]">
            <ImageWithFallback
              src="/assets/smb/solutions-network.jpg"
              alt={lang === 'ar' ? 'حلول قطاع الطاقة' : 'Energy sector digital solutions'}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#EAB308]">
                {lang === 'ar' ? 'حلول القوى العاملة' : 'Tailored Solutions'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold">
                {lang === 'ar'
                  ? 'فرق مرنة تقلل فترات التوقف وتحافظ على الجدول الزمني'
                  : 'Flexible Staffing That Keeps Projects on Schedule'}
              </h2>
            </div>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {lang === 'ar' ? sections.solutionsBodyAr : sections.solutionsBodyEn}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-white/10">
              {sections.solutionsHighlights.map((item) => (
                <div key={item.id} className="space-y-1.5">
                  <h3 className="text-base font-bold text-white">
                    {lang === 'ar' ? item.titleAr : item.titleEn}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {lang === 'ar' ? item.bodyAr : item.bodyEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Conclusion & Strengths */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-white border border-[#E2E7F0] rounded-lg p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-2xl font-bold text-[#0B112B]">
              {lang === 'ar' ? 'شريككم الموثوق في المملكة' : 'Your Trusted Partner in Saudi Arabia'}
            </h2>
            <p className="text-base text-[#4B5973] leading-relaxed">
              {lang === 'ar' ? sections.conclusionAr : sections.conclusionEn}
            </p>
          </div>
          <div className="lg:col-span-5 space-y-2.5">
            {(lang === 'ar' ? sections.strengthsAr : sections.strengthsEn).map((st) => (
              <div key={st} className="flex items-center gap-2.5 text-sm font-medium text-[#0B112B]">
                <Check className="w-4 h-4 text-[#1B3E7A] shrink-0" aria-hidden="true" />
                <span>{st}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
