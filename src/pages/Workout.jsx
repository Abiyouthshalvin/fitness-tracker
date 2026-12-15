import { useState } from "react";
import { useNavigate } from "react-router";
import { exerciseLibrary } from "../data/exercises";
import { nextDay } from "../utils/suggest";
import { useWorkouts } from "../hooks/useWorkouts";
import { api } from "../api";

const inputClass = "mt-1 w-full rounded-lg border border-white/30 bg-white/10 p-2 text-white";
const boxClass = "rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md";
const libraryNames = Object.values(exerciseLibrary).flat();
const imageFor = (name) => `/exercises/${name.toLowerCase().replace(/ /g, "-")}.jpg`;

function WorkoutForm({ history }) {
  const navigate = useNavigate();
  const past = history.flatMap((w) => w.exercises);
  const isToday = (d) => new Date(d).toDateString() === new Date().toDateString();
  const todays = history.filter((w) => isToday(w.date));
  const session = todays.length ? Math.max(...todays.map((w) => w.session ?? 1)) + 1 : 1;
  const [day, setDay] = useState(() => nextDay(history[0]?.day));
  const [selected, setSelected] = useState({});
  const [others, setOthers] = useState(() => [
    ...new Set(past.map((e) => e.name).filter((n) => !libraryNames.includes(n))),
  ]);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);

  const groups = { ...exerciseLibrary, ...(others.length && { Other: others }) };

  function toggle(name) {
    const copy = { ...selected };
    if (copy[name]) delete copy[name];
    else {
      const last = past.find((e) => e.name === name);
      copy[name] = { sets: last?.sets ?? 3, reps: last?.reps ?? 10, weight: last?.weight ?? "" };
    }
    setSelected(copy);
  }

  const change = (name, key, value) =>
    setSelected({ ...selected, [name]: { ...selected[name], [key]: value } });

  function addCustom() {
    const name = newName.trim();
    if (!name) return;
    const exists = [...libraryNames, ...others].some((n) => n.toLowerCase() === name.toLowerCase());
    if (exists) return alert("That exercise is already in the list");
    setOthers([...others, name]);
    setNewName("");
  }

  async function save(e) {
    e.preventDefault();
    const exercises = Object.entries(selected).map(([name, v]) => ({
      name,
      sets: Number(v.sets),
      reps: Number(v.reps),
      weight: Number(v.weight),
      done: false,
    }));
    if (exercises.length === 0) return alert("Choose at least one exercise");

    setSaving(true);
    try {
      await api("/workouts", { method: "POST", body: JSON.stringify({ day, exercises, session }) });
      navigate("/");
    } catch (err) {
      alert(err.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <h2 className="text-xl font-semibold text-orange-300">Session {session}</h2>
      <label className="block">
        Workout day
        <select value={day} onChange={(e) => setDay(e.target.value)} className={inputClass}>
          {["push", "pull", "legs"].map((d) => (
            <option key={d} value={d} className="text-black">{d.toUpperCase()}</option>
          ))}
        </select>
      </label>

      {Object.entries(groups).map(([category, names]) => (
        <section key={category} className={boxClass}>
          <h2 className="mb-2 text-lg font-semibold text-orange-300">{category}</h2>

          {names.map((name) => (
            <div key={name} className="border-b border-white/10 py-3 last:border-0">
              <div className="flex items-center gap-3">
                {libraryNames.includes(name) && (
                  <img
                    src={imageFor(name)}
                    alt={name}
                    loading="lazy"
                    onError={(e) => (e.currentTarget.style.display = "none")}
                    className="h-16 w-24 shrink-0 rounded-lg object-cover"
                  />
                )}
                <span className="flex-1">{name}</span>
                <button
                  type="button"
                  onClick={() => toggle(name)}
                  className={`shrink-0 rounded-lg px-3 py-1 text-sm ${
                    selected[name] ? "bg-green-600" : "border border-white/30"
                  }`}
                >
                  {selected[name] ? "Added ✓" : "+ Add"}
                </button>
              </div>

              {selected[name] && (
                <div className="mt-3 grid grid-cols-3 gap-3">
                  {[["sets", "Sets", 1, 1], ["reps", "Reps", 1, 1], ["weight", "Kg", 0, 0.5]].map(
                    ([key, label, min, step]) => (
                      <label key={key} className="text-sm">
                        {label}
                        <input
                          type="number"
                          required
                          min={min}
                          step={step}
                          value={selected[name][key]}
                          onChange={(e) => change(name, key, e.target.value)}
                          className={inputClass}
                        />
                      </label>
                    )
                  )}
                </div>
              )}
            </div>
          ))}
        </section>
      ))}

      <div className="flex gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCustom())}
          placeholder="Other exercise name"
          aria-label="Other exercise name"
          className={inputClass}
        />
        <button type="button" onClick={addCustom} className="mt-1 shrink-0 rounded-lg border border-white/30 px-3">
          Add new
        </button>
      </div>

      <button disabled={saving} className="w-full rounded-lg bg-orange-600 p-3 font-semibold disabled:opacity-50">
        {saving ? "Saving..." : `Save workout (${Object.keys(selected).length})`}
      </button>
    </form>
  );
}

export default function Workout() {
  const { history, error } = useWorkouts();
  if (error) return <p>{error}</p>;
  if (!history) return <p>Loading...</p>;
  return <WorkoutForm history={history} />;
}