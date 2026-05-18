const form = document.getElementById('loginForm');
const msg = document.getElementById('message');

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = '';
    msg.classList.remove('success', 'error');

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ message: 'Error en la petición' }));
        msg.textContent = data.message || 'Credenciales incorrectas';
        msg.classList.add('error');
        return;
      }

      msg.textContent = 'Sesión iniciada correctamente. Redirigiendo...';
      msg.classList.add('success');
      setTimeout(() => { window.location.href = '/api/v1/profile'; }, 900);
    } catch (err) {
      msg.textContent = 'No se pudo conectar con el servidor.';
      msg.classList.add('error');
    }
  });
}
