// Minimal OpenRouter (OpenAI-compatible) chat client. Server-side only: the API key
// never leaves this process. Every failure is turned into an AiServiceError whose
// status/message the AI controller sends back as CAB230-style JSON.

const DEFAULT_BASE_URL = "https://openrouter.ai/api/v1";
const DEFAULT_MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free";
const TIMEOUT_MS = 30_000;

export const AI_BUSY_MESSAGE =
  "AI service is busy (free model rate-limited). Try again shortly.";

export class AiServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "AiServiceError";
    this.status = status;
  }
}

// True when a real key is configured; otherwise the AI service uses mock responses.
export function isAiConfigured() {
  return Boolean(process.env.OPENROUTER_API && process.env.OPENROUTER_API.trim());
}

export function getModel() {
  return process.env.OPENROUTER_MODEL || DEFAULT_MODEL;
}

// Remove ```json fences and any text around the outermost JSON object.
export function extractJson(text) {
  if (typeof text !== "string") {
    throw new AiServiceError(502, "AI service returned an empty response.");
  }
  let cleaned = text.trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    cleaned = fenced[1].trim();
  }
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new AiServiceError(502, "AI service returned invalid JSON.");
  }
  try {
    const parsed = JSON.parse(cleaned.slice(start, end + 1));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("not an object");
    }
    return parsed;
  } catch {
    throw new AiServiceError(502, "AI service returned invalid JSON.");
  }
}

// Send a chat completion and return the parsed JSON object from the reply.
// `schema` (optional) is passed as a strict JSON-schema response_format; callers must
// still validate the result themselves because not every model honours it.
export async function chatJson({ system, user, schema, schemaName = "result", maxTokens = 4000 }) {
  const baseUrl = (process.env.OPENROUTER_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");

  const body = {
    model: getModel(),
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    temperature: 0.2,
    max_tokens: maxTokens,
  };
  if (schema) {
    body.response_format = {
      type: "json_schema",
      json_schema: { name: schemaName, strict: true, schema },
    };
  }

  let response;
  try {
    response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:5173",
        "X-Title": "Aussie Rentals Demo",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    if (error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new AiServiceError(502, "AI service timed out. Try again shortly.");
    }
    throw new AiServiceError(502, "Could not reach the AI service.");
  }

  if (response.status === 429) {
    throw new AiServiceError(503, AI_BUSY_MESSAGE);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const upstreamMessage = payload?.error?.message;
    console.error(
      `OpenRouter request failed (${response.status})${upstreamMessage ? `: ${upstreamMessage}` : ""}`
    );
    throw new AiServiceError(502, `AI service request failed (upstream status ${response.status}).`);
  }

  // OpenRouter can also report provider errors (including rate limits) inside a 200 body.
  if (payload?.error) {
    const code = Number(payload.error.code);
    console.error(`OpenRouter returned an error: ${payload.error.message || code}`);
    if (code === 429) {
      throw new AiServiceError(503, AI_BUSY_MESSAGE);
    }
    throw new AiServiceError(502, "AI service request failed.");
  }

  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || content.trim() === "") {
    throw new AiServiceError(502, "AI service returned an empty response.");
  }
  return extractJson(content);
}
