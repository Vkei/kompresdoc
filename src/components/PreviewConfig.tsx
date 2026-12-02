"use client";

import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { animate } from "animejs";
import {
  FileText,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Target,
  Zap,
  ShieldCheck,
  CheckCircle2
} from "lucide-react";
import {
  CompressionLevel,
  COMPRESSION_PROFILES,
  TARGET_PRESETS_KB,
  PdfMetadata,
} from "@/lib/pdf-compressor";
import { formatBytes } from "@/lib/utils";
import { RadialSelector, RadialMode } from "./RadialSelector";
import { IsometricStack } from "./IsometricStack";

interface PreviewConfigProps {
  metadata: PdfMetadata;
  onStartCompress: (level: CompressionLevel, targetBytes?: number) => void;
  onReset: () => void;
  isProcessing: boolean;
}

export function PreviewConfig({
  metadata,
  onStartCompress,
  onReset,
  isProcessing,
}: PreviewConfigProps) {
  const [selectedMode, setSelectedMode] = useState<RadialMode>("strong");

  // Compute stable defaults once from metadata (useMemo guards re-computation)
  const { defaultTargetKb, defaultUnit, defaultInputValue } = useMemo(() => {
    const kb = Math.max(50, Math.round((metadata.fileSize * 0.19) / 1024));
    const unit: "KB" | "MB" = kb >= 1024 ? "MB" : "KB";
    const input = unit === "MB" ? (kb / 1024).toFixed(2) : kb.toString();
    return { defaultTargetKb: kb, defaultUnit: unit, defaultInputValue: input };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally runs once on mount

  const [targetKb, setTargetKb] = useState<number>(defaultTargetKb);
  const [targetUnit, setTargetUnit] = useState<"KB" | "MB">(defaultUnit);
  const [targetInputValue, setTargetInputValue] = useState<string>(defaultInputValue);

  const headlineTargetRef = useRef<HTMLSpanElement>(null);
  const watermarkRef = useRef<HTMLSpanElement>(null);

  const calculatedSizes = useMemo(() => {
    const orig = metadata.fileSize;
    return {
      original: orig,
      light: Math.min(orig, Math.round(orig * COMPRESSION_PROFILES.light.defaultRatio)),
      balanced: Math.min(orig, Math.round(orig * COMPRESSION_PROFILES.balanced.defaultRatio)),
      strong: Math.min(orig, Math.round(orig * COMPRESSION_PROFILES.strong.defaultRatio)),
      "1mb": 1024 * 1024,
      "500kb": 500 * 1024,
      extreme: Math.min(orig, Math.round(orig * COMPRESSION_PROFILES.extreme.defaultRatio)),
      target: targetKb * 1024,
    } as Record<RadialMode, number>;
  }, [metadata.fileSize, targetKb]);

  const currentCompressedSize =
    selectedMode === "1mb"
      ? 1024 * 1024
      : selectedMode === "500kb"
      ? 500 * 1024
      : selectedMode === "target"
      ? targetKb * 1024
      : calculatedSizes[selectedMode] || metadata.fileSize;

  const currentRatio = currentCompressedSize / metadata.fileSize;

  // Anime.js animation for headline number and watermark on mode change
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isHidden = typeof document !== "undefined" && document.hidden;

    if (prefersReducedMotion || isHidden) {
      if (watermarkRef.current) {
        watermarkRef.current.style.opacity = "0.05";
        watermarkRef.current.style.transform = "translateY(0px)";
      }
      return;
    }

    let headAnim: ReturnType<typeof animate> | null = null;
    if (headlineTargetRef.current) {
      headlineTargetRef.current.style.willChange = "transform";
      headAnim = animate(headlineTargetRef.current, {
        scale: [1.14, 1],
        duration: 450,
        ease: "outElastic(1.2, 0.5)",
        onComplete: () => {
          if (headlineTargetRef.current) headlineTargetRef.current.style.willChange = "auto";
        },
      });
    }

    let wmAnim: ReturnType<typeof animate> | null = null;
    if (watermarkRef.current) {
      watermarkRef.current.style.willChange = "transform, opacity";
      wmAnim = animate(watermarkRef.current, {
        opacity: [0, 0.05],
        translateY: [20, 0],
        duration: 500,
        ease: "outQuad",
        onComplete: () => {
          if (watermarkRef.current) watermarkRef.current.style.willChange = "auto";
        },
      });
    }

    return () => {
      if (headAnim) headAnim.pause();
      if (wmAnim) wmAnim.pause();
      if (headlineTargetRef.current) headlineTargetRef.current.style.willChange = "auto";
      if (watermarkRef.current) watermarkRef.current.style.willChange = "auto";
    };
  }, [selectedMode, currentCompressedSize]);

  const handleTargetInputChange = (val: string) => {
    setTargetInputValue(val);
    const num = parseFloat(val);
    if (!isNaN(num) && num > 0) {
      // No floor clamping — user is in control; compression handles edge cases
      const kb = targetUnit === "MB" ? Math.round(num * 1024) : Math.round(num);
      if (kb >= 1) setTargetKb(kb);
    }
  };

  const handleUnitToggle = (unit: "KB" | "MB") => {
    const displayedVal =
      selectedMode === "1mb"
        ? "1.0"
        : selectedMode === "500kb"
        ? "500"
        : targetInputValue;

    setTargetUnit(unit);
    setTargetInputValue(displayedVal);

    const num = parseFloat(displayedVal);
    if (!isNaN(num) && num > 0) {
      const kb = unit === "MB" ? Math.round(num * 1024) : Math.round(num);
      if (kb >= 1) setTargetKb(kb);
    }
  };

  const selectModeSynced = useCallback((mode: RadialMode) => {
    setSelectedMode(mode);
    if (mode === "1mb") {
      setTargetKb(1024);
      setTargetUnit("MB");
      setTargetInputValue("1.0");
    } else if (mode === "500kb") {
      setTargetKb(500);
      setTargetUnit("KB");
      setTargetInputValue("500");
    }
  }, []);

  // Direct compression execution helper
  const executeCompressionForMode = useCallback((mode: RadialMode, overrideTargetKb?: number) => {
    let targetBytes: number | undefined = undefined;
    if (mode === "1mb") {
      targetBytes = 1024 * 1024;
    } else if (mode === "500kb") {
      targetBytes = 500 * 1024;
    } else if (mode === "target") {
      targetBytes = (overrideTargetKb ?? targetKb) * 1024;
    } else if (
      mode === "light" ||
      mode === "balanced" ||
      mode === "strong" ||
      mode === "extreme"
    ) {
      targetBytes = calculatedSizes[mode];
    }
    onStartCompress(mode as CompressionLevel, targetBytes);
  }, [targetKb, calculatedSizes, onStartCompress]);

  // Click once to select, click second time to run!
  const handleShortcutClick = useCallback((mode: RadialMode) => {
    if (selectedMode === mode) {
      executeCompressionForMode(mode);
    } else {
      selectModeSynced(mode);
    }
  }, [selectedMode, executeCompressionForMode, selectModeSynced]);

  const handlePresetClick = (kb: number) => {
    const targetModeToSet: RadialMode = kb === 1024 ? "1mb" : kb === 500 ? "500kb" : "target";
    const isAlreadyThisExactPreset =
      selectedMode === targetModeToSet &&
      (targetModeToSet !== "target" || targetKb === kb);

    setTargetKb(kb);

    if (isAlreadyThisExactPreset) {
      // Clicked second time on active preset -> execute with exact kb!
      executeCompressionForMode(targetModeToSet, kb);
    } else {
      if (kb === 1024) {
        setTargetUnit("MB");
        setTargetInputValue("1.0");
        setSelectedMode("1mb");
      } else if (kb === 500) {
        setTargetUnit("KB");
        setTargetInputValue("500");
        setSelectedMode("500kb");
      } else {
        if (kb >= 1024) {
          setTargetUnit("MB");
          setTargetInputValue(parseFloat((kb / 1024).toFixed(2)).toString());
        } else {
          setTargetUnit("KB");
          setTargetInputValue(kb.toString());
        }
        setSelectedMode("target");
      }
    }
  };

  const handleStart = () => {
    executeCompressionForMode(selectedMode);
  };

  const watermarkText =
    selectedMode === "1mb"
      ? "1 MB"
      : selectedMode === "500kb"
      ? "500 KB"
      : selectedMode.toUpperCase();

  return (
    <div className="relative w-full overflow-hidden rounded-3xl glass-panel p-6 sm:p-10 space-y-8 animate-in fade-in duration-300">
      {/* Huge Embossed Watermark in Background with Anime.js transition */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden">
        <span
          ref={watermarkRef}
          className="text-[120px] sm:text-[180px] lg:text-[220px] font-black tracking-tighter text-white uppercase italic opacity-[0.05]"
        >
          {watermarkText}
        </span>
      </div>

      {/* Top Bar: Change File and Document Info */}
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-center text-emerald-400 shrink-0">
            <FileText className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-zinc-100 truncate max-w-[260px] sm:max-w-md" title={metadata.fileName}>
                {metadata.fileName}
              </h3>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                {metadata.pageCount} {metadata.pageCount === 1 ? "page" : "pages"}
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              Original: <strong className="text-zinc-200 font-mono">{formatBytes(metadata.fileSize)}</strong>
            </p>
          </div>
        </div>

        <button
          onClick={onReset}
          disabled={isProcessing}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200 rounded-xl bg-zinc-900/60 hover:bg-zinc-800 border border-white/[0.06] transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Change File</span>
        </button>
      </div>

      {/* Quick Force Shortcut Banner with Click-Twice Support */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 p-3 rounded-2xl bg-zinc-900/50 border border-white/[0.06]">
        <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5 text-emerald-400" />
          Click Twice to Run:
        </span>

        <button
          onClick={() => handleShortcutClick("1mb")}
          onDoubleClick={() => executeCompressionForMode("1mb")}
          title="Click to select · Click again to compress immediately"
          className={`group flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-[transform,background-color,border-color,color] cursor-pointer ${
            selectedMode === "1mb"
              ? "bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/30 scale-105 ring-2 ring-emerald-300"
              : "bg-zinc-800/80 hover:bg-zinc-700 text-zinc-200 border border-white/10"
          }`}
        >
          <span>⚡ Force to ≤ 1 MB</span>
          {selectedMode === "1mb" ? (
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-zinc-950/20 font-black">
              Click to Run ↵
            </span>
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 opacity-40 group-hover:opacity-100" />
          )}
        </button>

        <button
          onClick={() => handleShortcutClick("500kb")}
          onDoubleClick={() => executeCompressionForMode("500kb")}
          title="Click to select · Click again to compress immediately"
          className={`group flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-[transform,background-color,border-color,color] cursor-pointer ${
            selectedMode === "500kb"
              ? "bg-emerald-500 text-zinc-950 shadow-lg shadow-emerald-500/30 scale-105 ring-2 ring-emerald-300"
              : "bg-zinc-800/80 hover:bg-zinc-700 text-zinc-200 border border-white/10"
          }`}
        >
          <span>⚡ Force to ≤ 500 KB</span>
          {selectedMode === "500kb" ? (
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-zinc-950/20 font-black">
              Click to Run ↵
            </span>
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 opacity-40 group-hover:opacity-100" />
          )}
        </button>

        <button
          onClick={() => handleShortcutClick("target")}
          onDoubleClick={() => executeCompressionForMode("target")}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
            selectedMode === "target"
              ? "bg-zinc-700 text-zinc-100 border border-emerald-500/50"
              : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
          }`}
        >
          <Target className="h-3.5 w-3.5 text-zinc-400" />
          <span>Custom Target</span>
        </button>
      </div>

      {/* MASSIVE HEADLINE (8.4 MB → 1.6 MB) with Anime.js spring scale */}
      <div className="relative z-10 text-center py-2 space-y-1">
        <div className="inline-flex items-center justify-center gap-3 sm:gap-6 flex-wrap">
          <span className="text-3xl sm:text-5xl lg:text-6xl font-black font-mono tracking-tight text-zinc-300 [text-shadow:0_8px_16px_rgba(0,0,0,0.8)]">
            {formatBytes(metadata.fileSize)}
          </span>
          <span className="text-2xl sm:text-4xl lg:text-5xl font-black text-zinc-500">
            →
          </span>
          <span
            ref={headlineTargetRef}
            className="inline-block text-3xl sm:text-5xl lg:text-6xl font-black font-mono tracking-tight text-emerald-400 [text-shadow:0_0_24px_rgba(52,211,153,0.45)]"
          >
            {formatBytes(currentCompressedSize)}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-zinc-400 font-medium">
          {selectedMode === "1mb" ? (
            <span className="text-emerald-400 font-semibold">
              Strict Multi-Pass Limit: Guaranteed strictly ≤ 1.0 MB (1024 KB)
            </span>
          ) : selectedMode === "500kb" ? (
            <span className="text-emerald-400 font-semibold">
              Strict Multi-Pass Limit: Guaranteed strictly ≤ 500 KB
            </span>
          ) : selectedMode === "target" ? (
            <span className="text-emerald-400 font-semibold">
              Target: {formatBytes(currentCompressedSize)} · Strict Multi-Pass Limit
            </span>
          ) : (
            <span>
              {COMPRESSION_PROFILES[selectedMode as CompressionLevel]?.dpiNote || "Optimized compression"}
            </span>
          )}
        </p>
      </div>

      {/* Center Stage: Isometric 3D Stack + Radial Segmented Glass Dial */}
      <div className="relative z-10 flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-14 py-4">
        {/* Left: Physical Isometric Box Stack */}
        <div className="flex flex-col items-center">
          <IsometricStack
            originalSize={metadata.fileSize}
            compressedSize={currentCompressedSize}
            compressionRatio={currentRatio}
            label={selectedMode}
          />
          <span className="text-[11px] font-mono text-zinc-500 -mt-2">
            Dynamic Document Volume
          </span>
        </div>

        {/* Right: Radial Segmented Dial with Anime.js glass physics & double-click run */}
        <div className="flex flex-col items-center">
          <RadialSelector
            originalSize={metadata.fileSize}
            selectedMode={selectedMode}
            targetBytes={targetKb * 1024}
            onSelectMode={(mode) => selectModeSynced(mode)}
            onTriggerCompress={(mode) => executeCompressionForMode(mode)}
            calculatedSizes={calculatedSizes}
          />
        </div>
      </div>

      {/* TARGET SIZE CONTROL PANEL */}
      <div
        className={`relative z-10 p-5 sm:p-6 rounded-2xl transition-colors duration-300
          ${
            selectedMode === "target" || selectedMode === "1mb" || selectedMode === "500kb"
              ? "bg-zinc-950/80 border-2 border-emerald-500/50 shadow-2xl shadow-emerald-500/10"
              : "bg-zinc-900/40 border border-white/[0.06] hover:border-white/10"
          }
        `}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl ${selectedMode === "target" || selectedMode === "1mb" || selectedMode === "500kb" ? "bg-emerald-500 text-zinc-950" : "bg-zinc-800 text-zinc-400"}`}>
              <Target className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-zinc-100">
                  Target Size Compressor
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Strict Force Mode
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Multi-pass engine automatically re-calibrates until the output is strictly below your limit.
              </p>
            </div>
          </div>

          {/* Target Input with Unit Switcher */}
          <div className="flex items-center gap-2">
            <div className="relative flex items-center bg-zinc-900 border border-white/10 rounded-xl overflow-hidden focus-within:border-emerald-500">
              <input
                type="number"
                step={targetUnit === "MB" ? "0.1" : "1"}
                min={targetUnit === "MB" ? "0.01" : "1"}
                max={targetUnit === "MB" ? "9999" : "9999999"}
                value={
                  selectedMode === "1mb"
                    ? "1.0"
                    : selectedMode === "500kb"
                    ? "500"
                    : targetInputValue
                }
                onChange={(e) => {
                  handleTargetInputChange(e.target.value);
                  setSelectedMode("target");
                }}
                className="w-28 px-3 py-2 bg-transparent text-sm font-mono font-bold text-zinc-100 focus:outline-none"
              />
              <div className="flex border-l border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    handleUnitToggle("MB");
                    setSelectedMode("target");
                  }}
                  className={`px-2.5 py-2 text-xs font-bold transition-colors ${
                    (selectedMode === "1mb" || (selectedMode !== "500kb" && targetUnit === "MB"))
                      ? "bg-emerald-500 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  MB
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleUnitToggle("KB");
                    setSelectedMode("target");
                  }}
                  className={`px-2.5 py-2 text-xs font-bold transition-colors ${
                    (selectedMode === "500kb" || (selectedMode !== "1mb" && targetUnit === "KB"))
                      ? "bg-emerald-500 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  KB
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Presets Chips with Click-Twice run */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.04]">
          <span className="text-xs text-zinc-500 mr-1">Quick Limits:</span>
          {TARGET_PRESETS_KB.map((kb) => {
            const isMatch =
              (selectedMode === "1mb" && kb === 1024) ||
              (selectedMode === "500kb" && kb === 500) ||
              (selectedMode === "target" && targetKb === kb);

            return (
              <button
                key={kb}
                type="button"
                onClick={() => handlePresetClick(kb)}
                onDoubleClick={() => {
                  setTargetKb(kb);
                  const mode = kb === 1024 ? "1mb" : kb === 500 ? "500kb" : "target";
                  if (kb === 1024) {
                    setTargetUnit("MB");
                    setTargetInputValue("1.0");
                  } else if (kb === 500) {
                    setTargetUnit("KB");
                    setTargetInputValue("500");
                  }
                  setSelectedMode(mode);
                  executeCompressionForMode(mode, kb);
                }}
                title="Click to select · Click again to compress immediately"
                className={`px-3 py-1 rounded-xl text-xs font-mono font-semibold transition-[transform,background-color,border-color,color] cursor-pointer
                  ${
                    isMatch
                      ? "bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/30 scale-105 ring-2 ring-emerald-300"
                      : "bg-zinc-900/80 text-zinc-300 border border-white/[0.08] hover:bg-zinc-800 hover:border-white/20"
                  }
                `}
              >
                {kb >= 1024 ? `${parseFloat((kb / 1024).toFixed(1))} MB` : `${kb} KB`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Action Button */}
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-white/[0.06]">
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>100% In-Browser • Zero upload latency • No quality loss on text</span>
        </div>

        <button
          onClick={handleStart}
          disabled={isProcessing}
          className="w-full sm:w-auto px-10 py-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400 hover:from-emerald-400 hover:to-teal-300 text-zinc-950 font-black text-base tracking-tight flex items-center justify-center gap-3 shadow-xl shadow-emerald-500/30 transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
        >
          <Sparkles className="h-5 w-5" />
          <span>
            {selectedMode === "1mb"
              ? "Compress & Force to ≤ 1 MB"
              : selectedMode === "500kb"
              ? "Compress & Force to ≤ 500 KB"
              : `Compress to ${formatBytes(currentCompressedSize)}`}
          </span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
