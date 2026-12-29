# h-coontrol — MarrowFX

**Live Demo:** [https://nikola36900-debug.github.io/h-coontrol/](https://nikola36900-debug.github.io/h-coontrol/)

Real-time webcam AR & hand-gesture VFX web studio in an EX8-inspired monochrome pixel theme. Built with HTML5 Canvas, Web Audio API, and local MediaPipe Tasks Vision tracking (no backend required).

## Features
- **8 Real-Time VFX Modes**: Fire, Blue Fire, Punch (10-second speed challenge with crack decals), Lightning, Blast (charge & release), Web, Runes, and Full-Body X-Ray with fiery heart extraction
- **Air-Gesture Toolbar**: Point your index finger at any top-bar button to dwell-select modes, filters, or toggles
- **Camera Filters**: `RAW`, `B&W`, `NOIR`, `CYAN`, `NVG`, `WARM` (press `F` to cycle)
- **Two-Hand Resizable Banner**: Toggle `MR.P.S` (or press `W`) to display `WELCOME MR. P.S` and spread/pinch both hands to resize
- **Procedural Audio & Snapshots**: Synthesized Web Audio SFX (`SFX` / `M`) and PNG photo capture (`SNAP`)
- **Interactive Demo Mode**: Test effects with mouse/touch even without a webcam

## Run locally
```bash
node serve.mjs
```
Then open `http://127.0.0.1:5173` in your browser.
