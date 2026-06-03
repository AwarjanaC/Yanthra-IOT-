/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../lib/api";
import { useNotificationStore } from "../../store/useNotificationStore";

// ─── Types ────────────────────────────────────────────────────────────────────

type NotificationType = "NEW_TUTORIAL" | "NEW_BLOG" | "COMMENT_REPLY" | "REQUEST_STATUS" | "ANNOUNCEMENT";

type Notification = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  link: string | null;
  createdAt: string;
};

type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// ─── Icons ────────────────────────────────────────────────────────────────────

const TYPE_CONFIG: Record<NotificationType, { bg: string; icon: React.ReactNode }> = {
  NEW_TUTORIAL: {
    bg: "bg-brand-500/20",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5 text-brand-400">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
      </svg>
    ),
  },
  NEW_BLOG: {
    bg: "bg-blue-500/20",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5 text-blue-400">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 01-2.25 2.25M16.5 7.5V18a2.25 2.25 0 002.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 002.25 2.25h13.5M6 7.5h3v3H6v-3z" />
      </svg>
    ),
  },
  COMMENT_REPLY: {
    bg: "bg-emerald-500/20",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5 text-emerald-400">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
      </svg>
    ),
  },
  REQUEST_STATUS: {
    bg: "bg-amber-500/20",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5 text-amber-400">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
      </svg>
    ),
  },
  ANNOUNCEMENT: {
    bg: "bg-violet-500/20",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5 text-violet-400">
        <path strokeLinecap="round" strokeLinejoin="round" d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 110-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783.247.55.06 1.21-.463 1.511l-.657.38c-.551.318-1.26.117-1.527-.461a20.845 20.845 0 01-1.44-4.282m3.102.069a18.03 18.03 0 01-.59-4.59c0-1.586.205-3.124.59-4.59m0 9.18a23.848 23.848 0 018.835 2.535M10.34 6.66a23.847 23.847 0 008.835-2.535m0 0A23.74 23.74 0 0018.795 3m.38 1.125a23.91 23.91 0 011.014 5.395m-1.014 8.855c-.118.38-.245.754-.38 1.125m.38-1.125a23.91 23.91 0 001.014-5.395m0-3.46c.495.413.811 1.035.811 1.73 0 .695-.316 1.317-.811 1.73m0-3.46a24.347 24.347 0 010 3.46" />
      </svg>
    ),
  },
};

// ─── Pagination ───────────────────────────────────────────────────────────────

function Pagination({ page, totalPages, total, limit, onChange }: {
  page: number; totalPages: number; total: number; limit: number;
  onChange: (p: number) => void;
}) {
  if (totalPages <= 1 && total === 0) return null;
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const range: (number | "...")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) range.push(i);
  } else {
    range.push(1);
    if (page > 3) range.push("...");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) range.push(i);
    if (page < totalPages - 2) range.push("...");
    range.push(totalPages);
  }
  return (
    <div className="flex flex-col items-center gap-3 pt-4">
      <p className="text-xs text-slate-500">Showing {from}–{to} of {total}</p>
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => onChange(page - 1)} disabled={page === 1}
            className="rounded-xl border border-white/10 px-3 py-1.5 text-sm text-slate-400 transition hover:bg-white/10 disabled:opacity-30">←</button>
          {range.map((p, i) =>
            p === "..." ? <span key={`e${i}`} className="px-2 text-slate-500">…</span> : (
              <button key={p} type="button" onClick={() => onChange(p as number)}
                className={`min-w-[2rem] rounded-xl px-3 py-1.5 text-sm font-semibold transition ${
                  p === page ? "bg-brand-500 text-slate-900" : "border border-white/10 text-slate-300 hover:bg-white/10"
                }`}>{p}</button>
            )
          )}
          <button type="button" onClick={() => onChange(page + 1)} disabled={page === totalPages}
            className="rounded-xl border border-white/10 px-3 py-1.5 text-sm text-slate-400 transition hover:bg-white/10 disabled:opacity-30">→</button>
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function UserNotifications() {
  const navigate = useNavigate();
  const fetchUnreadCount = useNotificationStore((s) => s.fetchUnreadCount);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get<PaginatedResponse<Notification>>(`/api/notifications?page=${page}&limit=20`)
      .then((res) => {
        setNotifications(res.data.data);
        setTotal(res.data.total);
        setTotalPages(res.data.totalPages);
      })
      .catch(() => setError("Failed to load notifications."))
      .finally(() => setLoading(false));
  }, [page]);

  async function handleMarkRead(id: string) {
    const n = notifications.find((n) => n.id === id);
    if (!n || n.read) return;
    try {
      await api.patch(`/api/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
      fetchUnreadCount();
    } catch {}
  }

  async function handleMarkAllRead() {
    setMarkingAll(true);
    try {
      await api.patch("/api/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      fetchUnreadCount();
    } catch {
      setError("Failed to mark notifications as read.");
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleDelete(id: string) {
    const wasUnread = notifications.find((n) => n.id === id)?.read === false;
    try {
      await api.delete(`/api/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setTotal((t) => t - 1);
      if (wasUnread) fetchUnreadCount();
    } catch {
      setError("Failed to delete notification.");
    }
  }

  function handleClick(n: Notification) {
    handleMarkRead(n.id);
    if (n.link) navigate(n.link);
  }

  const hasUnread = notifications.some((n) => !n.read);

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <header className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold text-slate-100">Notifications</h1>
          <p className="text-slate-400">Stay updated on activity across Yanthra.</p>
        </div>
        {hasUnread && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={markingAll}
            className="shrink-0 rounded-2xl border border-white/10 px-4 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/10 disabled:opacity-50"
          >
            {markingAll ? "Marking…" : "Mark all as read"}
          </button>
        )}
      </header>

      {error && (
        <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>
      )}

      {loading ? (
        <p className="text-slate-400">Loading notifications…</p>
      ) : notifications.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-white/5 px-8 py-16 text-center">
          <p className="text-slate-400">You're all caught up. No notifications yet.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            {notifications.map((n) => {
              const cfg = TYPE_CONFIG[n.type];
              return (
                <div
                  key={n.id}
                  onClick={() => handleClick(n)}
                  className={`group flex cursor-pointer items-start gap-4 rounded-2xl border px-4 py-4 transition ${
                    n.read
                      ? "border-white/10 bg-white/5 hover:bg-white/10"
                      : "border-brand-500/20 bg-brand-500/5 hover:bg-brand-500/10"
                  }`}
                >
                  {/* Icon */}
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${cfg.bg}`}>
                    {cfg.icon}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <p className={`text-sm font-semibold ${n.read ? "text-slate-200" : "text-slate-100"}`}>
                        {n.title}
                      </p>
                      {!n.read && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                      )}
                    </div>
                    <p className="text-sm text-slate-400">{n.message}</p>
                    <p className="text-xs text-slate-600">{timeAgo(n.createdAt)}</p>
                  </div>

                  {/* Delete */}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleDelete(n.id); }}
                    className="shrink-0 rounded-xl p-1.5 text-slate-600 opacity-0 transition hover:bg-rose-500/10 hover:text-rose-400 group-hover:opacity-100"
                    aria-label="Delete notification"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-4 w-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              );
            })}
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            limit={20}
            onChange={setPage}
          />
        </>
      )}
    </section>
  );
}
