<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$requestUri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = preg_replace('#/+#', '/', $requestUri);

// Allow overriding path via ?_route=... (fallback for certain Apache configs)
if (isset($_GET['_route']) && is_string($_GET['_route']) && $_GET['_route'] !== '') {
    $path = '/api/' . ltrim($_GET['_route'], '/');
}

// Strip trailing slash except root
if ($path !== '/' && str_ends_with($path, '/')) {
    $path = rtrim($path, '/');
}

$pdo = get_pdo();
ensure_runtime_tables($pdo);

// Backward-compatible ?resource=... mode if called directly as /api.php?resource=site
if (($path === '/api.php' || str_ends_with($path, '/api.php')) && isset($_GET['resource'])) {
    $resource = (string)$_GET['resource'];
    if ($resource === 'site' && $method === 'GET') {
        json_response(load_site_data($pdo));
    }
    if ($resource === 'inquiries' && $method === 'POST') {
        handle_create_inquiry($pdo);
    }
    if ($resource === 'login' && $method === 'POST') {
        handle_admin_login($pdo);
    }
    if ($resource === 'inquiries' && $method === 'GET') {
        require_admin($pdo);
        json_response(['items' => load_inquiries($pdo)]);
    }
}

// --- Dynamic SEO Endpoints (robots.txt & sitemap.xml) ---
if ($path === '/robots.txt' && $method === 'GET') {
    $site = load_site_data($pdo);
    $seo = isset($site['seo']) && is_array($site['seo']) ? $site['seo'] : [];
    $siteUrl = rtrim((string)($seo['siteUrl'] ?? 'https://smbarabian.com'), '/');
    $allowIndex = !array_key_exists('robotsIndex', $seo) || (bool)$seo['robotsIndex'];
    header('Content-Type: text/plain; charset=utf-8');
    if ($allowIndex) {
        echo "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: {$siteUrl}/sitemap.xml\n";
    } else {
        echo "User-agent: *\nDisallow: /\n";
    }
    exit;
}

if ($path === '/sitemap.xml' && $method === 'GET') {
    $site = load_site_data($pdo);
    $seo = isset($site['seo']) && is_array($site['seo']) ? $site['seo'] : [];
    $siteUrl = rtrim((string)($seo['siteUrl'] ?? 'https://smbarabian.com'), '/');
    $lastmod = substr((string)($site['updatedAt'] ?? gmdate('Y-m-d')), 0, 10);
    $routes = [
        ['/', '1.0', 'weekly'],
        ['/about', '0.9', 'monthly'],
        ['/services', '0.9', 'weekly'],
        ['/manpower', '0.8', 'weekly'],
        ['/certifications', '0.8', 'monthly'],
        ['/clients', '0.8', 'weekly'],
        ['/contact', '0.9', 'monthly'],
    ];
    header('Content-Type: application/xml; charset=utf-8');
    echo "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
    echo "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
    foreach ($routes as [$rPath, $priority, $freq]) {
        $loc = htmlspecialchars($siteUrl . $rPath, ENT_XML1, 'UTF-8');
        echo "  <url>\n";
        echo "    <loc>{$loc}</loc>\n";
        echo "    <lastmod>{$lastmod}</lastmod>\n";
        echo "    <changefreq>{$freq}</changefreq>\n";
        echo "    <priority>{$priority}</priority>\n";
        echo "  </url>\n";
    }
    echo "</urlset>\n";
    exit;
}

// --- Public routes ---
if ($path === '/api/site' && $method === 'GET') {
    json_response(load_site_data($pdo));
}

if ($path === '/api/inquiries' && $method === 'POST') {
    handle_create_inquiry($pdo);
}

// --- Admin Auth routes ---
if ($path === '/api/admin/status' && $method === 'GET') {
    $session = get_active_session($pdo);
    json_response([
        'setupRequired' => false,
        'authenticated' => $session !== null,
        'envManaged' => false,
        'username' => $session['username'] ?? null,
        'roleId' => $session['roleId'] ?? null,
        'roleName' => $session['roleName'] ?? null,
        'permissions' => $session['permissions'] ?? [],
    ]);
}

if ($path === '/api/admin/setup' && $method === 'POST') {
    json_response(['error' => 'Admin account creation is disabled.'], 403);
}

if ($path === '/api/admin/login' && $method === 'POST') {
    handle_admin_login($pdo);
}

if ($path === '/api/admin/logout' && $method === 'POST') {
    $token = get_bearer_token();
    if ($token !== null) {
        $stmt = $pdo->prepare('DELETE FROM admin_sessions WHERE token = :t');
        $stmt->execute([':t' => $token]);
    }
    json_response(['ok' => true]);
}

if ($path === '/api/admin/password' && $method === 'PUT') {
    $session = require_admin($pdo);
    $body = read_json_body();
    $currentPassword = is_string($body['currentPassword'] ?? null) ? $body['currentPassword'] : '';
    $newPassword = is_string($body['newPassword'] ?? null) ? $body['newPassword'] : '';
    if (strlen($newPassword) < 8) {
        json_response(['error' => 'New password must be at least 8 characters long.'], 400);
    }
    $stmt = $pdo->prepare('SELECT id, password_hash FROM admin_users WHERE username = :u LIMIT 1');
    $stmt->execute([':u' => $session['username']]);
    $user = $stmt->fetch();
    if (!$user || !password_verify($currentPassword, $user['password_hash'])) {
        json_response(['error' => 'Current password is incorrect.'], 401);
    }
    $hash = password_hash($newPassword, PASSWORD_DEFAULT);
    $upd = $pdo->prepare('UPDATE admin_users SET password_hash = :p WHERE id = :id');
    $upd->execute([':p' => $hash, ':id' => $user['id']]);
    json_response(['ok' => true]);
}

// --- Admin Inquiries ---
if ($path === '/api/admin/inquiries' && $method === 'GET') {
    require_admin($pdo);
    json_response(load_inquiries($pdo));
}

if (preg_match('#^/api/admin/inquiries/([^/]+)$#', $path, $m)) {
    require_admin($pdo);
    $id = urldecode($m[1]);
    if ($method === 'PATCH') {
        $body = read_json_body();
        $stmt = $pdo->prepare('SELECT * FROM inquiries WHERE ref_code = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        if (!$row) {
            json_response(['error' => 'Inquiry not found.'], 404);
        }
        $allowed = ['new', 'in_progress', 'responded', 'closed'];
        $status = (is_string($body['status'] ?? null) && in_array($body['status'], $allowed, true))
            ? $body['status']
            : $row['status'];
        $note = array_key_exists('adminNote', $body) && is_string($body['adminNote'])
            ? clean_str($body['adminNote'], 2000)
            : (string)($row['admin_note'] ?? '');

        $upd = $pdo->prepare('UPDATE inquiries SET status = :s, admin_note = :n WHERE ref_code = :id');
        $upd->execute([':s' => $status, ':n' => $note, ':id' => $id]);

        $row['status'] = $status;
        $row['admin_note'] = $note;
        json_response(map_inquiry_row($row));
    }
    if ($method === 'DELETE') {
        $stmt = $pdo->prepare('DELETE FROM inquiries WHERE ref_code = :id');
        $stmt->execute([':id' => $id]);
        if ($stmt->rowCount() === 0) {
            json_response(['error' => 'Inquiry not found.'], 404);
        }
        json_response(['ok' => true]);
    }
}

