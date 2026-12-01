import { X, Mic } from "lucide-react";

export function CheatSheetModal({ open, onClose }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="glass-card rounded-2xl w-full max-w-2xl p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-bold inline-flex items-center gap-2">
            <Mic className="w-5 h-5 text-volt" />
            <span>Hands-Free Voice Commands</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-zinc-100"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <h4 className="font-display text-sm font-bold text-volt mb-1">
              Rep Counting Triggers (+1 Rep)
            </h4>
            <p className="text-xs text-zinc-400 mb-3">
              800ms smart debounce prevents double-counting multi-word phrases.
            </p>
            <ul className="flex flex-col gap-2 text-xs sm:text-sm text-zinc-300">
              <li>
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Count"</code> /{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"One"</code> /{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Plus one"</code>
              </li>
              <li>
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Rep"</code> /{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Up"</code> /{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Next"</code> /{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Done"</code>
              </li>
              <li>
                Any spoken number:{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"1"</code>,{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"2"</code>,{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"twenty"</code>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold text-cyanpulse mb-2">
              Workout &amp; Timer Control
            </h4>
            <ul className="flex flex-col gap-2 text-xs sm:text-sm text-zinc-300">
              <li>
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Start"</code> /{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Go"</code> /{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Resume"</code> &rarr; Start/Resume
              </li>
              <li>
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Pause"</code> /{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Hold"</code> /{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Wait"</code> &rarr; Pause
              </li>
              <li>
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Rest"</code> /{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Next set"</code> &rarr; Log set &amp; rest
              </li>
              <li>
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Add time"</code> /{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Plus ten"</code> &rarr; +10s
              </li>
              <li>
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Reset"</code> &rarr; Reset current set
              </li>
              <li>
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Stop"</code> /{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Finish"</code> /{" "}
                <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono">"Save"</code> &rarr; End &amp; save
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
