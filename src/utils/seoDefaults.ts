import type { PageSeoConfig, SeoPageKey, SeoSettings } from '../types/smb';

export const SEO_PAGE_META: { key: SeoPageKey; label: string; path: string }[] = [
  { key: 'home', label: 'Home', path: '/' },
  { key: 'about', label: 'About Us', path: '/about' },
  { key: 'services', label: 'Services', path: '/services' },
  { key: 'manpower', label: 'Manpower Trades', path: '/manpower' },
  { key: 'certifications', label: 'Documents & ISO', path: '/certifications' },
  { key: 'clients', label: 'Our Clients', path: '/clients' },
  { key: 'contact', label: 'Contact', path: '/contact' },
];

export const DEFAULT_PAGE_SEO: Record<SeoPageKey, PageSeoConfig> = {
  home: {
    titleEn: 'SMB General Contracting Est. | Manpower & Industrial Support KSA',
    titleAr: 'مؤسسة سليمان المريس للمقاولات العامة | توريد العمالة والدعم الصناعي',
    descriptionEn:
      'Saudi Aramco registered manpower supply, equipment rental, materials supply, and transportation services in Al Jubail, Saudi Arabia since 2003.',
    descriptionAr:
      'توريد الأيدي العاملة، تأجير المعدات، توريد المواد، وخدمات النقل الصناعي في الجبيل، المملكة العربية السعودية منذ عام 2003.',
    keywordsEn: 'SMB Contracting, manpower supply Saudi Arabia, Jubail contracting, Saudi Aramco vendor',
    keywordsAr: 'إس إم بي للمقاولات, توريد العمالة السعودية, مقاولات الجبيل, مورد أرامكو',
  },
  about: {
    titleEn: 'About Us | SMB General Contracting Est. — Al Jubail',
    titleAr: 'عن المؤسسة | مؤسسة سليمان المريس للمقاولات العامة',
    descriptionEn:
      'Learn about SMB General Contracting Est., established in 2003 in Al Jubail with over two decades of contracting, vision, mission, and leadership.',
    descriptionAr:
      'تعرف على مؤسسة سليمان محمد صالح المريس للمقاولات العامة التي تأسست عام 2003 في الجبيل وخبرتها في قطاع المقاولات والعمالة.',
    keywordsEn: 'about SMB contracting, Al Jubail company profile, Saudi Aramco approved contractor',
    keywordsAr: 'عن إس إم بي, ملف الشركة, مقاول معتمد لدى أرامكو',
  },
  services: {
    titleEn: 'Our Services | Manpower, Equipment, Materials & Transport — SMB',
    titleAr: 'خدماتنا | توريد العمالة والمعدات والمواد والنقل — إس إم بي',
    descriptionEn:
      'Explore SMB services: skilled manpower supply, industrial equipment rental, construction materials supply, and safe transportation across Saudi Arabia.',
    descriptionAr:
      'استعرض خدماتنا: توريد الأيدي العاملة الماهرة، تأجير المعدات الصناعية، توريد مواد البناء، وحلول النقل واللوجستيات في المملكة.',
    keywordsEn: 'industrial services KSA, equipment rental Jubail, materials supply Saudi Arabia, transportation supply',
    keywordsAr: 'خدمات صناعية السعودية, تأجير معدات الجبيل, توريد مواد, خدمات النقل',
  },
  manpower: {
    titleEn: 'Available Manpower Trades | Certified Workforce — SMB Contracting',
    titleAr: 'القوى العاملة المتاحة | كوادر فنية ومعتمدة — إس إم بي للمقاولات',
    descriptionEn:
      'Browse certified skilled, semi-skilled, and general manpower categories including engineers, welders, electricians, riggers, and safety officers.',
    descriptionAr:
      'تصفح فئات القوى العاملة الماهرة وشبه الماهرة والعامة بما في ذلك المهندسين واللحامين والكهربائيين ومسؤولي السلامة.',
    keywordsEn: 'manpower trades Saudi Arabia, welders supply Jubail, certified riggers KSA, civil workforce',
    keywordsAr: 'تخصصات العمالة السعودية, لحامين الجبيل, فنيين معتمدين, قوى عاملة',
  },
  certifications: {
    titleEn: 'Official Documents & ISO Certifications | SMB Contracting',
    titleAr: 'الوثائق الرسمية وشهادات الأيزو | إس إم بي للمقاولات',
    descriptionEn:
      'View verified Saudi Aramco vendor registration, CR, VAT, Asharqia Chamber, and ISO 9001, 14001 & 45001 certifications for SMB General Contracting Est.',
    descriptionAr:
      'اطلع على السجل التجاري والرقم الضريبي واعتماد أرامكو السعودية وغرفة الشرقية وشهادات الأيزو المعتمدة لدى المؤسسة.',
    keywordsEn: 'ISO 9001 Saudi Arabia, ISO 45001 Jubail, Aramco vendor certificate, CR verification',
    keywordsAr: 'شهادة أيزو 9001, اعتماد أرامكو, السجل التجاري, شهادات رسمية',
  },
  clients: {
    titleEn: 'Our Clients | Trusted Partners Across Saudi Arabia — SMB',
    titleAr: 'عملاؤنا | شركاء النجاح في المملكة العربية السعودية — إس إم بي',
    descriptionEn:
      'Discover leading industrial, oil & gas, petrochemical, and contracting organizations that trust SMB General Contracting Est. for workforce and project support.',
    descriptionAr:
      'تعرف على أبرز الشركات الصناعية ومشاريع الطاقة والمقاولات التي تثق بمؤسسة إس إم بي لتوريد القوى العاملة والدعم الصناعي.',
    keywordsEn: 'SMB clients, industrial partners KSA, oil and gas clients Jubail',
    keywordsAr: 'عملاء إس إم بي, شركاء النجاح, شركات الجبيل الصناعية',
  },
  contact: {
    titleEn: 'Contact Us | Request a Quote — SMB General Contracting Est.',
    titleAr: 'اتصل بنا | اطلب عرض سعر — مؤسسة إس إم بي للمقاولات',
    descriptionEn:
      'Contact SMB General Contracting Est. in Al Jubail, Saudi Arabia. Call, email, or submit an online RFQ for manpower, equipment, materials, or transport.',
    descriptionAr:
      'تواصل مع مؤسسة إس إم بي للمقاولات العامة في الجبيل. اتصل بنا أو أرسل طلب عرض سعر لتوريد العمالة أو المعدات أو المواد.',
    keywordsEn: 'contact SMB contracting, request manpower quote Jubail, RFQ Saudi Arabia',
    keywordsAr: 'التواصل مع إس إم بي, طلب عرض سعر, الجبيل السعودية',
  },
};

