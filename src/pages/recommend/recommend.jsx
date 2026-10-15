import { useState, useMemo } from "react"
import { Link } from "react-router-dom"

/* ------------------------------------------------------------------ */
/*  Mock Data                                                          */
/* ------------------------------------------------------------------ */
const CATEGORIES = [
  { id: "all", label: "全部" },
  { id: "trending", label: "热门 trending" },
  { id: "season", label: "本季新番" },
  { id: "top", label: "高分神作" },
  { id: "similar", label: "猜你喜欢" },
]

const MOCK_RECOMMENDATIONS = [
  {
    id: 16498,
    title: "进击的巨人",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b16498-m5ZMNtMuocx6.jpg",
    score: 9.1,
    genres: ["动作", "黑暗奇幻", "剧情"],
    episodes: 87,
    status: "FINISHED",
    year: 2013,
    category: ["trending", "top"],
    reason: "基于您对《咒术回战》的喜好推荐",
  },
  {
    id: 1535,
    title: "死亡笔记",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b1535-4.jpg",
    score: 8.7,
    genres: ["悬疑", "心理", "超自然"],
    episodes: 37,
    status: "FINISHED",
    year: 2006,
    category: ["top"],
    reason: "高分悬疑神作",
  },
  {
    id: 20958,
    title: "86－不存在的战区－",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b116589-1.jpg",
    score: 8.4,
    genres: ["科幻", "机甲", "战争"],
    episodes: 23,
    status: "FINISHED",
    year: 2021,
    category: ["similar", "top"],
    reason: "基于您对《86》的观看记录推荐",
  },
  {
    id: 131565,
    title: "孤独摇滚！",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b132405-1.jpg",
    score: 8.6,
    genres: ["音乐", "日常", "喜剧"],
    episodes: 12,
    status: "FINISHED",
    year: 2022,
    category: ["trending", "similar"],
    reason: "本季热门音乐番",
  },
  {
    id: 162804,
    title: "我独自升级",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b166710-1.jpg",
    score: 8.2,
    genres: ["动作", "奇幻", "冒险"],
    episodes: 12,
    status: "FINISHED",
    year: 2024,
    category: ["trending", "season"],
    reason: "2024 年度热门动作番",
  },
  {
    id: 151807,
    title: "葬送的芙莉莲",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b154587-4.jpg",
    score: 9.2,
    genres: ["奇幻", "冒险", "剧情"],
    episodes: 28,
    status: "FINISHED",
    year: 2023,
    category: ["top", "similar"],
    reason: "基于您对《紫罗兰永恒花园》的喜好推荐",
  },
  {
    id: 146668,
    title: "咒术回战 第二季",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b160900-1.jpg",
    score: 8.5,
    genres: ["动作", "超自然", "黑暗奇幻"],
    episodes: 23,
    status: "FINISHED",
    year: 2023,
    category: ["trending"],
    reason: "热门续作",
  },
  {
    id: 156114,
    title: "迷宫饭",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b153518-2.jpg",
    score: 8.7,
    genres: ["奇幻", "喜剧", "冒险"],
    episodes: 24,
    status: "FINISHED",
    year: 2024,
    category: ["season", "similar"],
    reason: "基于您对《来自深渊》的喜好推荐",
  },
  {
    id: 101280,
    title: "紫罗兰永恒花园",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b21718-1.jpg",
    score: 8.7,
    genres: ["剧情", "奇幻", "治愈"],
    episodes: 13,
    status: "FINISHED",
    year: 2018,
    category: ["top"],
    reason: "京都动画经典之作",
  },
  {
    id: 21355,
    title: "Re:从零开始的异世界生活",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b21355-1.jpg",
    score: 8.3,
    genres: ["奇幻", "剧情", "心理"],
    episodes: 50,
    status: "RELEASING",
    year: 2016,
    category: ["trending", "similar"],
    reason: "基于您对《无职转生》的喜好推荐",
  },
  {
    id: 108725,
    title: "来自深渊",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b97986-1.jpg",
    score: 8.6,
    genres: ["冒险", "黑暗奇幻", "科幻"],
    episodes: 13,
    status: "FINISHED",
    year: 2017,
    category: ["top", "similar"],
    reason: "高分冒险神作",
  },
  {
    id: 166873,
    title: "胆大党",
    cover:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b171025-1.jpg",
    score: 8.4,
    genres: ["科幻", "超自然", "喜剧"],
    episodes: 12,
    status: "FINISHED",
    year: 2024,
    category: ["season", "trending"],
    reason: "2024 秋季热门新番",
  },
]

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
    <Link
      to={`/app/anime/${anime.id}`}
      className="group block bg-white rounded-xl border border-[#e2e8f0] overflow-hidden hover:border-sky-200 hover:shadow-md transition-all duration-200 cursor-pointer"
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
          <span className="text-xs font-bold text-white">{anime.score}</span>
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
          <span className="text-xs text-[#94a3b8]">{anime.episodes} 集</span>
          <span className="text-xs text-[#94a3b8]">{anime.year}</span>
        </div>
      </div>
    </Link>
  )
}

function FeaturedCard({ anime }) {
  const [imgError, setImgError] = useState(false)

  return (
    <Link
      to={`/app/anime/${anime.id}`}
      className="group block relative rounded-xl overflow-hidden border border-[#e2e8f0] hover:border-sky-200 hover:shadow-lg transition-all duration-200 cursor-pointer"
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
                {anime.score}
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
    </Link>
  )
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */
function Recommend() {
  const [activeCategory, setActiveCategory] = useState("all")

  const filtered = useMemo(() => {
    if (activeCategory === "all") return MOCK_RECOMMENDATIONS
    return MOCK_RECOMMENDATIONS.filter((a) =>
      a.category.includes(activeCategory),
    )
  }, [activeCategory])

  const featured = useMemo(() => {
    return MOCK_RECOMMENDATIONS.filter((a) => a.score >= 9.0).slice(0, 2)
  }, [])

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

      {/* Featured Section */}
      <div className="mb-8">
        <h2 className="text-base font-semibold text-[#0f172a] mb-4 flex items-center gap-2">
          <StarIcon className="w-4 h-4 text-amber-400" />
          编辑推荐
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {featured.map((a) => (
            <FeaturedCard key={a.id} anime={a} />
          ))}
        </div>
      </div>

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
            <AnimeCard key={anime.id} anime={anime} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-full bg-sky-50 flex items-center justify-center mb-4">
            <FilmIcon className="w-8 h-8 text-sky-300" />
          </div>
          <p className="text-[#475569] font-medium mb-1">暂无推荐</p>
          <p className="text-sm text-[#94a3b8]">该分类下暂时没有推荐内容</p>
        </div>
      )}
    </div>
  )
}

export default Recommend
