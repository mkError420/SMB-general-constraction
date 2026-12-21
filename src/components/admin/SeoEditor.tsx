import { useState, type ChangeEvent, type FormEvent } from 'react';
import { CheckCircle2, ExternalLink, Globe, Save, Search, Upload } from 'lucide-react';
import {
  DEFAULT_PAGE_SEO,
  mergeSeoSettings,
  SEO_PAGE_META,
} from '../../utils/seoDefaults';
import type { PageSeoConfig, SeoPageKey, SeoSettings } from '../../types/smb';

interface Props {
  initial?: SeoSettings;
  apiCall: <T = unknown>(url: string, init?: RequestInit) => Promise<T>;
  onSaved: (msg: string) => void;
  onError: (msg: string) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]';
const labelCls = 'block text-xs font-semibold text-[#121B33] mb-1';

function LengthBadge({ len, min, max }: { len: number; min: number; max: number }) {
  const ok = len >= min && len <= max;
  const warn = len > 0 && !ok;
  return (
    <span
      className={`text-[10px] font-mono-num font-semibold px-1.5 py-0.5 rounded ${
        ok
          ? 'bg-emerald-50 text-emerald-700'
          : warn
          ? 'bg-amber-50 text-amber-700'
          : 'bg-slate-100 text-slate-500'
      }`}
    >
      {len}/{max} chars
    </span>
  );
}

