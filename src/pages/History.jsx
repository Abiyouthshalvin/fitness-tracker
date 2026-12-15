import { useEffect, useState } from "react";
import { useWorkouts } from "../hooks/useWorkouts";
import { api } from "../api";

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
}

export default function History() {
  const { history, error } = useWorkouts();
  const [meals, setMeals] = useState(null);
  const [mealError, setMealError] = useState("");

  useEffect(() => {
    api(`/meals?from=${daysAgo(29).toISOString()}`)
      .then(setMeals)
      .catch((e) => setMealError(e.message));
  }, []);

  if (error || mealError) return <p>{error || mealError}</p>;
  if (!history || !meals) return <p>Loading...</p>;

  const days = {};
  const getDay = (date) => {
    const key = new Date(date).toDateString();
    days[key] ??= { workouts: [], meals: [] };
    return days[key];
  };

  history
    .filter((w) => new Date(w.date) >= daysAgo(29))
    .forEach((w) => getDay(w.date).workouts.push(w));
  meals.forEach((m) => getDay(m.date).meals.push(m));

  const list = Object.entries(days).sort(([a], [b]) => new Date(b) - new Date(a));
  if (list.length === 0) return <p>Nothing saved in the last 30 days.</p>;

  return list.map(([date, day]) => {
    const exercises = day.workouts.flatMap((w) =>
      w.exercises.map((e) => ({ ...e, key: `${w._id}-${e.name}`, day: w.day }))
    );
    const completed = exercises.filter((e) => e.done).length;
    const calories = day.meals.reduce((sum, m) => sum + m.kcal, 0);

    return (
      <section key={date} className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md">
        <h2 className="text-lg font-semibold text-orange-300">{date}</h2>
        {exercises.length > 0 && (
          <p className="text-sm">
            {completed === exercises.length
              ? "✅ Workout completed"
              : `⏳ ${completed} of ${exercises.length} exercises completed`}
          </p>
        )}

        <h3 className="mt-3 font-semibold">Workouts</h3>
        {exercises.length === 0 && <p className="text-gray-300">No workout saved</p>}
        {exercises.map((e) => (
          <div key={e.key} className="flex justify-between gap-3 py-1">
            <span className="flex-1">
              {e.done ? "✅" : "⏳"} {e.name} <span className="text-sm capitalize text-gray-300">({e.day})</span>
            </span>
            <span>{e.sets} × {e.reps} @ {e.weight} kg</span>
          </div>
        ))}

        <h3 className="mt-3 font-semibold">Food</h3>
        {day.meals.length === 0 && <p className="text-gray-300">No food added</p>}
        {day.meals.map((m) => (
          <div key={m._id} className="flex justify-between gap-3 py-1">
            <span>{m.name}</span>
            <span>{m.kcal} kcal</span>
          </div>
        ))}

        {day.meals.length > 0 && (
          <p className="mt-3 border-t border-white/20 pt-2 text-right font-bold">
            Total eaten: {calories} kcal
          </p>
        )}
      </section>
    );
  });
}