/**
 * Exercise library for Vocal Palace.
 *
 * Each exercise:
 *   id          unique string
 *   title       display name
 *   category    key into CATEGORIES
 *   difficulty  1..5 (see DIFFICULTY labels)
 *   minutes     nominal length of the guided session (1-5)
 *   summary     one-line description shown on the card
 *   steps       step-by-step instructions shown in the player
 *   listen      short note about what the guide audio plays
 *   audio       spec consumed by AudioEngine.buildTimeline()
 *
 * Audio spec types:
 *   pattern  - melodic phrase repeated (optionally transposed up by semitones
 *              each repetition, then back down). notes: {st, beats, env?, staccato?}
 *   glide    - sirens: pitch slides between two semitone offsets
 *   breath   - timed breathing phases with cue sounds (tone / hiss / silence)
 */

const CATEGORIES = {
  breath: {
    name: "Breath Work",
    icon: "🌬️",
    blurb: "Build the steady, supported airflow that powers every note you sing.",
  },
  pitch: {
    name: "Pitch & Scale Work",
    icon: "🎯",
    blurb: "Train your ear and voice to land notes accurately and move through scales cleanly.",
  },
  range: {
    name: "Range Work",
    icon: "🎢",
    blurb: "Stretch comfortably into higher and lower notes with sirens, slides, and leaps.",
  },
  expression: {
    name: "Expression & Dynamics",
    icon: "🎭",
    blurb: "Shape volume, articulation, and phrasing so your singing tells a story.",
  },
  agility: {
    name: "Agility & Articulation",
    icon: "⚡",
    blurb: "Speed up runs and crisp up consonants for nimble, precise singing.",
  },
};

const DIFFICULTY = {
  1: { label: "Beginner", color: "#34c98e" },
  2: { label: "Easy", color: "#8fc934" },
  3: { label: "Intermediate", color: "#e8b531" },
  4: { label: "Advanced", color: "#e87b31" },
  5: { label: "Expert", color: "#e0455a" },
};

