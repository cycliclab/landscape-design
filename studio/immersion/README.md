# Red Hill 3D walk

Run `npm ci` and `npm run build:deploy` from studio with Node and Python 3 installed. Open `release/zh/red-hill.html` directly or serve `deploy/` over HTTP. The English page is at the site root. WebGL 2 is required. For a smoke test install Python Playwright and its Chromium browser, then run `python immersion/test.py`. Set CHROMIUM to override the browser path.

The landing page and gallery link to the scene in a new tab for Red Hill only. The existing photograph tour remains separate. The offline pages include all five models and the backdrop. The HTTP version loads them separately for caching. The build creates intermediate .http files in release for publish.py.

The pool, pavilion, paths, lights and woods are authored approximations of the concept. The five locally optimized TRELLIS models in assets/gardens/red-hill/models supply the lounge, planter, path light, rock and grass. Dimensions and camera positions are illustrative. Do not take construction measurements from the model.

Use 1–7 to change viewpoints. Drag to turn, scroll to zoom, and use WASD, keyboard arrows or the on-screen pad to walk. Reset restores the selected view. Reduced motion freezes ambient animation.

V14 generates the limestone and eucalyptus textures locally. The pool shader uses world-space ripples and view-dependent reflectance. When updating Three.js, check the Reflector shader substitutions in detail.js and inspect day and dusk from the pool. The planar reflection updates on camera and light changes. Ambient animation uses the cached reflection.

V15 adds a glazed pavilion, a separate cached planar reflection, and tap-to-walk. Click or tap clear ground to walk. The route follows a visibility graph around the pool. A new tap, drag, keyboard motion, reset, preset change or loss of focus cancels the route. Reduced motion jumps directly to the validated endpoint. Run `node immersion/path.test.js` to check collision exclusions and detours. Keep the waypoints and exclusion zones in path.js aligned with changes to the geometry. The glazing only reflects the exterior from the garden side.

V16 opens the bay between z=0 and z=2. Select Pavilion (3) and walk forward through the opening, or use Dining (5) for the view from inside. The indoor passage alongside the table connects both ends. Keep the planter positions shared between path.js and garden.js. The additional indoor light sources, foliage and woven surfaces are local to the walk.

## V18 shared courtyard

Both showroom.html and red-hill.html use the same Three.js scene. The former opens with a fitted perspective overview. The latter starts on the pool path. Changing modes does not reload assets. The showroom accepts the existing poolside, hearth and pavilion view links. The previous study is archived at showroom-legacy.html without an entry in the viewer. Those older studies do not edit the shared courtyard.

Run npm run verify:release from studio with Python Playwright and Chromium installed. CHROMIUM may point to an installed browser. Set CAPTURES to an existing temporary directory to inspect the showroom test views. Build output is staged under deploy before publishing to gh-pages.

V18 uses a 20 by 24 metre conceptual base. The pool and building still use the walk's V17 geometry. The plan view is near-vertical perspective. Final dimensions, planting, orthographic inspection, design editing, engineering layers and a unified editable Blender source are later milestones. Do not use this study for construction.

## V19 pool and pavilion

In model mode toggle the roof to inspect the rooms. Walk mode restores the roof. Keys 6 and 7 visit the kitchen and lounge. The pool spans 4.5 × 10 scene metres. Run `node immersion/path.test.js` and `python immersion/test_showroom.py` after changing boundaries.

From studio, after building, run `python immersion/capture.py /tmp/layout.json` followed by `blender -b --python-exit-code 1 -P immersion/architecture_blender.py -- /tmp/layout.json /tmp/Red-Hill-V21.blend`. This editable architectural study uses component transforms from the web scene and local GLBs. Materials are simplified and browser shaders are excluded.

## V20 planting

Three gum trees have 24 instanced branch clusters. Nine planted areas mix Westringia, Correa, Dianella, Anigozanthos, Lomandra and grouped boulders. The two geometry levels switch at 24 and 28 metres from the site origin. Ambient movement follows reduced-motion preferences. Run `node immersion/botany.test.mjs` to check instance data, the entrance and both detail levels.

