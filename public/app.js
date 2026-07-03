"use strict";

// ================= カード開閉 =================
document.querySelectorAll(".card-head").forEach((head) => {
  head.addEventListener("click", () => {
    const card = head.parentElement;
    const open = card.classList.toggle("open");
    const hint = head.querySelector(".card-hint");
    if (hint) hint.textContent = open ? "クリックで閉じる" : "クリックで開く";
  });
});

function $(id) { return document.getElementById(id); }

async function copyText(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    if (btn) {
      const orig = btn.textContent;
      btn.textContent = "✓ コピーしました";
      btn.classList.add("copy-flash");
      setTimeout(() => { btn.textContent = orig; btn.classList.remove("copy-flash"); }, 1200);
    }
  } catch (_) {}
}

// ================= NEON SNAKE =================
(() => {
  const canvas = $("game-canvas");
  const ctx = canvas.getContext("2d");
  const N = 20, CELL = canvas.width / N;
  let snake, dir, nextDir, food, score, timer = null, speed;
  const hiKey = "benri-snake-hi";
  $("game-hiscore").textContent = localStorage.getItem(hiKey) || 0;

  function reset() {
    snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    dir = { x: 1, y: 0 };
    nextDir = dir;
    score = 0;
    speed = 140;
    placeFood();
    $("game-score").textContent = 0;
  }

  function placeFood() {
    do {
      food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) };
    } while (snake.some((s) => s.x === food.x && s.y === food.y));
  }

  function draw() {
    ctx.fillStyle = "#080d1a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // grid
    ctx.strokeStyle = "rgba(53,214,255,0.05)";
    for (let i = 0; i <= N; i++) {
      ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, canvas.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(canvas.width, i * CELL); ctx.stroke();
    }
    // food
    ctx.shadowBlur = 14; ctx.shadowColor = "#ff5fa2";
    ctx.fillStyle = "#ff5fa2";
    ctx.beginPath();
    ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL / 2.6, 0, Math.PI * 2);
    ctx.fill();
    // snake
    ctx.shadowColor = "#35d6ff";
    snake.forEach((s, i) => {
      ctx.shadowBlur = i === 0 ? 16 : 8;
      ctx.fillStyle = i === 0 ? "#9ff0ff" : "#35d6ff";
      ctx.fillRect(s.x * CELL + 1.5, s.y * CELL + 1.5, CELL - 3, CELL - 3);
    });
    ctx.shadowBlur = 0;
  }

  function gameOver() {
    clearInterval(timer); timer = null;
    const hi = Math.max(score, Number(localStorage.getItem(hiKey) || 0));
    localStorage.setItem(hiKey, hi);
    $("game-hiscore").textContent = hi;
    ctx.fillStyle = "rgba(8,13,26,0.75)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ff5fa2"; ctx.font = "bold 32px sans-serif"; ctx.textAlign = "center";
    ctx.shadowBlur = 18; ctx.shadowColor = "#ff5fa2";
    ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - 10);
    ctx.fillStyle = "#dbe4f5"; ctx.font = "16px sans-serif"; ctx.shadowBlur = 0;
    ctx.fillText(`SCORE: ${score}`, canvas.width / 2, canvas.height / 2 + 24);
    $("game-start").textContent = "▶ もう一度";
  }

  function tick() {
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (head.x < 0 || head.y < 0 || head.x >= N || head.y >= N ||
        snake.some((s) => s.x === head.x && s.y === head.y)) {
      return gameOver();
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score += 10;
      $("game-score").textContent = score;
      placeFood();
      if (speed > 60) {
        speed -= 3;
        clearInterval(timer);
        timer = setInterval(tick, speed);
      }
    } else {
      snake.pop();
    }
    draw();
  }

  function setDir(name) {
    const map = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    const d = map[name];
    if (d && !(d.x === -dir.x && d.y === -dir.y)) nextDir = d;
  }

  document.addEventListener("keydown", (e) => {
    if (!timer) return;
    const k = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
                w: "up", s: "down", a: "left", d: "right" }[e.key];
    if (k) { e.preventDefault(); setDir(k); }
  });
  document.querySelectorAll(".game-pads button").forEach((b) =>
    b.addEventListener("click", () => setDir(b.dataset.dir)));

  $("game-start").addEventListener("click", () => {
    clearInterval(timer);
    reset();
    draw();
    timer = setInterval(tick, speed);
    $("game-start").textContent = "↺ リスタート";
  });

  reset();
  draw();
})();

