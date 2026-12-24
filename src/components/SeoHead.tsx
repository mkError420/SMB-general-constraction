import { useEffect } from 'react';
import { useSite } from '../context/SiteContext';
import { mergeSeoSettings, SEO_PAGE_META } from '../utils/seoDefaults';
import type { SeoPageKey } from '../types/smb';

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setLink(rel: string, href: string) {
  let el = document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function SeoHead() {
  const { siteData, route, lang } = useSite();

  useEffect(() => {
    const seo = mergeSeoSettings(siteData?.seo);
    const siteUrl = (seo.siteUrl || window.location.origin).replace(/\/+$/, '');
    const settings = siteData?.settings;

    if (route === 'admin') {
      document.title = 'Admin Dashboard | SMB Contracting';
      setMeta('name', 'robots', 'noindex, nofollow');
      return;
    }

    const pageKey = route as SeoPageKey;
    const pageMeta = SEO_PAGE_META.find((p) => p.key === pageKey);
    const pageSeo = seo.pages[pageKey];
    const isAr = lang === 'ar';

    const title =
      (isAr ? pageSeo?.titleAr : pageSeo?.titleEn) ||
      (isAr ? seo.defaultTitleAr : seo.defaultTitleEn) ||
      (isAr ? settings?.companyNameAr : settings?.companyNameEn) ||
      'SMB General Contracting Est.';

    const description =
      (isAr ? pageSeo?.descriptionAr : pageSeo?.descriptionEn) ||
      (isAr ? seo.defaultDescriptionAr : seo.defaultDescriptionEn) ||
      '';

    const keywords =
      (isAr ? pageSeo?.keywordsAr : pageSeo?.keywordsEn) ||
      (isAr ? seo.defaultKeywordsAr : seo.defaultKeywordsEn) ||
      '';

    const canonicalUrl = `${siteUrl}${pageMeta?.path === '/' ? '/' : pageMeta?.path ?? '/'}`;
    const rawOg = seo.ogImageUrl || '/assets/smb/hero-refinery.jpg';
    const ogImage = rawOg.startsWith('http') ? rawOg : `${siteUrl}${rawOg.startsWith('/') ? '' : '/'}${rawOg}`;

    document.title = title;
    setMeta('name', 'description', description);
    setMeta('name', 'keywords', keywords);
    setMeta('name', 'robots', seo.robotsIndex ? 'index, follow' : 'noindex, nofollow');
    setLink('canonical', canonicalUrl);

    // Open Graph
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:site_name', settings?.shortNameEn || 'SMB Contracting');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', canonicalUrl);
    setMeta('property', 'og:image', ogImage);
    setMeta('property', 'og:locale', isAr ? 'ar_SA' : 'en_US');

    // Twitter Cards
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', ogImage);
    setMeta('name', 'twitter:site', seo.twitterHandle ? `@${seo.twitterHandle.replace(/^@/, '')}` : '');

    // Search Engine Verification
    setMeta('name', 'google-site-verification', seo.googleVerification || '');
    setMeta('name', 'msvalidate.01', seo.bingVerification || '');

    // JSON-LD Structured Data (Organization / GeneralContractor)
    const ldId = 'smb-json-ld';
    let script = document.getElementById(ldId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = ldId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'GeneralContractor',
      name: settings?.companyNameEn || 'Suliman Muhammed Saleh Almurays General Cont. Est.',
      alternateName: settings?.companyNameAr || undefined,
      url: siteUrl,
      logo: settings?.logoUrl
        ? settings.logoUrl.startsWith('http')
          ? settings.logoUrl
          : `${siteUrl}${settings.logoUrl.startsWith('/') ? '' : '/'}${settings.logoUrl}`
        : `${siteUrl}/assets/smb/smb-logo.png`,
      image: ogImage,
      description,
      foundingDate: settings?.establishedYear || '2003',
      telephone: settings?.primaryPhone || undefined,
      email: settings?.primaryEmail || undefined,
      address: settings?.addressEn
        ? {
            '@type': 'PostalAddress',
            streetAddress: settings.addressEn,
            addressLocality: 'Al Jubail',
            postalCode: settings.poBox || '35514',
            addressCountry: 'SA',
          }
        : undefined,
      areaServed: {
        '@type': 'Country',
        name: 'Saudi Arabia',
      },
      hasOfferCatalog:
        siteData?.services && siteData.services.length > 0
          ? {
              '@type': 'OfferCatalog',
              name: 'Industrial Contracting & Manpower Services',
              itemListElement: siteData.services
                .filter((s) => s.active)
                .map((s) => ({
                  '@type': 'Offer',
                  itemOffered: {
                    '@type': 'Service',
                    name: s.titleEn,
                    description: s.descriptionEn,
                  },
                })),
            }
          : undefined,
    };
    script.textContent = JSON.stringify(structuredData);
  }, [siteData, route, lang]);

  return null;
}
