import { useCallback, useEffect, useState } from "react"
import { Link, Navigate, useNavigate } from "react-router-dom"
import {
  getAdminRecommendations,
  getAdminUserAnime,
  getGenres,
  getUserCount,
} from "../../api/admin.js"
import { getCurrentUser, isAuthenticated, logout } from "../../api/auth.js"
import AdminSidebar from "./AdminSidebar.jsx"
import AnimeManagementPage from "./AnimeManagementPage.jsx"
import GenreManagementPage from "./GenreManagementPage.jsx"
import RecommendationManagementPage from "./RecommendationManagementPage.jsx"
import UserAnimeManagementPage from "./UserAnimeManagementPage.jsx"
import UserManagementPage from "./UserManagementPage.jsx"

function AdminPage() {
  const user = getCurrentUser()
  const navigate = useNavigate()
  const isAdmin = user?.role === "ADMIN"
  const [section, setSection] = useState("anime")
  const [counts, setCounts] = useState({
    anime: null,
    users: null,
    userAnime: null,
    recommendations: null,
    genres: null,
  })
  const [sidebarError, setSidebarError] = useState("")

  const onAnimeCountChange = useCallback((count) => {
    setCounts((current) => ({ ...current, anime: count }))
  }, [])
  const onUserCountChange = useCallback((count) => {
    setCounts((current) => ({ ...current, users: count }))
  }, [])
  const onUserAnimeCountChange = useCallback((count) => {
    setCounts((current) => ({ ...current, userAnime: count }))
  }, [])
  const onRecommendationCountChange = useCallback((count) => {
    setCounts((current) => ({ ...current, recommendations: count }))
  }, [])
  const onGenreCountChange = useCallback((count) => {
    setCounts((current) => ({ ...current, genres: count }))
  }, [])

  useEffect(() => {
    if (!isAdmin) return undefined
    let active = true
    getUserCount()
      .then((count) => {
        if (active) onUserCountChange(count)
      })
      .catch((loadError) => {
        if (active) setSidebarError(loadError.message || "读取用户总数失败")
      })
    getGenres()
      .then((genres) => {
        if (active) onGenreCountChange(genres.length)
      })
      .catch((loadError) => {
        if (active) setSidebarError(loadError.message || "读取类型列表失败")
      })
    getAdminUserAnime(0, 1)
      .then((result) => {
        if (active) onUserAnimeCountChange(result.totalElements)
      })
      .catch((loadError) => {
        if (active)
          setSidebarError(loadError.message || "读取用户动漫记录总数失败")
      })
    getAdminRecommendations(0, 1)
      .then((result) => {
        if (active) onRecommendationCountChange(result.totalElements)
      })
      .catch((loadError) => {
        if (active)
          setSidebarError(loadError.message || "读取动漫推荐记录总数失败")
      })
    return () => {
      active = false
    }
  }, [
    isAdmin,
    onGenreCountChange,
    onRecommendationCountChange,
    onUserAnimeCountChange,
    onUserCountChange,
  ])

  if (!isAuthenticated()) return <Navigate to="/login" replace />
  if (!isAdmin) {
    return (
      <main className="admin-denied min-h-screen grid place-items-center p-5 [background:#f5f6f8] font-[DM_Sans,sans-serif]">
        <div className="admin-denied-card max-w-105 p-10 [border:1px_solid_#e9ebef] rounded-xl [background:#fff] text-center [box-shadow:0_12px_40px_#202a3810]">
          <span className="admin-denied-icon grid w-12 h-12 place-items-center m-[0_auto_20px] rounded-[14px] text-[#758d55] [background:#eff6e7] text-[24px]">
            ↗
          </span>
          <p className="admin-eyebrow m-[0_0_11px] text-[#9299a4] [font:500_10px_DM_Mono,monospace] tracking-[1.55px]">
            ACCESS RESTRICTED
          </p>
          <h1 className="m-[0_0_10px] text-[#222936] [font:700_22px_Manrope,sans-serif]">
            此区域仅限管理员访问
          </h1>
          <p className="m-[0_0_22px] text-[#828a96] text-[12px] leading-[1.8]">
            当前账号没有管理权限。如需开通，请联系系统管理员。
          </p>
          <Link
            to="/app/library"
            className="admin-primary-link inline-block p-[10px_15px] rounded-md text-[#26351a] [background:#b9f36a] text-[12px] font-bold [text-decoration:none]"
          >
            返回 AniTrack
          </Link>
        </div>
      </main>
    )
  }

  async function signOut() {
    await logout()
    navigate("/login", { replace: true })
  }

  const title =
    section === "anime"
      ? "动漫管理"
      : section === "users"
        ? "用户管理"
        : section === "userAnime"
          ? "用户动漫"
          : section === "recommendations"
            ? "动漫推荐"
            : "类型管理"
  const initials = (user?.username || "A").slice(0, 1).toUpperCase()

  return (
    <div className="admin-shell min-h-screen flex [background:#f5f6f8] text-[#1c2330] font-[DM_Sans,Nunito,sans-serif]">
      <AdminSidebar
        section={section}
        onNavigate={setSection}
        counts={counts}
        onLogout={signOut}
      />
      <main className="admin-main w-[calc(100%-246px)] min-h-screen ml-61.5 max-[1050px]:w-[calc(100%-208px)] max-[1050px]:ml-52 max-[700px]:w-[calc(100%-58px)] max-[700px]:ml-0">
        <header className=" admin-topbar h-18 flex items-center justify-between p-[0_5.2%] [border-bottom:1px_solid_#e9ebef] [background:#fff] max-[700px]:h-14.5 max-[700px]:p-[0_15px]">
          <div className="admin-breadcrumb flex items-center gap-2.5 text-[#9399a4] text-[12px]">
            <span>工作台</span>
            <span>/</span>
            <strong className="text-[#323947] font-semibold">{title}</strong>
          </div>
          <div className="admin-profile flex items-center gap-2.5 max-[700px]:gap-1.75">
            <div className="admin-avatar w-8.75 h-8.75 grid place-items-center rounded-[50%] text-[#202618] [background:#d6f4ae] font-bold">
              {initials}
            </div>
            <div className="max-[700px]:hidden">
              <strong className="block text-[#29303c] text-[12px]">
                {user?.username}
              </strong>
              <span className="block mt-0.5 text-[#9aa0aa] text-[10px]">
                系统管理员
              </span>
            </div>
            <span className="admin-role-pill block p-[5px_7px] [border:1px_solid_#e0e7d4] rounded-sm text-[#5f813a] [background:#f8fbed] [font:10px_DM_Mono,monospace] max-[700px]:hidden">
              ADMIN
            </span>
          </div>
        </header>

        <div className="admin-content max-w-360 p-[43px_5.2%_24px] m-[0_auto] max-[1050px]:pr-[3.5%] max-[1050px]:pl-[3.5%] max-[700px]:p-[28px_13px_18px]">
          {sidebarError && (
            <p role="alert" className="m-[0_0_14px] text-[#bd4b4b] text-[11px]">
              {sidebarError}
            </p>
          )}
          {section === "anime" && (
            <AnimeManagementPage onCountChange={onAnimeCountChange} />
          )}
          {section === "users" && (
            <UserManagementPage onCountChange={onUserCountChange} />
          )}
          {section === "userAnime" && (
            <UserAnimeManagementPage onCountChange={onUserAnimeCountChange} />
          )}
          {section === "recommendations" && (
            <RecommendationManagementPage
              onCountChange={onRecommendationCountChange}
            />
          )}
          {section === "genres" && (
            <GenreManagementPage onCountChange={onGenreCountChange} />
          )}
          <footer className="admin-footer flex justify-between gap-3 p-[17px_2px] text-[#9aa0aa] text-[10px]">
            <span>AniTrack 管理控制台</span>
            <span className="max-[700px]:hidden">
              仅授权管理员可访问管理功能
            </span>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default AdminPage
