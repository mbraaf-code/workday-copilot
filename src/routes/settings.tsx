import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Disclaimer, PageHeader } from "@/components/ai-bits";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings · AI Workplace Productivity Assistant" }, { name: "description", content: "Responsible AI guidance and saved data settings." }, { property: "og:title", content: "Settings · AI Workplace Productivity Assistant" }, { property: "og:description", content: "Responsible AI guidance and saved data settings." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: SettingsPage,
});

const principles = [
  "Review and fact-check every AI-generated email, schedule and answer before using it.",
  "Edit outputs so they match your voice, your company's policies and the situation.",
  "Don't paste confidential, personal or sensitive company information into the assistant.",
  "AI can be wrong, out of date or biased — use your own judgement for important decisions.",
  "You stay responsible for anything you send or act on.",
];

const keys = ["wa.plannerPrefs", "wa.schedule", "wa.chat", "wa.role", "wa.emailPrefs"];

function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Responsible AI guidance and your saved data." />
      <Card className="gap-4 p-6 shadow-card">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary"><ShieldCheck className="size-5" /></div>
          <h2 className="text-lg font-semibold">Responsible AI disclaimer</h2>
        </div>
        <ul className="list-disc space-y-2 pl-5 text-sm text-foreground/85">
          {principles.map((p) => <li key={p}>{p}</li>)}
        </ul>
        <Disclaimer />
      </Card>
      <Card className="gap-3 p-6 shadow-card">
        <h2 className="text-lg font-semibold">Saved data</h2>
        <p className="text-sm text-muted-foreground">Your tasks are saved securely to your account online. Your schedule, chat history and preferences are saved in this browser.</p>
        <div>
          <Button variant="destructive" onClick={() => {
            if (!confirm("Delete the schedules, chats and preferences saved in this browser? Your tasks stay in your account.")) return;
            keys.forEach((k) => localStorage.removeItem(k));
            toast.success("Saved data cleared");
          }}><Trash2 /> Clear browser data</Button>
        </div>
      </Card>
    </div>
  );
}
