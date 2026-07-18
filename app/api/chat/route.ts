import { MODEL_MAP, DEFAULT_MODEL, isValidModelId } from "../../../lib/models";

export const runtime = "edge"; // fast, no server disk = nothing persisted

const NVIDIA_ENDPOINT = "https://integrate.api.nvidia.com/v1/chat/completions";

const SYSTEM_PROMPT = `You are JagX, a highly capable coding agent.
You write correct, complete, production-quality code.
You explain your reasoning briefly, then give the final code.
You never fabricate APIs or libraries that don't exist.
If a request is ambiguous, state your assumption and proceed.`;

export async function POST(req: Request) {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "Server is missing NVIDIA_API_KEY env var." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { messages, model: requestedModel } = body ?? {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return new Response(JSON.stringify({ error: "messages[] is required." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const modelId = isValidModelId(requestedModel) ? requestedModel : DEFAULT_MODEL;
  const cfg = MODEL_MAP[modelId];

  // Basic size guardrails — no storage, but don't let a request run away.
  const trimmedMessages = messages.slice(-40).map((m: any) => ({
    role: m.role === "assistant" ? "assistant" : "user",
    content: String(m.content ?? "").slice(0, 20000),
  }));

  const upstreamRes = await fetch(NVIDIA_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify({
      model: cfg.nvidiaModel,
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...trimmedMessages],
      temperature: cfg.temperature,
      max_tokens: cfg.max_tokens,
      stream: true,
    }),
  });

  if (!upstreamRes.ok || !upstreamRes.body) {
    const errText = await upstreamRes.text().catch(() => "");
    return new Response(
      JSON.stringify({ error: "Upstream model error", detail: errText.slice(0, 500) }),
      { status: upstreamRes.status || 502, headers: { "Content-Type": "application/json" } }
    );
  }

  // Pass the SSE stream straight through to the client.
  return new Response(upstreamRes.body, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-JagX-Model": modelId,
    },
  });
}

export async function GET() {
  return new Response(
    JSON.stringify({
      status: "ok",
      models: Object.entries(MODEL_MAP).map(([id, m]) => ({
        id,
        label: m.label,
        description: m.description,
      })),
    }),
    { headers: { "Content-Type": "application/json" } }
  );
}
