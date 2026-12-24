import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Globe, Lock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import type { ComingSoonSettings } from '../types/smb';

export const DEFAULT_COMING_SOON: ComingSoonSettings = {
  enabled: false,
  badgeEn: 'Coming Soon',
  badgeAr: 'قريباً',
  titleEn: 'Our New Website is Launching Soon',
  titleAr: 'موقعنا الجديد سينطلق قريباً',
  subtitleEn:
    'We are upgrading our digital experience to serve you better with faster manpower requests, equipment rentals, and industrial contracting solutions across Saudi Arabia.',
  subtitleAr:
    'نعمل على تطوير منصتنا الرقمية لتقديم خدمة أسرع في توريد الأيدي العاملة، تأجير المعدات، وحلول المقاولات الصناعية في المملكة العربية السعودية.',
  launchDate: '',
  contactNoteEn: 'Need urgent manpower or project support? Reach our team directly:',
  contactNoteAr: 'هل تحتاج إلى دعم عاجل أو توريد عمالة؟ تواصل مع فريقنا مباشرة:',
  showCountdown: true,
  showContact: true,
  showNotifyForm: true,
};

interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getCountdown(targetIso: string): Countdown | null {
  if (!targetIso) return null;
  const target = new Date(targetIso).getTime();
  if (!Number.isFinite(target)) return null;
  const diff = target - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

export function ComingSoonPage() {
  const { siteData, lang, isRtl, toggleLang, navigate } = useSite();
  const settings = siteData?.settings;
  const cs: ComingSoonSettings = {
    ...DEFAULT_COMING_SOON,
    ...(settings?.comingSoon ?? {}),
  };

  const [countdown, setCountdown] = useState<Countdown | null>(() =>
    getCountdown(cs.launchDate),
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!cs.showCountdown || !cs.launchDate) {
      setCountdown(null);
      return;
    }
    setCountdown(getCountdown(cs.launchDate));
    const timer = window.setInterval(() => {
      setCountdown(getCountdown(cs.launchDate));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cs.showCountdown, cs.launchDate]);

  const handleNotifySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          serviceType: 'Coming Soon Notification',
          message: 'Visitor requested notification when the new website launches.',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || 'Unable to submit request.');
      }
      setSubmitted(true);
      setName('');
      setEmail('');
      setPhone('');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : lang === 'ar'
          ? 'تعذر إرسال الطلب.'
          : 'Unable to submit request.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const badge = isRtl ? cs.badgeAr : cs.badgeEn;
  const title = isRtl ? cs.titleAr : cs.titleEn;
  const subtitle = isRtl ? cs.subtitleAr : cs.subtitleEn;
  const contactNote = isRtl ? cs.contactNoteAr : cs.contactNoteEn;

  return (
    <div
      className="relative min-h-screen flex flex-col justify-between bg-[#0B112B] text-white overflow-hidden"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* Background image with dark navy gradient overlay */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-20"
        style={{ backgroundImage: "url('/assets/smb/hero-refinery.jpg')" }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#0B112B]/90 via-[#0B112B]/85 to-[#060A1B]/95"
        aria-hidden="true"
      />

      {/* Top Header */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={settings?.logoLightUrl || '/assets/smb/smb-logo-light.png'}
            alt={settings?.shortNameEn || 'SMB Contracting'}
            className="h-12 sm:h-14 w-auto object-contain shrink-0"
            referrerPolicy="no-referrer"
          />
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-bold tracking-tight truncate">
              {isRtl ? settings?.shortNameAr : settings?.shortNameEn}
            </p>
            <p className="text-xs text-slate-300 truncate hidden sm:block">
              {isRtl ? settings?.taglineAr : settings?.taglineEn}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleLang}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/20 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white transition-colors shrink-0"
        >
          <Globe className="w-3.5 h-3.5 text-[#EAB308]" />
          <span>{lang === 'en' ? 'العربية' : 'EN'}</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-10">
        <div className="max-w-3xl w-full text-center space-y-8">
          {badge && (
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#EAB308]/15 border border-[#EAB308]/40 text-[#EAB308] text-xs font-semibold tracking-wide uppercase">
              <span className="w-2 h-2 rounded-full bg-[#EAB308] animate-pulse" />
              <span>{badge}</span>
            </div>
          )}

          <div className="space-y-4">
            <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight tracking-tight text-white">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

          {/* Countdown Timer */}
          {cs.showCountdown && countdown && (
            <div
              className="grid grid-cols-4 gap-3 sm:gap-4 max-w-md mx-auto pt-2"
              dir="ltr"
            >
              {[
                { label: lang === 'ar' ? 'يوم' : 'Days', value: countdown.days },
                { label: lang === 'ar' ? 'ساعة' : 'Hours', value: countdown.hours },
                { label: lang === 'ar' ? 'دقيقة' : 'Minutes', value: countdown.minutes },
                { label: lang === 'ar' ? 'ثانية' : 'Seconds', value: countdown.seconds },
              ].map((item) => (
                <div
                  key={item.label}
                  className="bg-white/5 border border-white/15 backdrop-blur-sm rounded-lg py-3 px-2"
                >
                  <div className="font-mono-num text-2xl sm:text-3xl font-bold text-[#EAB308]">
                    {String(item.value).padStart(2, '0')}
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-300 mt-0.5 uppercase tracking-wide">
                    {item.label}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Notify Me / Early Inquiry Form */}
          {cs.showNotifyForm && (
            <div className="max-w-xl mx-auto bg-white/5 border border-white/15 backdrop-blur-sm rounded-xl p-5 sm:p-6 text-start">
              {submitted ? (
                <div className="flex flex-col items-center text-center gap-2 py-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  <p className="text-sm font-semibold text-white">
                    {lang === 'ar'
                      ? 'شكراً لك! تم تسجيل بياناتك وسنبلغك عند الإطلاق.'
                      : 'Thank you! We have received your details and will notify you at launch.'}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleNotifySubmit} className="space-y-3">
                  <p className="text-xs font-semibold text-[#EAB308] uppercase tracking-wide text-center">
                    {lang === 'ar' ? 'أبلغني عند إطلاق الموقع' : 'Get Notified When We Launch'}
                  </p>
                  {formError && (
                    <p className="text-xs text-red-300 bg-red-950/50 border border-red-400/30 rounded px-3 py-2">
                      {formError}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                      className="w-full px-3 py-2 text-sm rounded-md bg-white/10 border border-white/20 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#EAB308]"
                    />
                    <input
                      type="email"
                      required
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={lang === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
                      className="w-full px-3 py-2 text-sm rounded-md bg-white/10 border border-white/20 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#EAB308]"
                    />
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={lang === 'ar' ? 'رقم الهاتف' : 'Phone Number'}
                      className="w-full px-3 py-2 text-sm rounded-md bg-white/10 border border-white/20 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#EAB308]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] disabled:opacity-60 rounded-md transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {submitting
                        ? lang === 'ar'
                          ? 'جارٍ الإرسال...'
                          : 'Sending...'
                        : lang === 'ar'
                        ? 'أبلغني'
                        : 'Notify Me'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Direct Contact Info */}
          {cs.showContact && settings && (
            <div className="pt-2 space-y-3">
              {contactNote && (
                <p className="text-xs sm:text-sm text-slate-300">{contactNote}</p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs sm:text-sm text-slate-200">
                {settings.primaryPhone && (
                  <a
                    href={`tel:${settings.primaryPhone.replace(/\s+/g, '')}`}
                    dir="ltr"
                    className="inline-flex items-center gap-1.5 hover:text-[#EAB308] transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#EAB308]" />
                    <span>{settings.primaryPhone}</span>
                  </a>
                )}
                {settings.primaryEmail && (
                  <a
                    href={`mailto:${settings.primaryEmail}`}
                    dir="ltr"
                    className="inline-flex items-center gap-1.5 hover:text-[#EAB308] transition-colors"
                  >
                    <Mail className="w-4 h-4 text-[#EAB308]" />
                    <span>{settings.primaryEmail}</span>
                  </a>
                )}
                {(isRtl ? settings.addressAr : settings.addressEn) && (
                  <span className="inline-flex items-center gap-1.5 text-slate-300">
                    <MapPin className="w-4 h-4 text-[#EAB308] shrink-0" />
                    <span>{isRtl ? settings.addressAr : settings.addressEn}</span>
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()}{' '}
            {isRtl ? settings?.companyNameAr : settings?.companyNameEn}
          </p>
          <button
            type="button"
            onClick={() => navigate('admin')}
            className="inline-flex items-center gap-1.5 text-slate-400 hover:text-[#EAB308] transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'دخول الإدارة' : 'Admin Login'}</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
