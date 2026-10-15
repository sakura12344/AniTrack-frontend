import axios from "axios"

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
})

const getAccessToken = () => localStorage.getItem("auth_token")
const getRefreshToken = () => localStorage.getItem("refresh_token")
const clearAuthState = () => {
  localStorage.removeItem("auth_token")
  localStorage.removeItem("refresh_token")
  localStorage.removeItem("currentUser")
}

api.interceptors.request.use(
  (config) => {
    const token = getAccessToken()
    if (token) {
      config.headers = config.headers || {}
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

let isRefreshing = false
let refreshQueue = []

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config || {}

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshQueue.push({ resolve, reject, config: originalRequest })
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const refreshToken = getRefreshToken()
        if (!refreshToken) throw new Error("无刷新令牌")

        const response = await axios.post(`${api.defaults.baseURL}/user/refresh-token`, {
          refreshToken,
        })

        const payload = response.data?.data ?? response.data ?? {}
        const newToken = payload.accessToken ?? payload.token ?? payload.access_token
        const newRefreshToken =
          payload.refreshToken ?? payload.refresh_token ?? payload.refreshToken

        if (!newToken) throw new Error("刷新令牌响应格式异常")

        localStorage.setItem("auth_token", newToken)
        if (newRefreshToken) {
          localStorage.setItem("refresh_token", newRefreshToken)
        }

        originalRequest.headers = originalRequest.headers || {}
        originalRequest.headers.Authorization = `Bearer ${newToken}`

        refreshQueue.forEach(({ resolve, config }) => {
          config.headers = config.headers || {}
          config.headers.Authorization = `Bearer ${newToken}`
          resolve(api(config))
        })
        refreshQueue = []

        return api(originalRequest)
      } catch (refreshError) {
        clearAuthState()

        refreshQueue.forEach(({ reject }) => {
          reject({ status: 401, message: "登录已过期，请重新登录" })
        })
        refreshQueue = []

        window.location.href = "/login"
        return Promise.reject({
          status: 401,
          message: "登录已过期，请重新登录",
          cause: refreshError,
        })
      } finally {
        isRefreshing = false
      }
    }

    if (error.code === "ECONNABORTED") {
      return Promise.reject({ status: 0, message: "请求超时，请稍后重试" })
    }
    if (!error.response) {
      return Promise.reject({
        status: 0,
        message: "网络异常，请检查网络连接后重试",
      })
    }

    const { status, data } = error.response
    const message =
      data?.message ||
      data?.error?.message ||
      {
        400: "请求参数有误",
        401: "账号或密码错误",
        403: "账号或密码错误",
        404: "请求的资源不存在",
        409: "数据冲突，请检查后重试",
        429: "操作过于频繁，请稍后重试",
        500: "系统繁忙，请稍后重试",
        503: "系统繁忙，请稍后重试",
      }[status] ||
      "系统繁忙，请稍后重试"

    return Promise.reject({ status, message, errorBody: data?.error || data || null })
  },
)

export default api
