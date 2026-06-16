"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const THINKING_STEPS = [
  "Lawyer AI réfléchit",
  "Analyse du document",
  "Évaluation juridique",
  "Rédaction de la réponse",
] as const;

const STEP_MS = 1400;

function ThinkingDots({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1", className)} aria-hidden>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 w-1.5 rounded-full bg-current animate-bounce [animation-duration:0.9s]",
            i === 1 && "[animation-delay:160ms]",
            i === 2 && "[animation-delay:320ms]"
          )}
        />
      ))}
    </span>
  );
}

export function LawyerAiThinkingBubble({ className }: { className?: string }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStep((current) => (current + 1) % THINKING_STEPS.length);
    }, STEP_MS);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      className={cn(
        "rounded-2xl rounded-tl-sm bg-muted px-4 py-3 text-sm text-muted-foreground",
        className
      )}
      role="status"
      aria-live="polite"
      aria-label={`${THINKING_STEPS[step]} en cours`}
    >
      <div className="flex items-center gap-2">
        <ThinkingDots />
        <span className="transition-opacity duration-300">
          {THINKING_STEPS[step]}
          <span className="sr-only">…</span>
        </span>
      </div>
    </div>
  );
}
