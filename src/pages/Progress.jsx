import { useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { useWorkouts } from "../hooks/useWorkouts";

const box = "rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md";

export default function Progress() {
  const { history, error } = useWorkouts();
  const [chosen, setChosen] = useState("");

  if (error) return <p>{error}</p>;
  if (!history) return <p>Loading...</p>;

  const names = [...new Set(history.flatMap((w) => w.exercises.map((e) => e.name)))].sort();
  if (names.length === 0) return <p>No workouts yet. Save one on the Workout page.</p>;

  const name = names.includes(chosen) ? chosen : names[0];

  const points = history
    .filter((w) => w.exercises.some((e) => e.name === name))
    .map((w) => ({
      date: new Date(w.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      time: new Date(w.date).getTime(),
      weight: Math.max(...w.exercises.filter((e) => e.name === name).map((e) => e.weight)),
    }))
    .sort((a, b) => a.time - b.time);

  const best = Math.max(...points.map((p) => p.weight));
  const latest = points[points.length - 1].weight;

  return (
    <>
      <label className="block">
        Exercise
        <select
          value={name}
          onChange={(e) => setChosen(e.target.value)}
          className="mt-1 w-full rounded-lg border border-white/30 bg-white/10 p-2 text-white"
        >
          {names.map((n) => (
            <option key={n} value={n} className="text-black">{n}</option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <div className={box}>
          <p className="text-sm text-gray-300">Best lift 🏆</p>
          <p className="text-2xl font-bold">{best} kg</p>
        </div>
        <div className={box}>
          <p className="text-sm text-gray-300">Latest</p>
          <p className="text-2xl font-bold">{latest} kg</p>
        </div>
      </div>

      <section className={box}>
        <h2 className="mb-3 font-semibold text-orange-300">{name}: weight over time</h2>
        {points.length < 2 && (
          <p className="mb-2 text-sm text-gray-300">Save this exercise again to see a line.</p>
        )}
        <div style={{ width: "100%", height: 260 }}>
          <ResponsiveContainer>
            <LineChart data={points} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.15)" />
              <XAxis dataKey="date" stroke="#d1d5db" />
              <YAxis stroke="#d1d5db" unit=" kg" allowDecimals />
              <Tooltip
                contentStyle={{ background: "#0f172a", border: "1px solid #475569", color: "#fff" }}
                formatter={(v) => [`${v} kg`, "Weight"]}
              />
              <Line type="monotone" dataKey="weight" stroke="#fb923c" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
    </>
  );
}