The capture includes high-detail geometry, transforms and vertex colours. To export the static study from Blender use glTF Binary with Apply Modifiers enabled. The WebGL pool, lighting, wind and reflections remain viewer effects.

## V21 material workflow

The viewer generates nine 512 px texture sets locally in finishes.js. Only base colour uses sRGB. The normal map follows the OpenGL convention. The linear ORM channels hold micro-occlusion, roughness and metallic respectively. Occlusion approximates surface cavities. Whole-scene baked lighting is separate. Metric UVs repeat along the two face axes with U along the longer dimension. The sandstone path has sampled height relief on the upper face. UVs intentionally overlap for tileable materials and are not a lightmap unwrap.

Capture writes a sibling layout.maps directory of PNGs next to layout.json. Keep both until Blender packs the maps. Blender 4.3 uses the RGBA Mix node to preserve per-material baseColorFactor during GLB export. Run `python immersion/check_materials.py /tmp/Red-Hill-V21.glb` after export. The six plant/grass meshes use vertex colours. Glass and water are simplified transparent proxies in static files.

## V22 environment

Open Environment in either viewer to set the design clock, weather, seasonal tint, wind or background. Save transparent PNG exports the current canvas without the interface. The clock is illustrative. It does not model measured sun positions or weather. Season colours grade the foliage. After rain uses lower roughness and small reflective films. The 256 × 128 procedural HDR probes illuminate PBR surfaces without drawing a sky. Pool and glass retain their separate planar reflections. The footprint light map bakes short-range horizon occlusion and path-light spill into the paving and floorboards at startup. This does not implement a full-scene light bake or screen-space global illumination.

Run the V21 capture and Blender build above first, then from studio run

```sh
node immersion/lighting.mjs /tmp/sky.json
blender -b /tmp/Red-Hill-V21.blend --python-exit-code 1 -P immersion/lighting_blender.py -- /tmp/sky.json /tmp/Red-Hill-V22.blend
blender -b /tmp/Red-Hill-V22.blend --python-exit-code 1 -P immersion/export_lights.py -- /tmp/Red-Hill-V22.glb
python immersion/check_materials.py /tmp/Red-Hill-V22.glb
python immersion/test_climate.py
```

Blender uses one frame per minute and samples keys every 15 minutes. Morning, noon, dusk and night have timeline markers. The GLB saves fixed dusk lights using the Blender compatibility intensity setting. Its appearance depends on the viewer's environment and exposure. Interactive weather, wind, the reflection shaders and transparent screenshots run in the web viewer.

## V23 camera and inspection

Use the projection button to switch to its labelled mode. The five exposed faces of the orientation cube follow the camera. Wheel zoom follows the pointer. Use two fingers to pan and zoom, or drag with the secondary mouse button to pan. A tap picks a part. Double-tap a part to focus or empty space to fit the whole model. F focuses, H hides, Escape cancels the current move and clears the selection. Restore returns all hidden selections. The separate roof toggle controls the whole roof. Entering walk mode restores inspection visibility. Keys 1–7 jump into the corresponding walk views.

Orthographic views use a simplified water and glass treatment to avoid perspective reflection distortion. Hidden parts do not alter the baked contact map, architectural source or walking boundaries. Picking follows original geometry ranges and instance indices. A plant cluster or individual panel may be a separate pick. Use the perspective viewer for material review.

Run `node immersion/inspect.test.mjs` and `python immersion/test_inspect.py` after building to test scale, interruption, view selection, restore, mobile input and transparent export.

## V24 design editor

Open Design in the model viewer. Select an architectural part, choose its finish and colour, then apply. Edit indoor furniture in top view with the roof hidden. The chair, sofa and coffee table controls nudge the complete item by 5 cm on the model axes. Offsets are intentionally bounded. The coffee table and sofa update the walk exclusions. Chairs stay in the dining zone. Existing contact shading remains baked at the original positions.

For planting, select a species then choose Plant and tap open lawn. Existing low plants can be replaced or removed. Tree canopies and structural planting are fixed. Up to 80 new plants and 60 undo steps are supported. Ctrl or Cmd with Z undoes an edit. Add Shift to redo. Original comparison is read-only. Load a saved alternative then undo to return to the previous version.

