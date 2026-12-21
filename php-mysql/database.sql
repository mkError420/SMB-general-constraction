-- SMB General Contracting Est. - MySQL 8.0+ Bilingual Schema & Seed
-- Target Database: smbarabi_manpower
-- In cPanel phpMyAdmin, select `smbarabi_manpower` first and then import this file.
-- (Uncomment the two lines below only if importing via CLI with CREATE DATABASE privileges.)
-- CREATE DATABASE IF NOT EXISTS smbarabi_manpower CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE smbarabi_manpower;

CREATE TABLE IF NOT EXISTS admin_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(60) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS site_settings (
  id INT PRIMARY KEY DEFAULT 1,
  company_name_en VARCHAR(240) NOT NULL,
  company_name_ar VARCHAR(240) NOT NULL,
  short_name_en VARCHAR(80) NOT NULL,
  short_name_ar VARCHAR(80) NOT NULL,
  tagline_en VARCHAR(200) NOT NULL,
  tagline_ar VARCHAR(200) NOT NULL,
  established_year VARCHAR(12) NOT NULL,
  cr_number VARCHAR(60) NOT NULL,
  unified_number VARCHAR(60) NOT NULL,
  vat_number VARCHAR(60) NOT NULL,
  chamber_no VARCHAR(60) NOT NULL,
  aramco_vendor_code VARCHAR(60) NOT NULL,
  aramco_ref_no VARCHAR(60) NOT NULL,
  primary_phone VARCHAR(60) NOT NULL,
  secondary_phone VARCHAR(60) NOT NULL,
  primary_email VARCHAR(160) NOT NULL,
  website VARCHAR(160) NOT NULL,
  address_en VARCHAR(300) NOT NULL,
  address_ar VARCHAR(300) NOT NULL,
  po_box VARCHAR(40) NOT NULL,
  hero_title_en VARCHAR(220) NOT NULL,
  hero_title_ar VARCHAR(220) NOT NULL,
  hero_subtitle_en TEXT NOT NULL,
  hero_subtitle_ar TEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS services (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sort_order INT NOT NULL DEFAULT 1,
  code VARCHAR(10) NOT NULL,
  title_en VARCHAR(160) NOT NULL,
  title_ar VARCHAR(160) NOT NULL,
  description_en TEXT NOT NULL,
  description_ar TEXT NOT NULL,
  highlights_en JSON NULL,
  highlights_ar JSON NULL,
  image_url VARCHAR(400) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS manpower_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sort_order INT NOT NULL DEFAULT 1,
  title_en VARCHAR(140) NOT NULL,
  title_ar VARCHAR(140) NOT NULL,
  description_en VARCHAR(400) NOT NULL,
  description_ar VARCHAR(400) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS manpower_roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  name_en VARCHAR(180) NOT NULL,
  name_ar VARCHAR(180) NOT NULL,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_role_category FOREIGN KEY (category_id) REFERENCES manpower_categories(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS certifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sort_order INT NOT NULL DEFAULT 1,
  category ENUM('government','aramco','iso','chamber') NOT NULL DEFAULT 'iso',
  title_en VARCHAR(200) NOT NULL,
  title_ar VARCHAR(200) NOT NULL,
  issuer_en VARCHAR(200) NOT NULL,
  issuer_ar VARCHAR(200) NOT NULL,
  certificate_number VARCHAR(100) NOT NULL,
  issue_date VARCHAR(60) NOT NULL,
  expiry_date VARCHAR(60) NOT NULL,
  scope_en VARCHAR(600) NOT NULL,
  scope_ar VARCHAR(600) NOT NULL,
  image_url VARCHAR(400) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS team_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sort_order INT NOT NULL DEFAULT 1,
  name VARCHAR(140) NOT NULL,
  role_en VARCHAR(140) NOT NULL,
  role_ar VARCHAR(140) NOT NULL,
  phone VARCHAR(60) NOT NULL,
  email VARCHAR(160) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inquiries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ref_code VARCHAR(32) NOT NULL UNIQUE,
  full_name VARCHAR(160) NOT NULL,
  company_name VARCHAR(200) NULL,
  email VARCHAR(200) NOT NULL,
  phone VARCHAR(60) NOT NULL,
  service_type VARCHAR(120) NOT NULL,
  trade_or_category VARCHAR(200) NULL,
  headcount VARCHAR(60) NULL,
  message TEXT NOT NULL,
  status ENUM('new','in_progress','responded','closed') NOT NULL DEFAULT 'new',
  admin_note TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO site_settings (
  id, company_name_en, company_name_ar, short_name_en, short_name_ar,
  tagline_en, tagline_ar, established_year, cr_number, unified_number,
  vat_number, chamber_no, aramco_vendor_code, aramco_ref_no,
  primary_phone, secondary_phone, primary_email, website,
  address_en, address_ar, po_box,
  hero_title_en, hero_title_ar, hero_subtitle_en, hero_subtitle_ar
) VALUES (
  1,
  'Suliman Muhammed Saleh Almurays General Cont. Est.',
  'مؤسسة سليمان محمد صالح المريس للمقاولات العامة',
  'SMB Contracting',
  'إس إم بي للمقاولات',
  'Fueling the Future, Powering Progress',
  'نغذي المستقبل، ونقود التقدم',
  '2003',
  '2512005213',
  '7012095043',
  '300914792100003',
  '1070822',
  '10114827',
  '0012217',
  '+966 57 972 2886',
  '+966 53 924 0786',
  'smbsulaimanalmurays@gmail.com',
  'www.smbarc.com',
  'Jubail City Center, behind Jubail Mosque, Al Jubail 35514, Kingdom of Saudi Arabia',
  'وسط مدينة الجبيل، خلف مسجد الجبيل، الجبيل 35514، المملكة العربية السعودية',
  '8450',
  'Reliable Manpower & Industrial Contracting Across Saudi Arabia',
  'توريد الأيدي العاملة والمقاولات الصناعية الموثوقة في جميع أنحاء المملكة',
  'Established in 2003 in Al Jubail and registered as a Saudi Aramco approved service provider.',
  'تأسست عام 2003 في الجبيل ومعتمدة كمورد خدمات لدى أرامكو السعودية.'
) ON DUPLICATE KEY UPDATE id = id;

INSERT INTO services (sort_order, code, title_en, title_ar, description_en, description_ar, image_url) VALUES
(1, '01', 'Manpower Supply', 'توريد الأيدي العاملة', 'Skilled, semi-skilled, and general workforce supply under direct sponsorship.', 'توفير الكوادر الماهرة وشبه الماهرة والعامة تحت كفالتنا المباشرة.', '/assets/smb/hero-refinery.jpg'),
(2, '02', 'Equipment Rental', 'تأجير المعدات والآليات', 'Well-maintained industrial machinery and tools for project operations.', 'تأجير الآليات الصناعية وأدوات المواقع بحالة فنية ممتازة.', '/assets/smb/services-offshore.jpg'),
(3, '03', 'Materials Supply', 'توريد المواد الصناعية والإنشائية', 'Quality-verified construction and industrial materials delivered on schedule.', 'توريد مواد البناء والمستهلكات الصناعية المعتمدة وتسليمها في موعدها.', '/assets/smb/innovation-engineers.jpg'),
(4, '04', 'Transportation Supply', 'خدمات النقل واللوجستيات', 'Safe logistics support for manpower, materials, and equipment across KSA.', 'حلول نقل ولوجستيات آمنة للقوى العاملة والمواد والمعدات في المملكة.', '/assets/smb/about-pumpjack.jpg');

INSERT INTO team_members (sort_order, name, role_en, role_ar, phone, email) VALUES
(1, 'MD. MAHABUB', 'Business Development Manager', 'مدير تطوير الأعمال', '+966 53 546 7806', 'info@smbcont.com'),
(2, 'BABU KHALASHI', 'Business Coordinator', 'منسق الأعمال', '+966 53 924 0786', 'babukhalashi@smbcont.com'),
(3, 'ARAFAT H. TAMIM', 'Marketing Manager', 'مدير التسويق', '+966 57 972 2886', 'tamim.hossain561@gmail.com'),
(4, 'MD. JOBAER ISLAM', 'Admin', 'المسؤول الإداري', '+966 53 924 0786', 'smbsulaimanalmurays@gmail.com');
