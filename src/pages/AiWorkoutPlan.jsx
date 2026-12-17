import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { api } from "../api";
import { useWorkouts } from "../hooks/useWorkouts";

const boxClass = "rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md";

export default function AiWorkoutPlan() {
  const navigate = useNavigate();
  const { history } = useWorkouts();
  const [goal, setGoal] = useState("strength");
  const [loading, setLoading] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState(null);
  const [selectedExercises, setSelectedExercises] = useState({});

  useEffect(() => {
    // Auto-generate on mount if no plan
    if (!generatedPlan && history && history.length > 0) {
      generatePlan();
    }
  }, [history]);

  async function generatePlan() {
    if (!history || history.length === 0) {
      alert("Need some workout history to generate a plan");
      return;
    }
    setLoading(true);
    try {
      const plan = await api("/ai/plan", {
        method: "POST",
        body: JSON.stringify({ history, goal }),
      });
      setGeneratedPlan(plan);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleSelectExercise(day, exerciseName) {
    const copy = { ...selectedExercises };
    if (!copy[day]) copy[day] = [];
    const existingIndex = copy[day].findIndex(e => e.name === exerciseName);
    if (existingIndex >= 0) {
      copy[day].splice(existingIndex, 1);
    } else {
      copy[day].push({ name: exerciseName, sets: 3, reps: 10, weight: "" });
    }
    setSelectedExercises(copy);
  }

  function handleInputChange(day, exerciseName, key, value) {
    const copy = { ...selectedExercises };
    const idx = copy[day]?.findIndex(e => e.name === exerciseName);
    if (idx >= 0) {
      copy[day][idx][key] = value;
      setSelectedExercises(copy);
    }
  }

  async function savePlan() {
    const exercises = Object.entries(selectedExercises).map(([day, dayExercises]) =>
      dayExercises.map(ex => ({
        name: ex.name,
        sets: Number(ex.sets),
        reps: Number(ex.reps),
        weight: Number(ex.weight) || 0,
        done: false,
      }))
    ).flat();

    if (exercises.length === 0) {
      alert("Select at least one exercise");
      return;
    }

    try {
      await api("/workouts", {
        method: "POST",
        body: JSON.stringify({
          day: "push",
          exercises,
          session: 1,
        }),
      });
      navigate("/");
    } catch (err) {
      alert(err.message);
    }
  }

  if (!generatedPlan && !loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold text-white">AI Workout Planner</h1>
        <div className={boxClass}>
          <p className="mb-3 text-gray-300">Generate a personalized push/pull/legs workout based on your recent workouts and goals.</p>
          <label className="block">
            Goal
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="mt-1 w-full rounded-lg border border-white/30 bg-white/10 p-2 text-white"
            >
              <option value="strength">Strength Building</option>
              <option value="hypertrophy">Hypertrophy (Muscle Growth)</option>
              <option value="endurance">Endurance</option>
              <option value="maintenance">Maintenance</option>
            </select>
          </label>
          <button
            onClick={generatePlan}
            disabled={loading || !history || history.length === 0}
            className="mt-3 w-full rounded-lg bg-orange-600 p-3 font-semibold disabled:opacity-50"
          >
            {loading ? "Generating..." : "Generate Workout Plan"}
          </button>
          {(!history || history.length === 0) && (
            <p className="mt-2 text-sm text-gray-400">Save some workouts first to get personalized suggestions</p>
          )}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center space-y-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-600 border-t-transparent"></div>
          <p className="text-white">Generating your personalized workout plan...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-xl font-bold text-white">AI Generated Plan</h1>
        <button onClick={navigate} className="text-sm text-gray-300 hover:text-white">
          Back to Home
        </button>
      </div>

      {generatedPlan ? (
        <div className="space-y-4">
          {Object.entries(generatedPlan).map(([day, exercises]) =>
            Array.isArray(exercises) ? (
              <div key={day} className={boxClass}>
                <h2 className="mb-3 text-lg font-bold text-orange-300">{day.charAt(0).toUpperCase() + day.slice(1)} Day</h2>
                <div className="space-y-3">
                  {exercises.map((ex) => {
                    const key = `${day}-${ex.name}`;
                    const exists = selectedExercises[day]?.find(e => e.name === ex.name);
                    const formTip = { confidence: 4, tip: "Maintain proper form throughout the movement." };

                    return (
                      <div key={ex.name} className="border-b border-white/10 py-2 last:border-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{ex.name}</span>
                              <span className="text-sm text-gray-400">{ex.sets}×{ex.reps}</span>
                            </div>
                            {ex.step && <span className="text-xs text-green-300 ml-2">+{ex.step} kg progressive</span>}
                            {!exists && (
                              <button
                                onClick={() => handleSelectExercise(day, ex.name)}
                                className="mt-2 text-sm bg-green-600 px-3 py-1 text-white"
                              >
                                Use with AI Tips
                              </button>
                            )}
                          </div>
                        </div>
                        {exists && (
                          <div className="mt-3 grid grid-cols-3 gap-3">
                            {[
                              ["sets", "Sets", 1, 1],
                              ["reps", "Reps", 1, 1],
                              ["weight", "Kg", 0, 0.5],
                            ].map(([key, label, min, step]) => (
                              <label key={key} className="text-sm">
                                {label}
                                <input
                                  type="number"
                                  min={min}
                                  step={step}
                                  value={exists[key]}
                                  onChange={(e) => handleInputChange(day, ex.name, key, e.target.value)}
                                  className="mt-1 w-full rounded-lg border border-white/30 bg-white/10 p-2 text-white"
                                />
                              </label>
                            ))}
                          </div>
                        )}
                        {!exists && formTip && (
                          <div className="mt-2 p-2 rounded bg-blue-500/20 text-sm text-blue-200">
                            💡 {formTip.tip}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null
          )}

          <button
            onClick={savePlan}
            disabled={Object.keys(selectedExercises).length === 0}
            className="w-full rounded-lg bg-orange-600 p-3 font-semibold disabled:opacity-50"
          >
            Save Plan
          </button>
          <button
            onClick={generatePlan}
            className="w-full rounded-lg border border-white/30 p-3 text-white hover:bg-white/10"
          >
            Regenerate Plan
          </button>
        </div>
      ) : null}
    </div>
  );
}
