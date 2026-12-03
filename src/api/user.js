import api from "./api.js"

const favoriteAniListIdsCache = new Map()
const favoriteAniListIdsRequests = new Map()

function unwrapResponseData(payload) {
  if (payload && typeof payload === "object" && "data" in payload) {
    return payload.data
  }
  return payload
}

function getCurrentUserId() {
  try {
    const raw = localStorage.getItem("currentUser")
    if (!raw) return null
    const user = JSON.parse(raw)
    return user?.userId ?? user?.id ?? null
  } catch {
    return null
  }
}

function normalizeCollectionItem(item) {
  if (!item) return item
  const animeData = item.anime || {}
  const realId =
    animeData.anilistId ?? item.animeId ?? animeData.id ?? item.id
  if (!realId) return item

  const rawGenres = animeData.genres ?? item.genres ?? []
  const normalized = {
    ...animeData,
    ...item,
    id: realId,
    animeId: realId,
    databaseAnimeId: animeData.id ?? item.databaseAnimeId,
    title: animeData.title ?? animeData.originalTitle ?? item.title,
    coverImage: animeData.coverImage ?? animeData.coverUrl ?? item.coverImage,
    episodes: animeData.episodes ?? animeData.episodeCount ?? item.episodes,
    duration: animeData.duration ?? item.duration,
    statusDesc: animeData.statusDesc ?? animeData.status ?? item.statusDesc,
    genres: Array.isArray(rawGenres)
      ? rawGenres
          .map((genre) => (typeof genre === "string" ? genre : genre?.name))
          .filter(Boolean)
      : rawGenres,
    anime: undefined,
  }

  if (typeof rawGenres === "string") {
    normalized.genres = rawGenres.split(",").filter(Boolean)
  }

  return normalized
}

function normalizePageResult(payload, page = 1) {
  const data = unwrapResponseData(payload) ?? {}

  if (Array.isArray(data)) {
    return {
      items: data.map(normalizeCollectionItem),
      currentPage: page,
      lastPage: 1,
      total: data.length,
    }
  }

  const items = Array.isArray(data.content) ? data.content : Array.isArray(data.items) ? data.items : []
  const pageNumber =
    typeof data.currentPage === "number"
      ? data.currentPage
      : typeof data.number === "number"
        ? data.number + 1
        : page
  const totalPages =
    typeof data.lastPage === "number"
      ? data.lastPage
      : typeof data.totalPages === "number"
        ? data.totalPages
        : 1
  const total =
    typeof data.total === "number"
      ? data.total
      : typeof data.totalElements === "number"
        ? data.totalElements
        : items.length

  return {
    items: items.map(normalizeCollectionItem),
    currentPage: pageNumber,
    lastPage: totalPages,
    total,
  }
}

async function fetchPreferences(userId = getCurrentUserId()) {
  if (!userId) return null
  const response = await api.get(`/user/${userId}/preferences`)
  return unwrapResponseData(response.data)
}

async function savePreferences(userId = getCurrentUserId(), data) {
  if (!userId) return null
  const response = await api.put(`/user/${userId}/preferences`, data)
  return unwrapResponseData(response.data)
}

async function uploadAvatar(file, userId = getCurrentUserId()) {
  if (!userId) {
    throw new Error("请先登录后再上传头像")
  }
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("请选择有效的图片文件")
  }

  const formData = new FormData()
  formData.append("file", file)
  const response = await api.post(`/user/${userId}/avatar/upload`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return unwrapResponseData(response.data)
}

async function updateDisplayName(displayName) {
  const normalizedName = typeof displayName === "string" ? displayName.trim() : ""
  if (!normalizedName) {
    throw new Error("显示名称不能为空")
  }

  const response = await api.put("/user/me/display-name", {
    displayName: normalizedName,
  })
  return unwrapResponseData(response.data)
}

