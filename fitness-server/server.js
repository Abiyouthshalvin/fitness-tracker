import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { MongoClient, ObjectId } from "mongodb";
import { aiService } from "./ai-service.js";

const { MONGO_URI, JWT_SECRET } = process.env;
if (!MONGO_URI || !JWT_SECRET) {
  throw new Error("MONGO_URI or JWT_SECRET is missing in .env");
}

const client = new MongoClient(MONGO_URI);
await client.connect();

const users = client.db("fittrack").collection("users");
await users.createIndex({ email: 1 }, { unique: true });

const app = express();
app.use(
  cors({
    origin: (origin, callback) =>
      callback(
        null,
        !origin ||
          origin === process.env.CLIENT_URL ||
          /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)
      ),
  })
);
app.use(express.json({ limit: "200kb" }));

const isText = (v) => typeof v === "string" && v.trim() !== "";

const sendUser = (res, user) =>
  res.json({
    name: user.name,
    email: user.email,
    token: jwt.sign({ id: user._id.toString() }, JWT_SECRET, { expiresIn: "7d" }),
  });

app.post("/api/signup", async (req, res) => {
  const { name, email, password } = req.body;
  if (![name, email, password].every(isText) || password.length < 8)
    return res.status(400).json({ message: "Fill all fields. Password needs 8+ characters." });

  const user = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password: await bcrypt.hash(password, 10),
  };

  try {
    const { insertedId } = await users.insertOne(user);
    sendUser(res, { ...user, _id: insertedId });
  } catch (err) {
    if (err.code === 11000)
      return res.status(409).json({ message: "This email is already registered" });
    throw err;
  }
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  if (![email, password].every(isText))
    return res.status(400).json({ message: "Enter email and password" });

  const user = await users.findOne({ email: email.trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({ message: "Email or password doesn't match" });

  sendUser(res, user);
});

const workouts = client.db("fittrack").collection("workouts");

const auth = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    req.userId = jwt.verify(token, JWT_SECRET).id;
    next();
  } catch {
    res.status(401).json({ message: "Please log out and log in again" });
  }
};

app.get("/api/workouts", auth, async (req, res) => {
  const list = await workouts
    .find({ userId: req.userId })
    .sort({ date: -1 })
    .limit(30)
    .toArray();
  res.json(list);
});

app.post("/api/workouts", auth, async (req, res) => {
  const { day, exercises, session } = req.body;
  const valid =
    ["push", "pull", "legs"].includes(day) &&
    Number.isInteger(session) && session >= 1 && session <= 10 &&
    Array.isArray(exercises) &&
    exercises.length > 0 &&
    exercises.every(
      (e) =>
        isText(e?.name) &&
        [e.sets, e.reps].every((n) => Number.isInteger(n) && n > 0) &&
        Number.isFinite(e.weight) &&
        e.weight >= 0
    );

  if (!valid) return res.status(400).json({ message: "Check your sets, reps and weight" });

  await workouts.insertOne({ userId: req.userId, day, session, exercises, date: new Date() });
  res.status(201).json({ message: "Saved" });
});

