import axios from "axios";
import { useEffect, useState } from "react";
import api from "../../lib/api";

type TutorialLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

type Tutorial = {
  id: string;
  title: string;
  description: string;
  level: TutorialLevel;
  youtubeUrl: string;
  thumbnail: string | null;
  resources: string[];
  duration: string | null;
  createdAt: string;
};

const EMPTY_FORM = {
  title: "",
  description: "",
  level: "BEGINNER" as TutorialLevel,
  youtubeUrl: "",
  thumbnail: "",
  duration: "",
};

const LEVEL_COLORS: Record<TutorialLevel, string> = {
  BEGINNER: "bg-emerald-500/20 text-emerald-300",
  INTERMEDIATE: "bg-amber-500/20 text-amber-300",
  ADVANCED: "bg-rose-500/20 text-rose-300",
};

export default function AdminTutorials() {
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function fetchTutorials() {
    try {
      const res = await api.get("/api/tutorials");
      setTutorials(res.data);
    } catch {
      setError("Failed to load tutorials.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTutorials();
  }, []);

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
      thumbnail: t.thumbnail ?? "",
      duration: t.duration ?? "",
    });
    setFormError(null);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setFormError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        ...form,
        thumbnail: form.thumbnail || null,
        duration: form.duration || null,
      };
      if (editingId) {
        const res = await api.put(`/api/tutorials/${editingId}`, payload);
        setTutorials((prev) =>
          prev.map((t) => (t.id === editingId ? res.data : t)),
        );
      } else {
        const res = await api.post("/api/tutorials", payload);
        setTutorials((prev) => [res.data, ...prev]);
      }
      closeForm();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setFormError(err.response?.data?.error ?? "Failed to save tutorial.");
      } else {
        setFormError("Failed to save tutorial.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await api.delete(`/api/tutorials/${id}`);
      setTutorials((prev) => prev.filter((t) => t.id !== id));
    } catch {
      setError("Failed to delete tutorial.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-8">
      <header className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold text-slate-100">Tutorials</h1>
          <p className="text-slate-400">Manage IoT learning tutorials.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-2xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110"
        >
          + New Tutorial
        </button>
      </header>

      {error && (
        <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </p>
      )}

      {/* Form panel */}
      {formOpen && (
        <div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur">
          <h2 className="mb-6 text-xl font-semibold text-slate-100">
            {editingId ? "Edit Tutorial" : "New Tutorial"}
          </h2>
          <form className="space-y-5" onSubmit={handleSubmit}>
            {formError && (
              <p className="text-sm text-rose-300">{formError}</p>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <label className="text-sm font-semibold text-slate-200">
                  Title <span className="text-rose-400">*</span>
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Getting Started with Arduino"
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <label className="text-sm font-semibold text-slate-200">
                  Description <span className="text-rose-400">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Brief description of what this tutorial covers"
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-200">
                  Level <span className="text-rose-400">*</span>
                </label>
                <select
                  required
                  value={form.level}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, level: e.target.value as TutorialLevel }))
                  }
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-200">
                  Duration
                </label>
                <input
                  value={form.duration}
                  onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
                  placeholder="e.g. 45 min"
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <label className="text-sm font-semibold text-slate-200">
                  YouTube URL <span className="text-rose-400">*</span>
                </label>
                <input
                  required
                  type="url"
                  value={form.youtubeUrl}
                  onChange={(e) => setForm((f) => ({ ...f, youtubeUrl: e.target.value }))}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <label className="text-sm font-semibold text-slate-200">
                  Thumbnail URL
                </label>
                <input
                  type="url"
                  value={form.thumbnail}
                  onChange={(e) => setForm((f) => ({ ...f, thumbnail: e.target.value }))}
                  placeholder="https://..."
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-2xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110 disabled:opacity-60"
              >
                {saving ? "Saving…" : editingId ? "Save Changes" : "Create Tutorial"}
              </button>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-2xl border border-white/10 px-6 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tutorial list */}
      {loading ? (
        <p className="text-slate-400">Loading tutorials…</p>
      ) : tutorials.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-white/5 px-8 py-16 text-center">
          <p className="text-slate-400">No tutorials yet. Create the first one.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {tutorials.map((t) => (
            <div
              key={t.id}
              className="flex items-start justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 px-6 py-5"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${LEVEL_COLORS[t.level]}`}
                  >
                    {t.level.charAt(0) + t.level.slice(1).toLowerCase()}
                  </span>
                  {t.duration && (
                    <span className="text-xs text-slate-500">{t.duration}</span>
                  )}
                </div>
                <p className="truncate font-semibold text-slate-100">{t.title}</p>
                <p className="line-clamp-2 text-sm text-slate-400">{t.description}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(t)}
                  className="rounded-xl border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(t.id)}
                  disabled={deletingId === t.id}
                  className="rounded-xl border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/10 disabled:opacity-50"
                >
                  {deletingId === t.id ? "Deleting…" : "Delete"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
