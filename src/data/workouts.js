const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toDateString();
};

export const plan = {
  push: [
    { name: "Bench press", sets: 3, reps: 10, step: 2.5 },
    { name: "Shoulder press", sets: 3, reps: 8, step: 2.5 },
  ],
  pull: [
    { name: "Lat pulldown", sets: 3, reps: 10, step: 2.5 },
    { name: "Seated row", sets: 3, reps: 10, step: 2.5 },
  ],
  legs: [
    { name: "Leg press", sets: 3, reps: 10, step: 5 },
    { name: "Leg curl", sets: 3, reps: 10, step: 2.5 },
  ],
};

// newest first
export const history = [
  {
    date: daysAgo(1),
    day: "push",
    exercises: [
      { name: "Bench press", sets: 3, reps: 10, weight: 30 },
      { name: "Shoulder press", sets: 3, reps: 8, weight: 15 },
    ],
  },
  {
    date: daysAgo(3),
    day: "pull",
    exercises: [
      { name: "Lat pulldown", sets: 3, reps: 10, weight: 32.5 },
      { name: "Seated row", sets: 3, reps: 8, weight: 30 },
    ],
  },
];