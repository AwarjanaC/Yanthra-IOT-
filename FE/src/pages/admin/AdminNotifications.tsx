/* eslint-disable react-hooks/set-state-in-effect */
import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../lib/api";
import { useNotificationStore } from "../../store/useNotificationStore";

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

const TYPE_LABEL: Record<NotificationType, string> = {
  NEW_TUTORIAL: "Tutorial",
  NEW_BLOG: "Blog",
  COMMENT_REPLY: "Reply",
  REQUEST_STATUS: "Request",
  ANNOUNCEMENT: "Announcement",
};

const TYPE_COLOR: Record<NotificationType, string> = {
  NEW_TUTORIAL: "bg-brand-500/20 text-brand-300",
  NEW_BLOG: "bg-blue-500/20 text-blue-300",
  COMMENT_REPLY: "bg-emerald-500/20 text-emerald-300",
  REQUEST_STATUS: "bg-amber-500/20 text-amber-300",
  ANNOUNCEMENT: "bg-violet-500/20 text-violet-300",
};

// ─── Announcement Form ────────────────────────────────────────────────────────

function AnnouncementForm() {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSend(e: { preventDefault(): void }) {
    e.preventDefault();
    setError(null);
    setSending(true);
    try {
      const res = await api.post<{ sent: number }>("/api/notifications/announce", {
        title,
        message,
        link: link.trim() || null,
      });
      setSuccess(`Announcement sent to ${res.data.sent} user${res.data.sent !== 1 ? "s" : ""}.`);
      setTitle("");
      setMessage("");
      setLink("");
      setTimeout(() => setSuccess(null), 5000);
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? (err.response?.data?.error ?? "Failed to send announcement.")
          : "Failed to send announcement."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
      <h2 className="mb-4 text-lg font-semibold text-slate-100">Send Announcement</h2>
      <form className="space-y-4" onSubmit={handleSend}>
        {error && <p className="text-sm text-rose-300">{error}</p>}
        {success && (
          <p className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-300">
            {success}
          </p>
        )}

        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-200">
            Title <span className="text-rose-400">*</span>
          </label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement title…"
            className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-200">
            Message <span className="text-rose-400">*</span>
          </label>
          <textarea
            required
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your announcement…"
            className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-200">Link (optional)</label>
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://… or /tutorials"
            className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <button
          type="submit"
          disabled={sending}
          className="rounded-2xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110 disabled:opacity-60"
        >
          {sending ? "Sending…" : "Send to All Users"}
        </button>
      </form>
    </div>
  );
}

// ─── Admin Inbox ──────────────────────────────────────────────────────────────

function AdminInbox() {
  const navigate = useNavigate();
  const fetchUnreadCount = useNotificationStore((s) => s.fetchUnreadCount);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get<PaginatedResponse<Notification>>(`/api/notifications?page=${page}&limit=20`)
      .then((res) => {
        setNotifications(res.data.data);
        setTotal(res.data.total);
        setTotalPages(res.data.totalPages);
      })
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

  async function handleDelete(id: string) {
    const wasUnread = notifications.find((n) => n.id === id)?.read === false;
    try {
      await api.delete(`/api/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setTotal((t) => t - 1);
      if (wasUnread) fetchUnreadCount();
    } catch {}
  }

  function handleClick(n: Notification) {
    handleMarkRead(n.id);
    if (n.link) navigate(n.link);
  }

  if (loading) return <p className="text-slate-400">Loading…</p>;
  if (notifications.length === 0) return (
    <p className="text-sm text-slate-500">No notifications in your inbox.</p>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2">
        {notifications.map((n) => (
          <div
            key={n.id}
            onClick={() => handleClick(n)}
            className={`group flex cursor-pointer items-start gap-4 rounded-2xl border px-4 py-3 transition ${
              n.read
                ? "border-white/10 bg-white/5 hover:bg-white/10"
                : "border-brand-500/20 bg-brand-500/5 hover:bg-brand-500/10"
            }`}
          >
            <div className="flex-1 min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${TYPE_COLOR[n.type]}`}>
                  {TYPE_LABEL[n.type]}
                </span>
                <p className={`text-sm font-semibold ${n.read ? "text-slate-300" : "text-slate-100"}`}>
                  {n.title}
                </p>
                {!n.read && <span className="h-2 w-2 rounded-full bg-brand-500" />}
              </div>
              <p className="text-sm text-slate-400">{n.message}</p>
              <p className="text-xs text-slate-600">{timeAgo(n.createdAt)}</p>
            </div>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleDelete(n.id); }}
              className="shrink-0 rounded-xl p-1.5 text-slate-600 opacity-0 transition hover:bg-rose-500/10 hover:text-rose-400 group-hover:opacity-100"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-4 w-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1 pt-2">
          <button type="button" onClick={() => setPage((p) => p - 1)} disabled={page === 1}
            className="rounded-xl border border-white/10 px-3 py-1.5 text-sm text-slate-400 transition hover:bg-white/10 disabled:opacity-30">←</button>
          <span className="px-3 text-sm text-slate-400">{page} / {totalPages}</span>
          <button type="button" onClick={() => setPage((p) => p + 1)} disabled={page === totalPages}
            className="rounded-xl border border-white/10 px-3 py-1.5 text-sm text-slate-400 transition hover:bg-white/10 disabled:opacity-30">→</button>
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminNotifications() {
  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold text-slate-100">Notifications</h1>
        <p className="text-slate-400">Send announcements and view your inbox.</p>
      </div>

      <AnnouncementForm />

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-200">Your Inbox</h2>
        <AdminInbox />
      </div>
    </section>
  );
}
