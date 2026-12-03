import { useEffect, useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { fetchAllLibraryRecords } from "../../api/user.js"
import AnimeDetailLink from "../../components/AnimeDetailLink.jsx"

const STATUS_LABELS = {
  COMPLETED: { label: "已完成", color: "#0ea5e9" },
  WATCHING: { label: "观看中", color: "#38bdf8" },
  PLANNED: { label: "待观看", color: "#7dd3fc" },
  PAUSED: { label: "已搁置", color: "#bae6fd" },
  DROPPED: { label: "已放弃", color: "#e0f2fe" },
}

const TYPE_LABELS = {
  TV: "TV 动画",
  TV_SHORT: "短篇动画",
  MOVIE: "剧场版",
  OVA: "OVA",
  ONA: "ONA",
  SPECIAL: "特别篇",
  MUSIC: "音乐",
}

function countBy(items, getKey) {
  const counts = new Map()
  items.forEach((item) => {
    const key = getKey(item)
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1)
  })
  return counts
}

function formatWatchTime(minutes) {
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  if (hours === 0) return `${remainingMinutes} 分钟`
  if (remainingMinutes === 0) return `${hours} 小时`
  return `${hours} 小时 ${remainingMinutes} 分钟`
}

function csvCell(value) {
  const text = String(value ?? "")
  const safeText = /^[\t\r\n ]*[=+\-@]/.test(text) ? `'${text}` : text
  return `"${safeText.replace(/"/g, '""')}"`
}

function buildStatsRows(stats, totalRecords) {
  return [
    ["统计类别", "项目", "数值"],
    ["总览", "收藏番剧总数", totalRecords],
    ["总览", "已看番剧", stats.totalWatched],
    ["总览", "累计集数", stats.totalEpisodes],
    ["总览", "估算观看时长", stats.totalWatchTime],
    ["总览", "平均评分", stats.avgScore],
    ["总览", "本月完成", stats.thisMonth],
    ["总览", "今年完成", stats.thisYear],
    ...stats.statusDistribution.map(({ label, count }) => ["观看状态分布", label, count]),
    ...stats.typeDistribution.map(({ label, count }) => ["番剧类型分布", label, count]),
    ...stats.scoreDistribution.map(({ score, count }) => ["评分分布", score, count]),
    ...stats.monthlyActivity.map(({ month, count }) => ["近 12 个月完成番剧", month, count]),
    ...stats.topGenres.map(({ name, count }) => ["偏好类型 TOP 8", name, count]),
    ...stats.recentlyCompleted.map((anime) => [
      "最近完成",
      anime.title,
      `${anime.score}；${anime.episodes ?? "未知"} 集；${anime.completedAt}`,
    ]),
  ]
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character])
}

