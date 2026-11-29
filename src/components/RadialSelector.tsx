"use client";

import React, { useRef, useEffect } from "react";
import { animate } from "animejs";
import { formatBytes } from "@/lib/utils";

export type RadialMode =
  | "original"
  | "light"
  | "balanced"
  | "strong"
  | "1mb"
  | "500kb"
  | "extreme"
  | "target";

export interface RadialOption {
  id: RadialMode;
  title: string;
  subLabel: string;
  ratio: number;
  detail: string;
  angleCenter: number;
}

interface RadialSelectorProps {
  originalSize: number;
  selectedMode: RadialMode;
  targetBytes: number;
  onSelectMode: (mode: RadialMode) => void;
  onTriggerCompress?: (mode: RadialMode) => void;
  calculatedSizes: Record<RadialMode, number>;
}

export function RadialSelector({
  originalSize,
  selectedMode,
  targetBytes,
  onSelectMode,
  onTriggerCompress,
  calculatedSizes,
}: RadialSelectorProps) {
  const cx = 200;
  const cy = 200;
  const rIn = 76;
  const rOut = 155;

  const sectorRefs = useRef<Record<string, SVGGElement | null>>({});
  const hubRef = useRef<SVGGElement | null>(null);

  const sectors: RadialOption[] = [
    {
      id: "light",
      title: "Light",
      subLabel: formatBytes(calculatedSizes["light"]),
      ratio: 0.70,
      detail: "Pictures at 200 dpi · light loss",
      angleCenter: -90,
    },
    {
      id: "balanced",
      title: "Balanced",
      subLabel: formatBytes(calculatedSizes["balanced"]),
      ratio: 0.42,
      detail: "Pictures at 150 dpi · balanced",
      angleCenter: -45,
    },
    {
      id: "strong",
      title: "Strong",
      subLabel: formatBytes(calculatedSizes["strong"]),
      ratio: 0.19,
      detail: "Pictures at 110 dpi · soft when zoomed",
      angleCenter: 0,
    },
    {
      id: "1mb",
      title: "≤ 1 MB",
      subLabel: "Forced",
      ratio: Math.min(1, (1024 * 1024) / originalSize),
      detail: "Strictly forced ≤ 1.0 MB limit",
      angleCenter: 45,
    },
    {
      id: "500kb",
      title: "≤ 500 KB",
      subLabel: "Forced",
      ratio: Math.min(1, (500 * 1024) / originalSize),
      detail: "Strictly forced ≤ 500 KB limit",
      angleCenter: 90,
    },
    {
      id: "extreme",
      title: "Extreme",
      subLabel: formatBytes(calculatedSizes["extreme"]),
      ratio: 0.10,
      detail: "Pictures at 72 dpi · web & gov forms",
      angleCenter: 135,
    },
    {
      id: "target",
      title: "Custom",
      subLabel: formatBytes(targetBytes),
      ratio: Math.min(1, targetBytes / originalSize),
      detail: `Forced strictly ≤ ${formatBytes(targetBytes)}`,
      angleCenter: 180,
    },
    {
      id: "original",
      title: "Original",
      subLabel: "size",
      ratio: 1.0,
      detail: "Unmodified original file size",
      angleCenter: -135,
    },
  ];

  // Anime.js elastic glass spring animation on hover / selection
  useEffect(() => {
    sectors.forEach((sector) => {
      const el = sectorRefs.current[sector.id];
      if (!el) return;

      const isSelected = selectedMode === sector.id;
      const radCenter = (sector.angleCenter * Math.PI) / 180;

      if (isSelected) {
        const offsetDist = 16;
        const targetX = offsetDist * Math.cos(radCenter);
        const targetY = offsetDist * Math.sin(radCenter);

        animate(el, {
          translateX: targetX,
          translateY: targetY,
          scale: 1.06,
          duration: 550,
          ease: "outElastic(1.2, 0.5)",
        });
      } else {
        animate(el, {
          translateX: 0,
          translateY: 0,
          scale: 1.0,
          duration: 350,
          ease: "outQuad",
        });
      }
    });

    if (hubRef.current) {
      animate(hubRef.current, {
        scale: [0.96, 1],
        duration: 400,
        ease: "outBack(1.4)",
      });
    }
  }, [selectedMode]);

  const handleWedgeClick = (mode: RadialMode) => {
    if (selectedMode === mode) {
      // Clicked second time on already selected mode -> execute compression immediately!
      if (onTriggerCompress) onTriggerCompress(mode);
    } else {
      onSelectMode(mode);
    }
  };

  const handleWedgeDoubleClick = (mode: RadialMode) => {
    onSelectMode(mode);
    if (onTriggerCompress) onTriggerCompress(mode);
  };

  const currentOption = sectors.find((s) => s.id === selectedMode) || sectors[2];
  const currentCompressedSize =
    selectedMode === "target"
      ? targetBytes
      : calculatedSizes[selectedMode] || originalSize;

  const savedPct = Math.max(
    0,
    Math.round(((originalSize - currentCompressedSize) / originalSize) * 100)
  );

  return (
    <div className="relative w-[340px] h-[340px] sm:w-[410px] sm:h-[410px] flex items-center justify-center select-none">
      <svg
        viewBox="0 0 400 400"
        className="w-full h-full overflow-visible drop-shadow-[0_20px_35px_rgba(0,0,0,0.8)]"
      >
        <defs>
          <filter id="frostedGlassFilter" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="rgba(0,0,0,0.7)" />
            <feDropShadow dx="0" dy="0" stdDeviation="12" floodColor="rgba(255,255,255,0.45)" />
          </filter>

          <filter id="darkGlassFilter" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="rgba(0,0,0,0.4)" />
          </filter>

          <linearGradient id="activeGlassGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="45%" stopColor="#f8fafc" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#e2e8f0" stopOpacity="0.88" />
          </linearGradient>

          <linearGradient id="glassSheenGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="40%" stopColor="#ffffff" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
          </linearGradient>

          <linearGradient id="inactiveDarkGlass" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1e2430" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#10141c" stopOpacity="0.8" />
          </linearGradient>

          <radialGradient id="hubGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1e2430" />
            <stop offset="100%" stopColor="#0d1017" />
          </radialGradient>
        </defs>

        {/* Outer Ring Sectors */}
        {sectors.map((sector) => {
          const isSelected = selectedMode === sector.id;
          const span = 41.5;
          const halfSpan = span / 2;
          const startDeg = sector.angleCenter - halfSpan;
          const endDeg = sector.angleCenter + halfSpan;

          const toRad = (deg: number) => (deg * Math.PI) / 180;
          const rad1 = toRad(startDeg);
          const rad2 = toRad(endDeg);
          const radCenter = toRad(sector.angleCenter);

          const x1 = cx + rOut * Math.cos(rad1);
          const y1 = cy + rOut * Math.sin(rad1);
          const x2 = cx + rOut * Math.cos(rad2);
          const y2 = cy + rOut * Math.sin(rad2);

          const x3 = cx + rIn * Math.cos(rad2);
          const y3 = cy + rIn * Math.sin(rad2);
          const x4 = cx + rIn * Math.cos(rad1);
          const y4 = cy + rIn * Math.sin(rad1);

          const pathD = `M ${x1} ${y1} A ${rOut} ${rOut} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rIn} ${rIn} 0 0 0 ${x4} ${y4} Z`;

          const rText = (rIn + rOut) / 2;
          const tx = cx + rText * Math.cos(radCenter);
          const ty = cy + rText * Math.sin(radCenter);

          return (
            <g
              key={sector.id}
              ref={(el) => {
                sectorRefs.current[sector.id] = el;
              }}
              onMouseEnter={() => onSelectMode(sector.id)}
              onClick={() => handleWedgeClick(sector.id)}
              onDoubleClick={() => handleWedgeDoubleClick(sector.id)}
              className="cursor-pointer"
              style={{
                transformOrigin: `${cx}px ${cy}px`,
              }}
            >
              <path
                d={pathD}
                fill={isSelected ? "url(#activeGlassGrad)" : "url(#inactiveDarkGlass)"}
                stroke={isSelected ? "#ffffff" : "rgba(255, 255, 255, 0.12)"}
                strokeWidth={isSelected ? 2 : 1}
                filter={isSelected ? "url(#frostedGlassFilter)" : "url(#darkGlassFilter)"}
                className="transition-colors duration-150 hover:brightness-110"
              />

              {isSelected && (
                <path
                  d={pathD}
                  fill="url(#glassSheenGrad)"
                  opacity="0.75"
                  pointerEvents="none"
                />
              )}

              <text
                x={tx}
                y={ty - 4}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={isSelected ? "#090d16" : "#e2e8f0"}
                fontSize="12"
                fontWeight={isSelected ? "900" : "600"}
                className="pointer-events-none select-none tracking-tight"
                style={{
                  filter: isSelected ? "drop-shadow(0 1px 1px rgba(255,255,255,0.4))" : undefined,
                }}
              >
                {sector.title}
              </text>

              <text
                x={tx}
                y={ty + 10}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={isSelected ? (sector.id === "1mb" || sector.id === "500kb" ? "#047857" : "#334155") : (sector.id === "1mb" || sector.id === "500kb" ? "#34d399" : "#94a3b8")}
                fontSize="9"
                fontWeight={isSelected ? "800" : "600"}
                className="pointer-events-none select-none font-mono"
              >
                {sector.subLabel}
              </text>
            </g>
          );
        })}

        {/* Central Hub Glass Circle */}
        <g
          ref={hubRef}
          onClick={() => {
            if (onTriggerCompress) onTriggerCompress(selectedMode);
          }}
          className="cursor-pointer group"
          style={{ transformOrigin: `${cx}px ${cy}px` }}
        >
          <circle
            cx={cx}
            cy={cy}
            r={rIn - 5}
            fill="url(#hubGrad)"
            stroke="rgba(255, 255, 255, 0.2)"
            strokeWidth="1.5"
            className="shadow-2xl transition-all duration-200 group-hover:stroke-emerald-400/50"
          />

          <text
            x={cx}
            y={cy - 20}
            textAnchor="middle"
            fill="#f1f5f9"
            fontSize="12"
            fontWeight="700"
            className="select-none tracking-tight font-mono"
          >
            {formatBytes(originalSize)} →{" "}
            <tspan fill="#34d399">{formatBytes(currentCompressedSize)}</tspan>
          </text>

          <text
            x={cx}
            y={cy - 2}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="8.5"
            fontWeight="500"
            className="select-none tracking-tight"
          >
            {savedPct > 0 ? `-${savedPct}% · ` : ""}
            {currentOption.detail.length > 28
              ? `${currentOption.detail.substring(0, 26)}...`
              : currentOption.detail}
          </text>

          <g transform={`translate(${cx}, ${cy + 22})`}>
            <rect
              x="-52"
              y="-10"
              width="104"
              height="18"
              rx="9"
              fill="rgba(255, 255, 255, 0.08)"
              stroke="rgba(255, 255, 255, 0.12)"
              className="group-hover:fill-emerald-500/20 group-hover:stroke-emerald-400/40 transition-colors"
            />
            <text
              x="0"
              y="2"
              textAnchor="middle"
              fill="#34d399"
              fontSize="9"
              fontWeight="700"
              className="select-none uppercase tracking-wider"
            >
              Compress: {currentOption.title}
            </text>
          </g>
        </g>
      </svg>

      {/* Helpful Hint */}
      <div className="absolute -bottom-6 text-[11px] text-zinc-500 font-medium tracking-tight">
        💡 Double-click any choice to compress instantly
      </div>
    </div>
  );
}
