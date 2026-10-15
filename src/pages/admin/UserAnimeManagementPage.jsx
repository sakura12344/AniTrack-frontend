import { useEffect, useState } from "react"
import {
  createAdminUserAnime,
  deleteAdminUserAnime,
  getAdminUserAnime,
  updateAdminUserAnime,
} from "../../api/admin.js"

const PAGE_SIZE = 20
const STATUSES = [
  ["PLANNED", "想看"],
  ["WATCHING", "在看"],
  ["COMPLETED", "已看完"],
  ["PAUSED", "已暂停"],
  ["DROPPED", "已弃看"],
]
const EMPTY_FORM = {
  userId: "",
  animeId: "",
  watchStatus: "PLANNED",
  currentEpisode: "0",
  isFavorite: false,
  rating: "",
  note: "",
}

function UserAnimeManagementPage({ onCountChange }) {
  const [recordPage, setRecordPage] = useState({
    items: [],
    number: 0,
    totalPages: 1,
    totalElements: 0,
  })
  const [pageNumber, setPageNumber] = useState(0)
  const [search, setSearch] = useState("")
  const [appliedSearch, setAppliedSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  async function refresh() {
    const result = await getAdminUserAnime(pageNumber, PAGE_SIZE, appliedSearch)
    setRecordPage(result)
    onCountChange(result.totalElements)
    if (!result.items.length && pageNumber > 0) {
      setPageNumber((current) => Math.max(current - 1, 0))
    }
  }

  useEffect(() => {
    let active = true
    getAdminUserAnime(pageNumber, PAGE_SIZE, appliedSearch)
      .then((result) => {
        if (active) {
          setRecordPage(result)
          onCountChange(result.totalElements)
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "读取用户动漫记录失败")
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [pageNumber, appliedSearch, onCountChange])

  useEffect(() => {
    const query = search.trim()
    if (query === appliedSearch) return undefined
    const timeoutId = window.setTimeout(() => {
      setError("")
      setLoading(true)
      setPageNumber(0)
      setAppliedSearch(query)
    }, 300)
    return () => window.clearTimeout(timeoutId)
  }, [search, appliedSearch])

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setError("")
    setNotice("")
    setModalOpen(true)
  }

  function openEdit(record) {
    setEditing(record)
    setForm({
      userId: String(record.userId),
      animeId: record.animeId,
      watchStatus: record.watchStatus,
      currentEpisode: String(record.currentEpisode ?? 0),
      isFavorite: Boolean(record.isFavorite),
      rating: record.rating ?? "",
      note: record.note ?? "",
    })
    setError("")
    setNotice("")
    setModalOpen(true)
  }

  function updateForm(event) {
    const { name, value, type, checked } = event.target
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }))
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError("")
    setNotice("")
    const payload = {
      userId: Number(form.userId),
      animeId: form.animeId.trim(),
      watchStatus: form.watchStatus,
      currentEpisode: Number(form.currentEpisode),
      isFavorite: Boolean(form.isFavorite),
      rating: form.rating === "" ? null : Number(form.rating),
      note: form.note.trim() || null,
    }
    try {
      if (editing) {
        await updateAdminUserAnime(editing.id, payload)
      } else {
        await createAdminUserAnime(payload)
      }
      setModalOpen(false)
      setNotice(editing ? "用户动漫记录已更新" : "用户动漫记录已创建")
      await refresh()
    } catch (saveError) {
      setError(saveError.message || "保存用户动漫记录失败")
    } finally {
      setSaving(false)
    }
  }

  async function remove(record) {
    const label = `${record.username || `用户 ${record.userId}`} · ${record.animeTitle || record.animeId}`
    if (!window.confirm(`确定删除「${label}」的关联记录吗？此操作不可撤销。`)) {
      return
    }
    setDeletingId(record.id)
    setError("")
    setNotice("")
    try {
      await deleteAdminUserAnime(record.id)
      setNotice("用户动漫记录已删除")
      await refresh()
    } catch (deleteError) {
      setError(deleteError.message || "删除用户动漫记录失败")
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <>
      <div className="admin-page-heading flexems:end] [justify-content:space-between] [gap:16px] [margin-bottom:27px]">
        <div>
          <p className="admin-eyebrow [margin:0_0_11px] [color:#9299a4] [font:500_10px_DM_Mono,_monospace] [letter-spacing:1.55px]">
            ANITRACK / ADMINISTRATION
          </p>
          <h1 className="[margin:0] [color:#1c2330] [font:800_31px_Manrope,_sans-serif] [letter-spacing:-1.3px] max-[700px]:[font-size:25px]">
            用户动漫管理
            <span className="admin-heading-dot [color:#91cc4b]">.</span>
          </h1>
          <p className="admin-subtitle [margin:8px_0_0] [color:#8a919d] [font-size:12px]">
            维护用户与动漫之间的观看、收藏及评分记录。
          </p>
        </div>
        <button
          type="button"
          className="admin-add-button [padding:11px_16px] [border:0] [border-radius:7px] [color:#1b2513] [background:#b9f36a] [font:700_12px_DM_Sans,_sans-serif] [cursor:pointer]"
          onClick={openCreate}
        >
          ＋ 新增关联
        </button>
      </div>

      <section className="admin-stat-grid [display:grid] [grid-template-columns:repeat(3,_minmax(0,_1fr))] [gap:14px] [margin-bottom:23px] max-[700px]:[gap:7px]">
        <Stat label="记录总数" value={recordPage.totalElements} />
        <Stat label="当前结果" value={recordPage.items.length} />
        <Stat label="当前页" value={recordPage.number + 1} />
      </section>

      <section className="admin-panel [overflow:hidden] [border:1px_solid_#e9ebef] [border-radius:9px] [background:#fff]">
        <div className="[display:flex] [align-items:center] [justify-content:space-between] [gap:14px] [padding:17px_18px] [border-bottom:1px_solid_#eef0f2] max-[700px]:[align-items:stretch] max-[700px]:[flex-direction:column]">
          <div>
            <h2 className="[margin:0] [color:#2a303b] [font:700_14px_Manrope,_sans-serif]">
              用户动漫记录
            </h2>
            <p className="[margin:5px_0_0] [color:#989faa] [font-size:10px]">
              按用户名或动漫标题搜索
            </p>
          </div>
          <div className="[display:flex] [gap:7px]">
            <input
              className="admin-search-input [width:min(240px,_45vw)] [min-height:36px] [padding:8px_11px] [border:1px_solid_#e6e8eb] [border-radius:5px] [outline:none] [color:#303744] [font-size:11px]"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="搜索用户名或动漫标题"
              aria-label="搜索用户动漫记录"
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
        {error && <Feedback error>{error}</Feedback>}
        {notice && <Feedback>{notice}</Feedback>}
        <div className="admin-table-wrap [width:100%] [overflow-x:auto]">
          <table className="admin-table [width:100%] [border-collapse:collapse] [text-align:left] [white-space:nowrap]">
            <thead className="[background:#fafbfc]">
              <tr>
                {[
                  "用户",
                  "动漫",
                  "观看状态",
                  "进度",
                  "收藏 / 评分",
                  "更新时间",
                  "操作",
                ].map((label) => (
                  <th className={TH} key={label}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <MessageRow>正在读取用户动漫记录…</MessageRow>
              ) : recordPage.items.length ? (
                recordPage.items.map((record) => (
                  <tr key={record.id}>
                    <td className={TD}>
                      <strong className="[display:block] [color:#313846] [font-size:11px]">
                        {record.username || "未知用户"}
                      </strong>
                      <small className={SUB}>{record.userId}</small>
                    </td>
                    <td className={TD}>
                      <strong className="[display:block] [max-width:220px] [overflow:hidden] [color:#313846] [font-size:11px] [text-overflow:ellipsis]">
                        {record.animeTitle || "未知动漫"}
                      </strong>
                      <small className={SUB}>{record.animeId}</small>
                    </td>
                    <td className={TD}>{statusLabel(record.watchStatus)}</td>
                    <td className={TD}>{record.currentEpisode ?? 0} 集</td>
                    <td className={TD}>
                      {record.isFavorite ? "★ 收藏" : "—"}
                      {record.rating != null ? ` · ${record.rating}/10` : ""}
                    </td>
                    <td className={TD}>
                      {record.updatedAt
                        ? new Date(record.updatedAt).toLocaleString()
                        : "—"}
                    </td>
                    <td className={TD}>
                      <RowButton onClick={() => openEdit(record)}>
                        编辑
                      </RowButton>
                      <RowButton
                        danger
                        disabled={deletingId === record.id}
                        onClick={() => remove(record)}
                      >
                        {deletingId === record.id ? "删除中…" : "删除"}
                      </RowButton>
                    </td>
                  </tr>
                ))
              ) : (
                <MessageRow>没有找到用户动漫记录</MessageRow>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={recordPage.number}
          totalPages={recordPage.totalPages}
          loading={loading}
          onChange={(next) => {
            setLoading(true)
            setPageNumber(next)
          }}
        />
      </section>

      {modalOpen && (
        <RecordModal
          editing={editing}
          form={form}
          saving={saving}
          onChange={updateForm}
          onClose={() => setModalOpen(false)}
          onSubmit={save}
        />
      )}
    </>
  )
}

function RecordModal({ editing, form, saving, onChange, onClose, onSubmit }) {
  return (
    <div
      className="admin-modal-backdrop [position:fixed] [inset:0] [z-index:10] [display:grid] [place-items:center] [overflow-y:auto] [padding:20px] [background:#161a22a6] [backdrop-filter:blur(3px)]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="admin-modal [width:min(600px,_100%)] [max-height:calc(100vh_-_40px)] [overflow-y:auto] [padding:24px] [border-radius:10px] [background:#fff] [box-shadow:0_25px_80px_#10141d4a] max-[700px]:[padding:18px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-anime-modal-title"
      >
        <div className="[display:flex] [align-items:start] [justify-content:space-between] [margin-bottom:20px]">
          <div>
            <p className="admin-eyebrow [margin:0_0_5px] [color:#9299a4] [font-size:10px]">
              USER ANIME EDITOR
            </p>
            <h2
              id="user-anime-modal-title"
              className="[margin:0] [color:#242b36] [font-size:20px]"
            >
              {editing ? "编辑用户动漫记录" : "新增用户动漫记录"}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </div>
        <form onSubmit={onSubmit}>
          <div className="[display:grid] [grid-template-columns:repeat(2,_minmax(0,_1fr))] [gap:14px_12px] max-[700px]:[grid-template-columns:1fr]">
            <TextField
              label="用户 ID"
              name="userId"
              type="number"
              min="1"
              required
              value={form.userId}
              onChange={onChange}
            />
            <TextField
              label="动漫 ID（UUID）"
              name="animeId"
              required
              value={form.animeId}
              onChange={onChange}
            />
            <label className={LABEL}>
              观看状态
              <select
                className={INPUT}
                name="watchStatus"
                value={form.watchStatus}
                onChange={onChange}
              >
                {STATUSES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <TextField
              label="当前集数"
              name="currentEpisode"
              type="number"
              min="0"
              required
              value={form.currentEpisode}
              onChange={onChange}
            />
            <TextField
              label="评分（1–10，可留空）"
              name="rating"
              type="number"
              min="1"
              max="10"
              value={form.rating}
              onChange={onChange}
            />
            <label className="[display:flex] [align-items:center] [gap:7px] [color:#58616d] [font-size:10px] [font-weight:600]">
              <input
                type="checkbox"
                name="isFavorite"
                checked={form.isFavorite}
                onChange={onChange}
              />
              已收藏
            </label>
            <label className={`${LABEL} [grid-column:1_/_-1]`}>
              用户笔记
              <textarea
                className={INPUT}
                name="note"
                rows="4"
                value={form.note}
                onChange={onChange}
              />
            </label>
          </div>
          <div className="[display:flex] [justify-content:flex-end] [gap:8px] [margin-top:18px]">
            <button type="button" className={SECONDARY} onClick={onClose}>
              取消
            </button>
            <button className={ACTION} disabled={saving}>
              {saving ? "保存中…" : "保存记录"}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function statusLabel(value) {
  return STATUSES.find(([status]) => status === value)?.[1] || value || "—"
}

function TextField({ label, ...props }) {
  return (
    <label className={LABEL}>
      {label}
      <input className={INPUT} {...props} />
    </label>
  )
}

function Stat({ label, value }) {
  return (
    <div className="admin-stat-card [padding:16px] [border:1px_solid_#e9ebef] [border-radius:8px] [background:#fff]">
      <span className="[color:#9299a4] [font-size:10px]">{label}</span>
      <strong className="[display:block] [margin-top:9px] [color:#242b36] [font:700_22px_Manrope,_sans-serif]">
        {value}
      </strong>
    </div>
  )
}

function Feedback({ children, error = false }) {
  return (
    <p
      role={error ? "alert" : "status"}
      className={`[margin:12px_18px] [font-size:11px] ${error ? "[color:#bd4b4b]" : "[color:#66883e]"}`}
    >
      {children}
    </p>
  )
}

function MessageRow({ children }) {
  return (
    <tr>
      <td
        className="[height:130px] [padding:8px_17px] [border-top:1px_solid_#f0f1f3] [color:#9da3ad] [font-size:11px] [text-align:center]"
        colSpan={7}
      >
        {children}
      </td>
    </tr>
  )
}

function RowButton({ children, onClick, disabled, danger = false }) {
  return (
    <button
      type="button"
      className={`[margin-right:6px] [padding:6px_8px] [border:1px_solid_#e4e7e9] [border-radius:4px] [background:#fff] [font-size:10px] [cursor:pointer] disabled:[opacity:.55] ${danger ? "[color:#b64f4f]" : "[color:#535d69]"}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  )
}

function Pagination({ page, totalPages, loading, onChange }) {
  return (
    <div className="[display:flex] [align-items:center] [justify-content:flex-end] [gap:9px] [padding:14px_18px] [border-top:1px_solid_#eef0f2]">
      <span className="[color:#9299a4] [font-size:10px]">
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

const TH =
  "[height:41px] [padding:0_17px] [color:#989faa] [font:500_9px_DM_Mono,_monospace] [letter-spacing:.55px] [text-transform:uppercase]"
const TD =
  "[height:60px] [padding:8px_17px] [border-top:1px_solid_#f0f1f3] [color:#626a76] [font-size:11px]"
const SUB = "[display:block] [margin-top:4px] [color:#a1a7b0] [font-size:9px]"
const LABEL =
  "[display:flex] [flex-direction:column] [gap:6px] [color:#58616d] [font-size:10px] [font-weight:600]"
const INPUT =
  "[width:100%] [min-height:36px] [padding:8px_10px] [border:1px_solid_#e5e8eb] [border-radius:5px] [outline:none] [color:#303744] [background:#fcfcfd] [font:11px_DM_Sans,_sans-serif]"
const ACTION =
  "[padding:8px_12px] [border:0] [border-radius:5px] [color:#26351a] [background:#b9f36a] [font-size:10px] [font-weight:700] [cursor:pointer] disabled:[opacity:.5]"
const SECONDARY =
  "[padding:7px_10px] [border:1px_solid_#e5e8eb] [border-radius:5px] [color:#66707c] [background:#fff] [font-size:10px] [cursor:pointer] disabled:[opacity:.5] disabled:[cursor:default]"

export default UserAnimeManagementPage
