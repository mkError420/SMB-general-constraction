<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function get_pdo(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $envHost = getenv('DB_HOST');
    $hosts = $envHost ? [$envHost] : ['localhost', '127.0.0.1', 'smbarabian.com'];
    $port = getenv('DB_PORT') ?: '3306';
    $name = getenv('DB_NAME') ?: 'smbarabi_manpower';
    $user = getenv('DB_USER') ?: 'smbarabi_manpower';
    $pass = getenv('DB_PASS') ?: 'smbarabia123';

    $lastError = '';
    foreach ($hosts as $host) {
        try {
            $dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";
            $pdo = new PDO($dsn, $user, $pass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::ATTR_TIMEOUT => 5,
            ]);
            return $pdo;
        } catch (Throwable $e) {
            $lastError = $e->getMessage();
        }
    }

    json_response([
        'error' => 'Database connection failed. Please verify MySQL credentials and user privileges in cPanel.',
    ], 500);
}

function json_response($payload, int $status = 200): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function get_bearer_token(): ?string {
    $header = '';
    if (!empty($_SERVER['HTTP_AUTHORIZATION'])) {
        $header = (string)$_SERVER['HTTP_AUTHORIZATION'];
    } elseif (!empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        $header = (string)$_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
    } elseif (function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        foreach ($headers as $k => $v) {
            if (strtolower($k) === 'authorization') {
                $header = (string)$v;
                break;
            }
        }
    }
    if (str_starts_with($header, 'Bearer ')) {
        $token = trim(substr($header, 7));
        return $token !== '' ? $token : null;
    }
    return null;
}

function read_json_body(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}
