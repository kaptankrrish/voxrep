# VOXREP — Auto Count Workout

A high-tech, hands-free, voice-controlled fitness web application built with **React 18, Vite, Tailwind CSS, and Lucide Icons**, powered by the **Web Speech API**, **Web Audio API**, and **Screen Wake Lock API**.

## Features

- **Hands-Free Voice Engine (`SpeechRecognition`):** Continuous auto-reconnect listening with `800ms` smart debounce for rep triggers (`"count"`, `"one"`, `"plus one"`, `"rep"`, `"up"`, `"next"`, `"done"`, or any spoken number) and voice commands (`"start"`, `"pause"`, `"rest"`, `"next set"`, `"add time"`, `"plus ten"`, `"reset"`, `"stop"`, `"finish"`, `"save"`).
- **Web Audio SFX & Voice Synthesis:** Zero external audio dependencies — synthesized chimes, countdown ticks, and `speechSynthesis` milestone announcements.
- **Kinetic Obsidian UI:** Distance-readable `tabular-nums` counter, animated SVG radial progress ring, 16-bar real-time audio-reactive mic waveform, and mobile-first responsive layout.
- **Preset & Custom Exercises:** 7 built-in presets (Push-Ups, Squats, Pull-Ups, Burpees, Lunges, Plank Hold, HIIT Tabata) plus a custom exercise builder.
- **Persistence & Analytics (`localStorage`):** Tracks streaks, lifetime reps, weekly sessions, personal records, 7-day bar chart, and JSON/CSV export.

## Quick Start

```bash
npm install
npm run dev
```

Then open `http://localhost:8080` in Chrome, Edge, or Safari.

## Production Build

```bash
npm run build
npm run preview
```
