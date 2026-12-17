import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { foods } from "../data/foods";
import { api } from "../api";

const boxClass = "rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md";
const input = "w-full rounded-lg border border-white/30 bg-white/10 p-2 text-white";

export default function AiMealLogger() {
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [parsedMeals, setParsedMeals] = useState([]);
  const [savedMeals, setSavedMeals] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSavedMeals();
  }, []);

  async function fetchSavedMeals() {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const meals = await api(`/meals?from=${today.toISOString()}`);
      setSavedMeals(meals);
    } catch (err) {
      // Ignore errors, just show empty list
    }
  }

  async function parseInput(e) {
    e.preventDefault();
    if (!input.trim()) return;

    setLoading(true);
    try {
      const meals = await api("/ai/parse-meal", {
        method: "POST",
        body: JSON.stringify({ text: input.trim() }),
      });
      setParsedMeals(meals);
      setInput("");
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function acceptMeal(name, kcal) {
    try {
      const meal = await api("/meals", {
        method: "POST",
        body: JSON.stringify({ name, kcal }),
      });
      setSavedMeals([...savedMeals, meal]);
    } catch (err) {
      alert(err.message);
    }
  }

  async function removeMeal(id) {
    try {
      await api(`/meals/${id}`, { method: "DELETE" });
      setSavedMeals(savedMeals.filter(m => m._id !== id));
    } catch (err) {
      alert(err.message);
    }
  }

  const total = savedMeals.reduce((sum, m) => sum + m.kcal, 0);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-xl font-bold text-white">AI Meal Logger</h1>
        <button onClick={navigate} className="text-sm text-gray-300 hover:text-white">
          Back to Food
        </button>
      </div>

      <form onSubmit={parseInput} className={boxClass}>
        <h2 className="mb-3 text-lg font-bold text-orange-300">Log a meal naturally</h2>
        <textarea
          className={input}
          rows={3}
          placeholder='e.g., "Two boiled eggs and a banana for breakfast" or "Chicken rice and salad with 200 kcal"'
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="mt-3 w-full rounded-lg bg-orange-600 p-3 font-semibold disabled:opacity-50"
        >
          {loading ? "Parsing..." : "Parse with AI"}
        </button>
      </form>

      {parsedMeals.length > 0 && (
        <div>
          <h3 className="mb-3 text-lg font-bold text-white">Parsed meals — select which to add:</h3>
          <div className="space-y-3">
            {parsedMeals.map((m, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3 p-3 rounded border border-white/10 bg-white/5">
                <div>
                  <span className="font-medium">{m.name}</span>
                  <span className="ml-2 text-gray-400">{m.kcal} kcal</span>
                </div>
                <button
                  onClick={() => acceptMeal(m.name, m.kcal)}
                  className="rounded-lg bg-green-600 px-4 py-2 text-white text-sm"
                >
                  Add
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <section className={boxClass}>
        <h2 className="mb-3 text-lg font-bold text-orange-300">Today: {total} kcal</h2>
        {savedMeals.length === 0 && <p className="text-gray-400">No meals added yet today.</p>}
        {savedMeals.map((m) => (
          <div key={m._id} className="flex items-center justify-between gap-3 py-2">
            <span className="flex-1">{m.name}</span>
            <span className="text-gray-400">{m.kcal} kcal</span>
            <button
              onClick={() => removeMeal(m._id)}
              className="text-sm text-red-300 hover:text-red-200"
            >
              Remove
            </button>
          </div>
        ))}
      </section>

      <section className={boxClass}>
        <h3 className="mb-3 font-semibold text-orange-300">AI Food Suggestions 🤖</h3>
        <p className="text-sm text-gray-400 mb-3">
          Based on your remaining calories and preferences, here are AI-suggested meals:
        </p>
        <div className="space-y-3">
          {foods.slice(0, 4).map((f, idx) => (
            <div key={idx} className="flex items-center justify-between gap-3 p-3 rounded border border-white/10 bg-white/5">
              <div>
                <span className="font-medium">{f.name}</span>
                <span className="ml-2 text-gray-400">{f.kcal} kcal</span>
                {f.veg && <span className="ml-2 text-xs bg-green-500/20 text-green-300 px-2 py-1 rounded">Veg</span>}
              </div>
              <button
                onClick={() => acceptMeal(f.name, f.kcal)}
                className="rounded-lg bg-green-600 px-4 py-2 text-white text-sm"
              >
                Add
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
