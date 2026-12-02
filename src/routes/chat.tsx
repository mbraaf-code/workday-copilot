import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Bot, Loader2, Pencil, Send, Trash2, User, Check } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton, Disclaimer, PageHeader } from "@/components/ai-bits";
import { useLocalStorage } from "@/lib/use-local-storage";
import { chatReply } from "@/lib/ai.functions";

export const Route = createFileRoute("/chat")({
  head: () => ({ meta: [{ title: "Workplace Chatbot · AI Workplace Productivity Assistant" }, { name: "description", content: "Ask workplace questions and get practical, contextual advice." }, { property: "og:title", content: "Workplace Chatbot · AI Workplace Productivity Assistant" }, { property: "og:description", content: "Ask workplace questions and get practical, contextual advice." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ChatPage,
});

type Msg = { role: "user" | "assistant"; content: string };
const suggestions = [
  "How do I ask for a raise after one year in my role?",
  "My colleague keeps interrupting me in meetings. How should I handle it?",
  "How can I run a more productive weekly team meeting?",
  "How do I give constructive feedback to a junior team member?",
];

function Formatted({ text }: { text: string }) {
  return (
    <div className="space-y-1 text-sm leading-relaxed">
      {text.split("\n").map((line, i) => {
        const bullet = /^\s*([-*]|\d+\.)\s+/.exec(line);
        const body = bullet ? line.slice(bullet[0].length) : line.replace(/^#+\s*/, "");
        const parts = body.split(/(\*\*[^*]+\*\*)/g).map((p, j) => p.startsWith("**") && p.endsWith("**") ? <strong key={j}>{p.slice(2, -2)}</strong> : <span key={j}>{p}</span>);
        if (!line.trim()) return <div key={i} className="h-1" />;
        return bullet ? <div key={i} className="flex gap-2 pl-1"><span className="shrink-0 text-primary-glow">{bullet[1]?.endsWith(".") ? bullet[1] : "•"}</span><p>{parts}</p></div> : <p key={i} className={/^#/.test(line) ? "font-semibold" : ""}>{parts}</p>;
      })}
    </div>
  );
}

function ChatPage() {
  const reply = useServerFn(chatReply);
  const [messages, setMessages] = useLocalStorage<Msg[]>("wa.chat", []);
  const [role, setRole] = useLocalStorage("wa.role", "");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages.length, loading]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    const next = [...messages, { role: "user" as const, content: q }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await reply({ data: { messages: next, role } });
      if (res.error) toast.error(res.error);
      else setMessages([...next, { role: "assistant", content: res.text.trim() }]);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader title="Workplace Chatbot" description="Ask anything about work — communication, management, career or productivity." />
      <Card className="flex h-[calc(100dvh-14rem)] min-h-[28rem] flex-col gap-0 overflow-hidden p-0 shadow-card">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b p-3">
          <Input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Your role (e.g. Marketing manager) for tailored advice" aria-label="Your role" className="h-9" />
          <Button variant="ghost" size="sm" disabled={!messages.length} onClick={() => setMessages([])}><Trash2 /> <span className="hidden sm:inline">Clear</span></Button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.length === 0 && (
            <div className="mx-auto max-w-lg py-6 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary"><Bot className="size-6" /></div>
              <p className="mt-3 font-semibold">Hi, I'm WorkMate. How can I help?</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {suggestions.map((s) => <button key={s} onClick={() => send(s)} className="rounded-lg border bg-card p-3 text-left text-sm hover:border-primary-glow hover:bg-accent">{s}</button>)}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-2 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
              <div className={`flex size-8 shrink-0 items-center justify-center rounded-full ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary text-primary"}`}>{m.role === "user" ? <User className="size-4" /> : <Bot className="size-4" />}</div>
              <div className={`min-w-0 max-w-[85%] rounded-2xl px-4 py-2.5 ${m.role === "user" ? "bg-primary text-primary-foreground" : "border bg-card"}`}>
                {editing === i ? (
                  <Textarea value={m.content} rows={8} aria-label="Edit response" onChange={(e) => setMessages(messages.map((x, j) => (j === i ? { ...x, content: e.target.value } : x)))} />
                ) : m.role === "user" ? <p className="whitespace-pre-wrap text-sm">{m.content}</p> : <Formatted text={m.content} />}
                {m.role === "assistant" && (
                  <div className="mt-2 flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setEditing(editing === i ? null : i)}>{editing === i ? <><Check /> Done</> : <><Pencil /> Edit</>}</Button>
                    <CopyButton text={m.content} />
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> WorkMate is thinking…</div>
          )}
          <div ref={endRef} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void send(input); }} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 border-t p-3">
          <Textarea value={input} onChange={(e) => setInput(e.target.value)} rows={1} aria-label="Message"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }}
            placeholder="Ask a workplace question…" className="min-h-10 resize-none" />
          <Button type="submit" disabled={loading || !input.trim()} aria-label="Send" className="h-10 bg-gradient-primary"><Send /></Button>
        </form>
      </Card>
      <Disclaimer className="mt-4" />
    </div>
  );
}
