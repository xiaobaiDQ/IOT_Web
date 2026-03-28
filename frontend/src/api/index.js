import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const requestUrl = err.config?.url || ''
    const isAuthRequest = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register')
    const isLoginPage = window.location.pathname === '/login'

    if (err.response?.status === 401 && !isAuthRequest && !isLoginPage) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// Auth
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
}

// Users
export const userAPI = {
  create: (data) => api.post('/users/', data),
  list: () => api.get('/users/'),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
}

// Products
export const productAPI = {
  list: () => api.get('/products/'),
  get: (id) => api.get(`/products/${id}`),
  create: (data) => api.post('/products/', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
}

// Devices
export const deviceAPI = {
  list: () => api.get('/devices/'),
  get: (deviceId) => api.get(`/devices/${deviceId}`),
  create: (data) => api.post('/devices/', data),
  update: (deviceId, data) => api.put(`/devices/${deviceId}`, data),
  delete: (deviceId) => api.delete(`/devices/${deviceId}`),
}

// Device Groups
export const groupAPI = {
  list: () => api.get('/device-groups/'),
  create: (data) => api.post('/device-groups/', data),
  delete: (id) => api.delete(`/device-groups/${id}`),
}

// Data
export const dataAPI = {
  getHistory: (deviceId, limit = 100, offset = 0) =>
    api.get(`/data/${deviceId}`, { params: { limit, offset } }),
  getChart: (deviceId, key, hours = 24) =>
    api.get(`/data/${deviceId}/chart/${key}`, { params: { hours } }),
}

// Commands
export const commandAPI = {
  send: (data) => api.post('/commands/', data),
  list: (deviceId) => api.get(`/commands/${deviceId}`),
}

// Logs
export const logAPI = {
  list: (params) => api.get('/logs/', { params }),
}

// Alarms
export const alarmAPI = {
  getRules: (deviceId) => api.get(`/alarm/rules/${deviceId}`),
  saveRule: (data) => api.post('/alarm/rules', data),
  getLogs: (params) => api.get('/alarm/logs', { params }),
  testAlarm: (data) => api.post('/alarm/test', data),
}

export default api