// --- Admin SEO Settings ---
if ($path === '/api/admin/seo' && $method === 'PUT') {
    require_admin($pdo, 'seo');
    $site = load_site_data($pdo);
    $b = read_json_body();
    $prev = isset($site['seo']) && is_array($site['seo']) ? $site['seo'] : [];
    $siteUrl = rtrim(clean_str($b['siteUrl'] ?? ($prev['siteUrl'] ?? 'https://smbarabian.com'), 240), '/');
    if ($siteUrl !== '' && !str_starts_with($siteUrl, 'http://') && !str_starts_with($siteUrl, 'https://')) {
        $siteUrl = 'https://' . $siteUrl;
    }
    $pageKeys = ['home', 'about', 'services', 'manpower', 'certifications', 'clients', 'contact'];
    $pages = isset($prev['pages']) && is_array($prev['pages']) ? $prev['pages'] : [];
    if (isset($b['pages']) && is_array($b['pages'])) {
        foreach ($pageKeys as $pk) {
            if (isset($b['pages'][$pk]) && is_array($b['pages'][$pk])) {
                $p = $b['pages'][$pk];
                $pages[$pk] = [
                    'titleEn' => clean_str($p['titleEn'] ?? '', 200),
                    'titleAr' => clean_str($p['titleAr'] ?? '', 200),
                    'descriptionEn' => clean_str($p['descriptionEn'] ?? '', 400),
                    'descriptionAr' => clean_str($p['descriptionAr'] ?? '', 400),
                    'keywordsEn' => clean_str($p['keywordsEn'] ?? '', 400),
                    'keywordsAr' => clean_str($p['keywordsAr'] ?? '', 400),
                ];
            }
        }
    }
    $site['seo'] = [
        'siteUrl' => $siteUrl ?: 'https://smbarabian.com',
        'defaultTitleEn' => clean_str($b['defaultTitleEn'] ?? ($prev['defaultTitleEn'] ?? ''), 200),
        'defaultTitleAr' => clean_str($b['defaultTitleAr'] ?? ($prev['defaultTitleAr'] ?? ''), 200),
        'defaultDescriptionEn' => clean_str($b['defaultDescriptionEn'] ?? ($prev['defaultDescriptionEn'] ?? ''), 400),
        'defaultDescriptionAr' => clean_str($b['defaultDescriptionAr'] ?? ($prev['defaultDescriptionAr'] ?? ''), 400),
        'defaultKeywordsEn' => clean_str($b['defaultKeywordsEn'] ?? ($prev['defaultKeywordsEn'] ?? ''), 400),
        'defaultKeywordsAr' => clean_str($b['defaultKeywordsAr'] ?? ($prev['defaultKeywordsAr'] ?? ''), 400),
        'ogImageUrl' => sanitize_safe_url($b['ogImageUrl'] ?? ($prev['ogImageUrl'] ?? ''), '/assets/smb/hero-refinery.jpg'),
        'twitterHandle' => clean_str($b['twitterHandle'] ?? ($prev['twitterHandle'] ?? ''), 80),
        'googleVerification' => clean_str($b['googleVerification'] ?? ($prev['googleVerification'] ?? ''), 160),
        'bingVerification' => clean_str($b['bingVerification'] ?? ($prev['bingVerification'] ?? ''), 160),
        'robotsIndex' => isset($b['robotsIndex']) ? (bool)$b['robotsIndex'] : (bool)($prev['robotsIndex'] ?? true),
        'pages' => $pages,
    ];
    save_site_data($pdo, $site);
    json_response($site['seo']);
}

// --- Admin Settings ---
if ($path === '/api/admin/settings' && $method === 'PUT') {
    require_admin($pdo);
    $site = load_site_data($pdo);
    $b = read_json_body();
    $cur = $site['settings'];
    $strFields = [
        'companyNameEn' => 240, 'companyNameAr' => 240, 'shortNameEn' => 80, 'shortNameAr' => 80,
        'taglineEn' => 200, 'taglineAr' => 200, 'establishedYear' => 12, 'crNumber' => 60,
        'unifiedNumber' => 60, 'vatNumber' => 60, 'chamberNo' => 60, 'aramcoVendorCode' => 60,
        'aramcoRefNo' => 60, 'primaryPhone' => 60, 'secondaryPhone' => 60, 'primaryEmail' => 160,
        'website' => 160, 'addressEn' => 300, 'addressAr' => 300, 'poBox' => 40,
        'heroTitleEn' => 220, 'heroTitleAr' => 220, 'heroSubtitleEn' => 600, 'heroSubtitleAr' => 600,
        'heroCtaEn' => 60, 'heroCtaAr' => 60, 'ownerNameEn' => 160, 'ownerNameAr' => 160,
        'ownerTitleEn' => 160, 'ownerTitleAr' => 160,
    ];
    foreach ($strFields as $key => $max) {
        if (array_key_exists($key, $b)) {
            $cur[$key] = clean_str($b[$key], $max);
        }
    }
    if (array_key_exists('prospectusUrl', $b)) {
        $cur['prospectusUrl'] = sanitize_safe_url($b['prospectusUrl'], $cur['prospectusUrl'] ?? '');
    }
    if (array_key_exists('logoUrl', $b)) {
        $cur['logoUrl'] = sanitize_safe_url($b['logoUrl'], '/assets/smb/smb-logo.png');
    }
    if (array_key_exists('logoLightUrl', $b)) {
        $cur['logoLightUrl'] = sanitize_safe_url($b['logoLightUrl'], '/assets/smb/smb-logo-light.png');
    }
    if (array_key_exists('loginBgImageUrl', $b)) {
        $cur['loginBgImageUrl'] = sanitize_safe_url($b['loginBgImageUrl'], '/assets/smb/hero-refinery.jpg');
    }
    if (isset($b['ownerStatementEn']) && is_array($b['ownerStatementEn'])) {
        $cur['ownerStatementEn'] = clean_str_array($b['ownerStatementEn'], 12, 1500);
    }
    if (isset($b['ownerStatementAr']) && is_array($b['ownerStatementAr'])) {
        $cur['ownerStatementAr'] = clean_str_array($b['ownerStatementAr'], 12, 1500);
    }
    if (isset($b['comingSoon']) && is_array($b['comingSoon'])) {
        $cs = $b['comingSoon'];
        $prevCs = isset($cur['comingSoon']) && is_array($cur['comingSoon']) ? $cur['comingSoon'] : [];
        $cur['comingSoon'] = [
            'enabled' => isset($cs['enabled']) ? (bool)$cs['enabled'] : (bool)($prevCs['enabled'] ?? false),
            'badgeEn' => array_key_exists('badgeEn', $cs) ? clean_str($cs['badgeEn'], 80) : ($prevCs['badgeEn'] ?? 'Coming Soon'),
            'badgeAr' => array_key_exists('badgeAr', $cs) ? clean_str($cs['badgeAr'], 80) : ($prevCs['badgeAr'] ?? 'قريباً'),
            'titleEn' => array_key_exists('titleEn', $cs) ? clean_str($cs['titleEn'], 200) : ($prevCs['titleEn'] ?? 'Our New Website is Coming Soon'),
            'titleAr' => array_key_exists('titleAr', $cs) ? clean_str($cs['titleAr'], 200) : ($prevCs['titleAr'] ?? 'موقعنا الجديد قريباً'),
            'subtitleEn' => array_key_exists('subtitleEn', $cs) ? clean_str($cs['subtitleEn'], 600) : ($prevCs['subtitleEn'] ?? ''),
            'subtitleAr' => array_key_exists('subtitleAr', $cs) ? clean_str($cs['subtitleAr'], 600) : ($prevCs['subtitleAr'] ?? ''),
            'launchDate' => array_key_exists('launchDate', $cs) ? clean_str($cs['launchDate'], 40) : ($prevCs['launchDate'] ?? ''),
            'contactNoteEn' => array_key_exists('contactNoteEn', $cs) ? clean_str($cs['contactNoteEn'], 240) : ($prevCs['contactNoteEn'] ?? ''),
            'contactNoteAr' => array_key_exists('contactNoteAr', $cs) ? clean_str($cs['contactNoteAr'], 240) : ($prevCs['contactNoteAr'] ?? ''),
            'showCountdown' => isset($cs['showCountdown']) ? (bool)$cs['showCountdown'] : (bool)($prevCs['showCountdown'] ?? true),
            'showContact' => isset($cs['showContact']) ? (bool)$cs['showContact'] : (bool)($prevCs['showContact'] ?? true),
            'showNotifyForm' => isset($cs['showNotifyForm']) ? (bool)$cs['showNotifyForm'] : (bool)($prevCs['showNotifyForm'] ?? true),
        ];
    }
    $site['settings'] = $cur;
    save_site_data($pdo, $site);
    json_response($site['settings']);
}

