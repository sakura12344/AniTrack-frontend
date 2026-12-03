import { useState, useMemo } from "react"
import AnimeDetailLink from "../../components/AnimeDetailLink.jsx"

/* ------------------------------------------------------------------ */
/*  Mock Data                                                          */
/* ------------------------------------------------------------------ */
const MOCK_NOTIFICATIONS = [
  {
    id: 1,
    type: "new_episode",
    animeId: 16498,
    title: "进击的巨人",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b16498-m5ZMNtMuocx6.jpg",
    episode: "第 87 话",
    message: "《进击的巨人》更新了第 87 话",
    timestamp: new Date("2026-09-30T10:00:00"),
    isRead: false,
  },
  {
    id: 2,
    type: "new_episode",
    animeId: 166873,
    title: "胆大党",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b171025-1.jpg",
    episode: "第 12 话",
    message: "《胆大党》更新了第 12 话",
    timestamp: new Date("2026-09-29T22:30:00"),
    isRead: false,
  },
  {
    id: 3,
    type: "new_season",
    animeId: 146668,
    title: "咒术回战 第二季",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b160900-1.jpg",
    episode: "",
    message: "《咒术回战 第二季》已完结，全 23 话",
    timestamp: new Date("2026-09-28T09:00:00"),
    isRead: true,
  },
  {
    id: 4,
    type: "new_episode",
    animeId: 162804,
    title: "我独自升级",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b166710-1.jpg",
    episode: "第 12 话",
    message: "《我独自升级》更新了第 12 话",
    timestamp: new Date("2026-09-27T20:00:00"),
    isRead: true,
  },
  {
    id: 5,
    type: "new_episode",
    animeId: 156114,
    title: "迷宫饭",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b153518-2.jpg",
    episode: "第 24 话",
    message: "《迷宫饭》更新了第 24 话",
    timestamp: new Date("2026-09-26T19:00:00"),
    isRead: true,
  },
  {
    id: 6,
    type: "new_season",
    animeId: 151807,
    title: "葬送的芙莉莲",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b154587-4.jpg",
    episode: "",
    message: "《葬送的芙莉莲》已完结，全 28 话",
    timestamp: new Date("2026-09-25T08:00:00"),
    isRead: true,
  },
  {
    id: 7,
    type: "new_episode",
    animeId: 131565,
    title: "孤独摇滚！",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b132405-1.jpg",
    episode: "第 12 话",
    message: "《孤独摇滚！》更新了第 12 话",
    timestamp: new Date("2026-09-24T21:00:00"),
    isRead: true,
  },
  {
    id: 8,
    type: "new_episode",
    animeId: 21355,
    title: "Re:从零开始的异世界生活",
    coverImage:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/b21355-1.jpg",
    episode: "第 50 话",
    message: "《Re:从零开始的异世界生活》更新了第 50 话",
    timestamp: new Date("2026-09-23T18:30:00"),
    isRead: true,
  },
]

/* ------------------------------------------------------------------ */
/*  Icons                                                              */
/* ------------------------------------------------------------------ */
function BellIcon({ className }) {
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
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  )
}

function PlayIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M6 4.75v14.5a1 1 0 0 0 1.5.87l12-7.25a1 1 0 0 0 0-1.74l-12-7.25A1 1 0 0 0 6 4.75Z" />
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
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M7 3v18" />
      <path d="M17 3v18" />
      <path d="M3 7.5h4" />
      <path d="M3 12h18" />
      <path d="M3 16.5h4" />
      <path d="M17 7.5h4" />
      <path d="M17 16.5h4" />
    </svg>
  )
}

function CheckIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}

function TrashIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
function formatTimeAgo(date) {
  const now = new Date()
  const diffMs = now - date
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)

  if (diffSec < 60) return "刚刚"
  if (diffMin < 60) return `${diffMin} 分钟前`
  if (diffHour < 24) return `${diffHour} 小时前`
  if (diffDay === 1) return "昨天"
  if (diffDay < 7) return `${diffDay} 天前`
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

