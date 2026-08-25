import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { BookHeart, Wind, Sprout } from "lucide-react";
import { Logo } from "@/components/mindlift/Logo";
import { Button } from "@/components/ui/button";

const slides = [
  {
    icon: BookHeart,
    title: "Understand your feelings",
    body: "Check in with your mood and write privately. Small notes today become clear patterns tomorrow.",
    tone: "bg-gradient-primary",
  },
  {
    icon: Wind,
    title: "Find your calm",
    body: "Guided breathing and grounding activities to steady your body when things feel heavy.",
    tone: "bg-gradient-sage",
  },
  {
    icon: Sprout,
    title: "Grow with confidence",
    body: "Gentle challenges for confidence, communication and personal goals — at your own pace.",
    tone: "bg-gradient-peach",
  },
] as const;

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [
      { title: "Welcome to MindLift" },
      {
        name: "description",
        content:
          "Discover how MindLift helps you track moods, calm anxiety and build confidence in a private, supportive space.",
      },
      { property: "og:title", content: "Welcome to MindLift" },
      {
        property: "og:description",
        content: "Mood journaling, calming exercises and confidence growth in one calm app.",
      },
    ],
  }),
  component: Onboarding,
});

function Onboarding() {
  const [step, setStep] = useState(0);
  const slide = slides[step] ?? slides[0];
  const Icon = slide.icon;
  const isLast = step === slides.length - 1;

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-gradient-calm px-6 pb-10 pt-8">
      <div className="flex items-center justify-between">
        <Logo />
        <Link to="/login" className="text-sm font-semibold text-primary">
          Skip
        </Link>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <span
          className={`flex h-28 w-28 items-center justify-center rounded-full ${slide.tone} shadow-card`}
        >
          <Icon className="h-12 w-12 text-primary-foreground" aria-hidden="true" />
        </span>
        <h2 className="mt-8 font-heading text-2xl font-bold text-foreground">{slide.title}</h2>
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">{slide.body}</p>

        <div className="mt-8 flex items-center gap-2">
          {slides.map((s, i) => (
            <span
              key={s.title}
              className={
                i === step
                  ? "h-2 w-6 rounded-full bg-primary transition-all"
                  : "h-2 w-2 rounded-full bg-border transition-all"
              }
            />
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {isLast ? (
          <>
            <Button asChild size="lg" className="h-12 w-full rounded-2xl text-base">
              <Link to="/register">Create my account</Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="lg"
              className="h-12 w-full rounded-2xl text-base"
            >
              <Link to="/login">I already have an account</Link>
            </Button>
          </>
        ) : (
          <Button
            size="lg"
            className="h-12 w-full rounded-2xl text-base"
            onClick={() => setStep((s) => Math.min(s + 1, slides.length - 1))}
          >
            Continue
          </Button>
        )}
      </div>
    </div>
  );
}
