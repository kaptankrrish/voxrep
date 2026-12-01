export const STORAGE_HISTORY_KEY = "voxrep_history_v1";
export const STORAGE_CUSTOM_KEY = "voxrep_custom_exercises_v1";
export const STORAGE_AUDIO_MODE_KEY = "voxrep_audio_mode_v1";

export const DEFAULT_PRESETS = [
  { id: "pushups", name: "Push-Ups", mode: "reps", target: 15, sets: 3, rest: 45, kcalPerUnit: 0.45 },
  { id: "squats", name: "Squats", mode: "reps", target: 20, sets: 3, rest: 45, kcalPerUnit: 0.5 },
  { id: "pullups", name: "Pull-Ups", mode: "reps", target: 8, sets: 3, rest: 60, kcalPerUnit: 0.85 },
  { id: "burpees", name: "Burpees", mode: "reps", target: 12, sets: 3, rest: 60, kcalPerUnit: 1.1 },
  { id: "lunges", name: "Lunges", mode: "reps", target: 16, sets: 3, rest: 45, kcalPerUnit: 0.45 },
  { id: "plank", name: "Plank Hold", mode: "timer", target: 45, sets: 3, rest: 30, kcalPerUnit: 0.12 },
  { id: "tabata", name: "HIIT Tabata", mode: "timer", target: 20, sets: 8, rest: 10, kcalPerUnit: 0.22 },
];

export function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJSON(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatTime(totalSec) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function toLocalDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

export function computeStats(history) {
  let lifetimeReps = 0;
  let prReps = 0;
  let weekWorkouts = 0;

  const now = new Date();
  const weekAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
  const daySet = new Set();

  history.forEach((h) => {
    lifetimeReps += h.totalReps || 0;
    if ((h.totalReps || 0) > prReps) prReps = h.totalReps;
    const d = new Date(h.dateISO);
    if (d >= weekAgo) weekWorkouts += 1;
    daySet.add(toLocalDateKey(d));
  });

  let streak = 0;
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!daySet.has(toLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (daySet.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { streak, lifetimeReps, weekWorkouts, prReps };
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportHistoryJSON(history) {
  downloadFile(
    `voxrep-history-${toLocalDateKey(new Date())}.json`,
    JSON.stringify(history, null, 2),
    "application/json"
  );
}

export function exportHistoryCSV(history) {
  const headers = [
    "Date",
    "Exercise",
    "Mode",
    "SetsCompleted",
    "TargetSets",
    "TotalReps",
    "DurationSec",
    "EstCalories",
  ];
  const rows = history.map((h) => [
    h.dateISO,
    `"${(h.exercise || "").replace(/"/g, '""')}"`,
    h.mode,
    h.setsCompleted,
    h.targetSets,
    h.totalReps,
    h.durationSeconds,
    h.estimatedCalories,
  ]);
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  downloadFile(`voxrep-history-${toLocalDateKey(new Date())}.csv`, csv, "text/csv");
}
