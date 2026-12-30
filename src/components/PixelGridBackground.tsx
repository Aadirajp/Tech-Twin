"use client";

import React from "react";

export function PixelGridBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#07070c]"
    >
      {/* Subtle deep top-center ambient glow behind mascots */}
      <div
        className="absolute left-1/2 top-[18%] h-[420px] w-[540px] -translate-x-1/2 rounded-full opacity-40 blur-[110px]"
        style={{
          background:
            "radial-gradient(circle, rgba(96,136,255,0.22) 0%, rgba(162,140,255,0.08) 45%, rgba(7,7,12,0) 75%)",
        }}
      />

      {/* Bottom pixelated square-dot halftone grid matching the reference */}
      <div
        className="absolute inset-x-0 bottom-0 h-[190px]"
        style={{
          backgroundImage: `
            radial-gradient(circle at 20% 100%, rgba(84,126,214,0.48), transparent 55%),
            radial-gradient(circle at 75% 100%, rgba(76,120,206,0.52), transparent 55%),
            linear-gradient(to top, rgba(46,72,126,0.45), rgba(7,7,12,0))
          `,
          maskImage:
            "repeating-linear-gradient(to right, #000 0px, #000 6px, transparent 6px, transparent 10px), repeating-linear-gradient(to bottom, #000 0px, #000 6px, transparent 6px, transparent 10px)",
          maskComposite: "intersect",
          WebkitMaskImage:
            "repeating-linear-gradient(to right, #000 0px, #000 6px, transparent 6px, transparent 10px), repeating-linear-gradient(to bottom, #000 0px, #000 6px, transparent 6px, transparent 10px)",
          WebkitMaskComposite: "source-in",
        }}
      />

      {/* Smooth vertical fade so the pixel grid dissolves organically upward */}
      <div
        className="absolute inset-x-0 bottom-0 h-[210px]"
        style={{
          background:
            "linear-gradient(to bottom, #07070c 0%, rgba(7,7,12,0.86) 28%, rgba(7,7,12,0.35) 68%, rgba(7,7,12,0.06) 100%)",
        }}
      />
    </div>
  );
}
