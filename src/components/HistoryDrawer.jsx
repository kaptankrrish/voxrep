import { X, Download, Trash2 } from "lucide-react";
import { exportHistoryCSV, exportHistoryJSON, formatTime, toLocalDateKey } from "../data/presets";

export function HistoryDrawer({ open, onClose, history, onClearHistory }) {
  if (!open) return null;

  const days = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    days.push({
      key: toLocalDateKey(d),
      label: d.toLocaleDateString(undefined, { weekday: "short" }),
      reps: 0,
    });
  }

  let weeklyReps = 0;
  history.forEach((h) => {
    const key = toLocalDateKey(new Date(h.dateISO));
    const match = days.find((d) => d.key === key);
    if (match) {
      match.reps += h.totalReps || Math.max(1, Math.round(h.durationSeconds / 5));
      weeklyReps += h.totalReps || 0;
    }
  });

  const maxVal = Math.max(10, ...days.map((d) => d.reps));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-card w-full sm:max-w-md h-full sm:rounded-l-2xl p-5 flex flex-col gap-4 overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-bold">Workout History &amp; Analytics</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-zinc-100"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 7-Day Activity Bar Chart */}
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-bold mb-3">
            <span>Last 7 Days Activity</span>
            <span className="text-volt">{weeklyReps} reps</span>
          </div>
          <div className="grid grid-cols-7 gap-2 h-28 items-end">
            {days.map((d) => {
              const pct = d.reps > 0 ? Math.max(12, Math.round((d.reps / maxVal) * 100)) : 6;
              return (
                <div key={d.key} className="flex flex-col items-center justify-end gap-1.5 h-full">
                  <div
                    className={`w-full max-w-[28px] rounded-t-md rounded-b-sm transition-all ${
                      d.reps === 0
                        ? "bg-white/10"
                        : "bg-gradient-to-b from-volt to-volt/35"
                    }`}
                    style={{ height: `${pct}%` }}
                    title={`${d.label}: ${d.reps}`}
                  />
                  <span className="text-[11px] font-semibold text-zinc-500">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Export & Clear Actions */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportHistoryJSON(history)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => exportHistoryCSV(history)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-crimson/15 hover:bg-crimson/25 border border-crimson/40 text-crimson text-xs font-semibold ml-auto"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>

        {/* Session Logs */}
        <div className="flex flex-col gap-2.5">
          {history.length === 0 ? (
            <p className="text-sm text-zinc-500 text-center py-8">
              No workouts logged yet. Complete a session to see your analytics!
            </p>
          ) : (
            history.map((h) => {
              const dateStr = new Date(h.dateISO).toLocaleString(undefined, {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });
              const metric = h.mode === "reps" ? `${h.totalReps} reps` : formatTime(h.durationSeconds);
              return (
                <div
                  key={h.id}
                  className="bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-sm">{h.exercise}</div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      {dateStr} &bull; {h.setsCompleted}/{h.targetSets} sets &bull;{" "}
                      {formatTime(h.durationSeconds)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-extrabold text-sm text-volt">{metric}</div>
                    <div className="text-[11px] text-zinc-400">{h.estimatedCalories} kcal</div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
