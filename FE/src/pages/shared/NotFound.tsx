import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="space-y-6 text-center">
      <h1 className="text-3xl font-semibold text-slate-100">Page not found</h1>
      <p className="text-slate-300">
        The page you are looking for does not exist yet.
      </p>
      <Link
        to="/"
        className="inline-flex items-center justify-center rounded-full bg-brand-500 px-5 py-2 text-sm font-semibold text-slate-900"
      >
        Go back home
      </Link>
    </section>
  );
}
