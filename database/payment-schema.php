<?php
declare(strict_types=1);
function migratePayments(PDO $db): void {
    $add = function (string $table, string $column, string $definition) use ($db) {
        $q = $db->prepare('SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?');
        $q->execute([$table, $column]);
        if (!$q->fetchColumn()) $db->exec("ALTER TABLE `$table` ADD COLUMN `$column` $definition");
    };
    $db->exec("ALTER TABLE orders MODIFY payment_method ENUM('UPI','Card','NetBanking','COD','Cash','PhonePe') DEFAULT 'COD'");
    $add('orders','payment_status',"ENUM('Unpaid','Pending','Paid','Failed','Expired','ReviewRequired') NOT NULL DEFAULT 'Unpaid'");
    $add('orders','paid_at','DATETIME NULL');
    $add('orders','inventory_status',"ENUM('Reserved','Committed','Released') NOT NULL DEFAULT 'Committed'");
    $add('orders','payment_expires_at','DATETIME NULL');
    $add('orders','payment_access_hash','CHAR(64) NULL');
    $add('orders','buy_now','TINYINT(1) NOT NULL DEFAULT 0');
    $add('checkout_requests','owner_ref','VARCHAR(80) NULL');
    $add('checkout_requests','payload_hash','CHAR(64) NULL');
    $db->exec(file_get_contents(__DIR__.'/payments.sql'));
}
