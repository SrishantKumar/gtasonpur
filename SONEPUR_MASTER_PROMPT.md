# Sonepur Open World: Master Prompt and SRS

## 0. How to use this file (for the developer)

1. Complete sections 1 and 2.
2. Save this file in the project root as `SONEPUR_MASTER_PROMPT.md`.
3. Start Codex in that folder and send:
   > Read SONEPUR_MASTER_PROMPT.md. Build Phase 1 only, verify its acceptance checks, then stop and report.
4. Test it, then ask for the next phase.

## 1. Setup

Install [Node.js LTS](https://nodejs.org) and [Python 3](https://python.org), then run:

```bash
npm create vite@latest sonepur-game -- --template vanilla
cd sonepur-game
npm install
npm install three
pip install overturemaps
npm install -g @openai/codex
```

Run the game with `npm run dev`. Start Codex with `codex -m gpt-6.3-astra`.

## 2. Map data

**Roads, railway, water:** paste into [Overpass Turbo](https://overpass-turbo.eu), Run, then Export → GeoJSON. Save as `public/sonepur.geojson`.

```
[out:json][timeout:90];
(
  way["highway"](25.68,85.15,25.72,85.21);
  way["railway"](25.68,85.15,25.72,85.21);
  way["waterway"](25.68,85.15,25.72,85.21);
  way["natural"="water"](25.68,85.15,25.72,85.21);
  relation["natural"="water"](25.68,85.15,25.72,85.21);
  way["building"](25.68,85.15,25.72,85.21);
);
out body;
>;
out skel qt;
```

**Buildings:**
```bash
overturemaps download --bbox=85.15,25.68,85.21,25.72 -f geojson --type=building -o public/buildings.geojson
```

First export checked (before adding water relations): 1,046 road and path features, 63 railway, 23 water areas, 8 waterway lines, 41 buildings with no heights.

## 3. Instructions to the AI (master prompt)

You are building a browser-based open-world game of Sonepur, Saran district, Bihar, India, using Three.js, Vite and plain JavaScript.

Rules:
- Read the data files and report feature counts before writing code.
- Build one phase at a time. Run `npm run build` and fix all errors before reporting.
- Never invent real-world facts, place names or coordinates. Use the data, or ask me.
- Mark generated (not real) buildings in code with `generated: true`.
- Ask before adding a new dependency.
- Say clearly what you could not test.

## 4. SRS

### 4.1 Goal
A player walks and drives around a recognisable Sonepur. Recognisable roads and landmarks matter more than photo-realism.

### 4.2 Users and platform
Desktop Chrome or Edge first. Mobile touch controls come later. Single player, no server.

### 4.3 World rules
- Box: latitude 25.68 to 25.72, longitude 85.15 to 85.21 (about 6 × 4.4 km). Clip everything to it.
- Origin: lat0 25.70, lon0 85.18. Units are metres.
- `x = (lon - lon0) * 111320 * cos(lat0 in radians)`
- `z = -(lat - lat0) * 110540`
- Terrain is flat in version 1.

### 4.4 Functional requirements

| ID | Requirement |
|---|---|
| F1 | Load both GeoJSON files and handle LineString, Polygon and MultiPolygon, including holes |
| F2 | Draw roads as ribbons. Widths: trunk 12 m, secondary 9, tertiary 8, residential and unclassified 5, service 3.5, footway and track 2 |
| F3 | Draw railway tracks, platforms and water |
| F4 | Extrude buildings from buildings.geojson. Use real height if present, else floors × 3 m, else a stable random 3 to 9 m |
| F5 | Ignore OSM buildings when buildings.geojson loads, to avoid duplicates |
| F6 | Add placeholder houses only in empty areas along residential roads, never on roads, rail or water |
| F7 | Third-person character: WASD, Shift to run, mouse to look |
| F8 | Building and water collision, with bridges passable |
| F9 | E to enter or leave a bike or auto-rickshaw |
| F10 | Minimap, and the current street name when known |
| F11 | Landmarks placed from data or from coordinates I supply |
| F12 | Day and night cycle |
| F13 | NPCs, traffic, shops, signboards and ambient sound |
| F14 | Sonepur Mela mode: stalls, crowds, lights. I will supply the layout |
| F15 | Credits screen and visible "© OpenStreetMap contributors, Overture Maps Foundation" |

### 4.5 Non-functional requirements
- Target 60 FPS on a mid-range laptop, never below 30.
- Split the world into 250 m chunks and load only nearby ones.
- Merge static geometry and use instancing for repeated objects.
- First playable load under 10 seconds on a local machine.
- Keep code in modules: `data/`, `world/`, `player/`, `vehicles/`, `ui/`.

## 5. Phases and acceptance checks

| Phase | Build | Done when |
|---|---|---|
| 1 | F1 to F3, free camera | Road layout matches the map |
| 2 | F4 to F6 | No buildings on roads or water; no duplicates |
| 3 | F7, F8, chunks | I can walk across town without falling through or snagging |
| 4 | F9, F10 | I can drive from one side to the other |
| 5 | F11, F12 | Landmarks are in the right places |
| 6 | F13, F14 | Frame rate still meets 4.5 |
| 7 | F15, mobile controls, deploy | Works from a public link |

## 6. Landmarks (developer fills in)

Spawn at Baba Hariharnath Mandir if it is found in the data.

| Name | Latitude | Longitude | My photo file | Notes |
|---|---|---|---|---|
| Baba Hariharnath Mandir | | | | |
| Sonepur Junction | | | | |
| Sonepur Mela ground | | | | |
| | | | | |

## 7. Assets and references

- [Three.js docs](https://threejs.org/docs/)
- [Blender](https://www.blender.org) for landmark models, exported as `.glb`
- [Kenney](https://kenney.nl) and [Poly Haven](https://polyhaven.com) for free assets
- [Google Open Buildings](https://sites.research.google/open-buildings/) and [Microsoft Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints/) as other building sources

Use your own photos. Do not copy Google Maps or Street View imagery.

## 8. Deploy

```bash
npm run build
```

Upload the `dist` folder to Netlify, Vercel or your own site. Keep the credits, and check each data and asset licence first.
