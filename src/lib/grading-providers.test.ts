import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GRADING_PROVIDERS, providerOrder } from "@/lib/ai-json";
import { AiBusyError, gradeSpeaking, type SpeakingTopicItem } from "@/lib/speaking";
import { gradeWriting, type WritingPromptItem } from "@/lib/writing";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const groqChat = (payload: unknown) => json({ choices: [{ message: { content: JSON.stringify(payload) } }] });
const geminiText = (payload: unknown) => json({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] });

const topic: SpeakingTopicItem = { id: "t", title: "Hometown", prompt: "Talk about your hometown.", level: "B1" };
const speakFb = { pronunciation: 70, fluency: 65, grammar: 60, overall: 66, comments: ["Tốt"], correctedSentences: [] };
const prompt: WritingPromptItem = { id: "p", title: "Email", level: "B1", kind: "EMAIL", prompt: "Write an email.", minWords: 50, maxWords: 120 };
const writeFb = { task: 6, coherence: 6.5, vocabulary: 6, grammar: 5.5, comments: ["Ổn"], corrections: [], vocabularyUpgrades: [] };

describe("grading providers", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "g");
    vi.stubEnv("GROQ_API_KEY", "q");
    vi.stubEnv("AI_GRADING_PROVIDERS", "");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("defaults to groq then gemini", () => {
    expect(providerOrder({ GEMINI_API_KEY: "g", GROQ_API_KEY: "q" }, GRADING_PROVIDERS)).toEqual(["groq", "gemini"]);
  });

  it("writing: graded by Groq first", async () => {
    const f = vi.fn().mockResolvedValue(groqChat(writeFb));
    vi.stubGlobal("fetch", f);
    const fb = await gradeWriting(prompt, "Dear John, I am writing to tell you about my trip.");
    expect(fb.overall).toBe(6);
    expect(String(f.mock.calls[0][0])).toContain("api.groq.com");
  });

  it("writing: falls back to Gemini when Groq fails, then AiBusyError when both fail", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(json({}, 429)).mockResolvedValueOnce(geminiText(writeFb)));
    await expect(gradeWriting(prompt, "Some text here for grading.")).resolves.toMatchObject({ grammar: 5.5 });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({}, 429)));
    await expect(gradeWriting(prompt, "Some text here for grading.")).rejects.toBeInstanceOf(AiBusyError);
  });

  it("speaking: Whisper transcript graded by Groq, with the estimate note", async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(json({ text: "My hometown is a small city near the sea.", duration: 6, segments: [{ avg_logprob: -0.2, no_speech_prob: 0.01 }] }))
      .mockResolvedValueOnce(groqChat(speakFb));
    vi.stubGlobal("fetch", f);
    const fb = await gradeSpeaking(topic, Buffer.from("audio"), "audio/webm");
    expect(fb.overall).toBe(66);
    expect(fb.comments.at(-1)).toContain("ước lượng");
    expect(String(f.mock.calls[0][0])).toContain("/audio/transcriptions");
    const prompt = JSON.parse(String(f.mock.calls[1][1].body)).messages[1].content as string;
    expect(prompt).toContain("My hometown is a small city");
  });

  it("speaking: silent recording scores 0 without calling the grader", async () => {
    const f = vi.fn().mockResolvedValueOnce(json({ text: "", duration: 3, segments: [] }));
    vi.stubGlobal("fetch", f);
    const fb = await gradeSpeaking(topic, Buffer.from("audio"), "audio/webm");
    expect(fb.overall).toBe(0);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("speaking: falls back to Gemini audio grading when Groq transcription fails", async () => {
    const f = vi.fn().mockResolvedValueOnce(json({}, 500)).mockResolvedValueOnce(geminiText(speakFb));
    vi.stubGlobal("fetch", f);
    const fb = await gradeSpeaking(topic, Buffer.from("audio"), "audio/webm");
    expect(fb.overall).toBe(66);
    expect(String(f.mock.calls[1][0])).toContain("generativelanguage.googleapis.com");
    const body = JSON.parse(String(f.mock.calls[1][1].body));
    expect(body.contents[0].parts[1].inlineData.mimeType).toBe("audio/webm");
  });
});
