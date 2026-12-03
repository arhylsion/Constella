"use client";

import { useEffect, useRef, useState } from "react";
import { loadSkyData } from "@/data/load";
import { skyEngine } from "@/sky/engine";
import { useSkyStore } from "@/state/sky";

export function SkyCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [attempt, setAttempt] = useState(0);
  const ready = useSkyStore((s) => s.ready);
  const error = useSkyStore((s) => s.error);
  const setReady = useSkyStore((s) => s.setReady);
  const setError = useSkyStore((s) => s.setError);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (process.env.NODE_ENV !== "production") {
      (window as typeof window & { __constella?: typeof skyEngine }).__constella =
        skyEngine;
    }
    const detach = skyEngine.attach(canvas);
    return detach;
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    setReady(false);
    loadSkyData()
      .then((data) => {
        if (cancelled) return;
        skyEngine.load(data);
        setReady(true);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Could not load sky data.");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, setError, setReady]);

  return (
    <>
      <canvas
        ref={canvasRef}
        id="c"
        aria-label="Interactive night sky. Drag to look around, scroll to travel in depth."
      />

      <div id="loading" className={ready ? "done" : ""} aria-hidden={ready}>
        <span>
          <span className="dot" />
          Loading the sky
        </span>
      </div>

      {error ? (
        <div id="error" role="alert">
          <div>
            <h2>Could not load the sky data</h2>
            <p style={{ margin: "10px 0 18px", color: "var(--mute)" }}>{error}</p>
            <button
              className="retry"
              onClick={() => setAttempt((value) => value + 1)}
            >
              Try again
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
