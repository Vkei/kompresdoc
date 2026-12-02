"use client";

import React from "react";
import { Loader2, XCircle, FileText } from "lucide-react";
import { ProgressState } from "@/lib/pdf-compressor";

interface ProgressViewProps {
  progress: ProgressState;
  onCancel: () => void;
  fileName: string;
}

export function ProgressView({ progress, onCancel, fileName }: ProgressViewProps) {
  return (
    <div className="w-full glass-panel rounded-3xl p-8 sm:p-12 text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
      {/* Animated Spinner & Icon */}
      <div className="relative mx-auto h-20 w-20 flex items-center justify-center">
        <div className="absolute inset-0 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin" />
        <FileText className="h-8 w-8 text-emerald-400" />
      </div>

      <div className="space-y-2 max-w-md mx-auto">
        <h3 className="text-xl font-semibold text-zinc-100">
          Compressing Document
        </h3>
        <p className="text-xs text-zinc-400 truncate max-w-xs sm:max-w-md mx-auto" title={fileName}>
          {fileName}
        </p>
      </div>

      {/* Progress Bar */}
      <div className="max-w-md mx-auto space-y-2">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span className="font-medium text-emerald-400">{progress.statusText}</span>
          <span className="font-mono font-semibold text-zinc-200">{progress.percent}%</span>
        </div>

        <div className="h-2.5 w-full bg-zinc-900 rounded-full overflow-hidden p-0.5 border border-white/[0.06]">
          <div
            className="h-full w-full origin-left bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-transform duration-300 shadow-sm shadow-emerald-500/50"
            style={{ transform: `scaleX(${Math.max(0.04, Math.min(1, progress.percent / 100))})` }}
          />
        </div>
      </div>

      {/* Cancel Button */}
      <div className="pt-2">
        <button
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-200 bg-zinc-900/60 hover:bg-zinc-800/80 border border-white/[0.06] transition-colors"
        >
          <XCircle className="h-3.5 w-3.5" />
          <span>Cancel Compression</span>
        </button>
      </div>
    </div>
  );
}
