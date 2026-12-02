import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";

type Msg = { role: "user" | "assistant"; content: string };

export async function runText(
  instructions: string,
  input: string | Msg[],
  schema?: { name: string; schema: Record<string, unknown> },
): Promise<{ text: string; error?: string }> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6.1-sol",
      instructions,
      input: typeof input === "string" ? input : input.map((m) => ({ role: m.role, content: m.content })),
      ...(schema
        ? { text: { format: { type: "json_schema", name: schema.name, schema: schema.schema, strict: true } } }
        : {}),
    });
    let text = "";
    for await (const ev of stream) {
      if (ev.type === "response.output_text.delta") text += ev.delta;
    }
    return { text };
  } catch (e) {
    console.error("AI error", e);
    if (e instanceof GatewayError) {
      if (e.httpStatus === 429) return { text: "", error: "Too many requests right now. Please wait a moment and try again." };
      if (e.httpStatus === 402) return { text: "", error: "AI credits have run out. Please top up to continue." };
    }
    return { text: "", error: "The AI assistant couldn't respond. Please try again." };
  }
}