Save writes a selected A or B slot in this browser. A fresh visit starts with the original design. Load the appropriate slot to resume. Export and import use JSON overrides for this model revision. The file contains no executable assets, cameras or environment presets. Use JSON for transfer between browsers or offline files. The source model stays unchanged. Keep panel ordering and instance indices stable within this schema. Change the schema or migrate IDs before reordering geometry.

Run `node immersion/design.test.mjs` and `python immersion/test_design.py` after the normal build.

## V25 engineering view

Open Layers in the overview. Toggle any combination of the nine layers or use Solo. Below grade sets a horizontal cut near −0.19 m and shows foundations, pool, drainage and electrical services. Use X, Y or Z to section the visible model in world coordinates. Flip changes the retained side. Explode moves entire layers vertically before clipping. Select a piece to inspect its original dimensions, focus or hide it. Restore all clears isolation, cuts and offsets in this view. Collapse keeps the view active. Close returns to the textured model.

The engineering renderer uses simplified coloured solids for the numbered panels. It samples current V24 finishes, offsets and active planting instances on entry. It leaves the collision model and design history untouched. Panel sections are capped. Irregular meshes use surface clipping. Tableware, effects and incidental props are omitted. Vegetation dimensions represent world-axis bounds at the sampled detail level. Trunks and grass are grouped.

Full CSV always includes all scheduled rows regardless of filters or camera. Coordinates are unexpanded centres in metres with Y up. Top area sums the individual paving and flooring faces, including any overlap in plan. Water area comes from the pool opening. Pipe lengths follow centre lines. Glass and water are proxies. Supplemental footings, equipment and service routes are schematic. These are concept quantities only, unsuitable for construction, procurement or cost estimates.

Run `python immersion/test_engineering.py` after building to check sections, selection, quantities, V24 imports, mobile controls and exit to walk mode.

## V26 delivery

In Environment choose Auto, Eco, Standard, High or Ultra. Auto selects Eco below 650 CSS pixels, with data saving, or when the browser reports 4 GB of memory or less. Otherwise it uses Standard capped at native density. Manual settings can supersample. Ultra is never selected automatically. The same scene and PBR maps are used at every level. Pixel limits apply to the drawing buffer.

| Level | Pixel limit | Max pixel ratio | Shadow side | Pool reflection | Idle interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Eco | 720,000 | 1 | 1024 | 384 × 256 | 125 ms |
| Standard | 1,900,000 | 1.4 | 2048 | 768 × 512 | 80 ms |
| High | 3,200,000 | 1.75 | 2048 | 1152 × 768 | 50 ms |
| Ultra | 6,000,000 | 2 | 4096 | 1536 × 1024 | 40 ms |

Camera changes bypass the idle interval. Hidden documents skip drawing. Still, reduced motion and engineering mode omit ambient redraws when nothing changes. Browser performance depends on device and scene. The HTTP viewer script carries a content revision to refresh cached deployments. The standalone document includes its own assets.

Build the model with the capture, architecture, lighting and export commands above. Blender custom properties and exported GLB node extras contain red_hill_id and one-based red_hill_layer. Match panel-1 through panel-1071 to the default engineering schedule. Multiple bark meshes belong to Tree-0. In Blender enable the monitor icon on “Concept only - foundations and services” to inspect the 33 schematic additions. They are excluded from the presentation GLB. The static files capture the default layout. Web-only controls, ambient effects and user edits stay in the viewer. For a customised layout keep the design JSON alongside the HTML.

After building run `node immersion/quality.test.mjs` and `CAPTURES=/tmp/red-hill python immersion/test_delivery.py` to exercise all levels and save the 18 views. The screenshot test uses reduced motion. It does not benchmark a physical GPU.

## V27 reference alignment

The opening walk view follows the left pool edge toward the fire bowl, with the pavilion on the right as in assets/gardens/red-hill/red-hill.webp. This is a visual alignment to the concept image. No measured camera intrinsics or survey coordinates are available.

The original 130 paving IDs follow the same iteration order. The new layout trims the sandstone at the pool coping, planting bed, drainage channel and pavilion step. This changes the default sum of paved and boarded top faces from 211.99 to 163.39 square metres. The pool opening stays at 45 square metres. Re-export earlier schedules after loading saved designs.