// ================= AIコーナー =================
(() => {
  const log = $("chat-log");
  const input = $("chat-input");
  const history = [];

  function add(role, text) {
    const div = document.createElement("div");
    div.className = "msg " + role;
    div.textContent = text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }

  async function send() {
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    add("user", text);
    history.push({ role: "user", content: text });
    const waiting = add("ai", "考え中...");
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      const data = await r.json();
      if (!r.ok) {
        waiting.remove();
        add("err", data.error || "エラーが発生しました");
        return;
      }
      waiting.textContent = data.reply;
      history.push({ role: "assistant", content: data.reply });
    } catch (e) {
      waiting.remove();
      add("err", "サーバーに接続できません（node server.js で起動してね）");
    }
  }

  $("chat-send").addEventListener("click", send);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") send(); });
})();

// ================= コードエディタ =================
(() => {
  const tabs = document.querySelectorAll(".editor-tabs button[data-tab]");
  tabs.forEach((t) => t.addEventListener("click", () => {
    tabs.forEach((x) => x.classList.remove("active"));
    t.classList.add("active");
    document.querySelectorAll(".editor-pane textarea").forEach((ta) => ta.classList.remove("active"));
    $("editor-" + t.dataset.tab).classList.add("active");
  }));

  function run() {
    const doc = `<!DOCTYPE html><html><head><style>${$("editor-css").value}</style></head>
<body>${$("editor-html").value}<script>${$("editor-js").value}<\/script></body></html>`;
    $("editor-preview").srcdoc = doc;
  }
  $("editor-run").addEventListener("click", run);
  run();
})();

// ================= パスワード生成 =================
(() => {
  function gen() {
    const len = Math.min(64, Math.max(4, Number($("pw-len").value) || 16));
    let chars = "abcdefghijkmnopqrstuvwxyz";
    if ($("pw-upper").checked) chars += "ABCDEFGHJKLMNPQRSTUVWXYZ";
    if ($("pw-num").checked) chars += "23456789";
    if ($("pw-sym").checked) chars += "!@#$%&*+-=?";
    const buf = new Uint32Array(len);
    crypto.getRandomValues(buf);
    $("pw-out").textContent = Array.from(buf, (n) => chars[n % chars.length]).join("");
  }
  $("pw-gen").addEventListener("click", gen);
  $("pw-copy").addEventListener("click", (e) => {
    const t = $("pw-out").textContent;
    if (t && t !== "ここに表示") copyText(t, e.target);
  });
})();

// ================= QRコード =================
(() => {
  $("qr-gen").addEventListener("click", () => {
    const text = $("qr-text").value.trim();
    if (!text) return;
    try {
      const qr = qrcode(0, "M");
      qr.addData(text);
      qr.make();
      $("qr-out").innerHTML = qr.createImgTag(6, 8);
    } catch (e) {
      $("qr-out").innerHTML = '<span style="color:var(--danger)">テキストが長すぎます</span>';
    }
  });
})();

// ================= 文字数カウント =================
(() => {
  $("count-text").addEventListener("input", () => {
    const t = $("count-text").value;
    const noSpace = t.replace(/\s/g, "").length;
    const lines = t ? t.split("\n").length : 0;
    const words = t.trim() ? t.trim().split(/\s+/).length : 0;
    $("count-out").textContent =
      `文字数: ${t.length} ／ 空白除く: ${noSpace} ／ 行数: ${lines} ／ 単語数: ${words}`;
  });
})();

