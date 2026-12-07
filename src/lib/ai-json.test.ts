import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AiUnavailableError, generateJson, providerOrder } from "@/lib/ai-json";

const gemini = (payload: unknown) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] }), { status: 200 });
const groq = (payload: unknown) => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(payload) } }] }), { status: 200 });

const req = { prompt: "p", geminiSchema: {}, timeoutMs: 1000 };
const acceptOk = (raw: unknown) => ((raw as { ok?: boolean })?.ok ? (raw as { ok: boolean }) : null);
const urlOf = (call: unknown[]) => String(call[0]);

describe("providerOrder", () => {
  it("follows AI_DICT_PROVIDERS and skips providers without a key", () => {
    expect(providerOrder({ GEMINI_API_KEY: "g", GROQ_API_KEY: "q" })).toEqual(["gemini", "groq"]);
    expect(providerOrder({ AI_DICT_PROVIDERS: "groq,gemini", GEMINI_API_KEY: "g", GROQ_API_KEY: "q" })).toEqual(["groq", "gemini"]);
    expect(providerOrder({ GEMINI_API_KEY: "g" })).toEqual(["gemini"]);
    expect(providerOrder({ AI_DICT_PROVIDERS: "openai, groq", GROQ_API_KEY: "q" })).toEqual(["groq"]);
    expect(providerOrder({})).toEqual([]);
  });
});

describe("generateJson", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "g");
    vi.stubEnv("GROQ_API_KEY", "q");
    vi.stubEnv("AI_DICT_PROVIDERS", "gemini,groq");
    vi.stubEnv("GEMINI_SPEAKING_MODEL", "gem-model");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("uses the first provider when it works", async () => {
    const f = vi.fn().mockResolvedValue(gemini({ ok: true }));
    vi.stubGlobal("fetch", f);
    await expect(generateJson(req, acceptOk)).resolves.toEqual({ value: { ok: true }, provider: "gemini" });
    expect(f).toHaveBeenCalledTimes(1);
    expect(urlOf(f.mock.calls[0])).toContain("/models/gem-model:");
  });

  it("falls back to Groq when Gemini is out of quota (no retry on 429)", async () => {
    const f = vi.fn().mockResolvedValueOnce(new Response("quota", { status: 429 })).mockResolvedValueOnce(groq({ ok: true }));
    vi.stubGlobal("fetch", f);
    await expect(generateJson(req, acceptOk)).resolves.toEqual({ value: { ok: true }, provider: "groq" });
    expect(f).toHaveBeenCalledTimes(2);
    expect(urlOf(f.mock.calls[1])).toContain("api.groq.com");
  });

  it("retries Gemini overload before falling back", async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(new Response("busy", { status: 503 }))
      .mockResolvedValueOnce(gemini({ ok: true }));
    vi.stubGlobal("fetch", f);
    await expect(generateJson(req, acceptOk)).resolves.toMatchObject({ provider: "gemini" });
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("falls back when the result has the wrong structure", async () => {
    const f = vi.fn().mockResolvedValueOnce(gemini({ nope: 1 })).mockResolvedValueOnce(groq({ ok: true }));
    vi.stubGlobal("fetch", f);
    await expect(generateJson(req, acceptOk)).resolves.toMatchObject({ provider: "groq" });
  });

  it("throws when every provider fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("quota", { status: 429 })));
    await expect(generateJson(req, acceptOk)).rejects.toBeInstanceOf(AiUnavailableError);
  });

  it("throws when no provider is configured", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("GROQ_API_KEY", "");
    await expect(generateJson(req, acceptOk)).rejects.toBeInstanceOf(AiUnavailableError);
  });
});
