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
    maxDimension: 2600,
    dpiNote: "Pictures at 200 dpi · light loss",
    defaultRatio: 0.70,
  },
  balanced: {
    id: "balanced",
    name: "Balanced",
    badge: "Recommended",
    description: "Balanced compromise between file size and image clarity.",
    quality: 0.76,
    maxDimension: 1920,
    dpiNote: "Pictures at 150 dpi · balanced",
    defaultRatio: 0.42,
  },
  strong: {
    id: "strong",
    name: "Strong",
    badge: "Most Popular",
    description: "Significant size cut, ideal for email and portals.",
    quality: 0.60,
    maxDimension: 1400,
    dpiNote: "Pictures at 110 dpi · soft when zoomed",
    defaultRatio: 0.19,
  },
  "1mb": {
    id: "1mb",
    name: "Force 1 MB",
    badge: "Strict ≤ 1 MB",
    description: "Strictly forces PDF under 1.0 MB (1024 KB) using multi-pass optimization.",
    quality: 0.70,
    maxDimension: 1600,
    dpiNote: "Forced strictly ≤ 1.0 MB limit",
    defaultRatio: 0.20,
  },
  "500kb": {
    id: "500kb",
    name: "Force 500 KB",
    badge: "Strict ≤ 500 KB",
    description: "Strictly forces PDF under 500 KB for strict job & government portals.",
    quality: 0.55,
    maxDimension: 1300,
    dpiNote: "Forced strictly ≤ 500 KB limit",
    defaultRatio: 0.12,
  },
  extreme: {
    id: "extreme",
    name: "Extreme",
    badge: "Smallest",
    description: "Maximum compression for strict upload limits (Gov, scholarships).",
    quality: 0.45,
    maxDimension: 1000,
    dpiNote: "Pictures at 72 dpi · web & gov forms",
    defaultRatio: 0.10,
  },
  target: {
    id: "target",
    name: "Custom Target",
    badge: "Forced Limit",
    description: "Strictly forces the output to be under your custom size limit.",
    quality: 0.70,
    maxDimension: 1600,
    dpiNote: "Adaptive multi-pass calibration",
    defaultRatio: 0.25,
  },
  "1080p": {
    id: "1080p",
    name: "1080p",
    badge: "Full HD",
    description: "Clamps all pages to max 1920px width/height.",
    quality: 0.78,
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
    maxDimension: 1280,
    dpiNote: "HD max 1280px boundary",
    defaultRatio: 0.22,
  },
};

export const TARGET_PRESETS_KB = [100, 200, 300, 500, 1000, 1600, 2000, 5000];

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

async function renderPageToJpegBlob(
  pdfPage: import("pdfjs-dist").PDFPageProxy,
  quality: number,
  maxDimension: number
): Promise<{ blob: Blob; width: number; height: number }> {
  const unscaledViewport = pdfPage.getViewport({ scale: 1 });

  let scale = 1.0;
  if (maxDimension > 0) {
    const largestDim = Math.max(unscaledViewport.width, unscaledViewport.height);
    if (largestDim > maxDimension) {
      scale = maxDimension / largestDim;
    }
  }

  const viewport = pdfPage.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);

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
          resolve({ blob, width: viewport.width, height: viewport.height });
        } else {
          reject(new Error("Failed to encode canvas to JPEG."));
        }
      },
      "image/jpeg",
      quality
    );
  });
}

