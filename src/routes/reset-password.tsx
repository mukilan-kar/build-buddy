import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/mindlift/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password — MindLift" },
      {
        name: "description",
        content: "Choose a new password for your MindLift account and get back to your journey.",
      },
      { property: "og:title", content: "Set a new password — MindLift" },
      {
        property: "og:description",
        content: "Choose a new MindLift password to regain access to your private space.",
      },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (password.length < 6) {
      toast.error("Please choose a password with at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      toast.error("Those passwords don't match yet.");
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSubmitting(false);

    if (error) {
      toast.error("We couldn't update your password. Try requesting a fresh reset link.");
      return;
    }
    toast.success("Your password is updated.");
    navigate({ to: "/home", replace: true });
  }

  return (
    <AuthShell
      title="Set a new password"
      description="Choose something you'll remember. You'll stay signed in afterwards."
      backTo="/login"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="password">New password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="h-12 rounded-2xl"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm">Confirm password</Label>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Repeat your new password"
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
            "Update password"
          )}
        </Button>
      </form>
    </AuthShell>
  );
}
