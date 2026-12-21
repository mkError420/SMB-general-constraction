import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Plus, Save, Trash2, Upload } from 'lucide-react';
import type { ClientItem, ContentSections } from '../../types/smb';

interface Props {
  clients: ClientItem[];
  sections: ContentSections;
  apiCall: <T = unknown>(url: string, init?: RequestInit) => Promise<T>;
  onSaved: (msg: string) => void;
  onError: (msg: string) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]';
const labelCls = 'block text-xs font-semibold text-[#121B33] mb-1';

export function ClientsEditor({ clients, sections, apiCall, onSaved, onError }: Props) {
  const [editing, setEditing] = useState<ClientItem | null>(null);
  const [uploading, setUploading] = useState(false);

  // Page Banner fields
  const [eyebrowEn, setEyebrowEn] = useState(sections.clientsBannerEyebrowEn ?? 'Trusted Partners');
  const [eyebrowAr, setEyebrowAr] = useState(sections.clientsBannerEyebrowAr ?? 'شركاء النجاح');
  const [titleEn, setTitleEn] = useState(sections.clientsBannerTitleEn ?? 'Our Clients');
  const [titleAr, setTitleAr] = useState(sections.clientsBannerTitleAr ?? 'عملاؤنا');
  const [subtitleEn, setSubtitleEn] = useState(
    sections.clientsBannerSubtitleEn ??
      'We are proud to support leading industrial, energy, and contracting organizations across the Kingdom of Saudi Arabia.',
  );
  const [subtitleAr, setSubtitleAr] = useState(
    sections.clientsBannerSubtitleAr ??
      'نفخر بثقة كبرى الشركات الصناعية ومشاريع الطاقة والمقاولات في المملكة العربية السعودية.',
  );
  const [savingBanner, setSavingBanner] = useState(false);

  const startNew = () =>
    setEditing({
      id: '',
      order: clients.length + 1,
      nameEn: '',
      nameAr: '',
      sectorEn: '',
      sectorAr: '',
      descriptionEn: '',
      descriptionAr: '',
      logoUrl: '',
      websiteUrl: '',
      active: true,
    });

  const handleSaveBanner = async (e: FormEvent) => {
    e.preventDefault();
    setSavingBanner(true);
    try {
      await apiCall('/api/admin/sections', {
        method: 'PUT',
        body: JSON.stringify({
          ...sections,
          clientsBannerEyebrowEn: eyebrowEn.trim(),
          clientsBannerEyebrowAr: eyebrowAr.trim(),
          clientsBannerTitleEn: titleEn.trim(),
          clientsBannerTitleAr: titleAr.trim(),
          clientsBannerSubtitleEn: subtitleEn.trim(),
          clientsBannerSubtitleAr: subtitleAr.trim(),
        }),
      });
      onSaved('Our Clients page heading saved.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save page heading.');
    } finally {
      setSavingBanner(false);
    }
  };

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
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
      setEditing((prev) => (prev ? { ...prev, logoUrl: res.url } : prev));
      onSaved('Client logo uploaded. Click "Save Client" to apply.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to upload logo.');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveClient = async () => {
    if (!editing) return;
    if (!editing.nameEn.trim() && !editing.nameAr.trim()) {
      onError('Client name is required.');
      return;
    }
    try {
      if (editing.id) {
        await apiCall(`/api/admin/clients/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
        onSaved('Client updated.');
      } else {
        await apiCall('/api/admin/clients', {
          method: 'POST',
          body: JSON.stringify(editing),
        });
        onSaved('Client added.');
      }
      setEditing(null);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save client.');
    }
  };

  const handleDeleteClient = async (id: string) => {
    try {
      await apiCall(`/api/admin/clients/${id}`, { method: 'DELETE' });
      onSaved('Client deleted.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to delete client.');
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0B112B]">Our Clients Management</h2>
          <p className="text-xs text-[#4B5973] mt-1">
            Add, edit, or hide client logos and details displayed on the Our Clients page.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#0B112B] bg-[#EAB308] hover:bg-[#D49F06] rounded-md shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Client</span>
        </button>
      </div>

      {/* Add / Edit Client Form */}
      {editing && (
        <div className="bg-white border border-[#1B3E7A]/40 rounded-lg p-6 space-y-4">
          <h3 className="text-base font-bold text-[#0B112B]">
            {editing.id ? 'Edit Client' : 'New Client'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Sort Order</label>
              <input
                type="number"
                className={`${inputCls} font-mono-num`}
                value={editing.order}
                onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) || 1 })}
              />
            </div>
            <div>
              <label className={labelCls}>Client Name (English)</label>
              <input
                className={inputCls}
                value={editing.nameEn}
                onChange={(e) => setEditing({ ...editing, nameEn: e.target.value })}
                placeholder="e.g. Saudi Aramco"
              />
            </div>
            <div>
              <label className={labelCls}>Client Name (Arabic)</label>
              <input
                className={inputCls}
                dir="rtl"
                value={editing.nameAr}
                onChange={(e) => setEditing({ ...editing, nameAr: e.target.value })}
                placeholder="مثال: أرامكو السعودية"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Sector / Industry (English)</label>
              <input
                className={inputCls}
                value={editing.sectorEn}
                onChange={(e) => setEditing({ ...editing, sectorEn: e.target.value })}
                placeholder="e.g. Oil & Gas"
              />
            </div>
            <div>
              <label className={labelCls}>Sector / Industry (Arabic)</label>
              <input
                className={inputCls}
                dir="rtl"
                value={editing.sectorAr}
                onChange={(e) => setEditing({ ...editing, sectorAr: e.target.value })}
                placeholder="مثال: النفط والغاز"
              />
            </div>
            <div>
              <label className={labelCls}>Short Description (English — optional)</label>
              <textarea
                rows={2}
                className={inputCls}
                value={editing.descriptionEn}
                onChange={(e) => setEditing({ ...editing, descriptionEn: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Short Description (Arabic — optional)</label>
              <textarea
                rows={2}
                dir="rtl"
                className={inputCls}
                value={editing.descriptionAr}
                onChange={(e) => setEditing({ ...editing, descriptionAr: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div className="space-y-2.5">
              <label className={labelCls}>Client Logo (Upload from Device)</label>
              <div className="flex items-center gap-3">
                <div className="w-24 h-16 rounded-md border border-[#E2E7F0] bg-[#F5F7FA] overflow-hidden shrink-0 flex items-center justify-center p-1.5">
                  {editing.logoUrl ? (
                    <img
                      src={editing.logoUrl}
                      alt="Logo preview"
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <span className="text-[11px] text-[#4B5973]">No logo</span>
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
                    <span>{uploading ? 'Uploading...' : 'Choose Logo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      disabled={uploading}
                      onChange={handleLogoUpload}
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
                value={editing.logoUrl}
                onChange={(e) => setEditing({ ...editing, logoUrl: e.target.value })}
                placeholder="/uploads/..."
              />
            </div>

            <div className="space-y-4">
              <div>
                <label className={labelCls}>Website URL (optional)</label>
                <input
                  className={inputCls}
                  dir="ltr"
                  value={editing.websiteUrl}
                  onChange={(e) => setEditing({ ...editing, websiteUrl: e.target.value })}
                  placeholder="https://..."
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-medium text-[#121B33]">
                <input
                  type="checkbox"
                  checked={editing.active}
                  onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                  className="w-4 h-4 accent-[#1B3E7A]"
                />
                Visible on public website
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-sm text-[#4B5973] hover:text-[#0B112B]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveClient}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#1B3E7A] hover:bg-[#0B112B] rounded-md"
            >
              Save Client
            </button>
          </div>
        </div>
      )}

      {/* Clients List */}
      <div className="bg-white border border-[#E2E7F0] rounded-lg overflow-hidden divide-y divide-[#E2E7F0]">
        {clients.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#4B5973]">
            No clients added yet. Click &ldquo;Add Client&rdquo; to add your first client.
          </div>
        ) : (
          clients.map((cl) => (
            <div
              key={cl.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-16 h-12 rounded border border-[#E2E7F0] bg-[#F5F7FA] flex items-center justify-center p-1 shrink-0 overflow-hidden">
                  {cl.logoUrl ? (
                    <img
                      src={cl.logoUrl}
                      alt={cl.nameEn}
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <span className="text-[10px] text-[#4B5973]">No logo</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0B112B] truncate">
                    {cl.nameEn} · {cl.nameAr}
                  </p>
                  <p className="text-xs text-[#4B5973] mt-0.5 truncate">
                    {cl.active ? 'Published' : 'Hidden'}
                    {cl.sectorEn ? ` · ${cl.sectorEn}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditing(cl)}
                  className="px-3 py-1.5 text-xs font-semibold text-[#1B3E7A] border border-[#E2E7F0] hover:border-[#1B3E7A] rounded-md"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteClient(cl.id)}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                  aria-label="Delete client"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Page Banner Settings */}
      <form
        onSubmit={handleSaveBanner}
        className="bg-white border border-[#E2E7F0] rounded-lg p-5 space-y-4"
      >
        <h3 className="text-sm font-bold text-[#1B3E7A]">Our Clients Page Header</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Eyebrow Label (English)</label>
            <input
              className={inputCls}
              value={eyebrowEn}
              onChange={(e) => setEyebrowEn(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Eyebrow Label (Arabic)</label>
            <input
              className={inputCls}
              dir="rtl"
              value={eyebrowAr}
              onChange={(e) => setEyebrowAr(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Page Title (English)</label>
            <input
              className={inputCls}
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Page Title (Arabic)</label>
            <input
              className={inputCls}
              dir="rtl"
              value={titleAr}
              onChange={(e) => setTitleAr(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Subtitle (English)</label>
            <textarea
              rows={2}
              className={inputCls}
              value={subtitleEn}
              onChange={(e) => setSubtitleEn(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Subtitle (Arabic)</label>
            <textarea
              rows={2}
              dir="rtl"
              className={inputCls}
              value={subtitleAr}
              onChange={(e) => setSubtitleAr(e.target.value)}
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={savingBanner}
          className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#1B3E7A] hover:bg-[#0B112B] disabled:opacity-60 rounded-md"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{savingBanner ? 'Saving...' : 'Save Page Header'}</span>
        </button>
      </form>
    </div>
  );
}
