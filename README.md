# InThePocketWilliams — Audio Speed & Pitch Changer

A fast, 100% client-side web app to slow down or speed up any song directly in your browser.

**Live Website:** https://seannershoang.github.io/tempo-shift/ (formerly TempoShift; the address is unchanged)

## Features

- **Flexible Speed Control:** Adjust playback speed from **0.10× (90% slower)** up to **3.00× (300%)** with `0.01×` precision and quick presets (`0.1×`, `0.5×`, `0.75×`, `0.85×`, `0.9×`, `1.0×`, `1.25×`, `1.5×`, `2.0×`).
- **Preserve Pitch Toggle:** Keep the original musical key when practicing instruments, or switch it off for classic vinyl / slowed + reverb pitch shifting.
- **Room Reverb:** Add subtle or atmospheric stereo room reverb in real time and in exports.
- **Draggable Start & End Handles:** Drag the blue **Start** and **End** handles directly on the waveform, type exact timestamps, or click **Set Here** (`[` / `]`) to begin or end a song early, loop between Start and End, and export only the trimmed section with optional smooth fade-in/fade-out.
- **Multiple Output Formats:** Export your slowed-down, sped-up, or trimmed song as **MP3** (`128` / `192` / `320 kbps`) or lossless **WAV** (`16-bit` / `24-bit` PCM) using built-in WSOLA time-stretching (pitch-preserved) or `OfflineAudioContext` resampling (pitch-linked).
- **Rhythm Library:** See and hear common rhythms (son, rumba and bossa nova clave, 6/8 bell, cáscara, tresillo, dembow and more, plus a Lindy Hop and Balboa group) on a step grid, with adjustable tempo, a 3-2 / 2-3 switch, a beat click, and parts you can mute. To add one, add an entry at the top of `rhythms.js`.
- **Works Offline:** After one visit, the app opens and works without an internet connection (`sw.js`; list new files at its top).
- **100% Private:** All audio decoding, playback, and exporting runs locally in your browser — no files are ever uploaded to a server.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / Pause |
| `←` / `→` | Seek −5s / +5s |
| `↑` / `↓` | Speed +5% / −5% |
| `[` / `]` | Set Trim Start / End at playhead |
| `L` | Toggle Loop |

In Rhythms, `Space` plays or stops and `↑` / `↓` change the tempo by 5 BPM.

## Running Locally

No build step required — just open `index.html` in any modern browser or serve the folder with any static file server:

```bash
python -m http.server 8000
```
