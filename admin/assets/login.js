document.getElementById('login').addEventListener('submit', async function (event) {
  event.preventDefault();
  const button = this.querySelector('button');
  const error = document.getElementById('error');
  button.disabled = true;
  error.textContent = '';
  try {
    const response = await storeFetch('../api/auth.php', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        action: 'login', contact: this.elements.username.value.trim(),
        password: this.elements.password.value
      })
    });
    if (response.status === 403) throw Error('Session expired. Allow cookies and refresh the page.');
    if (response.status === 429) throw Error('Too many attempts. Please try again later.');
    if (response.status >= 500) throw Error('The server could not complete sign-in. Please try again later.');
    if (!response.ok || (await response.json()).role !== 'admin') throw Error('Invalid admin credentials');
    location.replace('index.php');
  } catch (err) {
    error.textContent = err.message;
    button.disabled = false;
  }
});
