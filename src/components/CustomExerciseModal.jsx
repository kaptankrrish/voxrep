import { useState } from "react";
import { X } from "lucide-react";

export function CustomExerciseModal({ open, onClose, onSave }) {
  const [name, setName] = useState("");
  const [mode, setMode] = useState("reps");
  const [target, setTarget] = useState(15);
  const [sets, setSets] = useState(3);
  const [rest, setRest] = useState(45);

  if (!open) return null;

  function handleModeChange(nextMode) {
    setMode(nextMode);
    setTarget(nextMode === "reps" ? 15 : 45);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: `custom-${Date.now().toString(36)}`,
      name: name.trim(),
      mode,
      target: Math.max(1, Number(target) || 15),
      sets: Math.max(1, Number(sets) || 3),
      rest: Math.max(5, Number(rest) || 45),
      kcalPerUnit: mode === "reps" ? 0.5 : 0.15,
      isCustom: true,
    });
    setName("");
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="glass-card rounded-2xl w-full max-w-md p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-bold">Create Custom Exercise</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-zinc-100"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="customName" className="text-xs font-semibold text-zinc-400">
              Exercise Name
            </label>
            <input
              id="customName"
              type="text"
              required
              maxLength={36}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Kettlebell Swings"
              className="bg-white/5 border border-white/15 rounded-xl px-3 py-2.5 text-sm text-zinc-100 focus:border-volt outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-zinc-400">Workout Mode</span>
            <div className="grid grid-cols-2 gap-2.5">
              <label
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs sm:text-sm cursor-pointer ${
                  mode === "reps"
                    ? "bg-volt/15 border-volt/50 text-volt font-semibold"
                    : "bg-white/5 border-white/10 text-zinc-300"
                }`}
              >
                <input
                  type="radio"
                  name="customMode"
                  checked={mode === "reps"}
                  onChange={() => handleModeChange("reps")}
                  className="accent-[#CCFF00]"
                />
                <span>Voice Rep Counter</span>
              </label>
              <label
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs sm:text-sm cursor-pointer ${
                  mode === "timer"
                    ? "bg-cyanpulse/15 border-cyanpulse/50 text-cyanpulse font-semibold"
                    : "bg-white/5 border-white/10 text-zinc-300"
                }`}
              >
                <input
                  type="radio"
                  name="customMode"
                  checked={mode === "timer"}
                  onChange={() => handleModeChange("timer")}
                  className="accent-[#00E5FF]"
                />
                <span>Countdown Timer</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="flex flex-col gap-1">
              <label htmlFor="customTarget" className="text-xs font-semibold text-zinc-400">
                {mode === "reps" ? "Target Reps / Set" : "Hold Duration (s)"}
              </label>
              <input
                id="customTarget"
                type="number"
                min={1}
                max={500}
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                required
                className="bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:border-volt outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="customSets" className="text-xs font-semibold text-zinc-400">
                Total Sets
              </label>
              <input
                id="customSets"
                type="number"
                min={1}
                max={30}
                value={sets}
                onChange={(e) => setSets(e.target.value)}
                required
                className="bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:border-volt outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="customRest" className="text-xs font-semibold text-zinc-400">
                Auto-Rest (sec)
              </label>
              <input
                id="customRest"
                type="number"
                min={5}
                max={300}
                value={rest}
                onChange={(e) => setRest(e.target.value)}
                required
                className="bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:border-volt outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-white/15 text-sm font-semibold text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-volt text-obsidian text-sm font-extrabold"
            >
              Save &amp; Load Exercise
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
