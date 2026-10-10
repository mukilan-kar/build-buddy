import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { LogOut, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { profileQueryOptions } from "@/lib/profile";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Profile — MindLift" },
      {
        name: "description",
        content: "Manage your MindLift profile, account details and privacy preferences.",
      },
      { property: "og:title", content: "Profile — MindLift" },
      { property: "og:description", content: "Manage your MindLift account and preferences." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: profile, isLoading } = useQuery(profileQueryOptions(user?.id));

  const [fullName, setFullName] = useState("");
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name ?? "");
  }, [profile?.full_name]);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: user.id, full_name: fullName.trim() });
    setSaving(false);

    if (error) {
      toast.error("We couldn't save your profile just now. Please try again.");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["profile", user.id] });
    toast.success("Profile updated.");
  }

  async function handleSignOut() {
    setSigningOut(true);
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  }

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      })
    : "—";

  return (
    <AppShell title="Profile" subtitle="Your account and privacy" showProfile={false}>
      <div className="space-y-5">
        <SectionCard className="flex items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-primary font-heading text-xl font-bold text-primary-foreground">
            {(profile?.full_name || user?.email || "M").charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate font-heading text-lg font-bold text-foreground">
              {profile?.full_name || "Your name"}
            </p>
            <p className="truncate text-sm text-muted-foreground">{user?.email}</p>
            <p className="mt-1 text-xs text-muted-foreground">Member since {memberSince}</p>
          </div>
        </SectionCard>

        <SectionCard>
          <h2 className="font-heading text-base font-bold text-foreground">Edit profile</h2>
          {isLoading ? (
            <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Loading your details…
            </div>
          ) : (
            <form onSubmit={handleSave} className="mt-3 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="fullName">Display name</Label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="How should we greet you?"
                  className="h-12 rounded-2xl"
                />
              </div>
              <Button
                type="submit"
                size="lg"
                disabled={saving}
                className="h-12 w-full rounded-2xl text-base"
              >
                {saving ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  "Save changes"
                )}
              </Button>
            </form>
          )}
        </SectionCard>

        <SectionCard className="bg-accent">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-sage" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-accent-foreground">
              Your moods, journal entries and reflections are private to your account and only
              visible to you.
            </p>
          </div>
        </SectionCard>

        <Button
          variant="outline"
          size="lg"
          onClick={handleSignOut}
          disabled={signingOut}
          className="h-12 w-full rounded-2xl text-base"
        >
          {signingOut ? (
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          ) : (
            <>
              <LogOut className="h-5 w-5" aria-hidden="true" />
              Log out
            </>
          )}
        </Button>
      </div>
    </AppShell>
  );
}
