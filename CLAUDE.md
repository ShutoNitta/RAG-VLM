# 画像RAGシステム — 製品画像 類似検索＆周辺情報探索

## プロジェクト概要

製品・商品の画像をアップロードすると、類似する登録済み商品を検索し、
その商品の説明文・タグ・スペックなどの周辺情報を日本語で返すRAGシステム。
すべてローカルで完結させる（外部APIに画像や情報を送信しない）。

採用するのは **B構成**：VLM（画像を読めるモデル）で画像をテキストに描写してから、
テキストベースで類似検索を行う方式。

```
[クエリ画像]
     ↓
[LLM-jp-4-VL] ← 画像 → 日本語の説明文に変換（描写）
     ↓
[テキストEmbedding] ← 説明文をベクトル化
     ↓
[ChromaDB] ← コサイン類似度で登録済み商品から上位K件を検索
     ↓
[LLM-jp-4 8B] ← 検索結果＋クエリ説明を渡して最終回答を日本語生成
     ↓
[日本語の回答 + 周辺情報]
```

なぜこの構成か：
画像そのものをベクトル化するCLIP方式だと、LLMが検索結果の整形にしか関与せず
「AIと検索が結びついていない」状態になる。B構成ではVLMが画像の内容を理解し、
それを言語化した上で検索に使うため、検索の入口にAIの理解が介在する。

---

## 使用モデル（すべてOllama経由でローカル実行）

| 役割 | モデル | 備考 |
|---|---|---|
| 画像描写（VLM） | `llm-jp-4-vl-9b-beta` | 2026年4月公開のbeta版。日本語文字認識・文化知識に強い |
| テキストEmbedding | `nomic-embed-text` または `pfnet/plamo-embedding-1b` | 日本語対応のEmbeddingモデル |
| 最終回答生成 | `llm-jp-4-8b-thinking` (GGUF Q4_K_M) | 日本語MT-Benchで高スコア |

Ollamaは `http://localhost:11434` でOpenAI互換APIを提供する想定。

**注意**: LLM-jp-4-VL 9B betaはbeta版のため、精度や安定性に課題がある可能性がある。
動作確認しながら進め、描写結果が不安定な場合はプロンプトを調整するか、
代替VLM（例: Qwen3-VL-8B等）への切り替えも検討する。

---

## フォルダ構成ルール

```
image-rag/
├── CLAUDE.md                 # このファイル
├── .env.example               # 環境変数テンプレート（Ollama URL、ポート等）
├── package.json
├── src/
│   ├── server.js               # Expressエントリポイント
│   ├── routes/
│   │   ├── index.route.js      # POST /api/index   画像をDBに登録
│   │   └── search.route.js     # POST /api/search  類似画像検索＋回答生成
│   ├── services/
│   │   ├── vlm.service.js      # LLM-jp-4-VLへの画像描写リクエスト
│   │   ├── embedding.service.js # テキストEmbedding生成
│   │   ├── chroma.service.js   # ChromaDBへの登録・検索ラッパー
│   │   └── llm.service.js      # LLM-jp-4への最終回答生成リクエスト
│   ├── lib/
│   │   └── ollama-client.js    # Ollama共通HTTPクライアント
│   └── config.js               # モデル名・Ollama URL・ChromaDBパス等の設定一元管理
├── scripts/
│   └── seed.js                  # サンプル商品画像をまとめてDB登録するバッチスクリプト
├── data/
│   ├── sample-images/           # 動作確認用のサンプル商品画像（gitignore対象でも可）
│   └── chroma/                  # ChromaDBの永続化データ（gitignore対象）
└── public/
    └── index.html                # 簡易動作確認用フロントエンド（画像アップロード＋結果表示）
```

### 配置ルール
- ルートディレクトリにロジックを直接書かない。必ず `src/` 配下に置く。
- 「Ollamaを叩く」「ChromaDBを叩く」処理は必ず `services/` に分離し、
  `routes/` からは services の関数を呼ぶだけにする（ルーターにロジックを書かない）。
- モデル名・URL・ポート番号などのハードコードは禁止。すべて `src/config.js` か `.env` 経由で読む。
- `data/chroma` と `data/sample-images` は `.gitignore` に追加する（バイナリ・DBファイルをコミットしない）。

---

## API仕様

### POST /api/index
商品画像をDBに登録する。

リクエスト: `multipart/form-data`
- `image`: 画像ファイル
- `name`: 商品名（任意のメタ情報）
- `tags`: カンマ区切りタグ（任意）

処理フロー:
1. 画像をLLM-jp-4-VLに渡し、日本語の説明文を生成
2. 説明文をEmbedding化
3. ChromaDBに `{id, embedding, metadata: {name, tags, description, image_path}}` で保存

レスポンス: `{ id, description }`

### POST /api/search
クエリ画像から類似商品を検索し、周辺情報を返す。

リクエスト: `multipart/form-data`
- `image`: クエリ画像ファイル
- `top_k`: 取得件数（デフォルト3）

処理フロー:
1. クエリ画像をLLM-jp-4-VLに渡し、説明文を生成
2. 説明文をEmbedding化し、ChromaDBで類似度検索（上位 top_k 件）
3. 検索結果のメタ情報＋クエリ説明文をLLM-jp-4に渡し、日本語の総合解説を生成

レスポンス:
```json
{
  "query_description": "クエリ画像の説明文",
  "matches": [
    { "id": "...", "score": 0.91, "name": "...", "tags": [...], "description": "..." }
  ],
  "summary": "LLM-jp-4による総合解説"
}
```

---

## 実装時の注意点

- Ollamaへのリクエストはストリーミングではなく通常レスポンスでまず実装し、動作確認後に必要であればストリーミング対応する。
- VLMの画像描写プロンプトは「商品カテゴリ・色・形状・素材・特徴的なディテール」を箇条書きで出すよう指示し、後続のEmbedding精度を上げる。出力フォーマットを安定させるため、プロンプト内でJSON形式を指定することを推奨。
- ChromaDBはローカル永続化モード（`PersistentClient`、`data/chroma` をパス指定）を使う。サーバーモードは現時点では不要。
- エラーハンドリング：Ollamaが起動していない場合・モデルがpullされていない場合に分かりやすいエラーメッセージを返す（接続失敗の切り分けがしやすいように）。
- サンプル画像が手元にない場合は `scripts/seed.js` でダミーデータ（数件のサンプル商品画像＋メタ情報）を用意し、最低限の動作確認ができるようにする。
- 将来的にC構成（VLMがハイブリッド検索・回答生成の両方に深く関与する構成）へ拡張する可能性があるため、`services/` の関数は疎結合に保ち、画像ベクトルも後から追加しやすい設計にしておく。

---

## 開発の進め方（推奨ステップ）

1. `src/config.js` とOllama接続確認（モデルがpull済みか確認するヘルスチェック）
2. `services/vlm.service.js`: 1枚の画像を投げて説明文が返るか単体確認
3. `services/embedding.service.js` と `services/chroma.service.js`: ダミーテキストでEmbedding→保存→検索が一連で動くか確認
4. `scripts/seed.js` でサンプル数件をDB登録
5. `routes/search.route.js` を実装し、`/api/search` がエンドツーエンドで動くか確認
6. `public/index.html` で簡易UIから動作確認