/* ------------------------------------------------------------------ */
/*  Components                                                         */
/* ------------------------------------------------------------------ */
function NotificationItem({ item, onToggleRead, onDelete }) {
  const [imgError, setImgError] = useState(false)

  return (
    <div
      className={`group flex gap-4 rounded-xl border p-4 transition-all duration-200 ${
        item.isRead
          ? "bg-white border-[#e2e8f0] hover:border-sky-200"
          : "bg-sky-50/60 border-sky-200 hover:border-sky-300"
      }`}
    >
      {/* Cover */}
      <AnimeDetailLink
        animeId={item.animeId}
        className="shrink-0 w-16 h-22 overflow-hidden rounded-lg bg-sky-100 ring-1 ring-[#e2e8f0]"
      >
        {item.coverImage && !imgError ? (
          <img
            src={item.coverImage}
            alt={item.title}
            className="w-full h-full object-cover"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-sky-300">
            <FilmIcon className="w-6 h-6" />
          </div>
        )}
      </AnimeDetailLink>

      {/* Content */}
      <div className="flex-1 min-w-0 flex flex-col justify-center gap-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <AnimeDetailLink
              animeId={item.animeId}
              className="text-sm font-semibold text-[#0f172a] hover:text-sky-600 transition-colors duration-150"
            >
              {item.title}
            </AnimeDetailLink>
            <p className="text-sm text-[#475569] mt-0.5">{item.message}</p>
          </div>
          {!item.isRead && (
            <span className="shrink-0 w-2 h-2 rounded-full bg-sky-500 mt-1.5" />
          )}
        </div>
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs text-[#94a3b8]">
            {formatTimeAgo(item.timestamp)}
          </span>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
            <button
              onClick={() => onToggleRead(item.id)}
              className="p-1.5 rounded-md text-[#64748b] hover:text-sky-600 hover:bg-sky-50 transition-colors duration-150 cursor-pointer"
              title={item.isRead ? "标记为未读" : "标记为已读"}
            >
              <CheckIcon className="w-4 h-4" />
            </button>
            <button
              onClick={() => onDelete(item.id)}
              className="p-1.5 rounded-md text-[#64748b] hover:text-red-500 hover:bg-red-50 transition-colors duration-150 cursor-pointer"
              title="删除"
            >
              <TrashIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */
function Notifications() {
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS)
  const [filter, setFilter] = useState("all")

  const filtered = useMemo(() => {
    if (filter === "unread") return notifications.filter((n) => !n.isRead)
    if (filter === "read") return notifications.filter((n) => n.isRead)
    return notifications
  }, [notifications, filter])

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications],
  )

  const handleToggleRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: !n.isRead } : n)),
    )
  }

  const handleDelete = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id))
  }

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
  }

  const handleClearAll = () => {
    setNotifications([])
  }

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-8">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-1 h-7 bg-sky-500 rounded-full" />
          <h1 className="text-2xl font-bold text-[#0f172a] font-display">
            更新提醒
          </h1>
          {unreadCount > 0 && (
            <span className="px-2.5 py-0.5 bg-sky-500 text-white text-xs font-semibold rounded-full">
              {unreadCount} 条未读
            </span>
          )}
        </div>
        <p className="text-[#64748b] text-sm">
          追踪您追番列表中的最新更新与完结通知
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2">
          {[
            { id: "all", label: "全部" },
            { id: "unread", label: "未读" },
            { id: "read", label: "已读" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer ${
                filter === tab.id
                  ? "bg-sky-500 text-white shadow-sm"
                  : "bg-white text-[#475569] border border-[#e2e8f0] hover:border-sky-200 hover:text-sky-600"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-sky-600 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition-colors duration-150 cursor-pointer"
            >
              <CheckIcon className="w-4 h-4" />
              全部已读
            </button>
          )}
          {notifications.length > 0 && (
            <button
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-[#64748b] hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors duration-150 cursor-pointer"
            >
              <TrashIcon className="w-4 h-4" />
              清空
            </button>
          )}
        </div>
      </div>

      {/* Notification List */}
      {filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map((item) => (
            <NotificationItem
              key={item.id}
              item={item}
              onToggleRead={handleToggleRead}
              onDelete={handleDelete}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-20">
          <div className="w-16 h-16 rounded-full bg-sky-50 flex items-center justify-center mx-auto mb-4">
            <BellIcon className="w-8 h-8 text-sky-300" />
          </div>
          <p className="text-[#475569] font-medium mb-1">
            {filter === "unread"
              ? "没有未读通知"
              : filter === "read"
                ? "没有已读通知"
                : "暂无更新提醒"}
          </p>
          <p className="text-sm text-[#94a3b8]">
            {filter === "unread"
              ? "您已阅读所有通知"
              : filter === "read"
                ? "阅读过的通知会出现在这里"
                : "去追番列表添加动漫，有新更新时会通知您"}
          </p>
          {filter !== "all" && (
            <button
              onClick={() => setFilter("all")}
              className="mt-4 px-4 py-2 text-sm text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors duration-150 cursor-pointer"
            >
              查看全部
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default Notifications
