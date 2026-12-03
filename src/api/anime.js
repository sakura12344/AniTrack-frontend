import api from "./api.js"

function unwrapResponseData(payload) {
  if (payload && typeof payload === "object" && "data" in payload) {
    return payload.data
  }
  return payload
}

function normalizePageResult(payload, page = 1) {
  const data = unwrapResponseData(payload) ?? {}

  if (Array.isArray(data)) {
    return {
      items: data,
      currentPage: page,
      lastPage: 1,
      total: data.length,
    }
  }

  const items = Array.isArray(data.content) ? data.content : Array.isArray(data.items) ? data.items : []
  const currentPage =
    typeof data.currentPage === "number"
      ? data.currentPage
      : typeof data.number === "number"
        ? data.number + 1
        : page
  const lastPage =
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

  return { items, currentPage, lastPage, total }
}

async function browseAnime(
  {
    page = 1,
    perPage = 20,
    sort = "POPULARITY_DESC",
    keyword,
    genre,
    seasonYear,
    season,
    status,
    adultFilter,
    excludeUnlicensed,
  } = {},
  signal,
) {
  const normalizedPage = Math.max(1, Number(page) || 1)
  const normalizedSize = Math.max(1, Number(perPage) || 20)

  const response = await api.get("/anilist/browse", {
    params: {
      page: normalizedPage,
      per_page: normalizedSize,
      keyword,
      genre: genre && genre !== "全部" ? genre : undefined,
      seasonYear: seasonYear ? Number(seasonYear) : undefined,
      season: season || undefined,
      status: status || undefined,
      sort,
      adultFilter,
      excludeUnlicensed,
    },
    signal,
  })

  return normalizePageResult(response.data, normalizedPage)
}

async function fetchGenres() {
  const response = await api.get("/anilist/genres")
  const data = unwrapResponseData(response.data)
  return Array.isArray(data) ? data : []
}

async function fetchAnimeDetail(id) {
  const response = await api.get(`/anilist/anime/${id}`)
  return unwrapResponseData(response.data) ?? null
}

export { browseAnime, fetchGenres, fetchAnimeDetail }
