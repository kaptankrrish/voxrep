import { useCallback, useEffect, useRef, useState } from "react";
import { audioEngine } from "../utils/audioEngine";

const REP_DEBOUNCE_MS = 800;
const CMD_DEBOUNCE_MS = 1200;

const NUMBER_WORDS = new Set([
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
  "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety", "hundred",
]);

const REP_TRIGGER_WORDS = new Set(["count", "one", "won", "rep", "up", "next", "done"]);

export function useVoiceEngine({
  workoutStatus,
  exerciseMode,
  onRep,
  onStartResume,
  onPause,
  onRestOrNextSet,
  onAddTime,
  onResetSet,
  onFinishAndSave,
}) {
  const [isListening, setIsListening] = useState(false);
  const [micBlocked, setMicBlocked] = useState(false);
  const [micAlert, setMicAlert] = useState(null);
  const [transcriptState, setTranscriptState] = useState({
    heard: 'Say "Start", "Count", or "One"',
    action: null,
  });
  const [micBars, setMicBars] = useState(() => new Array(16).fill(0.15));
  const [micVolume, setMicVolume] = useState(0);

  const recognitionRef = useRef(null);
  const shouldListenRef = useRef(false);
  const isListeningRef = useRef(false);
  const micBlockedRef = useRef(false);
  const restartTimerRef = useRef(null);
  const lastRepTriggerRef = useRef(0);
  const lastCmdTriggerRef = useRef(0);

  // Visualizer refs
  const streamRef = useRef(null);
  const analyserRef = useRef(null);
  const rafRef = useRef(null);

  // Always keep latest callbacks/state in ref to avoid stale SpeechRecognition closures
  const latestRef = useRef({
    workoutStatus,
    exerciseMode,
    onRep,
    onStartResume,
    onPause,
    onRestOrNextSet,
    onAddTime,
    onResetSet,
    onFinishAndSave,
  });
  latestRef.current = {
    workoutStatus,
    exerciseMode,
    onRep,
    onStartResume,
    onPause,
    onRestOrNextSet,
    onAddTime,
    onResetSet,
    onFinishAndSave,
  };

  const stopVisualizer = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    analyserRef.current = null;
    setMicVolume(0);
    setMicBars(new Array(16).fill(0.15));
  }, []);

  const startVisualizer = useCallback(async () => {
    if (rafRef.current || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = audioEngine.ensureContext();
      if (!ctx) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
        const norm = Math.min(1, sum / dataArray.length / 90);
        setMicVolume(norm);

        const bars = new Array(16);
        for (let i = 0; i < 16; i++) {
          const bin = dataArray[(i * 2) % dataArray.length] || 0;
          bars[i] = Math.max(0.15, Math.min(1, bin / 220));
        }
        setMicBars(bars);
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch {
      // Visualizer is optional; SpeechRecognition handles permission alerts
    }
  }, []);

  const processTranscript = useCallback((rawText) => {
    const text = rawText.toLowerCase().trim();
    if (!text) return;

    const now = Date.now();
    const normalized = text.replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
    const words = normalized.split(" ");
    const tail = words.slice(-4).join(" ");
    const {
      workoutStatus: status,
      exerciseMode: mode,
      onRep: repCb,
      onStartResume: startCb,
      onPause: pauseCb,
      onRestOrNextSet: restCb,
      onAddTime: addTimeCb,
      onResetSet: resetCb,
      onFinishAndSave: finishCb,
    } = latestRef.current;

    let actionLabel = null;

    if (now - lastCmdTriggerRef.current >= CMD_DEBOUNCE_MS) {
      if (/\b(next set|rest)\b/.test(tail)) {
        lastCmdTriggerRef.current = now;
        actionLabel = "Rest / Next Set";
        restCb();
      } else if (/\b(add time|plus ten|plus 10)\b/.test(tail)) {
        lastCmdTriggerRef.current = now;
        actionLabel = "+10s Added";
        addTimeCb(10);
      } else if (/\b(stop|finish|save)\b/.test(tail)) {
        lastCmdTriggerRef.current = now;
        actionLabel = "Finish & Save";
        finishCb();
      } else if (/\b(pause|hold|wait)\b/.test(tail)) {
        lastCmdTriggerRef.current = now;
        actionLabel = "Paused";
        pauseCb();
      } else if (/\b(start|go|resume)\b/.test(tail)) {
        lastCmdTriggerRef.current = now;
        actionLabel = "Started / Resumed";
        startCb();
      } else if (/\breset\b/.test(tail)) {
        lastCmdTriggerRef.current = now;
        actionLabel = "Set Reset";
        resetCb();
      }
    }

    if (!actionLabel && (status === "active" || status === "ready") && mode === "reps") {
      if (now - lastRepTriggerRef.current >= REP_DEBOUNCE_MS) {
        const hasPlusOne = /\bplus one\b/.test(tail);
        const hasTriggerWord = words
          .slice(-3)
          .some((w) => REP_TRIGGER_WORDS.has(w) || NUMBER_WORDS.has(w) || /^\d+$/.test(w));
        if (hasPlusOne || hasTriggerWord) {
          lastRepTriggerRef.current = now;
          actionLabel = "+1 Rep";
          repCb();
        }
      }
    }

    setTranscriptState({ heard: rawText, action: actionLabel });
  }, []);

  const ensureRecognition = useCallback(() => {
    if (recognitionRef.current) return recognitionRef.current;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicAlert({
        title: "Speech Recognition Unsupported",
        message:
          "Your browser does not support the Web Speech API. Use Chrome, Edge, or Safari for hands-free voice counting, or use the large tap controls below.",
      });
      return null;
    }

    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";

    rec.onstart = () => {
      isListeningRef.current = true;
      micBlockedRef.current = false;
      setIsListening(true);
      setMicBlocked(false);
      setMicAlert(null);
    };

    rec.onresult = (event) => {
      let interim = "";
      let finalChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalChunk += t + " ";
        else interim += t + " ";
      }
      const combined = (finalChunk || interim).trim();
      if (combined) processTranscript(combined);
    };

    rec.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        micBlockedRef.current = true;
        shouldListenRef.current = false;
        isListeningRef.current = false;
        setMicBlocked(true);
        setIsListening(false);
        setMicAlert({
          title: "Microphone Access Blocked",
          message:
            "Click the lock/mic icon in your browser address bar, set Microphone to Allow, then click Retry Mic. You can still use the tap controls.",
        });
      } else if (event.error === "audio-capture") {
        setMicAlert({
          title: "No Microphone Detected",
          message: "No active microphone was found. Connect a mic or use the large tap controls below.",
        });
      } else if (event.error === "network") {
        setMicAlert({
          title: "Speech Service Unavailable",
          message:
            "Browser speech recognition could not connect (Brave disables Web Speech by default—use Chrome or Edge for voice counting, or use tap controls).",
        });
      }
    };

    rec.onend = () => {
      isListeningRef.current = false;
      setIsListening(false);
      if (shouldListenRef.current && !micBlockedRef.current) {
        clearTimeout(restartTimerRef.current);
        restartTimerRef.current = setTimeout(() => {
          if (shouldListenRef.current && !micBlockedRef.current && !isListeningRef.current) {
            try {
              rec.start();
            } catch {
              // Ignore InvalidStateError
            }
          }
        }, 180);
      }
    };

    recognitionRef.current = rec;
    return rec;
  }, [processTranscript]);

  const startListening = useCallback(() => {
    shouldListenRef.current = true;
    micBlockedRef.current = false;
    setMicBlocked(false);
    const rec = ensureRecognition();
    if (!rec || isListeningRef.current) return;
    try {
      rec.start();
      startVisualizer();
    } catch {
      // Ignore InvalidStateError
    }
  }, [ensureRecognition, startVisualizer]);

  const stopListening = useCallback(() => {
    shouldListenRef.current = false;
    clearTimeout(restartTimerRef.current);
    if (recognitionRef.current && isListeningRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
    }
    stopVisualizer();
    isListeningRef.current = false;
    setIsListening(false);
  }, [stopVisualizer]);

  useEffect(() => {
    return () => {
      shouldListenRef.current = false;
      clearTimeout(restartTimerRef.current);
      stopVisualizer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
      }
    };
  }, [stopVisualizer]);

  return {
    isListening,
    micBlocked,
    micAlert,
    dismissMicAlert: () => setMicAlert(null),
    transcriptState,
    setTranscriptState,
    micBars,
    micVolume,
    startListening,
    stopListening,
  };
}