// ================= カラーツール =================
(() => {
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
  }
  function rotate(hex, deg) {
    let [r, g, b] = hexToRgb(hex).map((v) => v / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0; const l = (max + min) / 2;
    const d = max - min;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (d !== 0) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    h = (h + deg + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let rr, gg, bb;
    if (h < 60) [rr, gg, bb] = [c, x, 0];
    else if (h < 120) [rr, gg, bb] = [x, c, 0];
    else if (h < 180) [rr, gg, bb] = [0, c, x];
    else if (h < 240) [rr, gg, bb] = [0, x, c];
    else if (h < 300) [rr, gg, bb] = [x, 0, c];
    else [rr, gg, bb] = [c, 0, x];
    return rgbToHex((rr + m) * 255, (gg + m) * 255, (bb + m) * 255);
  }
  function update() {
    const hex = $("color-input").value;
    const [r, g, b] = hexToRgb(hex);
    $("color-preview").style.background = hex;
    $("color-out").textContent = `HEX: ${hex} ／ RGB: ${r}, ${g}, ${b}`;
    const pal = $("color-palette");
    pal.innerHTML = "";
    [30, 90, 150, 180, 210].forEach((deg) => {
      const c = rotate(hex, deg);
      const d = document.createElement("div");
      d.style.background = c;
      d.title = c + "（クリックでコピー）";
      d.addEventListener("click", () => copyText(c));
      pal.appendChild(d);
    });
  }
  $("color-input").addEventListener("input", update);
  update();
})();

// ================= 電卓 =================
(() => {
  let expr = "";
  const disp = $("calc-display");
  function show() { disp.textContent = expr || "0"; }
  function calc() {
    if (!expr) return;
    try {
      if (!/^[\d+\-*/.%() ]+$/.test(expr)) throw 0;
      const result = Function(`"use strict"; return (${expr.replace(/%/g, "/100")})`)();
      expr = (Math.round(result * 1e10) / 1e10).toString();
    } catch (_) {
      expr = "";
      disp.textContent = "エラー";
      return;
    }
    show();
  }
  $("calc-grid").addEventListener("click", (e) => {
    const k = e.target.dataset && e.target.dataset.k;
    if (!k) return;
    if (k === "C") { expr = ""; show(); }
    else if (k === "back") { expr = expr.slice(0, -1); show(); }
    else if (k === "=") calc();
    else { expr += k; show(); }
  });
})();

// ================= JSON整形 =================
(() => {
  function fmt(space) {
    try {
      const obj = JSON.parse($("json-in").value);
      $("json-out").textContent = JSON.stringify(obj, null, space);
      $("json-out").style.color = "";
    } catch (e) {
      $("json-out").textContent = "⚠ JSONエラー: " + e.message;
      $("json-out").style.color = "var(--danger)";
    }
  }
  $("json-fmt").addEventListener("click", () => fmt(2));
  $("json-min").addEventListener("click", () => fmt(0));
})();

// ================= Base64 =================
(() => {
  $("b64-enc").addEventListener("click", () => {
    try {
      $("b64-out").textContent = btoa(String.fromCharCode(...new TextEncoder().encode($("b64-in").value)));
    } catch (e) { $("b64-out").textContent = "⚠ エンコードできません"; }
  });
  $("b64-dec").addEventListener("click", () => {
    try {
      const bytes = Uint8Array.from(atob($("b64-in").value.trim()), (c) => c.charCodeAt(0));
      $("b64-out").textContent = new TextDecoder().decode(bytes);
    } catch (e) { $("b64-out").textContent = "⚠ 正しいBase64ではありません"; }
  });
})();

// ================= ハッシュ =================
(() => {
  $("hash-gen").addEventListener("click", async () => {
    const text = $("hash-in").value;
    if (!text) return;
    const buf = await crypto.subtle.digest($("hash-algo").value, new TextEncoder().encode(text));
    $("hash-out").textContent = Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
  });
})();

// ================= タイマー =================
(() => {
  let remain = 25 * 60, total = 25 * 60, timer = null;
  const disp = $("timer-display");
  function show() {
    const m = Math.floor(remain / 60), s = remain % 60;
    disp.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    document.title = timer ? `(${disp.textContent}) BENRI BOX` : "BENRI BOX - 便利サービス詰め合わせ";
  }
  function beep() {
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ac.createOscillator(), gain = ac.createGain();
      osc.connect(gain); gain.connect(ac.destination);
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.3, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 1.2);
      osc.start(); osc.stop(ac.currentTime + 1.2);
    } catch (_) {}
  }
  document.querySelectorAll("[data-min]").forEach((b) =>
    b.addEventListener("click", () => {
      clearInterval(timer); timer = null;
      total = remain = Number(b.dataset.min) * 60;
      show();
    }));
  $("timer-start").addEventListener("click", () => {
    if (timer) return;
    timer = setInterval(() => {
      remain--;
      if (remain <= 0) {
        remain = 0;
        clearInterval(timer); timer = null;
        beep();
        disp.textContent = "🔔 終了！";
        setTimeout(() => { remain = total; show(); }, 3000);
        return;
      }
      show();
    }, 1000);
  });
  $("timer-stop").addEventListener("click", () => { clearInterval(timer); timer = null; show(); });
  $("timer-reset").addEventListener("click", () => { clearInterval(timer); timer = null; remain = total; show(); });
  show();
})();

