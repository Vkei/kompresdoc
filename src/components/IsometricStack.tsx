"use client";

import React, { useRef, useEffect } from "react";
import { animate } from "animejs";
import { formatBytes } from "@/lib/utils";

interface IsometricStackProps {
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  label: string;
}

const MAX_PAPER_LINES = 12;

export const IsometricStack = React.memo(function IsometricStack({
  originalSize,
  compressedSize,
  compressionRatio,
  label,
}: IsometricStackProps) {
  const ratio = Math.max(0.12, Math.min(1.0, compressionRatio));
  const targetStackHeight = Math.round(20 + ratio * 70);

  const compRef = useRef<HTMLDivElement>(null);
  const animValueRef = useRef({ h: targetStackHeight });
  const leftPaperRef = useRef<SVGPolygonElement>(null);
  const rightPaperRef = useRef<SVGPolygonElement>(null);
  const textGroupRef = useRef<SVGGElement>(null);
  const topPressRef = useRef<SVGGElement>(null);
  const lineGroupRefs = useRef<(SVGGElement | null)[]>([]);
  const leftLineRefs = useRef<(SVGLineElement | null)[]>([]);
  const rightLineRefs = useRef<(SVGLineElement | null)[]>([]);

  const applyHeightToDom = (h: number) => {
    const stackHeight = Math.round(h);
    if (leftPaperRef.current) {
      leftPaperRef.current.setAttribute(
        "points",
        `40,${170 - stackHeight} 140,${225 - stackHeight} 140,225 40,170`
      );
    }
    if (rightPaperRef.current) {
      rightPaperRef.current.setAttribute(
        "points",
        `140,${225 - stackHeight} 240,${170 - stackHeight} 240,170 140,225`
      );
    }
    if (textGroupRef.current) {
      textGroupRef.current.setAttribute(
        "transform",
        `translate(90, ${210 - stackHeight / 2}) skewY(26)`
      );
    }
    if (topPressRef.current) {
      topPressRef.current.setAttribute("transform", `translate(0, ${-stackHeight})`);
    }
    const numPaperLines = Math.max(3, Math.round((stackHeight / 90) * MAX_PAPER_LINES));
    for (let i = 0; i < MAX_PAPER_LINES; i++) {
      const grp = lineGroupRefs.current[i];
      if (!grp) continue;
      if (i < numPaperLines) {
        const yOffset = (stackHeight / (numPaperLines + 1)) * (i + 1);
        grp.setAttribute("opacity", "0.6");
        const l1 = leftLineRefs.current[i];
        const l2 = rightLineRefs.current[i];
        if (l1) {
          l1.setAttribute("y1", String(170 - yOffset));
          l1.setAttribute("y2", String(225 - yOffset));
        }
        if (l2) {
          l2.setAttribute("y1", String(225 - yOffset));
          l2.setAttribute("y2", String(170 - yOffset));
        }
      } else {
        grp.setAttribute("opacity", "0");
      }
    }
  };

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isHidden = typeof document !== "undefined" && document.hidden;

    if (prefersReducedMotion || isHidden) {
      animValueRef.current.h = targetStackHeight;
      applyHeightToDom(targetStackHeight);
      return;
    }

    const heightAnim = animate(animValueRef.current, {
      h: targetStackHeight,
      duration: 600,
      ease: "outElastic(1.1, 0.45)",
      onUpdate: () => {
        applyHeightToDom(animValueRef.current.h);
      },
    });

    let compAnim: ReturnType<typeof animate> | null = null;
    if (compRef.current) {
      compRef.current.style.willChange = "transform";
      compAnim = animate(compRef.current, {
        scale: [0.97, 1],
        duration: 380,
        ease: "outBack(1.5)",
        onComplete: () => {
          if (compRef.current) compRef.current.style.willChange = "auto";
        },
      });
    }

    return () => {
      heightAnim.pause();
      if (compAnim) compAnim.pause();
      if (compRef.current) compRef.current.style.willChange = "auto";
    };
  }, [targetStackHeight]);

  const initialHeight = animValueRef.current.h;
  const initialNumLines = Math.max(3, Math.round((initialHeight / 90) * MAX_PAPER_LINES));

  return (
    <div
      ref={compRef}
      className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center select-none pointer-events-none"
    >
      {/* Vertical dual piston / guide rails */}
      <div className="absolute top-0 left-[35%] w-2.5 h-36 bg-gradient-to-r from-zinc-400 via-zinc-200 to-zinc-500 rounded-full" />
      <div className="absolute top-0 left-[62%] w-2.5 h-36 bg-gradient-to-r from-zinc-400 via-zinc-200 to-zinc-500 rounded-full" />

      {/* SVG Isometric Box & Paper Stack */}
      <svg
        viewBox="0 0 280 280"
        className="w-full h-full overflow-visible"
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
          fill="rgba(0, 0, 0, 0.35)"
        />

        <g>
          {/* Base Plate / Platform */}
          <polygon points="140,230 240,175 140,120 40,175" fill="#090a0f" />
          <polygon points="40,175 140,230 140,238 40,183" fill="#050608" />
          <polygon points="140,230 240,175 240,183 140,238" fill="#0e1118" />

          {/* Paper Pages */}
          <polygon
            ref={leftPaperRef}
            points={`40,${170 - initialHeight} 140,${225 - initialHeight} 140,225 40,170`}
            fill="url(#paperEdgeGrad)"
            stroke="#9ca3af"
            strokeWidth="0.5"
          />

          <polygon
            ref={rightPaperRef}
            points={`140,${225 - initialHeight} 240,${170 - initialHeight} 240,170 140,225`}
            fill="#e5e7eb"
            stroke="#9ca3af"
            strokeWidth="0.5"
          />

          {/* Horizontal Paper Layer Lines */}
          {Array.from({ length: MAX_PAPER_LINES }).map((_, i) => {
            const isVisible = i < initialNumLines;
            const yOffset = (initialHeight / (initialNumLines + 1)) * (i + 1);
            return (
              <g
                key={i}
                ref={(el) => {
                  lineGroupRefs.current[i] = el;
                }}
                opacity={isVisible ? "0.6" : "0"}
              >
                <line
                  ref={(el) => {
                    leftLineRefs.current[i] = el;
                  }}
                  x1="40"
                  y1={170 - yOffset}
                  x2="140"
                  y2={225 - yOffset}
                  stroke="#4b5563"
                  strokeWidth="0.75"
                />
                <line
                  ref={(el) => {
                    rightLineRefs.current[i] = el;
                  }}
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
          <g ref={textGroupRef} transform={`translate(90, ${210 - initialHeight / 2}) skewY(26)`}>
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
          <g ref={topPressRef} transform={`translate(0, ${-initialHeight})`}>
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
});