export const DEFAULT_SEO_SETTINGS: SeoSettings = {
  siteUrl: 'https://smbarabian.com',
  defaultTitleEn: 'SMB General Contracting Est. | Manpower & Industrial Support KSA',
  defaultTitleAr: 'مؤسسة سليمان المريس للمقاولات العامة | توريد العمالة والدعم الصناعي',
  defaultDescriptionEn:
    'Saudi Aramco registered manpower supply, equipment rental, materials supply, and transportation services in Al Jubail, Kingdom of Saudi Arabia since 2003.',
  defaultDescriptionAr:
    'مؤسسة سليمان محمد صالح المريس للمقاولات العامة — توريد الأيدي العاملة وتأجير المعدات وتوريد المواد والنقل في الجبيل منذ عام 2003.',
  defaultKeywordsEn:
    'SMB Contracting, manpower supply Saudi Arabia, Jubail contracting, Saudi Aramco vendor, equipment rental KSA',
  defaultKeywordsAr:
    'إس إم بي للمقاولات, توريد العمالة السعودية, مقاولات الجبيل, مورد أرامكو, تأجير معدات',
  ogImageUrl: '/assets/smb/hero-refinery.jpg',
  twitterHandle: '',
  googleVerification: '',
  bingVerification: '',
  robotsIndex: true,
  pages: DEFAULT_PAGE_SEO,
};

export function mergeSeoSettings(incoming?: Partial<SeoSettings>): SeoSettings {
  const mergedPages: Partial<Record<SeoPageKey, PageSeoConfig>> = {};
  for (const { key } of SEO_PAGE_META) {
    mergedPages[key] = {
      ...DEFAULT_PAGE_SEO[key],
      ...(incoming?.pages?.[key] ?? {}),
    };
  }
  return {
    ...DEFAULT_SEO_SETTINGS,
    ...(incoming ?? {}),
    pages: mergedPages,
  };
}
