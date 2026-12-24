import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { createInitialSeedData, type DatabaseSchema } from './server/seedData.ts';
import type {
  CertificationItem,
  ClientItem,
  ContentSections,
  InquiryItem,
  InquiryStatus,
  ManpowerCategory,
  ServiceItem,
  SiteSettings,
  TeamMember,
} from './src/types/smb.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.resolve(DATA_DIR, 'smb-db.json');

const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const sessions = new Map<string, { username: string; expiresAt: number }>();

function ensureDataStore(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = createInitialSeedData();
    writeDatabase(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (!parsed || !parsed.siteData || !parsed.admin) {
      const seed = createInitialSeedData();
      writeDatabase(seed);
      return seed;
    }
    return parsed;
  } catch {
    const seed = createInitialSeedData();
    writeDatabase(seed);
    return seed;
  }
}

function writeDatabase(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

let db: DatabaseSchema = ensureDataStore();

function saveDb(): void {
  db.siteData.updatedAt = new Date().toISOString();
  writeDatabase(db);
}

function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isEnvPasscodeConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

function isSetupRequired(): boolean {
  if (isEnvPasscodeConfigured()) return false;
  return !db.admin.passwordHash || !db.admin.salt;
}

function issueSession(username: string): string {
  // Prune expired sessions opportunistically
  const now = Date.now();
  for (const [token, info] of sessions.entries()) {
    if (info.expiresAt <= now) sessions.delete(token);
  }
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { username, expiresAt: now + SESSION_TTL_MS });
  return token;
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function getActiveSession(req: Request): { username: string } | null {
  const token = getBearerToken(req);
  if (!token) return null;
  const info = sessions.get(token);
  if (!info) return null;
  if (info.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  return { username: info.username };
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const session = getActiveSession(req);
  if (!session) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  next();
}

function cleanString(value: unknown, maxLen = 2000): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanStringArray(value: unknown, maxItems = 30, maxLen = 800): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => cleanString(item, maxLen))
    .filter((s) => s.length > 0)
    .slice(0, maxItems);
}

