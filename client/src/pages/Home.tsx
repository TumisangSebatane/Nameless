import { useEffect, useMemo, useRef, useState, type ChangeEvent, type PointerEvent as ReactPointerEvent } from "react";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  CircleHelp,
  Eraser,
  ExternalLink,
  FileImage,
  ImagePlus,
  Layers3,
  Link2,
  Minus,
  MousePointer2,
  Move,
  Paintbrush,
  PanelRight,
  Plus,
  Redo2,
  RotateCcw,
  Sparkles,
  Undo2,
  Upload,
  WandSparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";

const MAX_WORKING_SIDE = 1400;
const MAX_HISTORY = 30;
type Tool = "erase" | "restore" | "pan";
type BackgroundMode = "transparent" | "color" | "blur" | "image";

const demoSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900"><rect width="1200" height="900" fill="#f08b70"/><rect x="40" y="40" width="1120" height="820" rx="34" fill="#f49e81"/><ellipse cx="607" cy="745" rx="270" ry="38" fill="#b95d58" opacity=".35"/><path d="M408 668 475 340c11-55 51-94 101-94h67c54 0 95 42 106 97l63 325c6 30-17 57-48 57H455c-32 0-53-28-47-57Z" fill="#171817"/><path d="M474 363c9-57 49-95 101-95h67c52 0 91 38 101 95l13 76H461l13-76Z" fill="#262b2b"/><path d="m514 668 44-207h102l47 207Z" fill="#d7f64a"/><path d="M424 733h366" stroke="#171817" stroke-width="20" stroke-linecap="round"/><circle cx="515" cy="751" r="13" fill="#171817"/><circle cx="701" cy="751" r="13" fill="#171817"/><path d="M554 182c14-38 40-55 78-55 42 0 71 19 84 55" fill="none" stroke="#171817" stroke-width="15" stroke-linecap="round"/></svg>`;
const demoUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(demoSvg)}`;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load that image."));
    image.src = source;
  });
}

function sampleBackground(rgba: Uint8ClampedArray, width: number, height: number) {
  const samples: number[][] = [];
  const points = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
    [Math.floor(width / 2), 0],
    [0, Math.floor(height / 2)],
    [width - 1, Math.floor(height / 2)],
    [Math.floor(width / 2), height - 1],
  ];
  for (const [x, y] of points) {
    const index = (y * width + x) * 4;
    samples.push([rgba[index], rgba[index + 1], rgba[index + 2]]);
  }
  return samples.reduce(
    (average, color) => average.map((value, index) => value + color[index] / samples.length),
    [0, 0, 0],
  );
}

function colorDistance(rgba: Uint8ClampedArray, index: number, background: number[]) {
  const r = rgba[index] - background[0];
  const g = rgba[index + 1] - background[1];
  const b = rgba[index + 2] - background[2];
  return Math.sqrt(r * r + g * g + b * b);
}

function createAutoMask(rgba: Uint8ClampedArray, width: number, height: number) {
  const mask = new Uint8ClampedArray(width * height).fill(255);
  const visited = new Uint8Array(width * height);
  const background = sampleBackground(rgba, width, height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;
  const threshold = 74;

  const enqueue = (x: number, y: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const position = y * width + x;
    if (visited[position]) return;
    visited[position] = 1;
    if (colorDistance(rgba, position * 4, background) <= threshold) queue[tail++] = position;
  };

  for (let x = 0; x < width; x += 2) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 0; y < height; y += 2) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (head < tail) {
    const position = queue[head++];
    mask[position] = 0;
    const x = position % width;
    const y = Math.floor(position / width);
    enqueue(x - 1, y);
    enqueue(x + 1, y);
    enqueue(x, y - 1);
    enqueue(x, y + 1);
  }

  // A small edge feather keeps the local fallback from producing a brittle halo.
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const position = y * width + x;
      if (mask[position] !== 255) continue;
      const index = position * 4;
      const distance = colorDistance(rgba, index, background);
      if (distance < threshold + 24) {
        const neighboringBackground = mask[position - 1] === 0 || mask[position + 1] === 0 || mask[position - width] === 0 || mask[position + width] === 0;
        if (neighboringBackground) mask[position] = clamp(Math.round(((distance - threshold) / 24) * 255), 12, 220);
      }
    }
  }
  return mask;
}

function makePreviewCanvas(image: HTMLImageElement) {
  const scale = Math.min(1, MAX_WORKING_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function applyMaskToCanvas(source: HTMLCanvasElement, mask: Uint8ClampedArray, background: BackgroundMode, color: string, backgroundImage: HTMLImageElement | null) {
  const output = document.createElement("canvas");
  output.width = source.width;
  output.height = source.height;
  const context = output.getContext("2d", { willReadFrequently: true })!;

  if (background === "color") {
    context.fillStyle = color;
    context.fillRect(0, 0, output.width, output.height);
  } else if (background === "blur") {
    context.save();
    context.filter = "blur(22px) saturate(1.1)";
    context.drawImage(source, -24, -24, output.width + 48, output.height + 48);
    context.restore();
    context.fillStyle = "rgba(20, 24, 22, .12)";
    context.fillRect(0, 0, output.width, output.height);
  } else if (background === "image" && backgroundImage) {
    const scale = Math.max(output.width / backgroundImage.naturalWidth, output.height / backgroundImage.naturalHeight);
    const width = backgroundImage.naturalWidth * scale;
    const height = backgroundImage.naturalHeight * scale;
    context.drawImage(backgroundImage, (output.width - width) / 2, (output.height - height) / 2, width, height);
  }

  const imageData = context.getImageData(0, 0, output.width, output.height);
  const foreground = document.createElement("canvas");
  foreground.width = output.width;
  foreground.height = output.height;
  const foregroundContext = foreground.getContext("2d", { willReadFrequently: true })!;
  foregroundContext.drawImage(source, 0, 0);
  const foregroundData = foregroundContext.getImageData(0, 0, output.width, output.height);
  for (let index = 0; index < mask.length; index++) {
    const pixel = index * 4;
    const alpha = mask[index];
    if (background === "transparent") {
      imageData.data[pixel] = foregroundData.data[pixel];
      imageData.data[pixel + 1] = foregroundData.data[pixel + 1];
      imageData.data[pixel + 2] = foregroundData.data[pixel + 2];
      imageData.data[pixel + 3] = Math.round((foregroundData.data[pixel + 3] * alpha) / 255);
    } else {
      const sourceAlpha = (foregroundData.data[pixel + 3] * alpha) / 255;
      const blend = sourceAlpha / 255;
      imageData.data[pixel] = Math.round(foregroundData.data[pixel] * blend + imageData.data[pixel] * (1 - blend));
      imageData.data[pixel + 1] = Math.round(foregroundData.data[pixel + 1] * blend + imageData.data[pixel + 1] * (1 - blend));
      imageData.data[pixel + 2] = Math.round(foregroundData.data[pixel + 2] * blend + imageData.data[pixel + 2] * (1 - blend));
      imageData.data[pixel + 3] = 255;
    }
  }
  context.putImageData(imageData, 0, 0);
  return output;
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Home() {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [processedUrl, setProcessedUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("untitled-image.png");
  const [fileSize, setFileSize] = useState<number | null>(null);
  const [compare, setCompare] = useState(50);
  const [tool, setTool] = useState<Tool>("erase");
  const [background, setBackground] = useState<BackgroundMode>("transparent");
  const [backgroundColor, setBackgroundColor] = useState("#F7F3EA");
  const [brushSize, setBrushSize] = useState(72);
  const [hardness, setHardness] = useState(72);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [showCompare, setShowCompare] = useState(true);
  const [maskVersion, setMaskVersion] = useState(0);
  const [uploadUrl, setUploadUrl] = useState("");
  const [backgroundImageUrl, setBackgroundImageUrl] = useState<string | null>(null);
  const [historyCount, setHistoryCount] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const imageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceImageRef = useRef<HTMLImageElement | null>(null);
  const backgroundImageRef = useRef<HTMLImageElement | null>(null);
  const maskRef = useRef<Uint8ClampedArray | null>(null);
  const undoRef = useRef<Uint8ClampedArray[]>([]);
  const redoRef = useRef<Uint8ClampedArray[]>([]);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const hasImage = Boolean(sourceUrl && processedUrl);
  const imageDimensions = useMemo(() => {
    const image = sourceImageRef.current;
    return image ? `${image.naturalWidth} × ${image.naturalHeight}` : "—";
  }, [sourceUrl, maskVersion]);

  const renderPreview = () => {
    const imageCanvas = imageCanvasRef.current;
    const mask = maskRef.current;
    if (!imageCanvas || !mask) return;
    const output = applyMaskToCanvas(imageCanvas, mask, background, backgroundColor, backgroundImageRef.current);
    setProcessedUrl(output.toDataURL("image/png"));
  };

  useEffect(() => {
    renderPreview();
    // Render after every intentional mask/background change; sourceCanvas and mask are refs by design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maskVersion, background, backgroundColor, backgroundImageUrl]);

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const item = Array.from(event.clipboardData?.items ?? []).find((entry) => entry.type.startsWith("image/"));
      if (item) {
        const file = item.getAsFile();
        if (file) void handleFile(file, "pasted-image.png");
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleFile(file: Blob, name = "untitled-image.png") {
    if (!file.type.startsWith("image/") && !(file instanceof File && file.name.match(/\.(png|jpe?g|webp|gif)$/i))) {
      toast.error("Choose an image file to get started.");
      return;
    }
    setIsProcessing(true);
    try {
      const url = URL.createObjectURL(file);
      const image = await loadImage(url);
      const workingCanvas = makePreviewCanvas(image);
      const context = workingCanvas.getContext("2d", { willReadFrequently: true })!;
      const pixels = context.getImageData(0, 0, workingCanvas.width, workingCanvas.height);
      const nextMask = createAutoMask(pixels.data, workingCanvas.width, workingCanvas.height);
      sourceImageRef.current = image;
      imageCanvasRef.current = workingCanvas;
      maskRef.current = nextMask;
      maskCanvasRef.current = null;
      undoRef.current = [];
      redoRef.current = [];
      setHistoryCount(0);
      setSourceUrl(url);
      setFileName(name);
      setFileSize(file.size);
      setCompare(50);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setMaskVersion((value) => value + 1);
      const preview = applyMaskToCanvas(workingCanvas, nextMask, background, backgroundColor, backgroundImageRef.current);
      setProcessedUrl(preview.toDataURL("image/png"));
      toast.success("Cut-out ready. Refine the edge if you need to.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not read that image.");
    } finally {
      setIsProcessing(false);
    }
  }

  async function useDemo() {
    const image = await loadImage(demoUrl);
    const response = await fetch(demoUrl);
    const blob = await response.blob();
    await handleFile(blob, "nameless-demo.svg");
    void image;
  }

  async function loadUrl() {
    if (!uploadUrl.trim()) return;
    setIsProcessing(true);
    try {
      const response = await fetch(uploadUrl.trim());
      if (!response.ok) throw new Error("That image URL could not be loaded.");
      const blob = await response.blob();
      await handleFile(blob, "url-image.png");
      setUploadUrl("");
    } catch {
      toast.error("That image URL is blocked or unavailable. Try a local upload instead.");
      setIsProcessing(false);
    }
  }

  async function handleBackgroundFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      backgroundImageRef.current = await loadImage(url);
      setBackgroundImageUrl(url);
      setBackground("image");
      toast.success("Replacement background added.");
    } catch {
      toast.error("Could not load that replacement background.");
    }
  }

  function maskCanvasFrom(mask: Uint8ClampedArray) {
    const imageCanvas = imageCanvasRef.current;
    if (!imageCanvas) return null;
    if (!maskCanvasRef.current) {
      maskCanvasRef.current = document.createElement("canvas");
      maskCanvasRef.current.width = imageCanvas.width;
      maskCanvasRef.current.height = imageCanvas.height;
    }
    const context = maskCanvasRef.current.getContext("2d", { willReadFrequently: true })!;
    const imageData = context.createImageData(imageCanvas.width, imageCanvas.height);
    for (let index = 0; index < mask.length; index++) {
      imageData.data[index * 4] = mask[index];
      imageData.data[index * 4 + 1] = mask[index];
      imageData.data[index * 4 + 2] = mask[index];
      imageData.data[index * 4 + 3] = 255;
    }
    context.putImageData(imageData, 0, 0);
    return context;
  }

  function pointFromEvent(event: ReactPointerEvent<HTMLDivElement>) {
    const stage = stageRef.current;
    const imageCanvas = imageCanvasRef.current;
    if (!stage || !imageCanvas) return null;
    const rect = stage.getBoundingClientRect();
    const stageWidth = rect.width / zoom;
    const stageHeight = rect.height / zoom;
    const x = ((event.clientX - rect.left - pan.x) / stageWidth) * imageCanvas.width;
    const y = ((event.clientY - rect.top - pan.y) / stageHeight) * imageCanvas.height;
    return { x: clamp(x, 0, imageCanvas.width), y: clamp(y, 0, imageCanvas.height) };
  }

  function stampAt(point: { x: number; y: number }) {
    const mask = maskRef.current;
    const imageCanvas = imageCanvasRef.current;
    if (!mask || !imageCanvas) return;
    const context = maskCanvasFrom(mask);
    if (!context) return;
    const radius = (brushSize / 2) * (imageCanvas.width / 700);
    const inner = radius * (hardness / 100);
    const gradient = context.createRadialGradient(point.x, point.y, Math.max(0, inner), point.x, point.y, radius);
    const paint = tool === "restore" ? "255,255,255" : "0,0,0";
    gradient.addColorStop(0, `rgba(${paint},1)`);
    gradient.addColorStop(1, `rgba(${paint},0)`);
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(point.x, point.y, radius, 0, Math.PI * 2);
    context.fill();
    const next = context.getImageData(0, 0, imageCanvas.width, imageCanvas.height).data;
    maskRef.current = new Uint8ClampedArray(mask.length);
    for (let index = 0; index < mask.length; index++) maskRef.current[index] = next[index * 4];
    setMaskVersion((value) => value + 1);
  }

  function beginPointer(event: ReactPointerEvent<HTMLDivElement>) {
    const point = pointFromEvent(event);
    if (!point) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    if (tool === "pan") {
      panStartRef.current = { x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y };
      return;
    }
    if (maskRef.current) {
      undoRef.current = [...undoRef.current.slice(-(MAX_HISTORY - 1)), maskRef.current.slice()];
      redoRef.current = [];
      setHistoryCount(undoRef.current.length);
    }
    setIsDrawing(true);
    lastPointRef.current = point;
    stampAt(point);
  }

  function movePointer(event: ReactPointerEvent<HTMLDivElement>) {
    if (tool === "pan" && panStartRef.current) {
      setPan({ x: panStartRef.current.panX + event.clientX - panStartRef.current.x, y: panStartRef.current.panY + event.clientY - panStartRef.current.y });
      return;
    }
    if (!isDrawing) return;
    const point = pointFromEvent(event);
    const last = lastPointRef.current;
    if (!point || !last) return;
    const distance = Math.hypot(point.x - last.x, point.y - last.y);
    const steps = Math.max(1, Math.ceil(distance / Math.max(4, brushSize / 4)));
    for (let step = 1; step <= steps; step++) {
      stampAt({ x: last.x + ((point.x - last.x) * step) / steps, y: last.y + ((point.y - last.y) * step) / steps });
    }
    lastPointRef.current = point;
  }

  function endPointer() {
    setIsDrawing(false);
    lastPointRef.current = null;
    panStartRef.current = null;
  }

  function restoreMask(mask: Uint8ClampedArray) {
    maskRef.current = mask.slice();
    setMaskVersion((value) => value + 1);
  }

  function undo() {
    const previous = undoRef.current.pop();
    if (!previous || !maskRef.current) return;
    redoRef.current.push(maskRef.current.slice());
    restoreMask(previous);
    setHistoryCount(undoRef.current.length);
  }

  function redo() {
    const next = redoRef.current.pop();
    if (!next || !maskRef.current) return;
    undoRef.current.push(maskRef.current.slice());
    restoreMask(next);
    setHistoryCount(undoRef.current.length);
  }

  function resetMask() {
    const imageCanvas = imageCanvasRef.current;
    if (!imageCanvas) return;
    const context = imageCanvas.getContext("2d", { willReadFrequently: true })!;
    const auto = createAutoMask(context.getImageData(0, 0, imageCanvas.width, imageCanvas.height).data, imageCanvas.width, imageCanvas.height);
    if (maskRef.current) undoRef.current.push(maskRef.current.slice());
    redoRef.current = [];
    setHistoryCount(undoRef.current.length);
    restoreMask(auto);
    toast.success("Auto mask restored.");
  }

  function download() {
    const image = sourceImageRef.current;
    const mask = maskRef.current;
    if (!image || !mask) return;
    const sourceCanvas = document.createElement("canvas");
    sourceCanvas.width = image.naturalWidth;
    sourceCanvas.height = image.naturalHeight;
    const context = sourceCanvas.getContext("2d", { willReadFrequently: true })!;
    context.drawImage(image, 0, 0);
    const working = imageCanvasRef.current!;
    const fullMask = new Uint8ClampedArray(sourceCanvas.width * sourceCanvas.height);
    for (let y = 0; y < sourceCanvas.height; y++) {
      const maskY = Math.min(working.height - 1, Math.floor((y / sourceCanvas.height) * working.height));
      for (let x = 0; x < sourceCanvas.width; x++) {
        const maskX = Math.min(working.width - 1, Math.floor((x / sourceCanvas.width) * working.width));
        fullMask[y * sourceCanvas.width + x] = mask[maskY * working.width + maskX];
      }
    }
    const output = applyMaskToCanvas(sourceCanvas, fullMask, background, backgroundColor, backgroundImageRef.current);
    const link = document.createElement("a");
    link.download = `${fileName.replace(/\.[^.]+$/, "")}-nameless.png`;
    link.href = output.toDataURL("image/png");
    link.click();
    toast.success("Export downloaded.");
  }

  const backgroundOptions: { id: BackgroundMode; label: string; detail: string }[] = [
    { id: "transparent", label: "Transparent", detail: "PNG with alpha" },
    { id: "color", label: "Solid colour", detail: "Pick a studio tone" },
    { id: "blur", label: "Blur original", detail: "Keep the atmosphere" },
    { id: "image", label: "Image", detail: backgroundImageUrl ? "Replacement added" : "Bring a backdrop" },
  ];

  return (
    <div className="min-h-screen bg-[#f4f0e7] text-[#171817]">
      <header className="mx-auto flex max-w-[1480px] items-center justify-between px-5 py-5 md:px-10">
        <div className="flex items-center gap-3">
          <div className="brand-mark" aria-hidden="true"><span /></div>
          <span className="text-lg font-semibold tracking-[-0.05em]">nameless</span>
          <span className="hidden rounded-full border border-black/10 bg-white/50 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-black/45 sm:inline-flex">workspace / 01</span>
        </div>
        <nav className="hidden items-center gap-7 font-mono text-[10px] uppercase tracking-[0.16em] text-black/45 md:flex">
          <a className="text-black" href="#workspace">Workspace</a>
          <a href="#api">API preview</a>
          <a href="#history">History</a>
        </nav>
        <div className="flex items-center gap-3">
          <button className="hidden rounded-full border border-black/10 bg-white/50 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-black/55 transition hover:bg-white sm:block">Save space</button>
          <button className="rounded-full bg-[#171817] px-4 py-2.5 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-black">Sign in <span className="ml-1 text-white/45">↗</span></button>
        </div>
      </header>

      <main id="workspace" className="mx-auto max-w-[1480px] px-5 pb-12 md:px-10">
        <section className="grid gap-8 pb-8 pt-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12 lg:pt-16">
          <div>
            <div className="mb-7 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-black/45"><span className="h-2 w-2 rounded-full bg-[#d7f64a] shadow-[0_0_0_4px_rgba(215,246,74,.2)]" /> local preview · no upload</div>
            <h1 className="max-w-[760px] text-[clamp(3.5rem,7vw,7.4rem)] font-semibold leading-[0.84] tracking-[-0.09em]">Cut the<br /><span className="text-black/35">noise.</span></h1>
            <div className="mt-8 flex max-w-[650px] flex-col justify-between gap-5 border-t border-black/10 pt-5 sm:flex-row sm:items-start">
              <p className="max-w-[370px] text-base leading-7 text-black/58">Turn a busy image into a clean asset. Start with a fast local cut-out, then keep only what matters.</p>
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-black/42"><Sparkles size={14} className="text-[#819b00]" /> v0.1 · editor slice</div>
            </div>
          </div>
          <div className="hidden self-end border-l border-black/10 pl-7 lg:block">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-black/42">Built for the first pass</p>
            <p className="mt-4 text-2xl font-medium leading-tight tracking-[-0.05em]">The background<br />is optional.</p>
            <p className="mt-5 text-sm leading-6 text-black/52">Brush the edge. Change the mood. Export the thing.</p>
          </div>
        </section>

        {!hasImage ? (
          <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
            <label className="upload-zone group relative flex min-h-[430px] cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] border border-black/10 bg-[#d7f64a] p-7 transition hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(23,24,23,.12)] md:p-10">
              <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => { const file = event.target.files?.[0]; if (file) void handleFile(file, file.name); }} />
              <div className="relative z-10 flex items-start justify-between"><span className="rounded-full border border-black/15 bg-black/5 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.15em]">drop / select / paste</span><Upload size={20} /></div>
              <div className="relative z-10">
                <p className="max-w-[500px] text-[clamp(2rem,5vw,4.5rem)] font-semibold leading-[0.9] tracking-[-0.08em]">Your image<br /><span className="text-black/35">goes here.</span></p>
                <p className="mt-6 max-w-[380px] text-sm leading-6 text-black/64">PNG, JPG, WEBP up to your browser’s practical limit. Nothing leaves this preview.</p>
              </div>
              <div className="relative z-10 flex items-center justify-between border-t border-black/15 pt-4 font-mono text-[10px] uppercase tracking-[0.14em]"><span>Choose a file</span><span className="transition group-hover:translate-x-1">→</span></div>
              <div className="upload-dots" aria-hidden="true" />
            </label>
            <div className="flex flex-col gap-5">
              <button onClick={() => void useDemo()} className="flex min-h-[205px] flex-1 flex-col justify-between rounded-[28px] border border-black/10 bg-white p-7 text-left transition hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(23,24,23,.08)]">
                <div className="flex items-center justify-between"><span className="font-mono text-[10px] uppercase tracking-[0.15em] text-black/43">no image yet</span><ArrowRight size={18} /></div>
                <div><p className="text-2xl font-medium tracking-[-0.05em]">Try the demo object</p><p className="mt-2 text-sm text-black/48">A solid-colour test image, made for this workspace.</p></div>
              </button>
              <div className="rounded-[28px] border border-black/10 bg-[#ebe5da] p-7">
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.15em] text-black/43"><Link2 size={14} /> or use an image URL</div>
                <div className="mt-5 flex gap-2"><input value={uploadUrl} onChange={(event) => setUploadUrl(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadUrl(); }} placeholder="https://…" className="min-w-0 flex-1 rounded-full border border-black/10 bg-white/70 px-4 py-3 text-sm outline-none placeholder:text-black/30 focus:border-black/35" /><button onClick={() => void loadUrl()} className="rounded-full bg-[#171817] px-4 text-white transition hover:bg-black"><ArrowRight size={16} /></button></div>
              </div>
            </div>
          </section>
        ) : (
          <section className="editor-shell overflow-hidden rounded-[30px] border border-black/10 bg-[#1f211e] text-white shadow-[0_25px_70px_rgba(23,24,23,.14)]">
            <div className="flex flex-col gap-4 border-b border-white/10 px-5 py-4 md:flex-row md:items-center md:justify-between md:px-6">
              <div className="flex min-w-0 items-center gap-3"><button onClick={() => { setSourceUrl(null); setProcessedUrl(null); sourceImageRef.current = null; }} className="rounded-full border border-white/10 p-2 text-white/65 transition hover:bg-white/10 hover:text-white" aria-label="Back to upload"><ArrowLeft size={16} /></button><div className="min-w-0"><p className="truncate text-sm font-medium">{fileName}</p><p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/38">{imageDimensions} · {fileSize ? formatSize(fileSize) : "local"} · working copy capped at {MAX_WORKING_SIDE}px</p></div></div>
              <div className="flex items-center gap-2"><button onClick={resetMask} className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-white/58 transition hover:bg-white/10 hover:text-white"><RotateCcw size={13} /> Reset auto</button><button onClick={download} className="flex items-center gap-2 rounded-full bg-[#d7f64a] px-4 py-2.5 text-sm font-medium text-[#171817] transition hover:bg-[#e4ff67]"><ArrowDownToLine size={15} /> Export PNG</button></div>
            </div>
            <div className="grid lg:grid-cols-[minmax(0,1fr)_310px]">
              <div className="min-w-0 p-4 md:p-6">
                <div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white/38"><span className="h-2 w-2 rounded-full bg-[#d7f64a]" /> {isProcessing ? "processing" : "ready to refine"}</div><div className="flex items-center gap-1 rounded-full border border-white/10 p-1"><button onClick={() => setShowCompare(true)} className={`rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] ${showCompare ? "bg-white text-black" : "text-white/45"}`}>Compare</button><button onClick={() => setShowCompare(false)} className={`rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] ${!showCompare ? "bg-white text-black" : "text-white/45"}`}>Result</button></div></div>
                <div className="preview-frame relative overflow-hidden rounded-[22px] border border-white/10 bg-[#383b36]" style={{ aspectRatio: sourceImageRef.current ? `${sourceImageRef.current.naturalWidth}/${sourceImageRef.current.naturalHeight}` : "4 / 3" }}>
                  <div ref={stageRef} className="absolute inset-0 select-none touch-none" onPointerDown={beginPointer} onPointerMove={movePointer} onPointerUp={endPointer} onPointerCancel={endPointer} onPointerLeave={(event) => { if (isDrawing) movePointer(event); }} style={{ cursor: tool === "pan" ? "grab" : tool === "erase" ? "none" : "crosshair" }}>
                    <div className="absolute inset-0 transition-transform duration-100" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "center" }}>
                      {processedUrl && <img src={processedUrl} alt="Processed cut-out preview" className="absolute inset-0 h-full w-full object-contain" draggable={false} />}
                      {showCompare && sourceUrl && <div className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${compare}%` }}><img src={sourceUrl} alt="Original image preview" className="h-full w-full max-w-none object-contain" style={{ width: `${10000 / Math.max(compare, 1)}%` }} draggable={false} /></div>}
                    </div>
                    {showCompare && <><div className="pointer-events-none absolute inset-y-0 z-20 w-px bg-white/80 shadow-[0_0_0_1px_rgba(0,0,0,.2)]" style={{ left: `${compare}%` }}><div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full bg-white px-2 py-2 text-black shadow-lg"><ArrowLeft size={12} /><ArrowRight size={12} /></div></div><input aria-label="Before and after comparison" type="range" min="0" max="100" value={compare} onChange={(event) => setCompare(Number(event.target.value))} className="absolute inset-0 z-30 h-full w-full cursor-ew-resize opacity-0" /></>}
                  </div>
                  {isProcessing && <div className="absolute inset-x-0 top-0 z-40 h-1 overflow-hidden bg-white/10"><div className="processing-bar h-full w-1/3 bg-[#d7f64a]" /></div>}
                  {!showCompare && <div className="pointer-events-none absolute bottom-4 left-4 rounded-full bg-black/55 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.13em] text-white/70">result preview</div>}
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><button onClick={undo} disabled={!historyCount} className="rounded-full border border-white/10 p-2 text-white/55 transition hover:bg-white/10 hover:text-white disabled:opacity-25" aria-label="Undo"><Undo2 size={15} /></button><button onClick={redo} disabled={!redoRef.current.length} className="rounded-full border border-white/10 p-2 text-white/55 transition hover:bg-white/10 hover:text-white disabled:opacity-25" aria-label="Redo"><Redo2 size={15} /></button><span className="ml-1 font-mono text-[10px] uppercase tracking-[0.13em] text-white/30">{historyCount}/30 edits saved</span></div><div className="flex items-center gap-2 rounded-full border border-white/10 px-2 py-1"><button onClick={() => setZoom((value) => clamp(value - 0.1, 0.6, 2.5))} className="p-1 text-white/55 hover:text-white" aria-label="Zoom out"><Minus size={14} /></button><span className="w-12 text-center font-mono text-[10px] text-white/55">{Math.round(zoom * 100)}%</span><button onClick={() => setZoom((value) => clamp(value + 0.1, 0.6, 2.5))} className="p-1 text-white/55 hover:text-white" aria-label="Zoom in"><Plus size={14} /></button></div></div>
              </div>

              <aside className="border-t border-white/10 bg-[#252824] p-5 md:p-6 lg:border-l lg:border-t-0">
                <div className="mb-7 flex items-center justify-between"><div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-white/38"><PanelRight size={14} /> Tools</div><CircleHelp size={15} className="text-white/28" /></div>
                <div className="grid grid-cols-3 gap-2">
                  {(["erase", "restore", "pan"] as Tool[]).map((item) => <button key={item} onClick={() => setTool(item)} className={`flex flex-col items-center gap-2 rounded-2xl border px-2 py-3 transition ${tool === item ? "border-[#d7f64a]/50 bg-[#d7f64a] text-[#171817]" : "border-white/10 text-white/55 hover:bg-white/5 hover:text-white"}`}>{item === "erase" ? <Eraser size={16} /> : item === "restore" ? <Paintbrush size={16} /> : <Move size={16} />}<span className="font-mono text-[9px] uppercase tracking-[0.1em]">{item}</span></button>)}
                </div>
                <div className="mt-7 space-y-5">
                  <div><div className="mb-2 flex items-center justify-between"><label className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/42">Brush size</label><span className="font-mono text-[10px] text-white/65">{brushSize}px</span></div><input type="range" min="8" max="220" value={brushSize} onChange={(event) => setBrushSize(Number(event.target.value))} className="editor-range" /></div>
                  <div><div className="mb-2 flex items-center justify-between"><label className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/42">Hardness</label><span className="font-mono text-[10px] text-white/65">{hardness}%</span></div><input type="range" min="0" max="100" value={hardness} onChange={(event) => setHardness(Number(event.target.value))} className="editor-range" /></div>
                </div>
                <div className="my-7 h-px bg-white/10" />
                <div className="flex items-center justify-between"><div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white/42"><Layers3 size={14} /> Background</div><span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#d7f64a]">live</span></div>
                <div className="mt-3 space-y-2">{backgroundOptions.map((option) => <button key={option.id} onClick={() => option.id !== "image" || backgroundImageUrl ? setBackground(option.id) : document.getElementById("background-file")?.click()} className={`flex w-full items-center justify-between rounded-xl border px-3 py-3 text-left transition ${background === option.id ? "border-[#d7f64a]/45 bg-white/8" : "border-white/8 hover:bg-white/5"}`}><span><span className="block text-sm text-white/82">{option.label}</span><span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.1em] text-white/30">{option.detail}</span></span>{background === option.id ? <Check size={15} className="text-[#d7f64a]" /> : <span className={`h-4 w-4 rounded-full border border-white/18 ${option.id === "transparent" ? "checkerboard" : option.id === "color" ? "bg-[#f7f3ea]" : option.id === "blur" ? "bg-gradient-to-br from-[#d7f64a] to-[#5e746b]" : "bg-gradient-to-br from-[#f08b70] to-[#524b6a]"}`} />}</button>)}</div>
                <input id="background-file" className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleBackgroundFile} />
                {background === "color" && <div className="mt-3 flex items-center justify-between rounded-xl border border-white/8 px-3 py-2"><span className="font-mono text-[9px] uppercase tracking-[0.1em] text-white/35">Colour</span><input type="color" value={backgroundColor} onChange={(event) => setBackgroundColor(event.target.value)} className="h-7 w-10 cursor-pointer rounded border-0 bg-transparent" /></div>}
                <div className="mt-7 rounded-2xl border border-white/8 bg-black/10 p-4"><div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white/38"><WandSparkles size={14} className="text-[#d7f64a]" /> Auto edge</div><p className="mt-3 text-sm leading-5 text-white/58">The local preview uses a border-connected colour mask. A production model slot is ready for BiRefNet / rembg.</p><button onClick={() => toast("Production model inference is the next service slice.")} className="mt-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.13em] text-[#d7f64a]">View model seam <ExternalLink size={12} /></button></div>
              </aside>
            </div>
          </section>
        )}

        <section className="grid gap-4 border-t border-black/10 py-10 md:grid-cols-3 md:gap-8 md:py-14">
          <div><div className="mb-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.15em] text-black/38"><MousePointer2 size={13} /> 01 / add</div><p className="text-xl font-medium tracking-[-0.04em]">Drop it in.<br />We’ll find the edge.</p></div>
          <div><div className="mb-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.15em] text-black/38"><Paintbrush size={13} /> 02 / refine</div><p className="text-xl font-medium tracking-[-0.04em]">Keep the good bits.<br />Lose the rest.</p></div>
          <div><div className="mb-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.15em] text-black/38"><FileImage size={13} /> 03 / export</div><p className="text-xl font-medium tracking-[-0.04em]">A clean PNG,<br />ready for anywhere.</p></div>
        </section>

        <footer className="flex flex-col justify-between gap-4 border-t border-black/10 pt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-black/38 sm:flex-row"><span>nameless / background workspace</span><span>Built to be extended · accounts / API / credits</span></footer>
      </main>
    </div>
  );
}
