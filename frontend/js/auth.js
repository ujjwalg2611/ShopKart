/* ============================================================
   ShopKart — Auth Logic (Login / Register / OTP)
============================================================ */

// ---------- Login ----------
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const btn = document.getElementById('loginBtn');
    btn.disabled = true; btn.textContent = 'Logging in...';

    try {
      const data = await api.post('/auth/login', { email, password });
      store.setUser(data.user, data.token);
      await mergeGuestCart();
      showToast(`Welcome back, ${data.user.name.split(' ')[0]}!`, 'success');
      setTimeout(() => navigateTo(data.user.role === 'admin' ? 'admin.html' : 'index.html'), 800);
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false; btn.textContent = 'Login';
    }
  });
}

// Forgot password (simulated OTP flow)
const forgotLink = document.getElementById('forgotPasswordLink');
if (forgotLink) {
  forgotLink.addEventListener('click', (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    if (!email) { showToast('Please enter your email first', 'warning'); return; }
    document.getElementById('otpModal').classList.add('active');
  });
}

const otpModal = document.getElementById('otpModal');
if (otpModal) {
  document.getElementById('closeOtpModal').onclick = () => otpModal.classList.remove('active');
  document.getElementById('cancelOtpBtn').onclick = () => otpModal.classList.remove('active');
  document.getElementById('verifyOtpBtn').onclick = () => {
    const otp = document.getElementById('otpInput').value.trim();
    if (otp === '123456') {
      showToast('OTP verified! Password reset link sent to your email (simulated).', 'success');
      otpModal.classList.remove('active');
    } else {
      showToast('Invalid OTP. Try 123456 for this demo.', 'error');
    }
  };
}

// ---------- Register ----------
const registerForm = document.getElementById('registerForm');
if (registerForm) {
  const passwordInput = document.getElementById('regPassword');
  passwordInput.addEventListener('input', () => {
    const val = passwordInput.value;
    const bar = document.getElementById('strengthBar');
    const label = document.getElementById('strengthLabel');
    bar.className = 'password-strength';
    if (val.length === 0) { label.textContent = ''; return; }
    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    if (score <= 1) { bar.classList.add('strength-weak'); label.textContent = 'Weak password'; label.style.color = 'var(--danger)'; }
    else if (score <= 3) { bar.classList.add('strength-medium'); label.textContent = 'Medium strength'; label.style.color = 'var(--warning)'; }
    else { bar.classList.add('strength-strong'); label.textContent = 'Strong password'; label.style.color = 'var(--success)'; }
  });

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const password = document.getElementById('regPassword').value;
    const btn = document.getElementById('registerBtn');

    if (password.length < 6) { showToast('Password must be at least 6 characters', 'error'); return; }

    btn.disabled = true; btn.textContent = 'Creating account...';
    try {
      const data = await api.post('/auth/register', { name, email, phone, password });
      store.setUser(data.user, data.token);
      await mergeGuestCart();
      showToast(`Welcome to ShopKart, ${data.user.name.split(' ')[0]}!`, 'success');
      setTimeout(() => navigateTo('index.html'), 800);
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false; btn.textContent = 'Create Account';
    }
  });
}

// Merge guest cart (localStorage) into user cart after login
async function mergeGuestCart() {
  const guestCart = JSON.parse(localStorage.getItem('shopkart_guest_cart') || '{"items":[]}');
  if (guestCart.items.length === 0) return;
  for (const item of guestCart.items) {
    try { await api.post('/cart', { productId: item.product, quantity: item.quantity, variant: item.variant || '' }); }
    catch (err) { console.error('Failed to merge cart item', err); }
  }
  localStorage.removeItem('shopkart_guest_cart');
  await loadCart();
}
