# VOXREP — Auto Count Workout

A zero-dependency, hands-free, voice-controlled fitness web application built with HTML, CSS, and Vanilla JavaScript using the Web Speech API, Web Audio API, and Screen Wake Lock API.

## Features

- **Hands-Free Voice Engine (`SpeechRecognition`):** Continuous auto-reconnect listening with `800ms` smart debounce for rep triggers (`"count"`, `"one"`, `"plus one"`, `"rep"`, `"up"`, `"next"`, `"done"`, or any spoken number) and voice commands (`"start"`, `"pause"`, `"rest"`, `"next set"`, `"add time"`, `"plus ten"`, `"reset"`, `"stop"`, `"finish"`, `"save"`).
- **Web Audio SFX & Voice Synthesis:** Zero external audio dependencies — synthesized chimes, countdown ticks, and `speechSynthesis` milestone announcements.
- **Kinetic Obsidian UI:** Distance-readable `tabular-nums` counter, animated SVG radial progress ring, real-time audio-reactive mic waveform, and mobile-optimized layout.
- **Preset & Custom Exercises:** 7 built-in presets (Push-Ups, Squats, Pull-Ups, Burpees, Lunges, Plank Hold, HIIT Tabata) plus a custom exercise builder.
- **Persistence & Analytics (`localStorage`):** Tracks streaks, lifetime reps, weekly sessions, personal records, 7-day bar chart, and JSON/CSV export.

## Quick Start

Serve locally for reliable microphone permissions in Chrome, Edge, or Safari:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080`.
