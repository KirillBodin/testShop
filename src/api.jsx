
const API_BASE =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "") || "https://shoptest-fmov.onrender.com";


let _token = null;
export const getToken = () => _token || localStorage.getItem('jwt') || null;
export const setToken = (t) => {
  _token = t;
  if (t) localStorage.setItem('jwt', t);
  else localStorage.removeItem('jwt');
};


const readAuthHeader = (res) => {
  const h = res.headers.get('Authorization');
  if (h && h.startsWith('Bearer ')) setToken(h.slice(7));
};


const toJson = async (res) => {
  const text = await res.text();
  try { return text ? JSON.parse(text) : {}; } catch { return {}; }
};


export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const t = getToken();
  if (auth && t) headers.Authorization = `Bearer ${t}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });


  readAuthHeader(res);

  if (!res.ok) {
    const data = await toJson(res);
    const err = new Error(data.message || `${res.status} ${res.statusText}`);
    err.status = res.status;
    err.code = data.error || 'unknown_error';
    throw err;
  }
  return toJson(res);
}


export const AuthAPI = {

  register: async (user) => {
    const r = await fetch(`${API_BASE}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user })
    });
    readAuthHeader(r);
    if (!r.ok) throw await r.json();
    return r.json().catch(() => ({}));
  },

  login: async (user) => {
    const r = await fetch(`${API_BASE}/users/sign_in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user })
    });
    readAuthHeader(r);
    if (!r.ok) throw await r.json();
 
    return r.json().catch(() => ({}));
  },

  logout: () => api('/users/sign_out', { method: 'DELETE', auth: true })
};



export const ItemsAPI = {
  list: (q = '') =>
    api(`/api/v1/items${q ? `?q=${encodeURIComponent(q)}` : ''}`, { auth: false }),
  show: (id) => api(`/api/v1/items/${id}`, { auth: false })
};


export const ProfileAPI = {
  me: () => api('/api/v1/profile'),
  update: (user) => api('/api/v1/profile', { method: 'PATCH', body: { user } })
};



export const OrdersAPI = {

  list: () => api('/api/v1/orders'),
  show: (id) => api(`/api/v1/orders/${id}`),

  create: (items) => api('/api/v1/orders', { method: 'POST', body: { items } })
};



export const AdminUsersAPI = {
  list: () => api('/api/v1/users'),
  show: (id) => api(`/api/v1/users/${id}`),
  create: (user) => api('/api/v1/users', { method: 'POST', body: { user } }),
  update: (id, user) => api(`/api/v1/users/${id}`, { method: 'PATCH', body: { user } }),

 
  remove: (id, email) =>
    api(`/api/v1/users/${id}`, {
      method: 'DELETE',
      body: { id, confirm_email: email },
    }),
};




export const ItemsAPIEx = {
  create: (item) => api('/api/v1/items', { method: 'POST', body: { item } }),
  update: (id, item) => api(`/api/v1/items/${id}`, { method: 'PATCH', body: { item } }),
  remove: (id) => api(`/api/v1/items/${id}`, { method: 'DELETE' }), 
};
