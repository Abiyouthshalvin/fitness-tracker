import { useEffect, useState } from "react";
import { exerciseLibrary } from "../data/exercises";
import { api } from "../api";

const box = "rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md";
const names = Object.values(exerciseLibrary).flat();
const medals = ["🥇", "🥈", "🥉"];

export default function Leaderboard() {
  const [exercise, setExercise] = useState(names[0]);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    setRows(null);
    setError("");

    api(`/leaderboard?exercise=${encodeURIComponent(exercise)}`)
      .then((data) => !ignore && setRows(data))
      .catch((e) => !ignore && setError(e.message));

    return () => {
      ignore = true;
    };
  }, [exercise]);

  return (
    <>
      <label className="block">
        Exercise
        <select
          value={exercise}
          onChange={(e) => setExercise(e.target.value)}
          className="mt-1 w-full rounded-lg border border-white/30 bg-white/10 p-2 text-white"
        >
          {names.map((n) => (
            <option key={n} value={n} className="text-black">{n}</option>
          ))}
        </select>
      </label>

      <section className={box}>
        <h2 className="mb-3 font-semibold text-orange-300">Top performers: {exercise}</h2>

        {error && <p>{error}</p>}
        {!error && !rows && <p>Loading...</p>}
        {rows?.length === 0 && <p>No completed lifts yet. Be the first! 💪</p>}

        {rows?.map((r, i) => (
          <div
            key={i}
            className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 ${
              r.you ? "bg-orange-600/30" : ""
            }`}
          >
            <span className="w-8">{medals[i] ?? `${i + 1}.`}</span>
            <span className="flex-1">
              {r.name} {r.you && <span className="text-sm text-orange-300">(you)</span>}
            </span>
            <span className="text-right">
              <span className="font-bold">{r.best} kg</span>
              <span className="block text-sm text-gray-300">
                × {r.reps} {r.reps === 1 ? "rep" : "reps"}
              </span>
            </span>
          </div>
        ))}
      </section>
    </>
  );
}