import { useState, useMemo, useEffect } from "react"
import {
  fetchMyRecommendations,
} from "../../api/user.js"
import { browseAnime } from "../../api/anime.js"
import AnimeDetailLink from "../../components/AnimeDetailLink.jsx"

/* ------------------------------------------------------------------ */
/*  Categories                                                         */
/* ------------------------------------------------------------------ */
const CATEGORIES = [
  { id: "all", label: "全部" },
  { id: "trending", label: "热门 trending" },
  { id: "season", label: "本季新番" },
  { id: "top", label: "高分神作" },
  { id: "similar", label: "猜你喜欢" },
]

async function loadRecommendationSections() {
  const now = new Date()
  const season = ["WINTER", "SPRING", "SUMMER", "FALL"][
    Math.floor(now.getMonth() / 3)
  ]
  const toCatalogItems = (items, reason) =>
    items.map((item) => ({
      id: item.id,
      title: item.title,
      cover: item.coverImage,
      score: item.score,
      episodes: item.episodes,
      status: item.status,
      year: item.year,
      genres: item.genres ?? [],
      reason,
    }))

  const [trending, seasonal, topRated, similar] = await Promise.all([
    browseAnime({ page: 1, perPage: 20, sort: "TRENDING_DESC" }),
    browseAnime({
      page: 1,
      perPage: 20,
      seasonYear: now.getFullYear(),
      season,
      sort: "POPULARITY_DESC",
    }),
    browseAnime({ page: 1, perPage: 20, sort: "SCORE_DESC" }),
    fetchMyRecommendations(),
  ])

  return {
    trending: toCatalogItems(trending.items, "近期讨论度与热度较高"),
    season: toCatalogItems(
      seasonal.items,
      `${now.getFullYear()} 年${season}新番`,
    ),
    top: toCatalogItems(topRated.items, "AniList 高分作品"),
    similar: (Array.isArray(similar) ? similar : []).map((anime) => ({
      ...anime,
      reason: "根据您的观看与偏好智能推荐",
    })),
  }
}

/* ------------------------------------------------------------------ */
/*  Icons                                                              */
/* ------------------------------------------------------------------ */
function StarIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  )
}

function SparkleIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v2m0 14v2m9-9h-2M5 12H3m15.364-6.364-1.414 1.414M7.05 16.95l-1.414 1.414m12.728 0-1.414-1.414M7.05 7.05 5.636 5.636" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function FilmIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
      <line x1="7" y1="2" x2="7" y2="22" />
      <line x1="17" y1="2" x2="17" y2="22" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <line x1="2" y1="7" x2="7" y2="7" />
      <line x1="2" y1="17" x2="7" y2="17" />
      <line x1="17" y1="17" x2="22" y2="17" />
      <line x1="17" y1="7" x2="22" y2="7" />
    </svg>
  )
}

function FilterIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/*  Components                                                         */
/* ------------------------------------------------------------------ */