Run `node immersion/terrace.test.mjs` to check clearances, seating-side routes and the storage doorway. Use `PREVIEW=/tmp/pool.jpg python immersion/test.py` after a release build for the opening dusk view.

## V28 pavilion details

The original 1,071 panel IDs retain their sequence. joinery.js appends 223 pieces for the glazed facade, sliding door hardware, post and eave junctions, kitchen and furniture. The previous single stone worktop ID now identifies the back strip around the sink. Existing finish overrides apply to their original IDs only. The new worktop strips can be selected separately. Chair stretchers and the sofa plinth follow their parent furniture offsets. Door hardware is static.

The visible web mesh uses rounded edges within the measured outer bounds. Soft upholstery has a wider radius than metal or timber. The engineering view still uses rectangular envelopes. CSV columns 15 and 16 give component group and nominal web edge radius in mm. A blank radius indicates no specified web roundover. Blender captures the base quads and applies editable bevels, with a small fallback bevel on other thick parts. The GLB includes evaluated geometry.

Run `node immersion/joinery.test.mjs` for passage, sink, moving subassemblies and edge checks. Run `python immersion/test_engineering.py` after building and `python immersion/check_materials.py model.glb --delivery` after Blender export. The default CSV includes 1,575 rows, of which 1,294 are numbered panels. All dimensions are illustrative.

## V29 native planting

The three eucalypts have independent centre lines and branch angles. Each of the 24 crown origins is the end of a tapered twig. The trunk, branch and buttress meshes share a bark texture with vertical repeat. They retain the Tree-0 grouping in the schedule. The nine planting islands retain their centres and per-species instance order. Rotations, individual leaf folds, flower tips and grass colours vary deterministically. Wind uses a common position-based sway with a smaller free-tip ripple. Static exports use the detailed, still shapes.

The five instanced botanical batches total 322,984 near and 83,884 distant triangles at default counts. These counts exclude the woody skeleton, merged ground grass and imported assets. The orthographic viewer uses vertical span to approximate perspective distance at 31 degrees. Run `node immersion/botany.test.mjs` to check both levels, deterministic branching and the site bounds. Plant sizes in CSV reflect the detail level on entry to engineering mode. The GLB stores 57 bark meshes as separate parts under one shared schedule ID.

## V30 close-up finishes

Sandstone, oak, linen and brushed metal use 1024 × 1024 base colour, tangent normal and packed ORM maps. Other sets remain at 512. At startup the browser selects 512 for every set below 650 CSS pixels, with data saving enabled or on devices reporting at most 4 GB. Resizing or changing frame quality does not rebake the maps. The export uses full size. Maps are generated locally only in the 3D viewer. Full resolution adds about 48 MiB of GPU texture storage including mipmaps assuming uncompressed RGBA8, excluding temporary CPU buffers.

Repeat lengths are unchanged, including when swapping finishes. Surface relief and occlusion are procedural approximations. Brushed metal uses directional texture detail with isotropic specular response. The only displaced surface is still the sandstone paving.

Run node immersion/finishes.test.mjs for both budgets and python immersion/check_materials.py model.glb --delivery --v30 to check embedded texture dimensions, UVs and panel metadata.

## V31 light and shade

Floor horizon visibility uses a 384 × 384 height field, or 192 × 192 for narrow screens and devices reporting at most 4 GB. A local warm tint approximates diffuse return in sheltered areas. Movable furniture is excluded from the static field. Its soft contact patches follow the absolute plan offsets in one merged draw call. Only exposed terrace slabs receive wet darkening. Replacement finishes retain floor lighting or submerged tile shading.

The exterior glass uses a grazing-angle blend and a narrow perimeter tint. The pool uses the existing reflection pass. An analytic caustic pattern modulates direct diffuse lighting on the submerged shell, steps and shelf. It follows sun direction, cloud cover and the water clock. The surface still approximates transmission. These viewer effects do not change static geometry, baked PBR textures or the schedule. Keep the V30 Blender and GLB files for static presentation.

Run node immersion/lighting.test.mjs for the shader hooks, horizon falloff and reversible patch offsets. Run python immersion/test_climate.py after building to exercise weather and export.
