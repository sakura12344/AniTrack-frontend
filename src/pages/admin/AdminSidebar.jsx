import { Link } from "react-router-dom"

const NAV_ITEMS = [
  ["anime", "▦", "动漫管理"],
  ["users", "◉", "用户管理"],
  ["userAnime", "▤", "用户动漫"],
  ["recommendations", "✦", "动漫推荐"],
  ["genres", "◇", "类型管理"],
]

function AdminSidebar({ section, onNavigate, counts, onLogout }) {
  return (
    <aside className="admin-sidebar fixed inset-[0_auto_0_0] z-[5246px] w-61.5 max-[1050px]:w-52 max-[700px]:static max-[700px]:w-14.5 max-[700px]:flex-[0_0_58px] max-[700px]:p-[18px_7px] flex flex-col p-[30px_18px_18px] [background:#171a23] text-[#f3f4f7]">
      <Link
        to="/"
        className="admin-brand flex items-center gap-2 px-4 text-white [font:800_20px_Manrope,sans-serif] [letter-spacing:-.7px] [text-decoration:none] max-[700px]:justify-center max-[700px]:p-0"
      >
        <span className="admin-brand-mark w-8.5 h-8.5 grid place-items-center rounded-[11px] [background:#b9f36a] text-[#202618] text-[20px]">
          A
        </span>
        <span className="max-[700px]:hidden">
          AniTrack
          <span className="admin-brand-sub block mt-0.5 text-[#777e8c]  [font:500_9px_DM_Mono,monospace] tracking-[1.5px]">
            CONTROL ROOM
          </span>
        </span>
      </Link>
      <div className="admin-nav-caption m-[52px_10px_12px] text-[#6e7380] [font:500_10px_DM_Mono,monospace] tracking-[1.5px] uppercase max-[700px]:hidden">
        工作台
      </div>
      {NAV_ITEMS.map(([key, icon, label]) => (
        <button
          key={key}
          className={`admin-nav-item ${section === key ? "active  text-[#f3ffd9]! [background:#2b3426]! [box-shadow:inset_3px_0_#b9f36a]" : ""} w-full flex items-center gap-3 p-[12px_13px] mb-1 [border:0] rounded-[9px] text-[#a6aab4] [background:transparent] text-left [font:600_13px_DM_Sans,sans-serif] cursor-pointer [transition:.18s_ease] hover:text-white hover:[background:#232733] max-[700px]:justify-center max-[700px]:gap-0 max-[700px]:p-[12px_5px] max-[700px]:[font-size:0]`}
          onClick={() => onNavigate(key)}
          aria-current={section === key ? "page" : undefined}
        >
          <span className="admin-nav-icon w-5 flex-[0_0_20px] text-[18px] text-center max-[700px]:text-[18px]">
            {icon}
          </span>
          <span>{label}</span>
          <span className="admin-nav-count ml-auto text-[#77808d] [font:11px_DM_Mono,monospace] max-[700px]:hidden">
            {counts[key] ?? "—"}
          </span>
        </button>
      ))}
      <div className="admin-sidebar-bottom mt-auto">
        <div className="admin-sidebar-note flex  items-center gap-2 p-[13px_10px] [border-top:1px_solid_#2a2e37] text-[#858b96] text-[11px] max-[700px]:hidden">
          <span className="admin-status-dot w-1.75 h-1.75 rounded-[50%] [background:#a8e65f] [box-shadow:0_0_9px_#a8e65f90]" />
          管理系统已连接
        </div>
        <button
          className="admin-logout w-full p-3 [border:1px_solid_#303540] rounded-lg text-[#c1c5ce] [background:transparent] text-left [font:600_12px_DM_Sans,sans-serif] cursor-pointer hover:border-[#707785] hover:text-white max-[700px]:hidden"
          onClick={onLogout}
        >
          <span className="pr-2.25">↪</span>退出管理端
        </button>
      </div>
    </aside>
  )
}

export default AdminSidebar