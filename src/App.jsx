import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import { API } from "./config";
import AuthForm from "./components/AuthForm";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Workout from "./pages/Workout";
import History from "./pages/History";
import Food from "./pages/Food";
import Progress from "./pages/Progress";
import Timer from "./pages/Timer";
import Streak from "./pages/Streak";
import Leaderboard from "./pages/Leaderboard";
import Profile from "./pages/Profile";
import AiWorkoutPlan from "./pages/AiWorkoutPlan";
import AiMealLogger from "./pages/AiMealLogger";
import AiInsights from "./pages/AiInsights";

// returns the saved login only if it exists and hasn't expired
function readUser() {
  try {
    const saved = JSON.parse(localStorage.getItem("user"));
    const payload = saved.token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    if (exp * 1000 > Date.now()) return saved;
  } catch {
    // missing or damaged login
  }
  localStorage.removeItem("user");
  return null;
}

export default function App() {
  const [user, setUser] = useState(readUser);

  async function login(form) {
    const path = form.name ? "signup" : "login";

    try {
      const res = await fetch(`${API}/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) return alert(data.message);

      localStorage.setItem("user", JSON.stringify(data));
      setUser(data);
    } catch (err) {
      console.error(err);
      alert("Request failed. Press F12 and check the Console.");
    }
  }

  function logout() {
    localStorage.removeItem("user");
    setUser(null);
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/" replace /> : <AuthForm key="login" onSubmit={login} />}
        />
        <Route
          path="/signup"
          element={user ? <Navigate to="/" replace /> : <AuthForm key="signup" isSignup onSubmit={login} />}
        />

        {/* every page below needs a login */}
        <Route
          element={user ? <Layout user={user} onLogout={logout} /> : <Navigate to="/login" replace />}
        >
          <Route path="/" element={<Home />} />
          <Route path="/workout" element={<Workout />} />
          <Route path="/history" element={<History />} />
          <Route path="/food" element={<Food />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/timer" element={<Timer />} />
          <Route path="/streak" element={<Streak />} />
          <Route path="/leaders" element={<Leaderboard />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/ai" element={<AiInsights />} />
          <Route path="/ai/workout-plan" element={<AiWorkoutPlan />} />
          <Route path="/ai/meal-logger" element={<AiMealLogger />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}