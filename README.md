# AUTOSPHERE

*An immersive automotive collection. Every Machine. Every Era. Every Detail.*

AUTOSPHERE is a static site: an editorial catalogue of 185 vehicles across 12 categories, with published specifications for each one and an interactive 3D inspection studio. It is plain HTML, CSS and JavaScript on a vendored copy of three.js. There is no framework, build step, backend or network dependency at runtime.

## Run it

Serve the folder with any static server, then open it in a browser:

```
python -m http.server 8000      # or: npx serve .
# http://localhost:8000
```

Opening `index.html` straight from disk also works for browsing, but browsers block reading the `.glb` models from `file://`. Use **Link models folder…** (home page or viewer sidebar) to point the app at the folder that contains the models.

The `.glb` files are tracked with Git LFS (see `.gitattributes`).

## Project layout

| Path | Purpose |
|---|---|
| `index.html` | Home catalogue, viewer layout and all controls |
| `css/style.css` | Design tokens, themes (light / dark) and responsive layouts |
| `js/app.js` | Catalogue, search, sort, specifications, three.js scene, environments, camera, preferences |
| `js/models.js` | Vehicle manifest and category definitions (single source of truth for counts) |
| `js/specs.js` | Real-world specifications, keyed by exact `.glb` file name |
| `js/thumbs.js` | Generated map of vehicle file → thumbnail in `thumbs/` |
| `thumbs/` | Transparent 1024×640 (1k) WebP cut-outs, one per vehicle |
| `lib/three.bundle.js` | Bundled three.js, loaders and OrbitControls |
| `fonts/` | Bundled Manrope, DM Sans and IBM Plex Mono (latin subsets) |
| `*.glb` | The vehicle models. Never rename these: the manifest, specs and thumbnails reference them by name |

## Using the site

- **Collection index** — a text-led category strip (live counts from the manifest). On narrow screens, the **Directory** button opens every category as a list. Search, category and sort combine.
- **Sort** — Collection order; identity (year, make, model); performance (power, torque, top speed, 0–100 km/h, weight, displacement). Vehicles without a published figure are listed after those that have one, never as zero. The choice is remembered.
- **Model tab** — identity, performance overview, powertrain, transmission and chassis, sources. The 3D asset statistics (triangles, meshes, file size…) sit separately in a secondary group. The **Metric / Imperial** switch converts for display; converted values are marked `≈`.
- **Viewer header** — shows whichever of the four headline figures (power, torque, 0–100 km/h, top speed) the manufacturer has published for that vehicle, and nothing for the rest; a vehicle with none shows no figures at all. Non-factory records (concept, race, base-model…) carry a caption. Nothing is ever estimated.
- **Studio tab** — 13 environments in a filmstrip, light direction, exposure, camera orbit (90° / 180°), lens (field of view), auto-rotate speed, floor shadows, floor reflections.

| Key | Action | Key | Action |
|---|---|---|---|
| `/` | Focus search | `1`–`9` | Camera angles: 3/4, front, rear, side, top, wheel, rear 3/4, low, high |
| `←` `→` | Previous / next vehicle | `E` / `Shift`+`E` | Next / previous environment |
| `U` | Metric ⇄ imperial | `T` | Light ⇄ dark theme |
| `L` | Favourite | `Space` | Auto-rotate |
| `W` | Wireframe | `F` | Fullscreen |
| `[` / `]` | Orbit the camera 90° left / right | `0` | Orbit the camera 180° to the other side |
| `P` | Studio controls | `H` | Hide interface |
| `S` | Screenshot | `B` | Collapse the library sidebar (desktop) |
| `?` | Help | | |

Preferences (theme, favourites, recent, sort, units, environment, light direction, reflections, exposure, panel state) are stored in `localStorage` under the `showroom.` prefix. The prefix predates the AUTOSPHERE name and is kept deliberately so existing users keep their data.

### Environments

