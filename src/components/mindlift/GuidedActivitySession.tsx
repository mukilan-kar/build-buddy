import { useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  title: string;
  instructions: string[];
  /** Called when the user completes the final step. */
  onFinish: () => void;
  /** Called when the user chooses to leave before completing the activity. */
  onExit: () => void;
};

/**
 * Manual, self-paced guided activity. No timers or countdowns: the user moves
 * through each step with "Done / Next" and can go back with "Previous".
 */
export function GuidedActivitySession({ title, instructions, onFinish, onExit }: Props) {
  const steps = instructions.length > 0 ? instructions : ["Take a slow breath and settle in."];
  const [stepIndex, setStepIndex] = useState(0);
  const [confirmExit, setConfirmExit] = useState(false);

  const isLast = stepIndex === steps.length - 1;
  const completedSteps = stepIndex;
  const progress = Math.round((completedSteps / steps.length) * 100);

  function handleNext() {
    if (isLast) {
      onFinish();
      return;
    }
    setStepIndex((i) => i + 1);
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-gradient-calm px-6 py-8">
      <div className="flex items-center justify-between">
        <p className="font-heading text-sm font-bold text-foreground">{title}</p>
        <Button
          variant="ghost"
          onClick={() => setConfirmExit(true)}
          className="h-9 rounded-full px-3 text-xs font-semibold"
        >
          Exit
        </Button>
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold text-muted-foreground">
          Step {stepIndex + 1} of {steps.length}
        </p>
        <div
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={steps.length}
          aria-valuenow={completedSteps}
          aria-label="Steps completed"
        >
          <div
            className="h-full rounded-full bg-gradient-primary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center">
        <p
          className="text-center font-heading text-xl font-bold leading-relaxed text-foreground"
          aria-live="polite"
        >
          {steps[stepIndex]}
        </p>
        <p className="mt-6 text-sm text-muted-foreground">
          Take as long as you need — continue when you're ready.
        </p>
      </div>

      {confirmExit ? (
        <div className="rounded-3xl bg-card p-5 shadow-card">
          <p className="font-heading text-base font-bold text-foreground">Exit this activity?</p>
          <p className="mt-1 text-sm text-muted-foreground">
            This session will not be marked as completed.
          </p>
          <div className="mt-4 flex gap-2">
            <Button
              onClick={() => setConfirmExit(false)}
              className="h-11 flex-1 rounded-2xl bg-gradient-primary text-sm font-bold"
            >
              Continue Activity
            </Button>
            <Button
              variant="ghost"
              onClick={onExit}
              className="h-11 rounded-2xl px-5 text-sm font-semibold"
            >
              Exit
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex gap-3">
          <Button
            variant="ghost"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            className="h-12 rounded-2xl bg-card px-5 text-sm font-semibold shadow-soft disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </Button>
          <Button
            onClick={handleNext}
            className="h-12 flex-1 rounded-2xl bg-gradient-primary font-heading text-sm font-bold"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            {isLast ? "Done — Finish" : "Done / Next"}
          </Button>
        </div>
      )}
    </div>
  );
}