// --- Admin Services ---
if ($path === '/api/admin/services' && $method === 'POST') {
    require_admin($pdo);
    $site = load_site_data($pdo);
    $b = read_json_body();
    $titleEn = clean_str($b['titleEn'] ?? '', 160);
    $titleAr = clean_str($b['titleAr'] ?? '', 160);
    if ($titleEn === '' && $titleAr === '') {
        json_response(['error' => 'Service title is required.'], 400);
    }
    $nextOrder = count($site['services']) + 1;
    $item = [
        'id' => make_id('srv'),
        'order' => is_numeric($b['order'] ?? null) ? (int)$b['order'] : $nextOrder,
        'code' => clean_str($b['code'] ?? '', 10) ?: str_pad((string)$nextOrder, 2, '0', STR_PAD_LEFT),
        'titleEn' => $titleEn ?: $titleAr,
        'titleAr' => $titleAr ?: $titleEn,
        'descriptionEn' => clean_str($b['descriptionEn'] ?? '', 1200),
        'descriptionAr' => clean_str($b['descriptionAr'] ?? '', 1200),
        'highlightsEn' => clean_str_array($b['highlightsEn'] ?? [], 10, 240),
        'highlightsAr' => clean_str_array($b['highlightsAr'] ?? [], 10, 240),
        'imageUrl' => sanitize_safe_url($b['imageUrl'] ?? '', '/assets/smb/services-offshore.jpg'),
        'active' => is_bool($b['active'] ?? null) ? $b['active'] : true,
    ];
    $site['services'][] = $item;
    usort($site['services'], fn($a, $z) => ($a['order'] ?? 0) <=> ($z['order'] ?? 0));
    save_site_data($pdo, $site);
    json_response($item, 201);
}

if (preg_match('#^/api/admin/services/([^/]+)$#', $path, $m)) {
    require_admin($pdo);
    $id = urldecode($m[1]);
    $site = load_site_data($pdo);
    $idx = find_index_by_id($site['services'], $id);
    if ($idx === -1) {
        json_response(['error' => 'Service not found.'], 404);
    }
    if ($method === 'PUT') {
        $b = read_json_body();
        $item = $site['services'][$idx];
        if (isset($b['order']) && is_numeric($b['order'])) $item['order'] = (int)$b['order'];
        if (array_key_exists('code', $b)) $item['code'] = clean_str($b['code'], 10) ?: $item['code'];
        if (array_key_exists('titleEn', $b)) $item['titleEn'] = clean_str($b['titleEn'], 160);
        if (array_key_exists('titleAr', $b)) $item['titleAr'] = clean_str($b['titleAr'], 160);
        if (array_key_exists('descriptionEn', $b)) $item['descriptionEn'] = clean_str($b['descriptionEn'], 1200);
        if (array_key_exists('descriptionAr', $b)) $item['descriptionAr'] = clean_str($b['descriptionAr'], 1200);
        if (isset($b['highlightsEn']) && is_array($b['highlightsEn'])) $item['highlightsEn'] = clean_str_array($b['highlightsEn'], 10, 240);
        if (isset($b['highlightsAr']) && is_array($b['highlightsAr'])) $item['highlightsAr'] = clean_str_array($b['highlightsAr'], 10, 240);
        if (array_key_exists('imageUrl', $b)) $item['imageUrl'] = sanitize_safe_url($b['imageUrl'], $item['imageUrl']);
        if (isset($b['active']) && is_bool($b['active'])) $item['active'] = $b['active'];
        $site['services'][$idx] = $item;
        usort($site['services'], fn($a, $z) => ($a['order'] ?? 0) <=> ($z['order'] ?? 0));
        save_site_data($pdo, $site);
        json_response($item);
    }
    if ($method === 'DELETE') {
        array_splice($site['services'], $idx, 1);
        save_site_data($pdo, $site);
        json_response(['ok' => true]);
    }
}

// --- Admin Manpower Categories ---
if ($path === '/api/admin/manpower/categories' && $method === 'POST') {
    require_admin($pdo);
    $site = load_site_data($pdo);
    $b = read_json_body();
    $titleEn = clean_str($b['titleEn'] ?? '', 140);
    $titleAr = clean_str($b['titleAr'] ?? '', 140);
    if ($titleEn === '' && $titleAr === '') {
        json_response(['error' => 'Category title is required.'], 400);
    }
    $cat = [
        'id' => make_id('cat'),
        'order' => count($site['manpowerCategories']) + 1,
        'titleEn' => $titleEn ?: $titleAr,
        'titleAr' => $titleAr ?: $titleEn,
        'descriptionEn' => clean_str($b['descriptionEn'] ?? '', 400),
        'descriptionAr' => clean_str($b['descriptionAr'] ?? '', 400),
        'roles' => [],
    ];
    $site['manpowerCategories'][] = $cat;
    save_site_data($pdo, $site);
    json_response($cat, 201);
}

if (preg_match('#^/api/admin/manpower/categories/([^/]+)$#', $path, $m)) {
    require_admin($pdo);
    $id = urldecode($m[1]);
    $site = load_site_data($pdo);
    $idx = find_index_by_id($site['manpowerCategories'], $id);
    if ($idx === -1) {
        json_response(['error' => 'Category not found.'], 404);
    }
    if ($method === 'PUT') {
        $b = read_json_body();
        $cat = $site['manpowerCategories'][$idx];
        if (array_key_exists('titleEn', $b)) $cat['titleEn'] = clean_str($b['titleEn'], 140);
        if (array_key_exists('titleAr', $b)) $cat['titleAr'] = clean_str($b['titleAr'], 140);
        if (array_key_exists('descriptionEn', $b)) $cat['descriptionEn'] = clean_str($b['descriptionEn'], 400);
        if (array_key_exists('descriptionAr', $b)) $cat['descriptionAr'] = clean_str($b['descriptionAr'], 400);
        if (isset($b['roles']) && is_array($b['roles'])) {
            $roles = [];
            foreach ($b['roles'] as $r) {
                if (!is_array($r)) continue;
                $nameEn = clean_str($r['nameEn'] ?? '', 180);
                $nameAr = clean_str($r['nameAr'] ?? '', 180);
                if ($nameEn === '' && $nameAr === '') continue;
                $roles[] = [
                    'id' => clean_str($r['id'] ?? '', 60) ?: make_id('role'),
                    'nameEn' => $nameEn,
                    'nameAr' => $nameAr,
                    'available' => is_bool($r['available'] ?? null) ? $r['available'] : true,
                ];
            }
            $cat['roles'] = $roles;
        }
        $site['manpowerCategories'][$idx] = $cat;
        save_site_data($pdo, $site);
        json_response($cat);
    }
    if ($method === 'DELETE') {
        array_splice($site['manpowerCategories'], $idx, 1);
        save_site_data($pdo, $site);
        json_response(['ok' => true]);
    }
}

