const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const loginMessage = document.getElementById('loginMessage');
const registerMessage = document.getElementById('registerMessage');

function setMessage(element, text, type) {
  if (!element) return;
  element.textContent = text;
  element.className = `message ${type}`;
}

async function submitForm(url, data) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(data),
  });
  return res;
}

if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    setMessage(loginMessage, '', '');

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    try {
      const res = await submitForm('/api/v1/auth/login', { email, password });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ message: 'Error en la petición' }));
        setMessage(loginMessage, data.message || 'Credenciales incorrectas', 'error');
        return;
      }
      setMessage(loginMessage, 'Sesión iniciada correctamente. Redirigiendo...', 'success');
      setTimeout(() => { window.location.href = '/welcome'; }, 900);
    } catch (err) {
      setMessage(loginMessage, 'Error de conexión con el servidor.', 'error');
    }
  });
}

if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    setMessage(registerMessage, '', '');

    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;

    try {
      const res = await submitForm('/api/v1/auth/register', { email, password });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ message: 'Error al registrar' }));
        setMessage(registerMessage, data.message || 'No se pudo registrar', 'error');
        return;
      }
      setMessage(registerMessage, 'Usuario creado correctamente. Ya puedes iniciar sesión.', 'success');
      registerForm.reset();
    } catch (err) {
      setMessage(registerMessage, 'Error de conexión con el servidor.', 'error');
    }
  });
}
