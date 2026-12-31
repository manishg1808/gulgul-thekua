<?php
declare(strict_types=1);
// Session-independent bootstrap for HTTP endpoints, webhook and CLI workers.
$envFile = dirname(__DIR__).'/.env';
$env = is_readable($envFile) ? parse_ini_file($envFile, false, INI_SCANNER_RAW) : [];
if ($env === false) throw new RuntimeException('Invalid configuration');
foreach (['DB_HOST','DB_PORT','DB_NAME','DB_USER','DB_PASSWORD','APP_URL','PHONEPE_ENABLED','PHONEPE_ENV','PHONEPE_CLIENT_ID','PHONEPE_CLIENT_SECRET','PHONEPE_CLIENT_VERSION','PHONEPE_WEBHOOK_USERNAME','PHONEPE_WEBHOOK_PASSWORD'] as $key) {
    $value = getenv($key, true);
    if ($value !== false) $env[$key] = $value;
}
if (empty($env['DB_USER']) || empty($env['DB_NAME'])) throw new RuntimeException('Database configuration unavailable');
$host = $env['DB_HOST'] ?? '127.0.0.1';
if (preg_match('/^([^:]+):(\d+)$/', $host, $parts)) {
    $host = $parts[1];
    $env['DB_PORT'] ??= $parts[2];
}
$port = (int)($env['DB_PORT'] ?? 3306);
$name = $env['DB_NAME'];
$db = new PDO("mysql:host=$host;port=$port;dbname=$name;charset=utf8mb4", $env['DB_USER'], $env['DB_PASSWORD'] ?? '', [
    PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES=>false
]);
$db->exec("SET time_zone = '+00:00'");