// --- Admin Certifications ---
if ($path === '/api/admin/certifications' && $method === 'POST') {
    require_admin($pdo);
    $site = load_site_data($pdo);
    $b = read_json_body();
    $titleEn = clean_str($b['titleEn'] ?? '', 200);
    $titleAr = clean_str($b['titleAr'] ?? '', 200);
    if ($titleEn === '' && $titleAr === '') {
        json_response(['error' => 'Certificate title is required.'], 400);
    }
    $allowedCats = ['government', 'aramco', 'iso', 'chamber'];
    $category = in_array($b['category'] ?? '', $allowedCats, true) ? $b['category'] : 'iso';
    $cert = [
        'id' => make_id('cert'),
        'order' => count($site['certifications']) + 1,
        'titleEn' => $titleEn ?: $titleAr,
        'titleAr' => $titleAr ?: $titleEn,
        'issuerEn' => clean_str($b['issuerEn'] ?? '', 200),
        'issuerAr' => clean_str($b['issuerAr'] ?? '', 200),
        'certificateNumber' => clean_str($b['certificateNumber'] ?? '', 100),
        'issueDate' => clean_str($b['issueDate'] ?? '', 60),
        'expiryDate' => clean_str($b['expiryDate'] ?? '', 60),
        'scopeEn' => clean_str($b['scopeEn'] ?? '', 600),
        'scopeAr' => clean_str($b['scopeAr'] ?? '', 600),
        'imageUrl' => sanitize_safe_url($b['imageUrl'] ?? '', '/assets/smb/cert-iso-9001.jpg'),
        'category' => $category,
    ];
    $site['certifications'][] = $cert;
    save_site_data($pdo, $site);
    json_response($cert, 201);
}

if (preg_match('#^/api/admin/certifications/([^/]+)$#', $path, $m)) {
    require_admin($pdo);
    $id = urldecode($m[1]);
    $site = load_site_data($pdo);
    $idx = find_index_by_id($site['certifications'], $id);
    if ($idx === -1) {
        json_response(['error' => 'Certificate not found.'], 404);
    }
    if ($method === 'PUT') {
        $b = read_json_body();
        $cert = $site['certifications'][$idx];
        $allowedCats = ['government', 'aramco', 'iso', 'chamber'];
        foreach ([
            'titleEn' => 200, 'titleAr' => 200, 'issuerEn' => 200, 'issuerAr' => 200,
            'certificateNumber' => 100, 'issueDate' => 60, 'expiryDate' => 60,
            'scopeEn' => 600, 'scopeAr' => 600,
        ] as $k => $max) {
            if (array_key_exists($k, $b)) $cert[$k] = clean_str($b[$k], $max);
        }
        if (array_key_exists('imageUrl', $b)) $cert['imageUrl'] = sanitize_safe_url($b['imageUrl'], $cert['imageUrl']);
        if (isset($b['category']) && in_array($b['category'], $allowedCats, true)) $cert['category'] = $b['category'];
        $site['certifications'][$idx] = $cert;
        save_site_data($pdo, $site);
        json_response($cert);
    }
    if ($method === 'DELETE') {
        array_splice($site['certifications'], $idx, 1);
        save_site_data($pdo, $site);
        json_response(['ok' => true]);
    }
}

// --- Admin Team ---
if ($path === '/api/admin/team' && $method === 'POST') {
    require_admin($pdo);
    $site = load_site_data($pdo);
    $b = read_json_body();
    $name = clean_str($b['name'] ?? '', 140);
    if ($name === '') {
        json_response(['error' => 'Contact name is required.'], 400);
    }
    $member = [
        'id' => make_id('tm'),
        'order' => count($site['team']) + 1,
        'name' => $name,
        'roleEn' => clean_str($b['roleEn'] ?? '', 140),
        'roleAr' => clean_str($b['roleAr'] ?? '', 140),
        'phone' => clean_str($b['phone'] ?? '', 60),
        'email' => clean_str($b['email'] ?? '', 160),
    ];
    $site['team'][] = $member;
    save_site_data($pdo, $site);
    json_response($member, 201);
}

if (preg_match('#^/api/admin/team/([^/]+)$#', $path, $m)) {
    require_admin($pdo);
    $id = urldecode($m[1]);
    $site = load_site_data($pdo);
    $idx = find_index_by_id($site['team'], $id);
    if ($idx === -1) {
        json_response(['error' => 'Team member not found.'], 404);
    }
    if ($method === 'PUT') {
        $b = read_json_body();
        $member = $site['team'][$idx];
        foreach (['name' => 140, 'roleEn' => 140, 'roleAr' => 140, 'phone' => 60, 'email' => 160] as $k => $max) {
            if (array_key_exists($k, $b)) $member[$k] = clean_str($b[$k], $max);
        }
        $site['team'][$idx] = $member;
        save_site_data($pdo, $site);
        json_response($member);
    }
    if ($method === 'DELETE') {
        array_splice($site['team'], $idx, 1);
        save_site_data($pdo, $site);
        json_response(['ok' => true]);
    }
}

// --- Admin Clients CRUD ---
if ($path === '/api/admin/clients' && $method === 'POST') {
    require_admin($pdo, 'clients');
    $site = load_site_data($pdo);
    if (!isset($site['clients']) || !is_array($site['clients'])) {
        $site['clients'] = [];
    }
    $b = read_json_body();
    $nameEn = clean_str($b['nameEn'] ?? '', 160);
    $nameAr = clean_str($b['nameAr'] ?? '', 160);
    if ($nameEn === '' && $nameAr === '') {
        json_response(['error' => 'Client name is required.'], 400);
    }
    $nextOrder = count($site['clients']) + 1;
    $item = [
        'id' => make_id('cl'),
        'order' => is_numeric($b['order'] ?? null) ? (int)$b['order'] : $nextOrder,
        'nameEn' => $nameEn ?: $nameAr,
        'nameAr' => $nameAr ?: $nameEn,
        'sectorEn' => clean_str($b['sectorEn'] ?? '', 120),
        'sectorAr' => clean_str($b['sectorAr'] ?? '', 120),
        'descriptionEn' => clean_str($b['descriptionEn'] ?? '', 600),
        'descriptionAr' => clean_str($b['descriptionAr'] ?? '', 600),
        'logoUrl' => sanitize_safe_url($b['logoUrl'] ?? '', ''),
        'websiteUrl' => sanitize_safe_url($b['websiteUrl'] ?? '', ''),
        'active' => is_bool($b['active'] ?? null) ? $b['active'] : true,
    ];
    $site['clients'][] = $item;
    usort($site['clients'], fn($a, $z) => ($a['order'] ?? 0) <=> ($z['order'] ?? 0));
    save_site_data($pdo, $site);
    json_response($item, 201);
}

