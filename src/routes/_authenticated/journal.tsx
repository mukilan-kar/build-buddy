import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/mindlift/AppShell";
import { ComingSoon } from "@/components/mindlift/SectionCard";

export const Route = createFileRoute("/_authenticated/journal")({
  head: () => ({
    meta: [
      { title: "Journal — MindLift" },
      {
        name: "description",
        content: "Your private MindLift journal: write freely and track how your mood shifts.",
      },
      { property: "og:title", content: "Journal — MindLift" },
      { property: "og:description", content: "Write privately and track your mood over time." },
    ],
  }),
  component: JournalPage,
});

function JournalPage() {
  return (
    <AppShell title="Journal" subtitle="A private page, just for you">
      <ComingSoon
        title="Mood & journaling"
        description="Daily mood check-ins, guided prompts and private entries will live here."
      />
    </AppShell>
  );
}
