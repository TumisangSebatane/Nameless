# Open-source reuse and license audit

The current UI uses the initialized React/Vite/Tailwind starter and its permissive open-source dependencies. The planned image-processing seams are documented here so commercial use does not accidentally inherit a restricted model or library.

## Reuse map

| Component | Repository | License / commercial note | Status |
|---|---|---|---|
| Browser UI runtime | React, Vite, Tailwind CSS, Lucide | Permissive open-source licenses | Used by starter / current build |
| Future server cut-out engine | https://github.com/danielgatis/rembg | MIT code; model weights have independent licenses | Planned; choose model explicitly |
| Future general segmentation model | https://github.com/ZhengPeng7/BiRefNet | MIT repository and released weights, per the repo's commercial-use note | Preferred candidate; review each checkpoint |
| Future fast fallback | U-2-Net / rembg `u2netp` path | Review the specific model license before shipping | Candidate only |
| Future browser inference runtime | https://github.com/huggingface/transformers.js | Apache-2.0 | Candidate fallback |
| Future canvas/editor primitive | https://github.com/konvajs/konva | MIT | Candidate if the editor outgrows native canvas |
| Future REST gateway | https://github.com/fastapi/fastapi | MIT | Planned service boundary; current app uses the supplied Express/tRPC server |

## Explicit exclusions

- Do not use `bria-rmbg` / RMBG weights for a commercial deployment without the required commercial agreement; `rembg` defaults to that model, so any future server integration must pass the model explicitly.
- Do not embed `@imgly/background-removal` in a closed commercial product because its package is AGPL-3.0.
- BiRefNet-V2 or `ben3` checkpoints may carry additional backbone or model terms; record the exact checkpoint and include its license in the shipped SBOM before production.

This is a product-level license audit, not legal advice. Before launch, pin exact versions, retain notices, and have counsel review the final model and dependency set.
