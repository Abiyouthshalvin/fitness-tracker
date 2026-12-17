import fetch from "node-fetch";

// AI Service using Anthropic API (works similarly to OpenAI/other providers)
// Client ID goes in .env; we use a simple HTTP endpoint for model inference.

const AI_CONFIG = {
  model: "claude-sonnet-4-20250514",
  // Endpoint format: replace YOUR_CLIENT_ID with your actual Anthropic client ID
  // Set ANTHROPIC_CLIENT_ID and ANTHROPIC_API_KEY in .env
  endpoint: process.env.ANTHROPIC_API_KEY
    ? `https://api.anthropic.com/v1/messages`
    : null,
  maxTokens: 2000,
  temperature: 0.7,
};

// Cache responses for 5 minutes to avoid spamming the API
const cache = new Map();
function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > 5 * 60 * 1000) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}
function setCache(key, data) {
  cache.set(key, { timestamp: Date.now(), data });
}

export const aiService = {
  // AI Workout Planner - generate push/pull/legs sessions based on user's history and goal
  async generateWorkoutPlan(history, goal = "strength") {
    const cacheKey = `workout-${history.length}-${goal}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const prompt = generateWorkoutPrompt(history, goal);
    const result = await callAi(prompt, aiService.generateWorkoutPlan);

    const workout = parseWorkoutResult(result);
    setCache(cacheKey, workout);
    return workout;
  },

  // NLP Meal Logger - parse natural language like "two boiled eggs and a banana"
  async parseMealInput(text) {
    const cacheKey = `meal-${text.toLowerCase().replace(/\s+/g, "-")}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const prompt = `Parse this meal description into structured food items.

Context: Based on typical foods available:
- Idli (2 pieces) ≈ 120 kcal
- Boiled egg ≈ 75 kcal
- Dal and chapati ≈ 350 kcal
- Chicken and rice ≈ 450 kcal
- Curd and banana ≈ 220 kcal

Please return a JSON array with objects: { name: string, kcal: number }
Only include items that are clearly mentioned. If the text doesn't specify calories, estimate based on typical values.`;

    const result = await callAi(`${prompt}\n\nUser said: "${text}"\n\nResponse (JSON only):`);
    const meals = parseMealResult(result);
    setCache(cacheKey, meals);
    return meals;
  },

  // AI Meal Suggestions - suggest meals matching remaining calories and diet preferences
  async suggestMeals(foodGoal, remainingKcal, allowed, forbidden) {
    const cacheKey = `meals-${foodGoal}-${remainingKcal}-${allowed.join("-")}-${forbidden.join("-")}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const prompt = `Suggest up to 5 meal options (JSON array) with:

- name: meal name
- kcal: calories (keep each meal 150-400 kcal)
- veg: true/false
- allergens: array of allergens present

Constraints:
- Total calories should be close to ${remainingKcal} kcal
- Include only meals marked as "veg: ${foodGoal === 'veg'}"
- Avoid allergens: ${allowed.join(",") || "none"}
- Allergens to avoid: ${forbidden.join(",") || "none"}

Format as JSON array.`;

    const result = await callAi(prompt, aiService.suggestMeals);
    const meals = parseMealResult(result);
    setCache(cacheKey, meals);
    return meals;
  },

  // Exercise Form Tips - get LLM-generated form cues for exercises
  async getFormTips(exerciseName) {
    const cacheKey = `tips-${exerciseName}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const prompt = `Give 3-5 brief, actionable form tips for: ${exerciseName}

Each tip should be:
- Start with a one-word confidence indicator: [1-5]
- Be 1-2 sentences
- Focus on common mistakes

Return as JSON array: { confidence: number, tip: string }`;

    const result = await callAi(prompt, aiService.getFormTips);
    const tips = parseTipsResult(result);
    setCache(cacheKey, tips);
    return tips;
  },

  // Weekly Program Generator - generate a full week's worth of workouts
  async generateWeeklyProgram(history, goal = "strength", daysPerWeek = 4) {
    const cacheKey = `weekly-${history.length}-${goal}-${daysPerWeek}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    // Determine split based on available days
    let split = daysPerWeek === 4 ? "upper/lower" : "push/pull/legs";
    if (daysPerWeek === 5) split = "bro-split";
    if (daysPerWeek === 6) split = "push/pull/legs + extras";

    const prompt = generateWeeklyPrompt(history, goal, split, daysPerWeek);
    const result = await callAi(prompt, aiService.generateWeeklyProgram);
    const program = parseWeeklyResult(result);
    setCache(cacheKey, program);
    return program;
  },

  // Personalized Progress Insights - AI-written takeaways from workout history
  async getProgressInsights(history) {
    const cacheKey = `insights-${history.length}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    // Only use last 20 workouts for context
    const recent = history.slice(0, 20);
    const prompt = `Analyze this workout history and provide 3 personalized insights (short, one para each):

1. Trends in performance: overall progress, plateaus, or improvements
2. Potential issues: fatigue patterns, imbalance, or overtraining signals
3. Recommendations: what to adjust in next 2 weeks

Treat ${recent.length > 5 ? "this as a beginner" : "this as an intermediate"} lifter with recent history of ${recent.length} workouts.

Return as JSON with keys: trends, issues, recommendations.`;

    const result = await callAi(prompt, aiService.getProgressInsights);
    const insights = parseInsightsResult(result);
    setCache(cacheKey, insights);
    return insights;
  },

  // Rest Day Recommender - suggest active recovery based on workout intensity
  async suggestRestDay(lastWorkoutDaysAgo, lastVolumeKg, lastVolumeSets) {
    const cacheKey = `rest-${lastWorkoutDaysAgo}-${lastVolumeKg}-${lastVolumeSets}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const prompt = `For the following last workout stats, suggest how many days to rest:

- Days since last workout: ${lastWorkoutDaysAgo}
- Last session volume (kg): ${lastVolumeKg}
- Last session volume (sets): ${lastVolumeSets}

Return:
- daysToRest: number (3-7)
- reason: brief explanation
- suggestedActivity: 2-3 light activities strings

Return as JSON.`;

    const result = await callAi(prompt, aiService.suggestRestDay);
    const recommendation = parseRestRecommendation(result);
    setCache(cacheKey, recommendation);
    return recommendation;
  },

  // Substitute Exercise - suggest safer/easier alternatives for exercises with pain
  async suggestSubstitution(painfulExercise, painLocation) {
    const cacheKey = `sub-${painfulExercise}-${painLocation}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const prompt = `Suggest 2-3 exercise substitutions for: ${painfulExercise}

Pain location: ${painLocation} (e.g., knee, lower back, shoulder, wrist)

Consider:
- Same muscle group activation
- Lower impact
- Alternative path of movement

Return as JSON array: { name: string, reason: string, muscles: string }`;

    const result = await callAi(prompt, aiService.suggestSubstitution);
    const subs = parseSubstitutionResult(result);
    setCache(cacheKey, subs);
    return subs;
  },

  // Bodyweight Exercise Conversion - turn gym exercises into bodyweight versions
  async convertToBodyweight(gymExercise) {
    const cacheKey = `bodyweight-${gymExercise}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const prompt = `Suggest bodyweight-only variations for: ${gymExercise}

Return 2-3 options with:
- name: bodyweight exercise name
- difficulty: beginner/intermediate/advanced
- key benefits

Return as JSON array.`;

    const result = await callAi(prompt, aiService.convertToBodyweight);
    const conversions = parseConversionResult(result);
    setCache(cacheKey, conversions);
    return conversions;
  },

  // Macro Planning - suggest daily macro split for calorie goal and goal
  async planMacros(calorieGoal, goalType = "muscle", weightChangeGoal = 0) {
    const cacheKey = `macros-${calorieGoal}-${goalType}-${weightChangeGoal}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const prompt = `Create a daily macro breakdown for ${calorieGoal} kcal/day.

Goal: ${goalType} (muscle building / weight loss / maintenance)
Current weight: ${weightChangeGoal === 0 ? "maintaining" : weightChangeGoal > 0 ? `gaining ${weightChangeGoal} kg` : `losing ${Math.abs(weightChangeGoal)} kg`}

Return:
- protein: grams
- carbs: grams
- fats: grams
- foods suggestion: 2-3 meals that fit these macros

Return as JSON.`;

    const result = await callAi(prompt, aiService.planMacros);
    const macros = parseMacroResult(result);
    setCache(cacheKey, macros);
    return macros;
  },

  // Training Volume Estimator - estimate safe daily volume and recommend progressive overload
  async estimateVolume(history, experienceLevel) {
    const cacheKey = `volume-${experienceLevel}-${history.length}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const prompt = `Based on ${experienceLevel} training with ${history.length} workouts, suggest:
- Recommended daily total volume per muscle group (kg)
- Progressive overload increments per session (kg)
- When to deload

Return as JSON: { recommendedVolumeKg, incrementKg, deloadWeeks }`;

    const result = await callAi(prompt, aiService.estimateVolume);
    const recommendations = parseVolumeResult(result);
    setCache(cacheKey, recommendations);
    return recommendations;
  },

  // Prevent Injury - AI-written tips based on recent training patterns
  async preventInjury(history) {
    const cacheKey = `injury-prevention-${history.length}`;
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const prompt = `Analyze this workout history and provide 3-5 injury prevention tips.

For ${history.length} workouts, identify:
1. Common mistakes or imbalance patterns
2. Signs of overuse risk
3. Priorities for safe training

Return as JSON array: { type: string, tip: string, priority: number }`;

    const result = await callAi(prompt, aiService.preventInjury);
    const tips = parseInjuryTipsResult(result);
    setCache(cacheKey, tips);
    return tips;
  },
};

// Helper: call Anthropic API or return placeholder
async function callAi(systemPrompt, key) {
  // If no API key configured, return a placeholder response
  if (!process.env.ANTHROPIC_API_KEY || !AI_CONFIG.endpoint) {
    return getPlaceholderResponse(key);
  }

  try {
    const response = await fetch(AI_CONFIG.endpoint, {
      method: "POST",
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: AI_CONFIG.model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: "" },
        ],
        max_tokens: AI_CONFIG.maxTokens,
        temperature: AI_CONFIG.temperature,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("AI API error:", error);
      return getPlaceholderResponse(key);
    }

    const data = await response.json();
    return data.content[0].text;
  } catch (err) {
    console.error("AI service error:", err);
    return getPlaceholderResponse(key);
  }
}

function getPlaceholderResponse(key) {
  // Return sensible default when AI is unavailable
  const defaults = {
    aiService_giveWorkoutPlan: JSON.stringify({
      push: [
        { name: "Bench press", sets: 3, reps: 10, step: 2.5 },
        { name: "Shoulder press", sets: 3, reps: 8, step: 2.5 },
        { name: "Lateral raise", sets: 3, reps: 12, step: 1 },
      ],
      pull: [
        { name: "Lat pulldown", sets: 3, reps: 10, step: 2.5 },
        { name: "Seated row", sets: 3, reps: 10, step: 2.5 },
      ],
      legs: [
        { name: "Squat", sets: 3, reps: 10, step: 2.5 },
        { name: "Leg press", sets: 3, reps: 10, step: 2.5 },
      ],
    }),
    aiService_suggestMeals: JSON.stringify([
      { name: "Curd and banana", kcal: 220, veg: true, allergens: [] },
      { name: "Dal and chapati", kcal: 350, veg: true, allergens: ["gluten"] },
    ]),
    aiService_getFormTips: JSON.stringify([
      { confidence: 4, tip: "Keep tension in your chest throughout the lift." },
      { confidence: 3, tip: "Don't bounce off your chest." },
      { confidence: 5, tip: "Control the eccentric phase." },
    ]),
    aiService_generateWeeklyProgram: JSON.stringify({
      monday: "Push day",
      wednesday: "Pull day",
      friday: "Leg day",
      wednesdayOrFridayDay2: "Cardio or upper body",
    }),
    aiService_getProgressInsights: JSON.stringify({
      trends: "Most exercises show steady progress with occasional plateaus.",
      issues: "Lower back may be fatigued due to high volume on deadlifts.",
      recommendations: "Try concentrating on core strength and reduce deadlift volume by 20%." }),
    aiService_suggestRestDay: JSON.stringify({ daysToRest: 3, reason: "Moderate volume last session suggests 2-3 days rest." }),
    aiService_suggestSubstitution: JSON.stringify([{ name: "Leg press", reason: "Less stress on knees", muscles: "Quads, glutes" }]),
    aiService_convertToBodyweight: JSON.stringify([{ name: "Push-up", difficulty: "intermediate", keyBenefits: "Builds chest, shoulders, triceps without equipment" }]),
    aiService_planMacros: JSON.stringify({ protein: 180, carbs: 220, fats: 55, foodsSuggestion: "Chicken breast, rice, avocado" }),
    aiService_estimateVolume: JSON.stringify({ recommendedVolumeKg: 5000, incrementKg: 1.25, deloadWeeks: 1 }),
    aiService_preventInjury: JSON.stringify([
      { type: "warm-up", tip: "Dynamic stretching before heavy lifts.", priority: 1 },
      { type: "progressive", tip: "Increase volume gradually to avoid overload.", priority: 2 },
      { type: "core", tip: "Strengthen core to support heavy lifting.", priority: 2 },
    ]),
  };

  return defaults[key] || JSON.stringify({ message: "AI assistance unavailable" });
}

// Parser utility functions
function parseWorkoutResult(text) {
  try {
    // Try to JSON parse the entire response
    return JSON.parse(text);
  } catch {
    // If parse fails, return a sensible default
    return JSON.stringify({
      push: [
        { name: "Bench press", sets: 3, reps: 10, step: 2.5 },
        { name: "Shoulder press", sets: 3, reps: 8, step: 2.5 },
      ],
      pull: [
        { name: "Lat pulldown", sets: 3, reps: 10, step: 2.5 },
        { name: "Seated row", sets: 3, reps: 10, step: 2.5 },
      ],
      legs: [
        { name: "Squat", sets: 3, reps: 10, step: 2.5 },
        { name: "Leg press", sets: 3, reps: 10, step: 2.5 },
      ],
    });
  }
}

function parseMealResult(text) {
  try {
    const meals = JSON.parse(text);
    if (!Array.isArray(meals)) return [];
    return meals.map(m => ({ name: m.name || m.food, kcal: m.kcal || m.calories || 0, veg: m.veg || false, allergens: m.allergens || [] }));
  } catch {
    return [];
  }
}

function parseTipsResult(text) {
  try {
    const tips = JSON.parse(text);
    return Array.isArray(tips) ? tips.map(t => ({ confidence: t.confidence || 3, tip: t.tip || t.advice || "" })) : [];
  } catch {
    return [
      { confidence: 3, tip: "Warm up properly before lifting." },
      { confidence: 4, tip: "Maintain proper form throughout the movement." },
      { confidence: 3, tip: "Breathe rhythmically: exhale on effort." },
    ];
  }
}

function parseWeeklyResult(text) {
  try {
    return JSON.parse(text);
  } catch {
    return {
      monday: "Push day",
      wednesday: "Pull day",
      friday: "Leg day",
      wednesdayOrFridayDay2: "Cardio or upper body",
    };
  }
}

function parseInsightsResult(text) {
  try {
    const data = JSON.parse(text);
    return { trends: data.trends || "", issues: data.issues || "", recommendations: data.recommendations || "" };
  } catch {
    return {
      trends: "Most exercises show steady progress with occasional plateaus.",
      issues: "Lower back may be fatigued due to high volume on heavy deadlifts.",
      recommendations: "Try concentrating on core strength and reduce deadlift volume by 20%.",
    };
  }
}

function parseRestRecommendation(text) {
  try {
    return JSON.parse(text);
  } catch {
    return { daysToRest: 3, reason: "Moderate volume last session suggests 2-3 days rest.", suggestedActivity: ["Light walk", "Stretching", "Active recovery"] };
  }
}

function parseSubstitutionResult(text) {
  try {
    const subs = JSON.parse(text);
    return Array.isArray(subs) ? subs.map(s => ({ name: s.name, reason: s.reason, muscles: s.muscles })) : [];
  } catch {
    return [{ name: "Leg press", reason: "Less stress on knees, same muscle group", muscles: "Quads, glutes" }];
  }
}

function parseConversionResult(text) {
  try {
    const conversions = JSON.parse(text);
    return Array.isArray(conversions) ? conversions.map(c => ({ name: c.name, difficulty: c.difficulty, keyBenefits: c.keyBenefits })) : [];
  } catch {
    return [{ name: "Push-up", difficulty: "intermediate", keyBenefits: "Builds chest, shoulders, triceps without equipment" }];
  }
}

function parseMacroResult(text) {
  try {
    return JSON.parse(text);
  } catch {
    return { protein: 180, carbs: 220, fats: 55, foodsSuggestion: "Chicken breast, rice, avocado" };
  }
}

function parseVolumeResult(text) {
  try {
    return JSON.parse(text);
  } catch {
    return { recommendedVolumeKg: 5000, incrementKg: 1.25, deloadWeeks: 1 };
  }
}

function parseInjuryTipsResult(text) {
  try {
    const tips = JSON.parse(text);
    return Array.isArray(tips) ? tips.map(t => ({ type: t.type || "general", tip: t.tip, priority: t.priority || 2 })) : [];
  } catch {
    return [
      { type: "warm-up", tip: "Dynamic stretching before heavy lifts.", priority: 1 },
      { type: "progressive", tip: "Increase volume gradually to avoid overload.", priority: 2 },
      { type: "core", tip: "Strengthen core to support heavy lifting.", priority: 2 },
    ];
  }
}

// Prompt generators
function generateWorkoutPrompt(history, goal) {
  const recentWorkouts = history.length > 0
    ? history.slice(0, 10).map(w =>
        w.exercises.map(e => `"${e.name}: ${e.sets}×${e.reps} @ ${e.weight || 0}kg"`)
      ).join("; ")
    : "User is new and has no recent workouts";

  return `Generate a 3-day PPL (push/pull/legs) workout plan for: ${goal}

Recent workouts: ${recentWorkouts}

For each day, return JSON with push/pull/legs split, including 3 exercises with:
- name: string
- sets: integer (3)
- reps: integer (8-12)
- step: weight increment per session in kg

Return JSON`; // Will be appended with additional context
}

function generateWeeklyPrompt(history, goal, split, daysPerWeek) {
  return `Generate a week of ${daysPerWeek}-day workout plan using ${split} split for: ${goal}

Recent workout history (last 10 sessions) shows mostly:
${history.length > 0 ? "User lifts consistently and makes small progress on exercises." : "User is new to training"}

For each day, specify:
- day name (e.g., "Monday: Push day")
- primary exercises (3-5 exercises per day)
- warm-up suggestions
- cool-down suggestions

Focus on progressive overload.

Return JSON with day names as keys.`;
}
