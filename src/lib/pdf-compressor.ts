import { PDFDocument } from "pdf-lib";

export type CompressionLevel =
  | "original"
  | "light"
  | "balanced"
  | "strong"
  | "extreme"
  | "1mb"
  | "500kb"
  | "target"
  | "1080p"
  | "720p";

export interface CompressionProfile {
  id: CompressionLevel;
  name: string;
  badge: string;
  description: string;
  quality: number;
  dpi: number;
  maxDimension: number;
  dpiNote: string;
  defaultRatio: number;
}

export const COMPRESSION_PROFILES: Record<CompressionLevel, CompressionProfile> = {
  original: {
    id: "original",
    name: "Original",
    badge: "100%",
    description: "Uncompressed original document.",
    quality: 1,
    dpi: 72,
    maxDimension: 0,
    dpiNote: "Original resolution & structure",
    defaultRatio: 1.0,
  },
  light: {
    id: "light",
    name: "Light",
    badge: "Best Quality",
    description: "Light compression with sharp print & text fidelity.",
    quality: 0.88,
    dpi: 200,
    maxDimension: 4000,
    dpiNote: "Pictures at 200 dpi · light loss",
    defaultRatio: 0.70,
  },
  balanced: {
    id: "balanced",
    name: "Balanced",
    badge: "Recommended",
    description: "Balanced compromise between file size and image clarity.",
    quality: 0.76,
    dpi: 150,
    maxDimension: 4000,
    dpiNote: "Pictures at 150 dpi · balanced",
    defaultRatio: 0.42,
  },
  strong: {
    id: "strong",
    name: "Strong",
    badge: "Most Popular",
    description: "Significant size cut, ideal for email and portals.",
    quality: 0.60,
    dpi: 110,
    maxDimension: 4000,
    dpiNote: "Pictures at 110 dpi · soft when zoomed",
    defaultRatio: 0.19,
  },
  "1mb": {
    id: "1mb",
    name: "Force 1 MB",
    badge: "Strict ≤ 1 MB",
    description: "Strictly forces PDF under 1.0 MB (1024 KB) using multi-pass optimization.",
    quality: 0.70,
    dpi: 150,
    maxDimension: 4000,
    dpiNote: "Forced strictly ≤ 1.0 MB limit",
    defaultRatio: 0.20,
  },
  "500kb": {
    id: "500kb",
    name: "Force 500 KB",
    badge: "Strict ≤ 500 KB",
    description: "Strictly forces PDF under 500 KB for strict job & government portals.",
    quality: 0.55,
    dpi: 110,
    maxDimension: 4000,
    dpiNote: "Forced strictly ≤ 500 KB limit",
    defaultRatio: 0.12,
  },
  extreme: {
    id: "extreme",
    name: "Extreme",
    badge: "Smallest",
    description: "Maximum compression for strict upload limits (Gov, scholarships).",
    quality: 0.45,
    dpi: 72,
    maxDimension: 4000,
    dpiNote: "Pictures at 72 dpi · web & gov forms",
    defaultRatio: 0.10,
  },
  target: {
    id: "target",
    name: "Custom Target",
    badge: "Forced Limit",
    description: "Strictly forces the output to be under your custom size limit.",
    quality: 0.70,
    dpi: 150,
    maxDimension: 4000,
    dpiNote: "Adaptive multi-pass calibration",
    defaultRatio: 0.25,
  },
  "1080p": {
    id: "1080p",
    name: "1080p",
    badge: "Full HD",
    description: "Clamps all pages to max 1920px width/height.",
    quality: 0.78,
    dpi: 150,
    maxDimension: 1920,
    dpiNote: "Full HD max 1920px boundary",
    defaultRatio: 0.35,
  },
  "720p": {
    id: "720p",
    name: "720p",
    badge: "HD",
    description: "Clamps all pages to max 1280px width/height.",
    quality: 0.72,
    dpi: 110,
    maxDimension: 1280,
    dpiNote: "HD max 1280px boundary",
    defaultRatio: 0.22,
  },
};

export const TARGET_PRESETS_KB = [100, 200, 300, 500, 1024, 1638, 2048, 5120];

export interface ProgressState {
  current: number;
  total: number;
  percent: number;
  stage: "analyzing" | "compressing" | "assembling" | "calibrating" | "done";
  statusText: string;
}

