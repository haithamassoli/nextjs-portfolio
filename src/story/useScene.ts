"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * A canvas can lose its WebGL context at any time. `lost` says to show the page
 * without it; `life` changes when the context is back, to build the scene again.
 */
export function useContextLife(canvas: RefObject<HTMLCanvasElement | null>) {
  const [life, setLife] = useState(0);
  const [lost, setLost] = useState(false);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const onLost = (e: Event) => {
      e.preventDefault();
      setLost(true);
    };
    const onBack = () => {
      setLost(false);
      setLife((n) => n + 1);
    };
    el.addEventListener("webglcontextlost", onLost);
    el.addEventListener("webglcontextrestored", onBack);
    return () => {
      el.removeEventListener("webglcontextlost", onLost);
      el.removeEventListener("webglcontextrestored", onBack);
    };
  }, [canvas]);
  return { life, lost };
}