export function SeoEditor({ initial, apiCall, onSaved, onError }: Props) {
  const [form, setForm] = useState<SeoSettings>(() => mergeSeoSettings(initial));
  const [activePage, setActivePage] = useState<SeoPageKey>('home');
  const [uploadingOg, setUploadingOg] = useState(false);
  const [saving, setSaving] = useState(false);

  const pageMeta = SEO_PAGE_META.find((p) => p.key === activePage) ?? SEO_PAGE_META[0];
  const currentPageSeo: PageSeoConfig = {
    ...DEFAULT_PAGE_SEO[activePage],
    ...(form.pages[activePage] ?? {}),
  };

  const updatePage = (patch: Partial<PageSeoConfig>) => {
    setForm((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        [activePage]: {
          ...currentPageSeo,
          ...patch,
        },
      },
    }));
  };

  const handleOgUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      onError('Please select a JPEG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onError('Image is too large. Maximum size is 5 MB.');
      return;
    }
    setUploadingOg(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read selected file.'));
        reader.readAsDataURL(file);
      });
      const res = await apiCall<{ url: string }>('/api/admin/upload-image', {
        method: 'POST',
        body: JSON.stringify({ dataUrl, filename: file.name }),
      });
      setForm((prev) => ({ ...prev, ogImageUrl: res.url }));
      onSaved('Social share (OG) image uploaded. Click "Save SEO Settings" to apply.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to upload OG image.');
    } finally {
      setUploadingOg(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiCall('/api/admin/seo', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      onSaved('SEO settings saved. Meta tags, sitemap.xml & robots.txt updated.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save SEO settings.');
    } finally {
      setSaving(false);
    }
  };

  const cleanBaseUrl = (form.siteUrl || 'https://smbarabian.com').replace(/\/+$/, '');
  const previewUrl = `${cleanBaseUrl}${pageMeta.path === '/' ? '' : pageMeta.path}`;

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0B112B]">SEO Manager</h2>
          <p className="text-xs text-[#4B5973] mt-1">
            Control meta titles, descriptions, keywords, Open Graph sharing, JSON-LD structured
            data, sitemap.xml, and robots.txt.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1B3E7A] bg-white border border-[#E2E7F0] hover:border-[#1B3E7A] rounded-md"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>sitemap.xml</span>
          </a>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1B3E7A] bg-white border border-[#E2E7F0] hover:border-[#1B3E7A] rounded-md"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>robots.txt</span>
          </a>
        </div>
      </div>

      {/* Global SEO & Verification */}
      <div className="bg-white border border-[#E2E7F0] rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#1B3E7A] flex items-center gap-2">
            <Globe className="w-4 h-4" />
            <span>Global SEO &amp; Search Indexing</span>
          </h3>
          <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#121B33] cursor-pointer select-none">
            <span>{form.robotsIndex ? 'Indexing ON (index, follow)' : 'Indexing OFF (noindex)'}</span>
            <input
              type="checkbox"
              checked={form.robotsIndex}
              onChange={(e) => setForm((prev) => ({ ...prev, robotsIndex: e.target.checked }))}
              className="sr-only peer"
            />
            <div className="relative w-10 h-5 bg-slate-300 rounded-full peer peer-checked:bg-emerald-600 transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:bg-white after:rounded-full after:transition-transform peer-checked:after:translate-x-5" />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Canonical Site URL</label>
            <input
              className={inputCls}
              dir="ltr"
              value={form.siteUrl}
              onChange={(e) => setForm({ ...form, siteUrl: e.target.value })}
              placeholder="https://smbarabian.com"
            />
          </div>
          <div>
            <label className={labelCls}>Twitter / X Handle (optional)</label>
            <input
              className={inputCls}
              dir="ltr"
              value={form.twitterHandle}
              onChange={(e) => setForm({ ...form, twitterHandle: e.target.value })}
              placeholder="@smbcontracting"
            />
          </div>
          <div>
            <label className={labelCls}>Google Search Console Verification Code</label>
            <input
              className={`${inputCls} font-mono-num text-xs`}
              dir="ltr"
              value={form.googleVerification}
              onChange={(e) => setForm({ ...form, googleVerification: e.target.value })}
              placeholder="content value only"
            />
          </div>
          <div>
            <label className={labelCls}>Bing Webmaster Verification Code</label>
            <input
              className={`${inputCls} font-mono-num text-xs`}
              dir="ltr"
              value={form.bingVerification}
              onChange={(e) => setForm({ ...form, bingVerification: e.target.value })}
              placeholder="content value only"
            />
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <label className={labelCls}>
              Social Share / Open Graph Image (1200×630 recommended)
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-40 h-24 rounded-md border border-[#E2E7F0] bg-[#0B112B] overflow-hidden shrink-0">
                {form.ogImageUrl && (
                  <img
                    src={form.ogImageUrl}
                    alt="OG share preview"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="space-y-2 flex-1">
                <label
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md border transition-colors ${
                    uploadingOg
                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-wait'
                      : 'bg-white text-[#1B3E7A] border-[#1B3E7A] hover:bg-[#1B3E7A] hover:text-white cursor-pointer'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingOg ? 'Uploading...' : 'Upload Share Image'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploadingOg}
                    onChange={handleOgUpload}
                    className="sr-only"
                  />
                </label>
                <input
                  className={`${inputCls} text-xs text-[#4B5973]`}
                  dir="ltr"
                  value={form.ogImageUrl}
                  onChange={(e) => setForm({ ...form, ogImageUrl: e.target.value })}
                  placeholder="/assets/smb/hero-refinery.jpg"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Per-Page SEO Editor + Live Google Preview */}
      <div className="bg-white border border-[#E2E7F0] rounded-lg p-5 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#1B3E7A] flex items-center gap-2">
            <Search className="w-4 h-4" />
            <span>Page-by-Page SEO Meta Tags</span>
          </h3>
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            JSON-LD Schema Active
          </span>
        </div>

        {/* Page Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[#E2E7F0] pb-3">
          {SEO_PAGE_META.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setActivePage(p.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                activePage === p.key
                  ? 'bg-[#0B112B] text-white'
                  : 'bg-[#F5F7FA] text-[#4B5973] hover:text-[#0B112B]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Live Google Search Snippet Preview */}
        <div className="rounded-lg border border-[#E2E7F0] bg-[#F8FAFC] p-4 space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Google Search Preview (English)
          </p>
          <p className="text-xs text-[#202124] truncate">{previewUrl}</p>
          <p className="text-lg font-medium text-[#1a0dab] leading-snug truncate">
            {currentPageSeo.titleEn || form.defaultTitleEn}
          </p>
          <p className="text-xs text-[#4d5156] line-clamp-2 leading-relaxed">
            {currentPageSeo.descriptionEn || form.defaultDescriptionEn}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#121B33]">Meta Title (English)</label>
              <LengthBadge len={currentPageSeo.titleEn.length} min={30} max={65} />
            </div>
            <input
              className={inputCls}
              value={currentPageSeo.titleEn}
              onChange={(e) => updatePage({ titleEn: e.target.value })}
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#121B33]">Meta Title (Arabic)</label>
              <LengthBadge len={currentPageSeo.titleAr.length} min={25} max={65} />
            </div>
            <input
              className={inputCls}
              dir="rtl"
              value={currentPageSeo.titleAr}
              onChange={(e) => updatePage({ titleAr: e.target.value })}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#121B33]">
                Meta Description (English)
              </label>
              <LengthBadge len={currentPageSeo.descriptionEn.length} min={110} max={160} />
            </div>
            <textarea
              rows={3}
              className={inputCls}
              value={currentPageSeo.descriptionEn}
              onChange={(e) => updatePage({ descriptionEn: e.target.value })}
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#121B33]">
                Meta Description (Arabic)
              </label>
              <LengthBadge len={currentPageSeo.descriptionAr.length} min={90} max={160} />
            </div>
            <textarea
              rows={3}
              dir="rtl"
              className={inputCls}
              value={currentPageSeo.descriptionAr}
              onChange={(e) => updatePage({ descriptionAr: e.target.value })}
            />
          </div>

          <div>
            <label className={labelCls}>Keywords (English — comma separated)</label>
            <input
              className={inputCls}
              value={currentPageSeo.keywordsEn}
              onChange={(e) => updatePage({ keywordsEn: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Keywords (Arabic — comma separated)</label>
            <input
              className={inputCls}
              dir="rtl"
              value={currentPageSeo.keywordsAr}
              onChange={(e) => updatePage({ keywordsAr: e.target.value })}
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] disabled:opacity-60 rounded-md transition-colors"
      >
        <Save className="w-4 h-4" />
        <span>{saving ? 'Saving...' : 'Save SEO Settings'}</span>
      </button>
    </form>
  );
}
