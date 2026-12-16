# Importing the Earth example

The website consumes the checked-in distribution under `static/harp/`. A clean website install, build, test run or deployment needs only this repository. Gatsby owns browser capability checks, page layout, motion preferences, accessibility and iframe lifecycle.

## Updating the example

Build and verify the example in the [renderer repository](https://github.com/nicholasmullikin/xyz-threejs/tree/earth-simulator). Its local checkout is `~/src/photoreal-map`. Follow `docs/earth-renderer.md` there. Publish its source revision before releasing the website.

From the site root run

```sh
pnpm sync:harp
pnpm build
pnpm typecheck:maps
pnpm test:maps
```

`pnpm sync:harp` reads `../photoreal-map/dist/earth` by default. Pass another directory as an argument or set `HARP_SRC` to import a prebuilt artifact from anywhere. The import verifies checksums, required assets and script references before replacing the installed example. It retains the last release's hashed scripts for open pages. Commit the entire `static/harp/` tree together. The [manifest](../static/harp/earth-build.json) records the source revision and asset hashes. Gatsby verifies it on every production build.

The viewer options come from the example's typed `resources/earth/embed.js` entry point. The site supplies the mount path, public tokens and selected URL. Vercel rewrites keep previous imagery and dataset links working.

## Website checks

Serve the built `public/` directory on port 8011 and run `pnpm test:maps:smoke`. Set `EARTH_PREVIEW_URL` to use another origin. Run `pnpm test:maps:browser` for graphics fallbacks and `EARTH_BACKGROUND_URL=http://127.0.0.1:8011 pnpm test:earth-background` for the blog background. Renderer tests and NASA comparisons live with the example.

The splat picker runs only under `pnpm develop`. Run `EARTH_PREVIEW_URL=http://127.0.0.1:8000 node scripts/check-splat-crop.cjs` against it. Reload the tab after changing the source file to start a new editing session.

For a staged build, run `node scripts/serve-earth-preview.cjs /path/to/assets` and point `EARTH_PREVIEW_URL` to `http://127.0.0.1:8012`. It serves those renderer assets and proxies the rest of the site to the existing preview. Test scenarios run sequentially to avoid competing for network and GPU resources.

## Current hosted preview

The private full-window preview runs at [the Tailscale Earth page](https://fedora.tailb4d960.ts.net:8447/blog/earth/). The user service `earth-blog-preview-8014.service` runs the Gatsby backend on port 8014. `node scripts/import-earth.cjs /path/to/verified/build` updates both the site assets and its generated preview mirror. The development server serves the renderer’s JavaScript, WebAssembly, worker files and data directly under `/harp/`. Run `node scripts/check-earth-hosted-assets.cjs https://your-preview-host` after a rollout to verify every served manifest checksum, HTML script and worker references, JavaScript and WebAssembly MIME types, WebAssembly validation, and byte ranges for the WebAssembly decoder and both mapped-data archives. The check reads the currently served manifest and compares small archive ranges to this checkout; it downloads all listed renderer assets.

## Blog background

Gatsby's `EarthBackgroundRoot` owns a persistent iframe on eligible routes. The full-window Earth page and thumbnail generator skip this background. The iframe loads the same `rendering_globe-atmosphere.html` entry as the viewer with `backdrop=1`. Both use `@xyzmaps/harp-earth`. The example's `demo-backdrop.ts` handles parent messages, rotation, input and scheduling. The flight targets 15 frames per second. Once it lands the existing quality controller adjusts rotation between 3 and 6 frames per second and can lower the 1.1 million pixel budget under sustained load. Turning off rotation keeps the clouds moving at 3 frames per second. Explore restores the original pixel budget and targets 30 frames per second.

The renderer build emits `resources/earth/opening-preview.js` from the same atlas and projection as the iframe. Gatsby defers this small script until the preview canvas is in the document. The `EarthOpening` component carries the pixels, transform and elapsed flight time across Gatsby's root replacement. The full-window page and the backdrop both use it. Gatsby also preloads the route and static query JSON needed to mount the page. The post grid reserves space for images and requests later thumbnails near the viewport.

The 224 × 224 preview and live camera use `opening-pose.js` for the same projected size, tilt and easing. The iframe inherits the host's elapsed time. It slows the approach near the midpoint while waiting for WebGL, which finishes the flight. The preview uses the live camera's link validator. Reduced motion and valid camera links skip the animation. The blog checks the same device and motion preferences before and after hydration. Pausing also stops the iframe preview during a slow download. Explore enables toolbar zoom immediately and advertises drag gestures once navigation is ready.

The full viewer preloads the map engine alongside the orbital scripts. Shared camera links go straight to MapView and wait for terrain before reveal. The blog defers the map engine and terrain until Explore and caps the initial panorama at 2048 pixels when the shorter drawing-buffer dimension is below 700 pixels. The cap lifts on attachment.

Run `EARTH_PREVIEW_URL=http://127.0.0.1:8011 node scripts/check-earth-startup.cjs` against a built site. The check holds the iframe document, orbital entry and map chunks separately. It checks the flight handoff, zoom during loading, texture reuse and preservation of the WebGL context.

The Explore Earth button brings that iframe above the article. The parent pauses it during scrolling, while hidden or when another visible media element needs the viewport. Reduced motion, Save-Data, slow connections and devices reporting four or fewer cores or 4 GiB or less memory suppress automatic startup. The parent and iframe validate message origin and source.

`check-earth-interaction.cjs` checks native drag, continuous wheel input, touch
drag/pinch, keyboard and toolbar controls, focus restoration, scroll locking,
camera continuity and manual opt-in/disposal on static-default devices.

The persistent wrapper follows
[Gatsby's wrapPageElement lifecycle](https://www.gatsbyjs.com/docs/reference/config-files/gatsby-browser/#wrapPageElement).
Resource disposal and conservative buffer budgets follow
[MDN's WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices).
