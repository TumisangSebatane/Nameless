# Background-removal framework audit

**Audit date:** 22 December 2026

**Repository:** `TumisangSebatane/Nameless`

Nameless does not currently ship an ML background-removal framework or model. The active implementation is a custom browser-side Canvas heuristic in `client/src/pages/Home.tsx`. It samples edge pixels, estimates a background color, flood-fills connected pixels within a fixed color threshold, and feathers the edge. This is suitable for a private, fast demo with clean high-contrast backgrounds. It is not suitable as the production quality bar for hair, fur, transparent objects, shadows, reflections, low contrast, or complex scenes.

## Current implementation findings

The current implementation has no framework or model license exposure because it uses native browser APIs and project code. It keeps the image in the browser for the local path, which is a strong privacy and operating-cost property.

The algorithm is synchronous on the main browser thread. Pixel buffers, masks, history snapshots, and preview canvases can consume substantial memory at the 1,400-pixel working-side limit. A large image or repeated editing can block interaction on lower-end devices.

The current file checks accept any MIME type beginning with `image/`, which includes SVG. The implementation should either reject SVG or sanitize it before loading. Remote-image loading is performed by the browser with `fetch`; it depends on CORS and does not provide a server-side URL safety boundary. Object URLs created for source and replacement images are not consistently revoked after replacement or reset.

The current UI should describe this path as a clean-background cut-out fallback. It should not present the result as AI segmentation or production-grade background removal until a validated model path is shipped.

## Candidate comparison

| Candidate | License position | Deployment fit | Audit decision |
|---|---|---|---|
| `@imgly/background-removal` | The official repository is AGPL-3.0 and points commercial users to separate licensing. [1] | Browser or Node, but the copyleft terms conflict with the current closed commercial deployment unless a commercial license is obtained. | **Reject for the current product unless legal/commercial licensing is completed.** |
| `rembg` | The code is MIT, but rembg states that model weights have independent licenses. Its default `bria-rmbg` model requires a paid commercial agreement. [2] | Strong server-worker boundary, ONNX models, explicit model selection, and established image-processing flow. | **Preferred integration shell, but never use its default model for commercial production.** |
| BiRefNet | The official repository states that its released weights may be used commercially under MIT terms, while newer BiRefNet-V2 variants can add backbone-specific terms. [3] | Best quality candidate for a server worker; model size, CPU/GPU cost, and exact checkpoint must be measured. | **Preferred first model candidate. Pin the exact checkpoint and retain its license and checksum.** |
| U-2-Net / `u2netp` | The official repository is Apache-2.0, but the exact released checkpoint and any redistributed weight must be recorded separately. [4] | Smaller fallback option with older quality and likely weaker edges than BiRefNet on difficult subjects. | **Acceptable fallback after checkpoint and quality verification.** |
| Hugging Face Transformers.js | The runtime is Apache-2.0 and supports ONNX inference in browsers through WASM or WebGPU. Model licenses remain separate. [5] | Privacy-friendly browser inference, but model downloads, cache size, device variance, WebGPU support, and client bundle complexity are material. | **Good browser architecture option after selecting a separately compliant model.** |

## Recommended production direction

Keep the current heuristic as a deterministic fallback for clean backgrounds. Move high-quality removal behind a separate inference seam rather than replacing the editor interaction model.

The first production candidate should be a server worker using `rembg` as the adapter and an explicitly selected BiRefNet checkpoint. Do not rely on rembg's default model. Store the model outside the web process, pin its exact release or artifact digest, and record the model license in the SBOM and release record.

The worker should enforce input MIME allowlists, reject SVG unless sanitized, cap compressed and decoded image sizes, limit dimensions and pixel count, bound CPU/memory/time/concurrency, and remove metadata according to the product policy. Store source images and outputs in approved durable object storage rather than local container files.

The web process should enqueue or proxy bounded inference requests. It should not load a large model into the Express process. A GPU worker is likely needed for predictable throughput with high-resolution BiRefNet; CPU staging can be used for functional tests but should not establish the production latency target.

A browser Transformers.js path is a valid alternative when privacy and zero server inference cost matter more than consistent performance. Use a quantized model with an explicit model-card license, lazy-load it after the editor is ready, cache it deliberately, use WebGPU when available, and fall back to WASM or the deterministic heuristic when model loading fails.

## Required acceptance tests

Before enabling a model-backed path, build a fixed evaluation set covering clean products, hair and fur, low-contrast subjects, shadows, reflective objects, transparent objects, textured backgrounds, multiple subjects, and malformed or oversized files. Record edge quality, false removal, halo rate, latency, peak memory, output dimensions, and failure behavior for each candidate.

The release gate should require the exact model artifact, checksum, license notice, model-loading behavior, resource limits, privacy behavior, and rollback path. A framework license alone is not sufficient because model weights, backbones, datasets, and hosted model files can carry separate terms.

## Decision

Do not add `@imgly/background-removal` to Nameless under its AGPL terms. Do not deploy rembg with its default BRIA model. Use the current Canvas heuristic only as a clearly labeled fallback. For the next production implementation, prototype a separately licensed BiRefNet checkpoint behind a worker boundary and compare it with a quantized browser model only after the acceptance set and resource limits are in place.

## References

[1]: https://github.com/imgly/background-removal-js "IMG.LY background-removal-js repository and license"
[2]: https://github.com/danielgatis/rembg "rembg repository, model list, and model-license notes"
[3]: https://github.com/ZhengPeng7/BiRefNet "BiRefNet repository and commercial-use statement"
[4]: https://github.com/xuebinqin/U-2-Net "U-2-Net repository and Apache-2.0 license"
[5]: https://github.com/huggingface/transformers.js "Transformers.js repository, Apache-2.0 license, and browser inference documentation"
