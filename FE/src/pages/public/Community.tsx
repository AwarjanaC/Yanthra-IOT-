/* eslint-disable react-hooks/set-state-in-effect */
import axios from "axios";
import { useEffect, useRef, useState } from "react";
import api from "../../lib/api";
import { useAuthStore } from "../../store/useAuthStore";

// ─── Types ────────────────────────────────────────────────────────────────────

type Author = { id: string; name?: string | null; email: string };

type Post = {
  id: string;
  userId: string;
  title: string;
  content: string;
  image: string | null;
  createdAt: string;
  updatedAt: string;
  author: Author | null;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
};

type CommentData = {
  id: string;
  userId: string;
  postId: string;
  parentId: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: Author | null;
  replies: CommentData[];
};

type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const POSTS_PER_PAGE = 10;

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

function displayName(author: Author | null | undefined): string {
  if (!author) return "Unknown";
  return author.name || author.email.split("@")[0];
}

function initials(author: Author | null | undefined): string {
  return displayName(author).slice(0, 2).toUpperCase();
}

function isEdited(post: Post): boolean {
  return new Date(post.updatedAt).getTime() - new Date(post.createdAt).getTime() > 1000;
}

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
            p === "..." ? (
              <span key={`e${i}`} className="px-2 text-slate-500">…</span>
            ) : (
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

// ─── PostModal (create + edit) ────────────────────────────────────────────────

function PostModal({ post, onClose, onSuccess }: {
  post?: Post;
  onClose: () => void;
  onSuccess: (p: Post) => void;
}) {
  const isEdit = Boolean(post);
  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [image, setImage] = useState(post?.image ?? "");
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  async function handleImageUpload(e: { target: HTMLInputElement }) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post<{ url: string }>("/api/upload/image", fd);
      setImage(res.data.url);
    } catch (err) {
      setError(axios.isAxiosError(err) ? (err.response?.data?.error ?? "Image upload failed.") : "Image upload failed.");
    } finally {
      setUploadingImage(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
    }
  }

  async function handleSubmit(e: { preventDefault(): void }) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (isEdit && post) {
        const res = await api.put<Post>(`/api/community/posts/${post.id}`, {
          title, content, image: image || null,
        });
        onSuccess({ ...post, title, content, image: image || null, updatedAt: res.data.updatedAt });
      } else {
        const res = await api.post<Post>("/api/community/posts", { title, content, image: image || null });
        onSuccess(res.data);
      }
    } catch (err) {
      setError(axios.isAxiosError(err) ? (err.response?.data?.error ?? "Failed to save post.") : "Failed to save post.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div className="relative w-full max-w-lg rounded-3xl border border-white/10 bg-brand-900 p-8 shadow-2xl">
        <h2 className="mb-6 text-xl font-semibold text-slate-100">{isEdit ? "Edit Post" : "Create Post"}</h2>
        <form className="space-y-4" onSubmit={handleSubmit}>
          {error && <p className="text-sm text-rose-300">{error}</p>}

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-200">Title <span className="text-rose-400">*</span></label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="Post title…"
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500" />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-200">Content <span className="text-rose-400">*</span></label>
            <textarea required rows={5} value={content} onChange={(e) => setContent(e.target.value)}
              placeholder="Share something with the community…"
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500" />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-200">Image (optional)</label>
            {image ? (
              <div className="relative">
                <img src={image} alt="Post" className="h-36 w-full rounded-2xl object-cover" />
                <button type="button" onClick={() => setImage("")}
                  className="absolute right-2 top-2 rounded-xl bg-slate-950/80 px-2.5 py-1 text-xs font-semibold text-rose-400 hover:bg-rose-500/20">
                  Remove
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => imageInputRef.current?.click()} disabled={uploadingImage}
                className="flex items-center gap-2 rounded-2xl border border-dashed border-white/20 px-5 py-3 text-sm text-slate-400 transition hover:border-brand-500/50 hover:text-slate-200 disabled:opacity-50">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-4 w-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M18.75 3.75h.008v.008h-.008V3.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                </svg>
                {uploadingImage ? "Uploading…" : "Upload image"}
              </button>
            )}
            <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving || uploadingImage}
              className="flex-1 rounded-2xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110 disabled:opacity-60">
              {saving ? "Saving…" : isEdit ? "Save Changes" : "Post"}
            </button>
            <button type="button" onClick={onClose}
              className="rounded-2xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── CommentItem ──────────────────────────────────────────────────────────────

