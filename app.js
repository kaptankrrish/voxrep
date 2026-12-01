(() => {
  "use strict";

  const STORAGE_HISTORY_KEY = "voxrep_history_v1";
  const STORAGE_CUSTOM_KEY = "voxrep_custom_exercises_v1";
  const STORAGE_AUDIO_MODE_KEY = "voxrep_audio_mode_v1";

  const RING_CIRCUMFERENCE = 2 * Math.PI * 140; // r = 140 -> ~879.646
  const REP_DEBOUNCE_MS = 800;
  const CMD_DEBOUNCE_MS = 1200;

  const DEFAULT_PRESETS = [
    { id: "pushups", name: "Push-Ups", mode: "reps", target: 15, sets: 3, rest: 45, kcalPerUnit: 0.45 },
    { id: "squats", name: "Squats", mode: "reps", target: 20, sets: 3, rest: 45, kcalPerUnit: 0.5 },
    { id: "pullups", name: "Pull-Ups", mode: "reps", target: 8, sets: 3, rest: 60, kcalPerUnit: 0.85 },
    { id: "burpees", name: "Burpees", mode: "reps", target: 12, sets: 3, rest: 60, kcalPerUnit: 1.1 },
    { id: "lunges", name: "Lunges", mode: "reps", target: 16, sets: 3, rest: 45, kcalPerUnit: 0.45 },
    { id: "plank", name: "Plank Hold", mode: "timer", target: 45, sets: 3, rest: 30, kcalPerUnit: 0.12 },
    { id: "tabata", name: "HIIT Tabata", mode: "timer", target: 20, sets: 8, rest: 10, kcalPerUnit: 0.22 },
  ];

  const NUMBER_WORDS = new Set([
    "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
    "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
    "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety", "hundred",
  ]);

  const REP_TRIGGER_WORDS = new Set(["count", "one", "won", "rep", "up", "next", "done"]);

  // =========================================================================
  // STATE
  // =========================================================================
  const state = {
    audioMode: localStorage.getItem(STORAGE_AUDIO_MODE_KEY) || "voice_beep", // voice_beep | beep_only | mute
    customExercises: loadJSON(STORAGE_CUSTOM_KEY, []),
    history: loadJSON(STORAGE_HISTORY_KEY, []),

    // Active workout state
    exercise: null,
    status: "idle", // idle | ready | active | paused | resting
    currentSet: 1,
    currentReps: 0,
    totalRepsCompleted: 0,
    completedSetsData: [], // array of reps or seconds per completed set
    timerRemaining: 0,
    restRemaining: 0,
    elapsedSeconds: 0,
    intervalId: null,

    // Voice & Wake Lock
    shouldListen: false,
    isListening: false,
    micBlocked: false,
    lastRepTriggerAt: 0,
    lastCmdTriggerAt: 0,
    wakeLock: null,
  };

  // =========================================================================
  // DOM REFERENCES
  // =========================================================================
  const el = {
    ambientGlow: document.getElementById("ambientGlow"),
    micStatusPill: document.getElementById("micStatusPill"),
    micStatusText: document.getElementById("micStatusText"),
    audioModeBtn: document.getElementById("audioModeBtn"),
    audioModeIcon: document.getElementById("audioModeIcon"),
    audioModeLabel: document.getElementById("audioModeLabel"),
    cheatSheetBtn: document.getElementById("cheatSheetBtn"),
    historyBtn: document.getElementById("historyBtn"),
    historyCountBadge: document.getElementById("historyCountBadge"),

    micAlertBanner: document.getElementById("micAlertBanner"),
    micAlertTitle: document.getElementById("micAlertTitle"),
    micAlertMessage: document.getElementById("micAlertMessage"),
    retryMicBtn: document.getElementById("retryMicBtn"),
    dismissAlertBtn: document.getElementById("dismissAlertBtn"),

    kpiStreak: document.getElementById("kpiStreak"),
    kpiLifetimeReps: document.getElementById("kpiLifetimeReps"),
    kpiWeekWorkouts: document.getElementById("kpiWeekWorkouts"),
    kpiPR: document.getElementById("kpiPR"),

    launcherView: document.getElementById("launcherView"),
    presetGrid: document.getElementById("presetGrid"),
    openCustomModalBtn: document.getElementById("openCustomModalBtn"),

    workoutStageView: document.getElementById("workoutStageView"),
    backToPresetsBtn: document.getElementById("backToPresetsBtn"),
    stageModeBadge: document.getElementById("stageModeBadge"),
    stageExerciseName: document.getElementById("stageExerciseName"),
    stageSetDisplay: document.getElementById("stageSetDisplay"),
    stageElapsedDisplay: document.getElementById("stageElapsedDisplay"),

    ringContainer: document.getElementById("ringContainer"),
    micPulseRing: document.getElementById("micPulseRing"),
    ringProgress: document.getElementById("ringProgress"),
    phaseLabel: document.getElementById("phaseLabel"),
    mainCounterDisplay: document.getElementById("mainCounterDisplay"),
    counterTargetDisplay: document.getElementById("counterTargetDisplay"),
    waveformStrip: document.getElementById("waveformStrip"),
    setsProgressRow: document.getElementById("setsProgressRow"),

    tapPrimaryBtn: document.getElementById("tapPrimaryBtn"),
    tapPrimaryLabel: document.getElementById("tapPrimaryLabel"),
    tapStartPauseBtn: document.getElementById("tapStartPauseBtn"),
    tapStartPauseLabel: document.getElementById("tapStartPauseLabel"),
    tapRestBtn: document.getElementById("tapRestBtn"),
    tapResetBtn: document.getElementById("tapResetBtn"),
    tapFinishBtn: document.getElementById("tapFinishBtn"),

    transcriptDot: document.getElementById("transcriptDot"),
    transcriptText: document.getElementById("transcriptText"),

    // Modals & Drawers
    customModal: document.getElementById("customModal"),
    closeCustomModalBtn: document.getElementById("closeCustomModalBtn"),
    cancelCustomBtn: document.getElementById("cancelCustomBtn"),
    customExerciseForm: document.getElementById("customExerciseForm"),
    customName: document.getElementById("customName"),
    customTargetLabel: document.getElementById("customTargetLabel"),
    customTarget: document.getElementById("customTarget"),
    customSets: document.getElementById("customSets"),
    customRest: document.getElementById("customRest"),

    cheatSheetModal: document.getElementById("cheatSheetModal"),
    closeCheatSheetBtn: document.getElementById("closeCheatSheetBtn"),

    summaryModal: document.getElementById("summaryModal"),
    summaryBadge: document.getElementById("summaryBadge"),
    summaryExercise: document.getElementById("summaryExercise"),
    summaryReps: document.getElementById("summaryReps"),
    summarySets: document.getElementById("summarySets"),
    summaryDuration: document.getElementById("summaryDuration"),
    summaryCalories: document.getElementById("summaryCalories"),
    closeSummaryBtn: document.getElementById("closeSummaryBtn"),

    historyDrawer: document.getElementById("historyDrawer"),
    closeHistoryBtn: document.getElementById("closeHistoryBtn"),
    weeklyTotalLabel: document.getElementById("weeklyTotalLabel"),
    weeklyBarChart: document.getElementById("weeklyBarChart"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    clearHistoryBtn: document.getElementById("clearHistoryBtn"),
    historyList: document.getElementById("historyList"),
  };

  // =========================================================================
  // AUDIO & VOICE SYNTHESIS ENGINE (Zero External Assets)
  // =========================================================================
  const AudioEngine = {
    ctx: null,

    ensureContext() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    playTone(freq, duration = 0.09, type = "sine", volume = 0.18, delay = 0) {
      if (state.audioMode === "mute") return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    },

    playRepChime() {
      this.playTone(880, 0.07, "triangle", 0.2);
      this.playTone(1320, 0.09, "sine", 0.15, 0.045);
    },

    playTick() {
      this.playTone(620, 0.06, "sine", 0.14);
    },

    playGoChime() {
      this.playTone(587.33, 0.09, "triangle", 0.2, 0);
      this.playTone(880, 0.16, "triangle", 0.24, 0.09);
    },

    playRestChime() {
      this.playTone(660, 0.1, "sine", 0.18, 0);
      this.playTone(523.25, 0.16, "sine", 0.18, 0.1);
    },

    playCompleteChime() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.18, "triangle", 0.2, idx * 0.09);
      });
    },

    speak(text, interrupt = false) {
      if (state.audioMode !== "voice_beep") return;
      if (!("speechSynthesis" in window)) return;
      try {
        if (interrupt) window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 1.15;
        utter.pitch = 1.0;
        utter.volume = 0.95;
        window.speechSynthesis.speak(utter);
      } catch (_) {
        // Ignore TTS errors on restricted devices
      }
    },
  };

  // =========================================================================
  // REAL-TIME AUDIO WAVEFORM VISUALIZER
  // =========================================================================
  const MicVisualizer = {
    stream: null,
    analyser: null,
    dataArray: null,
    rafId: null,
    bars: Array.from(el.waveformStrip.querySelectorAll(".wave-bar")),

    async start() {
      if (this.rafId || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return;
      }
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const ctx = AudioEngine.ensureContext();
        if (!ctx) return;

        const source = ctx.createMediaStreamSource(this.stream);
        this.analyser = ctx.createAnalyser();
        this.analyser.fftSize = 64;
        source.connect(this.analyser);
        this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
        this.loop();
      } catch (_) {
        // Visualizer is optional; SpeechRecognition handles its own mic permission alert
      }
    },

    loop() {
      if (!this.analyser) return;
      this.analyser.getByteFrequencyData(this.dataArray);

      let sum = 0;
      for (let i = 0; i < this.dataArray.length; i++) {
        sum += this.dataArray[i];
      }
      const avg = sum / this.dataArray.length;
      const norm = Math.min(1, avg / 95);

      // Update pulse ring
      const scale = 1 + norm * 0.14;
      el.micPulseRing.style.transform = `scale(${scale.toFixed(3)})`;
      el.micPulseRing.style.opacity = (0.12 + norm * 0.65).toFixed(2);

      // Update 12 waveform bars
      this.bars.forEach((bar, idx) => {
        const bin = this.dataArray[(idx * 2) % this.dataArray.length] || 0;
        const h = Math.max(5, Math.min(32, 5 + (bin / 255) * 28));
        bar.style.height = `${h.toFixed(1)}px`;
        bar.style.opacity = (0.35 + (bin / 255) * 0.65).toFixed(2);
      });

      this.rafId = requestAnimationFrame(() => this.loop());
    },

    stop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.stream) {
        this.stream.getTracks().forEach((t) => t.stop());
        this.stream = null;
      }
      this.analyser = null;
      el.micPulseRing.style.transform = "scale(1)";
      el.micPulseRing.style.opacity = "0.15";
      this.bars.forEach((bar) => {
        bar.style.height = "6px";
        bar.style.opacity = "0.45";
      });
    },
  };

  // =========================================================================
  // WEB SPEECH API VOICE ENGINE
  // =========================================================================
  const VoiceEngine = {
    recognition: null,
    restartTimer: null,

    isSupported() {
      return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    },

    init() {
      if (!this.isSupported()) {
        showMicAlert(
          "Speech Recognition Unsupported",
          "Your browser does not support the Web Speech API. Use Chrome, Edge, or Safari for hands-free voice counting, or use the large tap controls below."
        );
        return;
      }

      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      this.recognition = new SpeechRec();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = "en-US";

      this.recognition.onstart = () => {
        state.isListening = true;
        state.micBlocked = false;
        hideMicAlert();
        updateMicStatusUI();
      };

      this.recognition.onresult = (event) => {
        let interim = "";
        let finalChunk = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalChunk += transcript + " ";
          } else {
            interim += transcript + " ";
          }
        }
        const combined = (finalChunk || interim).trim();
        if (combined) {
          processVoiceTranscript(combined);
        }
      };

      this.recognition.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          state.micBlocked = true;
          state.shouldListen = false;
          state.isListening = false;
          updateMicStatusUI();
          showMicAlert(
            "Microphone Access Blocked",
            "Click the lock/mic icon in your browser address bar, set Microphone to Allow, then click Retry Mic. You can still use the tap buttons anytime."
          );
        } else if (event.error === "audio-capture") {
          showMicAlert(
            "No Microphone Detected",
            "No active microphone was found. Connect a mic or use the large tap controls below."
          );
        } else if (event.error === "network") {
          showMicAlert(
            "Speech Service Unavailable",
            "Your browser's speech recognition service could not be reached (note: Brave blocks Web Speech by default—use Chrome or Edge for voice counting, or use the large tap controls below)."
          );
        }
      };

      this.recognition.onend = () => {
        state.isListening = false;
        updateMicStatusUI();
        if (state.shouldListen && !state.micBlocked) {
          clearTimeout(this.restartTimer);
          this.restartTimer = setTimeout(() => {
            if (state.shouldListen && !state.micBlocked) {
              this.safeStart();
            }
          }, 180);
        }
      };
    },

    safeStart() {
      if (!this.recognition) this.init();
      if (!this.recognition || state.isListening) return;
      try {
        this.recognition.start();
        MicVisualizer.start();
      } catch (_) {
        // Ignore InvalidStateError if already starting
      }
    },

    startListening() {
      state.shouldListen = true;
      state.micBlocked = false;
      this.safeStart();
    },

    stopListening() {
      state.shouldListen = false;
      clearTimeout(this.restartTimer);
      if (this.recognition && state.isListening) {
        try {
          this.recognition.stop();
        } catch (_) {}
      }
      MicVisualizer.stop();
      state.isListening = false;
      updateMicStatusUI();
    },
  };

  // =========================================================================
  // VOICE COMMAND & REP TRIGGER PARSER
  // =========================================================================
  function processVoiceTranscript(rawText) {
    const text = rawText.toLowerCase().trim();
    if (!text) return;

    const now = Date.now();
    // Clean punctuation for word matching
    const normalized = text.replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
    const words = normalized.split(" ");
    const tail = words.slice(-4).join(" ");

    let actionLabel = null;

    // 1. Check multi-word and control commands FIRST (with command debounce)
    if (now - state.lastCmdTriggerAt >= CMD_DEBOUNCE_MS) {
      if (/\b(next set|rest)\b/.test(tail)) {
        state.lastCmdTriggerAt = now;
        actionLabel = "Rest / Next Set";
        handleRestOrNextSet();
      } else if (/\b(add time|plus ten|plus 10)\b/.test(tail)) {
        state.lastCmdTriggerAt = now;
        actionLabel = "+10s Added";
        handleAddTime(10);
      } else if (/\b(stop|finish|save)\b/.test(tail)) {
        state.lastCmdTriggerAt = now;
        actionLabel = "Finish & Save";
        handleFinishAndSave();
      } else if (/\b(pause|hold|wait)\b/.test(tail)) {
        state.lastCmdTriggerAt = now;
        actionLabel = "Paused";
        handlePause();
      } else if (/\b(start|go|resume)\b/.test(tail)) {
        state.lastCmdTriggerAt = now;
        actionLabel = "Started / Resumed";
        handleStartResume();
      } else if (/\breset\b/.test(tail)) {
        state.lastCmdTriggerAt = now;
        actionLabel = "Set Reset";
        handleResetSet();
      }
    }

    // 2. Check Rep-Counting Triggers if no command matched & in ready/active reps mode
    if (!actionLabel && (state.status === "active" || state.status === "ready") && state.exercise?.mode === "reps") {
      if (now - state.lastRepTriggerAt >= REP_DEBOUNCE_MS) {
        const hasPlusOne = /\bplus one\b/.test(tail);
        const hasTriggerWord = words.slice(-3).some(
          (w) => REP_TRIGGER_WORDS.has(w) || NUMBER_WORDS.has(w) || /^\d+$/.test(w)
        );
        if (hasPlusOne || hasTriggerWord) {
          state.lastRepTriggerAt = now;
          actionLabel = "+1 Rep";
          incrementRep();
        }
      }
    }

    updateTranscriptPill(rawText, actionLabel);
  }

  function updateTranscriptPill(heard, action) {
    if (action) {
      el.transcriptText.innerHTML = `Heard: "${escapeHTML(heard)}" &rarr; <strong>${escapeHTML(action)}</strong>`;
    } else {
      el.transcriptText.textContent = `Heard: "${heard}"`;
    }
  }

  // =========================================================================
  // SCREEN WAKE LOCK
  // =========================================================================
  async function requestWakeLock() {
    if (!("wakeLock" in navigator)) return;
    try {
      state.wakeLock = await navigator.wakeLock.request("screen");
    } catch (_) {
      // Wake lock can fail on low battery or unsupported contexts
    }
  }

  function releaseWakeLock() {
    if (state.wakeLock) {
      state.wakeLock.release().catch(() => {});
      state.wakeLock = null;
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && state.exercise && state.status !== "idle") {
      requestWakeLock();
    }
  });

  // =========================================================================
  // WORKOUT FLOW ENGINE
  // =========================================================================
  function loadExercise(exercise) {
    clearWorkoutInterval();
    state.exercise = { ...exercise };
    state.currentSet = 1;
    state.currentReps = 0;
    state.totalRepsCompleted = 0;
    state.completedSetsData = [];
    state.elapsedSeconds = 0;
    state.timerRemaining = exercise.mode === "timer" ? exercise.target : 0;
    state.restRemaining = 0;
    state.status = "ready";

    el.launcherView.classList.add("hidden");
    el.workoutStageView.classList.remove("hidden");

    AudioEngine.ensureContext();
    VoiceEngine.startListening();
    requestWakeLock();
    renderWorkoutStage();
    updateTranscriptPill('Say "Start" or "Count" anytime', null);
  }

  function handleStartResume() {
    if (!state.exercise) return;
    AudioEngine.ensureContext();

    if (state.status === "ready" || state.status === "paused") {
      state.status = "active";
      AudioEngine.playGoChime();
      AudioEngine.speak("Go!", true);
      startTickLoop();
      renderWorkoutStage();
    }
  }

  function handlePause() {
    if (!state.exercise) return;
    if (state.status === "active" || state.status === "resting") {
      state.status = "paused";
      clearWorkoutInterval();
      AudioEngine.playTick();
      AudioEngine.speak("Paused", true);
      renderWorkoutStage();
    }
  }

  function handleResetSet() {
    if (!state.exercise) return;
    if (state.exercise.mode === "reps") {
      state.currentReps = 0;
    } else {
      state.timerRemaining = state.exercise.target;
    }
    AudioEngine.playTick();
    AudioEngine.speak("Reset", true);
    renderWorkoutStage();
  }

  function handleAddTime(seconds = 10) {
    if (!state.exercise) return;
    if (state.status === "resting") {
      state.restRemaining += seconds;
      AudioEngine.playTick();
      AudioEngine.speak(`Plus ${seconds} seconds`, true);
      renderWorkoutStage();
    } else if (state.exercise.mode === "timer") {
      state.timerRemaining += seconds;
      AudioEngine.playTick();
      AudioEngine.speak(`Plus ${seconds} seconds`, true);
      renderWorkoutStage();
    }
  }

  function incrementRep() {
    if (!state.exercise || state.exercise.mode !== "reps") return;
    if (state.status === "ready") {
      state.status = "active";
      startTickLoop();
    }
    if (state.status !== "active") return;

    state.currentReps += 1;
    state.totalRepsCompleted += 1;
    AudioEngine.playRepChime();

    // Bump animation on counter
    el.mainCounterDisplay.classList.remove("bump");
    void el.mainCounterDisplay.offsetWidth;
    el.mainCounterDisplay.classList.add("bump");
    setTimeout(() => el.mainCounterDisplay.classList.remove("bump"), 140);

    const target = state.exercise.target;

    // Check set completion
    if (state.currentReps >= target) {
      completeCurrentSet();
      return;
    }

    // Milestones & voice count
    if (target >= 6 && state.currentReps === Math.floor(target / 2)) {
      AudioEngine.speak(`${state.currentReps}, halfway there!`, true);
    } else if (target >= 6 && target - state.currentReps === 3) {
      AudioEngine.speak(`${state.currentReps}, last 3 reps!`, true);
    } else {
      AudioEngine.speak(String(state.currentReps), true);
    }

    renderWorkoutStage();
  }

  function handleRestOrNextSet() {
    if (!state.exercise) return;
    if (state.status === "resting") {
      // Skip remaining rest & advance immediately
      advanceToNextSet();
      return;
    }
    if (state.status === "active" || state.status === "paused" || state.status === "ready") {
      completeCurrentSet();
    }
  }

  function completeCurrentSet() {
    const ex = state.exercise;
    const loggedValue = ex.mode === "reps" ? state.currentReps : ex.target - state.timerRemaining;
    state.completedSetsData.push(Math.max(0, loggedValue));

    if (state.currentSet >= ex.sets) {
      // Final set finished!
      finishWorkoutSession(true);
      return;
    }

    // Trigger automated rest countdown
    state.status = "resting";
    state.restRemaining = ex.rest;
    AudioEngine.playRestChime();
    AudioEngine.speak(`Set complete, resting ${ex.rest} seconds`, true);
    startTickLoop();
    renderWorkoutStage();
  }

  function advanceToNextSet() {
    state.currentSet += 1;
    state.currentReps = 0;
    state.timerRemaining = state.exercise.mode === "timer" ? state.exercise.target : 0;
    state.restRemaining = 0;
    state.status = "active";
    AudioEngine.playGoChime();
    AudioEngine.speak("Go!", true);
    startTickLoop();
    renderWorkoutStage();
  }

  function startTickLoop() {
    clearWorkoutInterval();
    state.intervalId = setInterval(() => {
      if (state.status === "active") {
        state.elapsedSeconds += 1;
        if (state.exercise.mode === "timer") {
          state.timerRemaining = Math.max(0, state.timerRemaining - 1);

          // Countdown milestones
          if (state.exercise.target >= 12 && state.timerRemaining === Math.floor(state.exercise.target / 2)) {
            AudioEngine.speak("Halfway there", true);
          } else if (state.timerRemaining > 0 && state.timerRemaining <= 3) {
            AudioEngine.playTick();
            AudioEngine.speak(String(state.timerRemaining), true);
          }

          if (state.timerRemaining <= 0) {
            completeCurrentSet();
            return;
          }
        }
        renderWorkoutStage();
      } else if (state.status === "resting") {
        state.elapsedSeconds += 1;
        state.restRemaining = Math.max(0, state.restRemaining - 1);

        if (state.restRemaining > 0 && state.restRemaining <= 3) {
          AudioEngine.playTick();
          AudioEngine.speak(String(state.restRemaining), true);
        }

        if (state.restRemaining <= 0) {
          advanceToNextSet();
          return;
        }
        renderWorkoutStage();
      }
    }, 1000);
  }

  function clearWorkoutInterval() {
    if (state.intervalId) {
      clearInterval(state.intervalId);
      state.intervalId = null;
    }
  }

  function handleFinishAndSave() {
    if (!state.exercise) return;
    // Log current in-progress set if any reps or time occurred
    if (state.exercise.mode === "reps" && state.currentReps > 0 && state.completedSetsData.length < state.currentSet) {
      state.completedSetsData.push(state.currentReps);
    }
    finishWorkoutSession(false);
  }

  function finishWorkoutSession(completedAllSets) {
    clearWorkoutInterval();
    const ex = state.exercise;
    const setsDone = Math.max(state.completedSetsData.length, completedAllSets ? ex.sets : 0);
    const totalUnits = ex.mode === "reps"
      ? state.totalRepsCompleted
      : state.completedSetsData.reduce((a, b) => a + b, 0) || state.elapsedSeconds;

    const estCalories = Math.max(1, Math.round(totalUnits * (ex.kcalPerUnit || 0.4)));

    const record = {
      id: Date.now().toString(36),
      exercise: ex.name,
      mode: ex.mode,
      dateISO: new Date().toISOString(),
      setsCompleted: setsDone,
      targetSets: ex.sets,
      totalReps: ex.mode === "reps" ? state.totalRepsCompleted : 0,
      durationSeconds: state.elapsedSeconds,
      estimatedCalories: estCalories,
    };

    const previousPR = computeStats().prReps;
    state.history.unshift(record);
    saveJSON(STORAGE_HISTORY_KEY, state.history);

    AudioEngine.playCompleteChime();
    AudioEngine.speak("Workout complete! Great job.", true);

    releaseWakeLock();
    VoiceEngine.stopListening();
    state.status = "idle";

    // Show Summary Modal
    el.summaryBadge.textContent = record.totalReps > previousPR && record.totalReps > 0
      ? "🏆 NEW PERSONAL RECORD!"
      : "WORKOUT SAVED";
    el.summaryExercise.textContent = ex.name;
    el.summaryReps.textContent = ex.mode === "reps" ? `${record.totalReps}` : `${formatTime(record.durationSeconds)}`;
    el.summarySets.textContent = `${record.setsCompleted} / ${record.targetSets}`;
    el.summaryDuration.textContent = formatTime(record.durationSeconds);
    el.summaryCalories.textContent = `${record.estimatedCalories} kcal`;
    el.summaryModal.classList.remove("hidden");

    refreshKPIs();
    renderHistoryDrawer();
  }

  function exitStageToLauncher() {
    clearWorkoutInterval();
    releaseWakeLock();
    VoiceEngine.stopListening();
    state.exercise = null;
    state.status = "idle";
    el.ambientGlow.className = "ambient-glow";
    el.workoutStageView.classList.add("hidden");
    el.launcherView.classList.remove("hidden");
  }

  // =========================================================================
  // RENDERING
  // =========================================================================
  function renderPresets() {
    const all = [...DEFAULT_PRESETS, ...state.customExercises];
    el.presetGrid.innerHTML = "";

    all.forEach((item) => {
      const card = document.createElement("article");
      card.className = "preset-card";
      card.tabIndex = 0;

      const isCustom = item.isCustom;
      const specUnit = item.mode === "reps" ? `${item.target} reps` : `${item.target}s hold`;

      card.innerHTML = `
        <div>
          <div class="preset-top">
            <span class="preset-tag ${item.mode}">${item.mode === "reps" ? "Voice Rep" : "Countdown"}</span>
            ${isCustom ? `<button class="preset-delete" type="button" title="Delete custom exercise" data-id="${item.id}">&times;</button>` : ""}
          </div>
          <h3 class="preset-name">${escapeHTML(item.name)}</h3>
        </div>
        <div class="preset-specs">
          <span>🎯 ${specUnit}</span>
          <span>🔁 ${item.sets} sets</span>
          <span>⏱️ ${item.rest}s rest</span>
        </div>
        <div class="preset-start-cta">
          <span>Launch Hands-Free</span>
          <span>&rarr;</span>
        </div>
      `;

      card.addEventListener("click", (e) => {
        if (e.target.closest(".preset-delete")) {
          e.stopPropagation();
          deleteCustomExercise(item.id);
          return;
        }
        loadExercise(item);
      });

      el.presetGrid.appendChild(card);
    });
  }

  function renderWorkoutStage() {
    const ex = state.exercise;
    if (!ex) return;

    el.stageExerciseName.textContent = ex.name;
    el.stageModeBadge.textContent = ex.mode === "reps" ? "VOICE REP COUNTER" : "COUNTDOWN TIMER";
    el.stageSetDisplay.textContent = `${state.currentSet} / ${ex.sets}`;
    el.stageElapsedDisplay.textContent = formatTime(state.elapsedSeconds);

    // State styling
    el.ringContainer.classList.remove("resting", "paused");
    el.waveformStrip.classList.remove("resting");
    el.ambientGlow.className = "ambient-glow";

    if (state.status === "resting") {
      el.ringContainer.classList.add("resting");
      el.waveformStrip.classList.add("resting");
      el.ambientGlow.classList.add("resting");
    } else if (state.status === "paused") {
      el.ringContainer.classList.add("paused");
      el.ambientGlow.classList.add("paused");
    }

    // Centerpiece counter & ring progress
    let progressRatio = 0;
    if (state.status === "resting") {
      el.phaseLabel.textContent = "RESTING — BREATHE";
      el.mainCounterDisplay.textContent = state.restRemaining;
      el.counterTargetDisplay.textContent = `NEXT: SET ${state.currentSet + 1} OF ${ex.sets}`;
      progressRatio = ex.rest > 0 ? (ex.rest - state.restRemaining) / ex.rest : 1;
      el.tapPrimaryLabel.textContent = "+10s REST";
    } else if (ex.mode === "reps") {
      el.phaseLabel.textContent =
        state.status === "ready" ? 'READY — SAY "START" OR "COUNT"' :
        state.status === "paused" ? "PAUSED" : "ACTIVE SET";
      el.mainCounterDisplay.textContent = state.currentReps;
      el.counterTargetDisplay.textContent = `OF ${ex.target} REPS`;
      progressRatio = ex.target > 0 ? Math.min(1, state.currentReps / ex.target) : 0;
      el.tapPrimaryLabel.textContent = "+1 REP";
    } else {
      el.phaseLabel.textContent =
        state.status === "ready" ? 'READY — SAY "START"' :
        state.status === "paused" ? "PAUSED" : "HOLD / WORK";
      el.mainCounterDisplay.textContent = state.timerRemaining;
      el.counterTargetDisplay.textContent = `SECONDS (TARGET ${ex.target}s)`;
      progressRatio = ex.target > 0 ? Math.min(1, (ex.target - state.timerRemaining) / ex.target) : 0;
      el.tapPrimaryLabel.textContent = "+10 SECONDS";
    }

    const offset = RING_CIRCUMFERENCE * (1 - progressRatio);
    el.ringProgress.style.strokeDashoffset = offset.toFixed(2);

    // Start/Pause button label
    el.tapStartPauseLabel.textContent =
      state.status === "active" || state.status === "resting" ? "PAUSE" :
      state.status === "paused" ? "RESUME" : "START";

    // Sets progress chips
    el.setsProgressRow.innerHTML = "";
    for (let s = 1; s <= ex.sets; s++) {
      const chip = document.createElement("span");
      chip.className = "set-chip";
      if (s < state.currentSet) {
        chip.classList.add("done");
        const val = state.completedSetsData[s - 1];
        chip.textContent = `Set ${s}: ${val ?? ex.target}${ex.mode === "reps" ? "" : "s"}`;
      } else if (s === state.currentSet) {
        chip.classList.add("current");
        chip.textContent = `Set ${s}`;
      } else {
        chip.textContent = `Set ${s}`;
      }
      el.setsProgressRow.appendChild(chip);
    }
  }

  function updateMicStatusUI() {
    el.micStatusPill.classList.remove("listening", "error");
    el.transcriptDot.classList.remove("active");

    if (state.micBlocked) {
      el.micStatusPill.classList.add("error");
      el.micStatusText.textContent = "Mic Blocked";
    } else if (state.isListening) {
      el.micStatusPill.classList.add("listening");
      el.micStatusText.textContent = "Listening";
      el.transcriptDot.classList.add("active");
    } else {
      el.micStatusText.textContent = "Mic Standby";
    }
  }

  function updateAudioModeUI() {
    const map = {
      voice_beep: { icon: "🔊", label: "Voice + Beep" },
      beep_only: { icon: "🔔", label: "Beep Only" },
      mute: { icon: "🔇", label: "Muted" },
    };
    const cfg = map[state.audioMode] || map.voice_beep;
    el.audioModeIcon.textContent = cfg.icon;
    el.audioModeLabel.textContent = cfg.label;
  }

  // =========================================================================
  // ANALYTICS, KPI & HISTORY
  // =========================================================================
  function computeStats() {
    const history = state.history;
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

    // Calculate current day streak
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

  function refreshKPIs() {
    const stats = computeStats();
    el.kpiStreak.innerHTML = `${stats.streak} <span class="kpi-unit">days</span>`;
    el.kpiLifetimeReps.textContent = stats.lifetimeReps.toLocaleString();
    el.kpiWeekWorkouts.innerHTML = `${stats.weekWorkouts} <span class="kpi-unit">sessions</span>`;
    el.kpiPR.innerHTML = `${stats.prReps} <span class="kpi-unit">reps</span>`;
    el.historyCountBadge.textContent = state.history.length;
  }

  function renderHistoryDrawer() {
    // Weekly bar chart (last 7 days)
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
    state.history.forEach((h) => {
      const key = toLocalDateKey(new Date(h.dateISO));
      const match = days.find((d) => d.key === key);
      if (match) {
        const val = h.totalReps || Math.max(1, Math.round(h.durationSeconds / 5));
        match.reps += val;
        weeklyReps += h.totalReps || 0;
      }
    });

    el.weeklyTotalLabel.textContent = `${weeklyReps} reps`;
    const maxVal = Math.max(10, ...days.map((d) => d.reps));
    el.weeklyBarChart.innerHTML = days
      .map((d) => {
        const pct = d.reps > 0 ? Math.max(10, Math.round((d.reps / maxVal) * 100)) : 6;
        return `
          <div class="bar-col" title="${d.label}: ${d.reps}">
            <div class="bar-fill ${d.reps === 0 ? "empty" : ""}" style="height: ${pct}%"></div>
            <span class="bar-day">${d.label}</span>
          </div>
        `;
      })
      .join("");

    // Session logs
    if (state.history.length === 0) {
      el.historyList.innerHTML = `<p style="color: var(--text-muted); font-size: 0.9rem; text-align: center; padding: 24px 0;">No workouts logged yet. Complete a session to see your analytics!</p>`;
      return;
    }

    el.historyList.innerHTML = state.history
      .map((h) => {
        const dateStr = new Date(h.dateISO).toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
        const metric = h.mode === "reps" ? `${h.totalReps} reps` : formatTime(h.durationSeconds);
        return `
          <div class="history-item">
            <div>
              <div class="history-item-title">${escapeHTML(h.exercise)}</div>
              <div class="history-item-meta">${dateStr} &bull; ${h.setsCompleted}/${h.targetSets} sets &bull; ${formatTime(h.durationSeconds)}</div>
            </div>
            <div class="history-item-reps">
              <div>${metric}</div>
              <div style="font-size: 0.72rem; color: var(--text-secondary); font-weight: 500;">${h.estimatedCalories} kcal</div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  // =========================================================================
  // CUSTOM EXERCISES & EXPORT
  // =========================================================================
  function deleteCustomExercise(id) {
    state.customExercises = state.customExercises.filter((c) => c.id !== id);
    saveJSON(STORAGE_CUSTOM_KEY, state.customExercises);
    renderPresets();
  }

  function exportHistoryJSON() {
    downloadFile(
      `voxrep-history-${toLocalDateKey(new Date())}.json`,
      JSON.stringify(state.history, null, 2),
      "application/json"
    );
  }

  function exportHistoryCSV() {
    const headers = ["Date", "Exercise", "Mode", "SetsCompleted", "TargetSets", "TotalReps", "DurationSec", "EstCalories"];
    const rows = state.history.map((h) => [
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

  // =========================================================================
  // UTILITIES
  // =========================================================================
  function showMicAlert(title, msg) {
    el.micAlertTitle.textContent = title;
    el.micAlertMessage.textContent = msg;
    el.micAlertBanner.classList.remove("hidden");
  }

  function hideMicAlert() {
    el.micAlertBanner.classList.add("hidden");
  }

  function formatTime(totalSec) {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function toLocalDateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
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

  // =========================================================================
  // EVENT LISTENERS
  // =========================================================================
  function bindEvents() {
    el.audioModeBtn.addEventListener("click", () => {
      const order = ["voice_beep", "beep_only", "mute"];
      const nextIdx = (order.indexOf(state.audioMode) + 1) % order.length;
      state.audioMode = order[nextIdx];
      localStorage.setItem(STORAGE_AUDIO_MODE_KEY, state.audioMode);
      updateAudioModeUI();
      if (state.audioMode !== "mute") AudioEngine.playTick();
    });

    el.micStatusPill.addEventListener("click", () => {
      AudioEngine.ensureContext();
      if (state.isListening) {
        VoiceEngine.stopListening();
      } else {
        VoiceEngine.startListening();
      }
    });

    el.retryMicBtn.addEventListener("click", () => {
      AudioEngine.ensureContext();
      VoiceEngine.startListening();
    });

    el.dismissAlertBtn.addEventListener("click", hideMicAlert);

    // Stage fallback controls
    el.backToPresetsBtn.addEventListener("click", exitStageToLauncher);

    el.tapPrimaryBtn.addEventListener("click", () => {
      AudioEngine.ensureContext();
      if (state.status === "resting" || state.exercise?.mode === "timer") {
        handleAddTime(10);
      } else {
        incrementRep();
      }
    });

    el.tapStartPauseBtn.addEventListener("click", () => {
      if (state.status === "active" || state.status === "resting") {
        handlePause();
      } else {
        handleStartResume();
      }
    });

    el.tapRestBtn.addEventListener("click", handleRestOrNextSet);
    el.tapResetBtn.addEventListener("click", handleResetSet);
    el.tapFinishBtn.addEventListener("click", handleFinishAndSave);

    // Custom Exercise Modal
    el.openCustomModalBtn.addEventListener("click", () => el.customModal.classList.remove("hidden"));
    el.closeCustomModalBtn.addEventListener("click", () => el.customModal.classList.add("hidden"));
    el.cancelCustomBtn.addEventListener("click", () => el.customModal.classList.add("hidden"));

    document.querySelectorAll('input[name="customMode"]').forEach((radio) => {
      radio.addEventListener("change", (e) => {
        const isReps = e.target.value === "reps";
        el.customTargetLabel.textContent = isReps ? "Target Reps / Set" : "Hold Duration (sec)";
        el.customTarget.value = isReps ? 15 : 45;
      });
    });

    el.customExerciseForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const mode = document.querySelector('input[name="customMode"]:checked').value;
      const newEx = {
        id: "custom-" + Date.now().toString(36),
        name: el.customName.value.trim(),
        mode,
        target: Math.max(1, parseInt(el.customTarget.value, 10) || 15),
        sets: Math.max(1, parseInt(el.customSets.value, 10) || 3),
        rest: Math.max(5, parseInt(el.customRest.value, 10) || 45),
        kcalPerUnit: mode === "reps" ? 0.5 : 0.15,
        isCustom: true,
      };
      state.customExercises.push(newEx);
      saveJSON(STORAGE_CUSTOM_KEY, state.customExercises);
      renderPresets();
      el.customExerciseForm.reset();
      el.customModal.classList.add("hidden");
      loadExercise(newEx);
    });

    // Cheat Sheet Modal
    el.cheatSheetBtn.addEventListener("click", () => el.cheatSheetModal.classList.remove("hidden"));
    el.closeCheatSheetBtn.addEventListener("click", () => el.cheatSheetModal.classList.add("hidden"));

    // Summary Modal
    el.closeSummaryBtn.addEventListener("click", () => {
      el.summaryModal.classList.add("hidden");
      exitStageToLauncher();
    });

    // History Drawer
    el.historyBtn.addEventListener("click", () => {
      renderHistoryDrawer();
      el.historyDrawer.classList.remove("hidden");
    });
    el.closeHistoryBtn.addEventListener("click", () => el.historyDrawer.classList.add("hidden"));
    el.historyDrawer.addEventListener("click", (e) => {
      if (e.target === el.historyDrawer) el.historyDrawer.classList.add("hidden");
    });

    el.exportJsonBtn.addEventListener("click", exportHistoryJSON);
    el.exportCsvBtn.addEventListener("click", exportHistoryCSV);
    el.clearHistoryBtn.addEventListener("click", () => {
      if (state.history.length === 0) return;
      state.history = [];
      saveJSON(STORAGE_HISTORY_KEY, state.history);
      refreshKPIs();
      renderHistoryDrawer();
    });
  }

  // =========================================================================
  // INIT
  // =========================================================================
  function init() {
    updateAudioModeUI();
    updateMicStatusUI();
    renderPresets();
    refreshKPIs();
    renderHistoryDrawer();
    VoiceEngine.init();
    bindEvents();
  }

  init();
})();
