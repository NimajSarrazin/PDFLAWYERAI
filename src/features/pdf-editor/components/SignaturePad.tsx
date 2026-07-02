"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, PenLine } from "lucide-react";
import { Button } from "@/Components/ui/button";
import { cn } from "@/lib/utils";
import { ACCENT } from "../constants";
import { trimCanvas } from "../utils/signature-render";

type Props = {
  onChange: (dataUrl: string | null) => void;
  strokeColor?: string;
  className?: string;
};

export function SignaturePad({ onChange, strokeColor = "#1e3a8a", className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [strokeWidth, setStrokeWidth] = useState(2.5);
  const [hasInk, setHasInk] = useState(false);

  const getPoint = useCallback((e: PointerEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }, []);

  const emitChange = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const trimmed = trimCanvas(canvas);
    onChange(trimmed.toDataURL("image/png"));
  }, [onChange]);

  const clear = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
    onChange(null);
  }, [onChange]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const ratio = window.devicePixelRatio || 1;
      const w = parent.clientWidth;
      const h = 140;
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
    };

    resize();
    window.addEventListener("resize", resize);

    const onPointerDown = (e: PointerEvent) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      drawingRef.current = true;
      lastPointRef.current = getPoint(e, canvas);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!drawingRef.current || !lastPointRef.current) return;
      const point = getPoint(e, canvas);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
      ctx.beginPath();
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
      lastPointRef.current = point;
      setHasInk(true);
    };

    const endStroke = (e: PointerEvent) => {
      if (!drawingRef.current) return;
      drawingRef.current = false;
      lastPointRef.current = null;
      canvas.releasePointerCapture(e.pointerId);
      emitChange();
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", endStroke);
    canvas.addEventListener("pointercancel", endStroke);

    return () => {
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", endStroke);
      canvas.removeEventListener("pointercancel", endStroke);
    };
  }, [emitChange, getPoint, strokeColor, strokeWidth]);

  return (
    <div className={cn("space-y-2", className)}>
      <div className="relative overflow-hidden rounded-xl border-2 border-dashed border-zinc-200 bg-white">
        <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-zinc-100" />
        <p className="pointer-events-none absolute left-3 top-2 text-[10px] font-medium uppercase tracking-wide text-zinc-400">
          Signez ici
        </p>
        <canvas ref={canvasRef} className="block w-full touch-none cursor-crosshair" />
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
          {[2, 3, 4.5].map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setStrokeWidth(w)}
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-md transition-colors",
                strokeWidth === w ? "bg-white shadow-sm" : "hover:bg-white/70"
              )}
              title={`Épaisseur ${w}`}
            >
              <PenLine className="h-3.5 w-3.5" style={{ strokeWidth: w }} />
            </button>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          onClick={clear}
          disabled={!hasInk}
        >
          <Eraser className="h-3.5 w-3.5" />
          Effacer
        </Button>
      </div>
    </div>
  );
}
