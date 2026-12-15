import { useEffect, useState } from "react";
import { foods } from "../data/foods";
import { api } from "../api";

const box = "rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md";
const input = "w-full rounded-lg border border-white/30 bg-white/10 p-2 text-white";

export default function Food() {
  const [meals, setMeals] = useState([]);
  const [goal, setGoal] = useState(2000);
  const [form, setForm] = useState({ name: "", kcal: "" });
  const [vegOnly, setVegOnly] = useState(false);
  const [avoid, setAvoid] = useState([]);

  useEffect(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    api(`/meals?from=${start.toISOString()}`).then(setMeals).catch((e) => alert(e.message));
    api("/profile").then((p) => setGoal(p.calorieGoal)).catch((e) => alert(e.message));
  }, []);

  const total = meals.reduce((sum, m) => sum + m.kcal, 0);
  const suggestions = foods
    .filter((f) => f.kcal <= goal - total)
    .filter((f) => !vegOnly || f.veg)
    .filter((f) => !f.allergens.some((a) => avoid.includes(a)))
    .slice(0, 3);

  async function add(name, kcal) {
    try {
      const meal = await api("/meals", { method: "POST", body: JSON.stringify({ name, kcal }) });
      setMeals((list) => [...list, meal]);
      return true;
    } catch (e) {
      alert(e.message);
      return false;
    }
  }

  async function remove(id) {
    try {
      await api(`/meals/${id}`, { method: "DELETE" });
      setMeals((list) => list.filter((m) => m._id !== id));
    } catch (e) {
      alert(e.message);
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (await add(form.name, Number(form.kcal))) setForm({ name: "", kcal: "" });
  }

  async function saveGoal(e) {
    e.preventDefault();
    const value = Number(new FormData(e.target).get("goal"));
    try {
      await api("/profile", { method: "PUT", body: JSON.stringify({ calorieGoal: value }) });
      setGoal(value);
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <>
      <section className={box}>
        <h2 className="text-lg font-semibold text-orange-300">
          Today: {total} / {goal} kcal
        </h2>
        <progress value={total} max={goal} className="mt-2 w-full accent-orange-500" />
        <form onSubmit={saveGoal} className="mt-3 flex gap-2">
          <input
            key={goal}
            name="goal"
            type="number"
            min="1200"
            max="6000"
            step="1"
            required
            defaultValue={goal}
            aria-label="Daily calorie goal"
            className={input}
          />
          <button className="shrink-0 rounded-lg border border-white/30 px-3">Set goal</button>
        </form>
      </section>

      <form onSubmit={submit} className={`${box} space-y-3`}>
        <input
          required
          placeholder="Food name"
          aria-label="Food name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className={input}
        />
        <input
          required
          type="number"
          min="1"
          placeholder="Calories"
          aria-label="Calories"
          value={form.kcal}
          onChange={(e) => setForm({ ...form, kcal: e.target.value })}
          className={input}
        />
        <button className="w-full rounded-lg bg-orange-600 p-3 font-semibold">Add food</button>
      </form>

      <section className={box}>
        <h2 className="mb-2 font-semibold text-orange-300">Eaten today</h2>
        {meals.length === 0 && <p>Nothing added yet.</p>}
        {meals.map((m) => (
          <div key={m._id} className="flex justify-between gap-3 py-1">
            <span className="flex-1">{m.name}</span>
            <span>{m.kcal} kcal</span>
            <button onClick={() => remove(m._id)} className="text-sm text-red-300">
              Remove
            </button>
          </div>
        ))}
      </section>

      <section className={box}>
        <h2 className="mb-2 font-semibold text-orange-300">Suggested food</h2>
        <div className="mb-3 flex flex-wrap gap-4 text-sm">
          <label>
            <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} /> Veg only
          </label>
          {["egg", "milk", "gluten"].map((a) => (
            <label key={a}>
              <input
                type="checkbox"
                checked={avoid.includes(a)}
                onChange={() => setAvoid(avoid.includes(a) ? avoid.filter((x) => x !== a) : [...avoid, a])}
              />{" "}
              No {a}
            </label>
          ))}
        </div>
        {suggestions.length === 0 && <p>No listed foods match right now.</p>}
        {suggestions.map((f) => (
          <div key={f.name} className="flex justify-between gap-3 py-1">
            <span className="flex-1">{f.name}</span>
            <span>{f.kcal} kcal</span>
            <button onClick={() => add(f.name, f.kcal)} className="text-sm text-green-300">
              Add
            </button>
          </div>
        ))}
      </section>
    </>
  );
}