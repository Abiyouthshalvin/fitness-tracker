import { useEffect, useState } from "react";
import { api } from "../api";

const box = "rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md";

// one number per calendar day in your own time zone
const dayIndex = (date) => {
  const d = new Date(date);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
};

export default function Streak() {
  const [dates, setDates] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/streak").then(setDates).catch((e) => setError(e.message));
  }, []);

  if (error) return <p>{error}</p>;
  if (!dates) return <p>Loading...</p>;

  const days = new Set(dates.map(dayIndex));
  const today = dayIndex(new Date());

  // the streak stays alive if you haven't trained yet today
  let current = 0;
  for (let c = days.has(today) ? today : today - 1; days.has(c); c--) current++;

  let longest = 0;
  let run = 0;
  let prev = null;
  [...days]
    .sort((a, b) => a - b)
    .forEach((d) => {
      run = prev !== null && d === prev + 1 ? run + 1 : 1;
      longest = Math.max(longest, run);
      prev = d;
    });

  const cells = Array.from({ length: 28 }, (_, i) => today - 27 + i);
  const trained = cells.filter((d) => days.has(d)).length;

  let message = "Complete a workout to start your streak 💪";
  if (current > 0) {
    message = days.has(today)
      ? "You trained today. Great job! 🔥"
      : "Complete a workout today to keep your streak going!";
  }

  return (
    <>
      <section className={`${box} text-center`}>
        <p className="text-sm text-gray-300">Current streak</p>
        <p className="text-6xl font-bold text-orange-300">
          {current} <span className="text-2xl">{current === 1 ? "day" : "days"}</span>
        </p>
        <p className="mt-2">{message}</p>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div className={`${box} text-center`}>
          <p className="text-sm text-gray-300">Longest streak</p>
          <p className="text-2xl font-bold">{longest} days</p>
        </div>
        <div className={`${box} text-center`}>
          <p className="text-sm text-gray-300">Last 28 days</p>
          <p className="text-2xl font-bold">{trained} trained</p>
        </div>
      </section>

      <section className={box}>
        <h2 className="mb-3 font-semibold text-orange-300">Last 28 days</h2>
        <div className="grid grid-cols-7 gap-2">
          {cells.map((d) => (
            <div
              key={d}
              title={new Date(d * 86400000).toUTCString().slice(0, 16)}
              className={`flex h-10 items-center justify-center rounded-lg text-sm ${
                days.has(d) ? "bg-orange-600 font-bold" : "border border-white/20 text-gray-300"
              } ${d === today ? "ring-2 ring-white" : ""}`}
            >
              {new Date(d * 86400000).getUTCDate()}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}