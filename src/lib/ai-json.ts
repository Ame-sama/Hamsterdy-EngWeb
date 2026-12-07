// JSON generation with provider fallback (Gemini, Groq), plus Groq speech-to-text.
// Providers are tried in the order of an env variable (AI_DICT_PROVIDERS for
// the dictionary, AI_GRADING_PROVIDERS for Writing/Speaking grading), skipping
// any without an API key; when one fails (quota, overload, timeout, bad JSON)
// the next is used.

export class AiUnavailableError extends Error {}

export const AI_PROVIDERS = ["gemini", "groq"] as const;
export type AiProvider = (typeof AI_PROVIDERS)[number];

const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
// Check https://console.groq.com/docs/models and set GROQ_MODEL if this one is retired.
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
const OVERLOAD_RETRIES = 2;

type Request = {
  prompt: string;
  /** Gemini responseSchema (OpenAPI subset). Groq gets JSON mode; the prompt must describe the shape. */
  geminiSchema: object;
  timeoutMs: number;
  /** Overrides GEMINI_SPEAKING_MODEL for this request. */
  geminiModel?: string;
};

export type ProviderSetting = { envVar: string; fallback: string };
export const DICT_PROVIDERS: ProviderSetting = { envVar: "AI_DICT_PROVIDERS", fallback: "gemini,groq" };
export const GRADING_PROVIDERS: ProviderSetting = { envVar: "AI_GRADING_PROVIDERS", fallback: "groq,gemini" };

/** Providers to try, in order, that have an API key configured. */
export function providerOrder(env: Record<string, string | undefined> = process.env, setting: ProviderSetting = DICT_PROVIDERS): AiProvider[] {
  const wanted = (env[setting.envVar] || setting.fallback)
    .split(",")
    .map((p) => p.trim().toLowerCase())
    .filter((p): p is AiProvider => (AI_PROVIDERS as readonly string[]).includes(p));
  const hasKey: Record<AiProvider, boolean> = { gemini: !!env.GEMINI_API_KEY, groq: !!env.GROQ_API_KEY };
  return [...new Set(wanted)].filter((p) => hasKey[p]);
}

/** fetch with a timeout; retries 503 (overload) only, since 429 is usually a quota. */
async function post(url: string, init: RequestInit, timeoutMs: number, label: string): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    let res: Response;
    try {
      res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    } catch (err) {
      throw new AiUnavailableError(`${label} request failed: ${(err as Error).message}`);
    }
    if (res.status === 503 && attempt < OVERLOAD_RETRIES) {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      continue;
    }
    if (!res.ok) throw new AiUnavailableError(`${label} HTTP ${res.status}`);
    return res.json();
  }
}

function parseJson(text: string | undefined, label: string): unknown {
  if (!text) throw new AiUnavailableError(`${label} empty response`);
  try {
    return JSON.parse(text);
  } catch {
    throw new AiUnavailableError(`${label} invalid JSON`);
  }
}

async function viaGemini(req: Request): Promise<unknown> {
  const model = req.geminiModel || process.env.GEMINI_SPEAKING_MODEL || DEFAULT_GEMINI_MODEL;
  const data = (await post(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: req.prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: req.geminiSchema,
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    },
    req.timeoutMs,
    `gemini ${model}`
  )) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  return parseJson(data.candidates?.[0]?.content?.parts?.[0]?.text, `gemini ${model}`);
}

async function viaGroq(req: Request): Promise<unknown> {
  const model = process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL;
  const data = (await post(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You reply with a single valid JSON object only." },
          { role: "user", content: req.prompt },
        ],
      }),
    },
    req.timeoutMs,
    `groq ${model}`
  )) as { choices?: { message?: { content?: string } }[] };
  return parseJson(data.choices?.[0]?.message?.content, `groq ${model}`);
}

const CALL: Record<AiProvider, (req: Request) => Promise<unknown>> = { gemini: viaGemini, groq: viaGroq };

/**
 * Generate JSON with the first provider that succeeds. `accept` validates the
 * result; a rejected result also moves on to the next provider.
 */
export async function generateJson<T>(
  req: Request,
  accept: (raw: unknown) => T | null,
  setting: ProviderSetting = DICT_PROVIDERS
): Promise<{ value: T; provider: AiProvider }> {
  const order = providerOrder(process.env, setting);
  if (!order.length) throw new AiUnavailableError("no AI provider configured (GEMINI_API_KEY / GROQ_API_KEY)");
  const failures: string[] = [];
  for (const provider of order) {
    try {
      const value = accept(await CALL[provider](req));
      if (value !== null) return { value, provider };
      failures.push(`${provider}: invalid structure`);
    } catch (err) {
      failures.push((err as Error).message);
    }
  }
  throw new AiUnavailableError(failures.join("; "));
}

// ---------- speech-to-text (Groq Whisper) ----------

// Check https://console.groq.com/docs/models and set GROQ_STT_MODEL if retired.
const DEFAULT_GROQ_STT_MODEL = "whisper-large-v3-turbo";

const AUDIO_EXT: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/flac": "flac",
  "audio/aac": "m4a",
};

export type Transcript = {
  text: string;
  durationSec: number;
  /** 0-1: how sure the recogniser was (mean segment probability); a rough pronunciation-clarity hint. */
  confidence: number;
};

type WhisperVerbose = { text?: string; duration?: number; segments?: { avg_logprob?: number; no_speech_prob?: number }[] };

/** Transcribe English speech with Groq Whisper. Throws AiUnavailableError on failure. */
export async function transcribeGroq(audio: Buffer, mimeType: string, timeoutMs: number): Promise<Transcript> {
  if (!process.env.GROQ_API_KEY) throw new AiUnavailableError("GROQ_API_KEY is not set");
  const model = process.env.GROQ_STT_MODEL || DEFAULT_GROQ_STT_MODEL;
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(audio)], { type: mimeType }), `answer.${AUDIO_EXT[mimeType] ?? "webm"}`);
  form.append("model", model);
  form.append("language", "en");
  form.append("response_format", "verbose_json");
  form.append("temperature", "0");
  const data = (await post(
    "https://api.groq.com/openai/v1/audio/transcriptions",
    { method: "POST", headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }, body: form },
    timeoutMs,
    `groq ${model}`
  )) as WhisperVerbose;
  const segments = (data.segments ?? []).filter((s) => (s.no_speech_prob ?? 0) < 0.8);
  const meanLogprob = segments.length ? segments.reduce((a, s) => a + (s.avg_logprob ?? -1), 0) / segments.length : -3;
  return {
    text: (data.text ?? "").trim(),
    durationSec: data.duration ?? 0,
    confidence: Math.round(Math.min(1, Math.max(0, Math.exp(meanLogprob))) * 100) / 100,
  };
}
