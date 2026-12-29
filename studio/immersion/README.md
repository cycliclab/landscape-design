# Red Hill 3D walk

Run `npm ci` and `npm run build:deploy` from studio with Node and Python 3 installed. Open `release/zh/red-hill.html` directly or serve `deploy/` over HTTP. The English page is at the site root. WebGL 2 is required. For a smoke test install Python Playwright and its Chromium browser, then run `python immersion/test.py`. Set CHROMIUM to override the browser path.

The landing page and gallery link to the scene in a new tab for Red Hill only. The existing photograph tour remains separate. The offline pages include all five models and the backdrop. The HTTP version loads them separately for caching. The build creates intermediate .http files in release for publish.py.

The pool, pavilion, paths, lights and woods are authored approximations of the concept. The five locally optimized TRELLIS models in assets/gardens/red-hill/models supply the lounge, planter, path light, rock and grass. Dimensions and camera positions are illustrative. Do not take construction measurements from the model.

Use 1–5 to change viewpoints. Drag to turn, scroll to zoom, and use WASD, keyboard arrows or the on-screen pad to walk. Reset restores the selected view. Reduced motion freezes ambient animation.

V14 generates the limestone and eucalyptus textures locally. The pool shader uses world-space ripples and view-dependent reflectance. When updating Three.js, check the Reflector shader substitutions in detail.js and inspect day and dusk from the pool. The planar reflection updates on camera and light changes. Ambient animation uses the cached reflection.

V15 adds a glazed pavilion, a separate cached planar reflection, and tap-to-walk. Click or tap clear ground to walk. The route follows a visibility graph around the pool. A new tap, drag, keyboard motion, reset, preset change or loss of focus cancels the route. Reduced motion jumps directly to the validated endpoint. Run `node immersion/path.test.js` to check collision exclusions and detours. Keep the waypoints and exclusion zones in path.js aligned with changes to the geometry. The glazing only reflects the exterior from the garden side.

V16 opens the bay between z=0 and z=2. Select Pavilion (3) and walk forward through the opening, or use Dining (5) for the view from inside. The indoor passage alongside the table connects both ends. Keep the planter positions shared between path.js and garden.js. The additional indoor light sources, foliage and woven surfaces are local to the walk.
