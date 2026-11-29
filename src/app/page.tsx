"use client";

import React, { useState, useRef } from "react";
import { Header } from "@/components/Header";
import { DropZone } from "@/components/DropZone";
import { PreviewConfig } from "@/components/PreviewConfig";
import { ProgressView } from "@/components/ProgressView";
import { ResultView } from "@/components/ResultView";
import {
  inspectPdf,
  compressPdf,
  CompressionLevel,
  PdfMetadata,
  ProgressState,
  CompressResult,
} from "@/lib/pdf-compressor";
import {
  ShieldCheck,
  Zap,
  Lock,
  FileCheck2,
  HardDriveDownload,
  AlertCircle
} from "lucide-react";

type AppStep = "idle" | "config" | "processing" | "result";

export default function Home() {
  const [step, setStep] = useState<AppStep>("idle");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [metadata, setMetadata] = useState<PdfMetadata | null>(null);
  const [isInspecting, setIsInspecting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [progress, setProgress] = useState<ProgressState>({
    current: 0,
    total: 0,
    percent: 0,
    stage: "analyzing",
    statusText: "",
  });

  const [result, setResult] = useState<CompressResult | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleFileSelect = async (file: File) => {
    setErrorMessage(null);
    setIsInspecting(true);
    setSelectedFile(file);

    try {
      const meta = await inspectPdf(file);
      setMetadata(meta);
      setStep("config");
    } catch (err: unknown) {
      const error = err as Error;
      setErrorMessage(error.message || "Could not read this PDF document.");
      setStep("idle");
      setSelectedFile(null);
    } finally {
      setIsInspecting(false);
    }
  };

  const handleStartCompress = async (level: CompressionLevel, targetBytes?: number) => {
    if (!selectedFile) return;

    setErrorMessage(null);
    setStep("processing");

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const compressRes = await compressPdf(selectedFile, {
        level,
        targetBytes,
        abortSignal: abortController.signal,
        onProgress: (p) => setProgress(p),
      });

      setResult(compressRes);
      setStep("result");
    } catch (err: unknown) {
      const error = err as Error;
      if (abortController.signal.aborted) {
        setStep("config");
      } else {
        setErrorMessage(error.message || "An unexpected error occurred during compression.");
        setStep("config");
      }
    } finally {
      abortControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setStep("config");
  };

  const handleReset = () => {
    if (result?.downloadUrl) {
      URL.revokeObjectURL(result.downloadUrl);
    }
    setStep("idle");
    setSelectedFile(null);
    setMetadata(null);
    setResult(null);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-100">
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 flex flex-col items-center">
        {/* Error notification banner */}
        {errorMessage && (
          <div className="w-full mb-8 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs sm:text-sm flex items-center gap-3 animate-in fade-in duration-200">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-400" />
            <div className="flex-1">{errorMessage}</div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-rose-400 hover:text-rose-200 font-semibold text-xs"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Step 1: Idle Dropzone */}
        {step === "idle" && (
          <div className="w-full space-y-12">
            <div className="text-center space-y-3 max-w-xl mx-auto">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-zinc-100">
                Compress PDFs in seconds.{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
                  100% Offline.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
                Shrink your PDFs directly in your browser. No files leave your device, no signup required, no file size caps.
              </p>
            </div>

            <DropZone onFileSelect={handleFileSelect} isLoading={isInspecting} />

            {/* Feature Highlights Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6">
              <div className="glass-card rounded-2xl p-5 space-y-2">
                <div className="h-8 w-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <Lock className="h-4 w-4" />
                </div>
                <h4 className="text-sm font-semibold text-zinc-200">100% Private</h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Every byte is rendered and compressed in memory inside your browser. No cloud upload.
                </p>
              </div>

              <div className="glass-card rounded-2xl p-5 space-y-2">
                <div className="h-8 w-8 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
                  <Zap className="h-4 w-4" />
                </div>
                <h4 className="text-sm font-semibold text-zinc-200">Adaptive Presets</h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Choose Balanced, Extreme, or target an exact size like 100KB, 200KB, or 500KB.
                </p>
              </div>

              <div className="glass-card rounded-2xl p-5 space-y-2">
                <div className="h-8 w-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                  <FileCheck2 className="h-4 w-4" />
                </div>
                <h4 className="text-sm font-semibold text-zinc-200">No Watermarks</h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Clean, production-grade output. No unwanted labels or promotional stamps added.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Config & Inspection */}
        {step === "config" && metadata && (
          <PreviewConfig
            metadata={metadata}
            onStartCompress={handleStartCompress}
            onReset={handleReset}
            isProcessing={false}
          />
        )}

        {/* Step 3: Processing */}
        {step === "processing" && (
          <ProgressView
            progress={progress}
            onCancel={handleCancel}
            fileName={selectedFile?.name || "document.pdf"}
          />
        )}

        {/* Step 4: Result */}
        {step === "result" && result && (
          <ResultView
            result={result}
            fileName={selectedFile?.name || "document.pdf"}
            onReset={handleReset}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-white/[0.04] py-6 text-center text-xs text-zinc-500">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>KompresDoc • Client-Side PDF Optimization</span>
          <span className="flex items-center gap-1">
            Inspired by <strong className="text-zinc-400 font-medium">Flipfile</strong> &amp; <strong className="text-zinc-400 font-medium">ToolAdda</strong>
          </span>
        </div>
      </footer>
    </div>
  );
}
