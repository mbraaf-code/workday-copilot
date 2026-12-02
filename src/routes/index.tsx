import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarCheck, Mail, MessageSquare, ListTodo, Flame, CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Disclaimer } from "@/components/ai-bits";
import { useLocalStorage } from "@/lib/use-local-storage";
import type { Task } from "@/lib/planner-types";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Dashboard · AI Workplace Productivity Assistant" }, { name: "description", content: "Your AI workspace for emails, schedules and workplace questions." }, { property: "og:title", content: "Dashboard · AI Workplace Productivity Assistant" }, { property: "og:description", content: "Your AI workspace for emails, schedules and workplace questions." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Dashboard,
});

const features = [
  { to: "/email", icon: Mail, title: "Smart Email Generator", desc: "Turn quick notes into polished emails in a formal, friendly or persuasive tone." },
  { to: "/planner", icon: CalendarCheck, title: "AI Task Planner", desc: "Add tasks, deadlines and priorities and get an organised daily or weekly schedule." },
  { to: "/chat", icon: MessageSquare, title: "AI Chat Assistant", desc: "Chat about work or everyday topics and get practical, contextual answers." },
] as const;

function Dashboard() {
  const [tasks] = useLocalStorage<Task[]>("wa.tasks", []);
  const open = tasks.filter((t) => !t.done);
  const high = open.filter((t) => t.priority === "High").length;
  const stats = [
    { label: "Open tasks", value: open.length, icon: ListTodo },
    { label: "High priority", value: high, icon: Flame },
    { label: "Completed", value: tasks.length - open.length, icon: CheckCircle2 },
  ];
  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-primary p-6 text-primary-foreground shadow-card sm:p-8">
        <p className="text-sm font-medium opacity-80">Welcome back</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">What would you like to get done today?</h1>
        <p className="mt-2 max-w-xl text-sm opacity-90">Write emails, plan your work and get advice — all in one place.</p>
      </section>
      <section className="grid grid-cols-3 gap-3 sm:gap-4">
        {stats.map((s) => (
          <Card key={s.label} className="gap-1 p-4 shadow-card">
            <s.icon className="size-5 text-primary-glow" />
            <p className="text-2xl font-bold">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </Card>
        ))}
      </section>
      <section className="grid gap-4 md:grid-cols-3">
        {features.map((f) => (
          <Link key={f.to} to={f.to} className="group">
            <Card className="h-full gap-3 p-5 shadow-card transition hover:-translate-y-0.5 hover:border-primary-glow">
              <div className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary"><f.icon className="size-5" /></div>
              <h2 className="font-semibold">{f.title}</h2>
              <p className="text-sm text-muted-foreground">{f.desc}</p>
              <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-primary">Open <ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
            </Card>
          </Link>
        ))}
      </section>
      <div className="space-y-2">
        <Disclaimer />
        <Link to="/settings" className="inline-flex items-center gap-1 text-sm font-semibold text-primary">Read the full Responsible AI guidance in Settings <ArrowRight className="size-4" /></Link>
      </div>
    </div>
  );
}
