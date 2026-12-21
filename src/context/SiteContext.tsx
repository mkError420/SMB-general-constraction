import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AdminAuthState, Language, PageRoute, SiteData } from '../types/smb';

const ROUTE_PATHS: Record<PageRoute, string> = {
  home: '/',
  about: '/about',
  services: '/services',
  manpower: '/manpower',
  certifications: '/certifications',
  clients: '/clients',
  contact: '/contact',
  admin: '/admin',
};

function parseRoute(pathname: string): PageRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const entry = (Object.entries(ROUTE_PATHS) as [PageRoute, string][]).find(
    ([, path]) => path === clean,
  );
  return entry ? entry[0] : 'home';
}

interface QuotePreset {
  serviceType?: string;
  tradeOrCategory?: string;
}

interface SiteContextValue {
  siteData: SiteData | null;
  loading: boolean;
  error: string | null;
  lang: Language;
  isRtl: boolean;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  route: PageRoute;
  navigate: (route: PageRoute) => void;
  refreshSiteData: () => Promise<void>;
  quoteOpen: boolean;
  quotePreset: QuotePreset;
  openQuote: (preset?: QuotePreset) => void;
  closeQuote: () => void;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
  adminAuth: AdminAuthState;
  refreshAdminStatus: (tokenOverride?: string | null) => Promise<void>;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProvider({ children }: { children: ReactNode }) {
  const [siteData, setSiteData] = useState<SiteData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem('smb_lang');
      return saved === 'ar' ? 'ar' : 'en';
    } catch {
      return 'en';
    }
  });

  const [route, setRoute] = useState<PageRoute>(() => parseRoute(window.location.pathname));
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quotePreset, setQuotePreset] = useState<QuotePreset>({});

  // Persist admin session token in localStorage so the signed-in admin can preview
  // the full live frontend across page refreshes and new tabs (cleared on logout / 401).
  const [adminToken, setAdminTokenState] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem('smb_admin_token');
    } catch {
      return null;
    }
  });
  const [adminAuth, setAdminAuth] = useState<AdminAuthState>({
    setupRequired: false,
    authenticated: false,
    envManaged: false,
    username: null,
  });

  const setAdminToken = useCallback((token: string | null) => {
    setAdminTokenState(token);
    try {
      if (token) {
        window.localStorage.setItem('smb_admin_token', token);
      } else {
        window.localStorage.removeItem('smb_admin_token');
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem('smb_lang', next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'ar' : 'en');
  }, [lang, setLang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const onPopState = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((next: PageRoute) => {
    const targetPath = ROUTE_PATHS[next];
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const refreshSiteData = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/site', { cache: 'no-store' });
      if (!res.ok) throw new Error('Unable to load company data.');
      const json = (await res.json()) as SiteData;
      setSiteData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load company data.');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAdminStatus = useCallback(
    async (tokenOverride?: string | null) => {
      const token = tokenOverride !== undefined ? tokenOverride : adminToken;
      try {
        const res = await fetch('/api/admin/status', {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          cache: 'no-store',
        });
        if (!res.ok) return;
        const json = (await res.json()) as AdminAuthState;
        setAdminAuth(json);
        if (!json.authenticated && token) {
          setAdminToken(null);
        }
      } catch {
        // Ignore transient status failures
      }
    },
    [adminToken],
  );

  useEffect(() => {
    refreshSiteData();
  }, [refreshSiteData]);

  useEffect(() => {
    if (adminToken) {
      refreshAdminStatus(adminToken);
    }
    // Only check persisted token on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openQuote = useCallback((preset?: QuotePreset) => {
    setQuotePreset(preset ?? {});
    setQuoteOpen(true);
  }, []);

  const closeQuote = useCallback(() => {
    setQuoteOpen(false);
  }, []);

  const value = useMemo<SiteContextValue>(
    () => ({
      siteData,
      loading,
      error,
      lang,
      isRtl: lang === 'ar',
      setLang,
      toggleLang,
      route,
      navigate,
      refreshSiteData,
      quoteOpen,
      quotePreset,
      openQuote,
      closeQuote,
      adminToken,
      setAdminToken,
      adminAuth,
      refreshAdminStatus,
    }),
    [
      siteData,
      loading,
      error,
      lang,
      setLang,
      toggleLang,
      route,
      navigate,
      refreshSiteData,
      quoteOpen,
      quotePreset,
      openQuote,
      closeQuote,
      adminToken,
      adminAuth,
      refreshAdminStatus,
    ],
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}
