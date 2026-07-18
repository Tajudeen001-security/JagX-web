"use client";

import { useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };

const MODELS = [
  { id: "jagx-v1", label: "JagX v1", tag: "Fast" },
  { id: "jagx-pro", label: "JagX Pro", tag: "Powerful" },
];

export default function Home() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [model, setModel] = useState("jagx-v1");
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setBusy(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, model }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: "Request failed" }));
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "assistant", content: `⚠️ ${err.error || "Error"}` };
          return copy;
        });
        setBusy(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      let buf = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const data = trimmed.slice(5).trim();
          if (data === "[DONE]") continue;
          try {
            const json = JSON.parse(data);
            const delta = json.choices?.[0]?.delta?.content ?? "";
            if (delta) {
              acc += delta;
              const snapshot = acc;
              setMessages((m) => {
                const copy = [...m];
                copy[copy.length - 1] = { role: "assistant", content: snapshot };
                return copy;
              });
            }
          } catch {
            // ignore malformed keepalive lines
          }
        }
      }
    } catch (e: any) {
      if (e.name !== "AbortError") {
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "assistant", content: "⚠️ Connection error." };
          return copy;
        });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ maxWidth: 820, margin: "0 auto", padding: 16, display: "flex", flexDirection: "column", height: "100vh" }}>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0" }}>
        <h1 style={{ fontSize: 20, margin: 0 }}>⚡ JagX</h1>
        <div style={{ display: "flex", gap: 8 }}>
          {MODELS.map((m) => (
            <button
              key={m.id}
              onClick={() => setModel(m.id)}
              style={{
                padding: "6px 12px",
                borderRadius: 20,
                border: model === m.id ? "2px solid #111" : "1px solid #ccc",
                background: model === m.id ? "#111" : "#fff",
                color: model === m.id ? "#fff" : "#111",
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              {m.label} <span style={{ opacity: 0.6 }}>· {m.tag}</span>
            </button>
          ))}
        </div>
      </header>

      <div style={{ flex: 1, overflowY: "auto", padding: "8px 0", display: "flex", flexDirection: "column", gap: 12 }}>
        {messages.length === 0 && (
          <p style={{ color: "#888", fontSize: 14 }}>
            Ask JagX to write, fix, or explain code. Nothing you type is stored.
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              alignSelf: m.role === "user" ? "flex-end" : "flex-start",
              background: m.role === "user" ? "#111" : "#f2f2f2",
              color: m.role === "user" ? "#fff" : "#111",
              padding: "10px 14px",
              borderRadius: 12,
              maxWidth: "85%",
              whiteSpace: "pre-wrap",
              fontSize: 14,
              lineHeight: 1.5,
            }}
          >
            {m.content || (busy && i === messages.length - 1 ? "…" : "")}
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 8, padding: "12px 0" }}>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder="Ask JagX to build something…"
          rows={2}
          style={{ flex: 1, padding: 10, borderRadius: 10, border: "1px solid #ccc", fontSize: 14, resize: "none" }}
        />
        <button
          onClick={send}
          disabled={busy}
          style={{ padding: "0 20px", borderRadius: 10, border: "none", background: "#111", color: "#fff", cursor: "pointer" }}
        >
          {busy ? "…" : "Send"}
        </button>
      </div>
    </main>
  );
}