function StatusBadge({ status }) {
  const config = {
    FINISHED: { label: "已完结", className: "bg-emerald-50 text-emerald-600" },
    RELEASING: { label: "连载中", className: "bg-sky-50 text-sky-600" },
  }
  const cfg = config[status] || {
    label: status,
    className: "bg-slate-50 text-slate-500",
  }
  return (
    <span
      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${cfg.className}`}
    >
      {cfg.label}
    </span>
  )
}

function AnimeCard({ anime }) {
  const [imgError, setImgError] = useState(false)

  return (
    <div className="bg-white rounded-xl border border-[#e2e8f0] overflow-hidden hover:border-sky-200 hover:shadow-md transition-all duration-200">
      <AnimeDetailLink
        animeId={anime.id}
        recommendationDatabaseId={anime.databaseAnimeId}
        className="group block cursor-pointer"
      >
        {/* Cover */}
        <div className="relative aspect-[3/4] bg-sky-50 overflow-hidden">
          {!imgError ? (
            <img
              src={anime.cover}
              alt={anime.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-sky-300">
              <FilmIcon className="w-10 h-10 mb-2" />
              <span className="text-xs">暂无封面</span>
            </div>
          )}

          {/* Score Badge */}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2 py-1 bg-black/60 backdrop-blur-sm rounded-md">
            <StarIcon className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs font-bold text-white">
              {anime.score == null ? "暂无评分" : anime.score.toFixed(1)}
            </span>
          </div>

          {/* Status Badge */}
          <div className="absolute top-2.5 left-2.5">
            <StatusBadge status={anime.status} />
          </div>

          {/* Hover Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-3">
            <p className="text-white text-xs line-clamp-2">{anime.reason}</p>
          </div>
        </div>

        {/* Info */}
        <div className="p-3">
          <h3 className="text-sm font-semibold text-[#0f172a] truncate group-hover:text-sky-600 transition-colors duration-150">
            {anime.title}
          </h3>
          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            {anime.genres.slice(0, 2).map((g, i) => (
              <span
                key={i}
                className="text-[10px] px-1.5 py-0.5 bg-[#f1f5f9] text-[#64748b] rounded"
              >
                {g}
              </span>
            ))}
            {anime.genres.length > 2 && (
              <span className="text-[10px] text-[#94a3b8]">
                +{anime.genres.length - 2}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between mt-2">
            {anime.episodes != null && (
              <span className="text-xs text-[#94a3b8]">{anime.episodes} 集</span>
            )}
            <span className="text-xs text-[#94a3b8]">{anime.year ?? "年份未知"}</span>
          </div>
        </div>
      </AnimeDetailLink>
    </div>
  )
}

function FeaturedCard({ anime }) {
  const [imgError, setImgError] = useState(false)

  return (
    <div className="rounded-xl overflow-hidden border border-[#e2e8f0] hover:border-sky-200 hover:shadow-lg transition-all duration-200">
      <AnimeDetailLink
        animeId={anime.id}
        recommendationDatabaseId={anime.databaseAnimeId}
        className="group block cursor-pointer"
      >
        <div className="relative aspect-[16/9] bg-sky-50">
          {!imgError ? (
            <img
              src={anime.cover}
              alt={anime.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-sky-300">
              <FilmIcon className="w-12 h-12" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

          {/* Content */}
          <div className="absolute bottom-0 left-0 right-0 p-4">
            <div className="flex items-center gap-2 mb-2">
              <StatusBadge status={anime.status} />
              <div className="flex items-center gap-1">
                <StarIcon className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-xs font-bold text-white">
                  {anime.score == null ? "暂无评分" : anime.score.toFixed(1)}
                </span>
              </div>
            </div>
            <h3 className="text-lg font-bold text-white mb-1">{anime.title}</h3>
            <p className="text-sm text-white/80 line-clamp-1">{anime.reason}</p>
            <div className="flex items-center gap-2 mt-2">
              {anime.genres.slice(0, 3).map((g, i) => (
                <span
                  key={i}
                  className="text-[10px] px-2 py-0.5 bg-white/20 backdrop-blur-sm text-white rounded-full"
                >
                  {g}
                </span>
              ))}
            </div>
          </div>
        </div>
      </AnimeDetailLink>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */
function Recommend() {
  const [activeCategory, setActiveCategory] = useState("all")
  const [sections, setSections] = useState({
    trending: [],
    season: [],
    top: [],
    similar: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [actionError, setActionError] = useState("")
  useEffect(() => {
    let cancelled = false
    loadRecommendationSections()
      .then((loadedSections) => {
        if (cancelled) return
        setSections(loadedSections)
      })
      .catch(() => {
        if (!cancelled) setError("推荐加载失败，请稍后重试")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let active = true
    function handleRecommendationExcluded(event) {
      const excludedId = String(event.detail?.animeId ?? "")
      if (!excludedId) return
      setActionError("")
      setSections((current) => ({
        ...current,
        similar: current.similar.filter(
          (anime) => String(anime.databaseAnimeId) !== excludedId,
        ),
      }))
      fetchMyRecommendations()
        .then((recommendations) => {
          if (!active) return
          setSections((current) => ({
            ...current,
            similar: (Array.isArray(recommendations) ? recommendations : []).map(
              (anime) => ({
                ...anime,
                reason: "根据您的观看与偏好智能推荐",
              }),
            ),
          }))
        })
        .catch((refreshError) => {
          if (!active) return
          console.error("屏蔽后刷新推荐列表失败:", refreshError)
          setActionError("作品已屏蔽，但刷新推荐列表失败，请重新加载")
        })
    }

    window.addEventListener(
      "recommendationExcluded",
      handleRecommendationExcluded,
    )
    return () =>
      {
        active = false
        window.removeEventListener(
          "recommendationExcluded",
          handleRecommendationExcluded,
        )
      }
  }, [])

  const withMeta = useMemo(() => {
    const merged = new Map()
    for (const anime of [
      ...sections.trending,
      ...sections.season,
      ...sections.top,
      ...sections.similar,
    ]) {
      const key = String(anime.id)
      const existing = merged.get(key)
      merged.set(
        key,
        existing
          ? {
              ...existing,
              databaseAnimeId:
                anime.databaseAnimeId ?? existing.databaseAnimeId,
            }
          : anime,
      )
    }
    return [...merged.values()].sort((a, b) =>
      (a.title ?? "").localeCompare(b.title ?? "", "zh-CN", {
        numeric: true,
        sensitivity: "base",
      }),
    )
  }, [sections])

  const filtered = useMemo(() => {
    if (activeCategory === "all") return withMeta
    return sections[activeCategory] ?? []
  }, [activeCategory, sections, withMeta])

  const featured = useMemo(() => {
    return sections.top.slice(0, 2)
  }, [sections.top])

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-1 h-7 bg-sky-500 rounded-full" />
          <h1 className="text-2xl font-bold text-[#0f172a] font-display">
            动漫推荐
          </h1>
          <SparkleIcon className="w-5 h-5 text-sky-400" />
        </div>
        <p className="text-[#64748b] text-sm">
          为您精选的番剧推荐，发现下一部心动之作
        </p>
      </div>
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-10 h-10 rounded-full border-4 border-sky-200 border-t-sky-500 animate-spin mb-4" />
          <p className="text-[#64748b] text-sm">正在为您加载推荐...</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full bg-rose-50 flex items-center justify-center mb-4">
            <FilmIcon className="w-8 h-8 text-rose-300" />
          </div>
          <p className="text-[#475569] font-medium mb-1">加载失败</p>
          <p className="text-sm text-[#94a3b8] mb-4">{error}</p>
          <button
            onClick={() => {
              setLoading(true)
              setError("")
              loadRecommendationSections()
                .then(setSections)
                .catch(() => setError("推荐加载失败，请稍后重试"))
                .finally(() => setLoading(false))
            }}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-sky-500 text-white hover:bg-sky-600 transition-colors cursor-pointer"
          >
            重新加载
          </button>
        </div>
      ) : (
        <>
          {actionError && (
            <p
              role="alert"
              className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-600"
            >
              {actionError}
            </p>
          )}
          {/* Featured Section */}
          {featured.length > 0 && (
            <div className="mb-8">
              <h2 className="text-base font-semibold text-[#0f172a] mb-4 flex items-center gap-2">
                <StarIcon className="w-4 h-4 text-amber-400" />
                高分推荐
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {featured.map((a) => (
                  <FeaturedCard
                    key={a.id}
                    anime={a}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Filter Tabs */}
          <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1 scrollbar-hide">
            <FilterIcon className="w-4 h-4 text-[#94a3b8] shrink-0 mr-1" />
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 cursor-pointer ${
                  activeCategory === cat.id
                    ? "bg-sky-500 text-white shadow-sm"
                    : "bg-white text-[#475569] border border-[#e2e8f0] hover:border-sky-200 hover:text-sky-600"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Results Count */}
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-[#64748b]">
              共{" "}
              <span className="font-semibold text-[#0f172a]">
                {filtered.length}
              </span>{" "}
              部推荐
            </p>
          </div>

          {/* Grid */}
          {filtered.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-8">
              {filtered.map((anime) => (
                <AnimeCard
                  key={anime.id}
                  anime={anime}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 rounded-full bg-sky-50 flex items-center justify-center mb-4">
                <FilmIcon className="w-8 h-8 text-sky-300" />
              </div>
              <p className="text-[#475569] font-medium mb-1">暂无推荐</p>
              <p className="text-sm text-[#94a3b8]">
                该分类下暂时没有推荐内容
              </p>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default Recommend