async function fetchCollection(page = 1, pageSize = 100) {
  const userId = getCurrentUserId()
  if (!userId) return { items: [], currentPage: 1, lastPage: 1, total: 0 }

  const response = await api.get(`/user-anime/user/${userId}/favorites`, {
    params: { page: Math.max(0, Number(page) - 1), size: Math.min(Number(pageSize) || 20, 100) },
  })

  return normalizePageResult(response.data, Number(page) || 1)
}

async function fetchFavoriteAniListIds() {
  const userId = getCurrentUserId()
  if (!userId) return []

  const cacheKey = String(userId)
  if (favoriteAniListIdsCache.has(cacheKey)) {
    return [...favoriteAniListIdsCache.get(cacheKey)]
  }
  if (favoriteAniListIdsRequests.has(cacheKey)) {
    return [...(await favoriteAniListIdsRequests.get(cacheKey))]
  }

  const request = api
    .get(`/user-anime/user/${userId}/favorite-anilist-ids`)
    .then((response) => {
      const ids = unwrapResponseData(response.data)
      if (!Array.isArray(ids)) {
        throw new Error("收藏 ID 响应格式异常")
      }
      const normalizedIds = ids.map(String)
      favoriteAniListIdsCache.set(cacheKey, new Set(normalizedIds))
      return normalizedIds
    })
    .finally(() => {
      favoriteAniListIdsRequests.delete(cacheKey)
    })
  favoriteAniListIdsRequests.set(cacheKey, request)
  return [...(await request)]
}

async function toggleCollection(animeId) {
  const userId = getCurrentUserId()
  if (!userId || !animeId) {
    return null
  }

  const response = await api.post(`/user-anime/user/${userId}/anime/${animeId}/favorite`)
  const result = unwrapResponseData(response.data)
  const cacheKey = String(userId)
  const cachedIds = favoriteAniListIdsCache.get(cacheKey)
  if (cachedIds && result) {
    if (result.isFavorite) {
      cachedIds.add(String(animeId))
    } else {
      cachedIds.delete(String(animeId))
    }
  }
  return result
}

async function fetchLibrary(params = {}) {
  const userId = getCurrentUserId()
  if (!userId) return { items: [], currentPage: 1, lastPage: 1, total: 0 }

  const page = Number(params.page ?? 1)
  const size = Number(params.size ?? params.pageSize ?? 20)
  const requestParams = { page: Math.max(0, page - 1), size: Math.min(size, 100) }

  if (params.status) requestParams.status = params.status
  if (params.sort) requestParams.sort = params.sort

  const response = await api.get(`/user-anime/user/${userId}`, {
    params: requestParams,
  })

  return normalizePageResult(response.data, page)
}

async function fetchAllLibraryRecords(pageSize = 100) {
  const records = []
  let page = 1

  while (true) {
    const result = await fetchLibrary(page, pageSize)
    records.push(...result.items)
    if (page >= result.lastPage) break
    page += 1
  }

  return records
}

async function fetchRecentHistory(pageSize = 100) {
  const userId = getCurrentUserId()
  if (!userId) return []

  const records = []
  let page = 0

  while (true) {
    const response = await api.get(`/user-anime/user/${userId}/recent`, {
      params: { page, size: Math.min(Number(pageSize) || 100, 100) },
    })
    const result = normalizePageResult(response.data, page + 1)
    records.push(...result.items)
    if (page + 1 >= result.lastPage) break
    page += 1
  }

  return records.filter((record) => record.lastWatchedAt)
}

function normalizeAnimeReference(value) {
  if (value === null || value === undefined || value === "") return null

  if (typeof value === "string") {
    const trimmed = value.trim()
    if (!trimmed) return null
    return /^\d+$/.test(trimmed) ? Number(trimmed) : trimmed
  }

  return value
}

