const profileInfo = document.getElementById('profileInfo');
const logoutButton = document.getElementById('logoutButton');

function showProfile(user) {
  if (!profileInfo) return;
  profileInfo.innerHTML = `
    <p><strong>Email:</strong> ${user.email}</p>
    <p><strong>Rol:</strong> ${user.role}</p>
  `;
}

async function loadProfile() {
  try {
    const res = await fetch('/api/v1/profile', {
      credentials: 'include',
    });
    if (!res.ok) {
      window.location.href = '/';
      return;
    }
    const data = await res.json();
    showProfile(data);
  } catch (err) {
    window.location.href = '/';
  }
}

async function logout() {
  try {
    await fetch('/api/v1/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
  } finally {
    window.location.href = '/';
  }
}

if (logoutButton) {
  logoutButton.addEventListener('click', logout);
}

loadProfile();
