import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import BadgeEarnedModal from "../../components/BadgeEarnedModal";
import api from "../../lib/api";
import { useAuthStore } from "../../store/useAuthStore";

type TutorialLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
type ProgressStatus = "IN_PROGRESS" | "COMPLETED";

type ProgressEntry = {
  id: string;
  tutorialId: string;
  status: ProgressStatus;
  startedAt: string;
  completedAt: string | null;
  tutorial: {
    id: string;
    title: string;
    description: string;
    level: TutorialLevel;
    thumbnail: string | null;
    youtubeUrl: string;
    duration: string | null;
  };
};

const LEVEL_LABELS: Record<TutorialLevel, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

const LEVEL_COLORS: Record<TutorialLevel, string> = {
  BEGINNER: "bg-emerald-500/20 text-emerald-300",
  INTERMEDIATE: "bg-amber-500/20 text-amber-300",
  ADVANCED: "bg-rose-500/20 text-rose-300",
};

function getYouTubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname.startsWith("/embed/")) return u.pathname.split("/embed/")[1] ?? null;
      return u.searchParams.get("v");
    }
    if (u.hostname === "youtu.be") return u.pathname.slice(1) || null;
  } catch {
    return null;
  }
  return null;
}

export default function UserProfile() {
  const user = useAuthStore((s) => s.user);
  const [progress, setProgress] = useState<ProgressEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ProgressStatus>("IN_PROGRESS");
  const [toggling, setToggling] = useState<string | null>(null);
  const [earnedBadges, setEarnedBadges] = useState<{ key: string; name: string; description: string; threshold: number }[]>([]);

  type BadgeRecord = {
    key: string;
    name: string;
    description: string;
    threshold: number;
    earned: boolean;
    awardedAt: string | null;
  };
  const [allBadges, setAllBadges] = useState<BadgeRecord[]>([]);

  useEffect(() => {
    api
      .get<ProgressEntry[]>("/api/progress")
      .then((res) => setProgress(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    api
      .get<BadgeRecord[]>("/api/badges")
      .then((res) => setAllBadges(res.data))
      .catch(() => {});
  }, []);

  const inProgress = progress.filter((p) => p.status === "IN_PROGRESS");
  const completed = progress.filter((p) => p.status === "COMPLETED");
  const shown = activeTab === "IN_PROGRESS" ? inProgress : completed;

  async function toggleStatus(entry: ProgressEntry) {
    const next: ProgressStatus =
      entry.status === "IN_PROGRESS" ? "COMPLETED" : "IN_PROGRESS";
    setToggling(entry.tutorialId);
    try {
      const res = await api.put<{ progress: unknown; newBadges: { key: string; name: string; description: string; threshold: number }[] }>(
        `/api/progress/${entry.tutorialId}`,
        { status: next },
      );
      setProgress((prev) =>
        prev.map((p) =>
          p.tutorialId === entry.tutorialId
            ? { ...p, status: next, completedAt: next === "COMPLETED" ? new Date().toISOString() : null }
            : p,
        ),
      );
      if (res.data.newBadges.length > 0) {
        setEarnedBadges(res.data.newBadges);
        // refresh badge list so newly earned ones light up
        api.get<BadgeRecord[]>("/api/badges").then((r) => setAllBadges(r.data)).catch(() => {});
      }
    } catch {
      // silent
    } finally {
      setToggling(null);
    }
  }

  return (
    <>
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-10">
      {/* Header */}
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold text-slate-100">My Profile</h1>
        <p className="text-slate-400">{user?.email}</p>
      </header>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {[
          { label: "In Progress", value: inProgress.length, color: "text-amber-400" },
          { label: "Completed", value: completed.length, color: "text-brand-500" },
          { label: "Total Started", value: progress.length, color: "text-slate-300" },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-center"
          >
            <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
            <p className="mt-1 text-xs text-slate-400">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Badges */}
      {allBadges.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-100">Badges</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {allBadges.map((badge) => (
              <div
                key={badge.key}
                className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition ${
                  badge.earned
                    ? "border-white/10 bg-white/5"
                    : "border-white/5 bg-white/[0.02] opacity-40"
                }`}
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-full ${
                    badge.earned ? "bg-brand-500" : "bg-slate-700"
                  }`}
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6 text-slate-900">
                    <path d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
                  </svg>
                </div>
                <p className="text-xs font-semibold text-slate-200">{badge.name}</p>
                <p className="text-xs text-slate-500">{badge.description}</p>
                {badge.earned && badge.awardedAt && (
                  <p className="text-xs text-brand-500">
                    {new Date(badge.awardedAt).toLocaleDateString()}
                  </p>
                )}
                {!badge.earned && (
                  <p className="text-xs text-slate-600">{badge.threshold} tutorials</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2">
        {(["IN_PROGRESS", "COMPLETED"] as ProgressStatus[]).map((tab) => {
          const count = tab === "IN_PROGRESS" ? inProgress.length : completed.length;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition ${
                activeTab === tab
                  ? "bg-brand-500 text-slate-900"
                  : "border border-white/10 text-slate-300 hover:bg-white/10"
              }`}
            >
              {tab === "IN_PROGRESS" ? "In Progress" : "Completed"}
              <span
                className={`rounded-full px-1.5 py-0.5 text-xs ${
                  activeTab === tab
                    ? "bg-slate-900/30 text-slate-900"
                    : "bg-white/10 text-slate-400"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tutorial list */}
      {loading ? (
        <p className="text-slate-400">Loading progress…</p>
      ) : shown.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-white/5 px-8 py-16 text-center">
          <p className="text-slate-400">
            {activeTab === "IN_PROGRESS"
              ? "No tutorials in progress. Start watching one!"
              : "No completed tutorials yet. Keep learning!"}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {shown.map((entry) => {
            const t = entry.tutorial;
            const videoId = getYouTubeId(t.youtubeUrl);
            const thumb =
              t.thumbnail ??
              (videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : null);

            return (
              <div
                key={entry.id}
                className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 transition hover:bg-white/[0.07]"
              >
                {/* Thumbnail + Info → links to detail page */}
                <Link
                  to={`/tutorials/${t.id}`}
                  className="flex min-w-0 flex-1 items-center gap-4"
                >
                  <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-brand-800/60">
                    {thumb ? (
                      <img src={thumb} alt={t.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 translate-x-0.5 text-brand-500/50">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="truncate font-semibold text-slate-100">{t.title}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${LEVEL_COLORS[t.level]}`}>
                        {LEVEL_LABELS[t.level]}
                      </span>
                      {t.duration && (
                        <span className="text-xs text-slate-500">{t.duration}</span>
                      )}
                      {entry.status === "COMPLETED" && entry.completedAt && (
                        <span className="text-xs text-slate-500">
                          Completed {new Date(entry.completedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>

                {/* Toggle button */}
                <button
                  type="button"
                  onClick={() => toggleStatus(entry)}
                  disabled={toggling === entry.tutorialId}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                    entry.status === "IN_PROGRESS"
                      ? "border border-brand-500/40 text-brand-500 hover:bg-brand-500/10"
                      : "border border-white/10 text-slate-400 hover:bg-white/10"
                  }`}
                >
                  {toggling === entry.tutorialId
                    ? "…"
                    : entry.status === "IN_PROGRESS"
                      ? "Mark Complete"
                      : "Mark In Progress"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>

    <BadgeEarnedModal badges={earnedBadges} onClose={() => setEarnedBadges([])} />
    </>
  );
}
