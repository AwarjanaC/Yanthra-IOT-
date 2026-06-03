/* eslint-disable react-hooks/set-state-in-effect */
import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import { useAuthStore } from "../../store/useAuthStore";

type Blog = {
  id: string;
  title: string;
  content: string;
  coverImage: string | null;
  tags: string[];
  createdAt: string;
};

const EMPTY_FORM = {
  title: "",
  content: "",
  tagsInput: "",   // comma-separated string in the form
  coverImage: "",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function BlogCard({
  blog,
  isAdmin,
  onEdit,
  onDelete,
  deleting,
}: {
  blog: Blog;
  isAdmin: boolean;
  onEdit: (b: Blog) => void;
  onDelete: (id: string) => void;
  deleting: boolean;
}) {
  const excerpt =
    blog.content.length > 140 ? blog.content.slice(0, 140).trimEnd() + "…" : blog.content;

  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-lg">
      {/* Cover */}
      <Link to={`/blogs/${blog.id}`} className="block">
        {blog.coverImage ? (
          <img
            src={blog.coverImage}
            alt={blog.title}
            className="h-44 w-full object-cover"
          />
        ) : (
          <div className="flex h-44 items-center justify-center bg-gradient-to-br from-brand-800/80 to-brand-700/60">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1} className="h-12 w-12 text-brand-500/30">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 01-2.25 2.25M16.5 7.5V18a2.25 2.25 0 002.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 002.25 2.25h13.5M6 7.5h3v3H6v-3z" />
            </svg>
          </div>
        )}
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-3 p-5">
        {/* Tags */}
        {blog.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {blog.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-brand-500/10 px-2.5 py-0.5 text-xs font-medium text-brand-500"
              >
                {tag}
              </span>
            ))}
            {blog.tags.length > 3 && (
              <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-xs text-slate-500">
                +{blog.tags.length - 3}
              </span>
            )}
          </div>
        )}

        <Link to={`/blogs/${blog.id}`} className="group space-y-1.5">
          <h3 className="font-semibold text-slate-100 transition group-hover:text-brand-500 line-clamp-2">
            {blog.title}
          </h3>
          <p className="text-sm text-slate-400 line-clamp-3">{excerpt}</p>
        </Link>

        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-xs text-slate-500">{formatDate(blog.createdAt)}</span>
          <Link
            to={`/blogs/${blog.id}`}
            className="text-xs font-semibold text-brand-500 transition hover:underline"
          >
            Read more →
          </Link>
        </div>
      </div>

      {/* Admin actions */}
      {isAdmin && (
        <div className="flex gap-2 border-t border-white/10 px-5 py-3">
          <button
            type="button"
            onClick={() => onEdit(blog)}
            className="rounded-xl border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(blog.id)}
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

export default function Blogs() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "ADMIN";

  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 9, totalPages: 0 });

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Debounce search — resets to page 1
  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const fetchBlogs = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "9" });
    if (debouncedSearch) params.set("search", debouncedSearch);
    try {
      const res = await api.get<{ blogs: Blog[]; pagination: typeof pagination }>(`/api/blogs?${params}`);
      setBlogs(res.data.blogs);
      setPagination(res.data.pagination);
      setError(null);
    } catch {
      setError("Failed to load blogs.");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page]);

  useEffect(() => { fetchBlogs(); }, [fetchBlogs]);

  function openCreate() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(b: Blog) {
    setEditingId(b.id);
    setForm({
      title: b.title,
      content: b.content,
      tagsInput: b.tags.join(", "),
      coverImage: b.coverImage ?? "",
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

  async function handleImageUpload(e: { target: HTMLInputElement }) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post<{ url: string }>("/api/upload/image", fd);
      setForm((f) => ({ ...f, coverImage: res.data.url }));
    } catch (err) {
      setFormError(
        axios.isAxiosError(err)
          ? (err.response?.data?.error ?? "Image upload failed.")
          : "Image upload failed.",
      );
    } finally {
      setUploadingImage(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
    }
  }

  async function handleSubmit(e: { preventDefault(): void }) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const tags = form.tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const payload = {
        title: form.title,
        content: form.content,
        coverImage: form.coverImage || null,
        tags,
      };
      if (editingId) {
        await api.put(`/api/blogs/${editingId}`, payload);
      } else {
        await api.post("/api/blogs", payload);
        setPage(1);
      }
      closeForm();
      fetchBlogs();
    } catch (err) {
      setFormError(
        axios.isAxiosError(err) ? (err.response?.data?.error ?? "Failed to save.") : "Failed to save.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await api.delete(`/api/blogs/${id}`);
      fetchBlogs();
    } catch {
      setError("Failed to delete blog.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-10">
      {/* Header */}
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold text-slate-100">Blogs</h1>
          <p className="text-slate-300">
            {isAdmin ? "Manage IoT articles and innovation news." : "Read the latest IoT articles and innovation news."}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openCreate}
            className="shrink-0 rounded-2xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110"
          >
            + New Blog
          </button>
        )}
      </header>

      {error && (
        <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </p>
      )}

      {/* Admin form */}
      {isAdmin && formOpen && (
        <div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur">
          <h2 className="mb-6 text-xl font-semibold text-slate-100">
            {editingId ? "Edit Blog" : "New Blog"}
          </h2>
          <form className="space-y-5" onSubmit={handleSubmit}>
            {formError && <p className="text-sm text-rose-300">{formError}</p>}

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-200">
                Title <span className="text-rose-400">*</span>
              </label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Getting Started with MQTT Protocol"
                className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-200">Tags</label>
              <input
                value={form.tagsInput}
                onChange={(e) => setForm((f) => ({ ...f, tagsInput: e.target.value }))}
                placeholder="IoT, Arduino, ESP32 (comma separated)"
                className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {/* Cover image */}
            <div className="space-y-3">
              <label className="text-sm font-semibold text-slate-200">Cover Image</label>
              {form.coverImage ? (
                <div className="relative">
                  <img
                    src={form.coverImage}
                    alt="Cover preview"
                    className="h-40 w-full rounded-2xl object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, coverImage: "" }))}
                    className="absolute right-2 top-2 rounded-xl bg-slate-950/80 px-2.5 py-1 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/20"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={uploadingImage}
                  className="flex items-center gap-2 rounded-2xl border border-dashed border-white/20 px-5 py-3 text-sm text-slate-400 transition hover:border-brand-500/50 hover:text-slate-200 disabled:opacity-50"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                  </svg>
                  {uploadingImage ? "Uploading…" : "Upload cover image"}
                </button>
              )}
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-200">
                Content <span className="text-rose-400">*</span>
              </label>
              <textarea
                required
                rows={10}
                value={form.content}
                onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                placeholder="Write your blog content here…"
                className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={saving || uploadingImage}
                className="rounded-2xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110 disabled:opacity-60"
              >
                {saving ? "Saving…" : editingId ? "Save Changes" : "Publish Blog"}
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

      {/* Search */}
      <div className="relative">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
        </svg>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title, content, or tag…"
          className="w-full rounded-2xl border border-white/10 bg-white/5 py-3 pl-11 pr-4 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {/* Blog cards */}
      {loading ? (
        <p className="text-slate-400">Loading blogs…</p>
      ) : blogs.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-white/5 px-8 py-16 text-center">
          <p className="text-slate-400">
            {search ? `No blogs match "${search}".` : "No blogs published yet."}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {blogs.map((b) => (
            <BlogCard
              key={b.id}
              blog={b}
              isAdmin={isAdmin}
              onEdit={openEdit}
              onDelete={handleDelete}
              deleting={deletingId === b.id}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex flex-col items-center gap-4">
          <p className="text-xs text-slate-500">
            Showing {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} blogs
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
                    className={`h-9 w-9 rounded-xl text-sm font-semibold transition ${pagination.page === item ? "bg-brand-500 text-slate-900" : "border border-white/10 text-slate-300 hover:bg-white/10"}`}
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
  );
}
