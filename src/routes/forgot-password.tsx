import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/mindlift/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset your password — MindLift" },
      {
        name: "description",
        content: "Forgot your MindLift password? Send yourself a secure reset link by email.",
      },
      { property: "og:title", content: "Reset your password — MindLift" },
      {
        property: "og:description",
        content: "Send yourself a secure link to set a new MindLift password.",
      },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSubmitting(false);

    if (error) {
      toast.error("We couldn't send the reset link right now. Please try again shortly.");
      return;
    }
    setSent(true);
  }

  return (
    <AuthShell
      title="Forgot your password?"
      description="It happens. Enter your email and we'll send you a secure reset link."
      backTo="/login"
    >
      {sent ? (
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sage-soft text-sage">
            <MailCheck className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="text-sm leading-relaxed text-muted-foreground">
            If an account exists for{" "}
            <span className="font-semibold text-foreground">{email}</span>, a reset link is on its
            way.
          </p>
          <Button asChild size="lg" className="h-12 w-full rounded-2xl text-base">
            <Link to="/login">Back to sign in</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-12 rounded-2xl"
            />
          </div>
          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="h-12 w-full rounded-2xl text-base"
          >
            {submitting ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              "Send reset link"
            )}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
