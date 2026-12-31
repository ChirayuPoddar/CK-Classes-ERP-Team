import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5050/api/v1'

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else {
      prom.resolve(token)
    }
  })
  failedQueue = []
}

const getStoredToken = (key) => {
  try {
    return localStorage.getItem(key) || sessionStorage.getItem(key)
  } catch {
    return null
  }
}

const clearAllAuthTokens = () => {
  try {
    localStorage.removeItem('ck_token')
    localStorage.removeItem('ck_access_token')
    localStorage.removeItem('ck_refresh_token')
    sessionStorage.removeItem('ck_token')
    sessionStorage.removeItem('ck_access_token')
    sessionStorage.removeItem('ck_refresh_token')
  } catch {}
}

// Request Interceptor: Attach Bearer token from storage or let browser attach HttpOnly cookies
api.interceptors.request.use(
  (config) => {
    try {
      const token = getStoredToken('ck_access_token') || getStoredToken('ck_token')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
    } catch {}

    // Ensure FormData requests automatically generate boundary headers
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type']
      delete config.headers['content-type']
    }

    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

const formatApiError = (error = {}) => {
  if (!error) error = {}
  if (error instanceof Error && error.statusCode) {
    return error
  }
  const errorMessage = 
    error?.response?.data?.message || 
    error?.response?.data?.error?.message || 
    (typeof error?.response?.data?.error === 'string' ? error.response.data.error : null) || 
    error?.message || 
    'An unexpected error occurred'
  
  const customError = new Error(errorMessage)
  customError.code = error?.response?.data?.code || error?.response?.data?.error?.code || error?.code
  customError.status = error?.response?.status
  customError.statusCode = error?.response?.status
  customError.response = error?.response
  customError.data = error?.response?.data
  if (error?.response?.data?.errors) {
    customError.errors = error.response.data.errors
  }
  return customError
}

// Response Interceptor with automatic queueing for access token rotation
api.interceptors.response.use(
  (response) => {
    return response.data
  },
  async (error) => {
    const originalRequest = error.config

    // If request failed with 401 and hasn't been retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      const storedRefreshToken = getStoredToken('ck_refresh_token')
      if (originalRequest.url.includes('/auth/refresh') || originalRequest.url.includes('/auth/login') || (originalRequest.url.includes('/auth/me') && !storedRefreshToken)) {
        return Promise.reject(formatApiError(error))
      }

      if (isRefreshing) {
        // Queue the request until token refresh resolves
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then(() => {
            const currentToken = getStoredToken('ck_access_token') || getStoredToken('ck_token')
            if (currentToken && originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${currentToken}`
            }
            return api(originalRequest)
          })
          .catch((err) => {
            return Promise.reject(formatApiError(err))
          })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const storedRefreshToken = getStoredToken('ck_refresh_token')
        const useLocal = Boolean(typeof localStorage !== 'undefined' && localStorage.getItem('ck_refresh_token'))
        const targetStorage = useLocal ? localStorage : sessionStorage
        const refreshData = await axios.post(
          `${API_URL}/auth/refresh`,
          storedRefreshToken ? { refreshToken: storedRefreshToken } : {},
          {
            withCredentials: true,
            headers: storedRefreshToken ? { Authorization: `Bearer ${storedRefreshToken}` } : {}
          }
        )

        const resBody = refreshData?.data || {}
        const newAccessToken = resBody.accessToken || resBody.data?.accessToken
        if (newAccessToken && typeof targetStorage !== 'undefined') {
          try {
            targetStorage.setItem('ck_access_token', newAccessToken)
            if (resBody.refreshToken) targetStorage.setItem('ck_refresh_token', resBody.refreshToken)
          } catch {}
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
          }
        }

        isRefreshing = false
        processQueue(null, newAccessToken)

        return api(originalRequest)
      } catch (refreshError) {
        isRefreshing = false
        processQueue(formatApiError(refreshError), null)

        const status = refreshError?.response?.status
        const code = refreshError?.response?.data?.code || refreshError?.response?.data?.error?.code

        // Only redirect to login if refresh token request explicitly returned 401/403 or auth expired
        if (status === 401 || status === 403 || code === 'AUTH_EXPIRED' || code === 'TOKEN_EXPIRED' || code === 'SESSION_EXPIRED') {
          clearAllAuthTokens()

          if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/auth') && !originalRequest?.url?.includes('/auth/me')) {
            window.location.href = '/auth/login?session_expired=true'
          }
        }

        return Promise.reject(formatApiError(refreshError))
      }
    }

    return Promise.reject(formatApiError(error))
  }
)

api.clearCache = () => {}

export default api
