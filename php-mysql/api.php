<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$resource = $_GET['resource'] ?? 'site';
$pdo = get_pdo();

if ($resource === 'site' && $method === 'GET') {
    $settings = $pdo->query('SELECT * FROM site_settings WHERE id = 1')->fetch();
    $services = $pdo->query('SELECT * FROM services ORDER BY sort_order ASC')->fetchAll();
    $cats = $pdo->query('SELECT * FROM manpower_categories ORDER BY sort_order ASC')->fetchAll();
    $roles = $pdo->query('SELECT * FROM manpower_roles ORDER BY id ASC')->fetchAll();
    $certs = $pdo->query('SELECT * FROM certifications ORDER BY sort_order ASC')->fetchAll();
    $team = $pdo->query('SELECT * FROM team_members ORDER BY sort_order ASC')->fetchAll();

    $rolesByCat = [];
    foreach ($roles as $r) {
        $rolesByCat[$r['category_id']][] = $r;
    }
    foreach ($cats as &$c) {
        $c['roles'] = $rolesByCat[$c['id']] ?? [];
    }

    json_response([
        'settings' => $settings,
        'services' => $services,
        'manpowerCategories' => $cats,
        'certifications' => $certs,
        'team' => $team,
    ]);
}

if ($resource === 'inquiries' && $method === 'POST') {
    $body = json_decode((string)file_get_contents('php://input'), true) ?: [];
    $fullName = trim((string)($body['fullName'] ?? ''));
    $email = trim((string)($body['email'] ?? ''));
    $phone = trim((string)($body['phone'] ?? ''));
    $message = trim((string)($body['message'] ?? ''));

    if ($fullName === '' || $email === '' || $phone === '' || $message === '') {
        json_response(['error' => 'Name, email, phone, and message are required.'], 400);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        json_response(['error' => 'Invalid email address.'], 400);
    }

    $refCode = 'inq-' . bin2hex(random_bytes(4));
    $stmt = $pdo->prepare(
        'INSERT INTO inquiries (ref_code, full_name, company_name, email, phone, service_type, trade_or_category, headcount, message)
         VALUES (:ref_code, :full_name, :company_name, :email, :phone, :service_type, :trade, :headcount, :message)'
    );
    $stmt->execute([
        ':ref_code' => $refCode,
        ':full_name' => $fullName,
        ':company_name' => trim((string)($body['companyName'] ?? '')),
        ':email' => $email,
        ':phone' => $phone,
        ':service_type' => trim((string)($body['serviceType'] ?? 'General Inquiry')),
        ':trade' => trim((string)($body['tradeOrCategory'] ?? '')),
        ':headcount' => trim((string)($body['headcount'] ?? '')),
        ':message' => $message,
    ]);

    json_response(['id' => $refCode], 201);
}

if ($resource === 'login' && $method === 'POST') {
    $body = json_decode((string)file_get_contents('php://input'), true) ?: [];
    $username = trim((string)($body['username'] ?? 'admin'));
    $password = (string)($body['password'] ?? '');

    $stmt = $pdo->prepare('SELECT id, username, password_hash FROM admin_users WHERE username = :username LIMIT 1');
    $stmt->execute([':username' => $username]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        json_response(['error' => 'Invalid credentials'], 401);
    }

    session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Strict']);
    session_regenerate_id(true);
    $_SESSION['smb_admin_id'] = (int)$user['id'];
    json_response(['ok' => true, 'username' => $user['username']]);
}

if ($resource === 'inquiries' && $method === 'GET') {
    require_admin_session();
    $rows = $pdo->query('SELECT * FROM inquiries ORDER BY created_at DESC')->fetchAll();
    json_response(['items' => $rows]);
}

json_response(['error' => 'Endpoint not found'], 404);
