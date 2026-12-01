import { Mic, MicOff, Volume2, VolumeX, Bell, HelpCircle, BarChart3 } from "lucide-react";

export function Header({
  isListening,
  micBlocked,
  onToggleMic,
  audioMode,
  onCycleAudioMode,
  onOpenCheatSheet,
  onOpenHistory,
  historyCount,
}) {
  const audioConfig = {
    voice_beep: { icon: Volume2, label: "Voice + Beep" },
    beep_only: { icon: Bell, label: "Beep Only" },
    mute: { icon: VolumeX, label: "Muted" },
  }[audioMode] || { icon: Volume2, label: "Voice + Beep" };

  const AudioIcon = audioConfig.icon;

  return (
    <header className="glass-card rounded-2xl px-3.5 py-2.5 sm:px-5 sm:py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-volt/15 border border-volt/35 text-volt grid place-items-center">
          <Mic className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold tracking-wider leading-none">
            VOXREP
          </h1>
          <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.16em] text-zinc-400">
            AUTO COUNT WORKOUT
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={onToggleMic}
          className={`inline-flex items-center gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold border transition ${
            micBlocked
              ? "bg-crimson/15 border-crimson/45 text-crimson"
              : isListening
              ? "bg-volt/15 border-volt/45 text-volt"
              : "bg-white/5 border-white/10 text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              micBlocked
                ? "bg-crimson"
                : isListening
                ? "bg-volt shadow-[0_0_10px_#CCFF00] animate-pulse"
                : "bg-zinc-500"
            }`}
          />
          {micBlocked ? (
            <>
              <MicOff className="w-3.5 h-3.5" />
              <span>Mic Blocked</span>
            </>
          ) : isListening ? (
            <span>Listening</span>
          ) : (
            <span>Mic Standby</span>
          )}
        </button>

        <button
          type="button"
          onClick={onCycleAudioMode}
          className="inline-flex items-center gap-2 px-2.5 py-2 sm:px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-semibold transition"
          title="Toggle Audio Feedback Mode"
        >
          <AudioIcon className="w-4 h-4 text-zinc-200" />
          <span className="hidden sm:inline">{audioConfig.label}</span>
        </button>

        <button
          type="button"
          onClick={onOpenCheatSheet}
          className="inline-flex items-center gap-2 px-2.5 py-2 sm:px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-semibold transition"
          title="Voice Command Cheat-Sheet"
        >
          <HelpCircle className="w-4 h-4 text-zinc-200" />
          <span className="hidden sm:inline">Commands</span>
        </button>

        <button
          type="button"
          onClick={onOpenHistory}
          className="inline-flex items-center gap-2 px-2.5 py-2 sm:px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-cyanpulse/35 text-xs sm:text-sm font-semibold transition"
          title="Workout History & Analytics"
        >
          <BarChart3 className="w-4 h-4 text-cyanpulse" />
          <span className="hidden sm:inline">History</span>
          <span className="bg-cyanpulse text-obsidian text-[11px] font-extrabold px-1.5 py-0.2 rounded-full">
            {historyCount}
          </span>
        </button>
      </div>
    </header>
  );
}