async function saveLibraryRecord(data) {
  const userId = getCurrentUserId()
  const rawAnimeId = normalizeAnimeReference(data?.animeId ?? data?.anilistId)
  if (!userId || rawAnimeId === null || rawAnimeId === undefined) {
    return null
  }

  const isAniListId = Number.isInteger(rawAnimeId) || (typeof rawAnimeId === "string" && /^\d+$/.test(rawAnimeId))
  const response = await api.post("/user-anime", {
    userId,
    ...(isAniListId ? { anilistId: Number(rawAnimeId) } : { animeId: rawAnimeId }),
    watchStatus: data.watchStatus,
    currentEpisode: data.currentEpisode,
  })
  return unwrapResponseData(response.data)
}

async function fetchLibraryRecord(animeId) {
  const userId = getCurrentUserId()
  if (!userId || !animeId) return null

  const response = await api.get(`/user-anime/user/${userId}/anime/${animeId}`)
  return normalizeCollectionItem(unwrapResponseData(response.data))
}

async function fetchAnimeNote(animeId) {
  const userId = getCurrentUserId()
  if (!userId || !animeId) return { note: "", noteImages: [] }

  const response = await api.get(`/user-anime/user/${userId}/anime/${animeId}`)
  const record = unwrapResponseData(response.data) ?? {}

  return {
    note: typeof record.note === "string" ? record.note : "",
    noteImages: Array.isArray(record.noteImages)
      ? record.noteImages.filter(Boolean)
      : [],
  }
}

async function saveAnimeNote(animeId, note) {
  const userId = getCurrentUserId()
  if (!userId || !animeId) return null

  const response = await api.put(`/user-anime/user/${userId}/anime/${animeId}/note`, {
    note: typeof note === "string" ? note : "",
  })
  return unwrapResponseData(response.data)
}

async function updateUserAnimeRating(databaseAnimeId, rating) {
  const userId = getCurrentUserId()
  if (!userId || !databaseAnimeId) {
    throw new Error("缺少用户或番剧记录，无法保存评分")
  }

  const response = await api.put(
    `/user-anime/user/${userId}/anime/${databaseAnimeId}/rating`,
    { rating: Number(rating) },
  )
  return unwrapResponseData(response.data)
}

async function addAnimeNoteImage(animeId, imageUrl) {
  const userId = getCurrentUserId()
  if (!userId || !animeId || !imageUrl) return null

  const response = await api.post(
    `/user-anime/user/${userId}/anime/${animeId}/note-images`,
    { imageUrl }
  )
  return unwrapResponseData(response.data)
}

async function ensureUserAnimeRecord(animeId) {
  const userId = getCurrentUserId()
  if (!userId || !animeId) return null

  try {
    const existing = await fetchLibraryRecord(animeId)
    if (existing) return existing
  } catch {
    // 记录不存在时再自动创建
  }

  const normalizedAnimeId = normalizeAnimeReference(animeId)
  const payload = Number.isInteger(normalizedAnimeId) || (typeof normalizedAnimeId === "string" && /^\d+$/.test(normalizedAnimeId))
    ? { anilistId: Number(normalizedAnimeId) }
    : { animeId: normalizedAnimeId }

  return saveLibraryRecord(payload)
}

async function uploadAnimeNoteImage(animeId, file) {
  const userId = getCurrentUserId()
  if (!userId || !animeId || !file || !file.type.startsWith("image/")) return null

  await ensureUserAnimeRecord(animeId)

  const formData = new FormData()
  formData.append("file", file)

  const response = await api.post(
    `/user-anime/user/${userId}/anime/${animeId}/note-images`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  )

  return unwrapResponseData(response.data)
}

async function removeAnimeNoteImage(animeId, imageUrl) {
  const userId = getCurrentUserId()
  if (!userId || !animeId || !imageUrl) return null

  const response = await api.delete(
    `/user-anime/user/${userId}/anime/${animeId}/note-images`,
    { data: { imageUrl } }
  )
  return unwrapResponseData(response.data)
}

