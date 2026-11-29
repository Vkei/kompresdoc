"use client";

import React from "react";
import { ShieldCheck, FileText, Sparkles } from "lucide-react";

export function Header() {
  return (
    <header className="w-full border-b border-white/[0.06] bg-zinc-950/60 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 p-[1px] shadow-lg shadow-emerald-500/20">
            <div className="h-full w-full bg-zinc-950 rounded-[11px] flex items-center justify-center">
              <FileText className="h-4 w-4 text-emerald-400" />
            </div>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-zinc-100 text-base tracking-tight">
                KompresDoc
              </span>
              <span className="text-[10px] font-medium tracking-wide uppercase px-1.5 py-0.5 rounded-md bg-white/[0.06] text-zinc-400 border border-white/[0.05]">
                v1.0
              </span>
            </div>
            <span className="text-xs text-zinc-500 hidden sm:inline">
              High-Performance Client-Side PDF Compressor
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="hidden sm:inline">100% Offline &amp; Private</span>
            <span className="sm:hidden">Private</span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-xs text-zinc-400 px-3 py-1.5 rounded-lg bg-zinc-900/60 border border-white/[0.05]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>Zero Cloud Uploads</span>
          </div>
        </div>
      </div>
    </header>
  );
}