if (preg_match('#^/api/admin/clients/([^/]+)$#', $path, $m)) {
    require_admin($pdo, 'clients');
    $id = urldecode($m[1]);
    $site = load_site_data($pdo);
    if (!isset($site['clients']) || !is_array($site['clients'])) {
        $site['clients'] = [];
    }
    $idx = find_index_by_id($site['clients'], $id);
    if ($idx === -1) {
        json_response(['error' => 'Client not found.'], 404);
    }
    if ($method === 'PUT') {
        $b = read_json_body();
        $item = $site['clients'][$idx];
        if (isset($b['order']) && is_numeric($b['order'])) $item['order'] = (int)$b['order'];
        foreach (['nameEn' => 160, 'nameAr' => 160, 'sectorEn' => 120, 'sectorAr' => 120, 'descriptionEn' => 600, 'descriptionAr' => 600] as $k => $max) {
            if (array_key_exists($k, $b)) $item[$k] = clean_str($b[$k], $max);
        }
        if (array_key_exists('logoUrl', $b)) $item['logoUrl'] = sanitize_safe_url($b['logoUrl'], '');
        if (array_key_exists('websiteUrl', $b)) $item['websiteUrl'] = sanitize_safe_url($b['websiteUrl'], '');
        if (isset($b['active']) && is_bool($b['active'])) $item['active'] = $b['active'];
        $site['clients'][$idx] = $item;
        usort($site['clients'], fn($a, $z) => ($a['order'] ?? 0) <=> ($z['order'] ?? 0));
        save_site_data($pdo, $site);
        json_response($item);
    }
    if ($method === 'DELETE') {
        array_splice($site['clients'], $idx, 1);
        save_site_data($pdo, $site);
        json_response(['ok' => true]);
    }
}

// --- Admin Sections ---
if ($path === '/api/admin/sections' && $method === 'PUT') {
    require_admin($pdo);
    $site = load_site_data($pdo);
    $b = read_json_body();
    $cur = $site['sections'];
    foreach (['aboutEn' => [10, 1500], 'aboutAr' => [10, 1500], 'whyChooseUsEn' => [12, 300], 'whyChooseUsAr' => [12, 300], 'strengthsEn' => [12, 200], 'strengthsAr' => [12, 200], 'hsePointsEn' => [12, 300], 'hsePointsAr' => [12, 300]] as $k => [$limit, $max]) {
        if (isset($b[$k]) && is_array($b[$k])) {
            $cur[$k] = clean_str_array($b[$k], $limit, $max);
        }
    }
    foreach (['visionEn' => 1200, 'visionAr' => 1200, 'missionEn' => 1200, 'missionAr' => 1200, 'innovationIntroEn' => 1200, 'innovationIntroAr' => 1200, 'solutionsBodyEn' => 1200, 'solutionsBodyAr' => 1200, 'hseHeadlineEn' => 200, 'hseHeadlineAr' => 200, 'hseBodyEn' => 1500, 'hseBodyAr' => 1500, 'conclusionEn' => 1500, 'conclusionAr' => 1500, 'manpowerNoteEn' => 500, 'manpowerNoteAr' => 500, 'aboutBannerEyebrowEn' => 120, 'aboutBannerEyebrowAr' => 120, 'aboutBannerTitleEn' => 260, 'aboutBannerTitleAr' => 260, 'aboutTeamTitleEn' => 160, 'aboutTeamTitleAr' => 160, 'aboutTeamSubtitleEn' => 400, 'aboutTeamSubtitleAr' => 400, 'clientsBannerEyebrowEn' => 120, 'clientsBannerEyebrowAr' => 120, 'clientsBannerTitleEn' => 260, 'clientsBannerTitleAr' => 260, 'clientsBannerSubtitleEn' => 500, 'clientsBannerSubtitleAr' => 500] as $k => $max) {
        if (array_key_exists($k, $b)) {
            $cur[$k] = clean_str($b[$k], $max);
        }
    }
    if (array_key_exists('aboutBannerImageUrl', $b)) {
        $cur['aboutBannerImageUrl'] = sanitize_safe_url($b['aboutBannerImageUrl'], '/assets/smb/about-pumpjack.jpg');
    }
    if (array_key_exists('aboutShowTeam', $b)) {
        $cur['aboutShowTeam'] = (bool)$b['aboutShowTeam'];
    }
    if (isset($b['innovationPillars']) && is_array($b['innovationPillars'])) {
        $cur['innovationPillars'] = clean_pillars($b['innovationPillars'], 8, 'inn');
    }
    if (isset($b['solutionsHighlights']) && is_array($b['solutionsHighlights'])) {
        $cur['solutionsHighlights'] = clean_pillars($b['solutionsHighlights'], 6, 'sol');
    }
    $site['sections'] = $cur;
    save_site_data($pdo, $site);
    json_response($site['sections']);
}

// --- Admin Image Upload ---
if ($path === '/api/admin/upload-image' && $method === 'POST') {
    require_admin($pdo);
    $body = read_json_body();
    $dataUrl = is_string($body['dataUrl'] ?? null) ? $body['dataUrl'] : '';
    if (!preg_match('#^data:(image/(?:jpeg|png|webp|gif));base64,(.+)$#s', $dataUrl, $matches)) {
        json_response(['error' => 'Only JPEG, PNG, WebP, or GIF images are allowed.'], 400);
    }
    $mime = $matches[1];
    $binary = base64_decode($matches[2], true);
    if ($binary === false || strlen($binary) === 0) {
        json_response(['error' => 'Invalid image data.'], 400);
    }
    $maxBytes = 5 * 1024 * 1024; // 5 MB
    if (strlen($binary) > $maxBytes) {
        json_response(['error' => 'Image is too large. Maximum size is 5 MB.'], 400);
    }
    if (function_exists('getimagesizefromstring') && @getimagesizefromstring($binary) === false) {
        json_response(['error' => 'Uploaded file is not a valid image.'], 400);
    }
    $extMap = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'image/gif' => 'gif',
    ];
    $ext = $extMap[$mime] ?? 'jpg';
    $uploadsDir = __DIR__ . '/uploads';
    if (!is_dir($uploadsDir) && !@mkdir($uploadsDir, 0755, true)) {
        json_response(['error' => 'Could not create uploads directory on server.'], 500);
    }
    $htaccessPath = $uploadsDir . '/.htaccess';
    if (!is_file($htaccessPath)) {
        @file_put_contents($htaccessPath, "Options -Indexes\n<FilesMatch \"\\.(php|phtml|php5|php7|php8|cgi|pl|py|sh)$\">\n  Require all denied\n</FilesMatch>\n");
    }
    $filename = 'srv-' . bin2hex(random_bytes(8)) . '.' . $ext;
    $targetPath = $uploadsDir . '/' . $filename;
    if (@file_put_contents($targetPath, $binary) === false) {
        json_response(['error' => 'Failed to save uploaded image on server.'], 500);
    }
    json_response(['url' => '/uploads/' . $filename], 201);
}

