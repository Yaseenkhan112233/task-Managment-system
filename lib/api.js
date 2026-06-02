const API_BASE = '/api'

let getIdToken = null
let getDevUser = null

export function setAuthTokenGetter(fn) {
  getIdToken = fn
}

export function setDevUserGetter(fn) {
  getDevUser = fn
}

async function request(path, options = {}, retried = false) {
  const headers = { 'Content-Type': 'application/json', ...options.headers }

  if (getIdToken) {
    const token = await getIdToken(retried)
    if (token) headers.Authorization = `Bearer ${token}`
  }

  if (getDevUser) {
    const devUser = getDevUser()
    if (devUser?.uid && devUser?.role) {
      headers['x-dev-user'] = JSON.stringify(devUser)
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}))
    const message = errorBody.message || 'Request failed'

    if (
      !retried &&
      response.status === 401 &&
      getIdToken &&
      (message.includes('expired') || message.includes('sign in') || message.includes('Invalid'))
    ) {
      const freshToken = await getIdToken(true)
      if (freshToken) {
        return request(path, options, true)
      }
    }

    throw new Error(message)
  }

  return response.json()
}

export const api = {
  health: () => request('/health'),
  getMe: () => request('/me'),
  lookupEmployeeByEmail: (email) => request(`/employees/lookup?email=${encodeURIComponent(email)}`),
  getEmployees: () => request('/employees'),
  createEmployee: (payload) => request('/employees', { method: 'POST', body: JSON.stringify(payload) }),
  updateEmployee: (employeeId, payload) =>
    request(`/employees/${employeeId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteEmployee: (employeeId) => request(`/employees/${employeeId}`, { method: 'DELETE' }),
  getAdmins: () => request('/admins'),
  createAdmin: (payload) => request('/admins', { method: 'POST', body: JSON.stringify(payload) }),
  getTasks: () => request('/tasks'),
  getMyTasks: () => request('/tasks/mine'),
  suggestTask: (payload) => request('/tasks/suggest', { method: 'POST', body: JSON.stringify(payload) }),
  createTask: (payload) => request('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  assignTask: (taskId, employeeId) =>
    request(`/tasks/${taskId}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ employeeId }),
    }),
  updateTaskStatus: (taskId, status) =>
    request(`/tasks/${taskId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  getLogs: () => request('/logs'),
  seed: () => request('/seed', { method: 'POST' }),
}