// ================= メモ帳 =================
(() => {
  const key = "benri-memo";
  const ta = $("memo-text");
  ta.value = localStorage.getItem(key) || "";
  let t;
  ta.addEventListener("input", () => {
    clearTimeout(t);
    t = setTimeout(() => {
      localStorage.setItem(key, ta.value);
      $("memo-status").textContent = "💾 保存しました " + new Date().toLocaleTimeString("ja-JP");
    }, 400);
  });
})();

// ================= TODO =================
(() => {
  const key = "benri-todos";
  let todos = JSON.parse(localStorage.getItem(key) || "[]");
  const list = $("todo-list");

  function save() { localStorage.setItem(key, JSON.stringify(todos)); }
  function render() {
    list.innerHTML = "";
    todos.forEach((todo, i) => {
      const li = document.createElement("li");
      if (todo.done) li.classList.add("done");
      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = todo.done;
      check.addEventListener("change", () => { todos[i].done = check.checked; save(); render(); });
      const span = document.createElement("span");
      span.textContent = todo.text;
      span.addEventListener("click", () => { todos[i].done = !todos[i].done; save(); render(); });
      const del = document.createElement("button");
      del.className = "ghost";
      del.textContent = "✕";
      del.addEventListener("click", () => { todos.splice(i, 1); save(); render(); });
      li.append(check, span, del);
      list.appendChild(li);
    });
  }
  function add() {
    const text = $("todo-input").value.trim();
    if (!text) return;
    todos.push({ text, done: false });
    $("todo-input").value = "";
    save(); render();
  }
  $("todo-add").addEventListener("click", add);
  $("todo-input").addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });
  render();
})();

// ================= ルーレット =================
(() => {
  let spinning = false;
  $("roulette-spin").addEventListener("click", () => {
    if (spinning) return;
    const items = $("roulette-in").value.split("\n").map((s) => s.trim()).filter(Boolean);
    const out = $("roulette-out");
    if (items.length < 2) { out.textContent = "候補を2つ以上入れてね"; return; }
    spinning = true;
    let count = 0;
    const iv = setInterval(() => {
      out.textContent = items[Math.floor(Math.random() * items.length)];
      count++;
      if (count > 20) {
        clearInterval(iv);
        out.textContent = "🎉 " + items[Math.floor(Math.random() * items.length)] + " 🎉";
        spinning = false;
      }
    }, 80);
  });
})();

