import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { api } from "../api";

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
  ["/ai", "AI Coach", "🤖"],
];

const all = [...main, ...more];

const medalTypes = [
  [1, "🥇", "gold"],
  [2, "🥈", "silver"],
  [3, "🥉", "bronze"],
];

function Medals({ medals, className = "" }) {
  const shown = medalTypes.filter(([rank]) => medals.some((m) => m.rank === rank));
  if (shown.length === 0) return null;

  return (
    <span className={`inline-flex items-center gap-2 text-base font-normal ${className}`}>
      {shown.map(([rank, icon, name]) => {
        const list = medals.filter((m) => m.rank === rank);
        return (
          <span
            key={rank}
            role="img"
            aria-label={`${list.length} ${name} ${list.length > 1 ? "medals" : "medal"}`}
            title={list.map((m) => m.exercise).join(", ")}
          >
            {icon}
            {list.length > 1 && <span className="text-sm"> ×{list.length}</span>}
          </span>
        );
      })}
    </span>
  );
}

export default function Layout({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const [medals, setMedals] = useState([]);
  const { pathname } = useLocation();
  const inMore = more.some(([to]) => pathname === to);
  const title = all.find(([to]) => to === pathname)?.[1] ?? "";
  const displayName = user.name || user.email.split("@")[0];

  // refresh the medals whenever you change page
  useEffect(() => {
    let ignore = false;
    api("/medals")
      .then((data) => !ignore && setMedals(data))
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [pathname]);

  // close the phone "More" menu with the Escape key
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
      className="min-h-screen bg-slate-900 bg-cover bg-center text-white md:flex"
      style={{
        backgroundImage:
          "linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url('/gym-bg.jpg')",
      }}
    >
      {/* desktop: left sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/10 bg-black/40 p-5 backdrop-blur md:sticky md:top-0 md:flex md:h-screen">
        <p className="text-2xl font-bold">
          FitTrack <span aria-hidden="true">💪</span>
        </p>

        <nav aria-label="Main" className="mt-8 flex flex-1 flex-col gap-1 overflow-y-auto">
          {all.map(([to, label, icon]) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 ${
                  isActive
                    ? "bg-orange-600/25 font-semibold text-orange-300"
                    : "text-gray-300 hover:bg-white/10"
                }`
              }
            >
              <span aria-hidden="true" className="w-6 text-center text-lg">{icon}</span>
              {label}
            </NavLink>
          ))}
          <div className="border-t border-white/20 pt-2 mt-2">
            <p className="text-xs text-gray-500 uppercase mb-1 px-3">More</p>
            {more.map(([to, label, icon]) =>
              main.find(([mTo]) => mTo === to) ? null : (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                      isActive
                        ? "bg-orange-600/25 font-semibold text-orange-300"
                        : "text-gray-300 hover:bg-white/10"
                    }`
                  }
                >
                  <span aria-hidden="true" className="w-6 text-center text-base">{icon}</span>
                  {label}
                </NavLink>
              )
            )}
          </div>
        </nav>

        <div className="mt-4 border-t border-white/10 pt-4">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-600 font-bold"
            >
              {displayName[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold">{displayName}</p>
              <Medals medals={medals} />
              <p className="truncate text-sm text-gray-400">{user.email}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="mt-3 w-full rounded-lg border border-white/30 px-3 py-2 hover:bg-white/10"
          >
            Log out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 p-4 md:p-8">
        {/* phone: greeting, medals and log out */}
        <header className="mb-4 flex items-center justify-between gap-3 md:hidden">
          <h1 className="flex min-w-0 items-center text-2xl font-bold">
            <span className="truncate">Hi, {displayName}</span>
            <Medals medals={medals} className="ml-2 shrink-0" />
          </h1>
          <button onClick={onLogout} className="shrink-0 rounded-lg border border-white/30 px-3 py-2">
            Log out
          </button>
        </header>

        {/* desktop: page title */}
        <header className="mx-auto mb-6 hidden max-w-3xl md:block">
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="text-gray-300">
            Hi, {displayName}
            <Medals medals={medals} className="ml-2" />
          </p>
        </header>

        <main className="mx-auto max-w-md space-y-4 pb-24 md:max-w-3xl md:pb-8">
          <Outlet />
        </main>
      </div>

      {/* phone: bottom tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-white/20 bg-slate-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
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
        <div className="fixed inset-0 z-30 md:hidden" role="dialog" aria-modal="true" aria-label="More pages">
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