<?php
require __DIR__.'/session.php';
header('Content-Type: application/json');
echo json_encode(['token'=>$_SESSION['csrf']]);
