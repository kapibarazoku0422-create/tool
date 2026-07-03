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

app.get("/healthz", (req, res) => res.send("ok"));

app.listen(PORT, () => {
  console.log(`BENRI BOX running on http://localhost:${PORT}`);
});
