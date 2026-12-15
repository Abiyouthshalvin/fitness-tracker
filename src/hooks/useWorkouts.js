import { useEffect, useState } from "react";
import { api } from "../api";

export function useWorkouts() {
  const [history, setHistory] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/workouts")
      .then(setHistory)
      .catch((e) => setError(e.message));
  }, []);

  return { history, setHistory, error };
}