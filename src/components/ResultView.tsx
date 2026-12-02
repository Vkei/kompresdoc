"use client";

import React, { useEffect } from "react";
import confetti from "canvas-confetti";
import {
  Download,
  ExternalLink,
  RotateCcw,
  Sparkles,
  TrendingDown,
  CheckCircle,
  FileCheck,
  ShieldCheck
} from "lucide-react";
import { CompressResult } from "@/lib/pdf-compressor";
import { formatBytes } from "@/lib/utils";

interface ResultViewProps {
  result: CompressResult;
  fileName: string;
  onReset: () => void;
}

export function ResultView({ result, fileName, onReset }: ResultViewProps) {
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || (typeof document !== "undefined" && document.hidden)) {
      return;
    }

    // Fire short celebratory confetti on mount
    try {
      confetti({
        particleCount: 35,
        spread: 55,
        ticks: 80,
        decay: 0.92,
        origin: { y: 0.7 },
        colors: ["#10b981", "#14b8a6", "#06b6d4", "#f59e0b"],
      });
    } catch {
      // ignore
    }
  }, []);

  const downloadName = fileName.toLowerCase().endsWith(".pdf")
    ? fileName.replace(/\.pdf$/i, "-compressed.pdf")
    : `${fileName}-compressed.pdf`;

  const compressionRatioPercent = Math.max(
    2,
    Math.min(100, (result.compressedSize / result.originalSize) * 100)
  );

  return (
    <div className="w-full glass-panel rounded-3xl p-6 sm:p-10 space-y-8 animate-in fade-in zoom-in-95 duration-300">
      {/* Success / Target Status Header */}
      <div className="text-center space-y-2">
        {result.targetMet === false && result.targetBytes ? (
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold">
            <span>
              Could not reach {formatBytes(result.targetBytes)} target · Actual size: {formatBytes(result.compressedSize)}
            </span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
            <CheckCircle className="h-4 w-4" />
            <span>Compression Completed Successfully</span>
          </div>
        )}
        <h2 className="text-2xl sm:text-3xl font-bold text-zinc-100 tracking-tight">
          Your PDF is ready to download!
        </h2>
        <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto truncate" title={fileName}>
          {fileName}
        </p>
      </div>

      {/* Before / After Stats Card */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-6 rounded-2xl bg-zinc-950/60 border border-white/[0.06]">
        {/* Original */}
        <div className="flex flex-col items-center sm:items-start space-y-1 p-3">
          <span className="text-xs text-zinc-500 font-medium">Original File Size</span>
          <span className="text-xl sm:text-2xl font-bold font-mono text-zinc-400 line-through decoration-zinc-600">
            {formatBytes(result.originalSize)}
          </span>
          <span className="text-[11px] text-zinc-500">{result.pageCount} pages</span>
        </div>

        {/* Compressed */}
        <div className="flex flex-col items-center sm:items-start space-y-1 p-3 border-y sm:border-y-0 sm:border-x border-white/[0.06]">
          <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" />
            Optimized Size
          </span>
          <span className="text-2xl sm:text-3xl font-bold font-mono text-emerald-400">
            {formatBytes(result.compressedSize)}
          </span>
          <span className="text-[11px] text-emerald-500/80">
            Saved {formatBytes(result.savedBytes)}
          </span>
        </div>

        {/* Percentage Saved */}
        <div className="flex flex-col items-center sm:items-start space-y-1 p-3">
          <span className="text-xs text-zinc-400 font-medium flex items-center gap-1">
            <TrendingDown className="h-3.5 w-3.5 text-emerald-400" />
            Size Reduction
          </span>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-300">
              -{result.savedPercent.toFixed(1)}%
            </span>
          </div>
          <span className="text-[11px] text-zinc-500">
            {result.savedPercent > 0 ? "Significantly smaller" : "Optimized"}
          </span>
        </div>
      </div>

      {/* Visual Relative Comparison Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>Compressed vs Original Size</span>
          <span className="font-mono text-zinc-300">{compressionRatioPercent.toFixed(1)}% of original</span>
        </div>
        <div className="relative h-4 w-full bg-zinc-900 rounded-full overflow-hidden p-0.5 border border-white/[0.06]">
          <div
            className="h-full w-full origin-left bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-transform duration-500 shadow-sm shadow-emerald-500/50"
            style={{ transform: `scaleX(${compressionRatioPercent / 100})` }}
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <a
          href={result.downloadUrl}
          download={downloadName}
          className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-zinc-950 font-semibold text-sm tracking-tight flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          <Download className="h-4 w-4" />
          <span>Download Compressed PDF</span>
        </a>

        <a
          href={result.downloadUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300 hover:text-zinc-100 font-medium text-sm border border-white/[0.08] flex items-center justify-center gap-2 transition-colors"
        >
          <ExternalLink className="h-4 w-4" />
          <span>Preview in Browser</span>
        </a>

        <button
          onClick={onReset}
          className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-zinc-900/40 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 font-medium text-sm border border-white/[0.06] flex items-center justify-center gap-2 transition-colors"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Compress Another</span>
        </button>
      </div>

      <div className="flex items-center justify-center gap-1.5 text-xs text-zinc-500 pt-2 border-t border-white/[0.04]">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
        <span>Your file remained entirely on your device and was never uploaded anywhere.</span>
      </div>
    </div>
  );
}