export interface CompressOptions {
  level: CompressionLevel;
  targetBytes?: number;
  abortSignal?: AbortSignal;
  onProgress?: (state: ProgressState) => void;
}

export interface CompressResult {
  blob: Blob;
  originalSize: number;
  compressedSize: number;
  savedBytes: number;
  savedPercent: number;
  pageCount: number;
  downloadUrl: string;
  passesRun: number;
  targetMet?: boolean;
  targetBytes?: number;
}

export interface PdfMetadata {
  pageCount: number;
  thumbnailUrl: string;
  width: number;
  height: number;
  fileSize: number;
  fileName: string;
}

let pdfJsLib: typeof import("pdfjs-dist") | null = null;

async function getPdfJs() {
  if (pdfJsLib) return pdfJsLib;
  if (typeof window === "undefined") {
    throw new Error("PDF processing runs exclusively in the browser.");
  }

  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }
  pdfJsLib = pdfjs;
  return pdfjs;
}

export async function inspectPdf(file: File): Promise<PdfMetadata> {
  const pdfjs = await getPdfJs();
  const fileBytes = await file.arrayBuffer();

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(fileBytes),
    useWorkerFetch: false,
    isEvalSupported: false,
  });

  try {
    const doc = await loadingTask.promise;
    const pageCount = doc.numPages;

    const page1 = await doc.getPage(1);
    const originalViewport = page1.getViewport({ scale: 1 });

    const targetThumbWidth = 340;
    const scale = targetThumbWidth / originalViewport.width;
    const thumbViewport = page1.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(thumbViewport.width);
    canvas.height = Math.floor(thumbViewport.height);

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas context is unavailable in this browser.");

    await page1.render({
      canvasContext: ctx,
      viewport: thumbViewport,
    }).promise;

    const thumbnailUrl = canvas.toDataURL("image/jpeg", 0.85);

    doc.destroy();

    return {
      pageCount,
      thumbnailUrl,
      width: Math.round(originalViewport.width),
      height: Math.round(originalViewport.height),
      fileSize: file.size,
      fileName: file.name,
    };
  } catch (err: unknown) {
    const error = err as { name?: string; message?: string };
    if (error?.name === "PasswordException") {
      throw new Error("This PDF is password-protected. Please remove password encryption before compressing.");
    }
    throw new Error(error?.message || "Failed to inspect PDF file.");
  }
}

const MAX_CANVAS_SIDE = 4000;

async function renderPageToJpegBlob(
  pdfPage: import("pdfjs-dist").PDFPageProxy,
  quality: number,
  dpi: number,
  maxDimension: number = MAX_CANVAS_SIDE
): Promise<{ blob: Blob; width: number; height: number }> {
  const unscaledViewport = pdfPage.getViewport({ scale: 1 });

  let scale = dpi / 72;
  const maxAllowedSide = maxDimension > 0 ? Math.min(MAX_CANVAS_SIDE, maxDimension) : MAX_CANVAS_SIDE;
  const largestDim = Math.max(unscaledViewport.width, unscaledViewport.height);
  if (largestDim * scale > maxAllowedSide) {
    scale = maxAllowedSide / largestDim;
  }

  const viewport = pdfPage.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));

  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Could not acquire 2D canvas context.");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await pdfPage.render({
    canvasContext: ctx,
    viewport,
  }).promise;

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          // Keep original physical page dimensions (points at 72 DPI)
          resolve({ blob, width: unscaledViewport.width, height: unscaledViewport.height });
        } else {
          reject(new Error("Failed to encode canvas to JPEG."));
        }
      },
      "image/jpeg",
      quality
    );
  });
}

function compressionParamsForT(t: number): { quality: number; dpi: number; maxDim: number } {
  const clamped = Math.max(0, Math.min(1, t));
  const dpi = Math.round(50 + clamped * 200); // 50 to 250 DPI
  const quality = Math.max(0.4, Math.min(0.92, 0.4 + clamped * 0.52)); // 0.4 to 0.92
  return { quality, dpi, maxDim: MAX_CANVAS_SIDE };
}

