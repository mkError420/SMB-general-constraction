# SMB General Contracting Est. — PHP & MySQL Deployment Package

This folder provides a ready-to-deploy **PHP 8+ / MySQL 8+** backend counterpart for traditional cPanel, Apache, Nginx, or XAMPP hosting (usable with HTML, Tailwind CSS CDN, and jQuery `$.ajax`).

## Setup Steps

1. Import `database.sql` into phpMyAdmin or the MySQL CLI.
2. Configure environment variables on your server (do not commit passwords):
   - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`
3. Create your initial admin account using PHP's `password_hash`:
   ```php
   echo password_hash('YOUR_STRONG_PASSWORD', PASSWORD_DEFAULT);
   ```
   Insert the generated hash into `admin_users`.
4. Upload `config.php`, `api.php`, and the extracted images inside `public/assets/smb/` to your web host.
5. Call endpoints from jQuery:
   ```js
   $.getJSON('/api.php?resource=site', function(data) {
     console.log(data.settings, data.services);
   });
   ```
