# AI Features Documentation

This fitness tracker includes comprehensive AI assistance features powered by AI models. All AI features have fallback modes that work without an API key.

## Features

### 1. AI Workout Planner 🏋️
**Routes:**
- `POST /api/ai/plan`
- Frontend: `/ai/workout-plan`
- Page: `AiWorkoutPlan.jsx`

**What it does:**
- Generates personalized push/pull/legs workout plans based on your workout history and goals
- Suggested goals: strength, hypertrophy, endurance, maintenance
- Auto-selects exercises with progressive overload + form tips
- Uses AI to suggest reps, sets, and weight increments

**Example Request:**
```json
{
  "history": [...],
  "goal": "strength"
}
```

---

### 2. NLP Meal Logger 🍎
**Routes:**
- `POST /api/ai/parse-meal`
- Frontend: `/ai/meal-logger`
- Page: `AiMealLogger.jsx`

**What it does:**
- Parses natural language meal descriptions into structured data
- Examples: "two boiled eggs and banana", "chicken rice 450 kcal"
- Suggests meals matching remaining calories and diet preferences
- Filters by veg/non-veg and allergens

**Example Request:**
```json
{
  "text": "Two boiled eggs and a banana for breakfast"
}
```

---

### 3. AI Coach Insights Dashboard 🤖
**Routes:**
- `POST /api/ai/insights`
- `POST /api/ai/injury-prevention`
- `POST /api/ai/rest-suggestion`
- Frontend: `/ai`
- Page: `AiInsights.jsx`

**What it does:**
- **Progress Insights:** AI-written takeaways from your training
- **Injury Prevention:** Tips based on your training patterns
- **Rest Suggestions:** How many days to rest
- **Macro Calculator:** AI-suggested macro split for calorie goals
- **Bodyweight Converter:** Gym → bodyweight exercise alternatives
- **Exercise Substitution:** Safer alternatives for painful exercises

**Example Request:**
```json
{
  "history": [...]
}
```

---

### 4. Exercise Form Tips 💡
**Route:**
- `GET /api/ai/form-tips/:exercise`
- Frontend: Integrated into workout form

**What it does:**
- Provides LLM-generated form cues for exercises
- Stacked confidence ratings (1-5)
- Tips appear on each exercise in the workout plan

---

### 5. Weekly Program Generator 📅
**Route:**
- `POST /api/ai/weekly-program`
- Frontend: Not yet implemented

**What it does:**
- Generates full weeks of workouts (3-6 days/week)
- Supports multiple split types: push/pull/legs, upper/lower, bro-split
- Customized to your goal and schedule

---

### 6. Macro Planner 📊
**Route:**
- `POST /api/ai/macros`
- Frontend: Integrated into AI Insights dashboard

**What it does:**
- Calculates protein, carbs, fats for daily calorie goals
- Suggests meal combinations
- Based on goal: muscle/weight_loss/weight_gain/maintenance

**Example Request:**
```json
{
  "calorieGoal": 2000,
  "goalType": "muscle",
  "weightChangeGoal": 0
}
```

---

### 7. Training Volume Estimator 📈
**Route:**
- `POST /api/ai/volume-estimate`
- Frontend: Not yet implemented

**What it does:**
- Estimates safe daily volume per muscle group
- Suggests progressive overload increments
- Recommends deload weeks

---

## Configuration

### Setting Up the AI API

To enable full AI features, set up Anthropic API:

1. Get an API key from [Anthropic](https://console.anthropic.com/)
2. Set environment variables in `.env`:
   ```bash
   ANTHROPIC_API_KEY=sk-ant-...
   ```

The app will automatically fall back to hardcoded suggestions when API is unavailable.

### Fallback Behavior

All AI features work without an API key using:
- Sensible default responses
- Math-based calculations
- Static data + simple logic
- Users still get useful assistance even if no API key is configured

## Routes Summary

```
POST /api/ai/plan          - Generate workout plan
POST /api/ai/parse-meal    - Parse natural language meal
POST /api/ai/suggest-meals - Get meal suggestions
GET  /api/ai/form-tips/:exercise - Get form tips
POST /api/ai/weekly-program - Generate weekly plan
POST /api/ai/insights      - Get progress insights
POST /api/ai/rest-suggestion - Get rest recommendations
POST /api/ai/substitution - Get exercise alternatives
POST /api/ai/bodyweight-conversion - Get bodyweight versions
POST /api/ai/macros        - Calculate macros
POST /api/ai/volume-estimate - Estimate safe volume
POST /api/ai/injury-prevention - Get injury prevention tips
```

## Frontend Pages

- `/ai/workout-plan` - Complete workout planner with AI suggestions
- `/ai/meal-logger` - NLP-based meal logging
- `/ai` - Multi-tab dashboard with all AI insights

## Best Practices

1. **Start with existing workout history** - AI features work best when you have at least 5-10 logged workouts
2. **Use session cookies** - All routes require authentication via JWT token
3. **Cache responses** - AI responses cached for 5 minutes to prevent rate limiting
4. **Fallback gracefully** - UI always shows useful information even if API call fails

## Implementation Details

- **AI Service:** `fitness-server/ai-service.js`
- **Fallback Responses:** Generated in `ai-service.js:getPlaceholderResponse()`
- **Prompt Engineering:** Custom prompts for each feature type
- **Caching:** Simple in-memory cache (5 minute TTL)
- **Error Handling:** Try/catch blocks with user feedback

## Troubleshooting

**"Failed to generate" errors:**
- Check if API key is set correctly
- Verify network connectivity
- Review server logs for detailed error messages

**Slow responses:**
- Responses cached for 5 minutes by default
- Try again after waiting a few minutes
- Check internet connection to API endpoint

**"Invalid" responses:**
- All features return sensible default data when AI is unavailable
- Review AI logs in server terminal for parsing issues
