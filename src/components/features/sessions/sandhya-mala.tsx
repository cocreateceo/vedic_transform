"use client";

// The 108-bead japa mala — extracted intact from the bespoke SandhyaPractice
// so it survives the engine migration untouched: tap-driven counting (nothing
// auto-advances; 108 is proof the reps happened), bead click + haptic per
// tap, juncture picker with facing compass, Gayatri card with the active line
// highlighted, and the opt-in guided pace metronome.
//
// Rendered inside the GuidedSessionEngine as a custom step; when the mala is
// complete the practitioner continues into the engine's quiet reflection.

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { RotateCcw, Check, Volume2, VolumeX, BookOpen, ChevronRight } from "lucide-react";
import { hapticTap, playBeadClick } from "@/lib/utils/haptics";
import { cn } from "@/lib/utils/cn";

const TOTAL_BEADS = 108;

const SANDHYAS = [
  { id: "pratah", label: "Pratah · Dawn", time: "5:30 AM", face: "East", why: "Facing the rising sun at dawn, the mind is freshest and the air most sattvic." },
  { id: "madhya", label: "Madhya · Noon", time: "12:00 PM", face: "North", why: "At midday the sun is at its zenith; the noon juncture steadies the working mind." },
  { id: "sayam", label: "Sayam · Dusk", time: "6:00 PM", face: "West", why: "Facing the setting sun at dusk, the day's activity is offered and released." },
];

const FACE_ROTATIONS: Record<string, number> = { North: 0, East: 90, South: 180, West: 270 };

// The Gayatri mantra (Rig Veda 3.62.10) — the verse recited at each sandhya.
const GAYATRI = {
  devanagari: ["ॐ भूर्भुवः स्वः", "तत्सवितुर्वरेण्यं", "भर्गो देवस्य धीमहि", "धियो यो नः प्रचोदयात्"],
  transliteration: ["Om bhūr bhuvaḥ svaḥ", "tat savitur vareṇyaṃ", "bhargo devasya dhīmahi", "dhiyo yo naḥ prachodayāt"],
  meaning:
    "We meditate on the radiant glory of the divine Sun, the source of the three worlds. May that light awaken and guide our understanding.",
};

// Bead-ring geometry. 108 beads laid around a circle; filled up to `count`.
const RING_SIZE = 280;
const RING_CENTER = RING_SIZE / 2;
const RING_RADIUS = 124;
const BEAD_POSITIONS = Array.from({ length: TOTAL_BEADS }, (_, i) => {
  const angle = (i / TOTAL_BEADS) * 2 * Math.PI - Math.PI / 2;
  return {
    x: RING_CENTER + RING_RADIUS * Math.cos(angle),
    y: RING_CENTER + RING_RADIUS * Math.sin(angle),
    marker: i % 27 === 0,
  };
});

