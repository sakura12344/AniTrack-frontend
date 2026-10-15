import { useEffect, useState } from "react"
import {
  createAdminRecommendation,
  deleteAdminRecommendation,
  getAdminRecommendations,
} from "../../api/admin.js"

const PAGE_SIZE = 20
const EMPTY_FORM = { userId: "", animeId: "" }

function RecommendationManagementPage({ onCountChange }) {
  const [recommendations, setRecommendations] = useState({
    items: [],
    number: 0,
    totalPages: 1,
    totalElements: 0,
  })
  const [pageNumber, setPageNumber] = useState(0)
  const [search, setSearch] = useState("")
  const [appliedSearch, setAppliedSearch] = useState("")
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingKey, setDeletingKey] = useState("")
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")

  async function refresh() {
    const result = await getAdminRecommendations(
      pageNumber,
      PAGE_SIZE,
      appliedSearch,
    )
    setRecommendations(result)
    onCountChange(result.totalElements)
    if (!result.items.length && pageNumber > 0) {
      setPageNumber((current) => Math.max(current - 1, 0))
    }
  }

  useEffect(() => {
    let active = true
    getAdminRecommendations(pageNumber, PAGE_SIZE, appliedSearch)
      .then((result) => {
        if (active) {
          setRecommendations(result)
          onCountChange(result.totalElements)
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "读取动漫推荐失败")
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [pageNumber, appliedSearch, onCountChange])

  useEffect(() => {
    const keyword = search.trim()
    if (keyword === appliedSearch) return undefined
    const timeoutId = window.setTimeout(() => {
      setError("")
      setLoading(true)
      setPageNumber(0)
      setAppliedSearch(keyword)
    }, 300)
    return () => window.clearTimeout(timeoutId)
  }, [search, appliedSearch])

  async function addRecommendation(event) {
    event.preventDefault()
    setError("")
    setNotice("")
    const userId = form.userId.trim()
    if (!/^[1-9]\d*$/.test(userId) || !Number.isSafeInteger(Number(userId))) {
      setError("请输入有效的用户 ID")
      return
    }
    setSaving(true)
    try {
      await createAdminRecommendation({
        userId: Number(userId),
        animeId: form.animeId.trim(),
      })
      setForm(EMPTY_FORM)
      setNotice("动漫推荐已添加")
      if (pageNumber !== 0) setPageNumber(0)
      else await refresh()
    } catch (saveError) {
      setError(saveError.message || "添加动漫推荐失败")
    } finally {
      setSaving(false)
    }
  }

  async function removeRecommendation(record) {
    const label = `${record.username || `用户 ${record.userId}`} · ${record.animeName || record.animeTitle || record.animeId}`
    if (!window.confirm(`确定移除「${label}」这条推荐吗？`)) return
    const key = `${record.userId}:${record.animeId}`
    setDeletingKey(key)
    setError("")
    setNotice("")
    try {
      await deleteAdminRecommendation(record.userId, record.animeId)
      setNotice("动漫推荐已移除")
      await refresh()
    } catch (deleteError) {
      setError(deleteError.message || "移除动漫推荐失败")
    } finally {
      setDeletingKey("")
    }
  }

  return (
    <>
      <div className="admin-page-heading flex [align-items:end] justify-between gap-4 mb-6.75">
        <div>
          <p className="admin-eyebrow m-[0_0_11px] text-[#9299a4] [font:500_10px_DM_Mono,monospace] tracking-[1.55px]">
            ANITRACK / ADMINISTRATION
          </p>
          <h1 className="m-0 text-[#1c2330] [font:800_31px_Manrope,sans-serif] [letter-spacing:-1.3px] max-[700px]:text-[25px]">
            动漫推荐管理
            <span className="admin-heading-dot text-[#91cc4b]">.</span>
          </h1>
          <p className="admin-subtitle m-[8px_0_0] text-[#8a919d] text-[12px]">
            管理推荐给用户的动漫关联记录。
          </p>
        </div>
      </div>

      <section className="admin-stat-grid grid grid-cols-3 gap-3.5 mb-5.75 max-[700px]:gap-1.75">
        <Stat label="推荐记录总数" value={recommendations.totalElements} />
        <Stat label="当前结果" value={recommendations.items.length} />
        <Stat label="当前页" value={recommendations.number + 1} />
      </section>

      <section className="admin-panel overflow-hidden [border:1px_solid_#e9ebef] rounded-[9px] [background:#fff]">
        <div className="flex items-center justify-between gap-3.5 p-[17px_18px] [border-bottom:1px_solid_#eef0f2] max-[700px]:items-stretch max-[700px]:flex-col">
          <div>
            <h2 className="m-0 text-[#2a303b] [font:700_14px_Manrope,sans-serif]">
              推荐目录
            </h2>
            <p className="m-[5px_0_0] text-[#989faa] text-[10px]">
              搜索用户名或动漫名称；主键由用户 ID 与动漫 ID 组成
            </p>
          </div>
          <div className="flex gap-1.75">
            <input
              className={SEARCH}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="搜索用户名或动漫标题"
              aria-label="搜索动漫推荐"
            />
            {search && (
              <button
                type="button"
                className={SECONDARY}
                onClick={() => setSearch("")}
              >
                清除
              </button>
            )}
          </div>
        </div>

        <form
          onSubmit={addRecommendation}
          className="flex [align-items:end] flex-wrap gap-2.5 p-[16px_18px] [border-bottom:1px_solid_#eef0f2]"
        >
          <TextField
            label="用户 ID"
            name="userId"
            inputMode="numeric"
            pattern="[1-9][0-9]*"
            placeholder="请输入用户 ID"
            required
            value={form.userId}
            onChange={(event) =>
              setForm((current) => ({ ...current, userId: event.target.value }))
            }
          />
          <TextField
            label="动漫 ID（UUID）"
            name="animeId"
            required
            value={form.animeId}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                animeId: event.target.value,
              }))
            }
          />
          <button className={ACTION} disabled={saving}>
            {saving ? "添加中…" : "＋ 添加推荐"}
          </button>
        </form>

        {error && <Feedback error>{error}</Feedback>}
        {notice && <Feedback>{notice}</Feedback>}
        <div className="admin-table-wrap w-full overflow-x-auto">
          <table className="admin-table w-full border-collapse text-left whitespace-nowrap">
            <thead className="[background:#fafbfc]">
              <tr>
                <th className={TH}>用户</th>
                <th className={TH}>推荐动漫</th>
                <th className={TH}>用户 ID（主键）</th>
                <th className={TH}>动漫 ID（主键）</th>
                <th className={TH}>操作</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <MessageRow>正在读取动漫推荐…</MessageRow>
              ) : recommendations.items.length ? (
                recommendations.items.map((record) => {
                  const key = `${record.userId}:${record.animeId}`
                  return (
                    <tr key={key}>
                      <td className={TD}>{record.username || "未知用户"}</td>
                      <td className={TD}>
                        {record.animeName || record.animeTitle || "未知动漫"}
                      </td>
                      <td className={TD}>{record.userId}</td>
                      <td className={TD}>{record.animeId}</td>
                      <td className={TD}>
                        <button
                          type="button"
                          className={DANGER}
                          disabled={deletingKey === key}
                          onClick={() => removeRecommendation(record)}
                        >
                          {deletingKey === key ? "移除中…" : "移除"}
                        </button>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <MessageRow>没有找到动漫推荐记录</MessageRow>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={recommendations.number}
          totalPages={recommendations.totalPages}
          loading={loading}
          onChange={(nextPage) => {
            setLoading(true)
            setPageNumber(nextPage)
          }}
        />
      </section>
    </>
  )
}

function TextField({ label, ...props }) {
  return (
    <label className="flex min-w-[min(220px,100%)] flex-1 flex-col gap-1.5 text-[#58616d] text-[10px] font-semibold">
      {label}
      <input className={INPUT} {...props} />
    </label>
  )
}

function Stat({ label, value }) {
  return (
    <div className="admin-stat-card p-4 [border:1px_solid_#e9ebef] rounded-lg [background:#fff]">
      <span className="text-[#9299a4] text-[10px]">{label}</span>
      <strong className="block mt-2.25 text-[#242b36] [font:700_22px_Manrope,sans-serif]">
        {value}
      </strong>
    </div>
  )
}

function Feedback({ children, error = false }) {
  return (
    <p
      role={error ? "alert" : "status"}
      className={`m-[12px_18px] text-[11px] ${error ? "text-[#bd4b4b]" : "text-[#66883e]"}`}
    >
      {children}
    </p>
  )
}

function MessageRow({ children }) {
  return (
    <tr>
      <td
        colSpan={5}
        className="h-32.5 p-[8px_17px] [border-top:1px_solid_#f0f1f3] text-[#9da3ad] text-[11px] text-center"
      >
        {children}
      </td>
    </tr>
  )
}

function Pagination({ page, totalPages, loading, onChange }) {
  return (
    <div className="flex items-center justify-end gap-2.25 p-[14px_18px] [border-top:1px_solid_#eef0f2]">
      <span className="text-[#9299a4] text-[10px]">
        第 {page + 1} / {Math.max(totalPages, 1)} 页
      </span>
      <button
        type="button"
        className={SECONDARY}
        disabled={loading || page <= 0}
        onClick={() => onChange(Math.max(page - 1, 0))}
      >
        上一页
      </button>
      <button
        type="button"
        className={SECONDARY}
        disabled={loading || page + 1 >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        下一页
      </button>
    </div>
  )
}

const SEARCH =
  "[width:min(240px,_45vw)] [min-height:36px] p-[8px_11px] [border:1px_solid_#e6e8eb] rounded-[5px] [outline:none] text-[#303744] text-[11px]"
const TH =
  "[height:41px] p-[0_17px] text-[#989faa] [font:500_9px_DM_Mono,monospace] tracking-[0.55px] uppercase"
const TD =
  "[height:60px] p-[8px_17px] [border-top:1px_solid_#f0f1f3] text-[#626a76] text-[11px]"
const INPUT =
  "w-full [min-height:36px] p-[8px_10px] [border:1px_solid_#e5e8eb] rounded-[5px] [outline:none] text-[#303744] [background:#fcfcfd] [font:11px_DM_Sans,sans-serif]"
const ACTION =
  "p-[8px_12px] [border:0] rounded-[5px] text-[#26351a] [background:#b9f36a] text-[10px] [font-weight:700] cursor-pointer disabled:[opacity:.5]"
const SECONDARY =
  "p-[7px_10px] [border:1px_solid_#e5e8eb] rounded-[5px] text-[#66707c] [background:#fff] text-[10px] cursor-pointer disabled:[opacity:.5] disabled:[cursor:default]"
const DANGER =
  "p-[6px_9px] [border:1px_solid_#f0dddd] rounded-[4px] text-[#b64f4f] [background:#fff] text-[10px] cursor-pointer disabled:[opacity:.55]"

export default RecommendationManagementPage
