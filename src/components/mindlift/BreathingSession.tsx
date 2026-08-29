import { useEffect, useRef, useState } from "react";
import { Pause, Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatClock, type BreathPhase } from "@/lib/calm";

type Props = {
  title: string;
  phases: BreathPhase[];
  totalSeconds: number;
  onFinish: (elapsedSeconds: number) => void;
  onExit: () => void;
};

export function BreathingSession({ title, phases, totalSeconds, onFinish, onExit }: Props) {
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [remaining, setRemaining] = useState(phases[0]?.seconds ?? 4);
  const [cycle, setCycle] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);
  const finished = useRef(false);

  useEffect(() => {
    if (paused || confirmStop) return;
    const id = window.setInterval(() => {
      setElapsed((prevElapsed) => {
        const next = prevElapsed + 1;
        if (next >= totalSeconds && !finished.current) {
          finished.current = true;
          window.setTimeout(() => onFinish(next), 0);
        }
        return next;
      });
      setRemaining((prev) => {
        if (prev > 1) return prev - 1;
        setPhaseIndex((prevIndex) => {
          const nextIndex = (prevIndex + 1) % phases.length;
          if (nextIndex === 0) setCycle((c) => c + 1);
          setRemaining(phases[nextIndex]?.seconds ?? 4);
          return nextIndex;
        });
        return prev;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, confirmStop, phases, totalSeconds, onFinish]);

  const phase = phases[phaseIndex] ?? phases[0]!;
  const scale = phase.scale === "in" ? "scale-110" : phase.scale === "out" ? "scale-75" : "scale-95";

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-gradient-calm px-6 py-8">
      <div className="flex items-center justify-between">
        <p className="font-heading text-sm font-bold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">
          Cycle {cycle} · {formatClock(elapsed)} / {formatClock(totalSeconds)}
        </p>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center">
        <div
          className={`flex h-56 w-56 items-center justify-center rounded-full bg-gradient-sage shadow-card transition-transform duration-1000 ease-in-out ${scale}`}
          aria-live="polite"
        >
          <div className="text-center">
            <p className="font-heading text-xl font-bold text-sage-foreground">{phase.label}</p>
            <p className="mt-1 font-heading text-5xl font-bold text-sage-foreground">{remaining}</p>
          </div>
        </div>
        <p className="mt-8 text-center text-sm leading-relaxed text-muted-foreground">
          {paused ? "Paused — take your time." : "Follow the circle and let your breath settle."}
        </p>
      </div>

      {confirmStop ? (
        <div className="rounded-3xl bg-card p-5 shadow-card">
          <p className="font-heading text-base font-bold text-foreground">End this session?</p>
          <p className="mt-1 text-sm text-muted-foreground">
            You can always come back and start again.
          </p>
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
      )}
    </div>
  );
}
