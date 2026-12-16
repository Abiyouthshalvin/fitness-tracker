import { useEffect, useState } from "react";
import { Link } from "react-router";
import { plan } from "../data/workouts";
import { nextDay, suggest } from "../utils/suggest";
import { useWorkouts } from "../hooks/useWorkouts";
import { api } from "../api";

function Card({ title, items, onRemove, onToggle, readOnly = false, children }) {
  return (
    <section
      className={`rounded-2xl border p-5 backdrop-blur-md ${
        readOnly ? "border-white/10 bg-white/5" : "border-white/20 bg-white/10"
      }`}
    >
      <h2 className="mb-3 text-lg font-semibold capitalize text-orange-300">{title}</h2>
      {items.length === 0 && <p>No exercises to show.</p>}

      {items.map((e) => (
        <div key={e.name} className="border-b border-white/10 py-3 last:border-0">
          <div className="flex items-center justify-between gap-3">
            <p className="font-medium">{e.name}</p>
            <span className="shrink-0">
              {e.sets} × {e.reps} {e.weight != null ? `@ ${e.weight} kg` : "(start light)"}
            </span>
          </div>

          {(onToggle || onRemove || readOnly) && (
            <div className="mt-2 flex items-center justify-between gap-3">
              {onToggle ? (
                <button
                  type="button"
                  onClick={() => onToggle(e.name, !e.done)}
                  aria-pressed={e.done === true}
                  className={`rounded-lg px-3 py-1 text-sm font-semibold ${
                    e.done
                      ? "bg-green-600 text-white hover:bg-green-700"
                      : "border border-white/30 hover:bg-white/10"
                  }`}
                >
                  {e.done ? "Completed ✅" : "Mark as completed"}
                </button>
              ) : readOnly ? (
                <span className="text-sm text-gray-300">
                  {e.done ? "✅ Completed" : "⏳ Not completed"}
                </span>
              ) : (
                <span />
              )}

              {onRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(e.name)}
                  aria-label={`Remove ${e.name}`}
                  className="rounded px-2 py-1 text-sm text-red-300 hover:bg-white/10"
                >
                  Remove
                </button>
              )}
            </div>
          )}
        </div>
      ))}

      {children}
    </section>
  );
}

export default function Home() {
  const { history, setHistory, error } = useWorkouts();
  const [hidden, setHidden] = useState([]);
  const [today, setToday] = useState(() => new Date().toDateString());

  // switch to the new day automatically at midnight
  useEffect(() => {
    const midnight = new Date();
    midnight.setHours(24, 0, 1, 0);
    const id = setTimeout(() => setToday(new Date().toDateString()), midnight - Date.now());
    return () => clearTimeout(id);
  }, [today]);

  if (error) return <p>{error}</p>;
  if (!history) return <p>Loading...</p>;

  const byDate = (a, b) => new Date(a.date) - new Date(b.date);
  const dayOf = (w) => new Date(w.date).toDateString();

  // today's sessions can be changed
  const todays = history.filter((w) => dayOf(w) === today).sort(byDate);
  const nextSession = todays.length ? Math.max(...todays.map((w) => w.session ?? 1)) + 1 : 1;

  // the most recent earlier day is shown read-only
  const earlier = history.filter((w) => dayOf(w) !== today);
  const earlierDate = earlier.length ? dayOf(earlier[0]) : null;
  const earlierSessions = earlier.filter((w) => dayOf(w) === earlierDate).sort(byDate);

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const earlierLabel = earlierDate === yesterday.toDateString() ? "Yesterday" : earlierDate;

  const day = nextDay(history[0]?.day);
  const suggestions = plan[day]
    .map((ex) => suggest(ex, history))
    .filter((ex) => !hidden.includes(ex.name));

  const path = (id, name) => `/workouts/${id}/exercises/${encodeURIComponent(name)}`;

  const updateWorkout = (id, change) =>
    setHistory((list) =>
      list
        .map((w) => (w._id === id ? { ...w, exercises: change(w.exercises) } : w))
        .filter((w) => w.exercises.length > 0)
    );

  async function removeSaved(id, name) {
    if (!window.confirm(`Remove ${name} from this session?`)) return;
    try {
      await api(path(id, name), { method: "DELETE" });
      updateWorkout(id, (list) => list.filter((e) => e.name !== name));
    } catch (err) {
      alert(err.message);
    }
  }

  async function toggleDone(id, name, done) {
    try {
      await api(path(id, name), { method: "PATCH", body: JSON.stringify({ done }) });
      updateWorkout(id, (list) => list.map((e) => (e.name === name ? { ...e, done } : e)));
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <>
      {todays.map((w, i) => (
        <Card
          key={w._id}
          title={`Today · Session ${w.session ?? i + 1} · ${w.day} day`}
          items={w.exercises}
          onRemove={(name) => removeSaved(w._id, name)}
          onToggle={(name, done) => toggleDone(w._id, name, done)}
        />
      ))}

      {/* the new session is always open and ready */}
      <Card
        title={`Today · Session ${nextSession} · ${day} day`}
        items={suggestions}
        onRemove={(name) => setHidden([...hidden, name])}
      >
        <Link
          to="/workout"
          className="mt-3 block rounded-lg bg-orange-600 p-3 text-center font-semibold"
        >
          Start session {nextSession}
        </Link>
      </Card>

      {earlierSessions.map((w, i) => (
        <Card
          key={w._id}
          readOnly
          title={`${earlierLabel} · Session ${w.session ?? i + 1} · ${w.day} day`}
          items={w.exercises}
        />
      ))}
    </>
  );
}