<?php require __DIR__.'/guard.php'; ?>
<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Change password | Admin Studio</title>
<link rel="stylesheet" href="assets/admin.css">
<script src="../assets/js/security.js"></script>
<script src="assets/password.js" defer></script>
</head><body>
<main class="panel" style="max-width:460px;margin:10vh auto;padding:28px">
<a href="index.php">Back to dashboard</a>
<h1>Change password</h1>
<form class="modal-form">
<label>Current password<input name="password" type="password" autocomplete="current-password" required></label>
<label>New password (at least 14 characters)<input name="newPassword" type="password" autocomplete="new-password" minlength="14" required></label>
<label>Confirm new password<input name="confirm" type="password" autocomplete="new-password" required></label>
<p role="alert"></p>
<button class="primary">Save and sign out</button>
</form></main></body></html>
