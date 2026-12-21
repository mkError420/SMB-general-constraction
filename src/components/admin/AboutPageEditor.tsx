import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Save, Upload, Users } from 'lucide-react';
import type { ContentSections, SiteSettings } from '../../types/smb';

interface Props {
  settings: SiteSettings;
  sections: ContentSections;
  teamCount: number;
  onOpenTeamTab: () => void;
  apiCall: <T = unknown>(url: string, init?: RequestInit) => Promise<T>;
  onSaved: (msg: string) => Promise<void>;
  onError: (msg: string) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]';
const labelCls = 'block text-xs font-semibold text-[#121B33] mb-1';

export function AboutPageEditor({
  settings,
  sections,
  teamCount,
  onOpenTeamTab,
  apiCall,
  onSaved,
  onError,
}: Props) {
  const [bannerEyebrowEn, setBannerEyebrowEn] = useState(
    sections.aboutBannerEyebrowEn ?? 'Company Profile',
  );
  const [bannerEyebrowAr, setBannerEyebrowAr] = useState(
    sections.aboutBannerEyebrowAr ?? 'عن المؤسسة',
  );
  const [bannerTitleEn, setBannerTitleEn] = useState(
    sections.aboutBannerTitleEn ??
      'Two Decades of Dependable Contracting & Workforce Delivery',
  );
  const [bannerTitleAr, setBannerTitleAr] = useState(
    sections.aboutBannerTitleAr ??
      'أكثر من عقدين من الخبرة في المقاولات وتوريد القوى العاملة',
  );
  const [bannerImageUrl, setBannerImageUrl] = useState(
    sections.aboutBannerImageUrl ?? '/assets/smb/about-pumpjack.jpg',
  );

  const [aboutEn, setAboutEn] = useState((sections.aboutEn ?? []).join('\n\n'));
  const [aboutAr, setAboutAr] = useState((sections.aboutAr ?? []).join('\n\n'));
  const [whyEn, setWhyEn] = useState((sections.whyChooseUsEn ?? []).join('\n'));
  const [whyAr, setWhyAr] = useState((sections.whyChooseUsAr ?? []).join('\n'));
  const [visionEn, setVisionEn] = useState(sections.visionEn ?? '');
  const [visionAr, setVisionAr] = useState(sections.visionAr ?? '');
  const [missionEn, setMissionEn] = useState(sections.missionEn ?? '');
  const [missionAr, setMissionAr] = useState(sections.missionAr ?? '');

  const [ownerNameEn, setOwnerNameEn] = useState(settings.ownerNameEn ?? '');
  const [ownerNameAr, setOwnerNameAr] = useState(settings.ownerNameAr ?? '');
  const [ownerTitleEn, setOwnerTitleEn] = useState(settings.ownerTitleEn ?? '');
  const [ownerTitleAr, setOwnerTitleAr] = useState(settings.ownerTitleAr ?? '');
  const [ownerStatementEn, setOwnerStatementEn] = useState(
    (settings.ownerStatementEn ?? []).join('\n\n'),
  );
  const [ownerStatementAr, setOwnerStatementAr] = useState(
    (settings.ownerStatementAr ?? []).join('\n\n'),
  );

  const [showTeam, setShowTeam] = useState(sections.aboutShowTeam !== false);
  const [teamTitleEn, setTeamTitleEn] = useState(
    sections.aboutTeamTitleEn ?? 'Our Team',
  );
  const [teamTitleAr, setTeamTitleAr] = useState(
    sections.aboutTeamTitleAr ?? 'فريق العمل',
  );
  const [teamSubtitleEn, setTeamSubtitleEn] = useState(
    sections.aboutTeamSubtitleEn ??
      'Dedicated leadership and coordination professionals supporting your projects across Saudi Arabia.',
  );
  const [teamSubtitleAr, setTeamSubtitleAr] = useState(
    sections.aboutTeamSubtitleAr ??
      'كوادر إدارية وتشغيلية متخصصة لخدمة مشاريعكم بكفاءة عالية.',
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleBannerUpload = async (e: ChangeEvent<HTMLInputElement>) => {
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
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file.'));
        reader.readAsDataURL(file);
      });
      const res = await apiCall<{ url: string }>('/api/admin/upload-image', {
        method: 'POST',
        body: JSON.stringify({ dataUrl, filename: file.name }),
      });
      setBannerImageUrl(res.url);
      await onSaved('Banner image uploaded. Click "Save About Page" to apply.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to upload banner image.');
    } finally {
      setUploading(false);
    }
  };

  const splitParagraphs = (text: string) =>
    text
      .split(/\n{2,}/)
      .map((s) => s.trim())
      .filter(Boolean);

  const splitLines = (text: string) =>
    text
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await Promise.all([
        apiCall('/api/admin/sections', {
          method: 'PUT',
          body: JSON.stringify({
            ...sections,
            aboutBannerEyebrowEn: bannerEyebrowEn.trim(),
            aboutBannerEyebrowAr: bannerEyebrowAr.trim(),
            aboutBannerTitleEn: bannerTitleEn.trim(),
            aboutBannerTitleAr: bannerTitleAr.trim(),
            aboutBannerImageUrl: bannerImageUrl.trim(),
            aboutEn: splitParagraphs(aboutEn),
            aboutAr: splitParagraphs(aboutAr),
            whyChooseUsEn: splitLines(whyEn),
            whyChooseUsAr: splitLines(whyAr),
            visionEn: visionEn.trim(),
            visionAr: visionAr.trim(),
            missionEn: missionEn.trim(),
            missionAr: missionAr.trim(),
            aboutShowTeam: showTeam,
            aboutTeamTitleEn: teamTitleEn.trim(),
            aboutTeamTitleAr: teamTitleAr.trim(),
            aboutTeamSubtitleEn: teamSubtitleEn.trim(),
            aboutTeamSubtitleAr: teamSubtitleAr.trim(),
          }),
        }),
        apiCall('/api/admin/settings', {
          method: 'PUT',
          body: JSON.stringify({
            ...settings,
            ownerNameEn: ownerNameEn.trim(),
            ownerNameAr: ownerNameAr.trim(),
            ownerTitleEn: ownerTitleEn.trim(),
            ownerTitleAr: ownerTitleAr.trim(),
            ownerStatementEn: splitParagraphs(ownerStatementEn),
            ownerStatementAr: splitParagraphs(ownerStatementAr),
          }),
        }),
      ]);
      await onSaved('About page content saved successfully.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save About page.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-5xl">
      <div>
        <h2 className="text-xl font-bold text-[#0B112B]">About Page Management</h2>
        <p className="text-xs text-[#4B5973] mt-1">
          Manage every section on the About page including banner, story, vision &amp; mission,
          owner&rsquo;s statement, and Our Team.
        </p>
      </div>

      {/* 1. Banner */}
      <div className="bg-white border border-[#E2E7F0] rounded-lg p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#1B3E7A]">Page Banner</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Eyebrow Label (English)</label>
            <input
              className={inputCls}
              value={bannerEyebrowEn}
              onChange={(e) => setBannerEyebrowEn(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Eyebrow Label (Arabic)</label>
            <input
              className={inputCls}
              dir="rtl"
              value={bannerEyebrowAr}
              onChange={(e) => setBannerEyebrowAr(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Banner Title (English)</label>
            <input
              className={inputCls}
              value={bannerTitleEn}
              onChange={(e) => setBannerTitleEn(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Banner Title (Arabic)</label>
            <input
              className={inputCls}
              dir="rtl"
              value={bannerTitleAr}
              onChange={(e) => setBannerTitleAr(e.target.value)}
            />
          </div>
          <div className="md:col-span-2 space-y-2.5">
            <label className={labelCls}>Banner Background Image (Upload from Device)</label>
            <div className="flex items-center gap-3">
              <div className="w-28 h-16 rounded-md border border-[#E2E7F0] bg-[#0B112B] overflow-hidden shrink-0">
                {bannerImageUrl && (
                  <img
                    src={bannerImageUrl}
                    alt="Banner preview"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="space-y-1">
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
                    onChange={handleBannerUpload}
                    className="sr-only"
                  />
                </label>
                <p className="text-[11px] text-[#4B5973]">JPEG, PNG, WebP, or GIF (max 5 MB)</p>
              </div>
            </div>
            <input
              className={`${inputCls} text-xs text-[#4B5973]`}
              dir="ltr"
              value={bannerImageUrl}
              onChange={(e) => setBannerImageUrl(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* 2. Who We Are & Why Choose Us */}
      <div className="bg-white border border-[#E2E7F0] rounded-lg p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#1B3E7A]">Who We Are &amp; Why Choose SMB</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Who We Are (EN — blank line between paragraphs)</label>
            <textarea
              rows={5}
              className={inputCls}
              value={aboutEn}
              onChange={(e) => setAboutEn(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Who We Are (AR — blank line between paragraphs)</label>
            <textarea
              rows={5}
              dir="rtl"
              className={inputCls}
              value={aboutAr}
              onChange={(e) => setAboutAr(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Why Choose SMB (EN — one item per line)</label>
            <textarea
              rows={4}
              className={inputCls}
              value={whyEn}
              onChange={(e) => setWhyEn(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Why Choose SMB (AR — one item per line)</label>
            <textarea
              rows={4}
              dir="rtl"
              className={inputCls}
              value={whyAr}
              onChange={(e) => setWhyAr(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* 3. Vision & Mission */}
      <div className="bg-white border border-[#E2E7F0] rounded-lg p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#1B3E7A]">Vision &amp; Mission</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Vision (English)</label>
            <textarea
              rows={3}
              className={inputCls}
              value={visionEn}
              onChange={(e) => setVisionEn(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Vision (Arabic)</label>
            <textarea
              rows={3}
              dir="rtl"
              className={inputCls}
              value={visionAr}
              onChange={(e) => setVisionAr(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Mission (English)</label>
            <textarea
              rows={3}
              className={inputCls}
              value={missionEn}
              onChange={(e) => setMissionEn(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Mission (Arabic)</label>
            <textarea
              rows={3}
              dir="rtl"
              className={inputCls}
              value={missionAr}
              onChange={(e) => setMissionAr(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* 4. Owner's Statement */}
      <div className="bg-white border border-[#E2E7F0] rounded-lg p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#1B3E7A]">Owner&rsquo;s Statement</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Owner Name (English)</label>
            <input
              className={inputCls}
              value={ownerNameEn}
              onChange={(e) => setOwnerNameEn(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Owner Name (Arabic)</label>
            <input
              className={inputCls}
              dir="rtl"
              value={ownerNameAr}
              onChange={(e) => setOwnerNameAr(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Owner Title (English)</label>
            <input
              className={inputCls}
              value={ownerTitleEn}
              onChange={(e) => setOwnerTitleEn(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Owner Title (Arabic)</label>
            <input
              className={inputCls}
              dir="rtl"
              value={ownerTitleAr}
              onChange={(e) => setOwnerTitleAr(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Statement (EN — blank line between paragraphs)</label>
            <textarea
              rows={5}
              className={inputCls}
              value={ownerStatementEn}
              onChange={(e) => setOwnerStatementEn(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Statement (AR — blank line between paragraphs)</label>
            <textarea
              rows={5}
              dir="rtl"
              className={inputCls}
              value={ownerStatementAr}
              onChange={(e) => setOwnerStatementAr(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* 5. Our Team Section */}
      <div className="bg-white border border-[#E2E7F0] rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#1B3E7A]">Our Team Section</h3>
            <p className="text-xs text-[#4B5973] mt-0.5">
              Currently showing {teamCount} team member{teamCount === 1 ? '' : 's'} from Key
              Contacts.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#121B33] cursor-pointer">
              <input
                type="checkbox"
                checked={showTeam}
                onChange={(e) => setShowTeam(e.target.checked)}
                className="w-4 h-4 accent-[#1B3E7A]"
              />
              Show on About page
            </label>
            <button
              type="button"
              onClick={onOpenTeamTab}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1B3E7A] border border-[#1B3E7A] hover:bg-[#1B3E7A] hover:text-white rounded-md transition-colors"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Manage Team Members</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Section Title (English)</label>
            <input
              className={inputCls}
              value={teamTitleEn}
              onChange={(e) => setTeamTitleEn(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Section Title (Arabic)</label>
            <input
              className={inputCls}
              dir="rtl"
              value={teamTitleAr}
              onChange={(e) => setTeamTitleAr(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Section Subtitle (English)</label>
            <input
              className={inputCls}
              value={teamSubtitleEn}
              onChange={(e) => setTeamSubtitleEn(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Section Subtitle (Arabic)</label>
            <input
              className={inputCls}
              dir="rtl"
              value={teamSubtitleAr}
              onChange={(e) => setTeamSubtitleAr(e.target.value)}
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
        <span>{saving ? 'Saving...' : 'Save About Page'}</span>
      </button>
    </form>
  );
}