// --- Admin Roles CRUD ---
if ($path === '/api/admin/roles' && $method === 'GET') {
    require_admin($pdo, 'roles');
    json_response(load_roles($pdo));
}

if ($path === '/api/admin/roles' && $method === 'POST') {
    require_admin($pdo, 'roles');
    $b = read_json_body();
    $name = clean_str($b['name'] ?? '', 100);
    if ($name === '') {
        json_response(['error' => 'Role name is required.'], 400);
    }
    $slug = strtolower(trim(preg_replace('/[^a-zA-Z0-9]+/', '_', $name), '_'));
    $id = ($slug !== '' ? substr($slug, 0, 48) : 'role') . '_' . bin2hex(random_bytes(2));
    $description = clean_str($b['description'] ?? '', 255);
    $permissions = clean_permissions($b['permissions'] ?? []);
    $stmt = $pdo->prepare('INSERT INTO admin_roles (id, name, description, permissions, is_system) VALUES (:id, :n, :d, :p, 0)');
    $stmt->execute([':id' => $id, ':n' => $name, ':d' => $description, ':p' => json_encode($permissions)]);
    json_response([
        'id' => $id,
        'name' => $name,
        'description' => $description,
        'permissions' => $permissions,
        'isSystem' => false,
        'userCount' => 0,
    ], 201);
}

if (preg_match('#^/api/admin/roles/([^/]+)$#', $path, $m)) {
    require_admin($pdo, 'roles');
    $id = urldecode($m[1]);
    $stmt = $pdo->prepare('SELECT * FROM admin_roles WHERE id = :id LIMIT 1');
    $stmt->execute([':id' => $id]);
    $role = $stmt->fetch();
    if (!$role) {
        json_response(['error' => 'Role not found.'], 404);
    }
    if ($method === 'PUT') {
        $b = read_json_body();
        $name = array_key_exists('name', $b) ? (clean_str($b['name'], 100) ?: $role['name']) : $role['name'];
        $description = array_key_exists('description', $b) ? clean_str($b['description'], 255) : $role['description'];
        $permissions = $id === 'super_admin'
            ? all_permission_keys()
            : (isset($b['permissions']) && is_array($b['permissions'])
                ? clean_permissions($b['permissions'])
                : (json_decode((string)$role['permissions'], true) ?: []));
        $upd = $pdo->prepare('UPDATE admin_roles SET name = :n, description = :d, permissions = :p WHERE id = :id');
        $upd->execute([':n' => $name, ':d' => $description, ':p' => json_encode($permissions), ':id' => $id]);
        $userCount = (int)$pdo->query("SELECT COUNT(*) FROM admin_users WHERE role_id = " . $pdo->quote($id))->fetchColumn();
        json_response([
            'id' => $id,
            'name' => $name,
            'description' => $description,
            'permissions' => $permissions,
            'isSystem' => (bool)$role['is_system'],
            'userCount' => $userCount,
        ]);
    }
    if ($method === 'DELETE') {
        if ((bool)$role['is_system']) {
            json_response(['error' => 'System roles cannot be deleted.'], 400);
        }
        $countStmt = $pdo->prepare('SELECT COUNT(*) FROM admin_users WHERE role_id = :id');
        $countStmt->execute([':id' => $id]);
        if ((int)$countStmt->fetchColumn() > 0) {
            json_response(['error' => 'Reassign users holding this role before deleting it.'], 400);
        }
        $pdo->prepare('DELETE FROM admin_roles WHERE id = :id')->execute([':id' => $id]);
        json_response(['ok' => true]);
    }
}

// --- Admin Users CRUD ---
if ($path === '/api/admin/users' && $method === 'GET') {
    require_admin($pdo, 'roles');
    $rows = $pdo->query(
        'SELECT u.id, u.username, u.role_id, u.created_at, COALESCE(r.name, u.role_id) AS role_name
         FROM admin_users u
         LEFT JOIN admin_roles r ON r.id = u.role_id
         ORDER BY u.id ASC'
    )->fetchAll();
    $out = array_map(fn($r) => [
        'id' => (int)$r['id'],
        'username' => (string)$r['username'],
        'roleId' => (string)$r['role_id'],
        'roleName' => (string)$r['role_name'],
        'createdAt' => (string)$r['created_at'],
    ], $rows);
    json_response($out);
}

if ($path === '/api/admin/users' && $method === 'POST') {
    require_admin($pdo, 'roles');
    $b = read_json_body();
    $username = clean_str($b['username'] ?? '', 60);
    $password = is_string($b['password'] ?? null) ? $b['password'] : '';
    $roleId = clean_str($b['roleId'] ?? '', 60) ?: 'editor';
    if ($username === '' || strlen($password) < 8) {
        json_response(['error' => 'Username and password (min 8 chars) are required.'], 400);
    }
    $roleCheck = $pdo->prepare('SELECT id, name FROM admin_roles WHERE id = :id LIMIT 1');
    $roleCheck->execute([':id' => $roleId]);
    $role = $roleCheck->fetch();
    if (!$role) {
        json_response(['error' => 'Selected role does not exist.'], 400);
    }
    $dup = $pdo->prepare('SELECT id FROM admin_users WHERE username = :u LIMIT 1');
    $dup->execute([':u' => $username]);
    if ($dup->fetch()) {
        json_response(['error' => 'Username already exists.'], 409);
    }
    $hash = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $pdo->prepare('INSERT INTO admin_users (username, password_hash, role_id) VALUES (:u, :p, :r)');
    $stmt->execute([':u' => $username, ':p' => $hash, ':r' => $roleId]);
    json_response([
        'id' => (int)$pdo->lastInsertId(),
        'username' => $username,
        'roleId' => $role['id'],
        'roleName' => $role['name'],
        'createdAt' => gmdate('c'),
    ], 201);
}

if (preg_match('#^/api/admin/users/(\d+)$#', $path, $m)) {
    $session = require_admin($pdo, 'roles');
    $userId = (int)$m[1];
    $stmt = $pdo->prepare('SELECT id, username, role_id, created_at FROM admin_users WHERE id = :id LIMIT 1');
    $stmt->execute([':id' => $userId]);
    $user = $stmt->fetch();
    if (!$user) {
        json_response(['error' => 'User not found.'], 404);
    }
    if ($method === 'PUT') {
        $b = read_json_body();
        $newRoleId = $user['role_id'];
        if (isset($b['roleId']) && is_string($b['roleId'])) {
            $candidate = clean_str($b['roleId'], 60);
            $roleCheck = $pdo->prepare('SELECT id, name FROM admin_roles WHERE id = :id LIMIT 1');
            $roleCheck->execute([':id' => $candidate]);
            $roleRow = $roleCheck->fetch();
            if (!$roleRow) {
                json_response(['error' => 'Selected role does not exist.'], 400);
            }
            if ($user['role_id'] === 'super_admin' && $candidate !== 'super_admin') {
                $sc = (int)$pdo->query("SELECT COUNT(*) FROM admin_users WHERE role_id = 'super_admin'")->fetchColumn();
                if ($sc <= 1) {
                    json_response(['error' => 'Cannot demote the last Super Admin.'], 400);
                }
            }
            $newRoleId = $candidate;
            $pdo->prepare('UPDATE admin_users SET role_id = :r WHERE id = :id')->execute([':r' => $newRoleId, ':id' => $userId]);
        }
        if (isset($b['password']) && is_string($b['password']) && $b['password'] !== '') {
            if (strlen($b['password']) < 8) {
                json_response(['error' => 'Password must be at least 8 characters long.'], 400);
            }
            $hash = password_hash($b['password'], PASSWORD_DEFAULT);
            $pdo->prepare('UPDATE admin_users SET password_hash = :p WHERE id = :id')->execute([':p' => $hash, ':id' => $userId]);
        }
        $rStmt = $pdo->prepare('SELECT name FROM admin_roles WHERE id = :id LIMIT 1');
        $rStmt->execute([':id' => $newRoleId]);
        $rName = (string)($rStmt->fetchColumn() ?: $newRoleId);
        json_response([
            'id' => (int)$user['id'],
            'username' => (string)$user['username'],
            'roleId' => $newRoleId,
            'roleName' => $rName,
            'createdAt' => (string)$user['created_at'],
        ]);
    }
    if ($method === 'DELETE') {
        if ($user['username'] === $session['username']) {
            json_response(['error' => 'You cannot delete your own active account.'], 400);
        }
        if ($user['role_id'] === 'super_admin') {
            $sc = (int)$pdo->query("SELECT COUNT(*) FROM admin_users WHERE role_id = 'super_admin'")->fetchColumn();
            if ($sc <= 1) {
                json_response(['error' => 'Cannot delete the last Super Admin.'], 400);
            }
        }
        $pdo->prepare('DELETE FROM admin_sessions WHERE username = :u')->execute([':u' => $user['username']]);
        $pdo->prepare('DELETE FROM admin_users WHERE id = :id')->execute([':id' => $userId]);
        json_response(['ok' => true]);
    }
}

