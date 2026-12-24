<?php
require __DIR__.'/../api/session.php';
if (($_SESSION['admin_user']['role'] ?? '') === 'admin') { header('Location: index.php'); exit; }
?>
<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Admin Sign In | Gulgul Thekua</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#faf3e9;color:#321d14;font-family:Arial,sans-serif}.card{width:min(420px,calc(100% - 32px));padding:38px;background:white;border:1px solid #ead9c7;border-radius:22px;box-shadow:0 16px 45px #321d141a;text-align:center}.card img{width:95px}h1{font-family:Georgia,serif;margin:16px 0 6px}p{color:#806d61;margin-bottom:28px}label{display:block;text-align:left;font-weight:600;margin:16px 0 6px}input{width:100%;padding:14px;border:1px solid #decbb9;border-radius:10px;font-size:16px}button{width:100%;border:0;border-radius:10px;background:#9e6020;color:#fff;font-weight:700;padding:15px;margin-top:24px;cursor:pointer}.error{color:#aa2929;min-height:20px;margin-top:12px}
</style>  <script src="../assets/js/vendor/purify.min.js"></script>
  <script src="../assets/js/security.js"></script>
</head><body><main class="card"><img src="../assets/img/gulgul-logo.png" alt="Gulgul Thekua"><h1>Admin Studio</h1><p>Sign in to manage your store</p><form id="login" method="post"><label for="username">Username</label><input id="username" name="username" autocomplete="username" required><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required><button>Sign In</button><div class="error" id="error" role="alert"></div></form></main><script src="assets/login.js?v=2"></script></body></html>
