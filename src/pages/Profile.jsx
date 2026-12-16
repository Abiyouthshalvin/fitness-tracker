import { useEffect, useState } from "react";
import { api } from "../api";
import RankList from "../components/RankList";

const box = "rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md";
const input = "mt-1 w-full rounded-lg border border-white/30 bg-white/10 p-2 text-white";

// crops to a centred square and shrinks it so it stays small in the database
function resizeImage(file, size = 256) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      canvas
        .getContext("2d")
        .drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Choose a valid image file"));
    };
    img.src = url;
  });
}

function Stat({ label, value, unit }) {
  return (
    <div className="rounded-xl border border-white/20 bg-white/10 p-4 text-center">
      <p className="text-sm text-gray-300">{label}</p>
      <p className="mt-1 text-2xl font-bold">
        {value ?? "—"}
        {value != null && <span className="text-base font-normal text-gray-300"> {unit}</span>}
      </p>
    </div>
  );
}

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  useEffect(() => {
    api("/profile").then(setProfile).catch((e) => setError(e.message));
  }, []);

  if (error) return <p>{error}</p>;
  if (!profile) return <p>Loading...</p>;

  const { name, email, photo, weight, targetWeight, calorieGoal } = profile;

  let progress = "Add your weights to see your progress";
  if (weight != null && targetWeight != null) {
    const diff = Math.round((weight - targetWeight) * 10) / 10;
    progress =
      diff > 0 ? `${diff} kg to lose`
      : diff < 0 ? `${-diff} kg to gain`
      : "Target reached 🎉";
  }

  async function savePhoto(newPhoto) {
    setPhotoBusy(true);
    try {
      await api("/profile", { method: "PUT", body: JSON.stringify({ photo: newPhoto }) });
      setProfile((p) => ({ ...p, photo: newPhoto }));
    } catch (err) {
      alert(err.message);
    } finally {
      setPhotoBusy(false);
    }
  }

  async function pickPhoto(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return alert("Choose an image file");

    try {
      await savePhoto(await resizeImage(file));
    } catch (err) {
      alert(err.message);
    }
  }

  async function save(e) {
    e.preventDefault();
    const data = new FormData(e.target);
    const num = (key) => (data.get(key) === "" ? null : Number(data.get(key)));
    const changes = {
      weight: num("weight"),
      targetWeight: num("targetWeight"),
      calorieGoal: Number(data.get("calorieGoal")),
    };

    setSaving(true);
    try {
      await api("/profile", { method: "PUT", body: JSON.stringify(changes) });
      setProfile({ ...profile, ...changes });
      setEditing(false);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <section className={`${box} text-center`}>
        {photo ? (
          <img src={photo} alt="Your profile" className="mx-auto h-24 w-24 rounded-full object-cover" />
        ) : (
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-orange-600 text-4xl font-bold">
            {name.trim()[0]?.toUpperCase()}
          </div>
        )}

        <div className="mt-3 flex justify-center gap-3 text-sm">
          <label className={`cursor-pointer rounded-lg border border-white/30 px-3 py-1 ${photoBusy ? "opacity-50" : ""}`}>
            {photoBusy ? "Saving..." : photo ? "Change photo" : "Add photo"}
            <input type="file" accept="image/*" hidden disabled={photoBusy} onChange={pickPhoto} />
          </label>
          {photo && (
            <button
              type="button"
              disabled={photoBusy}
              onClick={() => savePhoto(null)}
              className="rounded-lg px-3 py-1 text-red-300 hover:bg-white/10"
            >
              Remove
            </button>
          )}
        </div>

        <h2 className="mt-3 text-2xl font-bold">{name}</h2>
        <p className="text-gray-300">{email}</p>
      </section>

      {!editing ? (
        <>
          <section className="grid grid-cols-2 gap-3">
            <Stat label="Current weight" value={weight} unit="kg" />
            <Stat label="Target weight" value={targetWeight} unit="kg" />
            <div className="col-span-2">
              <Stat label="Daily calorie intake" value={calorieGoal} unit="kcal" />
            </div>
          </section>

          <p className={`${box} text-center font-semibold text-orange-300`}>{progress}</p>

          <RankList />

          <button
            onClick={() => setEditing(true)}
            className="w-full rounded-lg bg-orange-600 p-3 font-semibold"
          >
            Edit profile
          </button>
        </>
      ) : (
        <form onSubmit={save} className={`${box} space-y-4`}>
          <label className="block text-sm">
            Current weight (kg)
            <input name="weight" type="number" min="1" max="499" step="0.1"
              defaultValue={weight ?? ""} className={input} />
          </label>

          <label className="block text-sm">
            Target weight (kg)
            <input name="targetWeight" type="number" min="1" max="499" step="0.1"
              defaultValue={targetWeight ?? ""} className={input} />
          </label>

          <label className="block text-sm">
            Daily calorie intake (kcal)
            <input name="calorieGoal" type="number" required min="1200" max="6000" step="1"
              defaultValue={calorieGoal} className={input} />
          </label>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="w-full rounded-lg border border-white/30 p-3"
            >
              Cancel
            </button>
            <button disabled={saving} className="w-full rounded-lg bg-orange-600 p-3 font-semibold disabled:opacity-50">
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}