app.delete("/api/workouts/:id/exercises/:name", auth, async (req, res) => {
  const { id, name } = req.params;
  if (!ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid workout" });

  const filter = { _id: new ObjectId(id), userId: req.userId };
  const result = await workouts.updateOne(filter, { $pull: { exercises: { name } } });
  if (!result.matchedCount) return res.status(404).json({ message: "Workout not found" });

  await workouts.deleteOne({ ...filter, exercises: { $size: 0 } });
  res.json({ message: "Removed" });
});

app.patch("/api/workouts/:id/exercises/:name", auth, async (req, res) => {
  const { id, name } = req.params;
  const { done } = req.body;
  if (!ObjectId.isValid(id) || typeof done !== "boolean")
    return res.status(400).json({ message: "Invalid request" });

  const result = await workouts.updateOne(
    { _id: new ObjectId(id), userId: req.userId, "exercises.name": name },
    { $set: { "exercises.$.done": done } }
  );
  if (!result.matchedCount) return res.status(404).json({ message: "Exercise not found" });

  res.json({ message: "Updated" });
});

const meals = client.db("fittrack").collection("meals");

app.get("/api/meals", auth, async (req, res) => {
  const from = new Date(req.query.from);
  if (Number.isNaN(from.getTime())) return res.status(400).json({ message: "Invalid date" });

  res.json(await meals.find({ userId: req.userId, date: { $gte: from } }).toArray());
});

app.post("/api/meals", auth, async (req, res) => {
  const { name, kcal } = req.body;
  if (!isText(name) || !Number.isFinite(kcal) || kcal <= 0)
    return res.status(400).json({ message: "Enter a food name and calories" });

  const meal = { userId: req.userId, name: name.trim(), kcal, date: new Date() };
  await meals.insertOne(meal);
  res.status(201).json(meal);
});

app.delete("/api/meals/:id", auth, async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid meal" });

  await meals.deleteOne({ _id: new ObjectId(req.params.id), userId: req.userId });
  res.json({ message: "Removed" });
});

app.get("/api/profile", auth, async (req, res) => {
  const user = await users.findOne({ _id: new ObjectId(req.userId) });
  if (!user) return res.status(404).json({ message: "Account not found" });

  res.json({
    name: user.name,
    email: user.email,
    photo: user.photo ?? null,
    weight: user.weight ?? null,
    targetWeight: user.targetWeight ?? null,
    calorieGoal: user.calorieGoal ?? 2000,
  });
});

app.put("/api/profile", auth, async (req, res) => {
  const set = {};

  for (const key of ["weight", "targetWeight"]) {
    const v = req.body[key];
    if (v === undefined) continue;
    if (v !== null && !(Number.isFinite(v) && v > 0 && v < 500))
      return res.status(400).json({ message: "Enter a valid weight in kg" });
    set[key] = v;
  }

  const goal = req.body.calorieGoal;
  if (goal !== undefined) {
    if (!Number.isInteger(goal) || goal < 1200 || goal > 6000)
      return res.status(400).json({ message: "Calorie goal must be between 1200 and 6000" });
    set.calorieGoal = goal;
  }

  const photo = req.body.photo;
  if (photo !== undefined) {
    const valid =
      photo === null ||
      (typeof photo === "string" &&
        photo.length < 150000 &&
        /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo));
    if (!valid) return res.status(400).json({ message: "Choose a valid photo" });
    set.photo = photo;
  }

  if (Object.keys(set).length === 0)
    return res.status(400).json({ message: "Nothing to update" });

  await users.updateOne({ _id: new ObjectId(req.userId) }, { $set: set });
  res.json({ message: "Saved" });
});

app.get("/api/leaderboard", auth, async (req, res) => {
  const name = req.query.exercise;
  if (!isText(name)) return res.status(400).json({ message: "Choose an exercise" });

  const top = await workouts
    .aggregate([
      { $match: { "exercises.name": name } },
      { $unwind: "$exercises" },
      { $match: { "exercises.name": name, "exercises.done": true, "exercises.weight": { $gt: 0 } } },
      { $sort: { "exercises.weight": -1, "exercises.reps": -1 } },
      {
        $group: {
          _id: "$userId",
          best: { $first: "$exercises.weight" },
          reps: { $first: "$exercises.reps" },
        },
      },
      { $sort: { best: -1, reps: -1 } },
      { $limit: 10 },
    ])
    .toArray();

  const found = await users
    .find({ _id: { $in: top.map((t) => new ObjectId(t._id)) } }, { projection: { name: 1 } })
    .toArray();
  const nameOf = Object.fromEntries(found.map((u) => [u._id.toString(), u.name]));

  res.json(
    top.map((t) => ({
      name: nameOf[t._id]?.split(" ")[0] ?? "Athlete",
      best: t.best,
      reps: t.reps,
      you: t._id === req.userId,
    }))
  );
});

