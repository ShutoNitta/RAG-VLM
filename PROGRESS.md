# 画像RAG — 進捗メモ

最終更新: 2026-06-20

---

## 現状：動いているもの

### バックエンド (Express + Node.js, ポート3000)
- `POST /api/index` — 画像アップロード → VLM描写 → Embedding → LanceDB登録、画像を `data/images/` に保存
- `POST /api/search` — クエリ画像 → VLM描写 → 類似検索 → LLM総合解説
- `POST /api/chat` — テキストで会話形式の商品検索（履歴・コンテキスト引継ぎ）
- `GET /api/models` — Ollama登録済みモデル一覧
- `GET/POST /api/config` — VLM/LLMモデルのランタイム切り替え（サーバー再起動不要）
- `GET /api/health` — Ollama・LanceDB疎通確認
- `GET /images/:file` — 登録済み商品画像の配信

### フロントエンド (React + Vite → `public/` にビルド済み)
- **商品登録カード** — ドラッグ&ドロップ対応、登録時間表示
- **類似検索カード** — 画像アップロードで類似商品を検索
- **検索結果カード** — 商品名・類似度スコアのみ表示、クリックで画像＋説明を展開、LLM解説も折りたたみ、検索時間表示
- **チャットカード** — テキストで会話形式検索、類似検索結果を自動引継ぎ、回答時間表示
- **モデル設定バー** — VLM（ビジョン対応モデルのみ）・LLM（全モデル）を個別に切り替え
- **ヘルスバー** — Ollama・LanceDB状態、登録件数リアルタイム表示
- **技術情報ページ** — アーキテクチャ・使用技術・API一覧（タブ切り替え）

### インフラ
- **Tailscale** — 自分のデバイスのみ外部アクセス可。IP: `${TAILSCALE_IP}`
- **LAN** — `http://${LAN_IP}:3000`（同一WiFi内）
- **start.bat** — ダブルクリックでサーバー起動

---

## 使用モデル（Ollama）

| 役割 | モデル | 備考 |
|---|---|---|
| VLM（画像描写） | `qwen2.5vl:7b` | デフォルト |
| VLM（代替） | `gemma3:4b` | マルチモーダル対応、テキスト生成にも使える |
| Embedding | `nomic-embed-text` | 固定（切り替え不可） |
| LLM（回答生成） | `qwen2.5:7b` | デフォルト、UI上で切り替え可 |
| LLM（他の選択肢） | `deepseek-r1:7b` / `phi4:latest` / `aya-expanse:8b` / `llama3.1:8b` | UI上で切り替え可 |

---

## 起動方法

```bash
# サーバー起動（またはstart.batをダブルクリック）
npm start

# フロントのビルド（UI変更時のみ）
cd frontend && npm run build

# サンプルデータ登録（初回精度確認用）
npm run seed
```

アクセス: `http://localhost:3000` または `http://${TAILSCALE_IP}:3000`（Tailscale）

---

## フォルダ構成

```
image-rag/
├── src/
│   ├── server.js
│   ├── config.js
│   ├── runtimeConfig.js
│   ├── lib/ollama-client.js       # num_ctx: 8192 設定済み（画像トークン対策）
│   ├── routes/
│   │   ├── index.route.js
│   │   ├── search.route.js
│   │   └── chat.route.js
│   └── services/
│       ├── vlm.service.js
│       ├── embedding.service.js
│       ├── chroma.service.js      # 名前はchromaだが実装はLanceDB
│       └── llm.service.js
├── frontend/src/components/
│   ├── HealthBar.jsx
│   ├── ModelSelector.jsx          # VLM/LLMを分離表示
│   ├── IndexCard.jsx
│   ├── SearchCard.jsx
│   ├── ResultsCard.jsx            # アコーディオン形式
│   ├── ChatCard.jsx               # forwardRef + injectContext で検索結果引継ぎ
│   └── InfoPage.jsx
├── scripts/seed.js                # Unsplash から画像DL → VLM登録（8件）
├── data/
│   ├── images/                    # 登録済み商品画像（.gitignore対象）
│   └── lancedb/                   # ベクトルDB（.gitignore対象）
├── CLAUDE.md                      # システム設計書
├── PROGRESS.md                    # このファイル
└── start.bat
```

---

## 既知の注意点

- `OLLAMA_URL` は `http://127.0.0.1:11434`（`localhost` だとIPv6解決でつながらない）
- VLMの `num_ctx: 8192` は必須（デフォルト4096だと画像トークンで溢れる）
- `chroma.service.js` という名前だがLanceDB実装（リネームしていない）
- seedスクリプトは画像を `data/images/` に保存するのでサーバー起動中でも実行可

---

## やり残し・検討中

- [ ] 精度の確認（`npm run seed` でサンプル8件登録してテスト）
- [ ] ポート80化（`http://` と `:3000` を省略したい場合）
- [ ] C構成への拡張検討（VLMを検索・回答生成の両方に深く関与させる）
