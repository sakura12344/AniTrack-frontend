import { useEffect, useState } from "react"
import {
  createAdminUser,
  deleteUser,
  getUserCount,
  getUsers,
  updateAdminUser,
} from "../../api/admin.js"

const PAGE_SIZE = 20

function UserManagementPage({ onCountChange }) {
  const [usersPage, setUsersPage] = useState({
    items: [],
    number: 0,
    totalPages: 1,
    totalElements: 0,
  })
  const [userCount, setUserCount] = useState(null)
  const [pageNumber, setPageNumber] = useState(0)
  const [role, setRole] = useState("USER")
  const [searchField, setSearchField] = useState("username")
  const [search, setSearch] = useState("")
  const [appliedSearch, setAppliedSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState({ username: "", role: "USER" })
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState({
    username: "",
    email: "",
    password: "",
    role: "USER",
  })
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  async function refreshUsers() {
    const [result, count] = await Promise.all([
      getUsers({
        role,
        page: pageNumber,
        size: PAGE_SIZE,
        field: searchField,
        query: appliedSearch,
      }),
      getUserCount(),
    ])
    setUsersPage(result)
    setUserCount(count)
    onCountChange(count)
  }

  useEffect(() => {
    let active = true
    getUsers({
      role,
      page: pageNumber,
      size: PAGE_SIZE,
      field: searchField,
      query: appliedSearch,
    })
      .then((result) => {
        if (active) setUsersPage(result)
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "读取用户列表失败")
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [role, pageNumber, searchField, appliedSearch])

  useEffect(() => {
    let active = true
    getUserCount()
      .then((count) => {
        if (active) {
          setUserCount(count)
          onCountChange(count)
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "读取用户总数失败")
      })
    return () => {
      active = false
    }
  }, [onCountChange])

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

  async function remove(target) {
    const id = target.id ?? target.userId
    if (
      !window.confirm(`确定删除用户「${target.username}」吗？此操作不可撤销。`)
    )
      return
    setDeletingId(id)
    setError("")
    setNotice("")
    try {
      await deleteUser(id)
      setNotice("用户已删除")
      await refreshUsers()
    } catch (deleteError) {
      setError(deleteError.message || "删除用户失败")
    } finally {
      setDeletingId(null)
    }
  }

  function openEdit(target) {
    setEditing(target)
    setEditForm({
      username: target.username || "",
      role: target.role || "USER",
    })
    setError("")
    setNotice("")
  }

  async function saveEdit(event) {
    event.preventDefault()
    if (!editing) return
    const id = editing.id ?? editing.userId
    setSaving(true)
    setError("")
    setNotice("")
    try {
      await updateAdminUser(id, {
        username: editForm.username.trim(),
        role: editForm.role,
      })
      setEditing(null)
      setNotice("用户资料已更新")
      await refreshUsers()
    } catch (updateError) {
      setError(updateError.message || "更新用户资料失败")
    } finally {
      setSaving(false)
    }
  }

  function openCreate() {
    setCreateForm({ username: "", email: "", password: "", role: "USER" })
    setError("")
    setNotice("")
    setCreateOpen(true)
  }

  async function saveNewUser(event) {
    event.preventDefault()
    setSaving(true)
    setError("")
    setNotice("")
    try {
      await createAdminUser({
        ...createForm,
        username: createForm.username.trim(),
        email: createForm.email.trim(),
      })
      setCreateOpen(false)
      setNotice("用户已创建")
      setPageNumber(0)
      await refreshUsers()
    } catch (createError) {
      setError(createError.message || "创建用户失败")
    } finally {
      setSaving(false)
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
            用户管理<span className="admin-heading-dot text-[#91cc4b]">.</span>
          </h1>
          <p className="admin-subtitle m-[8px_0_0] text-[#8a919d] text-[12px]">
            检索用户资料并管理平台账号权限。
          </p>
        </div>
        <button
          type="button"
          className="admin-add-button p-[11px_16px] [border:0] rounded-[7px] text-[#1b2513] [background:#b9f36a] [font:700_12px_DM_Sans,sans-serif] cursor-pointer"
          onClick={openCreate}
        >
          ＋ 添加用户
        </button>
      </div>

      <section className="admin-stat-grid grid grid-cols-3 gap-3.5 mb-5.75 max-[700px]:gap-1.75">
        <Stat label="平台用户" value={userCount ?? "—"} />
        <Stat label="当前结果" value={usersPage.totalElements} />
        <Stat label="当前页" value={usersPage.number + 1} />
      </section>

      <section className="admin-panel overflow-hidden [border:1px_solid_#e9ebef] rounded-[9px] [background:#fff]">
        <div className="flex items-center justify-between gap-3.5 p-[17px_18px] [border-bottom:1px_solid_#eef0f2] max-[700px]:items-stretch max-[700px]:flex-col">
          <div>
            <h2 className="m-0 text-[#2a303b] [font:700_14px_Manrope,sans-serif]">
              用户目录
            </h2>
            <p className="m-[5px_0_0] text-[#989faa] text-[10px]">
              搜索账号并管理用户角色
            </p>
          </div>
          <div className="flex gap-1.75">
            <select
              className={CONTROL}
              value={searchField}
              onChange={(event) => setSearchField(event.target.value)}
              aria-label="搜索字段"
            >
              <option value="username">用户名</option>
              <option value="email">邮箱</option>
            </select>
            <input
              className={`${CONTROL} w-[min(190px,35vw)]`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="输入关键词"
              aria-label="用户搜索关键词"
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
        <div className="flex gap-1.75 p-[12px_18px] [border-bottom:1px_solid_#eef0f2]">
          {[
            ["USER", "普通用户"],
            ["ADMIN", "管理员"],
          ].map(([value, label]) => (
            <button
              key={value}
              className={role === value ? ACTION : SECONDARY}
              onClick={() => {
                setRole(value)
                setPageNumber(0)
                setLoading(true)
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {error && <Feedback error>{error}</Feedback>}
        {notice && <Feedback>{notice}</Feedback>}
        <div className="admin-table-wrap w-full overflow-auto">
          <table className="admin-table w-full border-collapse:collapse text-left   whitespace-nowrap">
            <thead className="[background:#fafbfc]">
              <tr>
                <th className={TH}>用户</th>
                <th className={TH}>邮箱</th>
                <th className={TH}>角色</th>
                <th className={TH}>注册时间</th>
                <th className={TH}>操作</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <MessageRow>正在读取用户列表…</MessageRow>
              ) : usersPage.items.length ? (
                usersPage.items.map((target) => {
                  const id = target.id ?? target.userId
                  return (
                    <tr key={id}>
                      <td className={TD}>
                        <strong className="text-[#313846] text-[11px]">
                          {target.username || "—"}
                        </strong>
                        <small className="mt-1 text-[#a1a7b0] text-[9px]">
                          ID {id}
                        </small>
                      </td>
                      <td className={TD}>{target.email || "—"}</td>
                      <td className={TD}>
                        {target.role === "ADMIN" ? "管理员" : "普通用户"}
                      </td>
                      <td className={TD}>
                        {target.createdAt
                          ? new Date(target.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className={TD}>
                        <button
                          className={SECONDARY}
                          onClick={() => openEdit(target)}
                        >
                          编辑
                        </button>
                        <button
                          className={DANGER}
                          disabled={deletingId === id}
                          onClick={() => remove(target)}
                        >
                          {deletingId === id ? "删除中…" : "删除"}
                        </button>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <MessageRow>没有找到用户记录</MessageRow>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={usersPage.number}
          totalPages={usersPage.totalPages}
          loading={loading}
          onChange={setPageNumber}
        />
      </section>
      {editing && (
        <EditUserModal
          form={editForm}
          saving={saving}
          error={error}
          onChange={(event) => {
            const { name, value } = event.target
            setEditForm((current) => ({ ...current, [name]: value }))
          }}
          onClose={() => setEditing(null)}
          onSubmit={saveEdit}
        />
      )}
      {createOpen && (
        <CreateUserModal
          form={createForm}
          saving={saving}
          error={error}
          onChange={(event) => {
            const { name, value } = event.target
            setCreateForm((current) => ({ ...current, [name]: value }))
          }}
          onClose={() => setCreateOpen(false)}
          onSubmit={saveNewUser}
        />
      )}
    </>
  )
}

function CreateUserModal({ form, saving, error, onChange, onClose, onSubmit }) {
  return (
    <div
      className="admin-modal-backdrop fixed inset-0 z-10ygriditems:center] overflow-y-autopp-5background:#161a22a6] [backdrop-filter:blur(3px)]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="admin-modal w-[min(480px,100%)] p-6drounded-[10px]d:#fff] [box-shadow:0_25px_80px_#10141d4a]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-user-title"
      >
        <div className="flex [align-items:start] justify-between mb-5">
          <div>
            <p className="admin-eyebrow m-[0_0_5px] text-[#9299a4] text-[10px]">
              USER CREATOR
            </p>
            <h2 id="create-user-title" className="m-0:#242b36] text-[20px]">
              添加用户
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </div>
        <form onSubmit={onSubmit}>
          {error && (
            <p role="alert" className="m-[0_0_14px] text-[#bd4b4b] text-[11px]">
              {error}
            </p>
          )}
          <label className={`${LABEL} mb-3.5`}>
            用户名
            <input
              className={INPUT}
              name="username"
              value={form.username}
              onChange={onChange}
              maxLength={50}
              autoComplete="username"
              required
            />
          </label>
          <label className={`${LABEL} mb-3.5`}>
            邮箱
            <input
              className={INPUT}
              name="email"
              type="email"
              value={form.email}
              onChange={onChange}
              maxLength={100}
              autoComplete="email"
              required
            />
          </label>
          <label className={`${LABEL} mb-3.5`}>
            初始密码（至少 8 位）
            <input
              className={INPUT}
              name="password"
              type="password"
              value={form.password}
              onChange={onChange}
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              required
            />
          </label>
          <label className={LABEL}>
            用户权限
            <select
              className={INPUT}
              name="role"
              value={form.role}
              onChange={onChange}
            >
              <option value="USER">普通用户</option>
              <option value="ADMIN">管理员</option>
            </select>
          </label>
          <div className="flex justify-end gap-2 mt-5">
            <button type="button" className={SECONDARY} onClick={onClose}>
              取消
            </button>
            <button className={ACTION} disabled={saving}>
              {saving ? "创建中…" : "创建用户"}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function EditUserModal({ form, saving, error, onChange, onClose, onSubmit }) {
  return (
    <div
      className="admin-modal-backdrop  fixed inset-0  z-10 grid place-items-center p-5 [background:#161a22a6] [backdrop-filter:blur(3px)]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="admin-modal w-[min(440px,100%)] px-4 py-6 rounded-[10px] [background:#fff] [box-shadow:0_25px_80px_#10141d4a]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-user-title"
      >
        <div className="flex [align-items:start] justify-between mb-5">
          <div>
            <p className="admin-eyebrow m-[0_0_5px] text-[#9299a4] text-[10px]">
              USER EDITOR
            </p>
            <h2 id="edit-user-title" className="m-0 text-[#242b36] text-[20px]">
              编辑用户
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </div>
        <form onSubmit={onSubmit}>
          {error && (
            <p
              role="alert"
              className=" m-[0_0_14px] text-[#bd4b4b] text-[11px]"
            >
              {error}
            </p>
          )}
          <label className={`${LABEL} mb-3.5`}>
            用户名
            <input
              className={INPUT}
              name="username"
              value={form.username}
              onChange={onChange}
              minLength={1}
              maxLength={50}
              required
            />
          </label>
          <label className={LABEL}>
            用户权限
            <select
              className={INPUT}
              name="role"
              value={form.role}
              onChange={onChange}
            >
              <option value="USER">普通用户</option>
              <option value="ADMIN">管理员</option>
            </select>
          </label>
          <div className="flex justify-end gap-2 mt-5">
            <button type="button" className={SECONDARY} onClick={onClose}>
              取消
            </button>
            <button className={ACTION} disabled={saving}>
              {saving ? "保存中…" : "保存"}
            </button>
          </div>
        </form>
      </section>
    </div>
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
        className=" h-32.5 text-center [border-top:1px_solid_#f0f1f3] text-[#9da3ad] text-[11px]"
        colSpan={5}
      >
        {children}
      </td>
    </tr>
  )
}

function Pagination({ page, totalPages, loading, onChange }) {
  return (
    <div className="flex items-center justify-end gap-2 px-4 [border-top:1px_solid_#eef0f2]">
      <span className="text-[#9299a4] text-[10px]">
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
  "[height:60px] [padding:8px_17px] [border-top:1px_solid_#f0f1f3] [color:#626a76] [font-size:11px]"
const CONTROL =
  "[min-height:34px] [padding:7px_9px] [border:1px_solid_#e5e8eb] [border-radius:5px] [outline:none] [color:#515a66] [background:#fff] [font-size:10px]"
const LABEL =
  "[display:flex] [flex-direction:column] [gap:6px] [color:#58616d] [font-size:10px] [font-weight:600]"
const INPUT =
  "[width:100%] [min-height:36px] [padding:8px_10px] [border:1px_solid_#e5e8eb] [border-radius:5px] [outline:none] [color:#303744] [background:#fcfcfd] [font:11px_DM_Sans,_sans-serif]"
const ACTION =
  "[padding:8px_12px] [border:0] [border-radius:5px] [color:#26351a] [background:#b9f36a] [font-size:10px] [font-weight:700] [cursor:pointer]"
const SECONDARY =
  "[padding:7px_10px] [border:1px_solid_#e5e8eb] [border-radius:5px] [color:#66707c] [background:#fff] [font-size:10px] [cursor:pointer] disabled:[opacity:.5] disabled:[cursor:default]"
const DANGER =
  "[padding:6px_9px] [border:1px_solid_#f0dddd] [border-radius:4px] [color:#b64f4f] [background:#fff] [font-size:10px] [cursor:pointer] disabled:[opacity:.55]"

export default UserManagementPage