Studio: White Cyclorama, Graphite Studio, Showroom, Black Mirror, Architectural Gallery, Industrial Hangar, Neon Tunnel.
Location: Motorsport Paddock, Night Circuit, Sunset Coastal Road, Alpine Mountain Pass, Desert Highway, Rainy City Night.

Each one is built locally from canvas-painted HDR sky data plus light-weight props, and lights the car through a PMREM map, so reflections and the visible surroundings agree. The viewer renders on demand (no permanent animation loop); up to three environments are kept in GPU memory and the rest are rebuilt when selected. Without WebGL the catalogue, search, sort and specifications still work and the viewer explains why it is off.

## Regenerating thumbnails

The home page, sidebar and hero use pre-rendered thumbnails. To regenerate all of them (for example after changing the lighting, framing or any model):

1. Serve the folder (see above) and open **`http://localhost:8000/index.html?regen`** in Chrome or Edge.
2. Choose **Write to folder** and select the project root. The studio loads each vehicle in turn, photographs it with a fixed camera and light rig (independent of the viewer's current environment), writes `thumbs/<name>.webp` and rewrites `js/thumbs.js`.
   Other browsers can use **Download**, which saves a self-contained `thumbs.js` to replace `js/thumbs.js`.
3. Review the diff, then commit `thumbs/` and `js/thumbs.js`.

File names follow `thumbStem()` in `js/app.js` (lower-case, non-alphanumerics become `_`). Any vehicle missing from `js/thumbs.js` is photographed the first time it is opened and remembered in `localStorage`, so new vehicles work before you regenerate.

## Adding a vehicle

1. **Model** — put the `.glb` in the project root. Do not rename existing files.
2. **Manifest** — add one entry to `window.VEHICLES` in `js/models.js`, under the right category comment:
   ```js
   { file: '2025_example_model.glb', make: 'Example', name: 'Model', year: 2025, cls: 'sports' },
   ```
   `cls` is one of the ids in `VEHICLE_CLASSES`. Optional fields: `flip: true` (nose points the wrong way), `rot` (extra yaw in degrees), `len` (length in metres used for scaling, when the class default is wrong), `paint` (exact material names for the body paint, or `[]` for no paint option). Category counts, search, sorting and the hero update automatically.
3. **Specifications** — add a record to `js/specs.js` keyed by the exact file name, following the rules in that file's header:
   - Only manufacturer-published figures (or the series regulations for race cars). **Leave out anything that is not published** — the viewer then shows "Not officially published". Never estimate.
   - Keep `power_hp`, `power_ps` and `power_kw` separate, exactly as published. Use the `_q` qualifiers (`'<'`, `'>'`, `'≥'`, `'≤'`, `'≈'`) for "under", "over", "at least", "up to", "about".
   - Film cars, tuner builds and concept or race cars are not given road-car numbers: set `basis` (`'base-model'`, `'race'`, `'claimed'`, `'concept'`, `'unidentified'`, `'fictional'`) and explain in `note`.
   - `wiki` is the English Wikipedia article title used for the reference link.
4. **Check** — open `index.html?speccheck`. It lists every vehicle with missing key fields, orphan spec keys and vehicles without a record.
5. **Thumbnail** — run `?regen` (above), or just open the vehicle once.

## About the specifications

The records in `js/specs.js` were compiled from manufacturer-published figures and cross-checked against Wikipedia. They have **not** been individually verified against manufacturer documents, so treat them as a well-sourced reference, not an authority. Where a figure is unpublished, disputed, a manufacturer claim, or belongs to a different car than the model shows (film cars, tuner kits, concepts), the record says so and the interface shows it.

Coverage is uneven by design, because nothing is invented. By record type: 89 official production figures, 25 race cars, 20 concepts, 19 based on the production car's factory figures (flagged `base-model`), 22 where the exact variant cannot be identified (only facts common to every variant are listed), 3 manufacturer claims and 7 fictional or movie cars. `?speccheck` reports 161 of the 185 vehicles as missing at least one of eight headline fields (power, torque, 0–100 km/h or 0–60 mph, top speed, weight, transmission, drivetrain, reference link); 61 have no published power figure. Those show "Not officially published".
