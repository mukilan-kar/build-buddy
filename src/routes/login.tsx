import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/mindlift/AuthShell";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — MindLift" },
      {
        name: "description",
        content: "Sign in to MindLift with Google to continue your private wellness journey.",
      },
      { property: "og:title", content: "Sign in — MindLift" },
      {
        property: "og:description",
        content: "Welcome back to your calm space. Continue with Google.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.5 5.5 0 0 1-2.39 3.61v3h3.86c2.26-2.08 3.58-5.15 3.58-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.08 7.95-2.93l-3.87-3c-1.07.72-2.44 1.15-4.08 1.15-3.13 0-5.79-2.11-6.74-4.96H1.28v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.26 14.26a7.2 7.2 0 0 1 0-4.52V6.65H1.28a12 12 0 0 0 0 10.7l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.17 15.23 0 12 0 7.36 0 3.35 2.67 1.28 6.65l3.98 3.09C6.21 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

function LoginPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (session) navigate({ to: "/home", replace: true });
  }, [session, navigate]);

  async function handleGoogle() {
    setSubmitting(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });

      if (result.error) {
        setSubmitting(false);
        toast.error("We couldn't sign you in just now. Please try again.");
        return;
      }

      if (result.redirected) return;

      toast.success("Welcome back to MindLift.");
      navigate({ to: "/home", replace: true });
    } catch {
      setSubmitting(false);
      toast.error("Sign-in was cancelled. You can try again whenever you're ready.");
    }
  }

  return (
    <AuthShell
      title="Welcome Back 🌿"
      description="Your space is exactly how you left it. Sign in with Google to continue."
    >
      <div className="space-y-4">
        <Button
          type="button"
          size="lg"
          variant="outline"
          disabled={submitting}
          onClick={handleGoogle}
          className="h-12 w-full gap-3 rounded-2xl bg-card text-base font-semibold"
        >
          {submitting ? (
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          ) : (
            <GoogleIcon />
          )}
          Continue with Google
        </Button>

        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          Your journal and mood data stay private to your account.
        </p>
      </div>
    </AuthShell>
  );
}
