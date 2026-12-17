# Nameless — requirements

## Product intent
Nameless is a performance-first background-removal workspace. The first build should make the core loop useful without requiring an account: add an image, generate a transparent cut-out, compare before/after, refine the mask, choose a background, and export.

## Current build requirements

- Accept image files through drag-and-drop, file picker, paste, and an image URL field.
- Produce a local preview cut-out with a transparency checkerboard and a before/after comparison slider.
- Provide manual erase and restore brush tools with adjustable size and hardness.
- Provide undo/redo for mask edits, zoom, pan, and a clean reset-to-auto action.
- Offer transparent, solid-color, blurred-original, and replacement-image backgrounds.
- Export a PNG composition from the retained source image and the current mask.
- Keep the interface responsive and avoid uploading the image for the local preview path.
- Leave clear seams for future server inference, accounts, API keys, credit metering, asset storage, and asynchronous jobs.

## Deferred requirements

The current slice does not yet ship production model inference, smart-brush SAM prompting, API compatibility routes, batch jobs, billing, or account history. Those should be added behind the existing editor seams rather than replacing the interaction model.

## Product constraints

- Do not use Bria RMBG weights in production without a commercial agreement.
- Do not embed AGPL background-removal packages in a closed commercial product.
- Prefer permissive-license frameworks and models, with a recorded license review for each reused dependency.