// ================= 単位変換 =================
(() => {
  const units = {
    length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mile: 1609.34, feet: 0.3048, inch: 0.0254 },
    weight: { kg: 1, g: 0.001, mg: 0.000001, t: 1000, lb: 0.4536, oz: 0.02835 },
    data:   { MB: 1, KB: 0.001, GB: 1000, TB: 1000000, B: 0.000001 },
    temp:   { "℃": 1, "℉": 1, K: 1 },
  };
  function fillSelects() {
    const cat = $("unit-cat").value;
    const keys = Object.keys(units[cat]);
    for (const sel of [$("unit-from"), $("unit-to")]) {
      sel.innerHTML = keys.map((k) => `<option>${k}</option>`).join("");
    }
    $("unit-to").selectedIndex = Math.min(1, keys.length - 1);
    convert();
  }
  function convert() {
    const cat = $("unit-cat").value;
    const v = Number($("unit-val").value);
    const from = $("unit-from").value, to = $("unit-to").value;
    let result;
    if (cat === "temp") {
      let c = from === "℃" ? v : from === "℉" ? (v - 32) * 5 / 9 : v - 273.15;
      result = to === "℃" ? c : to === "℉" ? c * 9 / 5 + 32 : c + 273.15;
    } else {
      result = (v * units[cat][from]) / units[cat][to];
    }
    $("unit-out").textContent = `${v} ${from} = ${Math.round(result * 1e6) / 1e6} ${to}`;
  }
  $("unit-cat").addEventListener("change", fillSelects);
  ["unit-val", "unit-from", "unit-to"].forEach((id) => {
    $(id).addEventListener("input", convert);
    $(id).addEventListener("change", convert);
  });
  fillSelects();
})();

// ================= 世界時計 =================
(() => {
  const cities = [
    ["東京", "Asia/Tokyo"],
    ["ニューヨーク", "America/New_York"],
    ["ロンドン", "Europe/London"],
    ["パリ", "Europe/Paris"],
    ["シドニー", "Australia/Sydney"],
    ["ロサンゼルス", "America/Los_Angeles"],
  ];
  const grid = $("clock-grid");
  cities.forEach(([name, tz]) => {
    const div = document.createElement("div");
    div.className = "clock";
    div.innerHTML = `<div class="city">${name}</div><div class="time" data-tz="${tz}">--:--:--</div>`;
    grid.appendChild(div);
  });
  function update() {
    document.querySelectorAll(".clock .time").forEach((el) => {
      el.textContent = new Date().toLocaleTimeString("ja-JP", { timeZone: el.dataset.tz });
    });
  }
  setInterval(update, 1000);
  update();
})();

// ================= Markdown =================
(() => {
  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function render(md) {
    const codeBlocks = [];
    md = md.replace(/```([\s\S]*?)```/g, (_, code) => {
      codeBlocks.push(`<pre><code>${esc(code.trim())}</code></pre>`);
      return `\x00${codeBlocks.length - 1}\x00`;
    });
    md = esc(md);
    md = md
      .replace(/^### (.*)$/gm, "<h3>$1</h3>")
      .replace(/^## (.*)$/gm, "<h2>$1</h2>")
      .replace(/^# (.*)$/gm, "<h1>$1</h1>")
      .replace(/^&gt; (.*)$/gm, "<blockquote>$1</blockquote>")
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/\*(.+?)\*/g, "<i>$1</i>")
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/^[-*] (.*)$/gm, "<li>$1</li>")
      .replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, "<ul>$1</ul>")
      .replace(/\n{2,}/g, "<br><br>")
      .replace(/\n/g, "<br>");
    md = md.replace(/\x00(\d+)\x00/g, (_, i) => codeBlocks[i]);
    return md;
  }
  $("md-in").addEventListener("input", () => {
    $("md-out").innerHTML = render($("md-in").value);
  });
})();

// ================= IP確認 =================
(() => {
  $("ip-check").addEventListener("click", async () => {
    const out = $("ip-out");
    out.textContent = "確認中...";
    try {
      const r = await fetch("/api/ip");
      const data = await r.json();
      out.textContent = `IPアドレス: ${data.ip}\nブラウザ: ${data.ua}`;
    } catch (e) {
      out.textContent = "⚠ サーバーに接続できません";
    }
  });
})();
