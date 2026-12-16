import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";

const main = [
  ["/", "Home", "🏠"],
  ["/workout", "Workout", "🏋️"],
  ["/timer", "Timer", "⏱️"],
  ["/food", "Food", "🍎"],
];

const more = [
  ["/history", "History", "📅"],
  ["/progress", "Progress", "📈"],
  ["/streak", "Streak", "🔥"],
  ["/leaders", "Leaders", "🏆"],
  ["/profile", "Profile", "👤"],
];

const all = [...main, ...more];

export default function Layout({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const inMore = more.some(([to]) => pathname === to);

  // close the "More" menu with the Escape key
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const tab = ({ isActive }) =>
    `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs ${
      isActive ? "font-bold text-orange-300" : "text-gray-300"
    }`;

  return (
    <div
      className="min-h-screen bg-slate-900 bg-cover bg-center p-4 text-white"
      style={{
        backgroundImage:
          "linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url('/gym-bg.jpg')",
      }}
    >
      <header className="mb-4 flex items-center justify-between gap-3">
        <h1 className="min-w-0 truncate text-2xl font-bold">
          Hi, {user.name || user.email.split("@")[0]}
        </h1>
        <button onClick={onLogout} className="shrink-0 rounded-lg border border-white/30 px-3 py-2">
          Log out
        </button>
      </header>

      {/* tablet and desktop: all links in one row */}
      <nav aria-label="Main" className="mb-6 hidden flex-wrap justify-center gap-x-6 gap-y-2 sm:flex">
        {all.map(([to, label]) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) => (isActive ? "font-bold text-orange-300" : "text-gray-300")}
          >
            {label}
          </NavLink>
        ))}
      </nav>

      <main className="mx-auto max-w-md space-y-4 pb-24 sm:pb-4">
        <Outlet />
      </main>

      {/* phone: bottom tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-white/20 bg-slate-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
      >
        {main.map(([to, label, icon]) => (
          <NavLink key={to} to={to} end={to === "/"} className={tab}>
            <span aria-hidden="true" className="text-xl">{icon}</span>
            {label}
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={tab({ isActive: inMore })}
        >
          <span aria-hidden="true" className="text-xl">☰</span>
          More
        </button>
      </nav>

      {/* phone: the "More" menu slides up from the bottom */}
      {open && (
        <div className="fixed inset-0 z-30 sm:hidden" role="dialog" aria-modal="true" aria-label="More pages">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/60"
          />
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-white/20 bg-slate-900 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <div className="grid grid-cols-3 gap-3">
              {more.map(([to, label, icon]) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `flex flex-col items-center gap-1 rounded-xl border p-4 text-sm ${
                      isActive
                        ? "border-orange-400 text-orange-300"
                        : "border-white/20 text-white"
                    }`
                  }
                >
                  <span aria-hidden="true" className="text-2xl">{icon}</span>
                  {label}
                </NavLink>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-3 w-full rounded-lg border border-white/30 p-3"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}