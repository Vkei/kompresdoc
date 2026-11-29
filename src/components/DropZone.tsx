"use client";

import React, { useRef, useState } from "react";
import { UploadCloud, FileUp, Sparkles, ShieldCheck, Zap } from "lucide-react";
import { formatBytes } from "@/lib/utils";

interface DropZoneProps {
  onFileSelect: (file: File) => void;
  isLoading?: boolean;
}

export function DropZone({ onFileSelect, isLoading }: DropZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      validateAndPassFile(files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      validateAndPassFile(files[0]);
    }
  };

  const validateAndPassFile = (file: File) => {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      alert("Please upload a valid PDF document (.pdf).");
      return;
    }
    onFileSelect(file);
  };

  return (
    <div className="w-full flex flex-col items-center">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileInput}
        accept="application/pdf"
        className="hidden"
      />

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`group relative w-full cursor-pointer rounded-3xl p-10 sm:p-14 transition-all duration-300 flex flex-col items-center justify-center text-center
          ${
            isDragOver
              ? "bg-zinc-900/90 border-emerald-500/80 glow-ring scale-[1.01]"
              : "glass-panel hover:bg-zinc-900/70 hover:border-white/20"
          }
        `}
      >
        {/* Subtle background ambient radial gradient */}
        <div className="absolute inset-0 bg-radial from-emerald-500/5 via-transparent to-transparent rounded-3xl pointer-events-none" />

        {/* Central interactive icon circle */}
        <div
          className={`relative mb-6 h-20 w-20 sm:h-24 sm:w-24 rounded-2xl flex items-center justify-center transition-all duration-300
            ${
              isDragOver
                ? "bg-emerald-500 text-zinc-950 scale-110 shadow-lg shadow-emerald-500/30"
                : "bg-zinc-900/90 text-emerald-400 border border-white/10 group-hover:scale-105 group-hover:border-emerald-500/30 group-hover:text-emerald-300"
            }
          `}
        >
          <UploadCloud className="h-9 w-9 sm:h-11 sm:w-11 transition-transform duration-300 group-hover:-translate-y-1" />
        </div>

        <h3 className="text-xl sm:text-2xl font-semibold text-zinc-100 tracking-tight mb-2">
          Drop your PDF here, or{" "}
          <span className="text-emerald-400 group-hover:underline underline-offset-4">browse</span>
        </h3>

        <p className="text-sm text-zinc-400 max-w-md mb-6 leading-relaxed">
          Compress heavy documents, scans, slides, and job applications without losing readable clarity.
        </p>

        {/* Badges / Guarantees */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-xs text-zinc-400 pt-4 border-t border-white/[0.06] w-full max-w-lg">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>100% In-Browser</span>
          </div>
          <span className="text-zinc-600">•</span>
          <div className="flex items-center gap-1.5">
            <Zap className="h-4 w-4 text-amber-400" />
            <span>Instant Processing</span>
          </div>
          <span className="text-zinc-600">•</span>
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-teal-400" />
            <span>No Watermarks</span>
          </div>
        </div>
      </div>
    </div>
  );
}