function CommentItem({ comment, currentUserId, isAdmin, onDelete, onReplyAdded, onEdited }: {
  comment: CommentData;
  currentUserId: string;
  isAdmin: boolean;
  onDelete: (id: string, parentId?: string) => void;
  onReplyAdded: (parentId: string, reply: CommentData) => void;
  onEdited: (id: string, newContent: string) => void;
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(comment.content);
  const [savingEdit, setSavingEdit] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canDelete = comment.userId === currentUserId || isAdmin;
  const canEdit = comment.userId === currentUserId;

  async function handleReply(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSubmittingReply(true);
    setError(null);
    try {
      const res = await api.post<CommentData>(`/api/community/comments/${comment.id}/replies`, {
        content: replyText.trim(),
      });
      onReplyAdded(comment.id, res.data);
      setReplyText("");
      setReplyOpen(false);
    } catch (err) {
      setError(axios.isAxiosError(err) ? (err.response?.data?.error ?? "Failed to reply.") : "Failed to reply.");
    } finally {
      setSubmittingReply(false);
    }
  }

  async function handleEdit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!editText.trim()) return;
    setSavingEdit(true);
    setError(null);
    try {
      await api.put(`/api/community/comments/${comment.id}`, { content: editText.trim() });
      onEdited(comment.id, editText.trim());
      setEditing(false);
    } catch (err) {
      setError(axios.isAxiosError(err) ? (err.response?.data?.error ?? "Failed to update.") : "Failed to update.");
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <div className="space-y-3">
      {/* Comment body */}
      <div className="flex gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-700 text-xs font-bold text-slate-200">
          {initials(comment.author)}
        </div>
        <div className="flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-semibold text-slate-200">{displayName(comment.author)}</span>
            <span className="text-xs text-slate-500">{timeAgo(comment.createdAt)}</span>
            {canEdit && !editing && (
              <button type="button" onClick={() => { setEditing(true); setEditText(comment.content); }}
                className="text-xs text-slate-500 hover:text-slate-300 transition">Edit</button>
            )}
            {canDelete && (
              <button type="button" onClick={() => onDelete(comment.id)}
                className="text-xs text-rose-500 hover:text-rose-300 transition">Delete</button>
            )}
          </div>

          {editing ? (
            <form onSubmit={handleEdit} className="flex gap-2">
              <input value={editText} onChange={(e) => setEditText(e.target.value)}
                className="flex-1 rounded-xl border border-white/10 bg-slate-950/40 px-3 py-1.5 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-brand-500" />
              <button type="submit" disabled={savingEdit || !editText.trim()}
                className="rounded-xl bg-brand-500 px-3 py-1.5 text-xs font-semibold text-slate-900 disabled:opacity-60">
                {savingEdit ? "…" : "Save"}
              </button>
              <button type="button" onClick={() => setEditing(false)}
                className="rounded-xl border border-white/10 px-3 py-1.5 text-xs text-slate-400 hover:bg-white/5">
                Cancel
              </button>
            </form>
          ) : (
            <p className="text-sm text-slate-300">{comment.content}</p>
          )}

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <button type="button" onClick={() => setReplyOpen(!replyOpen)}
            className="text-xs text-slate-500 hover:text-brand-400 transition">
            {replyOpen ? "Cancel reply" : `Reply${comment.replies.length > 0 ? ` · ${comment.replies.length}` : ""}`}
          </button>
        </div>
      </div>

      {/* Replies */}
      {comment.replies.length > 0 && (
        <div className="ml-11 space-y-3 border-l-2 border-white/5 pl-4">
          {comment.replies.map((reply) => (
            <div key={reply.id} className="flex gap-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-700/60 text-xs font-bold text-slate-300">
                {initials(reply.author)}
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-sm font-semibold text-slate-200">{displayName(reply.author)}</span>
                  <span className="text-xs text-slate-500">{timeAgo(reply.createdAt)}</span>
                  {(reply.userId === currentUserId || isAdmin) && (
                    <button type="button" onClick={() => onDelete(reply.id, comment.id)}
                      className="text-xs text-rose-500 hover:text-rose-300 transition">Delete</button>
                  )}
                </div>
                <p className="text-sm text-slate-300">{reply.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reply input */}
      {replyOpen && (
        <form onSubmit={handleReply} className="ml-11 flex gap-2">
          <input value={replyText} onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write a reply…" autoFocus
            className="flex-1 rounded-xl border border-white/10 bg-slate-950/40 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500" />
          <button type="submit" disabled={submittingReply || !replyText.trim()}
            className="rounded-xl bg-brand-500 px-3 py-2 text-xs font-semibold text-slate-900 transition hover:brightness-110 disabled:opacity-60">
            {submittingReply ? "…" : "Reply"}
          </button>
        </form>
      )}
    </div>
  );
}

// ─── CommentSection ───────────────────────────────────────────────────────────

function CommentSection({ postId, currentUserId, isAdmin, onCountChange }: {
  postId: string;
  currentUserId: string;
  isAdmin: boolean;
  onCountChange: (delta: number) => void;
}) {
  const [comments, setComments] = useState<CommentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<CommentData[]>(`/api/community/posts/${postId}/comments`)
      .then((res) => setComments(res.data))
      .catch(() => setError("Failed to load comments."))
      .finally(() => setLoading(false));
  }, [postId]);

  async function handleSubmitComment(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!newComment.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.post<CommentData>(`/api/community/posts/${postId}/comments`, {
        content: newComment.trim(),
      });
      setComments((prev) => [...prev, res.data]);
      setNewComment("");
      onCountChange(1);
    } catch (err) {
      setError(axios.isAxiosError(err) ? (err.response?.data?.error ?? "Failed to comment.") : "Failed to comment.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleReplyAdded(parentId: string, reply: CommentData) {
    setComments((prev) =>
      prev.map((c) => c.id === parentId ? { ...c, replies: [...c.replies, reply] } : c)
    );
    onCountChange(1);
  }

  function handleEdited(id: string, newContent: string) {
    setComments((prev) =>
      prev.map((c) => ({
        ...c,
        content: c.id === id ? newContent : c.content,
        replies: c.replies.map((r) => r.id === id ? { ...r, content: newContent } : r),
      }))
    );
  }

  async function handleDelete(id: string, parentId?: string) {
    try {
      await api.delete(`/api/community/comments/${id}`);
      if (parentId) {
        setComments((prev) =>
          prev.map((c) => c.id === parentId ? { ...c, replies: c.replies.filter((r) => r.id !== id) } : c)
        );
        onCountChange(-1);
      } else {
        const comment = comments.find((c) => c.id === id);
        const replyCount = comment?.replies.length ?? 0;
        setComments((prev) => prev.filter((c) => c.id !== id));
        onCountChange(-(1 + replyCount));
      }
    } catch {
      setError("Failed to delete comment.");
    }
  }

  if (loading) return <p className="py-2 text-sm text-slate-400">Loading comments…</p>;

  return (
    <div className="space-y-5 border-t border-white/10 pt-4">
      {error && <p className="text-xs text-rose-400">{error}</p>}

      {comments.length === 0 ? (
        <p className="text-sm text-slate-500">No comments yet. Be the first!</p>
      ) : (
        <div className="space-y-5">
          {comments.map((c) => (
            <CommentItem
              key={c.id}
              comment={c}
              currentUserId={currentUserId}
              isAdmin={isAdmin}
              onDelete={handleDelete}
              onReplyAdded={handleReplyAdded}
              onEdited={handleEdited}
            />
          ))}
        </div>
      )}

      {/* New comment input */}
      <form onSubmit={handleSubmitComment} className="flex gap-3">
        <input
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Write a comment…"
          className="flex-1 rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <button type="submit" disabled={submitting || !newComment.trim()}
          className="rounded-2xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110 disabled:opacity-60">
          {submitting ? "…" : "Comment"}
        </button>
      </form>
    </div>
  );
}

// ─── PostCard ─────────────────────────────────────────────────────────────────

function PostCard({ post, currentUserId, isAdmin, onLike, onDelete, onEdit, onCommentCountChange, deleting }: {
  post: Post;
  currentUserId: string;
  isAdmin: boolean;
  onLike: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (post: Post) => void;
  onCommentCountChange: (postId: string, delta: number) => void;
  deleting: boolean;
}) {
  const [showComments, setShowComments] = useState(false);
  const canDelete = post.userId === currentUserId || isAdmin;
  const canEdit = post.userId === currentUserId;

  return (
    <article className="rounded-3xl border border-white/10 bg-white/5 shadow-lg overflow-hidden">
      {/* Header + body */}
      <div className="flex gap-3 p-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-700 text-sm font-bold text-slate-100">
          {initials(post.author)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <span className="font-semibold text-slate-100">{displayName(post.author)}</span>
              <span className="mx-2 text-slate-600">·</span>
              <span className="text-xs text-slate-500">{timeAgo(post.createdAt)}</span>
              {isEdited(post) && <span className="ml-2 text-xs text-slate-600">(edited)</span>}
            </div>
            <div className="flex shrink-0 gap-2">
              {canEdit && (
                <button type="button" onClick={() => onEdit(post)}
                  className="rounded-xl border border-white/10 px-3 py-1 text-xs font-semibold text-slate-300 transition hover:bg-white/10">
                  Edit
                </button>
              )}
              {canDelete && (
                <button type="button" onClick={() => onDelete(post.id)} disabled={deleting}
                  className="rounded-xl border border-rose-500/30 px-3 py-1 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/10 disabled:opacity-50">
                  {deleting ? "Deleting…" : "Delete"}
                </button>
              )}
            </div>
          </div>
          <h3 className="mt-2 text-base font-semibold text-slate-100">{post.title}</h3>
          <p className="mt-1 text-sm text-slate-300 whitespace-pre-wrap line-clamp-4">{post.content}</p>
        </div>
      </div>

      {/* Image */}
      {post.image && (
        <img src={post.image} alt={post.title} className="w-full max-h-72 object-cover" />
      )}

      {/* Action bar */}
      <div className="flex items-center gap-5 border-t border-white/10 px-5 py-3">
        <button type="button" onClick={() => onLike(post.id)}
          className={`flex items-center gap-1.5 text-sm font-semibold transition ${
            post.likedByMe ? "text-rose-400" : "text-slate-400 hover:text-rose-400"
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4"
            fill={post.likedByMe ? "currentColor" : "none"}
            stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
          </svg>
          {post.likeCount}
        </button>

        <button type="button" onClick={() => setShowComments((v) => !v)}
          className={`flex items-center gap-1.5 text-sm font-semibold transition ${
            showComments ? "text-brand-400" : "text-slate-400 hover:text-brand-400"
          }`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-4 w-4">
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
          </svg>
          {post.commentCount} {showComments ? "Hide" : "Comments"}
        </button>
      </div>

      {/* Comments */}
      {showComments && (
        <div className="px-5 pb-5">
          <CommentSection
            postId={post.id}
            currentUserId={currentUserId}
            isAdmin={isAdmin}
            onCountChange={(delta) => onCommentCountChange(post.id, delta)}
          />
        </div>
      )}
    </article>
  );
}

// ─── Community Page ───────────────────────────────────────────────────────────

export default function Community() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "ADMIN";
  const currentUserId = user?.id ?? "";

  const [posts, setPosts] = useState<Post[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [likingId, setLikingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .get<PaginatedResponse<Post>>(`/api/community/posts?page=${page}&limit=${POSTS_PER_PAGE}`)
      .then((res) => {
        setPosts(res.data.data);
        setTotal(res.data.total);
        setTotalPages(res.data.totalPages);
      })
      .catch(() => setError("Failed to load posts."))
      .finally(() => setLoading(false));
  }, [page]);

  async function handleLike(id: string) {
    if (likingId) return;
    setLikingId(id);
    setPosts((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, likedByMe: !p.likedByMe, likeCount: p.likedByMe ? p.likeCount - 1 : p.likeCount + 1 }
          : p
      )
    );
    try {
      const res = await api.post<{ likedByMe: boolean; likeCount: number }>(`/api/community/posts/${id}/like`);
      setPosts((prev) => prev.map((p) => p.id === id ? { ...p, ...res.data } : p));
    } catch {
      // Revert optimistic update
      setPosts((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, likedByMe: !p.likedByMe, likeCount: p.likedByMe ? p.likeCount - 1 : p.likeCount + 1 }
            : p
        )
      );
    } finally {
      setLikingId(null);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await api.delete(`/api/community/posts/${id}`);
      setPosts((prev) => prev.filter((p) => p.id !== id));
      setTotal((t) => t - 1);
    } catch {
      setError("Failed to delete post.");
    } finally {
      setDeletingId(null);
    }
  }

  function handleCreateSuccess(post: Post) {
    setCreateOpen(false);
    setPosts((prev) => [post, ...prev]);
    setTotal((t) => t + 1);
  }

  function handleEditSuccess(updated: Post) {
    setEditingPost(null);
    setPosts((prev) => prev.map((p) => p.id === updated.id ? { ...p, ...updated } : p));
  }

  function handleCommentCountChange(postId: string, delta: number) {
    setPosts((prev) =>
      prev.map((p) => p.id === postId ? { ...p, commentCount: Math.max(0, p.commentCount + delta) } : p)
    );
  }

  return (
    <>
      <section className="mx-auto flex w-full max-w-3xl flex-col gap-8">
        <header className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold text-slate-100">Community</h1>
            <p className="text-slate-300">
              {isAdmin
                ? "Moderate discussions and manage community posts."
                : "Share updates, ask questions, and connect with peers."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="shrink-0 rounded-2xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110"
          >
            + New Post
          </button>
        </header>

        {error && (
          <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {error}
          </p>
        )}

        {loading ? (
          <p className="text-slate-400">Loading posts…</p>
        ) : posts.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-white/5 px-8 py-16 text-center">
            <p className="text-slate-400">No posts yet. Be the first to post!</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-5">
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUserId={currentUserId}
                  isAdmin={isAdmin}
                  onLike={handleLike}
                  onDelete={handleDelete}
                  onEdit={setEditingPost}
                  onCommentCountChange={handleCommentCountChange}
                  deleting={deletingId === post.id}
                />
              ))}
            </div>
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              limit={POSTS_PER_PAGE}
              onChange={setPage}
            />
          </>
        )}
      </section>

      {createOpen && (
        <PostModal onClose={() => setCreateOpen(false)} onSuccess={handleCreateSuccess} />
      )}
      {editingPost && (
        <PostModal post={editingPost} onClose={() => setEditingPost(null)} onSuccess={handleEditSuccess} />
      )}
    </>
  );
}
