import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  handlers: [] as Array<(args: { data: unknown }) => unknown>,
  runText: vi.fn().mockResolvedValue({ text: "A helpful answer" }),
}));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    inputValidator: () => ({
      handler: (fn: (args: { data: unknown }) => unknown) => {
        mocks.handlers.push(fn);
        return fn;
      },
    }),
  }),
}));
vi.mock("@/lib/ai.server", () => ({ runText: mocks.runText }));

import "@/lib/ai.functions";

describe("Chat requests", () => {
  beforeEach(() => mocks.runText.mockClear());

  it("sends a non-work prompt to the AI and returns its response", async () => {
    const handler = mocks.handlers.at(-1);
    if (!handler) throw new Error("Missing chat handler");
    const messages = [{ role: "user", content: "Suggest a vegetarian dinner." }];
    expect(await handler({ data: { messages, role: "Manager" } })).toEqual({ text: "A helpful answer" });
    expect(mocks.runText).toHaveBeenCalledWith(expect.any(String), messages);
  });

  it("preserves every conversation turn, including turns older than the previous limits", async () => {
    const handler = mocks.handlers.at(-1);
    if (!handler) throw new Error("Missing chat handler");
    const messages = Array.from({ length: 45 }, (_, index) => ({
      role: index % 2 === 0 ? "user" : "assistant",
      content: `Turn ${index}`,
    }));
    await handler({ data: { messages, role: "" } });
    expect(mocks.runText).toHaveBeenCalledWith(expect.any(String), messages);
    expect(mocks.runText.mock.calls[0]?.[1]).toHaveLength(45);
  });
});