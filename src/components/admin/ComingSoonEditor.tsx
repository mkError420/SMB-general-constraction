import { useState, type FormEvent } from 'react';
import { Eye, Save } from 'lucide-react';
import { DEFAULT_COMING_SOON } from '../../pages/ComingSoonPage';
import type { ComingSoonSettings, SiteSettings } from '../../types/smb';

interface Props {
  settings: SiteSettings;
  apiCall: <T = unknown>(url: string, init?: RequestInit) => Promise<T>;
  onSaved: (msg: string) => Promise<void>;
  onError: (msg: string) => void;
}

export function ComingSoonEditor({ settings, apiCall, onSaved, onError }: Props) {
  const [form, setForm] = useState<ComingSoonSettings>({
    ...DEFAULT_COMING_SOON,
    ...(settings.comingSoon ?? {}),
  });
  const [saving, setSaving] = useState(false);

  const update = <K extends keyof ComingSoonSettings>(
    key: K,
    value: ComingSoonSettings[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiCall('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ ...settings, comingSoon: form }),
      });
      await onSaved(
        form.enabled
          ? 'Coming Soon landing page saved and ENABLED.'
          : 'Coming Soon settings saved (live website active).',
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save Coming Soon settings.');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]';

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      {/* Status Banner + Master Toggle */}
      <div
        className={`p-5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          form.enabled
            ? 'bg-amber-50 border-amber-300'
            : 'bg-white border-[#E2E7F0]'
        }`}
      >
        <div>
          <h2 className="text-base font-bold text-[#0B112B]">
            Coming Soon / Upcoming Website Mode
          </h2>
          <p className="text-xs text-[#4B5973] mt-1">
            {form.enabled
              ? 'Visitors see the Coming Soon landing page until logged in. While signed in as admin, you can view the full live website anytime.'
              : 'Disabled — all visitors currently see your full live website.'}
          </p>
        </div>

        <label className="inline-flex items-center gap-3 cursor-pointer shrink-0 select-none">
          <span className="text-xs font-semibold text-[#121B33]">
            {form.enabled ? 'ENABLED' : 'DISABLED'}
          </span>
          <input
            type="checkbox"
            checked={form.enabled}
            onChange={(e) => update('enabled', e.target.checked)}
            className="sr-only peer"
          />
          <div className="relative w-12 h-6 bg-slate-300 rounded-full peer peer-checked:bg-[#EAB308] transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:bg-white after:rounded-full after:transition-transform peer-checked:after:translate-x-6" />
        </label>
      </div>

      {/* Display Options */}
      <div className="bg-white border border-[#E2E7F0] rounded-lg p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#0B112B]">Display Options & Launch Date</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#121B33] mb-1">
              Target Launch Date (Optional Countdown)
            </label>
            <input
              type="date"
              value={form.launchDate}
              onChange={(e) => update('launchDate', e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="flex flex-col justify-center gap-2 pt-2 sm:pt-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#121B33] cursor-pointer">
              <input
                type="checkbox"
                checked={form.showCountdown}
                onChange={(e) => update('showCountdown', e.target.checked)}
                className="rounded border-slate-300"
              />
              Show countdown timer (requires launch date)
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#121B33] cursor-pointer">
              <input
                type="checkbox"
                checked={form.showNotifyForm}
                onChange={(e) => update('showNotifyForm', e.target.checked)}
                className="rounded border-slate-300"
              />
              Show &ldquo;Notify Me&rdquo; form (saves to Inquiries tab)
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#121B33] cursor-pointer">
              <input
                type="checkbox"
                checked={form.showContact}
                onChange={(e) => update('showContact', e.target.checked)}
                className="rounded border-slate-300"
              />
              Show direct phone, email &amp; address
            </label>
          </div>
        </div>
      </div>

      {/* Bilingual Content */}
      <div className="bg-white border border-[#E2E7F0] rounded-lg p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#0B112B]">Landing Page Content (English &amp; Arabic)</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#121B33] mb-1">Badge (English)</label>
            <input
              type="text"
              value={form.badgeEn}
              onChange={(e) => update('badgeEn', e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#121B33] mb-1">Badge (Arabic)</label>
            <input
              type="text"
              dir="rtl"
              value={form.badgeAr}
              onChange={(e) => update('badgeAr', e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121B33] mb-1">Headline (English)</label>
            <input
              type="text"
              value={form.titleEn}
              onChange={(e) => update('titleEn', e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#121B33] mb-1">Headline (Arabic)</label>
            <input
              type="text"
              dir="rtl"
              value={form.titleAr}
              onChange={(e) => update('titleAr', e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121B33] mb-1">Subtitle (English)</label>
            <textarea
              rows={3}
              value={form.subtitleEn}
              onChange={(e) => update('subtitleEn', e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#121B33] mb-1">Subtitle (Arabic)</label>
            <textarea
              rows={3}
              dir="rtl"
              value={form.subtitleAr}
              onChange={(e) => update('subtitleAr', e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#121B33] mb-1">Contact Note (English)</label>
            <input
              type="text"
              value={form.contactNoteEn}
              onChange={(e) => update('contactNoteEn', e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#121B33] mb-1">Contact Note (Arabic)</label>
            <input
              type="text"
              dir="rtl"
              value={form.contactNoteAr}
              onChange={(e) => update('contactNoteAr', e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] disabled:opacity-60 rounded-md transition-colors"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Coming Soon Settings'}</span>
        </button>

        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#121B33] bg-white border border-[#E2E7F0] hover:bg-[#F5F7FA] rounded-md transition-colors"
        >
          <Eye className="w-4 h-4" />
          <span>Open Live Site</span>
        </a>
      </div>
    </form>
  );
}
