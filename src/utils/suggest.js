const order = ["push", "pull", "legs"];

export const nextDay = (last) => order[(order.indexOf(last) + 1) % order.length];

export function suggest(exercise, history) {
  const last = history
    .flatMap((w) => w.exercises)
    .find((e) => e.name === exercise.name);

  if (!last) return { ...exercise, weight: null };

  const done = last.done !== false && last.sets >= exercise.sets && last.reps >= exercise.reps;
  return { ...exercise, weight: done ? last.weight + exercise.step : last.weight };
}