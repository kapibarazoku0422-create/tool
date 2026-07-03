const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

// ---- IP確認 ----
app.get("/api/ip", (req, res) => {
  const fwd = req.headers["x-forwarded-for"];
  const ip = fwd ? String(fwd).split(",")[0].trim() : req.socket.remoteAddress;
  res.json({ ip, ua: req.headers["user-agent"] || "" });
});

// ---- AIコーナー (Groq プロキシ) ----
app.post("/api/chat", async (req, res) => {
  const key = process.env.GROQ_API_KEY;
  if (!key) {
    return res.status(503).json({
      error: "GROQ_API_KEY が未設定です。Render の Environment に GROQ_API_KEY を追加すると使えます（console.groq.com で無料取得可）",
    });
  }
  const messages = Array.isArray(req.body.messages) ? req.body.messages.slice(-20) : [];
  if (messages.length === 0) return res.status(400).json({ error: "messages が空です" });

  try {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: "あなたは親切なアシスタントです。日本語で簡潔に答えてください。" },
          ...messages,
        ],
        max_tokens: 1024,
        temperature: 0.7,
      }),
    });
    if (!r.ok) {
      const t = await r.text();
      return res.status(502).json({ error: `Groq API エラー (${r.status}): ${t.slice(0, 300)}` });
    }
    const data = await r.json();
    res.json({ reply: data.choices?.[0]?.message?.content || "(応答なし)" });
  } catch (e) {
    res.status(500).json({ error: `通信エラー: ${e.message}` });
  }
});

app.get("/healthz", (req, res) => res.send("ok"));

app.listen(PORT, () => {
  console.log(`BENRI BOX running on http://localhost:${PORT}`);
});
