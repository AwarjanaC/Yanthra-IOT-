import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import BadgeEarnedModal from "../../components/BadgeEarnedModal";
import api from "../../lib/api";
import { useAuthStore } from "../../store/useAuthStore";

type TutorialLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
type ProgressStatus = "IN_PROGRESS" | "COMPLETED";

type Resource = {
  name: string;
  url: string;
  mimeType: string;
  size: number;
};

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
  BEGINNER: "bg-teal-500/20 text-teal-300 border border-teal-500/30",
  INTERMEDIATE: "bg-amber-500/20 text-amber-300 border border-amber-500/30",
  ADVANCED: "bg-rose-500/20 text-rose-300 border border-rose-500/30",
};

const LEVELS: TutorialLevel[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

const EMPTY_FORM = {
  title: "",
  description: "",
  level: "BEGINNER" as TutorialLevel,
  youtubeUrl: "",
  duration: "",
  resources: [] as Resource[],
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

function TutorialCard({
  tutorial,
  isAdmin,
  isAuthenticated,
  progressStatus,
  onStatusChange,
  onEdit,
  onDelete,
  deleting,
}: {
  tutorial: Tutorial;
  isAdmin: boolean;
  isAuthenticated: boolean;
  progressStatus: ProgressStatus | undefined;
  onStatusChange: (id: string, status: ProgressStatus) => void;
  onEdit: (t: Tutorial) => void;
  onDelete: (id: string) => void;
  deleting: boolean;
}) {
  const videoId = getYouTubeId(tutorial.youtubeUrl);
  const thumb =
    tutorial.thumbnail ??
    (videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : null);

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-white/8 bg-[#0f1628] shadow-lg transition-all duration-300 hover:border-teal-500/40 hover:shadow-teal-500/10 hover:shadow-xl">
      {/* Thumbnail */}
      <Link
        to={`/tutorials/${tutorial.id}`}
        className="relative block h-48 overflow-hidden bg-[#141d35]"
        aria-label={`Open ${tutorial.title}`}
      >
        {thumb && (
          <img
            src={thumb}
            alt={tutorial.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        {/* Dark overlay on hover */}
        <div className="absolute inset-0 bg-black/20 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        {/* Progress badge */}
        {progressStatus && (
          <span
            className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold backdrop-blur-sm ${
              progressStatus === "COMPLETED"
                ? "bg-teal-500/90 text-slate-900"
                : "bg-amber-500/80 text-slate-900"
            }`}
          >
            {progressStatus === "COMPLETED" ? "Completed" : "In Progress"}
          </span>
        )}

        {/* Play button */}
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-900/70 text-teal-400 ring-2 ring-teal-500/50 transition-all duration-300 group-hover:scale-110 group-hover:bg-slate-900/90 group-hover:ring-teal-400">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 translate-x-0.5">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </span>
      </Link>

      {/* Card body */}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${LEVEL_COLORS[tutorial.level]}`}>
            {LEVEL_LABELS[tutorial.level]}
          </span>
          {tutorial.duration && (
            <span className="text-xs text-slate-500">{tutorial.duration}</span>
          )}
        </div>

        <p className="font-semibold text-slate-100 transition-colors group-hover:text-teal-400">
          {tutorial.title}
        </p>
        <p className="line-clamp-2 text-sm text-slate-400">{tutorial.description}</p>

        {/* Resources */}
        {tutorial.resources.length > 0 && (
          <div className="mt-2 flex flex-col gap-1.5">
            {tutorial.resources.map((r, i) => (
              <a
                key={i}
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-xl border border-white/8 bg-white/5 px-3 py-2 transition hover:bg-teal-500/10 hover:border-teal-500/30"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-4 w-4 shrink-0 text-teal-400">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                </svg>
                <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-200">{r.name}</span>
                <span className="shrink-0 text-xs text-slate-500">{formatBytes(r.size)}</span>
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Progress action — authenticated non-admin users */}
      {isAuthenticated && !isAdmin && (
        <div className="border-t border-white/8 px-5 py-3">
          {progressStatus === "COMPLETED" ? (
            <button
              type="button"
              onClick={() => onStatusChange(tutorial.id, "IN_PROGRESS")}
              className="rounded-xl border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-400 transition hover:bg-white/10"
            >
              Mark as In Progress
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onStatusChange(tutorial.id, "COMPLETED")}
              className="rounded-xl border border-teal-500/40 px-3 py-1.5 text-xs font-semibold text-teal-400 transition hover:bg-teal-500/10"
            >
              Mark as Complete
            </button>
          )}
        </div>
      )}

      {/* Admin actions */}
      {isAdmin && (
        <div className="flex gap-2 border-t border-white/8 px-5 py-3">
          <button
            type="button"
            onClick={() => onEdit(tutorial)}
            className="rounded-xl border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(tutorial.id)}
            disabled={deleting}
            className="rounded-xl border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/10 disabled:opacity-50"
          >
            {deleting ? "Deleting…" : "Delete"}
          </button>
        </div>
      )}
    </div>
  );
}

export default function Tutorials() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "ADMIN";
  const isAuthenticated = user !== null;

  const [tutorials, setTutorials] = useState<Tutorial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [level, setLevel] = useState<TutorialLevel | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 0 });

  const [progress, setProgress] = useState<Map<string, ProgressStatus>>(new Map());

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [earnedBadges, setEarnedBadges] = useState<{ key: string; name: string; description: string; threshold: number }[]>([]);

  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const fetchTutorials = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "12" });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (level !== "ALL") params.set("level", level);
    try {
      const res = await api.get<{ tutorials: Tutorial[]; pagination: typeof pagination }>(`/api/tutorials?${params}`);
      setTutorials(res.data.tutorials);
      setPagination(res.data.pagination);
      setError(null);
    } catch {
      setError("Failed to load tutorials.");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, level, page]);

  useEffect(() => { fetchTutorials(); }, [fetchTutorials]);

  useEffect(() => {
    if (!isAuthenticated || isAdmin) return;
    api
      .get<{ tutorialId: string; status: ProgressStatus }[]>("/api/progress")
      .then((res) => {
        setProgress(new Map(res.data.map((p) => [p.tutorialId, p.status])));
      })
      .catch(() => {});
  }, [isAuthenticated, isAdmin]);

  async function handleStatusChange(tutorialId: string, status: ProgressStatus) {
    try {
      const res = await api.put<{ progress: unknown; newBadges: { key: string; name: string; description: string; threshold: number }[] }>(
        `/api/progress/${tutorialId}`,
        { status },
      );
      setProgress((prev) => new Map(prev).set(tutorialId, status));
      if (res.data.newBadges.length > 0) setEarnedBadges(res.data.newBadges);
    } catch {
      setError("Failed to update progress.");
    }
  }

  function handleLevelChange(newLevel: TutorialLevel | "ALL") {
    setLevel(newLevel);
    setPage(1);
  }

  function openCreate() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(t: Tutorial) {
    setEditingId(t.id);
    setForm({
      title: t.title,
      description: t.description,
      level: t.level,
      youtubeUrl: t.youtubeUrl,
      duration: t.duration ?? "",
      resources: t.resources,
    });
    setFormError(null);
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setFormError(null);
  }

  async function handleFileChange(e: { target: HTMLInputElement }) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingFile(true);
    try {
      const uploaded = await Promise.all(
        Array.from(files).map(async (file) => {
          const fd = new FormData();
          fd.append("file", file);
          const res = await api.post<Resource>("/api/upload", fd);
          return res.data;
        }),
      );
      setForm((f) => ({ ...f, resources: [...f.resources, ...uploaded] }));
    } catch (err) {
      setFormError(
        axios.isAxiosError(err)
          ? (err.response?.data?.error ?? "File upload failed.")
          : "File upload failed.",
      );
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function removeResource(index: number) {
    setForm((f) => ({ ...f, resources: f.resources.filter((_, i) => i !== index) }));
  }

  async function handleSubmit(e: { preventDefault(): void }) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const videoId = getYouTubeId(form.youtubeUrl);
      const payload = {
        ...form,
        thumbnail: videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : null,
        duration: form.duration || null,
      };
      if (editingId) {
        await api.put(`/api/tutorials/${editingId}`, payload);
      } else {
        await api.post("/api/tutorials", payload);
        setPage(1);
      }
      closeForm();
      fetchTutorials();
    } catch (err) {
      setFormError(axios.isAxiosError(err) ? (err.response?.data?.error ?? "Failed to save.") : "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await api.delete(`/api/tutorials/${id}`);
      fetchTutorials();
    } catch {
      setError("Failed to delete tutorial.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-8">

        {/* Page header */}
        <header className="flex items-start justify-between gap-4 pt-2">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-400">
              IoT Learning Paths
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight text-white">
              Tutorials
            </h1>
            <p className="text-slate-400">
              {isAdmin
                ? "Manage and browse IoT learning tutorials."
                : "Explore guided IoT learning paths and track your progress."}
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={openCreate}
              className="shrink-0 rounded-xl bg-teal-500 px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110 hover:shadow-lg hover:shadow-teal-500/30"
            >
              + New Tutorial
            </button>
          )}
        </header>

        {error && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {error}
          </p>
        )}

        {/* Admin form */}
        {isAdmin && formOpen && (
          <div className="rounded-2xl border border-white/10 bg-[#0f1628] p-8 shadow-2xl">
            <h2 className="mb-6 text-xl font-semibold text-slate-100">
              {editingId ? "Edit Tutorial" : "New Tutorial"}
            </h2>
            <form className="space-y-5" onSubmit={handleSubmit}>
              {formError && <p className="text-sm text-rose-300">{formError}</p>}
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <label className="text-sm font-semibold text-slate-200">Title <span className="text-rose-400">*</span></label>
                  <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Getting Started with Arduino" className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <label className="text-sm font-semibold text-slate-200">Description <span className="text-rose-400">*</span></label>
                  <textarea required rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Brief description of what this tutorial covers" className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">Level <span className="text-rose-400">*</span></label>
                  <select required value={form.level} onChange={(e) => setForm((f) => ({ ...f, level: e.target.value as TutorialLevel }))} className="w-full rounded-xl border border-white/10 bg-slate-950/80 px-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500">
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-200">Duration</label>
                  <input value={form.duration} onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))} placeholder="e.g. 45 min" className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <label className="text-sm font-semibold text-slate-200">YouTube URL <span className="text-rose-400">*</span></label>
                  <input required type="url" value={form.youtubeUrl} onChange={(e) => setForm((f) => ({ ...f, youtubeUrl: e.target.value }))} placeholder="https://www.youtube.com/watch?v=..." className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
                <div className="space-y-3 sm:col-span-2">
                  <label className="text-sm font-semibold text-slate-200">PDF Resources</label>
                  <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploadingFile} className="flex items-center gap-2 rounded-xl border border-dashed border-white/20 px-5 py-3 text-sm text-slate-400 transition hover:border-teal-500/50 hover:text-teal-400 disabled:opacity-50">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" /></svg>
                    {uploadingFile ? "Uploading…" : "Attach PDF files"}
                  </button>
                  <input ref={fileInputRef} type="file" accept="application/pdf" multiple className="hidden" onChange={handleFileChange} />
                  {form.resources.length > 0 && (
                    <div className="space-y-2">
                      {form.resources.map((r, i) => (
                        <div key={i} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-4 w-4 shrink-0 text-teal-400"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
                          <span className="min-w-0 flex-1 truncate text-sm text-slate-200">{r.name}</span>
                          <span className="shrink-0 text-xs text-slate-500">{formatBytes(r.size)}</span>
                          <button type="button" onClick={() => removeResource(i)} className="shrink-0 rounded-lg p-1 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400" aria-label="Remove">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving || uploadingFile} className="rounded-xl bg-teal-500 px-6 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110 disabled:opacity-60">
                  {saving ? "Saving…" : editingId ? "Save Changes" : "Create Tutorial"}
                </button>
                <button type="button" onClick={closeForm} className="rounded-xl border border-white/10 px-6 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Search + filter row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          {/* Search */}
          <div className="relative flex-1">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tutorials by title or description…"
              className="w-full rounded-xl border border-white/10 bg-[#0f1628] py-3 pl-11 pr-4 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-500/60 focus:ring-1 focus:ring-teal-500/60 transition"
            />
          </div>

          {/* Level filter pills */}
          <div className="flex flex-wrap gap-2">
            {(["ALL", ...LEVELS] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => handleLevelChange(lvl)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  level === lvl
                    ? "bg-teal-500 text-slate-900 shadow-lg shadow-teal-500/25"
                    : "border border-white/10 text-slate-400 hover:border-teal-500/40 hover:text-teal-400"
                }`}
              >
                {lvl === "ALL" ? "All" : LEVEL_LABELS[lvl]}
              </button>
            ))}
          </div>
        </div>

        {/* Tutorial grid */}
        {loading ? (
          <div className="flex items-center gap-3 py-12 text-slate-400">
            <svg className="h-5 w-5 animate-spin text-teal-500" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Loading tutorials…
          </div>
        ) : tutorials.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0f1628] px-8 py-16 text-center">
            <p className="text-slate-400">
              {search || level !== "ALL" ? "No tutorials match your search." : "No tutorials found."}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {tutorials.map((t) => (
              <TutorialCard
                key={t.id}
                tutorial={t}
                isAdmin={isAdmin}
                isAuthenticated={isAuthenticated}
                progressStatus={progress.get(t.id)}
                onStatusChange={handleStatusChange}
                onEdit={openEdit}
                onDelete={handleDelete}
                deleting={deletingId === t.id}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex flex-col items-center gap-4">
            <p className="text-xs text-slate-500">
              Showing {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} tutorials
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page === 1}
                className="rounded-xl border border-white/10 px-3 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/10 disabled:pointer-events-none disabled:opacity-30"
              >
                ← Prev
              </button>

              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                .filter((n) => n === 1 || n === pagination.totalPages || Math.abs(n - pagination.page) <= 1)
                .reduce<(number | "…")[]>((acc, n, i, arr) => {
                  if (i > 0 && n - (arr[i - 1] as number) > 1) acc.push("…");
                  acc.push(n);
                  return acc;
                }, [])
                .map((item, i) =>
                  item === "…" ? (
                    <span key={`ellipsis-${i}`} className="px-2 text-slate-500">…</span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setPage(item as number)}
                      className={`h-9 w-9 rounded-xl text-sm font-semibold transition ${
                        pagination.page === item
                          ? "bg-teal-500 text-slate-900 shadow-lg shadow-teal-500/25"
                          : "border border-white/10 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {item}
                    </button>
                  ),
                )}

              <button
                type="button"
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={pagination.page === pagination.totalPages}
                className="rounded-xl border border-white/10 px-3 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/10 disabled:pointer-events-none disabled:opacity-30"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </section>

      <BadgeEarnedModal
        badges={earnedBadges}
        onClose={() => setEarnedBadges([])}
      />
    </>
  );
}