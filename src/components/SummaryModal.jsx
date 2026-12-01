import { Trophy } from "lucide-react";
import { formatTime } from "../data/presets";

export function SummaryModal({ summary, onClose }) {
  if (!summary) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="glass-card rounded-2xl w-full max-w-md p-6 flex flex-col gap-4 text-center">
        <div className="mx-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-volt/15 text-volt text-xs font-extrabold tracking-widest">
          {summary.isNewPR && <Trophy className="w-3.5 h-3.5" />}
          <span>{summary.isNewPR ? "NEW PERSONAL RECORD!" : "WORKOUT SAVED"}</span>
        </div>

        <div>
          <h3 className="font-display text-2xl font-bold">Session Complete!</h3>
          <p className="text-sm text-zinc-400 mt-1">{summary.record.exercise}</p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-white/5 border border-white/10 rounded-xl p-3">
            <div className="text-[10px] font-bold tracking-widest text-zinc-500">
              {summary.record.mode === "reps" ? "TOTAL REPS" : "WORK TIME"}
            </div>
            <div className="tabular-nums text-2xl font-extrabold text-volt mt-1">
              {summary.record.mode === "reps"
                ? summary.record.totalReps
                : formatTime(summary.record.durationSeconds)}
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3">
            <div className="text-[10px] font-bold tracking-widest text-zinc-500">SETS</div>
            <div className="tabular-nums text-2xl font-extrabold mt-1">
              {summary.record.setsCompleted} / {summary.record.targetSets}
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3">
            <div className="text-[10px] font-bold tracking-widest text-zinc-500">DURATION</div>
            <div className="tabular-nums text-2xl font-extrabold text-cyanpulse mt-1">
              {formatTime(summary.record.durationSeconds)}
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-3">
            <div className="text-[10px] font-bold tracking-widest text-zinc-500">EST. CALORIES</div>
            <div className="tabular-nums text-2xl font-extrabold mt-1">
              {summary.record.estimatedCalories} kcal
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-1 w-full py-3 rounded-xl bg-volt text-obsidian font-extrabold text-sm"
        >
          Done
        </button>
      </div>
    </div>
  );
}
