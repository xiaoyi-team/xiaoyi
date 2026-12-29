export interface SubjectFrame {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Measure blank outer margins without changing the uploaded image. */
export function findSubjectFrame(pixels: Uint8ClampedArray, width: number, height: number): SubjectFrame | null {
  const blank = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    return pixels[i + 3] < 16 || (pixels[i] >= 245 && pixels[i + 1] >= 245 && pixels[i + 2] >= 245);
  };
  if (width < 8 || height < 8 || pixels.length !== width * height * 4) return null;
  // A photograph with colored edges already has its own framing.
  for (const [x, y] of [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]]) {
    if (!blank(x, y)) return null;
  }
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (blank(x, y)) continue;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
  if (right < left || bottom < top) return null;
  if ((right - left + 1) * (bottom - top + 1) < width * height * .01) return null;
  const padding = Math.max(1, Math.ceil(Math.max(width, height) * .01));
  left = Math.max(0, left - padding); right = Math.min(width, right + padding + 1);
  top = Math.max(0, top - padding); bottom = Math.min(height, bottom + padding + 1);
  if ((right - left) / width > .94 && (bottom - top) / height > .94) return null;
  // Fit the complete subject into 90% of the square, retaining a safety margin.
  const factor = 90 / Math.max(right - left, bottom - top);
  return {
    left: 50 - (left + right) / 2 * factor,
    top: 50 - (top + bottom) / 2 * factor,
    width: width * factor,
    height: height * factor,
  };
}

const frameCache = new Map<string, SubjectFrame | null>();

export function measureSubjectFrame(image: HTMLImageElement): SubjectFrame | null {
  const key = image.currentSrc || image.src;
  if (frameCache.has(key)) return frameCache.get(key) ?? null;
  const ratio = Math.min(1, 192 / Math.max(image.naturalWidth, image.naturalHeight));
  if (!Number.isFinite(ratio) || ratio <= 0) return null;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  try {
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const frame = findSubjectFrame(pixels, canvas.width, canvas.height);
    if (frameCache.size >= 200) frameCache.clear();
    frameCache.set(key, frame);
    return frame;
  } catch {
    // An image host without CORS permission can still display the original.
    return null;
  }
}

const pendingFrames = new Map<string, Promise<SubjectFrame | null>>();

/** Keep ordinary image display independent of permission to inspect its pixels. */
export async function loadSubjectFrame(image: HTMLImageElement): Promise<SubjectFrame | null> {
  const key = image.currentSrc || image.src;
  const measured = measureSubjectFrame(image);
  if (frameCache.has(key)) return measured;
  if (pendingFrames.has(key)) return pendingFrames.get(key)!;
  let source: URL;
  try { source = new URL(key, document.baseURI); } catch { return null; }
  // Legacy IP image addresses and the public HTTPS host serve the same uploads.
  // Only the invisible analysis request uses the canonical, CORS-enabled host.
  if (!['api.xyyzl.love', '115.159.121.83'].includes(source.hostname) ||
      !/^\/(?:api\/)?upload_images\//.test(source.pathname)) return null;
  const analysisSource = `https://api.xyyzl.love${source.pathname.replace(/^\/api\//, '/')}${source.search}`;
  const task = new Promise<SubjectFrame | null>(resolve => {
    const probe = new Image();
    let settled = false;
    const finish = (frame: SubjectFrame | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      probe.onload = probe.onerror = null;
      if (frameCache.size >= 200) frameCache.clear();
      frameCache.set(key, frame);
      resolve(frame);
    };
    const timeout = setTimeout(() => finish(null), 6000);
    probe.crossOrigin = 'anonymous';
    probe.onload = () => finish(measureSubjectFrame(probe));
    probe.onerror = () => finish(null);
    probe.src = analysisSource;
  });
  if (pendingFrames.size >= 200) pendingFrames.clear();
  pendingFrames.set(key, task);
  try { return await task; } finally { pendingFrames.delete(key); }
}
