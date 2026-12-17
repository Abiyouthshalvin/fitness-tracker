import { useState, useEffect } from "react";
import { useWorkouts } from "../hooks/useWorkouts";
import { api } from "../api";
import { useNavigate } from "react-router";

const boxClass = "rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md";

const tabs = [
  { id: "insights", label: "Progress Insights" },
  { id: "injury-prevention", label: "Injury Prevention" },
  { id: "rest", label: "Rest Suggestions" },
  { id: "macros", label: "Macro Planner" },
  { id: "bodyweight", label: "Bodyweight Exercises" },
  { id: "substitution", label: "Exercise Substitution" },
];

export default function AiInsights() {
  const navigate = useNavigate();
  const { history } = useWorkouts();
  const [activeTab, setActiveTab] = useState("insights");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);

  useEffect(() => {
    if (history.length > 0 && !data) {
      fetchData();
    }
  }, [history, activeTab]);

  async function fetchData() {
    if (!history || history.length === 0) return;

    setLoading(true);
    try {
      switch (activeTab) {
        case "insights":
          setData(await api("/ai/insights", { method: "POST", body: JSON.stringify({ history }) }));
          break;
        case "injury-prevention":
          setData(await api("/ai/injury-prevention", { method: "POST", body: JSON.stringify({ history }) }));
          break;
        case "rest":
          // Calculate average volume
          const lastWorkout = history[0];
          const lastVolumeKg = lastWorkout.exercises.reduce((sum, e) => sum + (Number(e.weight) || 0), 0);
          const lastVolumeSets = lastWorkout.exercises.reduce((sum, e) => sum + (Number(e.sets) || 0), 0);
          const lastWorkoutDaysAgo = Math.round((Date.now() - new Date(lastWorkout.date)) / (1000 * 60 * 60 * 24));
          setData(await api("/ai/rest-suggestion", {
            method: "POST",
            body: JSON.stringify({ lastWorkoutDaysAgo, lastVolumeKg, lastVolumeSets }),
          }));
          break;
        case "macros":
          setData({ calorieGoal: 2000, goalType: "maintenance", weightChangeGoal: 0 });
          break;
        case "bodyweight":
          setData({ gymExercise: "Squat" });
          break;
        case "substitution":
          setData({ painfulExercise: "Squat", painLocation: "Knee" });
          break;
      }
    } catch (err) {
      console.error("AI feature error:", err);
      alert(err.message);
    } finally {
      setLoading(false);
    }
  }

  function getPlaceholderData() {
    return {
      insights: {
        trends: "Most exercises show steady progress with occasional plateaus.",
        issues: "Lower back may be fatigued due to high volume on deadlifts.",
        recommendations: "Try concentrating on core strength and reduce deadlift volume by 20%.",
      },
      "injury-prevention": [
        { type: "warm-up", tip: "Dynamic stretching before heavy lifts.", priority: 1 },
        { type: "progressive", tip: "Increase volume gradually to avoid overload.", priority: 2 },
        { type: "core", tip: "Strengthen core to support heavy lifting.", priority: 2 },
      ],
      rest: {
        daysToRest: 3,
        reason: "Moderate volume last session suggests 2-3 days rest.",
        suggestedActivity: ["Light walk", "Stretching", "Swimming"],
      },
      macros: { protein: 180, carbs: 220, fats: 55, foodsSuggestion: "Chicken breast, rice, avocado" },
      bodyweight: [{ name: "Goblet squat", difficulty: "beginner", keyBenefits: "Builds quads without barbell", muscles: "Quads, glutes, core" }],
      substitution: [{
        name: "Leg press",
        reason: "Less stress on knees, same muscle group",
        muscles: "Quadriceps, hamstrings, glutes",
      }],
    };
  }

  const isPlaceholder = activeTab !== "macros" && activeTab !== "bodyweight" && activeTab !== "substitution";

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-xl font-bold text-white">AI Coach Dashboard</h1>
        <button onClick={navigate} className="text-sm text-gray-300 hover:text-white">
          Back to Home
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              setData(null);
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              activeTab === tab.id
                ? "bg-orange-600 text-white"
                : "bg-white/10 text-gray-300 hover:bg-white/20"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {!history || history.length === 0 ? (
        <div className={boxClass}>
          <p className="text-gray-300">
            Save some workouts first to get personalized AI insights!
          </p>
        </div>
      ) : loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="text-center space-y-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-600 border-t-transparent"></div>
            <p className="text-white">Getting your personalized insights...</p>
          </div>
        </div>
      ) : isPlaceholder ? (
        <div className={boxClass}>
          {activeTab === "insights" && (
            <>
              <h2 className="text-lg font-bold text-orange-300 mb-3">AI Progress Insights</h2>
              {data && (
                <div className="space-y-3">
                  <div>
                    <h3 className="font-semibold mb-1">📈 Trends</h3>
                    <p className="text-gray-300">{data.trends}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">⚠️ Issues</h3>
                    <p className="text-gray-300">{data.issues}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">💡 Recommendations</h3>
                    <p className="text-gray-300">{data.recommendations}</p>
                  </div>
                </div>
              )}
            </>
          )}

          {activeTab === "injury-prevention" && (
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-orange-300">Injury Prevention Tips</h2>
              {(data || getPlaceholderData()["injury-prevention"]).map((tip, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded ${
                    tip.priority === 1
                      ? "bg-red-500/20 border border-red-500/30"
                      : tip.priority === 2
                      ? "bg-yellow-500/20 border border-yellow-500/30"
                      : "bg-white/5"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-orange-300">
                      {tip.type === "warm-up" && "🔥 Warm-up"}
                      {tip.type === "progressive" && "🔄 Progressive Load"}
                      {tip.type === "core" && "💪 Core Strength"}
                    </span>
                    <span className={`text-xs px-2 py-1 rounded ${
                      tip.priority === 1 ? "bg-red-500 text-white" : "bg-yellow-500 text-black"
                    }`}>
                      Priority {tip.priority}
                    </span>
                  </div>
                  <p className="text-gray-300">{tip.tip}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === "rest" && data && data.suggestedActivity && (
            <div className="text-center">
              <p className="text-5xl font-bold text-orange-300 mb-2">{data.daysToRest}</p>
              <p className="text-lg text-white mb-3">days of rest recommended</p>
              <p className="text-gray-300 mb-4">{data.reason}</p>
              <h3 className="font-semibold mb-2">Suggested activities:</h3>
              <ul className="space-y-1 text-gray-300">
                {data.suggestedActivity.map((activity, idx) => (
                  <li key={idx}>• {activity}</li>
                ))}
              </ul>
            </div>
          )}

          {activeTab === "macros" && data && (
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 rounded bg-white/5 text-center">
                <p className="text-sm text-gray-400">Protein</p>
                <p className="text-3xl font-bold text-green-300">{data.protein}g</p>
              </div>
              <div className="p-4 rounded bg-white/5 text-center">
                <p className="text-sm text-gray-400">Carbs</p>
                <p className="text-3xl font-bold text-blue-300">{data.carbs}g</p>
              </div>
              <div className="p-4 rounded bg-white/5 text-center">
                <p className="text-sm text-gray-400">Fats</p>
                <p className="text-3xl font-bold text-yellow-300">{data.fats}g</p>
              </div>
            </div>
          )}

          {activeTab === "bodyweight" && data && (
            <div className="space-y-3">
              {(data || getPlaceholderData().bodyweight).map((conversion, idx) => (
                <div key={idx} className="p-4 rounded bg-white/5">
                  <h3 className="font-bold text-orange-300">{conversion.name}</h3>
                  <p className="text-sm text-gray-400 mb-2">
                    Difficulty: <span className="text-white">{conversion.difficulty}</span>
                  </p>
                  <p className="text-gray-300">{conversion.keyBenefits}</p>
                  <p className="text-gray-400 text-sm mt-2">Primary muscles: {conversion.muscles}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === "substitution" && data && (
            <div className="space-y-3">
              {(data || getPlaceholderData().substitution).map((sub, idx) => (
                <div key={idx} className="p-4 rounded bg-green-500/10 border border-green-500/30">
                  <h3 className="font-bold text-green-300">{sub.name}</h3>
                  <p className="text-gray-300 mt-1">{sub.reason}</p>
                  <p className="text-gray-400 text-sm mt-2">Targets: {sub.muscles}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Enable AI button for interactive features */}
      {activeTab === "macros" && !data && (
        <div className={boxClass}>
          <h2 className="mb-3 text-lg font-bold text-orange-300">Macro Calculator</h2>
          <p className="text-gray-400 mb-3">
            Enter your daily calorie goal to get AI-suggested macro split:
          </p>
          <input
            type="number"
            min="1200"
            max="6000"
            placeholder="Daily calorie goal"
            className={`${input} mb-3`}
            onChange={(e) => setData({ calorieGoal: Number(e.target.value) })}
          />
          <button
            onClick={() => {
              if (data && data.calorieGoal) {
                api("/ai/macros", {
                  method: "POST",
                  body: JSON.stringify({
                    calorieGoal: data.calorieGoal,
                    goalType: "muscle",
                    weightChangeGoal: 0,
                  }),
                }).then(res => setData(res));
              }
            }}
            className="w-full rounded-lg bg-orange-600 p-3 font-semibold"
          >
            Calculate Macros
          </button>
        </div>
      )}

      {activeTab === "bodyweight" && !data && (
        <div className={boxClass}>
          <h2 className="mb-3 text-lg font-bold text-orange-300">Bodyweight Exercise Converter</h2>
          <p className="text-gray-400 mb-3">
            Enter a gym exercise to get AI-generated bodyweight alternatives:
          </p>
          <input
            type="text"
            placeholder="e.g., Bench press, Squat, Deadlift"
            className={`${input} mb-3`}
            value={data?.gymExercise || ""}
            onChange={(e) => setData({ gymExercise: e.target.value })}
          />
          <button
            onClick={() => {
              if (data && data.gymExercise) {
                api("/ai/bodyweight-conversion", {
                  method: "POST",
                  body: JSON.stringify({ gymExercise: data.gymExercise }),
                }).then(res => setData(res));
              }
            }}
            className="w-full rounded-lg bg-orange-600 p-3 font-semibold"
          >
            Get Bodyweight Alternatives
          </button>
        </div>
      )}

      {activeTab === "substitution" && !data && (
        <div className={boxClass}>
          <h2 className="mb-3 text-lg font-bold text-orange-300">Exercise Substitution</h2>
          <p className="text-gray-400 mb-3">
            Find safer or easier alternatives for exercises causing pain:
          </p>
          <input
            type="text"
            placeholder="Exercise name (e.g., Squat)"
            className={`${input} mb-3`}
            value={data?.painfulExercise || ""}
            onChange={(e) => setData({ painfulExercise: e.target.value })}
          />
          <input
            type="text"
            placeholder="Pain location (e.g., knee, shoulder, back)"
            className={`${input} mb-3`}
            value={data?.painLocation || ""}
            onChange={(e) => setData({ painLocation: e.target.value })}
          />
          <button
            onClick={() => {
              if (data && data.painfulExercise && data.painLocation) {
                api("/ai/substitution", {
                  method: "POST",
                  body: JSON.stringify(data),
                }).then(res => setData(res));
              }
            }}
            className="w-full rounded-lg bg-orange-600 p-3 font-semibold"
          >
            Get Substitution Suggestions
          </button>
        </div>
      )}
    </div>
  );
}
