import { useState, type ChangeEvent } from 'react';
import { Plus, Save, Trash2, Upload } from 'lucide-react';
import type {
  CertificationItem,
  ContentSections,
  ManpowerCategory,
  ServiceItem,
  SiteSettings,
  TeamMember,
} from '../../types/smb';

interface HelperProps {
  apiCall: <T = unknown>(url: string, init?: RequestInit) => Promise<T>;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]';
const labelCls = 'block text-xs font-semibold text-[#121B33] mb-1';

export function SettingsEditor({
  initial,
  apiCall,
  onSaved,
  onError,
}: { initial: SiteSettings } & HelperProps) {
  const [form, setForm] = useState<SiteSettings>(initial);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState<'logoUrl' | 'logoLightUrl' | null>(null);

  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleLogoUpload = async (
    field: 'logoUrl' | 'logoLightUrl',
    e: ChangeEvent<HTMLInputElement>,
  ) => {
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
    setUploadingLogo(field);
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
      const updated = { ...form, [field]: res.url };
      setForm(updated);
      await apiCall('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(updated),
      });
      onSaved(
        field === 'logoUrl'
          ? 'Main logo uploaded and saved.'
          : 'Light (dark-background) logo uploaded and saved.',
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to upload logo.');
    } finally {
      setUploadingLogo(null);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await apiCall('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      onSaved('Site settings saved.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-[#0B112B]">Site Settings &amp; Hero Content</h2>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] disabled:opacity-60 rounded-md"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>

      <div className="bg-white border border-[#E2E7F0] rounded-lg p-6 space-y-5">
        <h3 className="text-sm font-bold text-[#1B3E7A]">Company Identity (Bilingual)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Company Name (English)</label>
            <input
              className={inputCls}
              value={form.companyNameEn}
              onChange={(e) => set('companyNameEn', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Company Name (Arabic)</label>
            <input
              className={inputCls}
              dir="rtl"
              value={form.companyNameAr}
              onChange={(e) => set('companyNameAr', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Header Brand Name (English)</label>
            <input
              className={inputCls}
              value={form.shortNameEn}
              onChange={(e) => set('shortNameEn', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Header Brand Name (Arabic)</label>
            <input
              className={inputCls}
              dir="rtl"
              value={form.shortNameAr}
              onChange={(e) => set('shortNameAr', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Tagline (English)</label>
            <input
              className={inputCls}
              value={form.taglineEn}
              onChange={(e) => set('taglineEn', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Tagline (Arabic)</label>
            <input
              className={inputCls}
              dir="rtl"
              value={form.taglineAr}
              onChange={(e) => set('taglineAr', e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E2E7F0] rounded-lg p-6 space-y-5">
        <div>
          <h3 className="text-sm font-bold text-[#1B3E7A]">Brand Logos</h3>
          <p className="text-xs text-[#4B5973] mt-0.5">
            Upload your site logos dynamically. Recommended: transparent PNG or WebP (max 5 MB).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Main Logo (Light Background) */}
          <div className="space-y-3 p-4 rounded-lg border border-[#E2E7F0] bg-[#F5F7FA]">
            <div>
              <p className="text-xs font-bold text-[#0B112B]">Main Logo (Light Background)</p>
              <p className="text-[11px] text-[#4B5973]">Shown in Navbar, About page, and SEO.</p>
            </div>
            <div className="h-20 rounded-md border border-[#E2E7F0] bg-white flex items-center justify-center p-3">
              <img
                src={form.logoUrl || '/assets/smb/smb-logo.png'}
                alt="Main logo preview"
                className="max-h-14 w-auto object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                  uploadingLogo === 'logoUrl'
                    ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-wait'
                    : 'bg-white text-[#1B3E7A] border-[#1B3E7A] hover:bg-[#1B3E7A] hover:text-white cursor-pointer'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingLogo === 'logoUrl' ? 'Uploading...' : 'Upload Logo'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  disabled={uploadingLogo !== null}
                  onChange={(e) => handleLogoUpload('logoUrl', e)}
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                onClick={() => set('logoUrl', '/assets/smb/smb-logo.png')}
                className="px-3 py-1.5 text-xs font-medium text-[#4B5973] bg-white border border-[#E2E7F0] hover:text-[#0B112B] rounded-md"
              >
                Reset Default
              </button>
            </div>
            <input
              type="text"
              dir="ltr"
              className={inputCls}
              placeholder="/assets/smb/smb-logo.png"
              value={form.logoUrl ?? ''}
              onChange={(e) => set('logoUrl', e.target.value)}
            />
          </div>

          {/* Light Logo (Dark Background) */}
          <div className="space-y-3 p-4 rounded-lg border border-[#E2E7F0] bg-[#F5F7FA]">
            <div>
              <p className="text-xs font-bold text-[#0B112B]">Light Logo (Dark Background)</p>
              <p className="text-[11px] text-[#4B5973]">
                Shown in Footer, Coming Soon, Admin Login &amp; Sidebar.
              </p>
            </div>
            <div className="h-20 rounded-md border border-[#E2E7F0] bg-[#0B112B] flex items-center justify-center p-3">
              <img
                src={form.logoLightUrl || '/assets/smb/smb-logo-light.png'}
                alt="Light logo preview"
                className="max-h-14 w-auto object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                  uploadingLogo === 'logoLightUrl'
                    ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-wait'
                    : 'bg-white text-[#1B3E7A] border-[#1B3E7A] hover:bg-[#1B3E7A] hover:text-white cursor-pointer'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingLogo === 'logoLightUrl' ? 'Uploading...' : 'Upload Logo'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  disabled={uploadingLogo !== null}
                  onChange={(e) => handleLogoUpload('logoLightUrl', e)}
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                onClick={() => set('logoLightUrl', '/assets/smb/smb-logo-light.png')}
                className="px-3 py-1.5 text-xs font-medium text-[#4B5973] bg-white border border-[#E2E7F0] hover:text-[#0B112B] rounded-md"
              >
                Reset Default
              </button>
            </div>
            <input
              type="text"
              dir="ltr"
              className={inputCls}
              placeholder="/assets/smb/smb-logo-light.png"
              value={form.logoLightUrl ?? ''}
              onChange={(e) => set('logoLightUrl', e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E2E7F0] rounded-lg p-6 space-y-5">
        <h3 className="text-sm font-bold text-[#1B3E7A]">Hero Banner Copy</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Hero Headline (English)</label>
            <input
              className={inputCls}
              value={form.heroTitleEn}
              onChange={(e) => set('heroTitleEn', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Hero Headline (Arabic)</label>
            <input
              className={inputCls}
              dir="rtl"
              value={form.heroTitleAr}
              onChange={(e) => set('heroTitleAr', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Hero Subtitle (English)</label>
            <textarea
              rows={3}
              className={inputCls}
              value={form.heroSubtitleEn}
              onChange={(e) => set('heroSubtitleEn', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Hero Subtitle (Arabic)</label>
            <textarea
              rows={3}
              className={inputCls}
              dir="rtl"
              value={form.heroSubtitleAr}
              onChange={(e) => set('heroSubtitleAr', e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E2E7F0] rounded-lg p-6 space-y-5">
        <h3 className="text-sm font-bold text-[#1B3E7A]">Official Registry &amp; Contact Details</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Established Year</label>
            <input
              className={`${inputCls} font-mono-num`}
              value={form.establishedYear}
              onChange={(e) => set('establishedYear', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>C.R. Number</label>
            <input
              className={`${inputCls} font-mono-num`}
              value={form.crNumber}
              onChange={(e) => set('crNumber', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Unified No. (NUN)</label>
            <input
              className={`${inputCls} font-mono-num`}
              value={form.unifiedNumber}
              onChange={(e) => set('unifiedNumber', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>VAT Number</label>
            <input
              className={`${inputCls} font-mono-num`}
              value={form.vatNumber}
              onChange={(e) => set('vatNumber', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Saudi Aramco Vendor Code</label>
            <input
              className={`${inputCls} font-mono-num`}
              value={form.aramcoVendorCode}
              onChange={(e) => set('aramcoVendorCode', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Chamber Membership No.</label>
            <input
              className={`${inputCls} font-mono-num`}
              value={form.chamberNo}
              onChange={(e) => set('chamberNo', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Primary Phone</label>
            <input
              className={`${inputCls} font-mono-num`}
              dir="ltr"
              value={form.primaryPhone}
              onChange={(e) => set('primaryPhone', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Primary Email</label>
            <input
              className={inputCls}
              dir="ltr"
              value={form.primaryEmail}
              onChange={(e) => set('primaryEmail', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Website</label>
            <input
              className={inputCls}
              dir="ltr"
              value={form.website}
              onChange={(e) => set('website', e.target.value)}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Address (English)</label>
            <input
              className={inputCls}
              value={form.addressEn}
              onChange={(e) => set('addressEn', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Address (Arabic)</label>
            <input
              className={inputCls}
              dir="rtl"
              value={form.addressAr}
              onChange={(e) => set('addressAr', e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E2E7F0] rounded-lg p-6 space-y-4">
        <h3 className="text-sm font-bold text-[#1B3E7A]">Owner&apos;s Statement (One Paragraph per Line)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Owner Name (English)</label>
            <input
              className={inputCls}
              value={form.ownerNameEn}
              onChange={(e) => set('ownerNameEn', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Owner Name (Arabic)</label>
            <input
              className={inputCls}
              dir="rtl"
              value={form.ownerNameAr}
              onChange={(e) => set('ownerNameAr', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Statement Paragraphs (English)</label>
            <textarea
              rows={6}
              className={inputCls}
              value={form.ownerStatementEn.join('\n\n')}
              onChange={(e) =>
                set(
                  'ownerStatementEn',
                  e.target.value
                    .split(/\n{2,}/)
                    .map((s) => s.trim())
                    .filter(Boolean),
                )
              }
            />
          </div>
          <div>
            <label className={labelCls}>Statement Paragraphs (Arabic)</label>
            <textarea
              rows={6}
              className={inputCls}
              dir="rtl"
              value={form.ownerStatementAr.join('\n\n')}
              onChange={(e) =>
                set(
                  'ownerStatementAr',
                  e.target.value
                    .split(/\n{2,}/)
                    .map((s) => s.trim())
                    .filter(Boolean),
                )
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ServicesEditor({
  services,
  apiCall,
  onSaved,
  onError,
}: { services: ServiceItem[] } & HelperProps) {
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      onError('Please select a JPEG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onError('Image is too large. Maximum size is 5 MB.');
      return;
    }

    setUploading(true);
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
      setEditing((prev) => (prev ? { ...prev, imageUrl: res.url } : prev));
      onSaved('Image uploaded successfully. Click "Save Service" to apply.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const startNew = () =>
    setEditing({
      id: '',
      order: services.length + 1,
      code: String(services.length + 1).padStart(2, '0'),
      titleEn: '',
      titleAr: '',
      descriptionEn: '',
      descriptionAr: '',
      highlightsEn: [],
      highlightsAr: [],
      imageUrl: '/assets/smb/services-offshore.jpg',
      active: true,
    });

  const handleSave = async () => {
    if (!editing) return;
    try {
      if (editing.id) {
        await apiCall(`/api/admin/services/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
        onSaved('Service updated.');
      } else {
        await apiCall('/api/admin/services', {
          method: 'POST',
          body: JSON.stringify(editing),
        });
        onSaved('Service added.');
      }
      setEditing(null);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save service.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiCall(`/api/admin/services/${id}`, { method: 'DELETE' });
      onSaved('Service deleted.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to delete service.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-[#0B112B]">Services Management</h2>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md"
        >
          <Plus className="w-4 h-4" />
          <span>Add Service</span>
        </button>
      </div>

      {editing && (
        <div className="bg-white border border-[#1B3E7A]/40 rounded-lg p-6 space-y-4">
          <h3 className="text-base font-bold text-[#0B112B]">
            {editing.id ? 'Edit Service' : 'New Service'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Code (e.g. 01)</label>
              <input
                className={`${inputCls} font-mono-num`}
                value={editing.code}
                onChange={(e) => setEditing({ ...editing, code: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Title (English)</label>
              <input
                className={inputCls}
                value={editing.titleEn}
                onChange={(e) => setEditing({ ...editing, titleEn: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Title (Arabic)</label>
              <input
                className={inputCls}
                dir="rtl"
                value={editing.titleAr}
                onChange={(e) => setEditing({ ...editing, titleAr: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Description (English)</label>
              <textarea
                rows={3}
                className={inputCls}
                value={editing.descriptionEn}
                onChange={(e) => setEditing({ ...editing, descriptionEn: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Description (Arabic)</label>
              <textarea
                rows={3}
                className={inputCls}
                dir="rtl"
                value={editing.descriptionAr}
                onChange={(e) => setEditing({ ...editing, descriptionAr: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Highlights EN (one per line)</label>
              <textarea
                rows={3}
                className={inputCls}
                value={editing.highlightsEn.join('\n')}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    highlightsEn: e.target.value
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </div>
            <div>
              <label className={labelCls}>Highlights AR (one per line)</label>
              <textarea
                rows={3}
                className={inputCls}
                dir="rtl"
                value={editing.highlightsAr.join('\n')}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    highlightsAr: e.target.value
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div className="space-y-2.5">
              <label className={labelCls}>Service Image (Upload from Device)</label>
              <div className="flex items-center gap-3">
                <div className="w-24 h-16 rounded-md border border-[#E2E7F0] bg-[#F5F7FA] overflow-hidden shrink-0 flex items-center justify-center">
                  {editing.imageUrl ? (
                    <img
                      src={editing.imageUrl}
                      alt="Service preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[11px] text-[#4B5973]">No image</span>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label
                    className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md border transition-colors ${
                      uploading
                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-wait'
                        : 'bg-white text-[#1B3E7A] border-[#1B3E7A] hover:bg-[#1B3E7A] hover:text-white cursor-pointer'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Choose Image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      disabled={uploading}
                      onChange={handleImageFileChange}
                      className="sr-only"
                    />
                  </label>
                  <p className="text-[11px] text-[#4B5973]">
                    JPEG, PNG, WebP, or GIF (max 5 MB)
                  </p>
                </div>
              </div>
              <input
                className={`${inputCls} text-xs text-[#4B5973]`}
                dir="ltr"
                value={editing.imageUrl}
                onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                placeholder="/uploads/..."
              />
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-[#121B33] md:pt-7">
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                className="w-4 h-4 accent-[#1B3E7A]"
              />
              Visible on public website
            </label>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-sm text-[#4B5973] hover:text-[#0B112B]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#1B3E7A] hover:bg-[#0B112B] rounded-md"
            >
              Save Service
            </button>
          </div>
        </div>
      )}

      <div className="bg-white border border-[#E2E7F0] rounded-lg overflow-hidden divide-y divide-[#E2E7F0]">
        {services.map((srv) => (
          <div key={srv.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#0B112B]">
                <span className="font-mono-num text-[#8F6800] mr-2">{srv.code}.</span>
                {srv.titleEn} · {srv.titleAr}
              </p>
              <p className="text-xs text-[#4B5973] mt-0.5 truncate">
                {srv.active ? 'Published' : 'Hidden'} · {srv.descriptionEn}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditing(srv)}
                className="px-3 py-1.5 text-xs font-semibold text-[#1B3E7A] border border-[#E2E7F0] hover:border-[#1B3E7A] rounded-md"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(srv.id)}
                className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                aria-label="Delete service"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ManpowerEditor({
  categories,
  apiCall,
  onSaved,
  onError,
}: { categories: ManpowerCategory[] } & HelperProps) {
  const [selectedId, setSelectedId] = useState<string>(categories[0]?.id ?? '');
  const [newRoleEn, setNewRoleEn] = useState('');
  const [newRoleAr, setNewRoleAr] = useState('');
  const [newCatEn, setNewCatEn] = useState('');
  const [newCatAr, setNewCatAr] = useState('');

  const activeCat = categories.find((c) => c.id === selectedId) ?? categories[0];

  const addCategory = async () => {
    if (!newCatEn.trim() && !newCatAr.trim()) return;
    try {
      const created = await apiCall<ManpowerCategory>('/api/admin/manpower/categories', {
        method: 'POST',
        body: JSON.stringify({ titleEn: newCatEn, titleAr: newCatAr }),
      });
      setNewCatEn('');
      setNewCatAr('');
      setSelectedId(created.id);
      onSaved('Manpower category created.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to add category.');
    }
  };

  const addRole = async () => {
    if (!activeCat || (!newRoleEn.trim() && !newRoleAr.trim())) return;
    const nextRoles = [
      ...activeCat.roles,
      {
        id: `role-${Date.now()}`,
        nameEn: newRoleEn.trim() || newRoleAr.trim(),
        nameAr: newRoleAr.trim() || newRoleEn.trim(),
        available: true,
      },
    ];
    try {
      await apiCall(`/api/admin/manpower/categories/${activeCat.id}`, {
        method: 'PUT',
        body: JSON.stringify({ roles: nextRoles }),
      });
      setNewRoleEn('');
      setNewRoleAr('');
      onSaved('Trade role added.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to add role.');
    }
  };

  const toggleRole = async (roleId: string) => {
    if (!activeCat) return;
    const nextRoles = activeCat.roles.map((r) =>
      r.id === roleId ? { ...r, available: !r.available } : r,
    );
    try {
      await apiCall(`/api/admin/manpower/categories/${activeCat.id}`, {
        method: 'PUT',
        body: JSON.stringify({ roles: nextRoles }),
      });
      onSaved('Role availability updated.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to update role.');
    }
  };

  const removeRole = async (roleId: string) => {
    if (!activeCat) return;
    const nextRoles = activeCat.roles.filter((r) => r.id !== roleId);
    try {
      await apiCall(`/api/admin/manpower/categories/${activeCat.id}`, {
        method: 'PUT',
        body: JSON.stringify({ roles: nextRoles }),
      });
      onSaved('Trade role removed.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to remove role.');
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-[#0B112B]">Manpower Categories &amp; Trades</h2>

      {/* Add Category Bar */}
      <div className="bg-white border border-[#E2E7F0] rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-5">
          <label className={labelCls}>New Category (English)</label>
          <input
            className={inputCls}
            value={newCatEn}
            onChange={(e) => setNewCatEn(e.target.value)}
            placeholder="e.g. Insulation & Coating"
          />
        </div>
        <div className="md:col-span-5">
          <label className={labelCls}>New Category (Arabic)</label>
          <input
            className={inputCls}
            dir="rtl"
            value={newCatAr}
            onChange={(e) => setNewCatAr(e.target.value)}
            placeholder="مثال: العزل والطلاء الصناعي"
          />
        </div>
        <button
          type="button"
          onClick={addCategory}
          className="md:col-span-2 py-2 px-3 text-sm font-semibold text-white bg-[#1B3E7A] hover:bg-[#0B112B] rounded-md"
        >
          Add Group
        </button>
      </div>

      {/* Category Switcher */}
      <div className="flex flex-wrap gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedId(cat.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              activeCat?.id === cat.id
                ? 'bg-[#0B112B] text-white'
                : 'bg-white border border-[#E2E7F0] text-[#4B5973] hover:text-[#0B112B]'
            }`}
          >
            {cat.titleEn} ({cat.roles.length})
          </button>
        ))}
      </div>

      {activeCat && (
        <div className="bg-white border border-[#E2E7F0] rounded-lg overflow-hidden">
          <div className="p-4 border-b border-[#E2E7F0] bg-[#F5F7FA] grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-5">
              <label className={labelCls}>Add Trade in {activeCat.titleEn} (EN)</label>
              <input
                className={inputCls}
                value={newRoleEn}
                onChange={(e) => setNewRoleEn(e.target.value)}
                placeholder="e.g. NDT Technician"
              />
            </div>
            <div className="md:col-span-5">
              <label className={labelCls}>Arabic Trade Name (AR)</label>
              <input
                className={inputCls}
                dir="rtl"
                value={newRoleAr}
                onChange={(e) => setNewRoleAr(e.target.value)}
                placeholder="فني اختبارات غير إتلافية"
              />
            </div>
            <button
              type="button"
              onClick={addRole}
              className="md:col-span-2 py-2 px-3 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md"
            >
              Add Trade
            </button>
          </div>

          <ul className="divide-y divide-[#E2E7F0]">
            {activeCat.roles.map((role) => (
              <li key={role.id} className="px-4 py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#0B112B]">{role.nameEn}</p>
                  <p className="text-xs text-[#4B5973]">{role.nameAr}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleRole(role.id)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded border ${
                      role.available
                        ? 'text-green-800 border-green-200 bg-green-50'
                        : 'text-amber-800 border-amber-200 bg-amber-50'
                    }`}
                  >
                    {role.available ? 'Ready' : 'On Request'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRole(role.id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                    aria-label="Remove role"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function CertificationsEditor({
  certifications,
  apiCall,
  onSaved,
  onError,
}: { certifications: CertificationItem[] } & HelperProps) {
  const [editing, setEditing] = useState<CertificationItem | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      onError('Please select a JPEG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onError('Image is too large. Maximum size is 5 MB.');
      return;
    }

    setUploading(true);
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
      setEditing((prev) => (prev ? { ...prev, imageUrl: res.url } : prev));
      onSaved('Document image uploaded successfully. Click "Save Document" to apply.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const startNew = () =>
    setEditing({
      id: '',
      order: certifications.length + 1,
      titleEn: '',
      titleAr: '',
      issuerEn: '',
      issuerAr: '',
      certificateNumber: '',
      issueDate: '',
      expiryDate: '',
      scopeEn: '',
      scopeAr: '',
      imageUrl: '/assets/smb/cert-iso-9001.jpg',
      category: 'iso',
    });

  const handleSave = async () => {
    if (!editing) return;
    try {
      if (editing.id) {
        await apiCall(`/api/admin/certifications/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
        onSaved('Document updated.');
      } else {
        await apiCall('/api/admin/certifications', {
          method: 'POST',
          body: JSON.stringify(editing),
        });
        onSaved('Document added.');
      }
      setEditing(null);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save document.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiCall(`/api/admin/certifications/${id}`, { method: 'DELETE' });
      onSaved('Document deleted.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to delete document.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-[#0B112B]">Official Documentation &amp; ISO</h2>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md"
        >
          <Plus className="w-4 h-4" />
          <span>Add Document</span>
        </button>
      </div>

      {editing && (
        <div className="bg-white border border-[#1B3E7A]/40 rounded-lg p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Title (English)</label>
              <input
                className={inputCls}
                value={editing.titleEn}
                onChange={(e) => setEditing({ ...editing, titleEn: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Title (Arabic)</label>
              <input
                className={inputCls}
                dir="rtl"
                value={editing.titleAr}
                onChange={(e) => setEditing({ ...editing, titleAr: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Certificate Number</label>
              <input
                className={`${inputCls} font-mono-num`}
                value={editing.certificateNumber}
                onChange={(e) => setEditing({ ...editing, certificateNumber: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <select
                className={inputCls}
                value={editing.category}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    category: e.target.value as CertificationItem['category'],
                  })
                }
              >
                <option value="aramco">Saudi Aramco</option>
                <option value="iso">ISO Certificate</option>
                <option value="government">Government / CR</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Issue Date</label>
              <input
                className={inputCls}
                value={editing.issueDate}
                onChange={(e) => setEditing({ ...editing, issueDate: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Expiry / Validity</label>
              <input
                className={inputCls}
                value={editing.expiryDate}
                onChange={(e) => setEditing({ ...editing, expiryDate: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Scope (English)</label>
              <input
                className={inputCls}
                value={editing.scopeEn}
                onChange={(e) => setEditing({ ...editing, scopeEn: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Scope (Arabic)</label>
              <input
                className={inputCls}
                dir="rtl"
                value={editing.scopeAr}
                onChange={(e) => setEditing({ ...editing, scopeAr: e.target.value })}
              />
            </div>
            <div className="md:col-span-2 space-y-2.5">
              <label className={labelCls}>Document Image (Upload from Device)</label>
              <div className="flex items-center gap-3">
                <div className="w-24 h-16 rounded-md border border-[#E2E7F0] bg-[#F5F7FA] overflow-hidden shrink-0 flex items-center justify-center">
                  {editing.imageUrl ? (
                    <img
                      src={editing.imageUrl}
                      alt="Document preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[11px] text-[#4B5973]">No image</span>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label
                    className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md border transition-colors ${
                      uploading
                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-wait'
                        : 'bg-white text-[#1B3E7A] border-[#1B3E7A] hover:bg-[#1B3E7A] hover:text-white cursor-pointer'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Choose Image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      disabled={uploading}
                      onChange={handleImageFileChange}
                      className="sr-only"
                    />
                  </label>
                  <p className="text-[11px] text-[#4B5973]">
                    JPEG, PNG, WebP, or GIF (max 5 MB)
                  </p>
                </div>
              </div>
              <input
                className={`${inputCls} text-xs text-[#4B5973]`}
                dir="ltr"
                value={editing.imageUrl}
                onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                placeholder="/uploads/..."
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-sm text-[#4B5973]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#1B3E7A] hover:bg-[#0B112B] rounded-md"
            >
              Save Document
            </button>
          </div>
        </div>
      )}

      <div className="bg-white border border-[#E2E7F0] rounded-lg divide-y divide-[#E2E7F0]">
        {certifications.map((cert) => (
          <div key={cert.id} className="p-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#0B112B]">{cert.titleEn}</p>
              <p className="text-xs text-[#4B5973] font-mono-num">
                {cert.certificateNumber} · {cert.issueDate} — {cert.expiryDate}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditing(cert)}
                className="px-3 py-1.5 text-xs font-semibold text-[#1B3E7A] border border-[#E2E7F0] rounded-md"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(cert.id)}
                className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                aria-label="Delete document"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TeamEditor({
  team,
  apiCall,
  onSaved,
  onError,
}: { team: TeamMember[] } & HelperProps) {
  const [editing, setEditing] = useState<TeamMember | null>(null);

  const startNew = () =>
    setEditing({
      id: '',
      order: team.length + 1,
      name: '',
      roleEn: '',
      roleAr: '',
      phone: '',
      email: '',
    });

  const handleSave = async () => {
    if (!editing) return;
    try {
      if (editing.id) {
        await apiCall(`/api/admin/team/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
        onSaved('Contact updated.');
      } else {
        await apiCall('/api/admin/team', {
          method: 'POST',
          body: JSON.stringify(editing),
        });
        onSaved('Contact added.');
      }
      setEditing(null);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save contact.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiCall(`/api/admin/team/${id}`, { method: 'DELETE' });
      onSaved('Contact removed.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to delete contact.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-[#0B112B]">Key Contact Persons</h2>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md"
        >
          <Plus className="w-4 h-4" />
          <span>Add Contact</span>
        </button>
      </div>

      {editing && (
        <div className="bg-white border border-[#1B3E7A]/40 rounded-lg p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Full Name</label>
              <input
                className={inputCls}
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input
                className={`${inputCls} font-mono-num`}
                dir="ltr"
                value={editing.phone}
                onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Role (English)</label>
              <input
                className={inputCls}
                value={editing.roleEn}
                onChange={(e) => setEditing({ ...editing, roleEn: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Role (Arabic)</label>
              <input
                className={inputCls}
                dir="rtl"
                value={editing.roleAr}
                onChange={(e) => setEditing({ ...editing, roleAr: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>Email</label>
              <input
                className={inputCls}
                dir="ltr"
                value={editing.email}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-sm text-[#4B5973]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#1B3E7A] hover:bg-[#0B112B] rounded-md"
            >
              Save Contact
            </button>
          </div>
        </div>
      )}

      <div className="bg-white border border-[#E2E7F0] rounded-lg divide-y divide-[#E2E7F0]">
        {team.map((m) => (
          <div key={m.id} className="p-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#0B112B]">{m.name}</p>
              <p className="text-xs text-[#4B5973]">
                {m.roleEn} · {m.phone} · {m.email}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditing(m)}
                className="px-3 py-1.5 text-xs font-semibold text-[#1B3E7A] border border-[#E2E7F0] rounded-md"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(m.id)}
                className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                aria-label="Delete contact"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SectionsEditor({
  initial,
  apiCall,
  onSaved,
  onError,
}: { initial: ContentSections } & HelperProps) {
  const [form, setForm] = useState<ContentSections>(initial);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await apiCall('/api/admin/sections', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      onSaved('Content sections updated.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save content sections.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-[#0B112B]">Corporate Page Content (EN &amp; AR)</h2>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] disabled:opacity-60 rounded-md"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Content'}</span>
        </button>
      </div>

      <div className="bg-white border border-[#E2E7F0] rounded-lg p-6 space-y-5">
        <h3 className="text-sm font-bold text-[#1B3E7A]">About, Vision &amp; Mission</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Vision (English)</label>
            <textarea
              rows={3}
              className={inputCls}
              value={form.visionEn}
              onChange={(e) => setForm({ ...form, visionEn: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Vision (Arabic)</label>
            <textarea
              rows={3}
              className={inputCls}
              dir="rtl"
              value={form.visionAr}
              onChange={(e) => setForm({ ...form, visionAr: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Mission (English)</label>
            <textarea
              rows={3}
              className={inputCls}
              value={form.missionEn}
              onChange={(e) => setForm({ ...form, missionEn: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Mission (Arabic)</label>
            <textarea
              rows={3}
              className={inputCls}
              dir="rtl"
              value={form.missionAr}
              onChange={(e) => setForm({ ...form, missionAr: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>HSE Commitment (English)</label>
            <textarea
              rows={3}
              className={inputCls}
              value={form.hseBodyEn}
              onChange={(e) => setForm({ ...form, hseBodyEn: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>HSE Commitment (Arabic)</label>
            <textarea
              rows={3}
              className={inputCls}
              dir="rtl"
              value={form.hseBodyAr}
              onChange={(e) => setForm({ ...form, hseBodyAr: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Conclusion (English)</label>
            <textarea
              rows={3}
              className={inputCls}
              value={form.conclusionEn}
              onChange={(e) => setForm({ ...form, conclusionEn: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Conclusion (Arabic)</label>
            <textarea
              rows={3}
              className={inputCls}
              dir="rtl"
              value={form.conclusionAr}
              onChange={(e) => setForm({ ...form, conclusionAr: e.target.value })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
