import { ChevronLeft, Play, Pause, SkipForward, RotateCcw, CheckCircle2 } from "lucide-react";
import { formatTime } from "../data/presets";

const RING_CIRCUMFERENCE = 2 * Math.PI * 140;

export function WorkoutStage({
  exercise,
  status,
  currentSet,
  currentReps,
  timerRemaining,
  restRemaining,
  elapsedSeconds,
  completedSetsData,
  bumpKey,
  isListening,
  micBars,
  micVolume,
  transcriptState,
  onBack,
  onPrimaryTap,
  onStartPause,
  onRestOrNextSet,
  onResetSet,
  onFinishAndSave,
}) {
  const isResting = status === "resting";
  const isPaused = status === "paused";
  const isRepsMode = exercise.mode === "reps";

  let phaseLabel = "ACTIVE SET";
  let mainDisplay = currentReps;
  let targetDisplay = `OF ${exercise.target} REPS`;
  let progressRatio = 0;
  let primaryTapLabel = "+1 REP";
  let primaryTapSub = 'Or say "Count" / "One"';

  if (isResting) {
    phaseLabel = "RESTING — BREATHE";
    mainDisplay = restRemaining;
    targetDisplay = `NEXT: SET ${currentSet + 1} OF ${exercise.sets}`;
    progressRatio = exercise.rest > 0 ? (exercise.rest - restRemaining) / exercise.rest : 1;
    primaryTapLabel = "+10s REST";
    primaryTapSub = 'Or say "Add time" / "Plus ten"';
  } else if (isRepsMode) {
    phaseLabel =
      status === "ready" ? 'READY — SAY "START" OR "COUNT"' : isPaused ? "PAUSED" : "ACTIVE SET";
    mainDisplay = currentReps;
    targetDisplay = `OF ${exercise.target} REPS`;
    progressRatio = exercise.target > 0 ? Math.min(1, currentReps / exercise.target) : 0;
  } else {
    phaseLabel = status === "ready" ? 'READY — SAY "START"' : isPaused ? "PAUSED" : "HOLD / WORK";
    mainDisplay = timerRemaining;
    targetDisplay = `SECONDS (TARGET ${exercise.target}s)`;
    progressRatio =
      exercise.target > 0 ? Math.min(1, (exercise.target - timerRemaining) / exercise.target) : 0;
    primaryTapLabel = "+10 SECONDS";
    primaryTapSub = 'Or say "Add time" / "Plus ten"';
  }

  const dashOffset = RING_CIRCUMFERENCE * (1 - progressRatio);
  const ringStroke = isResting ? "#00E5FF" : isPaused ? "#FFB800" : "#CCFF00";
  const phaseColor = isResting ? "text-cyanpulse" : isPaused ? "text-amberpulse" : "text-volt";

  return (
    <section
      className="glass-card rounded-3xl p-4 sm:p-6 flex flex-col gap-4 sm:gap-6"
      aria-live="polite"
    >
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-semibold transition"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Exercises</span>
        </button>

        <div className="order-3 sm:order-2 basis-full sm:basis-auto sm:flex-1 flex sm:flex-col items-center justify-between sm:justify-center gap-2 text-left sm:text-center">
          <span
            className={`text-[10px] font-extrabold tracking-[0.14em] px-2.5 py-0.5 rounded-full ${
              isRepsMode ? "bg-volt/15 text-volt" : "bg-cyanpulse/15 text-cyanpulse"
            }`}
          >
            {isRepsMode ? "VOICE REP COUNTER" : "COUNTDOWN TIMER"}
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-bold">{exercise.name}</h2>
        </div>

        <div className="order-2 sm:order-3 flex items-center gap-2">
          <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-center">
            <div className="text-[9px] font-bold tracking-widest text-zinc-500">SET</div>
            <div className="tabular-nums text-sm sm:text-base font-bold">
              {currentSet} / {exercise.sets}
            </div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-center">
            <div className="text-[9px] font-bold tracking-widest text-zinc-500">ELAPSED</div>
            <div className="tabular-nums text-sm sm:text-base font-bold">
              {formatTime(elapsedSeconds)}
            </div>
          </div>
        </div>
      </div>

      {/* Centerpiece Radial Ring + Audio Waveform */}
      <div className="flex flex-col items-center gap-3.5 sm:gap-4">
        <div className="relative w-[min(260px,68vw)] sm:w-[min(320px,78vw)] h-[min(260px,68vw)] sm:h-[min(320px,78vw)] grid place-items-center">
          {/* Audio-Reactive Mic Pulse Ring */}
          <div
            className="absolute inset-2.5 rounded-full border-2 pointer-events-none transition-transform duration-75"
            style={{
              borderColor: ringStroke,
              transform: `scale(${(1 + micVolume * 0.14).toFixed(3)})`,
              opacity: (0.14 + micVolume * 0.65).toFixed(2),
            }}
          />

          <svg className="w-full h-full -rotate-90" viewBox="0 0 320 320">
            <circle
              cx="160"
              cy="160"
              r="140"
              fill="none"
              stroke="rgba(255,255,255,0.07)"
              strokeWidth="14"
            />
            <circle
              cx="160"
              cy="160"
              r="140"
              fill="none"
              stroke={ringStroke}
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset.toFixed(2)}
              style={{
                transition: "stroke-dashoffset 0.3s cubic-bezier(0.22,1,0.36,1), stroke 0.3s ease",
                filter: `drop-shadow(0 0 12px ${ringStroke}66)`,
              }}
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
            <span className={`text-[10px] sm:text-xs font-extrabold tracking-[0.14em] mb-1 ${phaseColor}`}>
              {phaseLabel}
            </span>
            <div
              key={bumpKey}
              className="tabular-nums text-[clamp(4rem,16vw,7rem)] font-extrabold leading-[0.95] tracking-tight text-zinc-50"
            >
              {mainDisplay}
            </div>
            <div className="tabular-nums mt-2 text-xs sm:text-sm font-bold tracking-wider text-zinc-400">
              {targetDisplay}
            </div>
          </div>
        </div>

        {/* 16-Bar Real-Time Audio Waveform */}
        <div className="flex items-center justify-center gap-1 h-8" aria-hidden="true">
          {micBars.map((level, idx) => (
            <div
              key={idx}
              className="w-1.5 rounded-full transition-all duration-75"
              style={{
                height: `${Math.max(5, Math.round(level * 30))}px`,
                backgroundColor: isResting ? "#00E5FF" : "#CCFF00",
                opacity: 0.3 + level * 0.7,
              }}
            />
          ))}
        </div>

        {/* Completed Sets Chips */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: exercise.sets }, (_, i) => i + 1).map((s) => {
            const done = s < currentSet;
            const current = s === currentSet;
            const val = completedSetsData[s - 1];
            return (
              <span
                key={s}
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  done
                    ? "bg-volt/15 border-volt/40 text-volt"
                    : current
                    ? "border-zinc-200 text-zinc-100 bg-white/5"
                    : "border-white/10 text-zinc-500 bg-white/[0.02]"
                }`}
              >
                {done
                  ? `Set ${s}: ${val ?? exercise.target}${isRepsMode ? "" : "s"}`
                  : `Set ${s}`}
              </span>
            );
          })}
        </div>
      </div>

      {/* Glove / Elbow-Friendly Fallback Controls */}
      <div className="flex flex-col gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onPrimaryTap}
          className="w-full min-h-[74px] sm:min-h-[82px] rounded-2xl bg-volt text-obsidian font-display font-extrabold flex flex-col items-center justify-center active:scale-[0.98] transition select-none"
        >
          <span className="text-xl sm:text-2xl tracking-wide">{primaryTapLabel}</span>
          <span className="font-sans text-xs font-semibold opacity-75">{primaryTapSub}</span>
        </button>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={onStartPause}
            className="min-h-[54px] sm:min-h-[60px] rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 font-display font-bold text-sm inline-flex items-center justify-center gap-2 active:scale-95 transition"
          >
            {status === "active" || status === "resting" ? (
              <>
                <Pause className="w-4 h-4" />
                <span>PAUSE</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>{status === "paused" ? "RESUME" : "START"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRestOrNextSet}
            className="min-h-[54px] sm:min-h-[60px] rounded-xl bg-cyanpulse/15 hover:bg-cyanpulse/25 border border-cyanpulse/35 text-cyanpulse font-display font-bold text-sm inline-flex items-center justify-center gap-2 active:scale-95 transition"
          >
            <SkipForward className="w-4 h-4" />
            <span>REST / NEXT</span>
          </button>

          <button
            type="button"
            onClick={onResetSet}
            className="min-h-[54px] sm:min-h-[60px] rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-zinc-300 font-display font-bold text-sm inline-flex items-center justify-center gap-2 active:scale-95 transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>RESET</span>
          </button>

          <button
            type="button"
            onClick={onFinishAndSave}
            className="min-h-[54px] sm:min-h-[60px] rounded-xl bg-crimson/15 hover:bg-crimson/25 border border-crimson/40 text-crimson font-display font-bold text-sm inline-flex items-center justify-center gap-2 active:scale-95 transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>FINISH &amp; SAVE</span>
          </button>
        </div>
      </div>

      {/* Live Voice Transcript Pill */}
      <div className="flex justify-center">
        <div className="glass-card rounded-2xl sm:rounded-full px-4 py-2.5 flex flex-wrap items-center justify-center gap-2.5 max-w-full text-xs sm:text-sm text-zinc-400 text-center">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              isListening ? "bg-volt shadow-[0_0_10px_#CCFF00] animate-pulse" : "bg-zinc-600"
            }`}
          />
          <span>
            Heard: &ldquo;{transcriptState.heard}&rdquo;
            {transcriptState.action && (
              <>
                {" "}
                &rarr; <strong className="text-volt">{transcriptState.action}</strong>
              </>
            )}
          </span>
        </div>
      </div>
    </section>
  );
}
