"use client";

// One animated demonstration figure. It runs on its own clock (rAF) and
// never touches session progress. With prefers-reduced-motion it shows a
// still key frame and the written cue instead of animating.

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils/cn";
import { renderDemo, type RenderDemoOptions } from "./scene";

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** True when the visitor asked for reduced motion. False on the server. */
export function useReducedMotionPref(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

/** A stable, id-safe prefix for one figure's SVG gradients. */
export function useDemoIdPrefix(): string {
  return "demo" + useId().replace(/[^a-zA-Z0-9]/g, "");
}

/** Frames per second the figures redraw at; the art is tuned for 24. */
export const DEMO_FPS = 24;

export interface DemoFigureProps {
  token: string;
  step: number;
  playing: boolean;
  /** 1 or 0.5. */
  speed?: number;
  /** Called each drawn frame with the elapsed seconds and the step's duration. */
  onTime?: (seconds: number, duration: number) => void;
  /** Breathing rhythm, wake time and similar scene options. */
  options?: Omit<RenderDemoOptions, "idPrefix" | "still">;
  className?: string;
}

export function DemoFigure({ token, step, playing, speed = 1, onTime, options, className }: DemoFigureProps) {
  const prefix = useDemoIdPrefix();
  const reduced = useReducedMotionPref();
  // The clock restarts for each step: a frame counted under another step reads as 0.
  const key = `${token}:${step}`;
  const [clock, setClock] = useState({ key, frame: 0 });
  const frame = clock.key === key ? clock.frame : 0;
  const at = useRef(0);
  const onTimeRef = useRef(onTime);
  useEffect(() => {
    onTimeRef.current = onTime;
  }, [onTime]);

  useEffect(() => {
    at.current = 0;
  }, [key]);

  useEffect(() => {
    if (!playing || reduced) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.15, Math.max(0, (now - last) / 1000));
      last = now;
      at.current += dt * speed;
      const f = Math.floor(at.current * DEMO_FPS);
      setClock((prev) => (prev.key === key && prev.frame === f ? prev : { key, frame: f }));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, reduced, speed, key]);

  const demo = renderDemo(token, step, frame / DEMO_FPS, { ...options, idPrefix: prefix, still: reduced });

  useEffect(() => {
    if (demo) onTimeRef.current?.((frame / DEMO_FPS) % demo.duration, demo.duration);
  }, [frame, demo?.duration]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!demo) return null;
  return (
    <figure className={cn("m-0", className)}>
      <div
        className="aspect-[640/440] w-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
        // Static drawing code from scene.ts; every text value is escaped there.
        dangerouslySetInnerHTML={{ __html: demo.svg }}
      />
      {reduced && (
        <figcaption className="mt-2 text-center">
          <span className="block font-semibold">{demo.label}</span>
          <span className="mt-1 block text-sm opacity-85">{demo.cue}</span>
        </figcaption>
      )}
    </figure>
  );
}