async function clearAnimeNoteImages(animeId) {
  const userId = getCurrentUserId()
  if (!userId || !animeId) return null

  const response = await api.delete(
    `/user-anime/user/${userId}/anime/${animeId}/note-images/all`
  )
  return unwrapResponseData(response.data)
}

async function updateWatchProgress(animeId, progress) {
  const userId = getCurrentUserId()
  if (!userId || !animeId) return null

  const response = await api.put(`/user-anime/user/${userId}/anime/${animeId}/episode`, {
    episode: Number(progress),
  })
  return unwrapResponseData(response.data)
}

async function updateLastWatchedAt(databaseAnimeId) {
  const userId = getCurrentUserId()
  if (!userId || !databaseAnimeId) return null

  const response = await api.put(
    `/user-anime/user/${userId}/anime/${databaseAnimeId}/last-watched-at`,
  )
  return unwrapResponseData(response.data)
}

async function fetchFavorites(page = 1, pageSize = 20) {
  const userId = getCurrentUserId()
  if (!userId) return { items: [], currentPage: 1, lastPage: 1, total: 0 }

  const response = await api.get(`/user-anime/user/${userId}/favorites`, {
    params: { page: Math.max(0, Number(page) - 1), size: Math.min(Number(pageSize) || 20, 100) },
  })

  return normalizePageResult(response.data, Number(page) || 1)
}

async function fetchWatchingCards(page = 1, pageSize = 20) {
  const userId = getCurrentUserId()
  if (!userId) return { items: [], currentPage: 1, lastPage: 1, total: 0 }

  const response = await api.get(`/user-anime/user/${userId}/status`, {
    params: {
      status: "WATCHING",
      page: Math.max(0, Number(page) - 1),
      size: Math.min(Number(pageSize) || 20, 100),
    },
  })

  return normalizePageResult(response.data, Number(page) || 1)
}

async function fetchMyRecommendations() {
  const response = await api.get("/recommendations/me")
  const data = unwrapResponseData(response.data)
  const list = Array.isArray(data) ? data : []

  return list
    .map((item) => {
      if (!item) return null

      const realId = item.anilistId ?? item.id
      if (realId === null || realId === undefined) return null

      const rawGenres = item.genres ?? []
      const genres = Array.isArray(rawGenres)
        ? rawGenres
            .map((genre) => (typeof genre === "string" ? genre : genre?.name))
            .filter(Boolean)
        : []

      const score =
        item.externalScore !== null && item.externalScore !== undefined
          ? Number(item.externalScore)
          : null

      return {
        id: realId,
        databaseAnimeId: item.id ?? null,
        title: item.title ?? item.originalTitle ?? "",
        cover: item.coverUrl ?? "",
        score,
        episodes: item.episodeCount ?? null,
        status: item.status ?? "",
        year: item.releaseYear ?? null,
        genres,
      }
    })
    .filter(Boolean)
}

async function excludeRecommendation(animeId) {
  if (!animeId) {
    throw new Error("缺少动漫数据库 ID，无法屏蔽推荐")
  }
  await api.post(`/recommendations/me/exclusions/${animeId}`)
}

export {
  fetchPreferences,
  savePreferences,
  uploadAvatar,
  updateDisplayName,
  fetchCollection,
  fetchFavoriteAniListIds,
  toggleCollection,
  fetchLibrary,
  fetchAllLibraryRecords,
  fetchRecentHistory,
  saveLibraryRecord,
  fetchLibraryRecord,
  fetchAnimeNote,
  saveAnimeNote,
  updateUserAnimeRating,
  addAnimeNoteImage,
  ensureUserAnimeRecord,
  uploadAnimeNoteImage,
  removeAnimeNoteImage,
  clearAnimeNoteImages,
  updateWatchProgress,
  updateLastWatchedAt,
  fetchFavorites,
  fetchWatchingCards,
  fetchMyRecommendations,
  excludeRecommendation,
}