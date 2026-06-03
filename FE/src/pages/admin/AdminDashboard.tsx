import { useEffect, useState } from "react";
import api from "../../lib/api";

type Stats = {
  users: { total: number; newThisMonth: number };
  tutorials: { total: number; inProgress: number; completed: number };
  blogs: { total: number };
  marketplace: { pending: number; approved: number; rejected: number; total: number };
  community: { posts: number; comments: number; likes: number };
};

function StatCard({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-white/10 bg-white/5 px-6 py-5">
      <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">{label}</p>
      <p className="text-3xl font-bold text-slate-100">{value}</p>
      {sub && <p className="text-sm text-slate-400">{sub}</p>}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-sm font-semibold uppercase tracking-widest text-slate-500">{children}</h2>;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<Stats>("/api/admin/stats")
      .then((res) => setStats(res.data))
      .catch(() => setError("Failed to load stats."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-slate-400">Loading dashboard…</p>;
  }

  if (error || !stats) {
    return (
      <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
        {error ?? "Unexpected error."}
      </p>
    );
  }

  const completionRate =
    stats.tutorials.inProgress + stats.tutorials.completed > 0
      ? Math.round(
          (stats.tutorials.completed / (stats.tutorials.inProgress + stats.tutorials.completed)) * 100
        )
      : 0;

  return (
    <section className="flex flex-col gap-8">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold text-slate-100">Dashboard</h1>
        <p className="text-slate-400">System overview at a glance.</p>
      </header>

      {/* Users */}
      <div className="flex flex-col gap-3">
        <SectionTitle>Users</SectionTitle>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Users" value={stats.users.total} />
          <StatCard label="New This Month" value={stats.users.newThisMonth} sub="last 30 days" />
        </div>
      </div>

      {/* Tutorials */}
      <div className="flex flex-col gap-3">
        <SectionTitle>Tutorials</SectionTitle>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total Tutorials" value={stats.tutorials.total} />
          <StatCard label="In Progress" value={stats.tutorials.inProgress} sub="active sessions" />
          <StatCard label="Completed" value={stats.tutorials.completed} sub="all time" />
          <StatCard label="Completion Rate" value={`${completionRate}%`} sub="completed / started" />
        </div>
      </div>

      {/* Blogs */}
      <div className="flex flex-col gap-3">
        <SectionTitle>Blogs</SectionTitle>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total Blogs" value={stats.blogs.total} />
        </div>
      </div>

      {/* Marketplace */}
      <div className="flex flex-col gap-3">
        <SectionTitle>Marketplace</SectionTitle>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total Requests" value={stats.marketplace.total} />
          <StatCard label="Pending" value={stats.marketplace.pending} />
          <StatCard label="Approved" value={stats.marketplace.approved} />
          <StatCard label="Rejected" value={stats.marketplace.rejected} />
        </div>
      </div>

      {/* Community */}
      <div className="flex flex-col gap-3">
        <SectionTitle>Community</SectionTitle>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Posts" value={stats.community.posts} />
          <StatCard label="Comments" value={stats.community.comments} />
          <StatCard label="Likes" value={stats.community.likes} />
        </div>
      </div>
    </section>
  );
}
