import { useMemo, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import SettingsModal from "./SettingsModal";
import { useAuthStore } from "../store/useAuthStore";
import { useNotificationStore } from "../store/useNotificationStore";

type NavItem = { label: string; to: string };

const COMMON_NAV: NavItem[] = [
  { label: "Tutorials", to: "/tutorials" },
  { label: "Blogs", to: "/blogs" },
  { label: "Marketplace", to: "/marketplace" },
];

const GUEST_NAV: NavItem[] = [
  { label: "Login", to: "/login" },
  { label: "Register", to: "/register" },
];

const USER_NAV: NavItem[] = [
  { label: "Profile", to: "/user/profile" },
  { label: "Community", to: "/user/communities" },
  { label: "Notifications", to: "/user/notifications" },
];

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", to: "/admin/dashboard" },
  { label: "Community", to: "/admin/communities" },
  { label: "Notifications", to: "/admin/notifications" },
];

function NavItemLink({
  item,
  onClick,
  badge,
}: {
  item: NavItem;
  onClick?: () => void;
  badge?: number;
}) {
  return (
    <NavLink
      to={item.to}
      onClick={onClick}
      className={({ isActive }) =>
        [
          "relative rounded-full px-4 py-2 text-sm font-semibold transition",
          isActive
            ? "bg-teal-500 text-slate-900"
            : "text-slate-100/80 hover:bg-white/10",
        ].join(" ")
      }
    >
      {item.label}
      {badge !== undefined && badge > 0 && (
        <span className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </NavLink>
  );
}

export default function Navbar() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const unreadCount = useNotificationStore((s) => s.unreadCount);

  const portalLabel = user
    ? user.role === "ADMIN"
      ? "Admin Portal"
      : "User Portal"
    : "Guest Portal";

  const items = useMemo(() => {
    if (!user) return [{ label: "Home", to: "/" }, ...COMMON_NAV, ...GUEST_NAV];
    if (user.role === "ADMIN") return [...COMMON_NAV, ...ADMIN_NAV];
    return [...COMMON_NAV, ...USER_NAV];
  }, [user]);

  async function handleLogout() {
    setDrawerOpen(false);
    await logout();
    navigate("/login");
  }

  function badgeFor(item: NavItem) {
    return item.to.includes("notifications") ? unreadCount : undefined;
  }

  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-white/10 bg-[#0a0e1a]/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-slate-100 md:hidden"
            aria-label="Open navigation"
            onClick={() => setDrawerOpen(true)}
          >
            <span className="sr-only">Open menu</span>
            <div className="space-y-1.5">
              <span className="block h-0.5 w-5 rounded bg-slate-100"></span>
              <span className="block h-0.5 w-5 rounded bg-slate-100"></span>
              <span className="block h-0.5 w-5 rounded bg-slate-100"></span>
            </div>
          </button>
          <NavLink to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-500/40 bg-teal-500/10">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-4 w-4 text-teal-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 002.25-2.25V6.75a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 6.75v10.5a2.25 2.25 0 002.25 2.25zm.75-12h9v9h-9v-9z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-bold text-white leading-none">Yanthra</p>
              <p className="text-[10px] text-slate-400 leading-none mt-0.5">{portalLabel}</p>
            </div>
          </NavLink>
        </div>

        <nav className="hidden items-center gap-2 md:flex">
          {items.map((item) => (
            <NavItemLink key={item.to} item={item} badge={badgeFor(item)} />
          ))}
          {user && (
            <>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Account settings"
                className="rounded-full p-2 text-slate-100/80 transition hover:bg-white/10"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 010-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full px-4 py-2 text-sm font-semibold text-slate-100/80 transition hover:bg-white/10"
              >
                Logout
              </button>
            </>
          )}
        </nav>
      </div>

      {/* Mobile overlay */}
      <div
        className={`fixed inset-0 z-40 bg-slate-950/70 transition-opacity md:hidden ${
          drawerOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={() => setDrawerOpen(false)}
        aria-hidden={!drawerOpen}
      />

      {/* Mobile drawer */}
      <aside
        className={`fixed left-0 top-0 z-50 h-full w-72 bg-[#0a0e1a] border-r border-white/10 shadow-xl transition-transform md:hidden ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-hidden={!drawerOpen}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-sm font-bold text-white">Yanthra</p>
            <p className="text-xs text-slate-400">{portalLabel}</p>
          </div>
          <button
            type="button"
            className="rounded-full border border-white/10 px-3 py-1 text-sm font-semibold text-slate-100"
            onClick={() => setDrawerOpen(false)}
          >
            Close
          </button>
        </div>
        <nav className="flex flex-col gap-2 px-5 py-4">
          {items.map((item) => (
            <NavItemLink
              key={item.to}
              item={item}
              onClick={() => setDrawerOpen(false)}
              badge={badgeFor(item)}
            />
          ))}
          {user && (
            <>
              <button
                type="button"
                onClick={() => { setDrawerOpen(false); setSettingsOpen(true); }}
                className="flex items-center gap-2 rounded-full px-4 py-2 text-left text-sm font-semibold text-slate-100/80 transition hover:bg-white/10"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-4 w-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 010-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Settings
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full px-4 py-2 text-left text-sm font-semibold text-slate-100/80 transition hover:bg-white/10"
              >
                Logout
              </button>
            </>
          )}
        </nav>
      </aside>

      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </header>
  );
}