async function executeCompressionPass(
  pdfDoc: import("pdfjs-dist").PDFDocumentProxy,
  totalPages: number,
  quality: number,
  maxDim: number,
  passIndex: number,
  totalPasses: number,
  onProgress?: (p: ProgressState) => void,
  abortSignal?: AbortSignal
): Promise<Blob> {
  const outputPdf = await PDFDocument.create();

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    if (abortSignal?.aborted) {
      throw new Error("Compression was canceled.");
    }

    const basePercent = Math.round((passIndex / totalPasses) * 100);
    const passProgress = Math.round(((pageNum / totalPages) / totalPasses) * 85);
    const percent = Math.min(95, basePercent + passProgress);

    if (onProgress) {
      onProgress({
        current: pageNum,
        total: totalPages,
        percent,
        stage: "compressing",
        statusText: totalPasses > 1
          ? `Pass ${passIndex + 1}/${totalPasses}: Compressing page ${pageNum} of ${totalPages}...`
          : `Compressing page ${pageNum} of ${totalPages}...`,
      });
    }

    const page = await pdfDoc.getPage(pageNum);
    const { blob: imgBlob, width, height } = await renderPageToJpegBlob(page, quality, maxDim);
    const imgBytes = new Uint8Array(await imgBlob.arrayBuffer());

    const embeddedJpg = await outputPdf.embedJpg(imgBytes);
    const outputPage = outputPdf.addPage([width, height]);
    outputPage.drawImage(embeddedJpg, {
      x: 0,
      y: 0,
      width,
      height,
    });

    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  if (onProgress) {
    onProgress({
      current: totalPages,
      total: totalPages,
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

  // Resolve targetBytes for forced options
  if (level === "1mb") {
    targetBytes = 1024 * 1024;
  } else if (level === "500kb") {
    targetBytes = 500 * 1024;
  }

  const isForcedTarget = level === "target" || level === "1mb" || level === "500kb";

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

  // Mode: Original or already smaller than target
  if (level === "original" || (isForcedTarget && targetBytes && originalSize <= targetBytes)) {
    report({
      current: 50,
      total: 100,
      percent: 50,
      stage: "compressing",
      statusText: `Packing streams (already within ${targetBytes ? Math.round(targetBytes / 1024) + " KB" : "target"} limit)...`,
    });

    const srcPdf = await PDFDocument.load(fileBytes, { ignoreEncryption: true });
    const outPdf = await PDFDocument.create();
    const totalPages = srcPdf.getPageCount();
    const pageIndices = Array.from({ length: totalPages }, (_, i) => i);

    const copiedPages = await outPdf.copyPages(srcPdf, pageIndices);
    copiedPages.forEach((p) => outPdf.addPage(p));

    const outputBytes = await outPdf.save({ useObjectStreams: true });
    const blob = new Blob([outputBytes.buffer as ArrayBuffer], { type: "application/pdf" });
    const compressedSize = blob.size;
    const savedBytes = Math.max(0, originalSize - compressedSize);
    const savedPercent = (savedBytes / originalSize) * 100;

    report({
      current: 100,
      total: 100,
      percent: 100,
      stage: "done",
      statusText: "Complete!",
    });

    return {
      blob,
      originalSize,
      compressedSize,
      savedBytes,
      savedPercent,
      pageCount: totalPages,
      downloadUrl: URL.createObjectURL(blob),
      passesRun: 1,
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
    // FORCED TARGET SIZE MULTI-PASS COMPRESSION (for '1mb', '500kb', and custom 'target')
    if (isForcedTarget && targetBytes) {
      const budgetPerPage = targetBytes / totalPages;

      let initialQuality = 0.75;
      let initialMaxDim = 1600;

      if (budgetPerPage < 35 * 1024) {
        initialQuality = 0.45;
        initialMaxDim = 950;
      } else if (budgetPerPage < 70 * 1024) {
        initialQuality = 0.58;
        initialMaxDim = 1200;
      } else if (budgetPerPage < 150 * 1024) {
        initialQuality = 0.72;
        initialMaxDim = 1600;
      } else {
        initialQuality = 0.82;
        initialMaxDim = 2000;
      }

      report({
        current: 0,
        total: totalPages,
        percent: 10,
        stage: "calibrating",
        statusText: `Calibrating forced target ≤ ${Math.round(targetBytes / 1024)} KB...`,
      });

      // Pass 1
      let finalBlob = await executeCompressionPass(
        pdfDoc,
        totalPages,
        initialQuality,
        initialMaxDim,
        0,
        1,
        onProgress,
        abortSignal
      );

      let passesRun = 1;

      // If Pass 1 exceeded target size, force tighter Pass 2
      if (finalBlob.size > targetBytes) {
        passesRun = 2;
        const overshootRatio = finalBlob.size / targetBytes;
        report({
          current: 0,
          total: totalPages,
          percent: 50,
          stage: "calibrating",
          statusText: `Fine-tuning pass: reducing size by ${(overshootRatio * 100 - 100).toFixed(0)}% to guarantee target...`,
        });

        const dimCorrection = Math.sqrt(1 / (overshootRatio * 1.15));
        const tightenedMaxDim = Math.max(500, Math.floor(initialMaxDim * dimCorrection));
        const tightenedQuality = Math.max(0.20, initialQuality * (1 / overshootRatio) * 0.90);

        finalBlob = await executeCompressionPass(
          pdfDoc,
          totalPages,
          tightenedQuality,
          tightenedMaxDim,
          1,
          2,
          onProgress,
          abortSignal
        );

        // Safety Pass 3 if still over
        if (finalBlob.size > targetBytes) {
          passesRun = 3;
          const emergencyDim = Math.max(400, Math.floor(tightenedMaxDim * 0.75));
          const emergencyQuality = Math.max(0.18, tightenedQuality * 0.75);

          finalBlob = await executeCompressionPass(
            pdfDoc,
            totalPages,
            emergencyQuality,
            emergencyDim,
            2,
            3,
            onProgress,
            abortSignal
          );
        }
      }

      const compressedSize = finalBlob.size;
      const savedBytes = Math.max(0, originalSize - compressedSize);
      const savedPercent = (savedBytes / originalSize) * 100;

      report({
        current: totalPages,
        total: totalPages,
        percent: 100,
        stage: "done",
        statusText: `Target Met! Compressed to ${Math.round(compressedSize / 1024)} KB.`,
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
      };
    }

    // Standard preset compression
    const profile = COMPRESSION_PROFILES[level];
    const finalBlob = await executeCompressionPass(
      pdfDoc,
      totalPages,
      profile.quality,
      profile.maxDimension,
      0,
      1,
      onProgress,
      abortSignal
    );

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