app.get("/api/streak", auth, async (req, res) => {
  const list = await workouts
    .find(
      { userId: req.userId, exercises: { $elemMatch: { done: true } } },
      { projection: { date: 1 } }
    )
    .sort({ date: -1 })
    .limit(500)
    .toArray();

  res.json(list.map((w) => w.date));
});

// medals only count when at least this many people have lifted the exercise
const MIN_LIFTERS = 1;

app.get("/api/medals", auth, async (req, res) => {
  const rows = await workouts
    .aggregate([
      { $unwind: "$exercises" },
      { $match: { "exercises.done": true, "exercises.weight": { $gt: 0 } } },
      { $sort: { "exercises.weight": -1, "exercises.reps": -1 } },
      {
        $group: {
          _id: { exercise: "$exercises.name", userId: "$userId" },
          best: { $first: "$exercises.weight" },
          reps: { $first: "$exercises.reps" },
        },
      },
    ])
    .toArray();

  const byExercise = {};
  for (const r of rows) {
    (byExercise[r._id.exercise] ??= []).push({ userId: r._id.userId, best: r.best, reps: r.reps });
  }

  const medals = [];
  for (const [exercise, lifters] of Object.entries(byExercise)) {
    if (lifters.length < MIN_LIFTERS) continue;

    const mine = lifters.find((l) => l.userId === req.userId);
    if (!mine) continue;

    const rank =
      1 +
      lifters.filter(
        (l) => l.best > mine.best || (l.best === mine.best && l.reps > mine.reps)
      ).length;
    if (rank <= 3) medals.push({ exercise, rank });
  }

  res.json(medals);
});

app.get("/api/ranks", auth, async (req, res) => {
  const rows = await workouts
    .aggregate([
      { $unwind: "$exercises" },
      { $match: { "exercises.done": true, "exercises.weight": { $gt: 0 } } },
      { $sort: { "exercises.weight": -1, "exercises.reps": -1 } },
      {
        $group: {
          _id: { exercise: "$exercises.name", userId: "$userId" },
          best: { $first: "$exercises.weight" },
          reps: { $first: "$exercises.reps" },
        },
      },
    ])
    .toArray();

  const byExercise = {};
  for (const r of rows) {
    (byExercise[r._id.exercise] ??= []).push({ userId: r._id.userId, best: r.best, reps: r.reps });
  }

  const ranks = [];
  for (const [exercise, lifters] of Object.entries(byExercise)) {
    const mine = lifters.find((l) => l.userId === req.userId);
    if (!mine) continue;

    const rank =
      1 +
      lifters.filter(
        (l) => l.best > mine.best || (l.best === mine.best && l.reps > mine.reps)
      ).length;

    ranks.push({
      exercise,
      rank,
      total: lifters.length,
      best: mine.best,
      reps: mine.reps,
      medal: rank <= 3 && lifters.length >= MIN_LIFTERS,
    });
  }

  res.json(ranks);
});

// ===== AI FEATURES ROUTES =====

// AI Workout Planner - generate workout plan from user's history
app.post("/api/ai/plan", auth, async (req, res) => {
  const { history, goal = "strength" } = req.body;

  if (!Array.isArray(history) || history.length === 0) {
    return res.status(400).json({ message: "Provide workout history" });
  }

  if (goal && !["strength", "hypertrophy", "endurance", "maintenance"].includes(goal)) {
    return res.status(400).json({ message: "Invalid goal (strength, hypertrophy, endurance, or maintenance)" });
  }

  try {
    const workoutPlan = await aiService.generateWorkoutPlan(history, goal);
    res.json(workoutPlan);
  } catch (err) {
    console.error("AI workout plan error:", err);
    res.status(500).json({ message: "Failed to generate workout plan" });
  }
});

// NLP Meal Parser - parse natural language meal description
app.post("/api/ai/parse-meal", auth, async (req, res) => {
  const { text } = req.body;

  if (!text || typeof text !== "string") {
    return res.status(400).json({ message: "Provide meal description text" });
  }

  const trimmed = text.trim();
  if (trimmed.length < 5) {
    return res.status(400).json({ message: "Meal description too short" });
  }

  try {
    const meals = await aiService.parseMealInput(text);
    res.json(meals);
  } catch (err) {
    console.error("AI meal parse error:", err);
    res.status(500).json({ message: "Failed to parse meal" });
  }
});

