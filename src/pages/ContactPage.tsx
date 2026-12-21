import { useState, type FormEvent } from 'react';
import { CheckCircle2, Globe, Mail, MapPin, Phone } from 'lucide-react';
import { useSite } from '../context/SiteContext';

export function ContactPage() {
  const { siteData, lang } = useSite();

  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceType, setServiceType] = useState('Manpower Supply');
  const [headcount, setHeadcount] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  if (!siteData) return null;

  const { settings, team, services } = siteData;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          companyName,
          email,
          phone,
          serviceType,
          headcount,
          message,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to submit inquiry.');
      setSubmittedRef(json.id);
      setFullName('');
      setCompanyName('');
      setEmail('');
      setPhone('');
      setHeadcount('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F5F7FA] min-h-[70vh]">
      {/* Page Header */}
      <section className="bg-[#0B112B] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-18 space-y-3">
          <p className="text-xs font-semibold text-[#EAB308]">
            {lang === 'ar' ? 'تواصل معنا' : 'Get in Touch'}
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl">
            {lang === 'ar'
              ? 'نتطلع للتعاون معكم في مشاريعكم القادمة'
              : 'We Look Forward to Collaborating With You'}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
            {lang === 'ar' ? settings.addressAr : settings.addressEn}
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14">
        {/* Key Contacts Grid */}
        <div className="space-y-6">
          <div>
            <p className="text-xs font-semibold text-[#1B3E7A]">
              {lang === 'ar' ? 'فريق التواصل المباشر' : 'Key Contacts'}
            </p>
            <h2 className="text-2xl font-bold text-[#0B112B]">
              {lang === 'ar' ? 'مسؤولو تطوير الأعمال والإدارة' : 'Business Development & Operations Team'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {team.map((member) => (
              <div
                key={member.id}
                className="bg-white border border-[#E2E7F0] rounded-lg p-5 space-y-3"
              >
                <div>
                  <h3 className="text-base font-bold text-[#0B112B]">{member.name}</h3>
                  <p className="text-xs font-medium text-[#1B3E7A] mt-0.5">
                    {lang === 'ar' ? member.roleAr : member.roleEn}
                  </p>
                </div>
                <div className="space-y-2 pt-3 border-t border-[#E2E7F0] text-xs text-[#4B5973]">
                  <a
                    href={`tel:${member.phone.replace(/\s+/g, '')}`}
                    className="flex items-center gap-2 hover:text-[#0B112B] transition-colors"
                    dir="ltr"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#8F6800] shrink-0" aria-hidden="true" />
                    <span className="font-mono-num">{member.phone}</span>
                  </a>
                  <a
                    href={`mailto:${member.email}`}
                    className="flex items-center gap-2 hover:text-[#0B112B] transition-colors break-all"
                    dir="ltr"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#8F6800] shrink-0" aria-hidden="true" />
                    <span>{member.email}</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Form + HQ Details Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Inquiry Form */}
          <div className="lg:col-span-7 bg-white border border-[#E2E7F0] rounded-lg p-6 sm:p-8">
            <h2 className="text-xl font-bold text-[#0B112B] mb-1">
              {lang === 'ar' ? 'أرسل طلب عرض سعر أو استفسار' : 'Send an Inquiry or RFQ'}
            </h2>
            <p className="text-sm text-[#4B5973] mb-6">
              {lang === 'ar'
                ? 'تُحفظ جميع الطلبات مباشرة في لوحة الإدارة للمتابعة السريعة.'
                : 'Submissions are logged directly to our management team for rapid follow-up.'}
            </p>

            {submittedRef ? (
              <div className="py-10 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-[#16A34A] mx-auto" />
                <h3 className="text-xl font-bold text-[#0B112B]">
                  {lang === 'ar' ? 'شكراً لتواصلكم معنا' : 'Thank You for Reaching Out'}
                </h3>
                <p className="text-sm text-[#4B5973]">
                  {lang === 'ar'
                    ? `تم تسجيل طلبكم بنجاح برقم مرجعي: ${submittedRef}`
                    : `Your inquiry has been logged under reference ID: ${submittedRef}`}
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedRef(null)}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1B3E7A] hover:bg-[#0B112B] rounded-md transition-colors"
                >
                  {lang === 'ar' ? 'إرسال استفسار آخر' : 'Send Another Inquiry'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 rounded-md bg-red-50 border border-red-200 text-sm text-red-700">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#121B33] mb-1.5">
                      {lang === 'ar' ? 'الاسم الكامل *' : 'Full Name *'}
                    </label>
                    <input
                      required
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121B33] mb-1.5">
                      {lang === 'ar' ? 'اسم الشركة' : 'Company Name'}
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#121B33] mb-1.5">
                      {lang === 'ar' ? 'البريد الإلكتروني *' : 'Email Address *'}
                    </label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      dir="ltr"
                      className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121B33] mb-1.5">
                      {lang === 'ar' ? 'رقم الهاتف *' : 'Phone Number *'}
                    </label>
                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      dir="ltr"
                      className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#121B33] mb-1.5">
                      {lang === 'ar' ? 'الخدمة المطلوبة' : 'Service Required'}
                    </label>
                    <select
                      value={serviceType}
                      onChange={(e) => setServiceType(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
                    >
                      {services.map((srv) => (
                        <option key={srv.id} value={srv.titleEn}>
                          {lang === 'ar' ? srv.titleAr : srv.titleEn}
                        </option>
                      ))}
                      <option value="General Inquiry">
                        {lang === 'ar' ? 'استفسار عام' : 'General Inquiry'}
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121B33] mb-1.5">
                      {lang === 'ar' ? 'العدد / المدة التقديرية' : 'Estimated Quantity / Duration'}
                    </label>
                    <input
                      type="text"
                      value={headcount}
                      onChange={(e) => setHeadcount(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#121B33] mb-1.5">
                    {lang === 'ar' ? 'الرسالة وتفاصيل المشروع *' : 'Project Details *'}
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] disabled:opacity-60 rounded-md transition-colors"
                >
                  {submitting
                    ? lang === 'ar'
                      ? 'جارٍ الإرسال...'
                      : 'Sending...'
                    : lang === 'ar'
                    ? 'إرسال الرسالة'
                    : 'Submit Inquiry'}
                </button>
              </form>
            )}
          </div>

          {/* Headquarters Info Card */}
          <aside className="lg:col-span-5 bg-[#0B112B] text-white rounded-lg p-6 sm:p-8 space-y-6">
            <div>
              <p className="text-xs font-semibold text-[#EAB308]">
                {lang === 'ar' ? 'المقر الرئيسي' : 'Headquarters'}
              </p>
              <h2 className="text-xl font-bold mt-1">
                {lang === 'ar' ? settings.shortNameAr : settings.shortNameEn}
              </h2>
            </div>

            <div className="space-y-4 text-sm text-slate-200">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#EAB308] mt-1 shrink-0" aria-hidden="true" />
                <span>{lang === 'ar' ? settings.addressAr : settings.addressEn}</span>
              </div>

              <div className="flex items-start gap-3" dir="ltr">
                <Phone className="w-4 h-4 text-[#EAB308] mt-1 shrink-0" aria-hidden="true" />
                <div className="space-y-1 font-mono-num">
                  <p>{settings.primaryPhone}</p>
                  <p>{settings.secondaryPhone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3" dir="ltr">
                <Mail className="w-4 h-4 text-[#EAB308] mt-1 shrink-0" aria-hidden="true" />
                <span className="break-all">{settings.primaryEmail}</span>
              </div>

              <div className="flex items-start gap-3" dir="ltr">
                <Globe className="w-4 h-4 text-[#EAB308] mt-1 shrink-0" aria-hidden="true" />
                <span>{settings.website}</span>
              </div>
            </div>

            <div className="pt-5 border-t border-white/10 space-y-2 text-xs text-slate-300 font-mono-num">
              <div className="flex justify-between">
                <span>C.R. Number</span>
                <span className="text-white">{settings.crNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>Unified No. (NUN)</span>
                <span className="text-white">{settings.unifiedNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>VAT No.</span>
                <span className="text-white">{settings.vatNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>Aramco Vendor</span>
                <span className="text-[#EAB308]">{settings.aramcoVendorCode}</span>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
