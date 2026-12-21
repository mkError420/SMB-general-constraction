import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { PasswordInput } from './PasswordInput';

export function AdminAuthGate() {
  const { setAdminToken, refreshAdminStatus, navigate, lang } = useSite();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <div className="min-h-[75vh] bg-[#F5F7FA] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-[#E2E7F0] rounded-lg overflow-hidden shadow-sm">
        <div className="bg-[#0B112B] text-white px-6 py-5 flex items-center gap-3">
          <Lock className="w-6 h-6 text-[#EAB308] shrink-0" />
          <div>
            <h1 className="text-lg font-bold">
              {lang === 'ar' ? 'تسجيل دخول لوحة الإدارة' : 'Admin Dashboard Sign In'}
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              {lang === 'ar'
                ? 'أدخل اسم المستخدم وكلمة المرور لإدارة الموقع.'
                : 'Enter your username and password to manage the website.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-md bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#121B33] mb-1.5">
              {lang === 'ar' ? 'اسم المستخدم' : 'Username'}
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              dir="ltr"
              placeholder={lang === 'ar' ? 'أدخل اسم المستخدم' : 'Enter username'}
              className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
            />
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
              className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] disabled:opacity-60 rounded-md transition-colors"
          >
            {submitting
              ? lang === 'ar'
                ? 'جارٍ التحقق...'
                : 'Please wait...'
              : lang === 'ar'
              ? 'تسجيل الدخول'
              : 'Sign In'}
          </button>

          <button
            type="button"
            onClick={() => navigate('home')}
            className="w-full py-2 text-xs font-medium text-[#4B5973] hover:text-[#0B112B]"
          >
            {lang === 'ar' ? 'العودة إلى الموقع الرئيسي' : 'Back to Public Website'}
          </button>
        </form>
      </div>
    </div>
  );
}
