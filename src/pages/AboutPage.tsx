import { Check, Mail, Phone } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { ImageWithFallback } from '../components/ImageWithFallback';

export function AboutPage() {
  const { siteData, lang, navigate } = useSite();
  if (!siteData) return null;

  const { settings, sections, team } = siteData;

  const bannerImage = sections.aboutBannerImageUrl || '/assets/smb/about-pumpjack.jpg';
  const bannerEyebrow =
    lang === 'ar'
      ? sections.aboutBannerEyebrowAr || 'عن المؤسسة'
      : sections.aboutBannerEyebrowEn || 'Company Profile';
  const bannerTitle =
    lang === 'ar'
      ? sections.aboutBannerTitleAr || 'أكثر من عقدين من الخبرة في المقاولات وتوريد القوى العاملة'
      : sections.aboutBannerTitleEn || 'Two Decades of Dependable Contracting & Workforce Delivery';
  const showTeam = sections.aboutShowTeam !== false && team.length > 0;
  const teamTitle =
    lang === 'ar'
      ? sections.aboutTeamTitleAr || 'فريق العمل'
      : sections.aboutTeamTitleEn || 'Our Team';
  const teamSubtitle =
    lang === 'ar'
      ? sections.aboutTeamSubtitleAr || 'كوادر إدارية وتشغيلية متخصصة لخدمة مشاريعكم بكفاءة عالية.'
      : sections.aboutTeamSubtitleEn || 'Dedicated leadership and coordination professionals supporting your projects across Saudi Arabia.';

  const legalRows = [
    {
      labelEn: 'Legal Name',
      labelAr: 'الاسم القانوني',
      value: lang === 'ar' ? settings.companyNameAr : settings.companyNameEn,
      mono: false,
    },
    {
      labelEn: 'Established Year',
      labelAr: 'تاريخ التأسيس',
      value: settings.establishedYear,
      mono: true,
    },
    {
      labelEn: 'Commercial Registration (CR)',
      labelAr: 'رقم السجل التجاري (س.ت)',
      value: settings.crNumber,
      mono: true,
    },
    {
      labelEn: 'Unified National Number (NUN)',
      labelAr: 'الرقم الوطني الموحد',
      value: settings.unifiedNumber,
      mono: true,
    },
    {
      labelEn: 'VAT Registration No.',
      labelAr: 'الرقم الضريبي',
      value: settings.vatNumber,
      mono: true,
    },
    {
      labelEn: 'Saudi Aramco Vendor Code',
      labelAr: 'رمز المورد لدى أرامكو السعودية',
      value: `${settings.aramcoVendorCode} (Ref: ${settings.aramcoRefNo})`,
      mono: true,
    },
    {
      labelEn: 'Asharqia Chamber Membership',
      labelAr: 'عضوية غرفة الشرقية',
      value: `${settings.chamberNo} · P.O. Box ${settings.poBox}`,
      mono: true,
    },
    {
      labelEn: 'Headquarters',
      labelAr: 'المقر الرئيسي',
      value: lang === 'ar' ? settings.addressAr : settings.addressEn,
      mono: false,
    },
  ];

  return (
    <div className="bg-[#F5F7FA]">
      {/* Page Banner */}
      <section className="relative bg-[#0B112B] text-white overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          <ImageWithFallback
            src={bannerImage}
            alt={lang === 'ar' ? 'منشأة صناعية ليلية' : 'Industrial pumpjack under night sky'}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B112B] via-[#0B112B]/85 to-[#0B112B]/55" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 space-y-3">
          <p className="text-xs font-semibold text-[#EAB308]">{bannerEyebrow}</p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl">
            {bannerTitle}
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-2xl">
            {lang === 'ar' ? settings.companyNameAr : settings.companyNameEn}
          </p>
        </div>
      </section>

      {/* About + Vision / Mission */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B112B]">
              {lang === 'ar' ? 'من نحن' : 'Who We Are'}
            </h2>
            <div className="space-y-4 text-base text-[#4B5973] leading-relaxed">
              {(lang === 'ar' ? sections.aboutAr : sections.aboutEn).map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            <div className="pt-4 border-t border-[#E2E7F0] space-y-4">
              <h3 className="text-xl font-bold text-[#0B112B]">
                {lang === 'ar' ? 'لماذا يختارنا العملاء؟' : 'Why Choose SMB?'}
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(lang === 'ar' ? sections.whyChooseUsAr : sections.whyChooseUsEn).map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#121B33]">
                    <Check className="w-4 h-4 text-[#1B3E7A] mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="bg-[#1B3E7A] text-white rounded-lg p-7 space-y-3">
              <p className="text-xs font-semibold text-[#EAB308]">
                {lang === 'ar' ? 'رؤيتنا' : 'Our Vision'}
              </p>
              <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
                {lang === 'ar' ? sections.visionAr : sections.visionEn}
              </p>
            </div>

            <div className="bg-[#0B112B] text-white rounded-lg p-7 space-y-3">
              <p className="text-xs font-semibold text-[#EAB308]">
                {lang === 'ar' ? 'رسالتنا' : 'Our Mission'}
              </p>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                {lang === 'ar' ? sections.missionAr : sections.missionEn}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Owner's Statement */}
      <section className="bg-white border-y border-[#E2E7F0] py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex items-center gap-4 pb-6 border-b border-[#E2E7F0]">
            <img
              src={settings.logoUrl || '/assets/smb/smb-logo.png'}
              alt="SMB Logo"
              className="h-16 w-auto object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
            <div>
              <p className="text-xs font-semibold text-[#8F6800]">
                {lang === 'ar' ? 'كلمة المالك' : "Owner's Statement"}
              </p>
              <h2 className="text-2xl font-bold text-[#0B112B]">
                {lang === 'ar' ? settings.ownerNameAr : settings.ownerNameEn}
              </h2>
            </div>
          </div>

          <div className="space-y-4 text-base text-[#121B33] leading-relaxed">
            {(lang === 'ar' ? settings.ownerStatementAr : settings.ownerStatementEn).map(
              (paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ),
            )}
          </div>

          <div className="pt-4">
            <p className="font-bold text-[#0B112B]">
              {lang === 'ar' ? settings.ownerNameAr : settings.ownerNameEn}
            </p>
            <p className="text-sm text-[#4B5973]">
              {lang === 'ar' ? settings.ownerTitleAr : settings.ownerTitleEn}
            </p>
          </div>
        </div>
      </section>

      {/* Our Team */}
      {showTeam && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
          <div className="max-w-2xl mb-8 space-y-2">
            <p className="text-xs font-semibold text-[#1B3E7A]">
              {lang === 'ar' ? 'قيادة المؤسسة' : 'Leadership & Coordination'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B112B]">{teamTitle}</h2>
            {teamSubtitle && (
              <p className="text-sm sm:text-base text-[#4B5973]">{teamSubtitle}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {team.map((member) => {
              const initials = member.name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() ?? '')
                .join('');
              return (
                <div
                  key={member.id}
                  className="bg-white border border-[#E2E7F0] rounded-lg p-6 flex flex-col justify-between gap-5 hover:border-[#1B3E7A]/40 transition-colors"
                >
                  <div className="space-y-4">
                    <div className="w-14 h-14 rounded-full bg-[#0B112B] text-[#EAB308] flex items-center justify-center font-bold text-lg tracking-wide">
                      {initials || 'SM'}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#0B112B]">{member.name}</h3>
                      <p className="text-xs font-semibold text-[#1B3E7A] mt-0.5">
                        {lang === 'ar' ? member.roleAr : member.roleEn}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1.5 pt-3 border-t border-[#E2E7F0] text-xs text-[#4B5973]">
                    {member.phone && (
                      <a
                        href={`tel:${member.phone.replace(/\s+/g, '')}`}
                        dir="ltr"
                        className="flex items-center gap-2 hover:text-[#0B112B] transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#8F6800] shrink-0" />
                        <span className="font-mono-num truncate">{member.phone}</span>
                      </a>
                    )}
                    {member.email && (
                      <a
                        href={`mailto:${member.email}`}
                        dir="ltr"
                        className="flex items-center gap-2 hover:text-[#0B112B] transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#8F6800] shrink-0" />
                        <span className="truncate">{member.email}</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Official Company Registration Table */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold text-[#1B3E7A]">
              {lang === 'ar' ? 'البيانات الرسمية' : 'Corporate Registry'}
            </p>
            <h2 className="text-2xl font-bold text-[#0B112B]">
              {lang === 'ar' ? 'السجلات والتراخيص الرسمية' : 'Registration & Legal Information'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('certifications')}
            className="text-sm font-semibold text-[#1B3E7A] hover:text-[#0B112B] transition-colors text-start"
          >
            {lang === 'ar' ? 'استعراض صور الشهادات ←' : 'View Official Certificates →'}
          </button>
        </div>

        <div className="bg-white border border-[#E2E7F0] rounded-lg overflow-hidden">
          <div className="divide-y divide-[#E2E7F0]">
            {legalRows.map((row) => (
              <div
                key={row.labelEn}
                className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 px-6 py-4"
              >
                <div className="sm:col-span-4 text-sm font-medium text-[#4B5973]">
                  {lang === 'ar' ? row.labelAr : row.labelEn}
                </div>
                <div
                  className={`sm:col-span-8 text-sm font-semibold text-[#0B112B] ${
                    row.mono ? 'font-mono-num' : ''
                  }`}
                >
                  {row.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
