# The Developer's Garage

## Run and verify

From frontend, use Node 22 and run the following commands.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. In another terminal run `node garage-test.mjs` with Chrome installed. The script uses Playwright Core, writes temporary JPEGs, checks reduced motion and ordinary navigation and simulates unavailable WebGL. That final case intentionally produces a WebGL context error in Chrome. Use `npm run lint` and `npm run build` before deployment.

Run npm run dev from the sibling backend folder in a separate terminal. Development defaults to http://localhost:4000. Open /admin for the private dashboard and inbox. NEXT_PUBLIC_API_URL overrides the API origin. If the portfolio request fails, the garage uses bundled records for that visit. Production retains the previous API default in app/api-origin.ts. Confirm the deployed frontend origin is allowed by the backend. This frontend clone has the neighboring local repository as its Git origin.

Project previews load when the image files referenced by app/portfolio-data.ts are present under public/projects at build time. The source checkout did not include those GIFs. Draftal is listed in work history and represented using its existing job description. Services use the requested categories and descriptions based on that history.

## Scene

The Next.js page loads Three.js dynamically. app/garage/config.ts defines the seven camera stops, transition length and car menu. scene.ts handles rendering, motion, picking and hinges. room.ts builds the workshop, batches repeated meshes and paints signs and concrete textures at runtime. Use the top navigation or click stations. Drag the home view to orbit, scroll to zoom, and use Escape to return home. Graphics default to High. The garage requires WebGL and offers a retry if initialization fails. Audio starts muted.

## Editable car and export

Open assets/City.blend in Blender 4.3.2. The meshes are grouped by material under movable pivot objects. Keep their names and transforms when editing. Export the scene as glTF Binary with Y up to public/city.glb. The browser controls the animations using the pivots. To regenerate both files from scratch, run the command below from frontend. It overwrites manual edits to those two files, so save any separate edits first.

```sh
blender --background --python assets/city.py
```

The car mesh was authored for this project using the two supplied photographs. Both plates use jmendiola.com. Dimensions, interior surfaces and unseen mechanical details are estimates. The GLB uses shared PBR materials and geometry grouped by hinge and material. No external texture downloads or decoder are required.

The room geometry, generated textures, favicon and synthesized hum are original to this implementation. Three.js and its RoomEnvironment, GLTFLoader and RoundedBoxGeometry addons are MIT licensed. Icons come from the portfolio's existing Lucide package under the ISC and MIT licenses. No third-party vehicle meshes, games, recorded sounds or photographs are bundled. Honda and Mugen names and associated marks belong to their respective owners.
