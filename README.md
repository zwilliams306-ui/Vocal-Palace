# 🎤 Vocal Palace

A web app that teaches you how to sing through short, guided exercises with
sing-along audio.

## Features

- **25 guided exercises**, each 1–5 minutes long and clearly labeled with its
  name, duration, and difficulty.
- **5 areas of development**:
  - 🌬️ **Breath Work** — diaphragmatic breathing, box breathing, hissed
    exhales, Farinelli breathing
  - 🎯 **Pitch & Scale Work** — note matching, five-tone scales, full major
    scales, arpeggios, interval leaps
  - 🎢 **Range Work** — humming slides, octave sirens, lip-trill slides,
    octave-leap arpeggios, two-octave sirens
  - 🎭 **Expression & Dynamics** — legato, staccato, crescendos, messa di
    voce, dynamic phrasing
  - ⚡ **Agility & Articulation** — turns, vowel drills, fast runs,
    arpeggio sprints
- **Ascending difficulty** within every category, from ① Beginner to
  ⑤ Expert, with a color-coded difficulty badge on every exercise.
- **Step-by-step instructions** in every exercise player.
- **Sing-along audio examples** synthesized live in the browser with the
  Web Audio API — scales that climb key by key, sirens, breathing-pace
  tones, hissed-exhale guides, and dynamic swells. No audio files or
  internet connection needed.
- **Live cue display** showing the current note name, breathing phase with
  countdown, or round number while you sing, plus a progress bar,
  play/pause/restart controls, and a completion chime.

## Running the app

No build step and no dependencies — it's a static site.

```bash
# Option 1: just open it
open index.html            # macOS
xdg-open index.html        # Linux

# Option 2: serve it locally
python3 -m http.server 8000
# then visit http://localhost:8000
```

Audio starts only after you press play (browsers require a user gesture to
start sound).

## How to practice

1. Pick the area you want to develop from the category tabs.
2. Start with exercise #1 (Beginner) and work down the list as each level
   starts to feel easy.
3. Open an exercise, read the instructions, press **play**, and sing along
   with the guide audio. **Space** toggles play/pause; **Esc** closes the
   player.
4. Sing only in your comfortable range — drop out of rounds that go too
   high or too low, and stop anything that hurts or strains.

## Project structure

```
index.html           App shell and exercise player markup
css/styles.css       Styling
js/exercises.js      Exercise library: categories, difficulty labels, 25 exercises
js/audio-engine.js   Web Audio synthesis: timelines, scheduling, voice/hiss/tick sounds
js/app.js            UI: library rendering, filtering, player controls
```
