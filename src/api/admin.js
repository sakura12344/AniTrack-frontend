import api from "./api.js"

function pageResult(payload) {
  const data = payload?.data ?? payload ?? {}
  return {
    items: Array.isArray(data.content) ? data.content : [],
    number: data.number ?? 0,
    totalPages: data.totalPages ?? 1,
    totalElements: data.totalElements ?? 0,
  }
}

async function getAnime(page = 0, size = 20, keyword = "") {
  const title = keyword.trim()
  const path = title ? "/anime/search/title" : "/anime/page"
  const params = title
    ? { title, page, size }
    : { page, size, sortBy: "createdAt", sortDir: "desc" }
  const response = await api.get(path, { params })
  return pageResult(response.data)
}

async function exportAnime(keyword = "") {
  const response = await api.get("/anime/export", {
    params: keyword.trim() ? { keyword: keyword.trim() } : undefined,
    responseType: "blob",
    timeout: 300000,
  })
  return response.data
}

async function getAnimeImportTemplate() {
  const response = await api.get("/anime/import-template", {
    responseType: "blob",
  })
  return response.data
}

async function importAnime(file) {
  const formData = new FormData()
  formData.append("file", file)
  const response = await api.post("/anime/import", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 300000,
  })
  return response.data?.data ?? response.data
}

async function createAnime(anime) {
  const response = await api.post("/anime", anime)
  return response.data?.data ?? response.data
}

async function updateAnime(id, anime) {
  const response = await api.put(`/anime/${id}`, anime)
  return response.data?.data ?? response.data
}

async function deleteAnime(id) {
  await api.delete(`/anime/${id}`)
}

async function setAnimeGenres(id, genreIds) {
  await api.put(`/anime/${id}/genres`, genreIds)
}

async function getGenres() {
  const response = await api.get("/genre")
  const data = response.data?.data ?? response.data
  return Array.isArray(data) ? data : []
}

async function createGenre(genre) {
  const response = await api.post("/genre", genre)
  return response.data?.data ?? response.data
}

async function updateGenre(id, genre) {
  const response = await api.put(`/genre/${id}`, genre)
  return response.data?.data ?? response.data
}

async function deleteGenre(id) {
  await api.delete(`/genre/${id}`)
}

async function getUserCount() {
  const response = await api.get("/user/count")
  return response.data?.data ?? response.data
}

async function getUsers({ role, page = 0, size = 20, field = "", query = "" }) {
  const params = { page, size }
  let path = "/user/role"
  if (query.trim()) {
    if (field === "email") {
      path = "/user/search/email"
      params.email = query.trim()
    } else {
      path = "/user/search/username"
      params.username = query.trim()
    }
  } else {
    params.role = role
  }
  const response = await api.get(path, { params })
  return pageResult(response.data)
}

async function deleteUser(id) {
  await api.delete(`/user/${id}`)
}

async function updateUserRole(id, role) {
  const response = await api.put(`/user/${id}/role`, { role })
  return response.data?.data ?? response.data
}

async function updateAdminUser(id, user) {
  const response = await api.put(`/admin/users/${id}`, user)
  return response.data?.data ?? response.data
}

async function createAdminUser(user) {
  const response = await api.post("/admin/users", user)
  return response.data?.data ?? response.data
}

async function getAdminUserAnime(page = 0, size = 20, keyword = "") {
  const response = await api.get("/admin/user-anime", {
    params: { page, size, keyword: keyword.trim() },
  })
  return pageResult(response.data)
}

async function createAdminUserAnime(record) {
  const response = await api.post("/admin/user-anime", record)
  return response.data?.data ?? response.data
}

async function updateAdminUserAnime(id, record) {
  const response = await api.put(`/admin/user-anime/${id}`, record)
  return response.data?.data ?? response.data
}

async function deleteAdminUserAnime(id) {
  await api.delete(`/admin/user-anime/${id}`)
}

async function getAdminRecommendations(page = 0, size = 20, keyword = "") {
  const response = await api.get("/admin/recommendations", {
    params: { page, size, keyword: keyword.trim() },
  })
  return pageResult(response.data)
}

async function createAdminRecommendation(recommendation) {
  const response = await api.post("/admin/recommendations", recommendation)
  return response.data?.data ?? response.data
}

async function deleteAdminRecommendation(userId, animeId) {
  await api.delete(`/admin/recommendations/${userId}/${animeId}`)
}

export {
  createGenre,
  createAnime,
  createAdminUserAnime,
  createAdminRecommendation,
  createAdminUser,
  deleteGenre,
  deleteAnime,
  deleteAdminUserAnime,
  deleteAdminRecommendation,
  deleteUser,
  getAnime,
  exportAnime,
  getAnimeImportTemplate,
  importAnime,
  getAdminUserAnime,
  getAdminRecommendations,
  getGenres,
  getUserCount,
  getUsers,
  updateAdminUser,
  setAnimeGenres,
  updateAnime,
  updateAdminUserAnime,
  updateGenre,
  updateUserRole,
}
