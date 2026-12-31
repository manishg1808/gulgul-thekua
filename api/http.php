<?php
declare(strict_types=1);
function out($value, int $code = 200): never {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: private, no-store');
    echo json_encode($value, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
set_exception_handler(function (Throwable $error) {
    error_log('Store API failure: '.get_class($error).' code='.$error->getCode().' at '.basename($error->getFile()).':'.$error->getLine());
    out(['error'=>'Request could not be processed'], 500);
});
