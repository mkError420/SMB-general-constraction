import { useState, type FormEvent } from 'react';
import { ArrowLeft, Globe, Lock, ShieldCheck, User } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { PasswordInput } from './PasswordInput';

export function AdminAuthGate() {
  const { siteData, setAdminToken, refreshAdminStatus, navigate, lang, isRtl, toggleLang } =
    useSite();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const settings = siteData?.settings;
  const bgImage = settings?.loginBgImageUrl || '/assets/smb/hero-refinery.jpg';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Invalid username or password.');
      }
      setAdminToken(json.token);
      await refreshAdminStatus(json.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="relative min-h-screen flex flex-col justify-between bg-[#0B112B] overflow-hidden"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* Dynamic Background Image */}
      <div
        className="absolute inset-0 bg-cover bg-center scale-105"
        style={{ backgroundImage: `url('${bgImage}')` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-[#060A1B]/90 via-[#0B112B]/80 to-[#1B3E7A]/65"
        aria-hidden="true"
      />

      {/* Top Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-200 hover:text-[#EAB308] transition-colors"
        >
          <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
          <span>{lang === 'ar' ? 'العودة للموقع' : 'Back to Website'}</span>
        </button>

        <button
          type="button"
          onClick={toggleLang}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white backdrop-blur-sm transition-colors"
        >
          <Globe className="w-3.5 h-3.5 text-[#EAB308]" />
          <span>{lang === 'en' ? 'العربية' : 'EN'}</span>
        </button>
      </header>

      {/* Main Split / Centered Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-8">
        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 rounded-2xl overflow-hidden shadow-2xl border border-white/15 backdrop-blur-md">
          {/* Brand Panel */}
          <div className="md:col-span-5 bg-[#0B112B]/80 p-8 sm:p-10 text-white flex flex-col justify-between gap-8 border-b md:border-b-0 md:border-r border-white/10">
            <div className="space-y-6">
              <img
                src={settings?.logoLightUrl || '/assets/smb/smb-logo-light.png'}
                alt={settings?.shortNameEn || 'SMB Contracting'}
                className="h-16 w-auto object-contain"
                referrerPolicy="no-referrer"
              />
              <div className="space-y-2">
                <h2 className="text-2xl font-bold leading-snug">
                  {isRtl
                    ? settings?.shortNameAr || 'إس إم بي للمقاولات'
                    : settings?.shortNameEn || 'SMB Contracting'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {lang === 'ar'
                    ? 'بوابة الإدارة الآمنة لإدارة الخدمات، القوى العاملة، الوثائق الرسمية، وطلبات العملاء.'
                    : 'Secure administration portal to manage services, manpower trades, certifications, pages, and client inquiries.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-xs text-slate-300 pt-4 border-t border-white/10">
              <ShieldCheck className="w-4 h-4 text-[#EAB308] shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'دخول مخصص للمشرفين المعتمدين فقط'
                  : 'Authorized administrators only'}
              </span>
            </div>
          </div>

          {/* Login Form Panel */}
          <div className="md:col-span-7 bg-white/95 p-8 sm:p-10 flex flex-col justify-center">
            <div className="mb-6 space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1B3E7A]">
                <Lock className="w-3.5 h-3.5 text-[#EAB308]" />
                <span>{lang === 'ar' ? 'تسجيل الدخول' : 'Admin Portal'}</span>
              </div>
              <h1 className="text-2xl font-bold text-[#0B112B]">
                {lang === 'ar' ? 'مرحباً بعودتك' : 'Sign in to Dashboard'}
              </h1>
              <p className="text-xs text-[#4B5973]">
                {lang === 'ar'
                  ? 'أدخل اسم المستخدم وكلمة المرور للمتابعة.'
                  : 'Enter your username and password to continue.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 font-medium">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#121B33] mb-1.5">
                  {lang === 'ar' ? 'اسم المستخدم' : 'Username'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#4B5973] absolute top-1/2 -translate-y-1/2 left-3 pointer-events-none" />
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    dir="ltr"
                    placeholder={lang === 'ar' ? 'أدخل اسم المستخدم' : 'Enter username'}
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B3E7A] focus:border-[#1B3E7A] transition-shadow"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#121B33] mb-1.5">
                  {lang === 'ar' ? 'كلمة المرور' : 'Password'}
                </label>
                <PasswordInput
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  dir="ltr"
                  placeholder={lang === 'ar' ? 'أدخل كلمة المرور' : 'Enter password'}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B3E7A] focus:border-[#1B3E7A] transition-shadow"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 py-2.5 px-4 text-sm font-bold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] disabled:opacity-60 rounded-lg shadow-sm transition-colors"
              >
                {submitting
                  ? lang === 'ar'
                    ? 'جارٍ التحقق...'
                    : 'Signing in...'
                  : lang === 'ar'
                  ? 'دخول إلى لوحة التحكم'
                  : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 py-4 px-4 text-center text-xs text-slate-300/80">
        © {new Date().getFullYear()}{' '}
        {isRtl
          ? settings?.companyNameAr || 'مؤسسة سليمان محمد صالح المريس للمقاولات العامة'
          : settings?.companyNameEn || 'SMB General Contracting Est.'}
      </footer>
    </div>
  );
}
