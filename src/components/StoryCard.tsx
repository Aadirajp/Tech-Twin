"use client";

import React, { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Download, Share2, Check } from "lucide-react";
import { TwinBotsMascot } from "./TwinBotsMascot";

interface StoryCardProps {
  twinCode: string;
  matched?: boolean;
  partnerName?: string | null;
  studentName?: string | null;
}

export function StoryCard({ twinCode, matched = false, partnerName, studentName }: StoryCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [shared, setShared] = useState(false);

  async function handleDownload() {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#07070c",
      });
      const link = document.createElement("a");
      link.download = `TechTwin-${twinCode}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Failed to generate story card", err);
    } finally {
      setDownloading(false);
    }
  }

  async function handleShare() {
    const text = matched
      ? `I found my Tech Twin (${twinCode}) on TechTwin!`
      : `My Tech Twin code is ${twinCode}. Someone in our batch has this exact code — find your Tech Twin!`;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `TechTwin — ${twinCode}`,
          text,
          url: window.location.origin,
        });
        return;
      } catch {
        // user cancelled or unavailable, fall through to copy
      }
    }

    try {
      await navigator.clipboard.writeText(`${text} ${window.location.origin}`);
      setShared(true);
      setTimeout(() => setShared(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Hidden/off-screen crisp 9:16 card rendered for clean PNG export */}
      <div className="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden="true">
        <div
          ref={cardRef}
          className="relative flex flex-col items-center justify-center overflow-hidden bg-[#07070c] text-center"
          style={{ width: 540, height: 960, padding: "48px 36px" }}
        >
          {/* Ambient glow */}
          <div
            className="absolute left-1/2 top-[28%] h-[360px] w-[420px] -translate-x-1/2 rounded-full blur-[95px]"
            style={{
              background: matched
                ? "radial-gradient(circle, rgba(122,162,255,0.42) 0%, rgba(169,237,208,0.18) 50%, transparent 75%)"
                : "radial-gradient(circle, rgba(96,136,255,0.28) 0%, transparent 72%)",
            }}
          />

          <div className="relative z-10 flex flex-col items-center">
            <TwinBotsMascot matched={matched} />

            <p className="mt-10 font-display text-[15px] font-medium uppercase tracking-[0.28em] text-[#d4d6e2]">
              {matched ? "TECH TWIN MATCHED" : "YOUR TWIN CODE"}
            </p>

            <h2
              className="mt-4 font-display text-[68px] font-bold leading-none tracking-[-0.02em]"
              style={{
                background:
                  "linear-gradient(90deg, #9ed8ff 0%, #d8cbff 42%, #e5defc 56%, #a9edd0 78%, #effcf7 100%)",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              {twinCode}
            </h2>

            {matched && partnerName && studentName ? (
              <>
                <p className="mt-5 text-[20px] font-medium text-[#d9dce8]">
                  {studentName} × {partnerName}
                </p>
                <p className="mt-10 font-display text-[28px] font-bold text-white">
                  We found our Tech Twin.
                </p>
              </>
            ) : (
              <>
                <p className="mt-5 text-[20px] text-[#d4d6e2]">
                  Someone in your batch has this exact code.
                </p>
                <p className="mt-12 font-display text-[28px] font-bold text-white">
                  Share and find your Tech Twin.
                </p>
              </>
            )}
          </div>

          {/* Bottom pixel halftone strip */}
          <div
            className="absolute inset-x-0 bottom-0 h-[150px]"
            style={{
              backgroundImage: `
                radial-gradient(circle at 25% 100%, rgba(84,126,214,0.52), transparent 60%),
                radial-gradient(circle at 75% 100%, rgba(76,120,206,0.52), transparent 60%)
              `,
              maskImage:
                "repeating-linear-gradient(to right, #000 0px, #000 6px, transparent 6px, transparent 10px), repeating-linear-gradient(to bottom, #000 0px, #000 6px, transparent 6px, transparent 10px)",
              maskComposite: "intersect",
              WebkitMaskImage:
                "repeating-linear-gradient(to right, #000 0px, #000 6px, transparent 6px, transparent 10px), repeating-linear-gradient(to bottom, #000 0px, #000 6px, transparent 6px, transparent 10px)",
              WebkitMaskComposite: "source-in",
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-[170px]"
            style={{
              background:
                "linear-gradient(to bottom, #07070c 0%, rgba(7,7,12,0.85) 30%, rgba(7,7,12,0.12) 100%)",
            }}
          />
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#07070c] transition hover:bg-[#e8eeff] active:scale-[0.98] disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {downloading ? "Generating..." : "Download Story Card"}
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="glass-panel inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-white transition hover:border-[#7aa2ff]/50 hover:bg-white/[0.08] active:scale-[0.98]"
        >
          {shared ? (
            <>
              <Check className="h-4 w-4 text-[#a9edd0]" />
              Copied to share
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4" />
              Share
            </>
          )}
        </button>
      </div>
    </div>
  );
}
