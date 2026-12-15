import { NavLink, Outlet } from "react-router";

const links = [
  ["/", "Home"],
  ["/workout", "Workout"],
  ["/history", "History"],
  ["/food", "Food"],
  ["/progress", "Progress"],
  ["/profile", "Profile"],
  ["/timer", "Timer"],
  ["/streak", "Streak"],
  ["/leaders", "Leaders"],
];

export default function Layout({ user, onLogout }) {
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

      <nav className="mb-6 flex flex-wrap justify-center gap-x-6 gap-y-2">
        {links.map(([to, label]) => (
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

      <main className="mx-auto max-w-md space-y-4">
        <Outlet />
      </main>
    </div>
  );
}