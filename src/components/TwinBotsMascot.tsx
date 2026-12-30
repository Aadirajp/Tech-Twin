"use client";

import React from "react";

interface TwinBotsMascotProps {
  matched?: boolean;
  compact?: boolean;
}

export function TwinBotsMascot({ matched = false, compact = false }: TwinBotsMascotProps) {
  return (
    <div
      className={`relative mx-auto flex items-center justify-center select-none ${
        compact ? "w-[250px] h-[135px]" : "w-[310px] sm:w-[350px] h-[165px] sm:h-[185px]"
      }`}
    >
      {/* Glow halo behind the pair when matched */}
      {matched && (
        <div
          className="absolute inset-0 rounded-full blur-[55px] opacity-60 animate-pulse"
          style={{
            background:
              "radial-gradient(circle, rgba(122,162,255,0.5) 0%, rgba(169,237,208,0.28) 45%, transparent 72%)",
          }}
        />
      )}

      <svg
        viewBox="0 0 380 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 h-full w-full overflow-visible"
        role="img"
        aria-label="Two glossy chrome pixel-bot mascots linked together"
      >
        <defs>
          {/* Metallic chrome body gradients */}
          <linearGradient id="chromeMain" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f5f8ff" />
            <stop offset="22%" stopColor="#b8c4d9" />
            <stop offset="48%" stopColor="#6c7890" />
            <stop offset="72%" stopColor="#dde7f8" />
            <stop offset="100%" stopColor="#85a8d4" />
          </linearGradient>

          <linearGradient id="chromeEdge" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="35%" stopColor="#9faecc" />
            <stop offset="70%" stopColor="#434c62" />
            <stop offset="100%" stopColor="#9bd2f8" />
          </linearGradient>

          <linearGradient id="chromeHighlight" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#c7d8ff" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#d9cfff" stopOpacity="0.7" />
          </linearGradient>

          <linearGradient id="chromeSideDepth" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4a5368" />
            <stop offset="55%" stopColor="#262c3b" />
            <stop offset="100%" stopColor="#5880b8" />
          </linearGradient>

          <linearGradient id="visorScreen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0a0f1c" />
            <stop offset="65%" stopColor="#050810" />
            <stop offset="100%" stopColor="#0d1b2d" />
          </linearGradient>

          <linearGradient id="promptGlow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e8f9ff" />
            <stop offset="55%" stopColor="#8de3ff" />
            <stop offset="100%" stopColor="#54b7ff" />
          </linearGradient>

          <linearGradient id="linkGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#b2d0ff" />
            <stop offset="50%" stopColor="#7aa2ff" />
            <stop offset="100%" stopColor={matched ? "#a9edd0" : "#5c86f5"} />
          </linearGradient>

          <filter id="cyanSoftGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="linkHalo" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation={matched ? "5.5" : "4"} result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="botDrop" x="-30%" y="-30%" width="160%" height="170%">
            <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#000000" floodOpacity="0.65" />
          </filter>
        </defs>

        {/* Subtle blue pixel chain link floating centered between bots */}
        <g
          className="animate-pulse-glow"
          transform="translate(190, 44)"
          filter="url(#linkHalo)"
        >
          {/* Left pixel ring */}
          <path
            d="M-24 -8 H-4 V-2 H-2 V2 H-4 V6 H-24 V2 H-26 V-2 H-24 Z M-20 -4 V2 H-8 V-4 Z"
            fill="url(#linkGradient)"
            fillRule="evenodd"
          />
          {/* Right pixel ring interlocked */}
          <path
            d="M-6 -2 H18 V4 H20 V8 H18 V12 H-6 V8 H-8 V4 H-6 Z M-2 2 V8 H14 V2 Z"
            fill="url(#linkGradient)"
            fillRule="evenodd"
            opacity="0.96"
          />
        </g>

        {/* LEFT PIXEL-BOT (tilted slightly right) */}
        <g className="animate-float-slow" filter="url(#botDrop)">
          <g transform="translate(106, 118) rotate(-11)">
            {/* Antenna stem */}
            <rect x="-5" y="-66" width="10" height="22" rx="2" fill="url(#chromeEdge)" />
            <rect x="-2" y="-66" width="3" height="20" fill="#ffffff" opacity="0.6" />
            {/* Antenna square cube */}
            <rect x="-12" y="-84" width="24" height="20" rx="3" fill="url(#chromeMain)" />
            <rect x="-12" y="-84" width="24" height="5" rx="2" fill="url(#chromeHighlight)" opacity="0.85" />
            <rect x="6" y="-82" width="6" height="17" rx="1" fill="url(#chromeSideDepth)" opacity="0.6" />

            {/* Left & Right feet */}
            <rect x="-32" y="34" width="20" height="20" rx="3" fill="url(#chromeSideDepth)" />
            <rect x="-32" y="34" width="18" height="16" rx="2" fill="url(#chromeEdge)" />
            <rect x="14" y="34" width="20" height="20" rx="3" fill="url(#chromeSideDepth)" />
            <rect x="14" y="34" width="18" height="16" rx="2" fill="url(#chromeEdge)" />

            {/* Extruded 3D pixel depth silhouette */}
            <path
              d="M-38 -42 H38 V-30 H52 V-18 H60 V22 H52 V34 H38 V44 H-38 V34 H-52 V22 H-60 V-18 H-52 V-30 H-38 Z"
              transform="translate(-9, 5)"
              fill="url(#chromeSideDepth)"
            />

            {/* Main front chrome pixel body */}
            <path
              d="M-38 -42 H38 V-30 H52 V-18 H60 V22 H52 V34 H38 V44 H-38 V34 H-52 V22 H-60 V-18 H-52 V-30 H-38 Z"
              fill="url(#chromeMain)"
            />

            {/* Glossy top pixel bevels */}
            <rect x="-36" y="-40" width="72" height="8" rx="2" fill="#ffffff" opacity="0.8" />
            <rect x="-50" y="-28" width="16" height="6" rx="1" fill="#e6f0ff" opacity="0.65" />
            <rect x="34" y="-28" width="16" height="6" rx="1" fill="#c7d8ff" opacity="0.6" />

            {/* Bottom cool cyan rim bounce */}
            <rect x="-36" y="36" width="72" height="6" rx="1" fill="#7fd7ff" opacity="0.5" />

            {/* Recessed dark bezel */}
            <rect x="-39" y="-22" width="78" height="48" rx="7" fill="#1e2432" />
            {/* Visor glass */}
            <rect x="-35" y="-18" width="70" height="40" rx="5" fill="url(#visorScreen)" />
            {/* Subtle glass sheen */}
            <path d="M-32 -15 H18 L-6 18 H-32 Z" fill="#ffffff" opacity="0.06" />

            {/* Glowing >_ terminal prompt */}
            <g filter="url(#cyanSoftGlow)">
              <path
                d="M-21 -7 L-3 2 L-21 11"
                stroke="url(#promptGlow)"
                strokeWidth="5.5"
                strokeLinecap="square"
                strokeLinejoin="miter"
                fill="none"
              />
              <rect x="4" y="8" width="16" height="5" rx="1" fill="url(#promptGlow)" />
            </g>
          </g>
        </g>

        {/* RIGHT PIXEL-BOT (tilted slightly left) */}
        <g className="animate-float-delayed" filter="url(#botDrop)">
          <g transform="translate(274, 118) rotate(12)">
            {/* Antenna stem */}
            <rect x="-5" y="-66" width="10" height="22" rx="2" fill="url(#chromeEdge)" />
            <rect x="-1" y="-66" width="3" height="20" fill="#ffffff" opacity="0.65" />
            {/* Antenna square cube */}
            <rect x="-12" y="-84" width="24" height="20" rx="3" fill="url(#chromeMain)" />
            <rect x="-12" y="-84" width="24" height="5" rx="2" fill="url(#chromeHighlight)" opacity="0.85" />
            <rect x="-12" y="-82" width="6" height="17" rx="1" fill="url(#chromeSideDepth)" opacity="0.55" />

            {/* Feet */}
            <rect x="-34" y="34" width="20" height="20" rx="3" fill="url(#chromeSideDepth)" />
            <rect x="-32" y="34" width="18" height="16" rx="2" fill="url(#chromeEdge)" />
            <rect x="12" y="34" width="20" height="20" rx="3" fill="url(#chromeSideDepth)" />
            <rect x="14" y="34" width="18" height="16" rx="2" fill="url(#chromeEdge)" />

            {/* Extruded 3D pixel depth silhouette */}
            <path
              d="M-38 -42 H38 V-30 H52 V-18 H60 V22 H52 V34 H38 V44 H-38 V34 H-52 V22 H-60 V-18 H-52 V-30 H-38 Z"
              transform="translate(9, 5)"
              fill="url(#chromeSideDepth)"
            />

            {/* Main front chrome pixel body */}
            <path
              d="M-38 -42 H38 V-30 H52 V-18 H60 V22 H52 V34 H38 V44 H-38 V34 H-52 V22 H-60 V-18 H-52 V-30 H-38 Z"
              fill="url(#chromeMain)"
            />

            {/* Glossy top bevels */}
            <rect x="-36" y="-40" width="72" height="8" rx="2" fill="#ffffff" opacity="0.82" />
            <rect x="-50" y="-28" width="16" height="6" rx="1" fill="#d9cfff" opacity="0.65" />
            <rect x="34" y="-28" width="16" height="6" rx="1" fill="#e6f0ff" opacity="0.7" />

            {/* Bottom cool cyan rim bounce */}
            <rect x="-36" y="36" width="72" height="6" rx="1" fill="#7fd7ff" opacity="0.55" />

            {/* Recessed dark bezel */}
            <rect x="-39" y="-22" width="78" height="48" rx="7" fill="#1e2432" />
            {/* Visor glass */}
            <rect x="-35" y="-18" width="70" height="40" rx="5" fill="url(#visorScreen)" />
            {/* Glass sheen */}
            <path d="M-18 -15 H32 L6 18 H-12 Z" fill="#ffffff" opacity="0.06" />

            {/* Glowing >_ terminal prompt */}
            <g filter="url(#cyanSoftGlow)">
              <path
                d="M-21 -7 L-3 2 L-21 11"
                stroke="url(#promptGlow)"
                strokeWidth="5.5"
                strokeLinecap="square"
                strokeLinejoin="miter"
                fill="none"
              />
              <rect x="4" y="8" width="16" height="5" rx="1" fill="url(#promptGlow)" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
