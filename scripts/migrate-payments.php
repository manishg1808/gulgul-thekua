<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__.'/../api/database.php';
require __DIR__.'/../database/payment-schema.php';
migratePayments($db);
echo "Payment schema ready. Existing orders preserved.\n";