// AI Meal Suggestions - suggest meals matching remaining calories
app.post("/api/ai/suggest-meals", auth, async (req, res) => {
  const { foodGoal, remainingKcal, allowed, forbidden } = req.body;

  if (typeof remainingKcal !== "number" || remainingKcal <= 0) {
    return res.status(400).json({ message: "Provide valid remaining calories" });
  }

  const goal = foodGoal === "veg" || foodGoal === true ? "veg" : "non-veg";
  const allergensAvoid = Array.isArray(forbidden) ? forbidden : [];
  const allowedDiet = Array.isArray(allowed) ? allowed : [];

  try {
    const suggestions = await aiService.suggestMeals(goal, remainingKcal, allowedDiet, allergensAvoid);
    res.json(suggestions);
  } catch (err) {
    console.error("AI meal suggestions error:", err);
    res.status(500).json({ message: "Failed to suggest meals" });
  }
});

// Exercise Form Tips - get AI-generated form cues for an exercise
app.get("/api/ai/form-tips/:exercise", auth, async (req, res) => {
  const { exercise } = req.params;

  if (!exercise || typeof exercise !== "string") {
    return res.status(400).json({ message: "Provide exercise name" });
  }

  const trimmed = exercise.trim();
  if (trimmed.length < 2) {
    return res.status(400).json({ message: "Exercise name too short" });
  }

  try {
    const tips = await aiService.getFormTips(trimmed);
    res.json(tips);
  } catch (err) {
    console.error("AI form tips error:", err);
    res.status(500).json({ message: "Failed to get form tips" });
  }
});

// Weekly Program Generator - generate full week of workouts
app.post("/api/ai/weekly-program", auth, async (req, res) => {
  const { history, goal = "strength", daysPerWeek = 4 } = req.body;

  if (!Array.isArray(history)) {
    return res.status(400).json({ message: "Provide workout history" });
  }

  if (!["strength", "hypertrophy", "endurance", "maintenance"].includes(goal)) {
    return res.status(400).json({ message: "Invalid goal (strength, hypertrophy, endurance, or maintenance)" });
  }

  if (!["3", "4", "5", "6"].includes(String(daysPerWeek))) {
    return res.status(400).json({ message: "daysPerWeek must be 3, 4, 5, or 6" });
  }

  try {
    const program = await aiService.generateWeeklyProgram(history, goal, parseInt(daysPerWeek));
    res.json(program);
  } catch (err) {
    console.error("AI weekly program error:", err);
    res.status(500).json({ message: "Failed to generate weekly program" });
  }
});

// Progress Insights - AI-written takeaways from workout history
app.post("/api/ai/insights", auth, async (req, res) => {
  const { history } = req.body;

  if (!Array.isArray(history) || history.length === 0) {
    return res.status(400).json({ message: "Provide workout history (at least 1 workout)" });
  }

  try {
    const insights = await aiService.getProgressInsights(history);
    res.json(insights);
  } catch (err) {
    console.error("AI insights error:", err);
    res.status(500).json({ message: "Failed to generate insights" });
  }
});

// Rest Day Recommender - suggest how many days to rest
app.post("/api/ai/rest-suggestion", auth, async (req, res) => {
  const { lastWorkoutDaysAgo, lastVolumeKg, lastVolumeSets } = req.body;

  if (typeof lastWorkoutDaysAgo !== "number" || lastWorkoutDaysAgo < 0) {
    return res.status(400).json({ message: "Provide valid days since last workout" });
  }

  if (typeof lastVolumeKg !== "number") {
    return res.status(400).json({ message: "Provide last session volume in kg" });
  }

  if (typeof lastVolumeSets !== "number") {
    return res.status(400).json({ message: "Provide last session volume in sets" });
  }

  try {
    const recommendation = await aiService.suggestRestDay(lastWorkoutDaysAgo, lastVolumeKg, lastVolumeSets);
    res.json(recommendation);
  } catch (err) {
    console.error("AI rest suggestion error:", err);
    res.status(500).json({ message: "Failed to get rest recommendation" });
  }
});

