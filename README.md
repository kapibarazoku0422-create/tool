# ⚡ BENRI BOX

便利なサービスをいーーーーーっぱい詰め合わせたWebアプリ。

## 入ってるもの

| サービス | 内容 |
|---|---|
| ⚡ NEON SNAKE | ネオン風スネークゲーム（ハイスコア保存） |
| 🤖 AIコーナー | Groq AIチャット（要 GROQ_API_KEY） |
| ⚡ コードエディタ | HTML/CSS/JS ライブプレビュー |
| 🔑 パスワード生成 | 長さ・記号など指定可 |
| 📱 QRコード生成 | URL・テキストからQR作成 |
| 🔤 文字数カウンター | 文字数・行数・単語数 |
| 🎨 カラーツール | ピッカー＋配色パレット提案 |
| 🧮 電卓 | 四則演算 |
| 📋 JSON整形 | 整形・圧縮 |
| 🔐 Base64変換 | エンコード / デコード |
| #️⃣ ハッシュ生成 | SHA-1 / SHA-256 / SHA-512 |
| ⏱️ タイマー | ポモドーロ対応・終了音つき |
| 📝 メモ帳 | 自動保存（localStorage） |
| ✅ TODOリスト | 保存される |
| 🎲 ルーレット抽選 | 迷ったらこれ |
| 📏 単位変換 | 長さ・重さ・温度・データ量 |
| 🕐 世界時計 | 6都市リアルタイム |
| 📄 Markdownプレビュー | リアルタイム変換 |
| 🌐 IPアドレス確認 | 自分のIPを表示 |

## ローカルで動かす

```bash
npm install
npm start
# → http://localhost:3000
```

## Renderにデプロイ

1. このフォルダをGitHubにpush
2. [Render](https://dashboard.render.com) で **New > Blueprint** を選び、リポジトリを接続
   （`render.yaml` が自動で読み込まれます）
3. AIコーナーを使う場合は Environment に `GROQ_API_KEY` を追加
   （[console.groq.com](https://console.groq.com) で無料取得）

Blueprintを使わない場合は **New > Web Service** で:
- Build Command: `npm install`
- Start Command: `npm start`
