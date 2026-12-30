// Start while the browser parses the page. The UI handles network failures.
if (!window.storeReady) window.catalogRequest = fetch('api/bootstrap.php', {cache:'no-store'}).catch(() => null);