export function SandhyaMala({ onComplete }: { onComplete: () => void }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [count, setCount] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showMeaning, setShowMeaning] = useState(false);
  const [guidedPace, setGuidedPace] = useState(false);
  const soundRef = useRef(soundEnabled);
  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  const sandhya = SANDHYAS[activeIdx];
  const isComplete = count >= TOTAL_BEADS;
  const activeLine = count % GAYATRI.devanagari.length;

  // Optional guided pace: an audible metronome cue every 4s to chant along to.
  // It does NOT advance the count — the user still taps each repetition.
  useEffect(() => {
    if (!guidedPace || isComplete) return;
    const id = setInterval(() => {
      if (soundRef.current) playBeadClick();
    }, 4000);
    return () => clearInterval(id);
  }, [guidedPace, isComplete]);

  const tap = () => {
    if (isComplete) return;
    setCount((c) => Math.min(c + 1, TOTAL_BEADS));
    if (soundEnabled) playBeadClick();
    hapticTap(12);
  };

  return (
    <div className="flex flex-col items-center gap-5 w-full">
      {/* Juncture picker */}
      <div className="flex flex-wrap justify-center gap-2">
        {SANDHYAS.map((s, i) => (
          <button
            key={s.id}
            onClick={() => setActiveIdx(i)}
            className={cn(
              "px-4 py-2 rounded-xl text-sm font-semibold transition",
              activeIdx === i
                ? "bg-white text-amber-700 shadow-md"
                : "bg-white/20 text-white border border-white/30 hover:bg-white/30",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Mantra to recite — Devanagari with the active line highlighted */}
      <div className="w-full max-w-md rounded-2xl bg-black/20 backdrop-blur-sm border border-white/15 px-5 py-4 text-center">
        <p className="text-[11px] uppercase tracking-widest text-white/70 mb-2">
          Recite the Gayatri mantra
        </p>
        <div className="space-y-0.5">
          {GAYATRI.devanagari.map((line, i) => (
            <p
              key={i}
              className={cn(
                "text-lg leading-snug transition-all duration-300",
                !isComplete && i === activeLine
                  ? "text-white font-semibold scale-[1.03]"
                  : "text-white/55",
              )}
            >
              {line}
            </p>
          ))}
        </div>
        <button
          onClick={() => setShowMeaning((v) => !v)}
          className="mt-1 inline-flex min-h-[44px] items-center gap-1 px-2 text-xs text-white/80 hover:text-white"
        >
          <BookOpen className="w-3.5 h-3.5" />
          {showMeaning ? "Hide meaning" : "Show meaning & transliteration"}
        </button>
        {showMeaning && (
          <div className="mt-2 text-left space-y-1">
            {GAYATRI.transliteration.map((line, i) => (
              <p key={i} className="text-sm italic text-white/85">{line}</p>
            ))}
            <p className="text-sm text-white/75 pt-1">{GAYATRI.meaning}</p>
          </div>
        )}
      </div>

      {/* Interactive japa mala — tap one bead per repetition */}
      <button
        onClick={tap}
        disabled={isComplete}
        aria-label="Count one mantra repetition"
        className="relative select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 rounded-full"
        style={{ width: RING_SIZE, height: RING_SIZE }}
      >
        <svg viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} width="100%" height="100%">
          {BEAD_POSITIONS.map((b, i) => {
            const filled = i < count;
            return (
              <circle
                key={i}
                cx={b.x}
                cy={b.y}
                r={b.marker ? 5.5 : 4}
                fill={filled ? "#FFD700" : "rgba(255,255,255,0.18)"}
                stroke={filled ? "#fff" : "rgba(255,255,255,0.3)"}
                strokeWidth={b.marker ? 1.5 : 0.75}
                className="transition-all duration-150"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="w-36 h-36 rounded-full bg-white/12 border border-white/25 backdrop-blur-sm flex flex-col items-center justify-center shadow-inner active:scale-95 transition-transform">
            <span className="text-5xl font-extrabold text-white tabular-nums leading-none">
              {count}
            </span>
            <span className="text-sm text-white/70 mt-1">/ {TOTAL_BEADS}</span>
            {!isComplete && (
              <span className="text-[11px] uppercase tracking-wide text-white/60 mt-1">
                Tap each repetition
              </span>
            )}
          </div>
        </div>
      </button>

      {/* Facing direction + sound controls */}
      <div className="flex items-center gap-4">
        <div className="relative w-16 h-16">
          <svg viewBox="0 0 64 64" width="100%" height="100%">
            <circle cx="32" cy="32" r="29" fill="rgba(255,255,255,0.10)" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
            {(["N", "E", "S", "W"] as const).map((letter, i) => {
              const direction = letter === "N" ? "North" : letter === "E" ? "East" : letter === "S" ? "South" : "West";
              const angle = i * 90;
              const x = 32 + 24 * Math.cos((angle - 90) * Math.PI / 180);
              const y = 32 + 24 * Math.sin((angle - 90) * Math.PI / 180) + 3;
              return (
                <text key={letter} x={x} y={y} textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff" opacity={sandhya.face === direction ? 1 : 0.4}>
                  {letter}
                </text>
              );
            })}
            <g transform={`translate(32 32) rotate(${FACE_ROTATIONS[sandhya.face]})`}>
              <path d="M 0 -20 L 3 0 L 0 -2.5 L -3 0 Z" fill="#FFD700" stroke="#fff" strokeWidth="0.5" />
            </g>
          </svg>
        </div>
        <div className="text-left text-white">
          <div className="text-xs uppercase tracking-widest opacity-85">
            Face {sandhya.face} · {sandhya.time}
          </div>
          <p className="text-xs text-white/70 max-w-[200px] mt-0.5">{sandhya.why}</p>
        </div>
        <button
          onClick={() => setSoundEnabled((s) => !s)}
          className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 text-white hover:bg-white/25 transition flex items-center justify-center shrink-0"
          aria-label={soundEnabled ? "Mute bead sound" : "Unmute bead sound"}
        >
          {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
        </button>
      </div>

      {isComplete ? (
        <div className="flex flex-col items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 text-emerald-700 text-sm font-semibold">
            <Check className="w-4 h-4" /> 108 repetitions complete
          </span>
          <Button size="lg" onClick={onComplete} className="min-w-[180px]">
            Continue <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <button
            onClick={() => setGuidedPace((g) => !g)}
            className={cn(
              "px-4 py-2 rounded-xl text-sm font-medium transition border",
              guidedPace
                ? "bg-white text-amber-700 border-white shadow-md"
                : "bg-white/15 text-white border-white/30 hover:bg-white/25",
            )}
          >
            {guidedPace ? "Guided pace: on" : "Guided pace: off"}
          </button>
          <button
            onClick={() => setCount(0)}
            disabled={count === 0}
            className="w-10 h-10 rounded-xl bg-white/20 border border-white/30 text-white hover:bg-white/30 transition flex items-center justify-center disabled:opacity-40"
            aria-label="Reset count"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
}
