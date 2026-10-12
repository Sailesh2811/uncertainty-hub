import { useEffect, useRef } from "react";

/**
 * A small canvas heat map of a row-major grid, in the warm palette of the
 * rest of the panels. Used for the SLM phase and the focal plane intensity.
 */
export function Heatmap({ values, width, height, label, min, max, phase }: { values: ArrayLike<number>; width: number; height: number; label: string; min?: number; max?: number; phase?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || values.length !== width * height) return;
    let lo = min ?? Infinity;
    let hi = max ?? -Infinity;
    if (min === undefined || max === undefined) {
      for (let i = 0; i < values.length; i += 1) {
        lo = Math.min(lo, values[i]!);
        hi = Math.max(hi, values[i]!);
      }
    }
    const span = hi - lo || 1;
    const img = ctx.createImageData(width, height);
    for (let i = 0; i < values.length; i += 1) {
      const t = Math.min(1, Math.max(0, (values[i]! - lo) / span));
      const o = i * 4;
      if (phase) {
        // Phase is cyclic: a hue wheel of the cream theme.
        const a = t * Math.PI * 2;
        img.data[o] = 150 + 90 * Math.cos(a);
        img.data[o + 1] = 140 + 70 * Math.cos(a - 2.1);
        img.data[o + 2] = 150 + 90 * Math.cos(a + 2.1);
      } else {
        // Cream to deep blue.
        img.data[o] = 250 - 220 * t;
        img.data[o + 1] = 246 - 160 * t;
        img.data[o + 2] = 236 - 60 * t;
      }
      img.data[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [values, width, height, min, max, phase]);
  return <canvas ref={ref} className="heatmap" width={width} height={height} role="img" aria-label={label} style={{ imageRendering: "pixelated", width: "100%", maxWidth: 220, aspectRatio: `${width} / ${height}`, borderRadius: 6, border: "1px solid var(--line)" }} />;
}
