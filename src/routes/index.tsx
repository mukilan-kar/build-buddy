import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Logo } from "@/components/mindlift/Logo";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MindLift — Calm mind, confident you" },
      {
        name: "description",
        content:
          "MindLift is a private mental wellness companion for students and young adults: mood journaling, calming exercises, confidence building and personal growth.",
      },
      { property: "og:title", content: "MindLift — Calm mind, confident you" },
      {
        property: "og:description",
        content:
          "Track your mood, journal privately, breathe, and grow your confidence in one calm space.",
      },
    ],
  }),
  component: Splash,
});

function Splash() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => {
      navigate({ to: session ? "/home" : "/onboarding", replace: true });
    }, 1200);
    return () => clearTimeout(timer);
  }, [loading, session, navigate]);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center bg-gradient-calm px-8 text-center">
      <div className="animate-breathe">
        <Logo showWordmark={false} />
      </div>
      <h1 className="mt-6 font-heading text-3xl font-extrabold tracking-tight text-foreground">
        Mind<span className="text-primary">Lift</span>
      </h1>
      <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
        A calm, private space to understand your feelings and grow every day.
      </p>
      <p className="mt-10 text-xs text-muted-foreground">Preparing your space…</p>
    </div>
  );
}
