import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/mindlift/AppShell";
import { ComingSoon } from "@/components/mindlift/SectionCard";

export const Route = createFileRoute("/_authenticated/grow")({
  head: () => ({
    meta: [
      { title: "Grow — MindLift" },
      {
        name: "description",
        content: "Build confidence and communication skills with small, gentle daily challenges.",
      },
      { property: "og:title", content: "Grow — MindLift" },
      {
        property: "og:description",
        content: "Confidence and communication practice, one small step at a time.",
      },
    ],
  }),
  component: GrowPage,
});

function GrowPage() {
  return (
    <AppShell title="Grow" subtitle="Small steps, real confidence">
      <ComingSoon
        title="Confidence & communication"
        description="Daily challenges, affirmations and scenario practice will appear here in a later phase."
      />
    </AppShell>
  );
}
