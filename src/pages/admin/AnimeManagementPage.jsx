import { useEffect, useRef, useState } from "react"
import {
  createAnime,
  deleteAnime,
  exportAnime,
  getAnimeImportTemplate,
  getAnime,
  getGenres,
  importAnime,
  setAnimeGenres,
  updateAnime,
} from "../../api/admin.js"

const PAGE_SIZE = 20
const EMPTY_ANIME = {
  title: "",
  originalTitle: "",
  type: "TV",
  status: "FINISHED",
  releaseYear: "",
  season: "",
  episodeCount: "",
  duration: "",
  externalScore: "",
  coverUrl: "",
  backgroundUrl: "",
  summary: "",
  isAdult: false,
  isOfficial: false,
  aliases: "",
  genreIds: [],
}

function formatAliases(value) {
  if (Array.isArray(value)) return value.join("\n")
  if (typeof value !== "string" || !value.trim()) return ""
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.join("\n") : value
  } catch {
    return value
  }
}

function AnimeManagementPage({ onCountChange }) {
  const [animePage, setAnimePage] = useState({
    items: [],
    number: 0,
    totalPages: 1,
    totalElements: 0,
  })
  const [genres, setGenres] = useState([])
  const [pageNumber, setPageNumber] = useState(0)
  const [search, setSearch] = useState("")
  const [appliedSearch, setAppliedSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [editing, setEditing] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_ANIME)
  const [saving, setSaving] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [loadingTemplate, setLoadingTemplate] = useState(false)
  const [exportDownload, setExportDownload] = useState(null)
  const [templateDownload, setTemplateDownload] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const fileInputRef = useRef(null)

  async function refresh() {
    const result = await getAnime(pageNumber, PAGE_SIZE, appliedSearch)
    setAnimePage(result)
    onCountChange(result.totalElements)
  }

  useEffect(() => {
    let active = true
    getAnime(pageNumber, PAGE_SIZE, appliedSearch)
      .then((result) => {
        if (active) {
          setAnimePage(result)
          onCountChange(result.totalElements)
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "读取动漫列表失败")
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

  useEffect(() => {
    let active = true
    getGenres()
      .then((result) => {
        if (active) setGenres(result)
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "读取类型列表失败")
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!exportDownload) return undefined
    return () => URL.revokeObjectURL(exportDownload.url)
  }, [exportDownload])

  useEffect(() => {
    if (!templateDownload) return undefined
    return () => URL.revokeObjectURL(templateDownload.url)
  }, [templateDownload])

  function openCreate() {
    setEditing(null)
    setForm({ ...EMPTY_ANIME, genreIds: [] })
    setModalOpen(true)
    setError("")
    setNotice("")
  }

  function openEdit(anime) {
    setEditing(anime)
    setForm({
      ...EMPTY_ANIME,
      ...anime,
      releaseYear: anime.releaseYear ?? "",
      episodeCount: anime.episodeCount ?? "",
      duration: anime.duration ?? "",
      externalScore: anime.externalScore ?? "",
      aliases: formatAliases(anime.aliases),
      genreIds: (anime.genres || []).map((genre) => genre.id).filter(Boolean),
    })
    setModalOpen(true)
    setError("")
    setNotice("")
  }

  function updateForm(event) {
    const { name, value, type, checked } = event.target
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }))
  }

  function toggleGenre(genreId) {
    setForm((current) => ({
      ...current,
      genreIds: current.genreIds.includes(genreId)
        ? current.genreIds.filter((id) => id !== genreId)
        : [...current.genreIds, genreId],
    }))
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError("")
    setNotice("")
    const payload = {
      title: form.title.trim(),
      originalTitle: form.originalTitle.trim(),
      type: form.type.trim(),
      status: form.status.trim(),
      releaseYear: form.releaseYear === "" ? null : Number(form.releaseYear),
      season: form.season?.trim() || null,
      episodeCount: form.episodeCount === "" ? null : Number(form.episodeCount),
      duration: form.duration === "" ? null : Number(form.duration),
      externalScore:
        form.externalScore === "" ? null : Number(form.externalScore),
      coverUrl: form.coverUrl.trim() || null,
      backgroundUrl: form.backgroundUrl.trim() || null,
      summary: form.summary.trim() || null,
      isAdult: Boolean(form.isAdult),
      isOfficial: Boolean(form.isOfficial),
      aliases: JSON.stringify([
        ...new Set(
          form.aliases
            .split(/\r?\n/)
            .map((alias) => alias.trim())
            .filter(Boolean),
        ),
      ]),
    }
    try {
      const saved = editing
        ? await updateAnime(editing.id, payload)
        : await createAnime(payload)
      const animeId = saved?.id ?? editing?.id
      if (animeId) await setAnimeGenres(animeId, form.genreIds)
      setModalOpen(false)
      setEditing(null)
      setNotice(editing ? "动漫信息已更新" : "动漫已创建")
      await refresh()
    } catch (saveError) {
      setError(saveError.message || "保存动漫失败")
    } finally {
      setSaving(false)
    }
  }

  async function remove(anime) {
    if (!window.confirm(`确定删除《${anime.title}》吗？`)) return
    setDeletingId(anime.id)
    setError("")
    setNotice("")
    try {
      await deleteAnime(anime.id)
      setNotice("动漫已删除")
      await refresh()
    } catch (deleteError) {
      setError(deleteError.message || "删除动漫失败")
    } finally {
      setDeletingId(null)
    }
  }

  async function handleExport() {
    setExporting(true)
    setExportDownload(null)
    setError("")
    setNotice("")
    try {
      const file = await exportAnime(appliedSearch)
      if (!(file instanceof Blob) || file.size === 0) {
        throw new Error("导出文件为空，请稍后重试")
      }
      const url = URL.createObjectURL(file)
      const filename = `anitrack-anime-${new Date().toISOString().slice(0, 10)}.xlsx`
      setExportDownload({ url, filename })
      setNotice("Excel 文件已生成，请点击下载")
    } catch (exportError) {
      setError(exportError.message || "导出动漫数据失败")
    } finally {
      setExporting(false)
    }
  }

  async function handleTemplateDownload() {
    setLoadingTemplate(true)
    setTemplateDownload(null)
    setError("")
    setNotice("")
    try {
      const file = await getAnimeImportTemplate()
      if (!(file instanceof Blob) || file.size === 0) {
        throw new Error("导入模板为空，请稍后重试")
      }
      const url = URL.createObjectURL(file)
      setTemplateDownload({ url, filename: "anime-import-template.xlsx" })
      setNotice("导入模板已生成，请点击下载")
    } catch (templateError) {
      setError(templateError.message || "获取导入模板失败")
    } finally {
      setLoadingTemplate(false)
    }
  }

  async function handleImport(event) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return

    setImporting(true)
    setError("")
    setNotice("")
    try {
      const result = await importAnime(file)
      setNotice(
        `导入完成：新增 ${result.importedCount} 条，跳过重复 ${result.duplicateCount} 条`,
      )
      if (pageNumber === 0) {
        setLoading(true)
        try {
          await refresh()
        } catch (refreshError) {
          setError(`导入成功，但刷新目录失败：${refreshError.message}`)
        } finally {
          setLoading(false)
        }
      } else {
        setLoading(true)
        setPageNumber(0)
      }
    } catch (importError) {
      setError(importError.message || "导入动漫数据失败")
    } finally {
      setImporting(false)
    }
  }

  return (
    <>
      <div className="admin-page-heading flexjustify-cjustify-between] [marggap-427px]">
        <div>
          <p className="admin-eyebrow m-[0_0_11px] text-[#9299a4] [font:500_10px_DM_Mono,monospace] tracking-[1.55px]">
            ANITRACK / ADMINISTRATION
          </p>
          <h1 className="m-0[#1c2330] [font:800_31px_Manrope,sans-serif] [letter-spacing:-1.3px] max-[700px]:text-[25px]">
            内容管理<span className="admin-heading-dot text-[#91cc4b]">.</span>
          </h1>
          <p className="admin-subtitle m-[8px_0_0] text-[#8a919d] text-[12px]">
            管理作品目录、别名与类型关联。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={SECONDARY}
            onClick={handleExport}
            disabled={exporting}
          >
            {exporting ? "导出中…" : "导出 Excel"}
          </button>
          <button
            type="button"
            className={SECONDARY}
            onClick={handleTemplateDownload}
            disabled={loadingTemplate}
          >
            {loadingTemplate ? "模板生成中…" : "获取导入模板"}
          </button>
          {templateDownload && (
            <a
              className={SECONDARY}
              href={templateDownload.url}
              download={templateDownload.filename}
            >
              下载导入模板
            </a>
          )}
          <button
            type="button"
            className={SECONDARY}
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
          >
            {importing ? "导入中…" : "导入 Excel"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleImport}
            className="hidden"
          />
          {exportDownload && (
            <a
              className={SECONDARY}
              href={exportDownload.url}
              download={exportDownload.filename}
            >
              下载 Excel
            </a>
          )}
          <button
            type="button"
            className="admin-add-button p-[11px_16px] [border:0] rounded-[7px] text-[#1b2513] [background:#b9f36a] [font:700_12px_DM_Sans,sans-serif] cursor-pointer"
            onClick={openCreate}
          >
            ＋ 新增动漫
          </button>
        </div>
      </div>

      <section className="admin-stat-grid grid grid-cols-3 gap-3.5 mb-5.75 max-[700px]:gap-1.75">
        <Stat label="作品总数" value={animePage.totalElements} />
        <Stat label="当前页" value={animePage.number + 1} />
        <Stat label="每页记录" value={PAGE_SIZE} />
      </section>

      <section className="admin-panel [overflow:hidden] [border:1px_solid_#e9ebef] [border-radius:9px] [background:#fff]">
        <div className="flex items-center justify-between [gap:14px] [padding:17px_18px] [border-bottom:1px_solid_#eef0f2] max-[700px]:[align-items:stretch] max-[700px]:flex-col">
          <div>
            <h2 className="[margin:0] [color:#2a303b] [font:700_14px_Manrope,_sans-serif]">
              动漫目录
            </h2>
            <p className="[margin:5px_0_0] [color:#989faa] [font-size:10px]">
              管理作品资料及其类型关联
            </p>
          </div>
          <div className="flex gap-1.75">
            <input
              className="admin-search-input [width:min(240px,_45vw)] min-h-9 p-[8px_11px] [border:1px_solid_#e6e8eb] rounded-[5px] [outline:none] [color:#303744] [font-size:11px]"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="搜索作品标题"
              aria-label="搜索作品标题"
            />
            {search && (
              <button
                type="button"
                className={SECONDARY}
                onClick={() => {
                  setSearch("")
                }}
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
                  "作品",
                  "类型",
                  "年份 / 季度",
                  "集数",
                  "评分",
                  "状态",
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
                <MessageRow>正在读取目录…</MessageRow>
              ) : animePage.items.length ? (
                animePage.items.map((anime) => (
                  <tr key={anime.id}>
                    <td className={TD}>
                      <div className="[display:flex] [align-items:center] [gap:10px] [min-width:210px]">
                        <div className="[width:34px] [height:43px] [overflow:hidden] [border-radius:4px] [background:#eef2e8]">
                          {anime.coverUrl ? (
                            <img
                              className="[width:100%] [height:100%] [object-fit:cover]"
                              src={anime.coverUrl}
                              alt=""
                            />
                          ) : (
                            <span>✦</span>
                          )}
                        </div>
                        <div>
                          <strong className="[display:block] [max-width:250px] [overflow:hidden] [color:#313846] [font-size:11px] [text-overflow:ellipsis]">
                            {anime.title || "未命名作品"}
                          </strong>
                          <small className="[display:block] [margin-top:4px] [color:#a1a7b0] [font-size:9px]">
                            {anime.originalTitle || anime.id}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td className={TD}>{anime.type || "—"}</td>
                    <td className={TD}>
                      {[anime.releaseYear, anime.season]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </td>
                    <td className={TD}>{anime.episodeCount ?? "—"}</td>
                    <td className={TD}>★ {anime.externalScore ?? "—"}</td>
                    <td className={TD}>{anime.status || "未知"}</td>
                    <td className={TD}>
                      <RowButton onClick={() => openEdit(anime)}>
                        编辑
                      </RowButton>
                      <RowButton
                        danger
                        disabled={deletingId === anime.id}
                        onClick={() => remove(anime)}
                      >
                        {deletingId === anime.id ? "删除中…" : "删除"}
                      </RowButton>
                    </td>
                  </tr>
                ))
              ) : (
                <MessageRow>没有找到动漫记录</MessageRow>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={animePage.number}
          totalPages={animePage.totalPages}
          loading={loading}
          onChange={setPageNumber}
        />
      </section>

      {modalOpen && (
        <AnimeModal
          editing={editing}
          form={form}
          genres={genres}
          saving={saving}
          onChange={updateForm}
          onToggleGenre={toggleGenre}
          onClose={() => setModalOpen(false)}
          onSubmit={save}
        />
      )}
    </>
  )
}

function AnimeModal({
  editing,
  form,
  genres,
  saving,
  onChange,
  onToggleGenre,
  onClose,
  onSubmit,
}) {
  return (
    <div
      className="admin-modal-backdrop [position:fixed] [inset:0] [z-index:10] [display:grid] [place-items:center] [overflow-y:auto] [padding:20px] [background:#161a22a6] [backdrop-filter:blur(3px)]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="admin-modal [width:min(680px,_100%)] [max-height:calc(100vh_-_40px)] [overflow-y:auto] [padding:24px] [border-radius:10px] [background:#fff] [box-shadow:0_25px_80px_#10141d4a] max-[700px]:[padding:18px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="anime-modal-title"
      >
        <div className="[display:flex] [align-items:start] [justify-content:space-between] [margin-bottom:20px]">
          <div>
            <p className="admin-eyebrow [margin:0_0_5px] [color:#9299a4] [font-size:10px]">
              CATALOG EDITOR
            </p>
            <h2
              id="anime-modal-title"
              className="[margin:0] [color:#242b36] [font-size:20px]"
            >
              {editing ? "编辑作品" : "新增作品"}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </div>
        <form onSubmit={onSubmit}>
          <div className="[display:grid] [grid-template-columns:repeat(2,_minmax(0,_1fr))] [gap:14px_12px] max-[700px]:[grid-template-columns:1fr]">
            <TextField
              label="作品标题"
              name="title"
              required
              value={form.title}
              onChange={onChange}
            />
            <TextField
              label="原文标题"
              name="originalTitle"
              required
              value={form.originalTitle}
              onChange={onChange}
            />
            <TextField
              label="作品类型"
              name="type"
              required
              placeholder="TV / MOVIE / OVA"
              value={form.type}
              onChange={onChange}
            />
            <TextField
              label="播出状态"
              name="status"
              required
              placeholder="FINISHED / RELEASING"
              value={form.status}
              onChange={onChange}
            />
            <TextField
              label="年份"
              name="releaseYear"
              type="number"
              min="1900"
              max="2100"
              value={form.releaseYear}
              onChange={onChange}
            />
            <TextField
              label="季度"
              name="season"
              placeholder="WINTER / SPRING / SUMMER / FALL"
              value={form.season || ""}
              onChange={onChange}
            />
            <TextField
              label="集数"
              name="episodeCount"
              type="number"
              min="0"
              value={form.episodeCount}
              onChange={onChange}
            />
            <TextField
              label="单集时长（分钟）"
              name="duration"
              type="number"
              min="0"
              value={form.duration}
              onChange={onChange}
            />
            <TextField
              label="外部评分"
              name="externalScore"
              type="number"
              min="0"
              max="10"
              step="0.1"
              value={form.externalScore}
              onChange={onChange}
            />
            <TextField
              label="封面图片 URL"
              name="coverUrl"
              value={form.coverUrl}
              onChange={onChange}
            />
            <TextField
              label="背景图片 URL"
              name="backgroundUrl"
              value={form.backgroundUrl}
              onChange={onChange}
            />
            <label className={LABEL}>
              别名（每行一个）
              <textarea
                className={INPUT}
                name="aliases"
                rows="3"
                value={form.aliases}
                onChange={onChange}
              />
            </label>
            <label className={`${LABEL} [grid-column:1_/_-1]`}>
              简介
              <textarea
                className={INPUT}
                name="summary"
                rows="4"
                value={form.summary}
                onChange={onChange}
              />
            </label>
          </div>
          <div className="[display:flex] [gap:18px] [margin:15px_0]">
            <CheckField
              name="isAdult"
              checked={form.isAdult}
              onChange={onChange}
            >
              成人内容
            </CheckField>
            <CheckField
              name="isOfficial"
              checked={form.isOfficial}
              onChange={onChange}
            >
              官方作品
            </CheckField>
          </div>
          <fieldset className="[margin:0_0_18px] [padding:12px] [border:1px_solid_#e5e8eb] [border-radius:5px]">
            <legend className="[padding:0_5px] [color:#58616d] [font-size:10px] [font-weight:600]">
              作品类型关联
            </legend>
            {genres.length ? (
              <div className="[display:flex] [flex-wrap:wrap] [gap:10px]">
                {genres.map((genre) => (
                  <CheckField
                    key={genre.id}
                    checked={form.genreIds.includes(genre.id)}
                    onChange={() => onToggleGenre(genre.id)}
                  >
                    {genre.name}
                  </CheckField>
                ))}
              </div>
            ) : (
              <p className="[margin:0] [color:#9299a4] [font-size:10px]">
                类型目录为空，请先到“类型管理”中创建类型。
              </p>
            )}
          </fieldset>
          <div className="[display:flex] [justify-content:flex-end] [gap:8px]">
            <button type="button" className={SECONDARY} onClick={onClose}>
              取消
            </button>
            <button className={ACTION} disabled={saving}>
              {saving ? "保存中…" : "保存作品"}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function TextField({ label, ...props }) {
  return (
    <label className={LABEL}>
      {label}
      <input className={INPUT} {...props} />
    </label>
  )
}

function CheckField({ children, ...props }) {
  return (
    <label className="[display:inline-flex] [align-items:center] [gap:6px] [color:#58616d] [font-size:10px]">
      <input type="checkbox" {...props} />
      {children}
    </label>
  )
}

function Stat({ label, value }) {
  return (
    <div className="admin-stat-card [padding:16px] [border:1px_solid_#e9ebef] [border-radius:8px] [background:#fff]">
      <span className="[color:#9299a4] [font-size:10px]">{label}</span>
      <strong className="[display:block] [margin-top:9px] [color:#242b36] [font-size:22px]">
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
        className={SECONDARY}
        disabled={loading || page <= 0}
        onClick={() => onChange((current) => Math.max(current - 1, 0))}
      >
        上一页
      </button>
      <button
        className={SECONDARY}
        disabled={loading || page + 1 >= totalPages}
        onClick={() => onChange((current) => current + 1)}
      >
        下一页
      </button>
    </div>
  )
}

const TH =
  "[height:41px] [padding:0_17px] [color:#989faa] [font:500_9px_DM_Mono,_monospace] [letter-spacing:.55px] [text-transform:uppercase]"
const TD =
  "[height:65px] [padding:8px_17px] [border-top:1px_solid_#f0f1f3] [color:#626a76] [font-size:11px]"
const LABEL =
  "[display:flex] [flex-direction:column] [gap:6px] [color:#58616d] [font-size:10px] [font-weight:600]"
const INPUT =
  "[width:100%] [min-height:36px] [padding:8px_10px] [border:1px_solid_#e5e8eb] [border-radius:5px] [outline:none] [color:#303744] [background:#fcfcfd] [font:11px_DM_Sans,_sans-serif]"
const ACTION =
  "[padding:8px_12px] [border:0] [border-radius:5px] [color:#26351a] [background:#b9f36a] [font-size:10px] [font-weight:700] [cursor:pointer]"
const SECONDARY =
  "[padding:7px_10px] [border:1px_solid_#e5e8eb] [border-radius:5px] [color:#66707c] [background:#fff] [font-size:10px] [cursor:pointer] disabled:[opacity:.5] disabled:[cursor:default]"

export default AnimeManagementPage
