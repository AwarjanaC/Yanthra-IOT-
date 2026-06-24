import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="border-t border-white/10 pt-12 pb-8">
      <div className="mx-auto w-full max-w-7xl px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-4">
          {/* Brand */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-500/40 bg-teal-500/10">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-4 w-4 text-teal-400">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 002.25-2.25V6.75a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 6.75v10.5a2.25 2.25 0 002.25 2.25zm.75-12h9v9h-9v-9z" />
                </svg>
              </div>
              <span className="text-base font-bold text-teal-400">Yanthra</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              Empowering the next generation of IoT innovators
            </p>
          </div>

          {/* Platform */}
          <div className="flex flex-col gap-4">
            <p className="text-sm font-semibold text-teal-400">Platform</p>
            <ul className="flex flex-col gap-2.5">
              {[
                { label: "Learning", to: "/tutorials" },
                { label: "Marketplace", to: "/marketplace" },
                { label: "Innovation Hub", to: "/blogs" },
              ].map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-sm text-slate-400 transition hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div className="flex flex-col gap-4">
            <p className="text-sm font-semibold text-teal-400">Resources</p>
            <ul className="flex flex-col gap-2.5">
              {[
                { label: "Documentation", to: "/tutorials" },
                { label: "Tutorials", to: "/tutorials" },
                { label: "Community", to: "/user/communities" },
              ].map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-sm text-slate-400 transition hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Access */}
          <div className="flex flex-col gap-4">
            <p className="text-sm font-semibold text-teal-400">Access</p>
            <ul className="flex flex-col gap-2.5">
              <li>
                <Link to="/login" className="text-sm text-slate-400 transition hover:text-white">
                  Student Login
                </Link>
              </li>
              <li>
                <Link to="/login" className="flex items-center gap-1.5 text-sm text-slate-400 transition hover:text-white">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-3.5 w-3.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                  </svg>
                  Admin Portal
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-sm text-slate-400 transition hover:text-white">
                  Contact
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Divider + copyright */}
        <div className="mt-10 border-t border-white/10 pt-6 text-center">
          <p className="text-xs text-slate-500">© 2026 Yanthra. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}