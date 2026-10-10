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
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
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
    }, 6000);
    return () => clearTimeout(timer);
  }, [loading, session, navigate]);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center bg-gradient-calm px-8 py-10 text-center">
      <div className="animate-breathe">
        <Logo showWordmark={false} />
      </div>
      <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight text-foreground">
        MIND<span className="text-primary">LIFT</span>
      </h1>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
        A Mobile Application Platform for Psychological Wellness
      </p>

      <div className="mt-8 w-full space-y-5 rounded-3xl bg-card/70 p-5 shadow-soft">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Developed by
          </p>
          <p className="mt-1 font-heading text-sm font-bold text-foreground">MUKILAN KAR</p>
          <p className="font-heading text-sm font-bold text-foreground">GOKUL V</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            B.Sc. Computer Science
            <br />
            (Data Science and Analytics)
          </p>
        </div>

        <div className="border-t border-border pt-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Under the guidance of
          </p>
          <p className="mt-1 font-heading text-sm font-bold text-foreground">
            D. SUBHA SHREE, MCA., Ph.D.
          </p>
          <p className="text-xs text-muted-foreground">Assistant Professor</p>
          <p className="mt-1 text-xs font-medium text-foreground">
            SSM College of Arts and Science
          </p>
        </div>
      </div>

      <p className="mt-8 text-xs text-muted-foreground">Preparing your space…</p>
    </div>
  );
}
