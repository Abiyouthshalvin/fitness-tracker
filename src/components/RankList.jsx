import { useEffect, useState } from "react";
import { exerciseLibrary } from "../data/exercises";
import { api } from "../api";

const box = "rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md";
const icons = { 1: "🥇", 2: "🥈", 3: "🥉" };

export default function RankList() {
  const [ranks, setRanks] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/ranks").then(setRanks).catch((e) => setError(e.message));
  }, []);

  if (error) return <p>{error}</p>;
  if (!ranks) return <p>Loading ranks...</p>;

  const known = Object.values(exerciseLibrary).flat();
  const groups = Object.entries(exerciseLibrary).map(([category, names]) => [
    category,
    ranks.filter((r) => names.includes(r.exercise)),
  ]);

  const other = ranks.filter((r) => !known.includes(r.exercise));
  if (other.length > 0) groups.push(["Other", other]);

  const shown = groups.filter(([, list]) => list.length > 0);

  return (
    <section className={box}>
      <h2 className="mb-3 text-lg font-semibold text-orange-300">My ranks</h2>

      {shown.length === 0 && <p>Complete a lift on the Home page to get ranked.</p>}

      {shown.map(([category, list]) => (
        <div key={category} className="mb-4 last:mb-0">
          <h3 className="mb-1 font-semibold">{category}</h3>
          {[...list]
            .sort((a, b) => a.rank - b.rank)
            .map((r) => (
              <div key={r.exercise} className="flex items-center justify-between gap-3 py-1">
                <span className="min-w-0 flex-1">
                  {r.exercise}
                  <span className="block text-sm text-gray-300">
                    {r.best} kg × {r.reps} {r.reps === 1 ? "rep" : "reps"}
                  </span>
                </span>
                <span className="shrink-0 text-right font-bold">
                  {r.medal && icons[r.rank]} #{r.rank}{" "}
                  <span className="text-sm font-normal text-gray-300">of {r.total}</span>
                </span>
              </div>
            ))}
        </div>
      ))}
    </section>
  );
}