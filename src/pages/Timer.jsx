import { useEffect, useState } from "react";

const KEY = "restTimerEnd";
const presets = [30, 60, 90, 120, 180];
const box = "rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md";

function readEnd() {
  try {
    const end = Number(localStorage.getItem(KEY));
    return end > Date.now() ? end : null;
  } catch {
    return null;
  }
}

function writeEnd(end) {
  try {
    if (end) localStorage.setItem(KEY, String(end));
    else localStorage.removeItem(KEY);
  } catch {
    // timer still works, it just won't survive leaving the page
  }
}

function alertUser() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    osc.frequency.value = 880;
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // sound isn't available
  }
  navigator.vibrate?.([300, 150, 300]);
}

export default function Timer() {
  const [endAt, setEndAt] = useState(readEnd);
  const [left, setLeft] = useState(() => (endAt ? Math.ceil((endAt - Date.now()) / 1000) : 0));
  const [finished, setFinished] = useState(false);
  const [custom, setCustom] = useState("");

  useEffect(() => {
    if (!endAt) return;

    const tick = () => {
      const seconds = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) {
        writeEnd(null);
        setEndAt(null);
        setFinished(true);
        alertUser();
      }
    };

    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [endAt]);

  function start(seconds) {
    if (!Number.isInteger(seconds) || seconds < 1 || seconds > 3600)
      return alert("Enter a time between 1 and 3600 seconds");

    const end = Date.now() + seconds * 1000;
    writeEnd(end);
    setFinished(false);
    setLeft(seconds);
    setEndAt(end);
  }

  function stop() {
    writeEnd(null);
    setEndAt(null);
    setLeft(0);
    setFinished(false);
  }

  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

  return (
    <>
      <section className={`${box} text-center`}>
        <p className="text-sm text-gray-300">Rest timer</p>
        <p className="my-4 text-7xl font-bold tabular-nums" aria-live="off">
          {time}
        </p>
        <p className="h-6 font-semibold text-green-400">{finished && "Rest over. Start your next set 💪"}</p>

        <button
          type="button"
          onClick={stop}
          disabled={!endAt && !finished}
          className="mt-3 rounded-lg border border-white/30 px-6 py-2 disabled:opacity-40"
        >
          Stop
        </button>
      </section>

      <section className={box}>
        <h2 className="mb-3 font-semibold text-orange-300">Choose rest time</h2>
        <div className="grid grid-cols-3 gap-3">
          {presets.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => start(s)}
              className="rounded-lg bg-orange-600 p-3 font-semibold"
            >
              {s >= 60 && s % 60 === 0 ? `${s / 60} min` : `${s}s`}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(Number(custom));
          }}
          className="mt-4 flex gap-2"
        >
          <input
            type="number"
            min="1"
            max="3600"
            required
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder="Custom seconds"
            aria-label="Custom seconds"
            className="w-full rounded-lg border border-white/30 bg-white/10 p-2 text-white"
          />
          <button className="shrink-0 rounded-lg border border-white/30 px-4">Start</button>
        </form>
      </section>
    </>
  );
}