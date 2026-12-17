# Nameless — architecture and design

## Architecture

The first release is a React/Vite editor inside the initialized Webdev React/Express/tRPC/Drizzle starter. The editor keeps the source image in memory, works on a capped working canvas for fast interaction, stores the only mutable state as a grayscale mask, and composites output on demand. The full source image stays in memory for export. This makes the local path feel immediate and leaves a clear seam for later server inference.

The future service path is intentionally compatible with the functional brief: a thin gateway can accept `/v1/remove`, `/v1/refine`, and `/v1/batch`, while a worker can use rembg with an explicitly selected permissive model such as BiRefNet or U-2-Net. Account, credits, assets, and jobs belong in the existing server/database layer; durable storage and Redis are not enabled in this first slice.

## Design direction

### Chosen movement: editorial studio utility
A quiet, premium image-making tool that feels closer to a print studio workbench than a generic SaaS dashboard.

### Core principles

1. **Work first:** the upload and editor occupy the visual center; navigation stays lightweight.
2. **Visible state:** every change shows up in the canvas, with plain-language status and no hidden processing.
3. **Warm precision:** dark ink, warm paper, and one electric lime accent create focus without visual noise.
4. **Tactile controls:** brush, zoom, background, and export controls read like studio instruments.

### Color philosophy
The canvas uses near-black ink and paper-white surfaces for strong image contrast. A saturated lime is the signature action color: it signals “keep / improve / export” and makes the tool memorable. Coral appears only as a secondary editing cue for remove mode and warnings.

### Layout paradigm
A left-to-right workbench: slim top bar, a large image stage, and a narrow controls rail that becomes a bottom sheet on small screens. Marketing copy is compact and offset instead of centered in a generic hero block.

### Signature elements

- A small lime square mark paired with the lowercase wordmark.
- Checkerboard transparency treated as a purposeful material, not a generic placeholder.
- Rounded “instrument” controls with monospaced micro-labels and high-contrast selected states.

### Interaction philosophy
The app behaves like a forgiving studio instrument. Auto-removal is immediate, manual edits are reversible, and the export action is always close to the current canvas. Uploading is a single gesture, while advanced controls reveal themselves only after an image exists.

### Animation
Use short 160–220ms transitions for panel and selected-state changes. Avoid decorative motion. The first image processing state uses a subtle progress sweep, and comparison handles move only with user input.

### Typography system
Use the system sans stack for readable UI and a compact mono stack for labels, dimensions, and status. Headlines are tight, low-case, and slightly oversized. Body copy is short, dark gray, and high contrast.

### Brand essence
**Nameless turns messy images into clean assets before the rest of the workflow begins.** Personality: exact, calm, useful.

### Brand voice
Copy is direct and tactile. Example lines: “Cut the noise.” and “The background is optional.”

### Wordmark and logo
A lime square with a single offset black notch forms the mark. The wordmark stays lowercase to signal a tool rather than a corporate platform.

### Signature brand color
Electric lime `#D7F64A`.
