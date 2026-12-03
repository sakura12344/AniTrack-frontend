import api from "./api.js"

const STORAGE_KEY_USER = "currentUser"
const STORAGE_KEY_TOKEN = "auth_token"
const STORAGE_KEY_REFRESH = "refresh_token"

function unwrapResponseData(payload) {
  if (payload && typeof payload === "object" && "data" in payload) {
    return payload.data
  }
  return payload
}

function normalizeAuthResponse(payload) {
  const data = unwrapResponseData(payload) ?? {}
  const userInfo = data.user ?? {}
  const userId =
    userInfo.userId ??
    userInfo.id ??
    data.userId ??
    data.id ??
    data.uid ??
    null

  const normalizedUser = {
    ...userInfo,
    userId,
    id: userId,
    username: userInfo.username ?? data.username ?? null,
    email: userInfo.email ?? data.email ?? null,
    role: userInfo.role ?? data.role ?? null,
  }

  return {
    accessToken: data.accessToken ?? data.token ?? data.access_token ?? null,
    refreshToken: data.refreshToken ?? data.refresh_token ?? null,
    user: normalizedUser,
    userId,
    username: normalizedUser.username,
    email: normalizedUser.email,
  }
}

async function login(username, password) {
  const response = await api.post("/user/login", { username, password })
  const auth = normalizeAuthResponse(response.data)

  if (!auth.accessToken) {
    throw new Error("登录响应缺失 accessToken")
  }

  localStorage.setItem(STORAGE_KEY_TOKEN, auth.accessToken)
  if (auth.refreshToken) {
    localStorage.setItem(STORAGE_KEY_REFRESH, auth.refreshToken)
  }

  const savedUser = {
    userId: auth.userId,
    id: auth.userId,
    username: auth.username,
    displayName: auth.user.displayName ?? auth.username,
    email: auth.email,
    role: auth.user.role,
    avatarUrl: auth.user.avatarUrl ?? null,
  }
  localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(savedUser))

  return { ...auth, user: savedUser }
}

async function register(username, email, password) {
  const response = await api.post("/user/register", { username, email, password })
  return unwrapResponseData(response.data)
}

async function logout() {
  try {
    const refreshToken = localStorage.getItem(STORAGE_KEY_REFRESH)
    await api.post("/auth/logout", refreshToken ? { refreshToken } : undefined)
  } catch {
    // ignore
  } finally {
    clearAuth()
  }
}

function clearAuth() {
  localStorage.removeItem(STORAGE_KEY_TOKEN)
  localStorage.removeItem(STORAGE_KEY_REFRESH)
  localStorage.removeItem(STORAGE_KEY_USER)
}

function getCurrentUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USER)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function isAuthenticated() {
  return !!localStorage.getItem(STORAGE_KEY_TOKEN)
}

export { login, register, logout, clearAuth, getCurrentUser, isAuthenticated }
