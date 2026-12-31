<?php
declare(strict_types=1);
if (PHP_SAPI!=='cli') { http_response_code(404); exit; }
require __DIR__.'/../api/database.php';
require_once __DIR__.'/../api/payment-service.php';
if (!phonepeConfiguration($env)['configured']) { echo "PhonePe is not configured; reconciliation skipped.\n"; exit; }
$lock='gulgul-payments-'.substr(hash('sha256',$env['DB_NAME']),0,32);
if (!(int)paymentQuery($db,'SELECT GET_LOCK(?,0)',[$lock])->fetchColumn()) { echo "Reconciliation already running.\n"; exit; }
try {
    $gateway=new PhonePeGateway($env);
    $rows=paymentQuery($db,"SELECT id FROM payment_transactions WHERE environment=? AND status IN ('Created','Pending') AND (last_checked_at IS NULL OR last_checked_at<DATE_SUB(UTC_TIMESTAMP(),INTERVAL 50 SECOND)) ORDER BY COALESCE(last_checked_at,'1970-01-01'),id LIMIT 50",[$env['PHONEPE_ENV']??'sandbox'])->fetchAll();
    $checked=0; $delayed=0;
    foreach($rows as $row) {
        try { refreshPayment($db,$gateway,(int)$row['id'])?$checked++:$delayed++; }
        catch(Throwable $e) { $delayed++; error_log('Payment reconciliation failed for attempt '.(int)$row['id']); }
    }
    echo "Payments checked: $checked; delayed: $delayed\n";
} finally { paymentQuery($db,'SELECT RELEASE_LOCK(?)',[$lock]); }
