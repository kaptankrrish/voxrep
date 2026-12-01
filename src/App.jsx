import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import {
  DEFAULT_PRESETS,
  STORAGE_AUDIO_MODE_KEY,
  STORAGE_CUSTOM_KEY,
  STORAGE_HISTORY_KEY,
  computeStats,
  loadJSON,
  saveJSON,
} from "./data/presets";
import { audioEngine } from "./utils/audioEngine";
import { useVoiceEngine } from "./hooks/useVoiceEngine";
import { useWakeLock } from "./hooks/useWakeLock";
import { Header } from "./components/Header";
import { KpiStrip } from "./components/KpiStrip";
import { PresetLauncher } from "./components/PresetLauncher";
import { WorkoutStage } from "./components/WorkoutStage";
import { CustomExerciseModal } from "./components/CustomExerciseModal";
import { CheatSheetModal } from "./components/CheatSheetModal";
import { SummaryModal } from "./components/SummaryModal";
import { HistoryDrawer } from "./components/HistoryDrawer";

export default function App() {
  const [audioMode, setAudioMode] = useState(
    () => localStorage.getItem(STORAGE_AUDIO_MODE_KEY) || "voice_beep"
  );
  const [customExercises, setCustomExercises] = useState(() => loadJSON(STORAGE_CUSTOM_KEY, []));
  const [history, setHistory] = useState(() => loadJSON(STORAGE_HISTORY_KEY, []));

  // Active workout state
  const [exercise, setExercise] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | ready | active | paused | resting
  const [currentSet, setCurrentSet] = useState(1);
  const [currentReps, setCurrentReps] = useState(0);
  const [totalRepsCompleted, setTotalRepsCompleted] = useState(0);
  const [completedSetsData, setCompletedSetsData] = useState([]);
  const [timerRemaining, setTimerRemaining] = useState(0);
  const [restRemaining, setRestRemaining] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [bumpKey, setBumpKey] = useState(0);

  // Modals & Drawers
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [summaryData, setSummaryData] = useState(null);

  // Keep a mutable ref of latest state for interval/voice callbacks
  const stateRef = useRef({});
  stateRef.current = {
    audioMode,
    exercise,
    status,
    currentSet,
    currentReps,
    totalRepsCompleted,
    completedSetsData,
    timerRemaining,
    restRemaining,
    elapsedSeconds,
    history,
  };

  useWakeLock(Boolean(exercise) && status !== "idle");

  const finishWorkoutSession = useCallback((completedAllSets) => {
    const s = stateRef.current;
    if (!s.exercise) return;
    const ex = s.exercise;

    const setsArr = [...s.completedSetsData];
    if (!completedAllSets && ex.mode === "reps" && s.currentReps > 0 && setsArr.length < s.currentSet) {
      setsArr.push(s.currentReps);
    }

    const setsDone = Math.max(setsArr.length, completedAllSets ? ex.sets : 0);
    const totalUnits =
      ex.mode === "reps"
        ? s.totalRepsCompleted
        : setsArr.reduce((a, b) => a + b, 0) || s.elapsedSeconds;
    const estCalories = Math.max(1, Math.round(totalUnits * (ex.kcalPerUnit || 0.4)));

    const record = {
      id: Date.now().toString(36),
      exercise: ex.name,
      mode: ex.mode,
      dateISO: new Date().toISOString(),
      setsCompleted: setsDone,
      targetSets: ex.sets,
      totalReps: ex.mode === "reps" ? s.totalRepsCompleted : 0,
      durationSeconds: s.elapsedSeconds,
      estimatedCalories: estCalories,
    };

    const prevPR = computeStats(s.history).prReps;
    const nextHistory = [record, ...s.history];
    setHistory(nextHistory);
    saveJSON(STORAGE_HISTORY_KEY, nextHistory);

    audioEngine.playCompleteChime(s.audioMode);
    audioEngine.speak(s.audioMode, "Workout complete! Great job.", true);

    setStatus("idle");
    setSummaryData({
      record,
      isNewPR: record.totalReps > prevPR && record.totalReps > 0,
    });
  }, []);

  const completeCurrentSet = useCallback(
    (overrideCurrentReps) => {
      const s = stateRef.current;
      if (!s.exercise) return;
      const ex = s.exercise;
      const repsVal = overrideCurrentReps ?? s.currentReps;
      const loggedValue = ex.mode === "reps" ? repsVal : ex.target - s.timerRemaining;

      setCompletedSetsData((prev) => [...prev, Math.max(0, loggedValue)]);

      if (s.currentSet >= ex.sets) {
        finishWorkoutSession(true);
        return;
      }

      setStatus("resting");
      setRestRemaining(ex.rest);
      audioEngine.playRestChime(s.audioMode);
      audioEngine.speak(s.audioMode, `Set complete, resting ${ex.rest} seconds`, true);
    },
    [finishWorkoutSession]
  );

  const advanceToNextSet = useCallback(() => {
    const s = stateRef.current;
    if (!s.exercise) return;
    setCurrentSet((prev) => prev + 1);
    setCurrentReps(0);
    setTimerRemaining(s.exercise.mode === "timer" ? s.exercise.target : 0);
    setRestRemaining(0);
    setStatus("active");
    audioEngine.playGoChime(s.audioMode);
    audioEngine.speak(s.audioMode, "Go!", true);
  }, []);

  const handleStartResume = useCallback(() => {
    const s = stateRef.current;
    if (!s.exercise) return;
    audioEngine.ensureContext();
    if (s.status === "ready" || s.status === "paused") {
      setStatus("active");
      audioEngine.playGoChime(s.audioMode);
      audioEngine.speak(s.audioMode, "Go!", true);
    }
  }, []);

  const handlePause = useCallback(() => {
    const s = stateRef.current;
    if (!s.exercise) return;
    if (s.status === "active" || s.status === "resting") {
      setStatus("paused");
      audioEngine.playTick(s.audioMode);
      audioEngine.speak(s.audioMode, "Paused", true);
    }
  }, []);

  const handleResetSet = useCallback(() => {
    const s = stateRef.current;
    if (!s.exercise) return;
    if (s.exercise.mode === "reps") {
      setCurrentReps(0);
    } else {
      setTimerRemaining(s.exercise.target);
    }
    audioEngine.playTick(s.audioMode);
    audioEngine.speak(s.audioMode, "Reset", true);
  }, []);

  const handleAddTime = useCallback((seconds = 10) => {
    const s = stateRef.current;
    if (!s.exercise) return;
    if (s.status === "resting") {
      setRestRemaining((prev) => prev + seconds);
      audioEngine.playTick(s.audioMode);
      audioEngine.speak(s.audioMode, `Plus ${seconds} seconds`, true);
    } else if (s.exercise.mode === "timer") {
      setTimerRemaining((prev) => prev + seconds);
      audioEngine.playTick(s.audioMode);
      audioEngine.speak(s.audioMode, `Plus ${seconds} seconds`, true);
    }
  }, []);

  const handleRestOrNextSet = useCallback(() => {
    const s = stateRef.current;
    if (!s.exercise) return;
    if (s.status === "resting") {
      advanceToNextSet();
    } else if (s.status === "active" || s.status === "paused" || s.status === "ready") {
      completeCurrentSet();
    }
  }, [advanceToNextSet, completeCurrentSet]);

  const handleRepIncrement = useCallback(() => {
    const s = stateRef.current;
    if (!s.exercise || s.exercise.mode !== "reps") return;
    if (s.status !== "active" && s.status !== "ready") return;

    if (s.status === "ready") {
      setStatus("active");
    }

    const nextReps = s.currentReps + 1;
    setCurrentReps(nextReps);
    setTotalRepsCompleted((prev) => prev + 1);
    setBumpKey((k) => k + 1);
    audioEngine.playRepChime(s.audioMode);

    const target = s.exercise.target;
    if (nextReps >= target) {
      completeCurrentSet(nextReps);
      return;
    }

    if (target >= 6 && nextReps === Math.floor(target / 2)) {
      audioEngine.speak(s.audioMode, `${nextReps}, halfway there!`, true);
    } else if (target >= 6 && target - nextReps === 3) {
      audioEngine.speak(s.audioMode, `${nextReps}, last 3 reps!`, true);
    } else {
      audioEngine.speak(s.audioMode, String(nextReps), true);
    }
  }, [completeCurrentSet]);

  const handleFinishAndSave = useCallback(() => {
    finishWorkoutSession(false);
  }, [finishWorkoutSession]);

  const voice = useVoiceEngine({
    workoutStatus: status,
    exerciseMode: exercise?.mode,
    onRep: handleRepIncrement,
    onStartResume: handleStartResume,
    onPause: handlePause,
    onRestOrNextSet: handleRestOrNextSet,
    onAddTime: handleAddTime,
    onResetSet: handleResetSet,
    onFinishAndSave: handleFinishAndSave,
  });

  const { stopListening } = voice;

  // Stop listening when workout finishes / returns to idle
  useEffect(() => {
    if (status === "idle") {
      stopListening();
    }
  }, [status, stopListening]);

  // 1-second workout & rest ticker
  useEffect(() => {
    if (status !== "active" && status !== "resting") return;

    const id = setInterval(() => {
      const s = stateRef.current;
      if (!s.exercise) return;

      setElapsedSeconds((prev) => prev + 1);

      if (s.status === "active" && s.exercise.mode === "timer") {
        const nextT = Math.max(0, s.timerRemaining - 1);
        setTimerRemaining(nextT);

        if (s.exercise.target >= 12 && nextT === Math.floor(s.exercise.target / 2)) {
          audioEngine.speak(s.audioMode, "Halfway there", true);
        } else if (nextT > 0 && nextT <= 3) {
          audioEngine.playTick(s.audioMode);
          audioEngine.speak(s.audioMode, String(nextT), true);
        }

        if (nextT <= 0) {
          completeCurrentSet();
        }
      } else if (s.status === "resting") {
        const nextR = Math.max(0, s.restRemaining - 1);
        setRestRemaining(nextR);

        if (nextR > 0 && nextR <= 3) {
          audioEngine.playTick(s.audioMode);
          audioEngine.speak(s.audioMode, String(nextR), true);
        }

        if (nextR <= 0) {
          advanceToNextSet();
        }
      }
    }, 1000);

    return () => clearInterval(id);
  }, [status, advanceToNextSet, completeCurrentSet]);

  function loadExercise(item) {
    setExercise({ ...item });
    setCurrentSet(1);
    setCurrentReps(0);
    setTotalRepsCompleted(0);
    setCompletedSetsData([]);
    setElapsedSeconds(0);
    setTimerRemaining(item.mode === "timer" ? item.target : 0);
    setRestRemaining(0);
    setStatus("ready");

    audioEngine.ensureContext();
    voice.startListening();
    voice.setTranscriptState({ heard: 'Say "Start" or "Count" anytime', action: null });
  }

  function exitStage() {
    voice.stopListening();
    setExercise(null);
    setStatus("idle");
  }

  const allExercises = useMemo(
    () => [...DEFAULT_PRESETS, ...customExercises],
    [customExercises]
  );
  const stats = useMemo(() => computeStats(history), [history]);

  const ambientClass =
    status === "resting"
      ? "from-cyanpulse/15"
      : status === "paused"
      ? "from-amberpulse/10"
      : "from-volt/10";

  return (
    <div className="min-h-screen bg-obsidian text-zinc-50 relative overflow-x-hidden">
      {/* Ambient Background Glow */}
      <div
        className={`fixed inset-x-0 top-0 h-[480px] pointer-events-none bg-gradient-to-b ${ambientClass} to-transparent transition-colors duration-500`}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-3 sm:px-5 pt-3 sm:pt-5 safe-pb flex flex-col gap-3.5 sm:gap-4.5">
        <Header
          isListening={voice.isListening}
          micBlocked={voice.micBlocked}
          onToggleMic={() => {
            audioEngine.ensureContext();
            if (voice.isListening) voice.stopListening();
            else voice.startListening();
          }}
          audioMode={audioMode}
          onCycleAudioMode={() => {
            const order = ["voice_beep", "beep_only", "mute"];
            const next = order[(order.indexOf(audioMode) + 1) % order.length];
            setAudioMode(next);
            localStorage.setItem(STORAGE_AUDIO_MODE_KEY, next);
            if (next !== "mute") audioEngine.playTick(next);
          }}
          onOpenCheatSheet={() => setCheatSheetOpen(true)}
          onOpenHistory={() => setHistoryOpen(true)}
          historyCount={history.length}
        />

        {/* Mic Permission / Browser Warning Banner */}
        {voice.micAlert && (
          <div
            role="alert"
            className="rounded-2xl bg-crimson/15 border border-crimson/40 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-crimson shrink-0 mt-0.5" />
              <div>
                <strong className="text-sm font-bold text-zinc-100">{voice.micAlert.title}</strong>
                <p className="text-xs sm:text-sm text-zinc-300 mt-0.5">{voice.micAlert.message}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  audioEngine.ensureContext();
                  voice.startListening();
                }}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold"
              >
                Retry Mic
              </button>
              <button
                type="button"
                onClick={voice.dismissMicAlert}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-400 hover:text-zinc-200"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <KpiStrip stats={stats} />

        <main>
          {!exercise ? (
            <PresetLauncher
              exercises={allExercises}
              onSelect={loadExercise}
              onOpenCustom={() => setCustomModalOpen(true)}
              onDeleteCustom={(id) => {
                const next = customExercises.filter((c) => c.id !== id);
                setCustomExercises(next);
                saveJSON(STORAGE_CUSTOM_KEY, next);
              }}
            />
          ) : (
            <WorkoutStage
              exercise={exercise}
              status={status}
              currentSet={currentSet}
              currentReps={currentReps}
              timerRemaining={timerRemaining}
              restRemaining={restRemaining}
              elapsedSeconds={elapsedSeconds}
              completedSetsData={completedSetsData}
              bumpKey={bumpKey}
              isListening={voice.isListening}
              micBars={voice.micBars}
              micVolume={voice.micVolume}
              transcriptState={voice.transcriptState}
              onBack={exitStage}
              onPrimaryTap={() => {
                audioEngine.ensureContext();
                if (status === "resting" || exercise.mode === "timer") {
                  handleAddTime(10);
                } else {
                  handleRepIncrement();
                }
              }}
              onStartPause={() => {
                if (status === "active" || status === "resting") handlePause();
                else handleStartResume();
              }}
              onRestOrNextSet={handleRestOrNextSet}
              onResetSet={handleResetSet}
              onFinishAndSave={handleFinishAndSave}
            />
          )}
        </main>
      </div>

      <CustomExerciseModal
        open={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        onSave={(newEx) => {
          const next = [...customExercises, newEx];
          setCustomExercises(next);
          saveJSON(STORAGE_CUSTOM_KEY, next);
          loadExercise(newEx);
        }}
      />

      <CheatSheetModal open={cheatSheetOpen} onClose={() => setCheatSheetOpen(false)} />

      <SummaryModal
        summary={summaryData}
        onClose={() => {
          setSummaryData(null);
          exitStage();
        }}
      />

      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        history={history}
        onClearHistory={() => {
          setHistory([]);
          saveJSON(STORAGE_HISTORY_KEY, []);
        }}
      />
    </div>
  );
}
