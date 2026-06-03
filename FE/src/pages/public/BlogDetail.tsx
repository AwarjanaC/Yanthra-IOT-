import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../lib/api";

type Blog = {
  id: string;
  title: string;
  content: string;
  coverImage: string | null;
  tags: string[];
  createdAt: string;
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function BlogDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [blog, setBlog] = useState<Blog | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    api
      .get<Blog>(`/api/blogs/${id}`)
      .then((res) => setBlog(res.data))
      .catch((err) => {
        if (axios.isAxiosError(err) && err.response?.status === 404) setNotFound(true);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-3xl pt-8">
        <p className="text-slate-400">Loading…</p>
      </div>
    );
  }

  if (notFound || !blog) {
    return (
      <div className="mx-auto w-full max-w-3xl pt-8 text-center">
        <p className="text-slate-300">Blog not found.</p>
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

  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      {/* Back */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="flex w-fit items-center gap-2 text-sm font-semibold text-slate-400 transition hover:text-slate-100"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
        </svg>
        Back to Blogs
      </button>

      {/* Cover image */}
      {blog.coverImage && (
        <div className="overflow-hidden rounded-3xl">
          <img
            src={blog.coverImage}
            alt={blog.title}
            className="h-72 w-full object-cover"
          />
        </div>
      )}

      {/* Meta */}
      <div className="space-y-4">
        {blog.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {blog.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-brand-500/10 px-3 py-1 text-xs font-semibold text-brand-500"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
        <h1 className="text-3xl font-semibold leading-snug text-slate-100">{blog.title}</h1>
        <p className="text-sm text-slate-500">{formatDate(blog.createdAt)}</p>
      </div>

      {/* Divider */}
      <div className="border-t border-white/10" />

      {/* Content */}
      <div className="whitespace-pre-wrap leading-relaxed text-slate-300">
        {blog.content}
      </div>
    </article>
  );
}
