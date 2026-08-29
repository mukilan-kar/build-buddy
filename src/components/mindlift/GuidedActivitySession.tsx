import { useEffect, useRef, useState } from "react";
import { Pause, Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatClock } from "@/lib/calm";

type Props = {
  title: string;
  instructions: string[];
  totalSeconds: number;
  onFinish: (elapsedSeconds: number) => void;
  onExit: () => void;
};

export function GuidedActivitySession({
  title,
  instructions,
  totalSeconds,
  onFinish,
  onExit,
}: Props) {
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);
  const finished = useRef(false);

  const stepSeconds = Math.max(1, Math.round(totalSeconds / Math.max(1, instructions.length)));
  const stepIndex = Math.min(instructions.length - 1, Math.floor(elapsed / stepSeconds));

  useEffect(() => {
    if (paused || confirmStop) return;
    const id = window.setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        if (next >= totalSeconds && !finished.current) {
          finished.current = true;
          window.setTimeout(() => onFinish(next), 0);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, confirmStop, totalSeconds, onFinish]);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-gradient-calm px-6 py-8">
      <div className="flex items-center justify-between">
        <p className="font-heading text-sm font-bold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">
          {formatClock(elapsed)} / {formatClock(totalSeconds)}
        </p>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center">
        <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
          Step {stepIndex + 1} of {instructions.length}
        </span>
        <p
          className="mt-6 text-center font-heading text-xl font-bold leading-relaxed text-foreground"
          aria-live="polite"
        >
          {instructions[stepIndex]}
        </p>
        <p className="mt-6 text-sm text-muted-foreground">
          {paused ? "Paused — resume whenever you're ready." : "Take it slowly, there's no rush."}
        </p>
      </div>

      {confirmStop ? (
        <div className="rounded-3xl bg-card p-5 shadow-card">
          <p className="font-heading text-base font-bold text-foreground">End this session?</p>
          <p className="mt-1 text-sm text-muted-foreground">You can start again any time.</p>
          <div className="mt-4 flex gap-2">
            <Button
              onClick={onExit}
              className="h-11 flex-1 rounded-2xl bg-gradient-primary text-sm font-bold"
            >
              End session
            </Button>
            <Button
              variant="ghost"
              onClick={() => setConfirmStop(false)}
              className="h-11 rounded-2xl px-5 text-sm font-semibold"
            >
              Keep going
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <Button
            onClick={() => onFinish(elapsed)}
            className="h-12 w-full rounded-2xl bg-gradient-sage font-heading text-sm font-bold text-sage-foreground"
          >
            Complete Activity
          </Button>
          <div className="flex gap-3">
            <Button
              onClick={() => setPaused((p) => !p)}
              className="h-12 flex-1 rounded-2xl bg-gradient-primary font-heading text-sm font-bold"
            >
              {paused ? (
                <Play className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Pause className="h-4 w-4" aria-hidden="true" />
              )}
              {paused ? "Resume" : "Pause"}
            </Button>
            <Button
              variant="ghost"
              onClick={() => setConfirmStop(true)}
              className="h-12 rounded-2xl bg-card px-5 text-sm font-semibold shadow-soft"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              Stop
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
