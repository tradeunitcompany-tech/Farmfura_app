const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('farmfura_token');
}

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

export const api = {
  sendOtp: (phone) => request('/auth/send-otp', { method: 'POST', body: JSON.stringify({ phone }) }),
  verifyOtp: (phone, otp) =>
    request('/auth/verify-otp', { method: 'POST', body: JSON.stringify({ phone, otp }) }),
  firebaseLogin: (idToken) =>
    request('/auth/firebase-login', { method: 'POST', body: JSON.stringify({ idToken }) }),
  getCategories: () => request('/products/categories'),
  getProducts: (category = 'all', search = '') => {
    const params = new URLSearchParams();
    if (category && category !== 'all') params.set('category', category);
    if (search) params.set('search', search);
    const q = params.toString();
    return request(`/products${q ? `?${q}` : ''}`);
  },
  getMe: () => request('/me'),
  getAddresses: () => request('/addresses'),
  addAddress: (body) => request('/addresses', { method: 'POST', body: JSON.stringify(body) }),
  getOrders: () => request('/orders'),
  placeOrder: (body) => request('/orders', { method: 'POST', body: JSON.stringify(body) }),
  updateOrder: (id, body) => request(`/orders/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  }),
  getDeliveryCharge: () => request('/admin/delivery-charge'),
};

export function saveSession(token, user) {
  localStorage.setItem('farmfura_token', token);
  localStorage.setItem('farmfura_user', JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem('farmfura_token');
  localStorage.removeItem('farmfura_user');
}

export function loadStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('farmfura_user'));
  } catch {
    return null;
  }
}