function sanitizeSafeUrl(value: unknown, fallback = ''): string {
  const str = cleanString(value, 500);
  if (!str) return fallback;
  if (str.startsWith('/') && !str.startsWith('//')) return str;
  try {
    const parsed = new URL(str);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '8mb' }));

  // Public site content endpoint
  app.get('/api/site', (_req, res) => {
    res.json(db.siteData);
  });

  // Public inquiry / RFQ submission
  app.post('/api/inquiries', (req, res) => {
    const body = req.body ?? {};
    const fullName = cleanString(body.fullName, 160);
    const companyName = cleanString(body.companyName, 200);
    const email = cleanString(body.email, 200);
    const phone = cleanString(body.phone, 60);
    const serviceType = cleanString(body.serviceType, 120) || 'General Inquiry';
    const tradeOrCategory = cleanString(body.tradeOrCategory, 200);
    const headcount = cleanString(body.headcount, 60);
    const message = cleanString(body.message, 3000);

    if (!fullName || !phone || !email || !message) {
      res.status(400).json({ error: 'Name, email, phone, and message are required.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const inquiry: InquiryItem = {
      id: makeId('inq'),
      createdAt: new Date().toISOString(),
      fullName,
      companyName,
      email,
      phone,
      serviceType,
      tradeOrCategory,
      headcount,
      message,
      status: 'new',
      adminNote: '',
    };

    db.inquiries.unshift(inquiry);
    writeDatabase(db);
    res.status(201).json({ id: inquiry.id, createdAt: inquiry.createdAt });
  });

  // Admin auth status
  app.get('/api/admin/status', (req, res) => {
    const session = getActiveSession(req);
    res.json({
      setupRequired: isSetupRequired(),
      authenticated: Boolean(session),
      envManaged: isEnvPasscodeConfigured(),
      username: session?.username ?? null,
    });
  });

  // One-time first-run admin setup (only allowed when no env passcode and no saved hash)
  app.post('/api/admin/setup', (req, res) => {
    if (!isSetupRequired()) {
      res.status(403).json({ error: 'Admin account is already configured.' });
      return;
    }
    const username = cleanString(req.body?.username, 60) || 'admin';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    const { hash, salt } = hashPassword(password);
    db.admin = {
      username,
      passwordHash: hash,
      salt,
      claimedAt: new Date().toISOString(),
    };
    writeDatabase(db);
    const token = issueSession(username);
    res.status(201).json({ token, username });
  });

  // Admin sign-in
  app.post('/api/admin/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    if (isEnvPasscodeConfigured()) {
      const configured = process.env.ADMIN_PASSCODE!.trim();
      if (!timingSafeMatch(password, configured)) {
        res.status(401).json({ error: 'Invalid credentials.' });
        return;
      }
      const token = issueSession('admin');
      res.json({ token, username: 'admin' });
      return;
    }

    if (isSetupRequired()) {
      res.status(409).json({ error: 'First-run admin setup is required.' });
      return;
    }

    const { hash } = hashPassword(password, db.admin.salt!);
    if (!timingSafeMatch(hash, db.admin.passwordHash!)) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }
    const token = issueSession(db.admin.username || 'admin');
    res.json({ token, username: db.admin.username || 'admin' });
  });

  // Admin sign-out
  app.post('/api/admin/logout', (req, res) => {
    const token = getBearerToken(req);
    if (token) sessions.delete(token);
    res.json({ ok: true });
  });

  // Change admin password (when not env-managed)
  app.put('/api/admin/password', requireAdmin, (req, res) => {
    if (isEnvPasscodeConfigured()) {
      res.status(400).json({ error: 'Admin passcode is managed by environment secret ADMIN_PASSCODE.' });
      return;
    }
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }
    const check = hashPassword(currentPassword, db.admin.salt!);
    if (!timingSafeMatch(check.hash, db.admin.passwordHash!)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    const updated = hashPassword(newPassword);
    db.admin.passwordHash = updated.hash;
    db.admin.salt = updated.salt;
    writeDatabase(db);
    res.json({ ok: true });
  });

  // Protected: Admin dashboard summary + inquiries
  app.get('/api/admin/inquiries', requireAdmin, (_req, res) => {
    res.json(db.inquiries);
  });

  app.patch('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const item = db.inquiries.find((i) => i.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    const allowedStatuses: InquiryStatus[] = ['new', 'in_progress', 'responded', 'closed'];
    if (typeof req.body?.status === 'string' && allowedStatuses.includes(req.body.status as InquiryStatus)) {
      item.status = req.body.status as InquiryStatus;
    }
    if (typeof req.body?.adminNote === 'string') {
      item.adminNote = cleanString(req.body.adminNote, 2000);
    }
    writeDatabase(db);
    res.json(item);
  });

  app.delete('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const idx = db.inquiries.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    db.inquiries.splice(idx, 1);
    writeDatabase(db);
    res.json({ ok: true });
  });

  // Protected: Update SEO Settings
  app.put('/api/admin/seo', requireAdmin, (req, res) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const prev = db.siteData.seo ?? {
      siteUrl: 'https://smbarabian.com',
      defaultTitleEn: '',
      defaultTitleAr: '',
      defaultDescriptionEn: '',
      defaultDescriptionAr: '',
      defaultKeywordsEn: '',
      defaultKeywordsAr: '',
      ogImageUrl: '/assets/smb/hero-refinery.jpg',
      twitterHandle: '',
      googleVerification: '',
      bingVerification: '',
      robotsIndex: true,
      pages: {},
    };
    let siteUrl = cleanString(b.siteUrl ?? prev.siteUrl, 240).replace(/\/+$/, '');
    if (siteUrl && !/^https?:\/\//.test(siteUrl)) siteUrl = `https://${siteUrl}`;
    const pagesInput = (b.pages && typeof b.pages === 'object') ? (b.pages as Record<string, Record<string, unknown>>) : {};
    const pageKeys = ['home', 'about', 'services', 'manpower', 'certifications', 'clients', 'contact'] as const;
    const pages: Record<string, { titleEn: string; titleAr: string; descriptionEn: string; descriptionAr: string; keywordsEn: string; keywordsAr: string }> = { ...(prev.pages ?? {}) };
    for (const pk of pageKeys) {
      if (pagesInput[pk] && typeof pagesInput[pk] === 'object') {
        const p = pagesInput[pk];
        pages[pk] = {
          titleEn: cleanString(p.titleEn, 200),
          titleAr: cleanString(p.titleAr, 200),
          descriptionEn: cleanString(p.descriptionEn, 400),
          descriptionAr: cleanString(p.descriptionAr, 400),
          keywordsEn: cleanString(p.keywordsEn, 400),
          keywordsAr: cleanString(p.keywordsAr, 400),
        };
      }
    }
    db.siteData.seo = {
      siteUrl: siteUrl || 'https://smbarabian.com',
      defaultTitleEn: cleanString(b.defaultTitleEn ?? prev.defaultTitleEn, 200),
      defaultTitleAr: cleanString(b.defaultTitleAr ?? prev.defaultTitleAr, 200),
      defaultDescriptionEn: cleanString(b.defaultDescriptionEn ?? prev.defaultDescriptionEn, 400),
      defaultDescriptionAr: cleanString(b.defaultDescriptionAr ?? prev.defaultDescriptionAr, 400),
      defaultKeywordsEn: cleanString(b.defaultKeywordsEn ?? prev.defaultKeywordsEn, 400),
      defaultKeywordsAr: cleanString(b.defaultKeywordsAr ?? prev.defaultKeywordsAr, 400),
      ogImageUrl: sanitizeSafeUrl(b.ogImageUrl ?? prev.ogImageUrl, '/assets/smb/hero-refinery.jpg'),
      twitterHandle: cleanString(b.twitterHandle ?? prev.twitterHandle, 80),
      googleVerification: cleanString(b.googleVerification ?? prev.googleVerification, 160),
      bingVerification: cleanString(b.bingVerification ?? prev.bingVerification, 160),
      robotsIndex: typeof b.robotsIndex === 'boolean' ? b.robotsIndex : prev.robotsIndex,
      pages,
    };
    saveDb();
    res.json(db.siteData.seo);
  });

  // Protected: Update Site Settings
  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const b = req.body as Partial<SiteSettings>;
    const current = db.siteData.settings;
    db.siteData.settings = {
      ...current,
      companyNameEn: cleanString(b.companyNameEn ?? current.companyNameEn, 240),
      companyNameAr: cleanString(b.companyNameAr ?? current.companyNameAr, 240),
      shortNameEn: cleanString(b.shortNameEn ?? current.shortNameEn, 80),
      shortNameAr: cleanString(b.shortNameAr ?? current.shortNameAr, 80),
      taglineEn: cleanString(b.taglineEn ?? current.taglineEn, 200),
      taglineAr: cleanString(b.taglineAr ?? current.taglineAr, 200),
      establishedYear: cleanString(b.establishedYear ?? current.establishedYear, 12),
      crNumber: cleanString(b.crNumber ?? current.crNumber, 60),
      unifiedNumber: cleanString(b.unifiedNumber ?? current.unifiedNumber, 60),
      vatNumber: cleanString(b.vatNumber ?? current.vatNumber, 60),
      chamberNo: cleanString(b.chamberNo ?? current.chamberNo, 60),
      aramcoVendorCode: cleanString(b.aramcoVendorCode ?? current.aramcoVendorCode, 60),
      aramcoRefNo: cleanString(b.aramcoRefNo ?? current.aramcoRefNo, 60),
      primaryPhone: cleanString(b.primaryPhone ?? current.primaryPhone, 60),
      secondaryPhone: cleanString(b.secondaryPhone ?? current.secondaryPhone, 60),
      primaryEmail: cleanString(b.primaryEmail ?? current.primaryEmail, 160),
      website: cleanString(b.website ?? current.website, 160),
      addressEn: cleanString(b.addressEn ?? current.addressEn, 300),
      addressAr: cleanString(b.addressAr ?? current.addressAr, 300),
      poBox: cleanString(b.poBox ?? current.poBox, 40),
      heroTitleEn: cleanString(b.heroTitleEn ?? current.heroTitleEn, 220),
      heroTitleAr: cleanString(b.heroTitleAr ?? current.heroTitleAr, 220),
      heroSubtitleEn: cleanString(b.heroSubtitleEn ?? current.heroSubtitleEn, 600),
      heroSubtitleAr: cleanString(b.heroSubtitleAr ?? current.heroSubtitleAr, 600),
      heroCtaEn: cleanString(b.heroCtaEn ?? current.heroCtaEn, 60),
      heroCtaAr: cleanString(b.heroCtaAr ?? current.heroCtaAr, 60),
      prospectusUrl: sanitizeSafeUrl(b.prospectusUrl ?? current.prospectusUrl, current.prospectusUrl),
      logoUrl: b.logoUrl !== undefined
        ? sanitizeSafeUrl(b.logoUrl, '/assets/smb/smb-logo.png')
        : current.logoUrl,
      logoLightUrl: b.logoLightUrl !== undefined
        ? sanitizeSafeUrl(b.logoLightUrl, '/assets/smb/smb-logo-light.png')
        : current.logoLightUrl,
      loginBgImageUrl: b.loginBgImageUrl !== undefined
        ? sanitizeSafeUrl(b.loginBgImageUrl, '/assets/smb/hero-refinery.jpg')
        : current.loginBgImageUrl,
      ownerNameEn: cleanString(b.ownerNameEn ?? current.ownerNameEn, 160),
      ownerNameAr: cleanString(b.ownerNameAr ?? current.ownerNameAr, 160),
      ownerTitleEn: cleanString(b.ownerTitleEn ?? current.ownerTitleEn, 160),
      ownerTitleAr: cleanString(b.ownerTitleAr ?? current.ownerTitleAr, 160),
      ownerStatementEn: b.ownerStatementEn
        ? cleanStringArray(b.ownerStatementEn, 12, 1500)
        : current.ownerStatementEn,
      ownerStatementAr: b.ownerStatementAr
        ? cleanStringArray(b.ownerStatementAr, 12, 1500)
        : current.ownerStatementAr,
      comingSoon: b.comingSoon
        ? {
            enabled: Boolean(b.comingSoon.enabled),
            badgeEn: cleanString(b.comingSoon.badgeEn ?? current.comingSoon?.badgeEn ?? 'Coming Soon', 80),
            badgeAr: cleanString(b.comingSoon.badgeAr ?? current.comingSoon?.badgeAr ?? 'قريباً', 80),
            titleEn: cleanString(b.comingSoon.titleEn ?? current.comingSoon?.titleEn ?? 'Our New Website is Coming Soon', 200),
            titleAr: cleanString(b.comingSoon.titleAr ?? current.comingSoon?.titleAr ?? 'موقعنا الجديد قريباً', 200),
            subtitleEn: cleanString(b.comingSoon.subtitleEn ?? current.comingSoon?.subtitleEn ?? '', 600),
            subtitleAr: cleanString(b.comingSoon.subtitleAr ?? current.comingSoon?.subtitleAr ?? '', 600),
            launchDate: cleanString(b.comingSoon.launchDate ?? current.comingSoon?.launchDate ?? '', 40),
            contactNoteEn: cleanString(b.comingSoon.contactNoteEn ?? current.comingSoon?.contactNoteEn ?? '', 240),
            contactNoteAr: cleanString(b.comingSoon.contactNoteAr ?? current.comingSoon?.contactNoteAr ?? '', 240),
            showCountdown: Boolean(b.comingSoon.showCountdown ?? current.comingSoon?.showCountdown ?? true),
            showContact: Boolean(b.comingSoon.showContact ?? current.comingSoon?.showContact ?? true),
            showNotifyForm: Boolean(b.comingSoon.showNotifyForm ?? current.comingSoon?.showNotifyForm ?? true),
          }
        : current.comingSoon,
    };
    saveDb();
    res.json(db.siteData.settings);
  });

  // Protected: Services CRUD
  app.post('/api/admin/services', requireAdmin, (req, res) => {
    const b = req.body as Partial<ServiceItem>;
    const titleEn = cleanString(b.titleEn, 160);
    const titleAr = cleanString(b.titleAr, 160);
    if (!titleEn && !titleAr) {
      res.status(400).json({ error: 'Service title is required.' });
      return;
    }
    const nextOrder = db.siteData.services.length + 1;
    const item: ServiceItem = {
      id: makeId('srv'),
      order: Number.isFinite(Number(b.order)) ? Number(b.order) : nextOrder,
      code: cleanString(b.code, 10) || String(nextOrder).padStart(2, '0'),
      titleEn: titleEn || titleAr,
      titleAr: titleAr || titleEn,
      descriptionEn: cleanString(b.descriptionEn, 1200),
      descriptionAr: cleanString(b.descriptionAr, 1200),
      highlightsEn: cleanStringArray(b.highlightsEn, 10, 240),
      highlightsAr: cleanStringArray(b.highlightsAr, 10, 240),
      imageUrl: sanitizeSafeUrl(b.imageUrl, '/assets/smb/services-offshore.jpg'),
      active: typeof b.active === 'boolean' ? b.active : true,
    };
    db.siteData.services.push(item);
    db.siteData.services.sort((a, z) => a.order - z.order);
    saveDb();
    res.status(201).json(item);
  });

  app.put('/api/admin/services/:id', requireAdmin, (req, res) => {
    const item = db.siteData.services.find((s) => s.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    const b = req.body as Partial<ServiceItem>;
    if (b.order !== undefined && Number.isFinite(Number(b.order))) item.order = Number(b.order);
    if (b.code !== undefined) item.code = cleanString(b.code, 10) || item.code;
    if (b.titleEn !== undefined) item.titleEn = cleanString(b.titleEn, 160);
    if (b.titleAr !== undefined) item.titleAr = cleanString(b.titleAr, 160);
    if (b.descriptionEn !== undefined) item.descriptionEn = cleanString(b.descriptionEn, 1200);
    if (b.descriptionAr !== undefined) item.descriptionAr = cleanString(b.descriptionAr, 1200);
    if (b.highlightsEn !== undefined) item.highlightsEn = cleanStringArray(b.highlightsEn, 10, 240);
    if (b.highlightsAr !== undefined) item.highlightsAr = cleanStringArray(b.highlightsAr, 10, 240);
    if (b.imageUrl !== undefined) item.imageUrl = sanitizeSafeUrl(b.imageUrl, item.imageUrl);
    if (typeof b.active === 'boolean') item.active = b.active;
    db.siteData.services.sort((a, z) => a.order - z.order);
    saveDb();
    res.json(item);
  });

  app.delete('/api/admin/services/:id', requireAdmin, (req, res) => {
    const idx = db.siteData.services.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    db.siteData.services.splice(idx, 1);
    saveDb();
    res.json({ ok: true });
  });

  // Protected: Manpower Categories & Roles CRUD
  app.post('/api/admin/manpower/categories', requireAdmin, (req, res) => {
    const b = req.body as Partial<ManpowerCategory>;
    const titleEn = cleanString(b.titleEn, 140);
    const titleAr = cleanString(b.titleAr, 140);
    if (!titleEn && !titleAr) {
      res.status(400).json({ error: 'Category title is required.' });
      return;
    }
    const category: ManpowerCategory = {
      id: makeId('cat'),
      order: db.siteData.manpowerCategories.length + 1,
      titleEn: titleEn || titleAr,
      titleAr: titleAr || titleEn,
      descriptionEn: cleanString(b.descriptionEn, 400),
      descriptionAr: cleanString(b.descriptionAr, 400),
      roles: [],
    };
    db.siteData.manpowerCategories.push(category);
    saveDb();
    res.status(201).json(category);
  });

  app.put('/api/admin/manpower/categories/:id', requireAdmin, (req, res) => {
    const cat = db.siteData.manpowerCategories.find((c) => c.id === req.params.id);
    if (!cat) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    const b = req.body as Partial<ManpowerCategory>;
    if (b.titleEn !== undefined) cat.titleEn = cleanString(b.titleEn, 140);
    if (b.titleAr !== undefined) cat.titleAr = cleanString(b.titleAr, 140);
    if (b.descriptionEn !== undefined) cat.descriptionEn = cleanString(b.descriptionEn, 400);
    if (b.descriptionAr !== undefined) cat.descriptionAr = cleanString(b.descriptionAr, 400);
    if (Array.isArray(b.roles)) {
      cat.roles = b.roles
        .map((r) => ({
          id: cleanString(r.id, 60) || makeId('role'),
          nameEn: cleanString(r.nameEn, 180),
          nameAr: cleanString(r.nameAr, 180),
          available: typeof r.available === 'boolean' ? r.available : true,
        }))
        .filter((r) => r.nameEn || r.nameAr);
    }
    saveDb();
    res.json(cat);
  });

  app.delete('/api/admin/manpower/categories/:id', requireAdmin, (req, res) => {
    const idx = db.siteData.manpowerCategories.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    db.siteData.manpowerCategories.splice(idx, 1);
    saveDb();
    res.json({ ok: true });
  });

  // Protected: Certifications CRUD
  app.post('/api/admin/certifications', requireAdmin, (req, res) => {
    const b = req.body as Partial<CertificationItem>;
    const titleEn = cleanString(b.titleEn, 200);
    const titleAr = cleanString(b.titleAr, 200);
    if (!titleEn && !titleAr) {
      res.status(400).json({ error: 'Certificate title is required.' });
      return;
    }
    const allowedCats = ['government', 'aramco', 'iso', 'chamber'] as const;
    const category = allowedCats.includes(b.category as (typeof allowedCats)[number])
      ? (b.category as CertificationItem['category'])
      : 'iso';
    const cert: CertificationItem = {
      id: makeId('cert'),
      order: db.siteData.certifications.length + 1,
      titleEn: titleEn || titleAr,
      titleAr: titleAr || titleEn,
      issuerEn: cleanString(b.issuerEn, 200),
      issuerAr: cleanString(b.issuerAr, 200),
      certificateNumber: cleanString(b.certificateNumber, 100),
      issueDate: cleanString(b.issueDate, 60),
      expiryDate: cleanString(b.expiryDate, 60),
      scopeEn: cleanString(b.scopeEn, 600),
      scopeAr: cleanString(b.scopeAr, 600),
      imageUrl: sanitizeSafeUrl(b.imageUrl, '/assets/smb/cert-iso-9001.jpg'),
      category,
    };
    db.siteData.certifications.push(cert);
    saveDb();
    res.status(201).json(cert);
  });

  app.put('/api/admin/certifications/:id', requireAdmin, (req, res) => {
    const cert = db.siteData.certifications.find((c) => c.id === req.params.id);
    if (!cert) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }
    const b = req.body as Partial<CertificationItem>;
    const allowedCats = ['government', 'aramco', 'iso', 'chamber'] as const;
    if (b.titleEn !== undefined) cert.titleEn = cleanString(b.titleEn, 200);
    if (b.titleAr !== undefined) cert.titleAr = cleanString(b.titleAr, 200);
    if (b.issuerEn !== undefined) cert.issuerEn = cleanString(b.issuerEn, 200);
    if (b.issuerAr !== undefined) cert.issuerAr = cleanString(b.issuerAr, 200);
    if (b.certificateNumber !== undefined) cert.certificateNumber = cleanString(b.certificateNumber, 100);
    if (b.issueDate !== undefined) cert.issueDate = cleanString(b.issueDate, 60);
    if (b.expiryDate !== undefined) cert.expiryDate = cleanString(b.expiryDate, 60);
    if (b.scopeEn !== undefined) cert.scopeEn = cleanString(b.scopeEn, 600);
    if (b.scopeAr !== undefined) cert.scopeAr = cleanString(b.scopeAr, 600);
    if (b.imageUrl !== undefined) cert.imageUrl = sanitizeSafeUrl(b.imageUrl, cert.imageUrl);
    if (b.category && allowedCats.includes(b.category as (typeof allowedCats)[number])) {
      cert.category = b.category;
    }
    saveDb();
    res.json(cert);
  });

  app.delete('/api/admin/certifications/:id', requireAdmin, (req, res) => {
    const idx = db.siteData.certifications.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }
    db.siteData.certifications.splice(idx, 1);
    saveDb();
    res.json({ ok: true });
  });

  // Protected: Team CRUD
  app.post('/api/admin/team', requireAdmin, (req, res) => {
    const b = req.body as Partial<TeamMember>;
    const name = cleanString(b.name, 140);
    if (!name) {
      res.status(400).json({ error: 'Contact name is required.' });
      return;
    }
    const member: TeamMember = {
      id: makeId('tm'),
      order: db.siteData.team.length + 1,
      name,
      roleEn: cleanString(b.roleEn, 140),
      roleAr: cleanString(b.roleAr, 140),
      phone: cleanString(b.phone, 60),
      email: cleanString(b.email, 160),
    };
    db.siteData.team.push(member);
    saveDb();
    res.status(201).json(member);
  });

  app.put('/api/admin/team/:id', requireAdmin, (req, res) => {
    const member = db.siteData.team.find((t) => t.id === req.params.id);
    if (!member) {
      res.status(404).json({ error: 'Team member not found.' });
      return;
    }
    const b = req.body as Partial<TeamMember>;
    if (b.name !== undefined) member.name = cleanString(b.name, 140);
    if (b.roleEn !== undefined) member.roleEn = cleanString(b.roleEn, 140);
    if (b.roleAr !== undefined) member.roleAr = cleanString(b.roleAr, 140);
    if (b.phone !== undefined) member.phone = cleanString(b.phone, 60);
    if (b.email !== undefined) member.email = cleanString(b.email, 160);
    saveDb();
    res.json(member);
  });

  app.delete('/api/admin/team/:id', requireAdmin, (req, res) => {
    const idx = db.siteData.team.findIndex((t) => t.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Team member not found.' });
      return;
    }
    db.siteData.team.splice(idx, 1);
    saveDb();
    res.json({ ok: true });
  });

  // Protected: Clients CRUD
  app.post('/api/admin/clients', requireAdmin, (req, res) => {
    const b = req.body as Partial<ClientItem>;
    const nameEn = cleanString(b.nameEn, 160);
    const nameAr = cleanString(b.nameAr, 160);
    if (!nameEn && !nameAr) {
      res.status(400).json({ error: 'Client name is required.' });
      return;
    }
    if (!Array.isArray(db.siteData.clients)) db.siteData.clients = [];
    const nextOrder = db.siteData.clients.length + 1;
    const item: ClientItem = {
      id: makeId('cl'),
      order: Number.isFinite(Number(b.order)) ? Number(b.order) : nextOrder,
      nameEn: nameEn || nameAr,
      nameAr: nameAr || nameEn,
      sectorEn: cleanString(b.sectorEn, 120),
      sectorAr: cleanString(b.sectorAr, 120),
      descriptionEn: cleanString(b.descriptionEn, 600),
      descriptionAr: cleanString(b.descriptionAr, 600),
      logoUrl: b.logoUrl ? sanitizeSafeUrl(b.logoUrl, '') : '',
      websiteUrl: b.websiteUrl ? sanitizeSafeUrl(b.websiteUrl, '') : '',
      active: typeof b.active === 'boolean' ? b.active : true,
    };
    db.siteData.clients.push(item);
    db.siteData.clients.sort((a, z) => a.order - z.order);
    saveDb();
    res.status(201).json(item);
  });

  app.put('/api/admin/clients/:id', requireAdmin, (req, res) => {
    if (!Array.isArray(db.siteData.clients)) db.siteData.clients = [];
    const item = db.siteData.clients.find((c) => c.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Client not found.' });
      return;
    }
    const b = req.body as Partial<ClientItem>;
    if (b.order !== undefined && Number.isFinite(Number(b.order))) item.order = Number(b.order);
    if (b.nameEn !== undefined) item.nameEn = cleanString(b.nameEn, 160);
    if (b.nameAr !== undefined) item.nameAr = cleanString(b.nameAr, 160);
    if (b.sectorEn !== undefined) item.sectorEn = cleanString(b.sectorEn, 120);
    if (b.sectorAr !== undefined) item.sectorAr = cleanString(b.sectorAr, 120);
    if (b.descriptionEn !== undefined) item.descriptionEn = cleanString(b.descriptionEn, 600);
    if (b.descriptionAr !== undefined) item.descriptionAr = cleanString(b.descriptionAr, 600);
    if (b.logoUrl !== undefined) item.logoUrl = b.logoUrl ? sanitizeSafeUrl(b.logoUrl, '') : '';
    if (b.websiteUrl !== undefined) item.websiteUrl = b.websiteUrl ? sanitizeSafeUrl(b.websiteUrl, '') : '';
    if (typeof b.active === 'boolean') item.active = b.active;
    db.siteData.clients.sort((a, z) => a.order - z.order);
    saveDb();
    res.json(item);
  });

  app.delete('/api/admin/clients/:id', requireAdmin, (req, res) => {
    if (!Array.isArray(db.siteData.clients)) db.siteData.clients = [];
    const idx = db.siteData.clients.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Client not found.' });
      return;
    }
    db.siteData.clients.splice(idx, 1);
    saveDb();
    res.json({ ok: true });
  });

  // Protected: Update Content Sections (About, Vision, Mission, HSE, Innovation, etc.)
  app.put('/api/admin/sections', requireAdmin, (req, res) => {
    const b = req.body as Partial<ContentSections>;
    const cur = db.siteData.sections;
    db.siteData.sections = {
      ...cur,
      aboutEn: b.aboutEn ? cleanStringArray(b.aboutEn, 10, 1500) : cur.aboutEn,
      aboutAr: b.aboutAr ? cleanStringArray(b.aboutAr, 10, 1500) : cur.aboutAr,
      visionEn: b.visionEn !== undefined ? cleanString(b.visionEn, 1200) : cur.visionEn,
      visionAr: b.visionAr !== undefined ? cleanString(b.visionAr, 1200) : cur.visionAr,
      missionEn: b.missionEn !== undefined ? cleanString(b.missionEn, 1200) : cur.missionEn,
      missionAr: b.missionAr !== undefined ? cleanString(b.missionAr, 1200) : cur.missionAr,
      whyChooseUsEn: b.whyChooseUsEn ? cleanStringArray(b.whyChooseUsEn, 12, 300) : cur.whyChooseUsEn,
      whyChooseUsAr: b.whyChooseUsAr ? cleanStringArray(b.whyChooseUsAr, 12, 300) : cur.whyChooseUsAr,
      strengthsEn: b.strengthsEn ? cleanStringArray(b.strengthsEn, 12, 200) : cur.strengthsEn,
      strengthsAr: b.strengthsAr ? cleanStringArray(b.strengthsAr, 12, 200) : cur.strengthsAr,
      innovationIntroEn:
        b.innovationIntroEn !== undefined ? cleanString(b.innovationIntroEn, 1200) : cur.innovationIntroEn,
      innovationIntroAr:
        b.innovationIntroAr !== undefined ? cleanString(b.innovationIntroAr, 1200) : cur.innovationIntroAr,
      innovationPillars: Array.isArray(b.innovationPillars)
        ? b.innovationPillars.slice(0, 8).map((p) => ({
            id: cleanString(p.id, 60) || makeId('inn'),
            titleEn: cleanString(p.titleEn, 160),
            titleAr: cleanString(p.titleAr, 160),
            bodyEn: cleanString(p.bodyEn, 600),
            bodyAr: cleanString(p.bodyAr, 600),
          }))
        : cur.innovationPillars,
      solutionsBodyEn:
        b.solutionsBodyEn !== undefined ? cleanString(b.solutionsBodyEn, 1200) : cur.solutionsBodyEn,
      solutionsBodyAr:
        b.solutionsBodyAr !== undefined ? cleanString(b.solutionsBodyAr, 1200) : cur.solutionsBodyAr,
      solutionsHighlights: Array.isArray(b.solutionsHighlights)
        ? b.solutionsHighlights.slice(0, 6).map((p) => ({
            id: cleanString(p.id, 60) || makeId('sol'),
            titleEn: cleanString(p.titleEn, 160),
            titleAr: cleanString(p.titleAr, 160),
            bodyEn: cleanString(p.bodyEn, 600),
            bodyAr: cleanString(p.bodyAr, 600),
          }))
        : cur.solutionsHighlights,
      hseHeadlineEn: b.hseHeadlineEn !== undefined ? cleanString(b.hseHeadlineEn, 200) : cur.hseHeadlineEn,
      hseHeadlineAr: b.hseHeadlineAr !== undefined ? cleanString(b.hseHeadlineAr, 200) : cur.hseHeadlineAr,
      hseBodyEn: b.hseBodyEn !== undefined ? cleanString(b.hseBodyEn, 1500) : cur.hseBodyEn,
      hseBodyAr: b.hseBodyAr !== undefined ? cleanString(b.hseBodyAr, 1500) : cur.hseBodyAr,
      hsePointsEn: b.hsePointsEn ? cleanStringArray(b.hsePointsEn, 12, 300) : cur.hsePointsEn,
      hsePointsAr: b.hsePointsAr ? cleanStringArray(b.hsePointsAr, 12, 300) : cur.hsePointsAr,
      conclusionEn: b.conclusionEn !== undefined ? cleanString(b.conclusionEn, 1500) : cur.conclusionEn,
      conclusionAr: b.conclusionAr !== undefined ? cleanString(b.conclusionAr, 1500) : cur.conclusionAr,
      manpowerNoteEn: b.manpowerNoteEn !== undefined ? cleanString(b.manpowerNoteEn, 500) : cur.manpowerNoteEn,
      manpowerNoteAr: b.manpowerNoteAr !== undefined ? cleanString(b.manpowerNoteAr, 500) : cur.manpowerNoteAr,
      aboutBannerEyebrowEn: b.aboutBannerEyebrowEn !== undefined ? cleanString(b.aboutBannerEyebrowEn, 120) : cur.aboutBannerEyebrowEn,
      aboutBannerEyebrowAr: b.aboutBannerEyebrowAr !== undefined ? cleanString(b.aboutBannerEyebrowAr, 120) : cur.aboutBannerEyebrowAr,
      aboutBannerTitleEn: b.aboutBannerTitleEn !== undefined ? cleanString(b.aboutBannerTitleEn, 260) : cur.aboutBannerTitleEn,
      aboutBannerTitleAr: b.aboutBannerTitleAr !== undefined ? cleanString(b.aboutBannerTitleAr, 260) : cur.aboutBannerTitleAr,
      aboutBannerImageUrl: b.aboutBannerImageUrl !== undefined ? sanitizeSafeUrl(b.aboutBannerImageUrl, '/assets/smb/about-pumpjack.jpg') : cur.aboutBannerImageUrl,
      aboutShowTeam: typeof b.aboutShowTeam === 'boolean' ? b.aboutShowTeam : cur.aboutShowTeam,
      aboutTeamTitleEn: b.aboutTeamTitleEn !== undefined ? cleanString(b.aboutTeamTitleEn, 160) : cur.aboutTeamTitleEn,
      aboutTeamTitleAr: b.aboutTeamTitleAr !== undefined ? cleanString(b.aboutTeamTitleAr, 160) : cur.aboutTeamTitleAr,
      aboutTeamSubtitleEn: b.aboutTeamSubtitleEn !== undefined ? cleanString(b.aboutTeamSubtitleEn, 400) : cur.aboutTeamSubtitleEn,
      aboutTeamSubtitleAr: b.aboutTeamSubtitleAr !== undefined ? cleanString(b.aboutTeamSubtitleAr, 400) : cur.aboutTeamSubtitleAr,
      clientsBannerEyebrowEn: b.clientsBannerEyebrowEn !== undefined ? cleanString(b.clientsBannerEyebrowEn, 120) : cur.clientsBannerEyebrowEn,
      clientsBannerEyebrowAr: b.clientsBannerEyebrowAr !== undefined ? cleanString(b.clientsBannerEyebrowAr, 120) : cur.clientsBannerEyebrowAr,
      clientsBannerTitleEn: b.clientsBannerTitleEn !== undefined ? cleanString(b.clientsBannerTitleEn, 260) : cur.clientsBannerTitleEn,
      clientsBannerTitleAr: b.clientsBannerTitleAr !== undefined ? cleanString(b.clientsBannerTitleAr, 260) : cur.clientsBannerTitleAr,
      clientsBannerSubtitleEn: b.clientsBannerSubtitleEn !== undefined ? cleanString(b.clientsBannerSubtitleEn, 500) : cur.clientsBannerSubtitleEn,
      clientsBannerSubtitleAr: b.clientsBannerSubtitleAr !== undefined ? cleanString(b.clientsBannerSubtitleAr, 500) : cur.clientsBannerSubtitleAr,
    };
    saveDb();
    res.json(db.siteData.sections);
  });

  // Protected: Upload image from device (base64 dataUrl -> public/uploads/)
  app.post('/api/admin/upload-image', requireAdmin, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/s.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only JPEG, PNG, WebP, or GIF images are allowed.' });
      return;
    }
    const mime = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0) {
      res.status(400).json({ error: 'Invalid image data.' });
      return;
    }
    if (buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image is too large. Maximum size is 5 MB.' });
      return;
    }
    const extMap: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
    };
    const ext = extMap[mime] ?? 'jpg';
    const uploadsDir = path.resolve(__dirname, 'public', 'uploads');
    fs.mkdirSync(uploadsDir, { recursive: true });
    const filename = `srv-${crypto.randomBytes(8).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(uploadsDir, filename), buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  // Protected: Restore default prospectus content (keeps admin credentials & inquiries)
  app.post('/api/admin/reset-defaults', requireAdmin, (_req, res) => {
    const fresh = createInitialSeedData();
    db.siteData = fresh.siteData;
    saveDb();
    res.json(db.siteData);
  });

  // Mount Vite middleware in dev, static dist in prod
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SMB server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SMB server:', err);
  process.exit(1);
});
