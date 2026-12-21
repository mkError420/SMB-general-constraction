import { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  FileCheck2,
  Inbox,
  LayoutDashboard,
  LogOut,
  RotateCcw,
  Settings,
  Shield,
  Trash2,
  Users,
  Wrench,
  FileText,
  ExternalLink,
  Clock,
  UserCog,
  Building2,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { AdminAuthGate } from '../components/admin/AdminAuthGate';
import { ComingSoonEditor } from '../components/admin/ComingSoonEditor';
import { RolesManager } from '../components/admin/RolesManager';
import { AboutPageEditor } from '../components/admin/AboutPageEditor';
import {
  CertificationsEditor,
  ManpowerEditor,
  SectionsEditor,
  ServicesEditor,
  SettingsEditor,
  TeamEditor,
} from '../components/admin/AdminEditors';
import type { InquiryItem, InquiryStatus } from '../types/smb';

type AdminTab =
  | 'overview'
  | 'inquiries'
  | 'comingSoon'
  | 'settings'
  | 'about'
  | 'services'
  | 'manpower'
  | 'certifications'
  | 'team'
  | 'sections'
  | 'roles'
  | 'security';

const STATUS_LABELS: Record<InquiryStatus, string> = {
  new: 'New',
  in_progress: 'In Progress',
  responded: 'Responded',
  closed: 'Closed',
};

export function AdminPage() {
  const {
    siteData,
    refreshSiteData,
    adminToken,
    setAdminToken,
    adminAuth,
    refreshAdminStatus,
    navigate,
  } = useSite();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [inqFilter, setInqFilter] = useState<'all' | InquiryStatus>('all');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    refreshAdminStatus();
  }, [refreshAdminStatus]);

  const showToast = useCallback((type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4000);
  }, []);

  const apiCall = useCallback(
    async <T = unknown,>(url: string, init?: RequestInit): Promise<T> => {
      const res = await fetch(url, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
          ...(init?.headers ?? {}),
        },
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setAdminToken(null);
        await refreshAdminStatus(null);
        throw new Error('Session expired. Please sign in again.');
      }
      if (!res.ok) {
        throw new Error(data.error || 'Request failed.');
      }
      return data as T;
    },
    [adminToken, refreshAdminStatus, setAdminToken],
  );

  const loadInquiries = useCallback(async () => {
    if (!adminToken) return;
    try {
      const rows = await apiCall<InquiryItem[]>('/api/admin/inquiries');
      setInquiries(rows);
    } catch {
      // Handled by auth check
    }
  }, [adminToken, apiCall]);

  useEffect(() => {
    if (adminAuth.authenticated && adminToken) {
      loadInquiries();
    }
  }, [adminAuth.authenticated, adminToken, loadInquiries]);

  const handleSaved = useCallback(
    async (msg: string) => {
      await refreshSiteData();
      showToast('ok', msg);
    },
    [refreshSiteData, showToast],
  );

  const handleError = useCallback(
    (msg: string) => showToast('err', msg),
    [showToast],
  );

  const handleLogout = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => undefined);
    }
    setAdminToken(null);
    await refreshAdminStatus(null);
  };

  const updateInquiry = async (id: string, patch: { status?: InquiryStatus; adminNote?: string }) => {
    try {
      const updated = await apiCall<InquiryItem>(`/api/admin/inquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setInquiries((prev) => prev.map((item) => (item.id === id ? updated : item)));
      showToast('ok', 'Inquiry updated.');
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Unable to update inquiry.');
    }
  };

  const deleteInquiry = async (id: string) => {
    try {
      await apiCall(`/api/admin/inquiries/${id}`, { method: 'DELETE' });
      setInquiries((prev) => prev.filter((item) => item.id !== id));
      showToast('ok', 'Inquiry deleted.');
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Unable to delete inquiry.');
    }
  };

  const handleChangePassword = async () => {
    try {
      await apiCall('/api/admin/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      showToast('ok', 'Admin password updated.');
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Unable to update password.');
    }
  };

  const handleResetDefaults = async () => {
    try {
      await apiCall('/api/admin/reset-defaults', { method: 'POST' });
      await refreshSiteData();
      showToast('ok', 'Restored original SMB prospectus content.');
    } catch (err) {
      handleError(err instanceof Error ? err.message : 'Reset failed.');
    }
  };

  if (!adminAuth.authenticated || !adminToken) {
    return <AdminAuthGate />;
  }

  if (!siteData) return null;

  const totalRoles = siteData.manpowerCategories.reduce((sum, c) => sum + c.roles.length, 0);
  const newInquiriesCount = inquiries.filter((i) => i.status === 'new').length;
  const visibleInquiries = inquiries.filter((i) => inqFilter === 'all' || i.status === inqFilter);

  const allNavItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'inquiries', label: 'Inquiries / RFQs', icon: Inbox, count: newInquiriesCount || undefined },
    { id: 'comingSoon', label: 'Coming Soon', icon: Clock },
    { id: 'settings', label: 'Settings & Hero', icon: Settings },
    { id: 'about', label: 'About Page', icon: Building2 },
    { id: 'services', label: 'Services', icon: Briefcase },
    { id: 'manpower', label: 'Manpower Trades', icon: Wrench },
    { id: 'certifications', label: 'Documents & ISO', icon: FileCheck2 },
    { id: 'team', label: 'Key Contacts', icon: Users },
    { id: 'sections', label: 'Page Content', icon: FileText },
    { id: 'roles', label: 'Users & Roles', icon: UserCog },
    { id: 'security', label: 'Security', icon: Shield },
  ];

  const allowedPerms = adminAuth.permissions && adminAuth.permissions.length > 0
    ? adminAuth.permissions
    : null;
  const navItems = allowedPerms
    ? allNavItems.filter((item) => allowedPerms.includes(item.id))
    : allNavItems;

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col lg:flex-row" dir="ltr">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-[#0B112B] text-white flex flex-col">
        <div className="p-5 border-b border-white/10 flex items-center gap-3">
          <img
            src="/assets/smb/smb-logo-light.png"
            alt="SMB Logo"
            className="h-8 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold truncate">{adminAuth.username || 'SMB Admin'}</p>
            <p className="text-xs text-slate-400 truncate">{adminAuth.roleName || 'Dynamic CMS'}</p>
          </div>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-between gap-2.5 px-3 py-2.5 text-sm font-medium rounded-md whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#1B3E7A] text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span className="font-mono-num text-xs font-semibold text-[#EAB308]">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 flex lg:flex-col gap-1">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 rounded-md whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4" />
            <span>View Live Site</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-[#EAB308] hover:bg-white/5 rounded-md whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-[#E2E7F0] px-6 py-4 flex items-center justify-between gap-4">
          <p className="text-sm text-[#4B5973]">
            Admin Dashboard <span aria-hidden="true">/</span>{' '}
            <span className="font-semibold text-[#0B112B] capitalize">{tab}</span>
          </p>
          <p className="text-xs text-[#4B5973] font-mono-num">
            Updated {new Date(siteData.updatedAt).toLocaleDateString()}
          </p>
        </header>

        <main className="p-6 max-w-6xl w-full mx-auto space-y-6 flex-1">
          {toast && (
            <div
              className={`px-4 py-3 rounded-md text-sm font-medium border ${
                toast.type === 'ok'
                  ? 'bg-green-50 border-green-200 text-green-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {toast.text}
            </div>
          )}

          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E2E7F0] rounded-lg p-5">
                  <p className="text-xs text-[#4B5973]">Active Services</p>
                  <p className="text-2xl font-bold text-[#0B112B] font-mono-num mt-1">
                    {siteData.services.filter((s) => s.active).length}
                  </p>
                </div>
                <div className="bg-white border border-[#E2E7F0] rounded-lg p-5">
                  <p className="text-xs text-[#4B5973]">Manpower Trades</p>
                  <p className="text-2xl font-bold text-[#0B112B] font-mono-num mt-1">
                    {totalRoles}
                  </p>
                </div>
                <div className="bg-white border border-[#E2E7F0] rounded-lg p-5">
                  <p className="text-xs text-[#4B5973]">Documents &amp; ISO</p>
                  <p className="text-2xl font-bold text-[#0B112B] font-mono-num mt-1">
                    {siteData.certifications.length}
                  </p>
                </div>
                <div className="bg-white border border-[#E2E7F0] rounded-lg p-5">
                  <p className="text-xs text-[#4B5973]">Client Inquiries</p>
                  <p className="text-2xl font-bold text-[#0B112B] font-mono-num mt-1">
                    {inquiries.length}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#E2E7F0] rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E2E7F0] flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#0B112B]">Recent Quote Requests</h2>
                  <button
                    type="button"
                    onClick={() => setTab('inquiries')}
                    className="text-xs font-semibold text-[#1B3E7A] hover:underline"
                  >
                    Manage All
                  </button>
                </div>
                {inquiries.length === 0 ? (
                  <p className="p-8 text-sm text-[#4B5973] text-center">
                    No client inquiries submitted yet. Requests submitted via the website Quote
                    modal or Contact page appear here automatically.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E2E7F0]">
                    {inquiries.slice(0, 5).map((inq) => (
                      <div
                        key={inq.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0B112B]">
                            {inq.fullName}
                            {inq.companyName ? ` · ${inq.companyName}` : ''}
                          </p>
                          <p className="text-xs text-[#4B5973] truncate">
                            {inq.serviceType} · {inq.phone} · {inq.email}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#1B3E7A] shrink-0">
                          {STATUS_LABELS[inq.status]}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'inquiries' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-xl font-bold text-[#0B112B]">Inquiries &amp; RFQs</h2>
                <div className="flex flex-wrap gap-1.5">
                  {(['all', 'new', 'in_progress', 'responded', 'closed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setInqFilter(st)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                        inqFilter === st
                          ? 'bg-[#0B112B] text-white'
                          : 'bg-white border border-[#E2E7F0] text-[#4B5973]'
                      }`}
                    >
                      {st === 'all' ? 'All' : STATUS_LABELS[st]}
                    </button>
                  ))}
                </div>
              </div>

              {visibleInquiries.length === 0 ? (
                <div className="bg-white border border-[#E2E7F0] rounded-lg p-12 text-center text-sm text-[#4B5973]">
                  No inquiries match this filter.
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleInquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="bg-white border border-[#E2E7F0] rounded-lg p-5 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div>
                          <p className="text-base font-bold text-[#0B112B]">
                            {inq.fullName}
                            {inq.companyName ? ` — ${inq.companyName}` : ''}
                          </p>
                          <p className="text-xs text-[#4B5973] font-mono-num mt-0.5">
                            {inq.id} · {new Date(inq.createdAt).toLocaleString()} · {inq.phone} ·{' '}
                            {inq.email}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={inq.status}
                            onChange={(e) =>
                              updateInquiry(inq.id, { status: e.target.value as InquiryStatus })
                            }
                            className="px-2.5 py-1.5 text-xs font-semibold border border-[#E2E7F0] rounded-md bg-white"
                          >
                            <option value="new">New</option>
                            <option value="in_progress">In Progress</option>
                            <option value="responded">Responded</option>
                            <option value="closed">Closed</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => deleteInquiry(inq.id)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                            aria-label="Delete inquiry"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="text-xs text-[#1B3E7A] font-medium">
                        {inq.serviceType}
                        {inq.tradeOrCategory ? ` · ${inq.tradeOrCategory}` : ''}
                        {inq.headcount ? ` · Qty: ${inq.headcount}` : ''}
                      </div>

                      <p className="text-sm text-[#121B33] leading-relaxed bg-[#F5F7FA] p-3 rounded-md">
                        {inq.message}
                      </p>

                      <div>
                        <label className="block text-xs font-semibold text-[#4B5973] mb-1">
                          Internal Note
                        </label>
                        <input
                          type="text"
                          defaultValue={inq.adminNote}
                          onBlur={(e) => {
                            if (e.target.value !== inq.adminNote) {
                              updateInquiry(inq.id, { adminNote: e.target.value });
                            }
                          }}
                          placeholder="Add follow-up notes and press Tab/Enter..."
                          className="w-full px-3 py-1.5 text-xs border border-[#E2E7F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B3E7A]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'comingSoon' && (
            <ComingSoonEditor
              settings={siteData.settings}
              apiCall={apiCall}
              onSaved={handleSaved}
              onError={handleError}
            />
          )}

          {tab === 'settings' && (
            <SettingsEditor
              initial={siteData.settings}
              apiCall={apiCall}
              onSaved={handleSaved}
              onError={handleError}
            />
          )}

          {tab === 'about' && (
            <AboutPageEditor
              settings={siteData.settings}
              sections={siteData.sections}
              teamCount={siteData.team.length}
              onOpenTeamTab={() => setTab('team')}
              apiCall={apiCall}
              onSaved={handleSaved}
              onError={handleError}
            />
          )}

          {tab === 'services' && (
            <ServicesEditor
              services={siteData.services}
              apiCall={apiCall}
              onSaved={handleSaved}
              onError={handleError}
            />
          )}

          {tab === 'manpower' && (
            <ManpowerEditor
              categories={siteData.manpowerCategories}
              apiCall={apiCall}
              onSaved={handleSaved}
              onError={handleError}
            />
          )}

          {tab === 'certifications' && (
            <CertificationsEditor
              certifications={siteData.certifications}
              apiCall={apiCall}
              onSaved={handleSaved}
              onError={handleError}
            />
          )}

          {tab === 'team' && (
            <TeamEditor
              team={siteData.team}
              apiCall={apiCall}
              onSaved={handleSaved}
              onError={handleError}
            />
          )}

          {tab === 'sections' && (
            <SectionsEditor
              initial={siteData.sections}
              apiCall={apiCall}
              onSaved={handleSaved}
              onError={handleError}
            />
          )}

          {tab === 'roles' && (
            <RolesManager
              currentUsername={adminAuth.username}
              apiCall={apiCall}
              onSaved={(msg) => showToast('ok', msg)}
              onError={handleError}
            />
          )}

          {tab === 'security' && (
            <div className="space-y-6 max-w-xl">
              <h2 className="text-xl font-bold text-[#0B112B]">Security &amp; Data Defaults</h2>

              <div className="bg-white border border-[#E2E7F0] rounded-lg p-6 space-y-4">
                <h3 className="text-sm font-bold text-[#1B3E7A]">Admin Password</h3>
                {adminAuth.envManaged ? (
                  <p className="text-sm text-[#4B5973]">
                    Admin access is currently managed via the server-side{' '}
                    <code className="font-mono-num">ADMIN_PASSCODE</code> secret.
                  </p>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-[#121B33] mb-1">
                        Current Password
                      </label>
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#121B33] mb-1">
                        New Password (min. 8 characters)
                      </label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#E2E7F0] rounded-md"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleChangePassword}
                      className="px-4 py-2 text-sm font-semibold text-white bg-[#1B3E7A] hover:bg-[#0B112B] rounded-md"
                    >
                      Update Password
                    </button>
                  </>
                )}
              </div>

              <div className="bg-white border border-[#E2E7F0] rounded-lg p-6 space-y-3">
                <h3 className="text-sm font-bold text-[#0B112B]">
                  Restore Prospectus Defaults
                </h3>
                <p className="text-sm text-[#4B5973]">
                  Resets website text, services, trades, documents, and team back to the original
                  SMB prospectus content. Admin credentials and submitted inquiries are preserved.
                </p>
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#0B112B] border border-[#E2E7F0] hover:border-[#0B112B] rounded-md"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restore Defaults</span>
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
