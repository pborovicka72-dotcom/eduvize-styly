# One output view, multiple data sources

Moudrost dne is the reference implementation for a publication and its live preview.

1. The native preview and the public page use the same semantic DOM, versioned CSS, and `EduvizeWisdomView` in `editorial-output.js`.
2. The preview adapter reads the selected profile's draft settings and approved catalog. The published adapter reads only a verified public snapshot through `output-runtime.js`. Neither adapter writes visible output elements, CSS properties, pagination, or timers.
3. Each adapter passes `{payload, presentation, metrics}` to `EduvizeWisdomView.mount`. The view chooses the active item, renders content and source metadata, applies shared geometry, and owns rotation and cleanup. The adapters may validate their transport data and report errors.
4. The preview is the visual reference. A published snapshot for the same profile, settings revision, mode and geometry must produce the same content and measured layout. Old public URLs keep using the current view with their saved snapshot, never another profile's draft.
5. Test Web, NSP, and Kiosk through the actual editor preview, direct published address, and `/o/{id}` at equal viewport sizes. Cover first paint, loaded state, missing data, timer rotation, and older publication IDs. HTTP success and shared file names alone do not prove parity.

For another application, provide its own component in the shared design system and keep its entry pages as data adapters. Do not copy its DOM formatting into `published.js` or an editor preview script.
