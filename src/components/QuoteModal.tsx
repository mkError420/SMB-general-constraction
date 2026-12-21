import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';

export function QuoteModal() {
  const { quoteOpen, closeQuote, quotePreset, lang, siteData } = useSite();

  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceType, setServiceType] = useState('Manpower Supply');
  const [tradeOrCategory, setTradeOrCategory] = useState('');
  const [headcount, setHeadcount] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    if (quoteOpen) {
      setServiceType(quotePreset.serviceType || 'Manpower Supply');
      setTradeOrCategory(quotePreset.tradeOrCategory || '');
      setError(null);
      setSubmittedRef(null);
    }
  }, [quoteOpen, quotePreset]);

  useEffect(() => {
    if (!quoteOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeQuote();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quoteOpen, closeQuote]);

  if (!quoteOpen) return null;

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
          tradeOrCategory,
          headcount,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Submission failed.');
      }
      setSubmittedRef(data.id);
      setFullName('');
      setCompanyName('');
      setEmail('');
      setPhone('');
      setHeadcount('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B112B]/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quote-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeQuote();
      }}
    >
      <div className="bg-white rounded-lg border border-[#E2E7F0] w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E2E7F0] bg-[#0B112B] text-white">
          <div>
            <h2 id="quote-modal-title" className="text-lg font-bold">
              {lang === 'ar' ? 'طلب عرض سعر أو توفير قوى عاملة' : 'Request a Quotation'}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {lang === 'ar'
                ? 'يرد فريق تطوير الأعمال لدينا خلال 24 ساعة عمل.'
                : 'Our business development team responds within 24 business hours.'}
            </p>
          </div>
          <button
            type="button"
            onClick={closeQuote}
            className="w-9 h-9 inline-flex items-center justify-center rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {submittedRef ? (
            <div className="py-8 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-[#16A34A] mx-auto" />
              <h3 className="text-xl font-bold text-[#0B112B]">
                {lang === 'ar' ? 'تم استلام طلبكم بنجاح' : 'Inquiry Received'}
              </h3>
              <p className="text-sm text-[#4B5973] max-w-sm mx-auto">
                {lang === 'ar'
                  ? `رقم المرجع: ${submittedRef}. سيتواصل معكم فريقنا عبر البريد الإلكتروني أو الهاتف قريباً.`
                  : `Reference ID: ${submittedRef}. Our team will follow up via phone or email shortly.`}
              </p>
              <button
                type="button"
                onClick={closeQuote}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0B112B] hover:bg-[#1B3E7A] rounded-md transition-colors"
              >
                {lang === 'ar' ? 'العودة إلى الموقع' : 'Return to Site'}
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
                    placeholder={lang === 'ar' ? 'مثال: أحمد العتيبي' : 'e.g. Tariq Al-Harbi'}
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
                    placeholder={lang === 'ar' ? 'اسم المنشأة أو المشروع' : 'Organization or project'}
                    className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#121B33] mb-1.5">
                    {lang === 'ar' ? 'البريد الإلكتروني *' : 'Work Email *'}
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    dir="ltr"
                    placeholder="name@company.com"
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
                    placeholder="+966 5X XXX XXXX"
                    className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#121B33] mb-1.5">
                    {lang === 'ar' ? 'نوع الخدمة' : 'Service Required'}
                  </label>
                  <select
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
                  >
                    {(siteData?.services ?? []).map((srv) => (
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
                    {lang === 'ar' ? 'العدد التقريبي / المدة' : 'Quantity / Duration'}
                  </label>
                  <input
                    type="text"
                    value={headcount}
                    onChange={(e) => setHeadcount(e.target.value)}
                    placeholder={lang === 'ar' ? 'مثال: 25 فني لمدة 6 أشهر' : 'e.g. 25 workers, 6 months'}
                    className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121B33] mb-1.5">
                  {lang === 'ar' ? 'التخصص أو الفئة' : 'Trade / Category'}
                </label>
                <input
                  type="text"
                  value={tradeOrCategory}
                  onChange={(e) => setTradeOrCategory(e.target.value)}
                  placeholder={
                    lang === 'ar'
                      ? 'مثال: لحام 6G، فني أجهزة دقيقة، سقالات'
                      : 'e.g. 6G Welder, Instrument Tech, Scaffolding'
                  }
                  className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121B33] mb-1.5">
                  {lang === 'ar' ? 'تفاصيل المشروع والطلب *' : 'Project Scope & Details *'}
                </label>
                <textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    lang === 'ar'
                      ? 'اذكر موقع المشروع وتاريخ البدء وأي شهادات مطلوبة...'
                      : 'Share project location, mobilization timeline, and any certification requirements...'
                  }
                  className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeQuote}
                  className="px-4 py-2 text-sm font-medium text-[#4B5973] hover:text-[#0B112B] transition-colors"
                >
                  {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] disabled:opacity-60 rounded-md transition-colors"
                >
                  {submitting
                    ? lang === 'ar'
                      ? 'جارٍ الإرسال...'
                      : 'Sending...'
                    : lang === 'ar'
                    ? 'إرسال الطلب'
                    : 'Submit Request'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