function pickSamplePages(totalPages: number, maxSamples: number = 5): number[] {
  if (totalPages <= maxSamples) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set<number>();
  for (let i = 0; i < maxSamples; i++) {
    const pageNum = Math.round(1 + (i * (totalPages - 1)) / (maxSamples - 1));
    pages.add(pageNum);
  }
  return Array.from(pages).sort((a, b) => a - b);
}

type PageRenderCache = Map<string, { bytes: Uint8Array; width: number; height: number }>;

async function executeCompressionPass(
  pdfDoc: import("pdfjs-dist").PDFDocumentProxy,
  totalPages: number,
  quality: number,
  dpi: number,
  maxDim: number,
  passIndex: number,
  totalPasses: number,
  onProgress?: (p: ProgressState) => void,
  abortSignal?: AbortSignal,
  pageNumbers?: number[],
  progressRange?: { start: number; end: number },
  statusPrefix?: string,
  renderCache?: PageRenderCache,
  perPageParams?: (pageNum: number) => { quality: number; dpi: number; maxDim: number }
): Promise<Blob> {
  const outputPdf = await PDFDocument.create();
  const pagesToProcess = pageNumbers ?? Array.from({ length: totalPages }, (_, i) => i + 1);
  const count = pagesToProcess.length;

  for (let idx = 0; idx < count; idx++) {
    if (abortSignal?.aborted) {
      throw new Error("Compression was canceled.");
    }

    const pageNum = pagesToProcess[idx];
    const pParams = perPageParams ? perPageParams(pageNum) : { quality, dpi, maxDim };
    let percent: number;
    if (progressRange) {
      percent = Math.round(progressRange.start + ((idx + 1) / count) * (progressRange.end - progressRange.start));
    } else {
      const basePercent = Math.round((passIndex / totalPasses) * 100);
      const passProgress = Math.round((((idx + 1) / count) / totalPasses) * 85);
      percent = Math.min(95, basePercent + passProgress);
    }

    if (onProgress) {
      onProgress({
        current: idx + 1,
        total: count,
        percent: Math.min(98, percent),
        stage: statusPrefix ? "calibrating" : "compressing",
        statusText: statusPrefix
          ? `${statusPrefix} (${idx + 1}/${count})...`
          : totalPasses > 1
          ? `Pass ${passIndex + 1}/${totalPasses}: Compressing page ${pageNum} of ${totalPages}...`
          : `Compressing page ${pageNum} of ${totalPages}...`,
      });
    }

    const cacheKey = `${pageNum}:${pParams.quality.toFixed(4)}:${pParams.dpi}:${pParams.maxDim}`;
    let cached = renderCache?.get(cacheKey);
    if (!cached) {
      const page = await pdfDoc.getPage(pageNum);
      const { blob: imgBlob, width, height } = await renderPageToJpegBlob(
        page,
        pParams.quality,
        pParams.dpi,
        pParams.maxDim
      );
      const imgBytes = new Uint8Array(await imgBlob.arrayBuffer());
      cached = { bytes: imgBytes, width, height };
      renderCache?.set(cacheKey, cached);
    }

    const embeddedJpg = await outputPdf.embedJpg(cached.bytes);
    const outputPage = outputPdf.addPage([cached.width, cached.height]);
    outputPage.drawImage(embeddedJpg, {
      x: 0,
      y: 0,
      width: cached.width,
      height: cached.height,
    });

    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  if (onProgress && !progressRange) {
    onProgress({
      current: count,
      total: count,
      percent: Math.min(98, Math.round(((passIndex + 0.95) / totalPasses) * 100)),
      stage: "assembling",
      statusText: `Assembling PDF stream...`,
    });
  }

  const outputBytes = await outputPdf.save({ useObjectStreams: true });
  return new Blob([outputBytes.buffer as ArrayBuffer], { type: "application/pdf" });
}

export async function compressPdf(
  file: File,
  options: CompressOptions
): Promise<CompressResult> {
  let { level, targetBytes, abortSignal, onProgress } = options;
  const originalSize = file.size;
  const fileBytes = await file.arrayBuffer();

  // Resolve targetBytes for forced options AND dial presets (light, balanced, strong, extreme)
  if (level === "1mb") {
    targetBytes = 1024 * 1024;
  } else if (level === "500kb") {
    targetBytes = 500 * 1024;
  } else if (
    level === "light" ||
    level === "balanced" ||
    level === "strong" ||
    level === "extreme"
  ) {
    targetBytes =
      targetBytes ??
      Math.min(originalSize, Math.round(originalSize * COMPRESSION_PROFILES[level].defaultRatio));
  }

  const isForcedTarget =
    level === "target" ||
    level === "1mb" ||
    level === "500kb" ||
    level === "light" ||
    level === "balanced" ||
    level === "strong" ||
    level === "extreme";

  const report = (p: ProgressState) => {
    if (onProgress) onProgress(p);
  };

  report({
    current: 0,
    total: 100,
    percent: 5,
    stage: "analyzing",
    statusText: "Analyzing PDF document structure...",
  });

  // Mode: Original or already smaller than/equal to target -> return original file
  if (level === "original" || (isForcedTarget && targetBytes && originalSize <= targetBytes)) {
    const originalBlob = new Blob([fileBytes], { type: "application/pdf" });
    const srcPdf = await PDFDocument.load(fileBytes, { ignoreEncryption: true });
    const totalPages = srcPdf.getPageCount();

    report({
      current: 100,
      total: 100,
      percent: 100,
      stage: "done",
      statusText: targetBytes
        ? `Original file (${Math.round(originalSize / 1024)} KB) is already within ${Math.round(targetBytes / 1024)} KB target.`
        : "Complete!",
    });

    return {
      blob: originalBlob,
      originalSize,
      compressedSize: originalSize,
      savedBytes: 0,
      savedPercent: 0,
      pageCount: totalPages,
      downloadUrl: URL.createObjectURL(originalBlob),
      passesRun: 0,
      targetMet: true,
      targetBytes,
    };
  }

  const pdfjs = await getPdfJs();
  const pdfDoc = await pdfjs.getDocument({
    data: new Uint8Array(fileBytes),
    useWorkerFetch: false,
    isEvalSupported: false,
  }).promise;

  const totalPages = pdfDoc.numPages;

  try {
    // FORCED TARGET SIZE ADAPTIVE INTERPOLATION + BISECTION ENGINE (max 12 passes, 97-100% target)
    if (isForcedTarget && targetBytes) {
      const renderCache: PageRenderCache = new Map();
      const budgetPerPage = targetBytes / totalPages;
      let t = 0.55;
      if (budgetPerPage < 20 * 1024) t = 0.20;
      else if (budgetPerPage < 45 * 1024) t = 0.36;
      else if (budgetPerPage < 90 * 1024) t = 0.54;
      else if (budgetPerPage < 180 * 1024) t = 0.72;
      else t = 0.86;

      const targetKbLabel = Math.round(targetBytes / 1024);
      report({
        current: 0,
        total: totalPages,
        percent: 8,
        stage: "calibrating",
        statusText: `Calibrating target size (${targetKbLabel} KB)...`,
      });

      let lowT = 0;
      let lowSize = 0;
      let highT = 1;
      let highSize = Infinity;
      let bestUnderT = 0;
      let bestHighT = 1;
      let passesRun = 0;
      let bestUnderBlob: Blob | null = null;
      let smallestBlob: Blob | null = null;

      const nextInterpolatedT = (lT: number, lSize: number, hT: number, hSize: number, target: number) => {
        if (lSize > 0 && hSize < Infinity && hSize > lSize) {
          const frac = (target * 0.985 - lSize) / (hSize - lSize);
          const clampedFrac = Math.max(0.08, Math.min(0.92, frac));
          return lT + clampedFrac * (hT - lT);
        }
        return (lT + hT) / 2;
      };

      const maxTotalPasses = 12;

      if (totalPages <= 5) {
        for (let i = 0; i < maxTotalPasses; i++) {
          passesRun++;
          const { quality, dpi, maxDim } = compressionParamsForT(t);
          const startPct = 10 + Math.round((i / maxTotalPasses) * 82);
          const endPct = 10 + Math.round(((i + 1) / maxTotalPasses) * 82);

          const blob = await executeCompressionPass(
            pdfDoc,
            totalPages,
            quality,
            dpi,
            maxDim,
            i,
            maxTotalPasses,
            onProgress,
            abortSignal,
            undefined,
            { start: startPct, end: endPct },
            `Calibrating pass ${i + 1} for ${targetKbLabel} KB`,
            renderCache
          );

          if (!smallestBlob || blob.size < smallestBlob.size) {
            smallestBlob = blob;
          }

          if (blob.size <= targetBytes) {
            if (!bestUnderBlob || blob.size > bestUnderBlob.size) {
              bestUnderBlob = blob;
              bestUnderT = t;
            }
            if (blob.size >= targetBytes * 0.97 || t >= 0.99) {
              break;
            }
            lowT = t;
            lowSize = blob.size;
          } else {
            highT = t;
            highSize = blob.size;
            bestHighT = t;
          }

          if (highT - lowT < 0.008) break;
          t = nextInterpolatedT(lowT, lowSize, highT, highSize, targetBytes);
        }
      } else {
        // Large PDF (> 5 pages): calibrate on 5 evenly-spaced sample pages first (up to 7 passes)
        const samplePages = pickSamplePages(totalPages, 5);
        const sampleRatio = totalPages / samplePages.length;
        let bestSampleT = t;
        let foundSampleUnder = false;

        const maxCalPasses = 7;
        for (let i = 0; i < maxCalPasses; i++) {
          passesRun++;
          const { quality, dpi, maxDim } = compressionParamsForT(t);
          const startPct = 10 + Math.round((i / maxCalPasses) * 35);
          const endPct = 10 + Math.round(((i + 1) / maxCalPasses) * 35);

          const sampleBlob = await executeCompressionPass(
            pdfDoc,
            totalPages,
            quality,
            dpi,
            maxDim,
            i,
            maxCalPasses,
            onProgress,
            abortSignal,
            samplePages,
            { start: startPct, end: endPct },
            `Sampling pages (${i + 1}/${maxCalPasses})`,
            renderCache
          );

          const estimatedFullSize = sampleBlob.size * sampleRatio;
          if (estimatedFullSize <= targetBytes) {
            if (!foundSampleUnder || t > bestSampleT) {
              bestSampleT = t;
              foundSampleUnder = true;
            }
            if (estimatedFullSize >= targetBytes * 0.97 || t >= 0.99) {
              break;
            }
            lowT = t;
            lowSize = estimatedFullSize;
          } else {
            highT = t;
            highSize = estimatedFullSize;
          }

          if (highT - lowT < 0.01) break;
          t = nextInterpolatedT(lowT, lowSize, highT, highSize, targetBytes);
        }

        // Reset full-document bounds around calibrated estimate
        lowT = 0;
        lowSize = 0;
        highT = 1;
        highSize = Infinity;
        let currentT = foundSampleUnder ? bestSampleT : t;

        // Run full-document passes using remaining pass budget (up to 12 total)
        const remainingPasses = maxTotalPasses - passesRun;
        for (let fullIdx = 0; fullIdx < remainingPasses; fullIdx++) {
          passesRun++;
          const { quality, dpi, maxDim } = compressionParamsForT(currentT);
          const startPct = 45 + Math.round((fullIdx / remainingPasses) * 48);
          const endPct = Math.min(95, 45 + Math.round(((fullIdx + 1) / remainingPasses) * 48));

          const fullBlob = await executeCompressionPass(
            pdfDoc,
            totalPages,
            quality,
            dpi,
            maxDim,
            fullIdx,
            remainingPasses,
            onProgress,
            abortSignal,
            undefined,
            { start: startPct, end: endPct },
            fullIdx === 0
              ? `Compressing all ${totalPages} pages`
              : `Refining to match ${targetKbLabel} KB`,
            renderCache
          );

          if (!smallestBlob || fullBlob.size < smallestBlob.size) {
            smallestBlob = fullBlob;
          }

          if (fullBlob.size <= targetBytes) {
            if (!bestUnderBlob || fullBlob.size > bestUnderBlob.size) {
              bestUnderBlob = fullBlob;
              bestUnderT = currentT;
            }
            if (fullBlob.size >= targetBytes * 0.97 || currentT >= 0.99) {
              break;
            }
            lowT = currentT;
            lowSize = fullBlob.size;
          } else {
            highT = currentT;
            highSize = fullBlob.size;
            bestHighT = currentT;
          }

          if (highT - lowT < 0.008) break;
          currentT = nextInterpolatedT(lowT, lowSize, highT, highSize, targetBytes);
        }
      }

      // Hybrid multi-page assembly: if no single setting landed in [97%, 100%] and we have
      // both an under-target pass (lowSize) and an over-target pass (highSize), mix pages
      // from cache so the result lands in [97%, 100%] without re-rendering!
      if (
        totalPages > 1 &&
        bestUnderBlob &&
        bestUnderBlob.size < targetBytes * 0.97 &&
        highSize < Infinity &&
        highSize > targetBytes &&
        passesRun < maxTotalPasses
      ) {
        const lowParams = compressionParamsForT(bestUnderT);
        const highParams = compressionParamsForT(bestHighT);
        const rawK = Math.floor(
          ((targetBytes * 0.99 - bestUnderBlob.size) / (highSize - bestUnderBlob.size)) * totalPages
        );
        let k = Math.max(1, Math.min(totalPages - 1, rawK));

        while (k >= 1 && passesRun < maxTotalPasses) {
          passesRun++;
          const cutoff = k;
          const hybridBlob = await executeCompressionPass(
            pdfDoc,
            totalPages,
            lowParams.quality,
            lowParams.dpi,
            lowParams.maxDim,
            passesRun - 1,
            maxTotalPasses,
            onProgress,
            abortSignal,
            undefined,
            { start: 94, end: 98 },
            `Fine-tuning page mix (${k}/${totalPages})`,
            renderCache,
            (pageNum) => (pageNum <= cutoff ? highParams : lowParams)
          );

          if (hybridBlob.size <= targetBytes) {
            if (hybridBlob.size > bestUnderBlob.size) {
              bestUnderBlob = hybridBlob;
            }
            break;
          }
          k--;
        }
      }

      const candidateBlob = bestUnderBlob ?? smallestBlob!;
      // If result is not smaller than the original, return the original file
      const finalBlob =
        candidateBlob.size >= originalSize
          ? new Blob([fileBytes], { type: "application/pdf" })
          : candidateBlob;
      const compressedSize = finalBlob.size;
      const savedBytes = Math.max(0, originalSize - compressedSize);
      const savedPercent = (savedBytes / originalSize) * 100;
      const targetMet = compressedSize <= targetBytes && compressedSize >= targetBytes * 0.97;

      let statusText: string;
      if (targetMet) {
        statusText = `Target Met! Compressed to ${Math.round(compressedSize / 1024)} KB.`;
      } else if (compressedSize > targetBytes) {
        statusText = `Could not reach ${targetKbLabel} KB target (minimum quality reached). Actual size: ${Math.round(compressedSize / 1024)} KB.`;
      } else {
        statusText = `Document is ${Math.round(compressedSize / 1024)} KB at maximum quality (below ${targetKbLabel} KB target).`;
      }

      report({
        current: totalPages,
        total: totalPages,
        percent: 100,
        stage: "done",
        statusText,
      });

      return {
        blob: finalBlob,
        originalSize,
        compressedSize,
        savedBytes,
        savedPercent,
        pageCount: totalPages,
        downloadUrl: URL.createObjectURL(finalBlob),
        passesRun,
        targetMet,
        targetBytes,
      };
    }

    // Standard preset compression
    const profile = COMPRESSION_PROFILES[level];
    const candidateBlob = await executeCompressionPass(
      pdfDoc,
      totalPages,
      profile.quality,
      profile.dpi,
      profile.maxDimension,
      0,
      1,
      onProgress,
      abortSignal
    );

    const finalBlob =
      candidateBlob.size >= originalSize
        ? new Blob([fileBytes], { type: "application/pdf" })
        : candidateBlob;
    const compressedSize = finalBlob.size;
    const savedBytes = Math.max(0, originalSize - compressedSize);
    const savedPercent = (savedBytes / originalSize) * 100;

    report({
      current: totalPages,
      total: totalPages,
      percent: 100,
      stage: "done",
      statusText: "Done!",
    });

    return {
      blob: finalBlob,
      originalSize,
      compressedSize,
      savedBytes,
      savedPercent,
      pageCount: totalPages,
      downloadUrl: URL.createObjectURL(finalBlob),
      passesRun: 1,
    };
  } finally {
    pdfDoc.destroy();
  }
}