const EXERCISES = [
  /* ------------------------------------------------------------------ */
  /* BREATH WORK                                                         */
  /* ------------------------------------------------------------------ */
  {
    id: "breath-1",
    title: "Diaphragmatic Breathing Basics",
    category: "breath",
    difficulty: 1,
    minutes: 2,
    summary: "Learn to breathe low into your belly — the foundation of all singing.",
    steps: [
      "Stand or sit tall with relaxed shoulders. Place one hand on your belly.",
      "When the rising tone plays, inhale slowly through your nose for 4 counts. Your belly should push your hand outward; your shoulders stay still.",
      "When the falling tone plays, exhale gently through your mouth for 4 counts, letting your belly fall inward.",
      "Repeat with each cycle. Keep the breath silent and smooth — no gasping.",
    ],
    listen: "A soft tone rises while you inhale and falls while you exhale. A tick marks each phase change.",
    audio: {
      type: "breath",
      phases: [
        { name: "Inhale", sec: 4, sound: "riseTone" },
        { name: "Exhale", sec: 4, sound: "fallTone" },
      ],
    },
  },
  {
    id: "breath-2",
    title: "Box Breathing for Singers",
    category: "breath",
    difficulty: 2,
    minutes: 3,
    summary: "Add a controlled hold to build breath capacity and calm focus.",
    steps: [
      "Sit or stand tall. Relax your jaw and shoulders.",
      "Inhale through your nose for 4 counts as the tone rises.",
      "Hold the air for 4 counts of silence — keep your throat open, don't clamp it shut.",
      "Exhale through pursed lips for 4 counts as the tone falls.",
      "Rest for 4 counts, then repeat. Stay relaxed; stop if you feel dizzy.",
    ],
    listen: "Rising tone = inhale, silence = hold, falling tone = exhale, low hum = rest.",
    audio: {
      type: "breath",
      phases: [
        { name: "Inhale", sec: 4, sound: "riseTone" },
        { name: "Hold", sec: 4, sound: "none" },
        { name: "Exhale", sec: 4, sound: "fallTone" },
        { name: "Rest", sec: 4, sound: "lowHum" },
      ],
    },
  },
  {
    id: "breath-3",
    title: "Sustained 'Sss' Exhale",
    category: "breath",
    difficulty: 3,
    minutes: 3,
    summary: "Hiss out a long, perfectly even stream of air to train breath support.",
    steps: [
      "Inhale low into your belly for 4 counts.",
      "Exhale on a steady 'sss' sound (like a tire leak) for the full 12 counts, matching the hiss you hear.",
      "Keep the hiss at exactly the same volume from start to finish — no fading, no surging.",
      "Your belly should deflate slowly and steadily. Repeat each cycle.",
    ],
    listen: "A rising tone cues your inhale, then a steady hiss plays for you to match.",
    audio: {
      type: "breath",
      phases: [
        { name: "Inhale", sec: 4, sound: "riseTone" },
        { name: "Exhale on 'Sss'", sec: 12, sound: "hiss" },
        { name: "Rest", sec: 3, sound: "none" },
      ],
    },
  },
  {
    id: "breath-4",
    title: "Extended Exhale Pyramid",
    category: "breath",
    difficulty: 4,
    minutes: 4,
    summary: "Each round, the hissed exhale gets longer — stretch your air to 20 counts.",
    steps: [
      "Inhale deeply but quickly for 4 counts each round.",
      "Exhale on 'sss' for the length of the hiss — it starts at 8 counts and grows by 2 each cycle, up to 20.",
      "Never let the hiss sputter or fade early. Ration your air from the very first second.",
      "If you run out of air, rest a cycle and rejoin. Quality beats endurance.",
    ],
    listen: "The guide hiss grows longer every cycle: 8, 10, 12 … up to 20 counts.",
    audio: {
      type: "breath",
      phases: [
        { name: "Inhale", sec: 4, sound: "riseTone" },
        { name: "Exhale on 'Sss'", sec: 8, sound: "hiss", grow: { step: 2, max: 20 } },
        { name: "Rest", sec: 4, sound: "none" },
      ],
    },
  },
  {
    id: "breath-5",
    title: "Farinelli Breathing",
    category: "breath",
    difficulty: 5,
    minutes: 5,
    summary: "The classic opera drill: inhale, suspend, and exhale for equal, growing counts.",
    steps: [
      "Inhale silently through your nose for the counted length (starts at 5).",
      "Suspend the breath — open throat, ribs expanded, no pressure — for the same count.",
      "Exhale on a thin 'sss' for the same count again.",
      "Each cycle all three phases grow by 1 count, up to 10. Stay tall and relaxed throughout.",
      "This is demanding — stop and breathe normally if you feel light-headed.",
    ],
    listen: "Rising tone, silence, then hiss — each phase the same length, growing every cycle.",
    audio: {
      type: "breath",
      phases: [
        { name: "Inhale", sec: 5, sound: "riseTone", grow: { step: 1, max: 10 } },
        { name: "Suspend", sec: 5, sound: "none", grow: { step: 1, max: 10 } },
        { name: "Exhale on 'Sss'", sec: 5, sound: "hiss", grow: { step: 1, max: 10 } },
        { name: "Rest", sec: 4, sound: "lowHum" },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  /* PITCH & SCALE WORK                                                  */
  /* ------------------------------------------------------------------ */
  {
    id: "pitch-1",
    title: "Single Note Matching",
    category: "pitch",
    difficulty: 1,
    minutes: 2,
    summary: "Hear a note, then sing it back — the first skill of singing in tune.",
    steps: [
      "Listen to each long note on 'ahh' without singing.",
      "When it repeats, hum or sing 'ahh' along with it, sliding until your voice locks onto the pitch.",
      "You'll feel a gentle 'beat' or wobble disappear when you're exactly in tune.",
      "The note changes every two repetitions. Don't worry about tone — only pitch.",
    ],
    listen: "Long sustained notes near middle C, each played twice so you can listen, then match.",
    audio: {
      type: "pattern",
      tempo: 60,
      rootMidi: 60,
      restBeats: 1,
      notes: [
        { st: 0, beats: 3 }, { st: 0, beats: 3 },
        { st: 4, beats: 3 }, { st: 4, beats: 3 },
        { st: 2, beats: 3 }, { st: 2, beats: 3 },
        { st: 7, beats: 3 }, { st: 7, beats: 3 },
        { st: 5, beats: 3 }, { st: 5, beats: 3 },
      ],
    },
  },
  {
    id: "pitch-2",
    title: "Five-Tone Scale (Do–Sol)",
    category: "pitch",
    difficulty: 2,
    minutes: 3,
    summary: "Sing up and down the first five notes of the major scale on 'ahh'.",
    steps: [
      "Sing 'ah-ah-ah-ah-ah-ah-ah-ah-ah' following the notes: do-re-mi-fa-sol-fa-mi-re-do.",
      "Keep one smooth breath per phrase and connect the notes (legato).",
      "Each repetition moves up one semitone, then comes back down. Sing only in your comfortable range — hum along quietly when it gets high.",
      "Stay relaxed in the jaw; let the sound ride on steady breath.",
    ],
    listen: "A five-note scale up and back, climbing a half-step with each repetition.",
    audio: {
      type: "pattern",
      tempo: 100,
      rootMidi: 60,
      restBeats: 2,
      transpose: { step: 1, max: 5 },
      notes: [
        { st: 0, beats: 1 }, { st: 2, beats: 1 }, { st: 4, beats: 1 }, { st: 5, beats: 1 },
        { st: 7, beats: 1 },
        { st: 5, beats: 1 }, { st: 4, beats: 1 }, { st: 2, beats: 1 }, { st: 0, beats: 2 },
      ],
    },
  },
  {
    id: "pitch-3",
    title: "Full Major Scale Up & Down",
    category: "pitch",
    difficulty: 3,
    minutes: 3,
    summary: "The complete do-to-do octave scale, ascending key by key.",
    steps: [
      "Sing the full major scale up and down on 'ah' or solfège (do re mi fa sol la ti do).",
      "Take a deep, low breath before each phrase — it's a long one.",
      "Aim for evenness: every note the same length, volume, and quality.",
      "Watch the top note ('do') — singers tend to land flat there. Think 'over the top' of the note.",
    ],
    listen: "An eight-note major scale up and back down, rising one semitone each round.",
    audio: {
      type: "pattern",
      tempo: 110,
      rootMidi: 58,
      restBeats: 3,
      transpose: { step: 1, max: 4 },
      notes: [
        { st: 0, beats: 1 }, { st: 2, beats: 1 }, { st: 4, beats: 1 }, { st: 5, beats: 1 },
        { st: 7, beats: 1 }, { st: 9, beats: 1 }, { st: 11, beats: 1 }, { st: 12, beats: 2 },
        { st: 11, beats: 1 }, { st: 9, beats: 1 }, { st: 7, beats: 1 }, { st: 5, beats: 1 },
        { st: 4, beats: 1 }, { st: 2, beats: 1 }, { st: 0, beats: 2 },
      ],
    },
  },
  {
    id: "pitch-4",
    title: "Major Arpeggios (1-3-5-8)",
    category: "pitch",
    difficulty: 4,
    minutes: 3,
    summary: "Leap cleanly between chord tones: do-mi-sol-do and back down.",
    steps: [
      "Sing 'ah' on each note: do-mi-sol-do(high)-sol-mi-do.",
      "Unlike a scale, these are jumps — land each note dead-center without sliding into it.",
      "Keep your larynx and jaw relaxed as you leap to the octave; let breath support do the work.",
      "Each round rises a semitone. Lighten your voice rather than pushing as it climbs.",
    ],
    listen: "A major arpeggio up to the octave and back, climbing each repetition.",
    audio: {
      type: "pattern",
      tempo: 95,
      rootMidi: 57,
      restBeats: 2,
      transpose: { step: 1, max: 5 },
      notes: [
        { st: 0, beats: 1 }, { st: 4, beats: 1 }, { st: 7, beats: 1 }, { st: 12, beats: 2 },
        { st: 7, beats: 1 }, { st: 4, beats: 1 }, { st: 0, beats: 2 },
      ],
    },
  },
  {
    id: "pitch-5",
    title: "Interval Jumps & Returns",
    category: "pitch",
    difficulty: 5,
    minutes: 4,
    summary: "Nail wide leaps — fourths, fifths, sixths, and the full octave — from a home note.",
    steps: [
      "Every phrase starts on the same home note ('do'), leaps to an interval, and returns.",
      "The leaps get wider as the phrase goes: 4th, 5th, 6th, then a full octave.",
      "Hear the target note in your head *before* you leap. No scooping or sliding.",
      "If a leap lands sharp or flat, repeat it mentally during the rest and correct on the next round.",
    ],
    listen: "Pairs of notes leaping away from and back to a home pitch, widening to an octave.",
    audio: {
      type: "pattern",
      tempo: 80,
      rootMidi: 59,
      restBeats: 3,
      transpose: { step: 1, max: 3 },
      notes: [
        { st: 0, beats: 1 }, { st: 5, beats: 1 }, { st: 0, beats: 1 },
        { st: 7, beats: 1 }, { st: 0, beats: 1 },
        { st: 9, beats: 1 }, { st: 0, beats: 1 },
        { st: 12, beats: 2 }, { st: 0, beats: 2 },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  /* RANGE WORK                                                          */
  /* ------------------------------------------------------------------ */
  {
    id: "range-1",
    title: "Gentle Humming Slides",
    category: "range",
    difficulty: 1,
    minutes: 2,
    summary: "Small, relaxed hums gliding up and down a third — wake the voice up safely.",
    steps: [
      "Close your lips lightly and hum 'mmm', following the sliding tone.",
      "Glide smoothly up a small step and back down — like a tiny siren.",
      "You should feel a gentle buzz on your lips and nose. That's resonance — good!",
      "Keep it quiet and effortless. This is a warm-up, not a workout.",
    ],
    listen: "A soft tone sliding gently up a third and back down, over and over.",
    audio: {
      type: "glide",
      rootMidi: 57,
      fromSt: 0,
      toSt: 4,
      upSec: 2,
      downSec: 2,
      restSec: 2,
    },
  },
  {
    id: "range-2",
    title: "Octave Sirens on 'Woo'",
    category: "range",
    difficulty: 2,
    minutes: 3,
    summary: "Slide a full octave up and down like a siren to smooth out your range.",
    steps: [
      "On a 'woo' (like a ghost sound), slide from your low note up an octave and back, following the tone.",
      "Let the slide be perfectly smooth — no jumps, breaks, or flips if you can help it.",
      "If your voice cracks at the top, lighten the volume and let it switch gently into head voice.",
      "Keep your chin level; don't reach up with your head for high notes.",
    ],
    listen: "A continuous siren gliding up one octave over 3 seconds, then back down.",
    audio: {
      type: "glide",
      rootMidi: 55,
      fromSt: 0,
      toSt: 12,
      upSec: 3,
      downSec: 3,
      restSec: 2.5,
    },
  },
  {
    id: "range-3",
    title: "Lip Trill Slides (Octave +)",
    category: "range",
    difficulty: 3,
    minutes: 3,
    summary: "Blubber your lips through wide slides — the safest way to stretch range.",
    steps: [
      "Blow air through loosely closed lips so they flutter ('brrr', like a motorboat).",
      "Add voice and follow the sliding tone up an octave-and-a-half and back.",
      "If your lips stop fluttering, you've lost steady airflow — that's the whole lesson. Reset and keep the air constant.",
      "Cheeks relaxed; you can support them lightly with your fingertips.",
    ],
    listen: "A long siren covering an octave and a half, up over 4 seconds and back down.",
    audio: {
      type: "glide",
      rootMidi: 53,
      fromSt: 0,
      toSt: 19,
      upSec: 4,
      downSec: 4,
      restSec: 3,
    },
  },
  {
    id: "range-4",
    title: "Octave Leap Arpeggio (1-8-5-3-1)",
    category: "range",
    difficulty: 4,
    minutes: 3,
    summary: "Jump straight to the octave, then walk down the chord — power and control.",
    steps: [
      "Sing 'ah': bottom note, leap straight up the octave, then step down sol-mi-do.",
      "Attack the top note cleanly and confidently — hesitation causes cracking.",
      "Use a fresh, low breath for every phrase, and lighten (don't push) as the keys rise.",
      "Each round rises a semitone. Skip rounds at the top if you feel strain.",
    ],
    listen: "A bottom note, a leap to the octave, then a descent down the arpeggio, rising each round.",
    audio: {
      type: "pattern",
      tempo: 90,
      rootMidi: 55,
      restBeats: 3,
      transpose: { step: 1, max: 6 },
      notes: [
        { st: 0, beats: 1 }, { st: 12, beats: 2 }, { st: 7, beats: 1 },
        { st: 4, beats: 1 }, { st: 0, beats: 2 },
      ],
    },
  },
  {
    id: "range-5",
    title: "Two-Octave Mega Siren",
    category: "range",
    difficulty: 5,
    minutes: 4,
    summary: "One continuous slide through two full octaves — the ultimate range stretch.",
    steps: [
      "On 'woo' or a lip trill, follow the siren from very low to very high and back — two full octaves.",
      "Pass smoothly through every register: chest, mix, and head voice (or falsetto).",
      "The goal is no breaks. Where your voice flips, slow down mentally and thin out the sound.",
      "Sing only the portion of the siren inside your range; ghost the rest silently. Never force the extremes.",
    ],
    listen: "A slow, continuous two-octave siren: 6 seconds up, 6 seconds down.",
    audio: {
      type: "glide",
      rootMidi: 48,
      fromSt: 0,
      toSt: 24,
      upSec: 6,
      downSec: 6,
      restSec: 4,
    },
  },

  /* ------------------------------------------------------------------ */
  /* EXPRESSION & DYNAMICS                                               */
  /* ------------------------------------------------------------------ */
  {
    id: "expr-1",
    title: "Smooth Legato Lines",
    category: "expression",
    difficulty: 1,
    minutes: 2,
    summary: "Connect three notes into one seamless ribbon of sound.",
    steps: [
      "Sing 'ah' on the three-note phrase (do-re-mi-re-do), connecting every note with no gaps.",
      "Imagine the notes are beads on a single string of breath.",
      "Don't restart the sound or punch each note — only the pitch changes, the air never stops.",
      "Keep the volume identical across all notes.",
    ],
    listen: "A gentle three-note phrase played perfectly connected, repeating and rising slowly.",
    audio: {
      type: "pattern",
      tempo: 75,
      rootMidi: 60,
      restBeats: 2,
      transpose: { step: 1, max: 3 },
      notes: [
        { st: 0, beats: 1 }, { st: 2, beats: 1 }, { st: 4, beats: 2 },
        { st: 2, beats: 1 }, { st: 0, beats: 2 },
      ],
    },
  },
  {
    id: "expr-2",
    title: "Staccato Pulses",
    category: "expression",
    difficulty: 2,
    minutes: 2,
    summary: "Short, bouncy 'ha!' notes train precise starts and stops.",
    steps: [
      "Sing short, detached 'ha-ha-ha-ha-ha' notes matching the clipped tones you hear.",
      "Each note should bounce from your belly — feel a little inward kick on every 'ha'.",
      "Start and stop each note with breath, not by squeezing your throat.",
      "Stay light and springy; think of a bouncing ball.",
    ],
    listen: "Five short, detached notes on one pitch, then the pitch moves up the scale.",
    audio: {
      type: "pattern",
      tempo: 100,
      rootMidi: 60,
      restBeats: 2,
      transpose: { step: 2, max: 6 },
      notes: [
        { st: 0, beats: 1, staccato: true }, { st: 0, beats: 1, staccato: true },
        { st: 0, beats: 1, staccato: true }, { st: 0, beats: 1, staccato: true },
        { st: 0, beats: 2, staccato: true },
      ],
    },
  },
  {
    id: "expr-3",
    title: "Crescendo Swells",
    category: "expression",
    difficulty: 3,
    minutes: 3,
    summary: "Grow a note from a whisper to full voice without losing pitch.",
    steps: [
      "Sing 'ah' on one note, starting as quietly as you can and growing to a strong (not shouted) volume, matching the swell you hear.",
      "The pitch must not rise as you get louder — that's the challenge. Anchor it.",
      "Grow the sound with breath energy from your torso, not throat tension.",
      "Rest, then repeat on the next pitch.",
    ],
    listen: "Long notes that start near-silent and swell to full volume over 6 beats.",
    audio: {
      type: "pattern",
      tempo: 60,
      rootMidi: 58,
      restBeats: 3,
      transpose: { step: 2, max: 4 },
      notes: [{ st: 0, beats: 6, env: "cresc" }],
    },
  },
  {
    id: "expr-4",
    title: "Messa di Voce",
    category: "expression",
    difficulty: 4,
    minutes: 4,
    summary: "The classic bel canto test: swell a note louder, then melt it back to soft.",
    steps: [
      "On one long 'ah', start soft, crescendo to full voice by the midpoint, then decrescendo back to soft — one smooth arch.",
      "Match the guide tone's shape exactly: the fade-out is harder than the build.",
      "Keep vibrato and pitch steady through the entire arch.",
      "If the quiet ending breaks up, you're running out of support — deepen the starting breath.",
    ],
    listen: "An 8-beat note that swells to a peak at its center and fades back to a whisper.",
    audio: {
      type: "pattern",
      tempo: 60,
      rootMidi: 57,
      restBeats: 4,
      transpose: { step: 2, max: 4 },
      notes: [{ st: 0, beats: 8, env: "swell" }],
    },
  },
  {
    id: "expr-5",
    title: "Dynamic Phrase Painting",
    category: "expression",
    difficulty: 5,
    minutes: 4,
    summary: "Shape a full melodic phrase with rising and falling dynamics — singing as storytelling.",
    steps: [
      "Sing the five-note phrase, swelling louder as it rises and softening as it falls — exactly like the guide.",
      "The loudest moment is the top note; the first and last notes are the quietest.",
      "Stay legato throughout: dynamics change, the airflow never stops.",
      "Imagine a sentence: it should sound like it *means* something, not like a drill.",
    ],
    listen: "A rising-and-falling phrase whose volume swells with the melodic shape.",
    audio: {
      type: "pattern",
      tempo: 70,
      rootMidi: 58,
      restBeats: 3,
      transpose: { step: 1, max: 4 },
      notes: [
        { st: 0, beats: 1, env: "cresc" }, { st: 4, beats: 1, env: "cresc" },
        { st: 7, beats: 2, env: "swell" },
        { st: 4, beats: 1, env: "decresc" }, { st: 0, beats: 2, env: "decresc" },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  /* AGILITY & ARTICULATION                                              */
  /* ------------------------------------------------------------------ */
  {
    id: "agility-1",
    title: "Slow Three-Note Turns",
    category: "agility",
    difficulty: 1,
    minutes: 2,
    summary: "Tidy little do-re-mi turns at an easy speed — accuracy before velocity.",
    steps: [
      "Sing 'ah' on the turning figure: do-re-mi-re-do-re-mi-re-do.",
      "Every note must be clean and centered, even at this slow tempo.",
      "Keep your jaw still — only the pitch moves, nothing else.",
      "Slow and perfect beats fast and sloppy. Always.",
    ],
    listen: "A slow, even three-note turning pattern, rising a semitone each round.",
    audio: {
      type: "pattern",
      tempo: 90,
      rootMidi: 60,
      restBeats: 2,
      transpose: { step: 1, max: 4 },
      notes: [
        { st: 0, beats: 1 }, { st: 2, beats: 1 }, { st: 4, beats: 1 }, { st: 2, beats: 1 },
        { st: 0, beats: 1 }, { st: 2, beats: 1 }, { st: 4, beats: 1 }, { st: 2, beats: 1 },
        { st: 0, beats: 2 },
      ],
    },
  },
  {
    id: "agility-2",
    title: "Consonant Crispness: 'Mi-Me-Ma-Mo-Mu'",
    category: "agility",
    difficulty: 2,
    minutes: 2,
    summary: "March through the five vowels on one note with crackling-clear consonants.",
    steps: [
      "On each note, sing 'mi-me-ma-mo-mu' — one syllable per pulse.",
      "Make every 'm' buzz and every vowel pop open instantly after it.",
      "Keep the pitch identical across all five syllables; only your mouth shape changes.",
      "The pattern climbs the scale. Stay crisp as it speeds by.",
    ],
    listen: "Five even pulses per pitch, stepping up the scale and back down.",
    audio: {
      type: "pattern",
      tempo: 110,
      rootMidi: 60,
      restBeats: 2,
      transpose: { step: 2, max: 6 },
      notes: [
        { st: 0, beats: 1 }, { st: 0, beats: 1 }, { st: 0, beats: 1 },
        { st: 0, beats: 1 }, { st: 0, beats: 2 },
      ],
    },
  },
  {
    id: "agility-3",
    title: "Quick Five-Tone Runs",
    category: "agility",
    difficulty: 3,
    minutes: 3,
    summary: "The five-tone scale again — now at running speed.",
    steps: [
      "Sing the do-re-mi-fa-sol-fa-mi-re-do run on 'ah', keeping up with the quicker tempo.",
      "Every note must still sound — no smearing the middle notes into a slide.",
      "Use one relaxed breath per run; tension is the enemy of speed.",
      "If you fall behind, drop out, breathe, and catch the next round.",
    ],
    listen: "Fast five-note scale runs, climbing by semitone each repetition.",
    audio: {
      type: "pattern",
      tempo: 180,
      rootMidi: 60,
      restBeats: 4,
      transpose: { step: 1, max: 5 },
      notes: [
        { st: 0, beats: 1 }, { st: 2, beats: 1 }, { st: 4, beats: 1 }, { st: 5, beats: 1 },
        { st: 7, beats: 1 },
        { st: 5, beats: 1 }, { st: 4, beats: 1 }, { st: 2, beats: 1 }, { st: 0, beats: 2 },
      ],
    },
  },
  {
    id: "agility-4",
    title: "Nine-Tone Rollercoaster",
    category: "agility",
    difficulty: 4,
    minutes: 3,
    summary: "A long scale run up to the ninth and back — agility plus stamina.",
    steps: [
      "Sing up the scale past the octave to the ninth (re) and back down in one breath: 17 fast notes.",
      "Plan your air: spend it evenly so the last note is as strong as the first.",
      "Think of the run in groups of four to keep your place.",
      "Precision first — let the tempo push you, but never into mush.",
    ],
    listen: "A rapid 17-note run up to the ninth and back, rising each round.",
    audio: {
      type: "pattern",
      tempo: 170,
      rootMidi: 57,
      restBeats: 5,
      transpose: { step: 1, max: 4 },
      notes: [
        { st: 0, beats: 1 }, { st: 2, beats: 1 }, { st: 4, beats: 1 }, { st: 5, beats: 1 },
        { st: 7, beats: 1 }, { st: 9, beats: 1 }, { st: 11, beats: 1 }, { st: 12, beats: 1 },
        { st: 14, beats: 2 },
        { st: 12, beats: 1 }, { st: 11, beats: 1 }, { st: 9, beats: 1 }, { st: 7, beats: 1 },
        { st: 5, beats: 1 }, { st: 4, beats: 1 }, { st: 2, beats: 1 }, { st: 0, beats: 2 },
      ],
    },
  },
  {
    id: "agility-5",
    title: "Arpeggio Sprint Circuit",
    category: "agility",
    difficulty: 5,
    minutes: 4,
    summary: "Back-to-back fast arpeggios up and down — the full agility gauntlet.",
    steps: [
      "Sing the double arpeggio: do-mi-sol-do(high)-sol-mi-do, twice in a row, fast, one breath.",
      "Leaps at speed demand a light, flexible voice — float over the notes, don't grab them.",
      "Land the top notes from above (think 'down onto' them) to avoid going flat.",
      "This is the hardest drill in the gym. Take whole rounds off whenever you need to.",
    ],
    listen: "Two rapid octave arpeggios chained together, climbing each repetition.",
    audio: {
      type: "pattern",
      tempo: 160,
      rootMidi: 55,
      restBeats: 5,
      transpose: { step: 1, max: 5 },
      notes: [
        { st: 0, beats: 1 }, { st: 4, beats: 1 }, { st: 7, beats: 1 }, { st: 12, beats: 1 },
        { st: 7, beats: 1 }, { st: 4, beats: 1 }, { st: 0, beats: 1 },
        { st: 4, beats: 1 }, { st: 7, beats: 1 }, { st: 12, beats: 1 },
        { st: 7, beats: 1 }, { st: 4, beats: 1 }, { st: 0, beats: 2 },
      ],
    },
  },
];