// --- Reset defaults ---
if ($path === '/api/admin/reset-defaults' && $method === 'POST') {
    require_admin($pdo);
    $fresh = load_seed_data();
    save_site_data($pdo, $fresh);
    json_response($fresh);
}

json_response(['error' => 'Endpoint not found'], 404);

// ===================== Helper Functions =====================

function ensure_runtime_tables(PDO $pdo): void {
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS app_state (
            id INT PRIMARY KEY,
            payload LONGTEXT NOT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS admin_sessions (
            token VARCHAR(128) PRIMARY KEY,
            username VARCHAR(60) NOT NULL,
            expires_at INT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS admin_roles (
            id VARCHAR(60) PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            description VARCHAR(255) NOT NULL DEFAULT \'\',
            permissions TEXT NOT NULL,
            is_system TINYINT(1) NOT NULL DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );
    // Seed default roles
    $seedRoles = [
        ['super_admin', 'Super Admin', 'Full access to all settings, content, inquiries, and user roles.', all_permission_keys(), 1],
        ['editor', 'Content Editor', 'Manage website pages, services, manpower trades, documents, and team.', ['overview','comingSoon','settings','seo','about','services','manpower','certifications','clients','team','sections'], 0],
        ['manager', 'Inquiries Manager', 'View and respond to customer inquiries and quote requests.', ['overview','inquiries'], 0],
    ];
    $rIns = $pdo->prepare('INSERT IGNORE INTO admin_roles (id, name, description, permissions, is_system) VALUES (:id, :n, :d, :p, :s)');
    foreach ($seedRoles as [$rid, $rname, $rdesc, $rperms, $rsys]) {
        $rIns->execute([':id' => $rid, ':n' => $rname, ':d' => $rdesc, ':p' => json_encode($rperms), ':s' => $rsys]);
    }
    // Add role_id column to admin_users if missing
    $colCheck = $pdo->query("SHOW COLUMNS FROM admin_users LIKE 'role_id'")->fetch();
    if (!$colCheck) {
        $pdo->exec("ALTER TABLE admin_users ADD COLUMN role_id VARCHAR(60) NOT NULL DEFAULT 'super_admin'");
    }
    // Ensure default admin account exists when no admin users are configured
    $count = (int)$pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn();
    if ($count === 0) {
        $stmt = $pdo->prepare('INSERT IGNORE INTO admin_users (username, password_hash, role_id) VALUES (:u, :p, :r)');
        $stmt->execute([
            ':u' => 'admin-smb',
            ':p' => password_hash('admin123456123', PASSWORD_DEFAULT),
            ':r' => 'super_admin',
        ]);
    }
}

function all_permission_keys(): array {
    return ['overview','inquiries','comingSoon','settings','seo','about','services','manpower','certifications','clients','team','sections','roles','security'];
}

function clean_permissions($input): array {
    if (!is_array($input)) {
        return ['overview'];
    }
    $allowed = all_permission_keys();
    $out = [];
    foreach ($input as $p) {
        if (is_string($p) && in_array($p, $allowed, true) && !in_array($p, $out, true)) {
            $out[] = $p;
        }
    }
    return count($out) > 0 ? $out : ['overview'];
}

function load_roles(PDO $pdo): array {
    $rows = $pdo->query(
        'SELECT r.*, (SELECT COUNT(*) FROM admin_users u WHERE u.role_id = r.id) AS user_count
         FROM admin_roles r
         ORDER BY r.is_system DESC, r.id ASC'
    )->fetchAll();
    return array_map(fn($r) => [
        'id' => (string)$r['id'],
        'name' => (string)$r['name'],
        'description' => (string)($r['description'] ?? ''),
        'permissions' => json_decode((string)$r['permissions'], true) ?: [],
        'isSystem' => (bool)$r['is_system'],
        'userCount' => (int)($r['user_count'] ?? 0),
    ], $rows);
}

function load_seed_data(): array {
    $seedPath = __DIR__ . '/seed-data.json';
    if (!is_file($seedPath)) {
        json_response(['error' => 'seed-data.json is missing on server.'], 500);
    }
    $raw = file_get_contents($seedPath);
    $parsed = json_decode((string)$raw, true);
    if (!is_array($parsed)) {
        json_response(['error' => 'seed-data.json is invalid JSON.'], 500);
    }
    return $parsed;
}

function load_site_data(PDO $pdo): array {
    $stmt = $pdo->query('SELECT payload FROM app_state WHERE id = 1 LIMIT 1');
    $row = $stmt->fetch();
    if ($row && !empty($row['payload'])) {
        $decoded = json_decode((string)$row['payload'], true);
        if (is_array($decoded) && isset($decoded['settings'])) {
            if (!isset($decoded['clients']) || !is_array($decoded['clients'])) {
                $decoded['clients'] = [];
            }
            return $decoded;
        }
    }
    $seed = load_seed_data();
    save_site_data($pdo, $seed);
    return $seed;
}

function save_site_data(PDO $pdo, array &$site): void {
    $site['updatedAt'] = gmdate('c');
    $json = json_encode($site, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $stmt = $pdo->prepare(
        'INSERT INTO app_state (id, payload) VALUES (1, :payload)
         ON DUPLICATE KEY UPDATE payload = VALUES(payload)'
    );
    $stmt->execute([':payload' => $json]);
}

function is_setup_required(PDO $pdo): bool {
    $count = (int)$pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn();
    return $count === 0;
}

function issue_session(PDO $pdo, string $username): string {
    $now = time();
    $pdo->prepare('DELETE FROM admin_sessions WHERE expires_at <= :now')->execute([':now' => $now]);
    $token = bin2hex(random_bytes(32));
    $expiresAt = $now + (24 * 60 * 60);
    $stmt = $pdo->prepare('INSERT INTO admin_sessions (token, username, expires_at) VALUES (:t, :u, :e)');
    $stmt->execute([':t' => $token, ':u' => $username, ':e' => $expiresAt]);
    return $token;
}

function get_active_session(PDO $pdo): ?array {
    $token = get_bearer_token();
    if ($token === null) {
        return null;
    }
    $stmt = $pdo->prepare(
        'SELECT s.token, s.username, s.expires_at,
                COALESCE(u.role_id, \'super_admin\') AS role_id,
                COALESCE(r.name, \'Super Admin\') AS role_name,
                r.permissions AS role_permissions
         FROM admin_sessions s
         LEFT JOIN admin_users u ON u.username = s.username
         LEFT JOIN admin_roles r ON r.id = u.role_id
         WHERE s.token = :t LIMIT 1'
    );
    $stmt->execute([':t' => $token]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }
    if ((int)$row['expires_at'] <= time()) {
        $pdo->prepare('DELETE FROM admin_sessions WHERE token = :t')->execute([':t' => $token]);
        return null;
    }
    $perms = json_decode((string)($row['role_permissions'] ?? ''), true);
    if (!is_array($perms) || $row['role_id'] === 'super_admin') {
        $perms = all_permission_keys();
    }
    return [
        'token' => (string)$row['token'],
        'username' => (string)$row['username'],
        'expires_at' => (int)$row['expires_at'],
        'roleId' => (string)$row['role_id'],
        'roleName' => (string)$row['role_name'],
        'permissions' => $perms,
    ];
}

function require_admin(PDO $pdo, ?string $permission = null): array {
    $session = get_active_session($pdo);
    if ($session === null) {
        json_response(['error' => 'Authentication required.'], 401);
    }
    if ($permission !== null && !in_array($permission, $session['permissions'], true)) {
        json_response(['error' => 'You do not have permission for this action.'], 403);
    }
    return $session;
}

function handle_admin_login(PDO $pdo): void {
    $body = read_json_body();
    $username = clean_str($body['username'] ?? '', 60);
    $password = is_string($body['password'] ?? null) ? $body['password'] : '';
    if ($username === '' || $password === '') {
        json_response(['error' => 'Username and password are required.'], 400);
    }
    $stmt = $pdo->prepare('SELECT id, username, password_hash FROM admin_users WHERE username = :u LIMIT 1');
    $stmt->execute([':u' => $username]);
    $user = $stmt->fetch();
    if (!$user || !password_verify($password, $user['password_hash'])) {
        json_response(['error' => 'Invalid username or password.'], 401);
    }
    $token = issue_session($pdo, $user['username']);
    json_response(['token' => $token, 'username' => $user['username']]);
}

function handle_create_inquiry(PDO $pdo): void {
    $body = read_json_body();
    $fullName = clean_str($body['fullName'] ?? '', 160);
    $companyName = clean_str($body['companyName'] ?? '', 200);
    $email = clean_str($body['email'] ?? '', 200);
    $phone = clean_str($body['phone'] ?? '', 60);
    $serviceType = clean_str($body['serviceType'] ?? '', 120) ?: 'General Inquiry';
    $tradeOrCategory = clean_str($body['tradeOrCategory'] ?? '', 200);
    $headcount = clean_str($body['headcount'] ?? '', 60);
    $message = clean_str($body['message'] ?? '', 3000);

    if ($fullName === '' || $phone === '' || $email === '' || $message === '') {
        json_response(['error' => 'Name, email, phone, and message are required.'], 400);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        json_response(['error' => 'Please provide a valid email address.'], 400);
    }

    $refCode = make_id('inq');
    $stmt = $pdo->prepare(
        'INSERT INTO inquiries (ref_code, full_name, company_name, email, phone, service_type, trade_or_category, headcount, message, status, admin_note)
         VALUES (:ref_code, :full_name, :company_name, :email, :phone, :service_type, :trade, :headcount, :message, :status, :note)'
    );
    $stmt->execute([
        ':ref_code' => $refCode,
        ':full_name' => $fullName,
        ':company_name' => $companyName,
        ':email' => $email,
        ':phone' => $phone,
        ':service_type' => $serviceType,
        ':trade' => $tradeOrCategory,
        ':headcount' => $headcount,
        ':message' => $message,
        ':status' => 'new',
        ':note' => '',
    ]);

    json_response(['id' => $refCode, 'createdAt' => gmdate('c')], 201);
}

function load_inquiries(PDO $pdo): array {
    $rows = $pdo->query('SELECT * FROM inquiries ORDER BY created_at DESC, id DESC')->fetchAll();
    return array_map('map_inquiry_row', $rows);
}

function map_inquiry_row(array $row): array {
    $created = (string)($row['created_at'] ?? '');
    if ($created !== '' && strpos($created, 'T') === false) {
        $ts = strtotime($created);
        $created = $ts ? gmdate('c', $ts) : $created;
    }
    return [
        'id' => (string)$row['ref_code'],
        'createdAt' => $created,
        'fullName' => (string)$row['full_name'],
        'companyName' => (string)($row['company_name'] ?? ''),
        'email' => (string)$row['email'],
        'phone' => (string)$row['phone'],
        'serviceType' => (string)$row['service_type'],
        'tradeOrCategory' => (string)($row['trade_or_category'] ?? ''),
        'headcount' => (string)($row['headcount'] ?? ''),
        'message' => (string)$row['message'],
        'status' => (string)($row['status'] ?? 'new'),
        'adminNote' => (string)($row['admin_note'] ?? ''),
    ];
}

function make_id(string $prefix): string {
    return $prefix . '-' . bin2hex(random_bytes(4));
}

function clean_str($value, int $max): string {
    if (!is_string($value) && !is_numeric($value)) {
        return '';
    }
    $s = trim((string)$value);
    if (function_exists('mb_substr')) {
        return mb_substr($s, 0, $max, 'UTF-8');
    }
    return substr($s, 0, $max);
}

function clean_str_array($arr, int $limit, int $maxLen): array {
    if (!is_array($arr)) {
        return [];
    }
    $out = [];
    foreach ($arr as $v) {
        if (count($out) >= $limit) break;
        $s = clean_str($v, $maxLen);
        if ($s !== '') {
            $out[] = $s;
        }
    }
    return $out;
}

function clean_pillars(array $arr, int $limit, string $prefix): array {
    $out = [];
    foreach (array_slice($arr, 0, $limit) as $p) {
        if (!is_array($p)) continue;
        $out[] = [
            'id' => clean_str($p['id'] ?? '', 60) ?: make_id($prefix),
            'titleEn' => clean_str($p['titleEn'] ?? '', 160),
            'titleAr' => clean_str($p['titleAr'] ?? '', 160),
            'bodyEn' => clean_str($p['bodyEn'] ?? '', 600),
            'bodyAr' => clean_str($p['bodyAr'] ?? '', 600),
        ];
    }
    return $out;
}

function sanitize_safe_url($value, string $fallback): string {
    $url = clean_str($value, 400);
    if ($url === '') return $fallback;
    if (str_starts_with($url, '/') || str_starts_with($url, 'https://') || str_starts_with($url, 'http://')) {
        return $url;
    }
    return $fallback;
}

function find_index_by_id(array $items, string $id): int {
    foreach ($items as $i => $item) {
        if (($item['id'] ?? '') === $id) {
            return (int)$i;
        }
    }
    return -1;
}
