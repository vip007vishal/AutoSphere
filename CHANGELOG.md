# Changelog

All notable changes in the AUTOSPHERE upgrade (branch `autosphere-v2`, starting from `e5aa961`). Each phase is one commit.

## Compatibility

- No asset, `.glb` or vehicle file reference was renamed; the manifest is not duplicated.
- The `showroom.` localStorage prefix is unchanged, so existing favourites, recents, theme and environment survive. The saved environment ids `studio`, `dark` and `showroom` still map to the same rooms; an unknown saved id falls back to Graphite Studio.
- Still plain HTML, CSS and JavaScript on the bundled `lib/three.bundle.js`. No new runtime dependency, no CDN, no network access.
- Rendering is still on demand; nothing animates in a permanent loop.

## Phase 9 — More camera control, four figures on every car

- **Camera angles:** three new presets (7 Rear 3/4, 8 Low, 9 High), so keys `1`–`9` select nine angles. The angle bar shows the key on each button on wide screens and scrolls (with an edge fade) on phones.
- **Orbit:** `[` / `]` swing the camera 90° left / right and `0` swings it 180° to the other side, keeping distance and height. Also available as buttons in the angle bar and in the Studio tab. With reduced motion the move is instant.
- **Lens:** a field-of-view slider (20°–60°, default 32°) that dollies the camera so the car keeps its size in frame; presets re-frame correctly. **Auto-rotate speed** slider. Both are saved (`showroom.fov`, `showroom.spin`).
- **Published figures only:** the viewer header shows Power, Torque, 0–100 km/h (0–60 mph when that is what was published) and Top speed in a fixed order, but only those the vehicle actually has. Unpublished figures are left out (no dashes or "not published" placeholders); a vehicle with none shows no figure strip at all, and the Model tab's performance overview likewise shows only tiles with a value. Records that are not factory figures show a basis caption.
- No figures were added or estimated. 33 of the 178 real vehicles have all four published figures, 84 have some and 61 have none (mostly race cars, concepts and unidentified variants).

- **1k thumbnails:** all 185 thumbnails are re-rendered at 1024×640 (was 640×400) with WebP quality 0.9, so cards, the hero and retina screens stay sharp. Same framing, padding and file names; the set grows from about 5.6 MB to about 12.9 MB. The thumbnail studio and the runtime capture use the same size.

## Phase 8 — QA, fixes, documentation

- **Fixed:** the Studio and Model panels could scroll sideways on narrow screens (360 px and, slightly, 768 px). The environment header's arrows and the "Reset" link were clipped. The panel's grid column now shrinks to the panel and headers wrap instead of overflowing.
- **Added:** graceful fallback when WebGL is unavailable. The catalogue, search, sort and specifications keep working, opening a vehicle stays on the catalogue with an explanatory message, and nothing throws. Previously the page failed to initialise.
- **Added:** `README.md` (running, layout, shortcuts, regenerating thumbnails, adding a vehicle, how the specifications were compiled) and this changelog.
- **Verified:** 185 vehicles, 12 category counts, 185 specification records (0 orphans, 0 problems); light and dark themes at 360, 768, 1280 and 1920 px; keyboard and ARIA behaviour of the collection index, sort menu and filmstrip; reduced-motion; load-failure handling; 13 environments with stable GPU memory; zero console errors.

## Phase 7 — Hero, search, framing, switching

- Featured hero shows up to three published figures (power, 0–100 km/h or 0–60 mph, top speed) under the same honesty rules as the Model tab.
- Search ignores accents (`citroen` finds Citroën), understands category words (`bike`, `suv`, `race`, `jdm`…), and matches variant, engine, powertrain, fuel, cylinders, drivetrain and file name (`v12`, `hybrid`, `awd`).
- Vehicles that are tall for their length (motorcycles, quads) get proportionally more camera room. Cars and trucks keep their framing.
- Switching vehicles eases in with a short dolly to the 3/4 view (skipped with reduced motion).

## Phase 6 — Thirteen environments

- Studio: White Cyclorama, Graphite Studio, Showroom, Black Mirror, Architectural Gallery, Industrial Hangar, Neon Tunnel. Location: Motorsport Paddock, Night Circuit, Sunset Coastal Road, Alpine Mountain Pass, Desert Highway, Rainy City Night.
- Each matches lighting, backdrop, image-based reflections, ground and fog. Generated at runtime from painted HDR sky data and light-weight props.
- Three environments are kept in GPU memory (LRU); the showroom room stays pinned for thumbnails.
- Floor reflections of the car on glossy floors (toggle, saved as `showroom.reflect`).
- Light direction slider rotates the light rig, environment map, backdrop and props together (`showroom.lightRot`).
- Environment picker is a filmstrip of rendered previews with radio semantics and arrow keys; `E` / `Shift`+`E` cycle environments.
- Thumbnails are unaffected by environment or light direction.

## Phase 5 — Sorting

- The native select becomes a grouped listbox: Collection order; Identity (newest/oldest, make A–Z/Z–A, model A–Z/Z–A); Performance (highest/lowest power, torque, top speed, 0–100 km/h, lowest weight, largest displacement).
- Vehicles without the sorted figure are never treated as zero. They are listed last under "No published figure"; design studies always count as missing.
- Deterministic, locale-aware tie-breakers. Keyboard accessible. "Reset sorting" entry. Saved as `showroom.sort`. Card spec lines lead with the sorted metric.
- Data fix: Venom F5 torque is 1,193 lb-ft (1,617 was the N·m value).

## Phase 4 — Editorial collection index

- Category chips become a text-led "Browse collection" index with live mono counts and a thin animated rule under the active category; no image cards.
- Accessible tablist with roving tabindex and arrow/Home/End keys.
- On phones, a horizontally scrolling row plus a **Directory** button that expands every category and count as a list; the sidebar has the same directory at every width.

## Phase 3 — Real vehicle specifications

- `js/specs.js`: a record for every model, keyed by exact `.glb` file name, with `basis` (official, base-model, race, claimed, concept, unidentified, fictional). Unpublished values are omitted and shown as "Not officially published"; "Not applicable" appears only where a field cannot apply.
- Redesigned Model tab: identity, performance overview, powertrain, transmission and chassis, notes and reference link. 3D asset statistics are in a separate secondary group. Flip 180° and Reset view are kept.
- Metric / Imperial toggle (`U`, saved as `showroom.units`). Converted values are marked `≈`; 0–100 km/h and 0–60 mph are never converted into each other.
- Specification strip in the viewer HUD and on catalogue cards.
- `?speccheck` developer overlay.

## Phase 2 — Card image framing

- Thumbnail capture rewritten: fixed 3/4 camera, transparent background, framing from projected vertices refined by rendered alpha, explicit padding (8 % sides, 12 % top, 14 % bottom).
- All 185 thumbnails re-rendered as 640×400 transparent WebP in `thumbs/`; `js/thumbs.js` keeps `window.THUMBS` but now maps to files (2.4 MB → 16 KB). Lazy loading preserved.
- New thumbnail studio at `index.html?regen`.
- Cards, sidebar, hero and loader use `object-fit: contain` on a theme-aware stage. Old runtime JPEG thumbnails in localStorage are discarded (key `thumbs2`).

## Phase 1 — Rebrand

- MOTORATLAS → AUTOSPHERE: new orbit-ring mark and favicon, AUTO/SPHERE wordmark, title, meta description, tagline, document titles, accessible labels and console tags.
