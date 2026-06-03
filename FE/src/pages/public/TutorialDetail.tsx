import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import BadgeEarnedModal from "../../components/BadgeEarnedModal";
import api from "../../lib/api";
import { useAuthStore } from "../../store/useAuthStore";

type TutorialLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
type ProgressStatus = "IN_PROGRESS" | "COMPLETED";

type Resource = { name: string; url: string; mimeType: string; size: number };

type Tutorial = {
  id: string;
  title: string;
  description: string;
  level: TutorialLevel;
  youtubeUrl: string;
  thumbnail: string | null;
  resources: Resource[];
  duration: string | null;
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

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function TutorialDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "ADMIN";
  const isAuthenticated = user !== null;
  const canTrack = isAuthenticated && !isAdmin;

  const [tutorial, setTutorial] = useState<Tutorial | null>(null);
  const [loadingTutorial, setLoadingTutorial] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [progressStatus, setProgressStatus] = useState<ProgressStatus | null>(null);
  const [toggling, setToggling] = useState(false);
  const [earnedBadges, setEarnedBadges] = useState<{ key: string; name: string; description: string; threshold: number }[]>([]);

  // Fetch tutorial
  useEffect(() => {
    if (!id) return;
    api
      .get<Tutorial>(`/api/tutorials/${id}`)
      .then((res) => setTutorial(res.data))
      .catch((err) => {
        if (axios.isAxiosError(err) && err.response?.status === 404) setNotFound(true);
      })
      .finally(() => setLoadingTutorial(false));
  }, [id]);

  // Fetch + auto-set progress for authenticated non-admin users
  useEffect(() => {
    if (!id || !canTrack) return;
    api
      .get<{ status: ProgressStatus } | null>(`/api/progress/${id}`)
      .then((res) => {
        if (res.data) {
          setProgressStatus(res.data.status);
        } else {
          // First visit — mark as in progress
          api
            .put(`/api/progress/${id}`, { status: "IN_PROGRESS" })
            .then(() => setProgressStatus("IN_PROGRESS"))
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, [id, canTrack]);

  async function toggleProgress() {
    if (!id || !progressStatus) return;
    const next: ProgressStatus = progressStatus === "IN_PROGRESS" ? "COMPLETED" : "IN_PROGRESS";
    setToggling(true);
    try {
      const res = await api.put<{ progress: unknown; newBadges: { key: string; name: string; description: string; threshold: number }[] }>(
        `/api/progress/${id}`,
        { status: next },
      );
      setProgressStatus(next);
      if (res.data.newBadges.length > 0) setEarnedBadges(res.data.newBadges);
    } catch {
      // silent
    } finally {
      setToggling(false);
    }
  }

  if (loadingTutorial) {
    return (
      <div className="mx-auto w-full max-w-4xl pt-8">
        <p className="text-slate-400">Loading tutorial…</p>
      </div>
    );
  }

  if (notFound || !tutorial) {
    return (
      <div className="mx-auto w-full max-w-4xl pt-8 text-center">
        <p className="text-slate-300">Tutorial not found.</p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mt-4 rounded-2xl border border-white/10 px-5 py-2 text-sm font-semibold text-slate-300 hover:bg-white/10"
        >
          Go back
        </button>
      </div>
    );
  }

  const videoId = getYouTubeId(tutorial.youtubeUrl);

  return (
    <>
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-8">
      {/* Back */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="flex w-fit items-center gap-2 text-sm font-semibold text-slate-400 transition hover:text-slate-100"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
        </svg>
        Back
      </button>

      {/* Meta */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${LEVEL_COLORS[tutorial.level]}`}>
            {LEVEL_LABELS[tutorial.level]}
          </span>
          {tutorial.duration && (
            <span className="text-sm text-slate-500">{tutorial.duration}</span>
          )}
          {/* Progress badge */}
          {canTrack && progressStatus && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                progressStatus === "COMPLETED"
                  ? "bg-brand-500/20 text-brand-500"
                  : "bg-amber-500/20 text-amber-300"
              }`}
            >
              {progressStatus === "COMPLETED" ? "Completed" : "In Progress"}
            </span>
          )}
        </div>
        <h1 className="text-3xl font-semibold text-slate-100">{tutorial.title}</h1>
      </div>

      {/* Video player */}
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-brand-800/60">
        {videoId ? (
          <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
            <iframe
              className="absolute inset-0 h-full w-full"
              src={`https://www.youtube.com/embed/${videoId}`}
              title={tutorial.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="flex h-56 items-center justify-center">
            <p className="text-slate-500">Video unavailable</p>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        {/* Left col: description + resources */}
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-100">About this tutorial</h2>
            <p className="leading-relaxed text-slate-300">{tutorial.description}</p>
          </div>

          {tutorial.resources.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-slate-100">Resources</h2>
              <div className="flex flex-col gap-2">
                {tutorial.resources.map((r, i) => (
                  <a
                    key={i}
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition hover:bg-white/10"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5 shrink-0 text-brand-500">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                    </svg>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-200">{r.name}</span>
                    <span className="shrink-0 text-xs text-slate-500">{formatBytes(r.size)}</span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-4 w-4 shrink-0 text-slate-500">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                    </svg>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right col: progress panel */}
        {canTrack && (
          <div className="h-fit rounded-3xl border border-white/10 bg-white/5 p-6 space-y-4">
            <h2 className="font-semibold text-slate-100">Your Progress</h2>
            <div className="space-y-3">
              {/* Status indicator */}
              <div className="flex items-center gap-3">
                <div
                  className={`h-3 w-3 rounded-full ${
                    progressStatus === "COMPLETED"
                      ? "bg-brand-500"
                      : progressStatus === "IN_PROGRESS"
                        ? "bg-amber-400"
                        : "bg-slate-600"
                  }`}
                />
                <span className="text-sm text-slate-300">
                  {progressStatus === "COMPLETED"
                    ? "You completed this tutorial"
                    : progressStatus === "IN_PROGRESS"
                      ? "In progress"
                      : "Not started"}
                </span>
              </div>

              {/* Toggle button */}
              {progressStatus && (
                <button
                  type="button"
                  onClick={toggleProgress}
                  disabled={toggling}
                  className={`w-full rounded-2xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${
                    progressStatus === "COMPLETED"
                      ? "border border-white/10 text-slate-400 hover:bg-white/10"
                      : "bg-brand-500 text-slate-900 hover:brightness-110"
                  }`}
                >
                  {toggling
                    ? "Updating…"
                    : progressStatus === "COMPLETED"
                      ? "Mark as In Progress"
                      : "Mark as Complete"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>

    <BadgeEarnedModal
      badges={earnedBadges}
      onClose={() => setEarnedBadges([])}
    />
    </>
  );
}
