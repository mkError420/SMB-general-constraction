export type Language = 'en' | 'ar';

export interface ComingSoonSettings {
  enabled: boolean;
  badgeEn: string;
  badgeAr: string;
  titleEn: string;
  titleAr: string;
  subtitleEn: string;
  subtitleAr: string;
  launchDate: string;
  contactNoteEn: string;
  contactNoteAr: string;
  showCountdown: boolean;
  showContact: boolean;
  showNotifyForm: boolean;
}

export interface SiteSettings {
  companyNameEn: string;
  companyNameAr: string;
  shortNameEn: string;
  shortNameAr: string;
  taglineEn: string;
  taglineAr: string;
  establishedYear: string;
  crNumber: string;
  unifiedNumber: string;
  vatNumber: string;
  chamberNo: string;
  aramcoVendorCode: string;
  aramcoRefNo: string;
  primaryPhone: string;
  secondaryPhone: string;
  primaryEmail: string;
  website: string;
  addressEn: string;
  addressAr: string;
  poBox: string;
  heroTitleEn: string;
  heroTitleAr: string;
  heroSubtitleEn: string;
  heroSubtitleAr: string;
  heroCtaEn: string;
  heroCtaAr: string;
  prospectusUrl: string;
  ownerNameEn: string;
  ownerNameAr: string;
  ownerTitleEn: string;
  ownerTitleAr: string;
  ownerStatementEn: string[];
  ownerStatementAr: string[];
  logoUrl?: string;
  logoLightUrl?: string;
  loginBgImageUrl?: string;
  comingSoon?: ComingSoonSettings;
}

export interface ServiceItem {
  id: string;
  order: number;
  code: string;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  highlightsEn: string[];
  highlightsAr: string[];
  imageUrl: string;
  active: boolean;
}

export interface ManpowerRole {
  id: string;
  nameEn: string;
  nameAr: string;
  available: boolean;
}

export interface ManpowerCategory {
  id: string;
  order: number;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  roles: ManpowerRole[];
}

export interface CertificationItem {
  id: string;
  order: number;
  titleEn: string;
  titleAr: string;
  issuerEn: string;
  issuerAr: string;
  certificateNumber: string;
  issueDate: string;
  expiryDate: string;
  scopeEn: string;
  scopeAr: string;
  imageUrl: string;
  category: 'government' | 'aramco' | 'iso' | 'chamber';
}

export interface TeamMember {
  id: string;
  order: number;
  name: string;
  roleEn: string;
  roleAr: string;
  phone: string;
  email: string;
}

export interface ClientItem {
  id: string;
  order: number;
  nameEn: string;
  nameAr: string;
  sectorEn: string;
  sectorAr: string;
  descriptionEn: string;
  descriptionAr: string;
  logoUrl: string;
  websiteUrl: string;
  active: boolean;
}

export interface PillarItem {
  id: string;
  titleEn: string;
  titleAr: string;
  bodyEn: string;
  bodyAr: string;
}

export interface ContentSections {
  aboutEn: string[];
  aboutAr: string[];
  visionEn: string;
  visionAr: string;
  missionEn: string;
  missionAr: string;
  whyChooseUsEn: string[];
  whyChooseUsAr: string[];
  strengthsEn: string[];
  strengthsAr: string[];
  innovationIntroEn: string;
  innovationIntroAr: string;
  innovationPillars: PillarItem[];
  solutionsBodyEn: string;
  solutionsBodyAr: string;
  solutionsHighlights: PillarItem[];
  hseHeadlineEn: string;
  hseHeadlineAr: string;
  hseBodyEn: string;
  hseBodyAr: string;
  hsePointsEn: string[];
  hsePointsAr: string[];
  conclusionEn: string;
  conclusionAr: string;
  manpowerNoteEn: string;
  manpowerNoteAr: string;
  aboutBannerEyebrowEn?: string;
  aboutBannerEyebrowAr?: string;
  aboutBannerTitleEn?: string;
  aboutBannerTitleAr?: string;
  aboutBannerImageUrl?: string;
  aboutShowTeam?: boolean;
  aboutTeamTitleEn?: string;
  aboutTeamTitleAr?: string;
  aboutTeamSubtitleEn?: string;
  aboutTeamSubtitleAr?: string;
  clientsBannerEyebrowEn?: string;
  clientsBannerEyebrowAr?: string;
  clientsBannerTitleEn?: string;
  clientsBannerTitleAr?: string;
  clientsBannerSubtitleEn?: string;
  clientsBannerSubtitleAr?: string;
}

export type InquiryStatus = 'new' | 'in_progress' | 'responded' | 'closed';

export interface InquiryItem {
  id: string;
  createdAt: string;
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  serviceType: string;
  tradeOrCategory: string;
  headcount: string;
  message: string;
  status: InquiryStatus;
  adminNote: string;
}

export type SeoPageKey =
  | 'home'
  | 'about'
  | 'services'
  | 'manpower'
  | 'certifications'
  | 'clients'
  | 'contact';

export interface PageSeoConfig {
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  keywordsEn: string;
  keywordsAr: string;
}

export interface SeoSettings {
  siteUrl: string;
  defaultTitleEn: string;
  defaultTitleAr: string;
  defaultDescriptionEn: string;
  defaultDescriptionAr: string;
  defaultKeywordsEn: string;
  defaultKeywordsAr: string;
  ogImageUrl: string;
  twitterHandle: string;
  googleVerification: string;
  bingVerification: string;
  robotsIndex: boolean;
  pages: Partial<Record<SeoPageKey, PageSeoConfig>>;
}

export interface SiteData {
  settings: SiteSettings;
  services: ServiceItem[];
  manpowerCategories: ManpowerCategory[];
  certifications: CertificationItem[];
  team: TeamMember[];
  clients?: ClientItem[];
  sections: ContentSections;
  seo?: SeoSettings;
  updatedAt: string;
}

export type AdminPermission =
  | 'overview'
  | 'inquiries'
  | 'comingSoon'
  | 'settings'
  | 'seo'
  | 'about'
  | 'services'
  | 'manpower'
  | 'certifications'
  | 'clients'
  | 'team'
  | 'sections'
  | 'roles'
  | 'security';

export interface AdminRole {
  id: string;
  name: string;
  description: string;
  permissions: AdminPermission[];
  isSystem: boolean;
  userCount?: number;
}

export interface AdminUser {
  id: number;
  username: string;
  roleId: string;
  roleName: string;
  createdAt: string;
}

export interface AdminAuthState {
  setupRequired: boolean;
  authenticated: boolean;
  envManaged: boolean;
  username: string | null;
  roleId?: string | null;
  roleName?: string | null;
  permissions?: AdminPermission[];
}

export type PageRoute =
  | 'home'
  | 'about'
  | 'services'
  | 'manpower'
  | 'certifications'
  | 'clients'
  | 'contact'
  | 'admin';
