import { useEffect, useMemo, useState } from "react"
import {
  createGenre,
  deleteGenre,
  getGenres,
  updateGenre,
} from "../../api/admin.js"

function GenreManagementPage({ onCountChange }) {
  const [genres, setGenres] = useState([])
  const [search, setSearch] = useState("")
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: "", slug: "" })
  const [modalOpen, setModalOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")

  async function refresh() {
    const result = await getGenres()
    setGenres(result)
    onCountChange(result.length)
  }

  useEffect(() => {
    let active = true
    getGenres()
      .then((result) => {
        if (active) {
          setGenres(result)
          onCountChange(result.length)
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "读取类型列表失败")
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [onCountChange])

  const filteredGenres = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return query
      ? genres.filter((genre) =>
          `${genre.name} ${genre.slug}`.toLocaleLowerCase().includes(query),
        )
      : genres
  }, [genres, search])

  function openEditor(genre = null) {
    setEditing(genre)
    setModalOpen(true)
    setForm({
      name: genre?.name || "",
      slug: genre?.slug || "",
    })
    setError("")
    setNotice("")
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError("")
    setNotice("")
    try {
      const payload = { name: form.name.trim(), slug: form.slug.trim() }
      if (editing) await updateGenre(editing.id, payload)
      else await createGenre(payload)
      await refresh()
      setModalOpen(false)
      setNotice(editing ? "类型已更新" : "类型已创建")
    } catch (saveError) {
      setError(saveError.message || "保存类型失败")
    } finally {
      setSaving(false)
    }
  }

  async function remove(genre) {
    if (
      !window.confirm(
        `确定删除类型「${genre.name}」吗？关联中的动漫需要先解除该类型。`,
      )
    )
      return
    setDeletingId(genre.id)
    setError("")
    setNotice("")
    try {
      await deleteGenre(genre.id)
      await refresh()
      setNotice("类型已删除")
    } catch (deleteError) {
      setError(deleteError.message || "删除类型失败")
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <>
      <div className="admin-page-heading [display:flex] [align-items:end] [justify-content:space-between] [gap:16px] [margin-bottom:27px]">
        <div>
          <p className="admin-eyebrow [margin:0_0_11px] [color:#9299a4]  [font:500_10px_DM_Mono,_monospace] [letter-spacing:1.55px]">
            ANITRACK / ADMINISTRATION
          </p>
          <h1 className="[margin:0] [color:#1c2330] [font:800_31px_Manrope,_sans-serif] [letter-spacing:-1.3px] max-[700px]:[font-size:25px]">
            类型管理<span className="admin-heading-dot [color:#91cc4b]">.</span>
          </h1>
          <p className="admin-subtitle [margin:8px_0_0] [color:#8a919d] [font-size:12px]">
            维护动漫分类，并为作品设置类型关联。
          </p>
        </div>
        <button
          className="admin-add-button p-[11px_16px] [border:0] rounded-[7px] text-[#1b2513] [background:#b9f36a] [font:700_12px_DM_Sans,_sans-serif] [cursor:pointer]"
          onClick={() => openEditor()}
        >
          ＋ 新增类型
        </button>
      </div>

      <section className="admin-stat-grid [display:grid] [grid-template-columns:repeat(3,_minmax(0,_1fr))] [gap:14px] [margin-bottom:23px] max-[700px]:[gap:7px]">
        <Stat label="类型总数" value={genres.length} />
        <Stat label="筛选结果" value={filteredGenres.length} />
        <Stat label="目录状态" value={loading ? "读取中" : "已同步"} />
      </section>

      <section className="admin-panel [overflow:hidden] [border:1px_solid_#e9ebef] [border-radius:9px] [background:#fff]">
        <div className="[display:flex] [align-items:center] [justify-content:space-between] [gap:14px] [padding:17px_18px] [border-bottom:1px_solid_#eef0f2]">
          <div>
            <h2 className="[margin:0] [color:#2a303b] [font:700_14px_Manrope,_sans-serif]">
              类型目录
            </h2>
            <p className="[margin:5px_0_0] [color:#989faa] [font-size:10px]">
              创建、搜索或维护作品类型
            </p>
          </div>
          <input
            className="admin-search-input [width:min(260px,_48vw)] [min-height:36px] [padding:8px_11px] [border:1px_solid_#e6e8eb] [border-radius:5px] [outline:none] [color:#303744] [background:#fff] [font-size:11px]"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="搜索类型名称或标识"
            aria-label="搜索类型"
          />
        </div>
        {error && <Feedback error>{error}</Feedback>}
        {notice && <Feedback>{notice}</Feedback>}
        <div className="admin-table-wrap [width:100%] [overflow-x:auto]">
          <table className="admin-table [width:100%] [border-collapse:collapse] [text-align:left]">
            <thead className="[background:#fafbfc]">
              <tr>
                <th className={TH}>类型名称</th>
                <th className={TH}>标识</th>
                <th className={TH}>操作</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <MessageRow colSpan={3}>正在读取类型目录…</MessageRow>
              ) : filteredGenres.length ? (
                filteredGenres.map((genre) => (
                  <tr key={genre.id}>
                    <td className={TD}>{genre.name}</td>
                    <td className={TD}>{genre.slug || "—"}</td>
                    <td className={TD}>
                      <RowButton onClick={() => openEditor(genre)}>
                        编辑
                      </RowButton>
                      <RowButton
                        disabled={deletingId === genre.id}
                        onClick={() => remove(genre)}
                        danger
                      >
                        {deletingId === genre.id ? "删除中…" : "删除"}
                      </RowButton>
                    </td>
                  </tr>
                ))
              ) : (
                <MessageRow colSpan={3}>没有找到类型记录</MessageRow>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <GenreModal
          editing={editing}
          form={form}
          setForm={setForm}
          onClose={() => setModalOpen(false)}
          onSubmit={save}
          saving={saving}
        />
      )}
    </>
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

const TH =
  "[height:41px] [padding:0_17px] [color:#989faa] [font:500_9px_DM_Mono,_monospace] [letter-spacing:.55px] [text-transform:uppercase]"
const TD =
  "[height:60px] [padding:8px_17px] [border-top:1px_solid_#f0f1f3] [color:#626a76] [font-size:11px]"

function MessageRow({ colSpan, children }) {
  return (
    <tr>
      <td
        className={`${TD} [height:130px]! [text-align:center]`}
        colSpan={colSpan}
      >
        {children}
      </td>
    </tr>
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

function RowButton({ children, onClick, disabled, danger = false }) {
  return (
    <button
      className={`[margin-right:6px] [padding:6px_8px] [border:1px_solid_#e4e7e9] [border-radius:4px] [background:#fff] [font-size:10px] [cursor:pointer] disabled:[opacity:.55] ${danger ? "[color:#b64f4f]" : "[color:#535d69]"}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  )
}

function GenreModal({ editing, form, setForm, onClose, onSubmit, saving }) {
  return (
    <div
      className="admin-modal-backdrop [position:fixed] [inset:0] [z-index:10] [display:grid] [place-items:center] [padding:20px] [background:#161a22a6]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="admin-modal [width:min(420px,_100%)] [padding:24px] [border-radius:10px] [background:#fff] [box-shadow:0_25px_80px_#10141d4a]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="genre-modal-title"
      >
        <div className="[display:flex] [justify-content:space-between] [margin-bottom:18px]">
          <h2 id="genre-modal-title" className="[margin:0] [font-size:18px]">
            {editing ? "编辑类型" : "新增类型"}
          </h2>
          <button type="button" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </div>
        <form onSubmit={onSubmit} className="[display:grid] [gap:14px]">
          <label className="[display:grid] [gap:6px] [font-size:11px]">
            类型名称
            <input
              className="admin-search-input [padding:9px] [border:1px_solid_#e5e8eb] [border-radius:5px]"
              required
              maxLength="100"
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
            />
          </label>
          <label className="[display:grid] [gap:6px] [font-size:11px]">
            类型标识
            <input
              className="admin-search-input [padding:9px] [border:1px_solid_#e5e8eb] [border-radius:5px]"
              required
              maxLength="100"
              value={form.slug}
              onChange={(event) =>
                setForm((current) => ({ ...current, slug: event.target.value }))
              }
            />
          </label>
          <button
            className="admin-add-button [padding:10px] [border:0] [border-radius:5px] [background:#b9f36a] [font-weight:700] [cursor:pointer]"
            disabled={saving}
          >
            {saving ? "保存中…" : "保存类型"}
          </button>
        </form>
      </section>
    </div>
  )
}

export default GenreManagementPage