// Exercise Substitution - suggest safer alternatives for painful exercises
app.post("/api/ai/substitution", auth, async (req, res) => {
  const { painfulExercise, painLocation } = req.body;

  if (!painfulExercise || typeof painfulExercise !== "string") {
    return res.status(400).json({ message: "Provide exercise name causing pain" });
  }

  if (!painLocation || typeof painLocation !== "string") {
    return res.status(400).json({ message: "Provide pain location (knee, lower back, shoulder, wrist, etc.)" });
  }

  try {
    const subs = await aiService.suggestSubstitution(painfulExercise.trim(), painLocation.trim());
    res.json(subs);
  } catch (err) {
    console.error("AI substitution error:", err);
    res.status(500).json({ message: "Failed to suggest substitution" });
  }
});

// Bodyweight Conversion - convert gym exercises to bodyweight versions
app.post("/api/ai/bodyweight-conversion", auth, async (req, res) => {
  const { gymExercise } = req.body;

  if (!gymExercise || typeof gymExercise !== "string") {
    return res.status(400).json({ message: "Provide gym exercise name" });
  }

  const trimmed = gymExercise.trim();
  if (trimmed.length < 2) {
    return res.status(400).json({ message: "Exercise name too short" });
  }

  try {
    const conversions = await aiService.convertToBodyweight(trimmed);
    res.json(conversions);
  } catch (err) {
    console.error("AI bodyweight conversion error:", err);
    res.status(500).json({ message: "Failed to convert to bodyweight" });
  }
});

// Macro Planning - suggest daily macro split
app.post("/api/ai/macros", auth, async (req, res) => {
  const { calorieGoal, goalType = "muscle", weightChangeGoal = 0 } = req.body;

  if (typeof calorieGoal !== "number" || calorieGoal < 1200 || calorieGoal > 6000) {
    return res.status(400).json({ message: "Calorie goal must be between 1200 and 6000" });
  }

  if (!["muscle", "weight_loss", "weight_gain", "maintenance"].includes(goalType)) {
    return res.status(400).json({ message: "Invalid goal type (muscle, weight_loss, weight_gain, maintenance)" });
  }

  try {
    const macros = await aiService.planMacros(calorieGoal, goalType, weightChangeGoal);
    res.json(macros);
  } catch (err) {
    console.error("AI macros error:", err);
    res.status(500).json({ message: "Failed to plan macros" });
  }
});

// Training Volume Estimator - estimate safe volume and progressive overload
app.post("/api/ai/volume-estimate", auth, async (req, res) => {
  const { history, experienceLevel } = req.body;

  if (!Array.isArray(history) || history.length === 0) {
    return res.status(400).json({ message: "Provide workout history" });
  }

  if (!experienceLevel || !["beginner", "intermediate", "advanced"].includes(experienceLevel)) {
    return res.status(400).json({ message: "Experience level must be beginner, intermediate, or advanced" });
  }

  try {
    const recommendations = await aiService.estimateVolume(history, experienceLevel);
    res.json(recommendations);
  } catch (err) {
    console.error("AI volume estimation error:", err);
    res.status(500).json({ message: "Failed to estimate volume" });
  }
});

// Injury Prevention - AI-written tips based on recent training patterns
app.post("/api/ai/injury-prevention", auth, async (req, res) => {
  const { history } = req.body;

  if (!Array.isArray(history) || history.length === 0) {
    return res.status(400).json({ message: "Provide workout history (at least 1 workout)" });
  }

  try {
    const tips = await aiService.preventInjury(history);
    res.json(tips);
  } catch (err) {
    console.error("AI injury prevention error:", err);
    res.status(500).json({ message: "Failed to generate injury prevention tips" });
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Server error. Check the server terminal." });
});

const PORT = process.env.PORT ?? 5000;
app.listen(PORT, "0.0.0.0", () => console.log(`MongoDB connected, server on port ${PORT}`));