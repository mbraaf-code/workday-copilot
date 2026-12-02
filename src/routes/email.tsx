import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2, Sparkles, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { CopyButton, Disclaimer, PageHeader } from "@/components/ai-bits";
import { useLocalStorage } from "@/lib/use-local-storage";
import { generateEmail } from "@/lib/ai.functions";

export const Route = createFileRoute("/email")({
  head: () => ({ meta: [{ title: "Smart Email Generator · AI Workplace Productivity Assistant" }, { name: "description", content: "Generate professional emails in formal, friendly or persuasive tones." }, { property: "og:title", content: "Smart Email Generator · AI Workplace Productivity Assistant" }, { property: "og:description", content: "Generate professional emails in formal, friendly or persuasive tones." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: EmailPage,
});

const tones = ["Formal", "Friendly", "Persuasive"] as const;
type Tone = (typeof tones)[number];

function EmailPage() {
  const gen = useServerFn(generateEmail);
  const [prefs, setPrefs] = useLocalStorage<{ tone: Tone; senderName: string }>("wa.emailPrefs", { tone: "Formal", senderName: "" });
  const [instructions, setInstructions] = useState("");
  const [recipient, setRecipient] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function run() {
    if (instructions.trim().length < 3) { toast.error("Describe what the email should say."); return; }
    setLoading(true);
    try {
      const res = await gen({ data: { instructions, tone: prefs.tone, recipient, senderName: prefs.senderName } });
      if (res.error) toast.error(res.error);
      else setEmail(res.text.trim());
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader title="Smart Email Generator" description="Describe what you need and get a ready-to-edit professional email." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="gap-4 p-5 shadow-card">
          <div className="space-y-2">
            <Label htmlFor="instr">What should the email say?</Label>
            <Textarea id="instr" rows={6} value={instructions} onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g. Ask my manager for Friday off to attend a family event; I've finished the Q3 report and Sam can cover client calls." />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="rec">Recipient (optional)</Label>
              <Input id="rec" value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="e.g. Sarah, my manager" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sender">Your name</Label>
              <Input id="sender" value={prefs.senderName} onChange={(e) => setPrefs({ ...prefs, senderName: e.target.value })} placeholder="e.g. Alex Morgan" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Tone</Label>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tone">
              {tones.map((t) => (
                <button key={t} type="button" role="radio" aria-checked={prefs.tone === t} onClick={() => setPrefs({ ...prefs, tone: t })}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${prefs.tone === t ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent"}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>
          <Button onClick={run} disabled={loading} className="bg-gradient-primary">
            {loading ? <Loader2 className="animate-spin" /> : <Sparkles />} {loading ? "Writing…" : "Generate email"}
          </Button>
        </Card>
        <Card className="gap-3 p-5 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">Your email</h2>
            <div className="flex gap-2">
              {email && <Button variant="ghost" size="sm" onClick={run} disabled={loading}><RotateCcw /> Regenerate</Button>}
              <CopyButton text={email} />
            </div>
          </div>
          {loading ? (
            <div className="space-y-2 py-2">{[90, 70, 100, 85, 60, 95, 40].map((w, i) => <Skeleton key={i} className="h-4" style={{ width: `${w}%` }} />)}</div>
          ) : (
            <Textarea aria-label="Generated email" value={email} onChange={(e) => setEmail(e.target.value)} rows={16}
              placeholder="Your generated email will appear here. You can edit it freely before copying." className="min-h-80 font-[inherit]" />
          )}
          <Disclaimer />
        </Card>
      </div>
    </div>
  );
}
