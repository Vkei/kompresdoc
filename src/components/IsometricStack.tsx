"use client";

import React, { useRef, useEffect, useState } from "react";
import { animate } from "animejs";
import { formatBytes } from "@/lib/utils";

interface IsometricStackProps {
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  label: string;
}

export function IsometricStack({
  originalSize,
  compressedSize,
  compressionRatio,
  label,
}: IsometricStackProps) {
  const ratio = Math.max(0.12, Math.min(1.0, compressionRatio));
  const targetStackHeight = Math.round(20 + ratio * 70);

  const [currentHeight, setCurrentHeight] = useState<number>(targetStackHeight);
  const compRef = useRef<HTMLDivElement>(null);
  const animValueRef = useRef({ h: targetStackHeight });
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    // Cancel any pending rAF before starting new animation
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);

    animate(animValueRef.current, {
      h: targetStackHeight,
      duration: 600,
      ease: "outElastic(1.1, 0.45)",
      onUpdate: () => {
        // Batch state updates to rAF to avoid excessive renders
        if (rafRef.current !== null) return;
        rafRef.current = requestAnimationFrame(() => {
          setCurrentHeight(Math.round(animValueRef.current.h));
          rafRef.current = null;
        });
      },
    });

    if (compRef.current) {
      animate(compRef.current, {
        scale: [0.97, 1],
        duration: 380,
        ease: "outBack(1.5)",
      });
    }

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [targetStackHeight]);

  const stackHeight = currentHeight;
  const numPaperLines = Math.max(3, Math.round((stackHeight / 90) * 12));

  return (
    <div
      ref={compRef}
      className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center select-none pointer-events-none"
    >
      {/* Vertical dual piston / guide rails */}
      <div className="absolute top-0 left-[35%] w-2.5 h-36 bg-gradient-to-r from-zinc-400 via-zinc-200 to-zinc-500 rounded-full shadow-lg shadow-black/60" />
      <div className="absolute top-0 left-[62%] w-2.5 h-36 bg-gradient-to-r from-zinc-400 via-zinc-200 to-zinc-500 rounded-full shadow-lg shadow-black/60" />

      {/* SVG Isometric Box & Paper Stack */}
      <svg
        viewBox="0 0 280 280"
        className="w-full h-full overflow-visible"
        style={{ filter: "drop-shadow(0 20px 28px rgba(0,0,0,0.75))" }}
      >
        <defs>
          <linearGradient id="topFaceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2c3345" />
            <stop offset="100%" stopColor="#181c26" />
          </linearGradient>
          <linearGradient id="leftFaceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#141821" />
            <stop offset="100%" stopColor="#0d1017" />
          </linearGradient>
          <linearGradient id="rightFaceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1f2533" />
            <stop offset="100%" stopColor="#121620" />
          </linearGradient>
          <linearGradient id="paperEdgeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#d1d5db" />
            <stop offset="50%" stopColor="#f3f4f6" />
            <stop offset="100%" stopColor="#9ca3af" />
          </linearGradient>
        </defs>

        {/* Isometric base shadow */}
        <polygon
          points="140,245 250,185 140,125 30,185"
          fill="rgba(0, 0, 0, 0.5)"
          className="blur-sm"
        />

        <g>
          {/* Base Plate / Platform */}
          <polygon points="140,230 240,175 140,120 40,175" fill="#090a0f" />
          <polygon points="40,175 140,230 140,238 40,183" fill="#050608" />
          <polygon points="140,230 240,175 240,183 140,238" fill="#0e1118" />

          {/* Paper Pages */}
          <polygon
            points={`40,${170 - stackHeight} 140,${225 - stackHeight} 140,225 40,170`}
            fill="url(#paperEdgeGrad)"
            stroke="#9ca3af"
            strokeWidth="0.5"
          />

          <polygon
            points={`140,${225 - stackHeight} 240,${170 - stackHeight} 240,170 140,225`}
            fill="#e5e7eb"
            stroke="#9ca3af"
            strokeWidth="0.5"
          />

          {/* Horizontal Paper Layer Lines */}
          {Array.from({ length: numPaperLines }).map((_, i) => {
            const yOffset = (stackHeight / (numPaperLines + 1)) * (i + 1);
            return (
              <g key={i} opacity="0.6">
                <line
                  x1="40"
                  y1={170 - yOffset}
                  x2="140"
                  y2={225 - yOffset}
                  stroke="#4b5563"
                  strokeWidth="0.75"
                />
                <line
                  x1="140"
                  y1={225 - yOffset}
                  x2="240"
                  y2={170 - yOffset}
                  stroke="#6b7280"
                  strokeWidth="0.75"
                />
              </g>
            );
          })}

          {/* Front text on the paper stack */}
          <g transform={`translate(90, ${210 - stackHeight / 2}) skewY(26)`}>
            <text
              x="0"
              y="0"
              fill="#111827"
              fontSize="16"
              fontWeight="900"
              fontFamily="monospace"
              letterSpacing="-0.5"
            >
              {formatBytes(compressedSize)}
            </text>
          </g>

          {/* Top Compactor Press Block */}
          <g transform={`translate(0, ${-stackHeight})`}>
            <polygon points="40,150 140,205 140,225 40,170" fill="url(#leftFaceGrad)" />
            <polygon points="140,205 240,150 240,170 140,225" fill="url(#rightFaceGrad)" />
            <polygon
              points="140,150 240,95 140,40 40,95"
              fill="url(#topFaceGrad)"
              stroke="rgba(255,255,255,0.15)"
              strokeWidth="1"
            />
          </g>
        </g>
      </svg>
    </div>
  );
}
