import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { runText } from "./ai.server";

const TONES = {
  Formal: "formal, polished and respectful; no slang or contractions",
  Friendly: "warm, approachable and conversational while staying professional",
  Persuasive: "confident and compelling; lead with benefits, address objections and end with a clear call to action",
} as const;

export const generateEmail = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        instructions: z.string().min(3).max(4000),
        tone: z.enum(["Formal", "Friendly", "Persuasive"]),
        recipient: z.string().max(200),
        senderName: z.string().max(100),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const sys = `You are an expert business writer drafting workplace emails.
ROLE: Write one complete, realistic, ready-to-send email.
TONE: ${TONES[data.tone]}.
FORMAT:
Subject: <concise specific subject line>

<greeting>,

<body: 2-4 short paragraphs with concrete details taken from the instructions>

<sign-off>,
<sender name>
RULES:
- Use only facts from the instructions; where a specific detail is missing, insert a clear placeholder in [square brackets], e.g. [date].
- No generic filler, no markdown, no explanations before or after the email.`;
    const user = `Recipient: ${data.recipient || "not specified"}
Sender name: ${data.senderName || "[Your Name]"}
Instructions: ${data.instructions}`;
    return runText(sys, user);
  });

const taskSchema = z.object({
  title: z.string().max(200),
  deadline: z.string().max(40),
  priority: z.enum(["High", "Medium", "Low"]),
  duration: z.number().min(5).max(1440),
});

export const planSchedule = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        tasks: z.array(taskSchema).min(1).max(40),
        mode: z.enum(["daily", "weekly"]),
        today: z.string().max(40),
        workStart: z.string().max(10),
        workEnd: z.string().max(10),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const sys = `You are a productivity coach who builds realistic work schedules.
GOAL: Build a ${data.mode} schedule starting ${data.today}, working hours ${data.workStart}-${data.workEnd}${data.mode === "weekly" ? ", Monday to Friday" : ""}.
RULES:
- Order by urgency (closest deadline) and priority (High > Medium > Low). Schedule every task before its deadline when possible.
- Use each task's estimated duration in minutes; split tasks longer than 2 hours into blocks.
- Put demanding High-priority work in the morning, add 10-15 minute breaks between long blocks and a lunch break.
- Never overlap slots or exceed working hours. If something can't fit, say so in tips.
- "day" is a label like "Monday 7 Dec" (use the real dates). Times are 24h HH:MM.
- "note" is one short, specific suggestion for that block. "tips" are 2-4 specific, non-generic observations about this workload.`;
    const res = await runText(sys, JSON.stringify(data.tasks), {
      name: "schedule",
      schema: {
        type: "object",
        additionalProperties: false,
        required: ["days", "tips"],
        properties: {
          days: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["day", "slots"],
              properties: {
                day: { type: "string" },
                slots: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: ["start", "end", "task", "priority", "note"],
                    properties: {
                      start: { type: "string" },
                      end: { type: "string" },
                      task: { type: "string" },
                      priority: { type: "string", enum: ["High", "Medium", "Low", "Break"] },
                      note: { type: "string" },
                    },
                  },
                },
              },
            },
          },
          tips: { type: "array", items: { type: "string" } },
        },
      },
    });
    if (res.error) return { error: res.error, schedule: null };
    try {
      return { schedule: JSON.parse(res.text) as Schedule, error: null };
    } catch {
      return { error: "The schedule came back in an unexpected format. Please try again.", schedule: null };
    }
  });

export type Slot = { start: string; end: string; task: string; priority: "High" | "Medium" | "Low" | "Break"; note: string };
export type Schedule = { days: { day: string; slots: Slot[] }[]; tips: string[] };

export const chatReply = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        messages: z
          .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(8000) }))
          .min(1),
        role: z.string().max(100),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const sys = `You are WorkMate, an interactive AI workplace assistant and helpful general-purpose conversational assistant.
SCOPE: Answer both workplace and non-work-related prompts, including everyday questions, learning, hobbies, travel, cooking and creative requests. Never reject or redirect a question merely because it is unrelated to work.
USER CONTEXT: The user's role is "${data.role || "not specified"}". Tailor workplace advice to it when relevant; do not force workplace framing onto other topics.
HOW TO ANSWER:
- Address the user's exact situation using details from the conversation; refer back to earlier messages.
- Give concrete, actionable steps, example phrasing or scripts where useful, and point out trade-offs.
- If key context is missing, give your best answer and ask one focused follow-up question.
- Keep it concise: short paragraphs or bullet points, light markdown (bold, lists) only.
- For legal, medical or financial matters, give general guidance and recommend consulting HR or a qualified professional.
- Be honest about uncertainty and your capabilities. Do not claim live search, current information or actions you have not performed.
- Reply in the user's language unless they request another language.`;
    return runText(sys, data.messages);
  });