function buildStatsEditorHtml(stats, totalRecords) {
  const [header, ...body] = buildStatsRows(stats, totalRecords)
  const headerCells = header.map((cell) => `<th>${escapeHtml(cell)}</th>`).join("")
  const bodyRows = body
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`)
    .join("")
  return `<table border="1"><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table>`
}

function downloadStatsCsv(rows) {
  const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`
  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8",
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `anitrack-personal-stats-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

let ueditorLoadPromise

function ensureUeditorLoaded() {
  if (window.UE) return Promise.resolve()
  if (!ueditorLoadPromise) {
    const baseUrl = import.meta.env.BASE_URL.endsWith("/")
      ? import.meta.env.BASE_URL
      : `${import.meta.env.BASE_URL}/`
    const editorUrl = `${baseUrl}ueditor/`
    window.UEDITOR_HOME_URL = editorUrl
    const loadScript = (src) => new Promise((resolve, reject) => {
      const script = document.createElement("script")
      script.src = src
      script.onload = resolve
      script.onerror = () => reject(new Error("UEditor 脚本加载失败"))
      document.head.appendChild(script)
    })
    ueditorLoadPromise = loadScript(`${editorUrl}ueditor.config.js`)
      .then(() => loadScript(`${editorUrl}ueditor.all.min.js`))
      .catch((loadError) => {
        ueditorLoadPromise = undefined
        throw loadError
      })
  }
  return ueditorLoadPromise
}

function StatsExportModal({ stats, totalRecords, onClose }) {
  const editorRef = useRef(null)
  const [editorReady, setEditorReady] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false
    let editor
    ensureUeditorLoaded()
      .then(() => {
        if (cancelled) return
        editor = window.UE.getEditor("stats-export-editor", {
          serverUrl: `${window.UEDITOR_HOME_URL}config.json`,
          initialFrameWidth: Math.max(320, Math.min(window.innerWidth - 48, 1024)),
          initialFrameHeight: 420,
          autoHeightEnabled: false,
          enableAutoSave: false,
        })
        editorRef.current = editor
        editor.ready(() => {
          if (cancelled) return
          try {
            editor.setContent(buildStatsEditorHtml(stats, totalRecords))
            setEditorReady(true)
          } catch (initError) {
            setError(initError.message || "统计内容初始化失败")
          }
        })
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError.message || "UEditor 加载失败")
      })

    return () => {
      cancelled = true
      if (editor) editor.destroy()
      editorRef.current = null
    }
  }, [stats, totalRecords])

  function handleExport() {
    try {
      const content = editorRef.current?.getContent() ?? ""
      const documentContent = new DOMParser().parseFromString(content, "text/html")
      const table = documentContent.querySelector("table")
      if (!table || table.rows.length === 0) {
        setError("编辑内容中没有统计表格，无法导出 CSV")
        return
      }
      downloadStatsCsv(
        Array.from(table.rows, (row) =>
          Array.from(row.cells, (cell) => cell.textContent.trim()),
        ),
      )
    } catch (exportError) {
      setError(exportError.message || "导出统计 CSV 失败")
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="stats-export-title"
        className="w-full max-w-5xl rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="stats-export-title" className="text-lg font-semibold text-[#0f172a]">
              编辑统计并导出
            </h2>
            <p className="mt-1 text-sm text-[#64748b]">
              可使用编辑器调整表格内容，导出文件为 CSV。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1.5 text-sm text-[#64748b] hover:bg-slate-100"
          >
            关闭
          </button>
        </div>
        {error && (
          <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {!editorReady && !error && (
          <p className="mb-3 text-sm text-[#64748b]">正在加载 UEditor…</p>
        )}
        <div className="min-h-[420px] overflow-x-auto rounded-lg border border-[#e2e8f0]">
          <div id="stats-export-editor" />
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#cbd5e1] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-slate-50"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={!editorReady}
            className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            导出 CSV
          </button>
        </div>
      </section>
    </div>
  )
}

function buildStats(records) {
  const now = new Date()
  const completed = records.filter((record) => record.watchStatus === "COMPLETED")
  const ratings = records.map((record) => Number(record.rating)).filter((rating) => rating > 0)
  const currentMonthCompleted = completed.filter((record) => {
    if (!record.completedAt) return false
    const date = new Date(record.completedAt)
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()
  }).length
  const currentYearCompleted = completed.filter((record) => {
    return record.completedAt && new Date(record.completedAt).getFullYear() === now.getFullYear()
  }).length
  const statusDistribution = Object.entries(STATUS_LABELS).map(([status, info]) => ({
    ...info,
    count: records.filter((record) => record.watchStatus === status).length,
  }))
  const typeCounts = countBy(records, (record) => record.type)
  const typeDistribution = Array.from(typeCounts, ([type, count], index) => ({
    label: TYPE_LABELS[type] ?? type,
    count,
    color: ["#0ea5e9", "#38bdf8", "#7dd3fc", "#bae6fd", "#e0f2fe"][index % 5],
  }))
  const ratingCounts = countBy(ratings, (rating) => rating)
  const genreCounts = countBy(
    records.flatMap((record) => record.genres ?? []),
    (genre) => genre,
  )
  const monthlyCounts = new Map()
  completed.forEach((record) => {
    if (!record.completedAt) return
    const date = new Date(record.completedAt)
    const key = `${date.getFullYear()}-${date.getMonth()}`
    monthlyCounts.set(key, (monthlyCounts.get(key) ?? 0) + 1)
  })
  const monthlyActivity = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1)
    const key = `${date.getFullYear()}-${date.getMonth()}`
    return {
      month: `${date.getMonth() + 1}月`,
      count: monthlyCounts.get(key) ?? 0,
    }
  })
  const totalEpisodes = records.reduce(
    (sum, record) => sum + Math.max(0, Number(record.currentEpisode) || 0),
    0,
  )
  const durationMinutes = records.reduce((sum, record) => {
    const watchedEpisodes = Math.max(0, Number(record.currentEpisode) || 0)
    const episodeDuration = Math.max(0, Number(record.duration) || 0)
    return sum + watchedEpisodes * episodeDuration
  }, 0)

  return {
    totalWatched: completed.length,
    totalEpisodes,
    totalWatchTime: formatWatchTime(durationMinutes),
    avgScore: ratings.length
      ? (ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1)
      : "—",
    thisMonth: currentMonthCompleted,
    thisYear: currentYearCompleted,
    statusDistribution,
    typeDistribution,
    scoreDistribution: Array.from({ length: 10 }, (_, index) => ({
      score: 10 - index,
      count: ratingCounts.get(10 - index) ?? 0,
    })),
    monthlyActivity,
    topGenres: Array.from(genreCounts, ([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    recentlyCompleted: completed
      .filter((record) => record.completedAt)
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
      .slice(0, 4)
      .map((record) => ({
        id: record.id,
        title: record.title ?? record.originalTitle ?? "未命名番剧",
        cover: record.coverImage ?? "",
        score: record.rating ?? "未评分",
        episodes: record.episodes,
        completedAt: record.completedAt,
      })),
  }
}

/* ------------------------------------------------------------------ */
/*  Icons                                                              */
/* ------------------------------------------------------------------ */
function EyeIcon({ className }) {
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
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function PlayIcon({ className }) {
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
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  )
}

function ClockIcon({ className }) {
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
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  )
}

function StarIcon({ className }) {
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
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  )
}

function TrendUpIcon({ className }) {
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
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  )
}

function CalendarIcon({ className }) {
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
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/*  Components                                                         */
/* ------------------------------------------------------------------ */

function StatCard({ icon: Icon, label, value, sub, accent }) {
  return (
    <div className="bg-white rounded-xl border border-[#e2e8f0] p-5 hover:border-sky-200 transition-colors duration-200">
      <div className="flex items-start justify-between mb-3">
        <div
          className={`w-10 h-10 rounded-lg ${accent} flex items-center justify-center`}
        >
          <Icon className="w-5 h-5 text-white" />
        </div>
        {sub && (
          <span className="text-xs font-medium text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full">
            {sub}
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-[#0f172a] font-display">{value}</p>
      <p className="text-sm text-[#64748b] mt-0.5">{label}</p>
    </div>
  )
}

function DonutChart({ data, size = 160, stroke = 20 }) {
  const total = data.reduce((s, d) => s + d.count, 0)
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <div className="flex items-center gap-6">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="shrink-0 -rotate-90"
      >
        {total > 0 && data.map((d, i) => {
          const dash = (d.count / total) * circumference
          const seg = (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={d.color}
              strokeWidth={stroke}
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offset}
              strokeLinecap="round"
            />
          )
          offset += dash
          return seg
        })}
      </svg>
      <div className="flex flex-col gap-2">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2 text-sm">
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: d.color }}
            />
            <span className="text-[#475569]">{d.label}</span>
            <span className="text-[#94a3b8] ml-auto">{d.count}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function BarChart({ data, max, barColor = "#0ea5e9" }) {
  const highest = max ?? Math.max(...data.map((d) => d.count))
  return (
    <div className="flex items-end gap-3 h-40">
      {data.map((d, i) => {
        const pct = highest > 0 ? (d.count / highest) * 100 : 0
        return (
          <div
            key={i}
            className="flex-1 flex flex-col items-center gap-1.5 group"
          >
            <span className="text-xs font-semibold text-[#0f172a] opacity-0 group-hover:opacity-100 transition-opacity duration-150">
              {d.count}
            </span>
            <div
              className="w-full rounded-t-md transition-all duration-300 hover:opacity-80"
              style={{ height: `${pct}%`, backgroundColor: barColor }}
            />
            <span className="text-xs text-[#64748b]">
              {d.label ?? d.month ?? d.score}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function HorizontalBar({ label, count, max, color = "#0ea5e9" }) {
  const pct = max > 0 ? (count / max) * 100 : 0
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-[#475569] w-16 shrink-0">{label}</span>
      <div className="flex-1 h-2 bg-[#f1f5f9] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-sm text-[#64748b] w-8 text-right shrink-0">
        {count}
      </span>
    </div>
  )
}

function AnimeCard({ anime }) {
  return (
    <AnimeDetailLink
      animeId={anime.id}
      className="group flex items-center gap-3 p-2.5 rounded-lg hover:bg-sky-50 transition-colors duration-150 cursor-pointer"
    >
      <div className="w-12 h-16 rounded-md bg-sky-100 overflow-hidden shrink-0">
        <img
          src={anime.cover}
          alt={anime.title}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = "none"
            e.currentTarget.parentElement.classList.add(
              "flex",
              "items-center",
              "justify-center",
            )
            const icon = document.createElement("span")
            icon.innerHTML = `<svg class="w-5 h-5 text-sky-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="17" x2="22" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/></svg>`
            e.currentTarget.parentElement.appendChild(icon)
          }}
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-[#0f172a] truncate group-hover:text-sky-600 transition-colors duration-150">
          {anime.title}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          {anime.episodes != null && (
            <>
              <span className="text-xs text-[#64748b]">{anime.episodes} 集</span>
              <span className="text-xs text-[#94a3b8]">·</span>
            </>
          )}
          <span className="text-xs text-sky-600 font-medium">
            {anime.score}
          </span>
        </div>
      </div>
      <span className="text-xs text-[#94a3b8] shrink-0">
        {anime.completedAt.slice(5)}
      </span>
    </AnimeDetailLink>
  )
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */
function Stats() {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [retryKey, setRetryKey] = useState(0)
  const [editorOpen, setEditorOpen] = useState(false)

  useEffect(() => {
    let cancelled = false

    fetchAllLibraryRecords()
      .then((items) => {
        if (!cancelled) setRecords(items)
      })
      .catch((err) => {
        console.error("获取个人统计数据失败:", err)
        if (!cancelled) setError(err?.message || "获取个人统计数据失败，请稍后重试")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [retryKey])

  const stats = useMemo(() => buildStats(records), [records])
  const statusTotal = records.length
  const typeTotal = stats.typeDistribution.reduce((sum, item) => sum + item.count, 0)
  const maxGenre = Math.max(0, ...stats.topGenres.map((genre) => genre.count))
  const maxMonthly = Math.max(0, ...stats.monthlyActivity.map((month) => month.count))

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8 flex items-start justify-between gap-4 max-sm:flex-col">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-1 h-7 bg-sky-500 rounded-full" />
            <h1 className="text-2xl font-bold text-[#0f172a] font-display">
              个人统计
            </h1>
          </div>
          <p className="text-[#64748b] text-sm">追踪您的观看历程与偏好分析</p>
        </div>
        {!loading && !error && (
          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="shrink-0 rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-600"
          >
            编辑并导出 CSV
          </button>
        )}
      </div>

      {loading && (
        <div className="py-16 text-center text-sm text-[#94a3b8]">
          正在加载个人统计...
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              setError("")
              setLoading(true)
              setRetryKey((key) => key + 1)
            }}
            className="mt-3 rounded-lg bg-white px-3 py-1.5 font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-100"
          >
            重试
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          icon={EyeIcon}
          label="已看番剧"
          value={stats.totalWatched}
          sub={`本月完成 ${stats.thisMonth}`}
          accent="bg-sky-500"
        />
        <StatCard
          icon={PlayIcon}
          label="累计集数"
          value={stats.totalEpisodes}
          sub={`今年完成 ${stats.thisYear} 部`}
          accent="bg-sky-400"
        />
        <StatCard
          icon={ClockIcon}
          label="估算观看时长"
          value={stats.totalWatchTime}
          sub="按已看集数 × 单集时长估算"
          accent="bg-sky-300"
        />
        <StatCard
          icon={StarIcon}
          label="平均评分"
          value={stats.avgScore}
          accent="bg-amber-400"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Status Distribution */}
        <div className="bg-white rounded-xl border border-[#e2e8f0] p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-semibold text-[#0f172a]">
              观看状态分布
            </h2>
            <span className="text-xs text-[#94a3b8]">共 {statusTotal} 部</span>
          </div>
          <DonutChart data={stats.statusDistribution} />
        </div>

        {/* Type Distribution */}
        <div className="bg-white rounded-xl border border-[#e2e8f0] p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-semibold text-[#0f172a]">
              番剧类型分布
            </h2>
            <span className="text-xs text-[#94a3b8]">共 {typeTotal} 部</span>
          </div>
          <DonutChart
            data={stats.typeDistribution}
            size={140}
            stroke={18}
          />
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Score Distribution */}
        <div className="bg-white rounded-xl border border-[#e2e8f0] p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-semibold text-[#0f172a]">评分分布</h2>
            <TrendUpIcon className="w-4 h-4 text-[#94a3b8]" />
          </div>
          <BarChart
            data={stats.scoreDistribution.map((d) => ({
              label: d.score,
              count: d.count,
            }))}
          />
        </div>

        {/* Monthly Activity */}
        <div className="bg-white rounded-xl border border-[#e2e8f0] p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-base font-semibold text-[#0f172a]">
              近 12 个月完成番剧
            </h2>
            <CalendarIcon className="w-4 h-4 text-[#94a3b8]" />
          </div>
          <BarChart
            data={stats.monthlyActivity}
            max={maxMonthly}
            barColor="#38bdf8"
          />
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Top Genres */}
        <div className="bg-white rounded-xl border border-[#e2e8f0] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-[#0f172a]">
              偏好类型 TOP 8
            </h2>
          </div>
          <div className="flex flex-col gap-3">
            {stats.topGenres.map((g, i) => (
              <HorizontalBar
                key={i}
                label={g.name}
                count={g.count}
                max={maxGenre}
              />
            ))}
          </div>
        </div>

        {/* Recently Completed */}
        <div className="bg-white rounded-xl border border-[#e2e8f0] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-[#0f172a]">最近完成</h2>
            <Link
              to="/app/history"
              className="text-xs text-sky-600 hover:text-sky-700 font-medium transition-colors duration-150 cursor-pointer"
            >
              查看全部
            </Link>
          </div>
          <div className="flex flex-col">
            {stats.recentlyCompleted.map((a) => (
              <AnimeCard key={a.id} anime={a} />
            ))}
            {stats.recentlyCompleted.length === 0 && (
              <p className="py-6 text-center text-sm text-[#94a3b8]">
                暂无已完成番剧
              </p>
            )}
          </div>
        </div>
      </div>
        </>
      )}
      {editorOpen && (
        <StatsExportModal
          stats={stats}
          totalRecords={statusTotal}
          onClose={() => setEditorOpen(false)}
        />
      )}
    </div>
  )
}

export default Stats
