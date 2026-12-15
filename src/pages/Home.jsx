import { useState } from "react";
import { Link } from "react-router";
import { plan } from "../data/workouts";
import { nextDay, suggest } from "../utils/suggest";
import { useWorkouts } from "../hooks/useWorkouts";
import { api } from "../api";

function Card({ title, items, onRemove, onToggle }) {
  return (
    <section className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md">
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
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={() => onRemove(e.name)}
              aria-label={`Remove ${e.name}`}
              className="rounded px-2 py-1 text-sm text-red-300 hover:bg-white/10"
            >
              Remove
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}

export default function Home() {
  const { history, setHistory, error } = useWorkouts();
  const [hidden, setHidden] = useState([]);

  if (error) return <p>{error}</p>;
  if (!history) return <p>Loading...</p>;

  const last = history[0];
  const day = nextDay(last?.day);
  const suggestions = plan[day]
    .map((ex) => suggest(ex, history))
    .filter((ex) => !hidden.includes(ex.name));

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const lastDate = last && new Date(last.date).toDateString();
  const trainedToday = lastDate === new Date().toDateString();
  const when =
    trainedToday ? "Today"
    : lastDate === yesterday.toDateString() ? "Yesterday"
    : lastDate;

  // every session from the most recent workout day, oldest first
  const sessions = last
    ? history
        .filter((w) => new Date(w.date).toDateString() === lastDate)
        .sort((a, b) => new Date(a.date) - new Date(b.date))
    : [];

  const nextSession = trainedToday ? Math.max(...sessions.map((w) => w.session ?? 1)) + 1 : 1;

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
      {sessions.map((w, i) => (
        <Card
          key={w._id}
          title={`${when} · Session ${w.session ?? i + 1} · ${w.day} day`}
          items={w.exercises}
          onRemove={(name) => removeSaved(w._id, name)}
          onToggle={(name, done) => toggleDone(w._id, name, done)}
        />
      ))}

      <Link
        to="/workout"
        className="block rounded-lg bg-orange-600 p-3 text-center font-semibold"
      >
        + {trainedToday ? `Start session ${nextSession}` : "Start today's workout"}
      </Link>

      <Card
        title={`${trainedToday ? "Next session" : "Today's suggestion"} · ${day} day`}
        items={suggestions}
        onRemove={(name) => setHidden([...hidden, name])}
      />
    </>
  );
}