import { Router } from 'express';
import { embedText } from '../services/embedding.service.js';
import { queryDocuments } from '../services/chroma.service.js';
import { ollamaGenerateStream } from '../lib/ollama-client.js';
import { runtimeConfig } from '../runtimeConfig.js';

const router = Router();

function detectReferencedItems(responseText, items) {
  const text = responseText.toLowerCase();
  const indices = [];
  items.forEach((item, i) => {
    const baseName = (item.name || '').split(/[（「(]/)[0].trim().toLowerCase();
    const mfr = (item.manufacturer || '').toLowerCase();
    const model = (item.model_number || '').toLowerCase();
    const tagWords = (item.tags || '').split(',').map(t => t.trim().toLowerCase()).filter(t => t.length > 2);

    // 同じメーカーが複数ある場合はメーカー名だけでは絞れない → 製品名か型番が必要
    const isMfrUnique = items.filter(it => (it.manufacturer || '').toLowerCase() === mfr).length === 1;
    // context内で自分だけが持つタグ単語のみ使う（共通タグは除外）
    const uniqueTags = tagWords.filter(t =>
      items.filter(it => (it.tags || '').toLowerCase().includes(t)).length === 1
    );

    const matched =
      (baseName.length > 2 && text.includes(baseName)) ||
      (isMfrUnique && mfr.length > 2 && text.includes(mfr)) ||
      (model.length > 3 && text.includes(model)) ||
      uniqueTags.some(t => text.includes(t));

    if (matched) indices.push(i);
  });
  return indices.length > 0 ? indices : [0, 1].filter(i => i < items.length);
}

router.post('/', async (req, res) => {
  const { message, history = [], searchContext = [] } = req.body;

  if (!message?.trim()) {
    return res.status(400).json({ error: 'メッセージが必要です。' });
  }

  // Embedding + DB検索（短いクエリは構造化テキストに展開して精度向上）
  const expandedQuery = message.length <= 10
    ? `カテゴリ: ${message}\n品名: ${message}\nタグ: ${message}`
    : message;
  const embedding = await embedText(expandedQuery);
  const matches = await queryDocuments({ embedding, topK: 3 });

  // 会話履歴
  const historyText = history
    .map(h => `${h.role === 'user' ? 'ユーザー' : 'アシスタント'}: ${h.content}`)
    .join('\n');

  // 検索結果統合（今回 + 前回コンテキスト、重複除去）
  const allContext = [...searchContext, ...matches]
    .filter((m, i, arr) => arr.findIndex(x => x.id === m.id) === i)
    .slice(0, 5);

  const contextText = allContext.length > 0
    ? allContext.map((m, i) => {
        const lines = [`【アイテム${i + 1}】`, `品名: ${m.name || '不明'}`];
        if (m.asset_id) lines.push(`資産番号: ${m.asset_id}`);
        if (m.category) lines.push(`カテゴリ: ${m.category}`);
        if (m.manufacturer) lines.push(`メーカー: ${m.manufacturer}`);
        if (m.model_number) lines.push(`型番: ${m.model_number}`);
        if (m.location) lines.push(`保管場所: ${m.location}`);
        lines.push(`在庫数: ${m.stock_quantity}${m.unit} / 最低在庫: ${m.min_stock}${m.unit}`);
        if (m.tags) lines.push(`タグ: ${m.tags}`);
        if (m.description) lines.push(`説明: ${m.description}`);
        return lines.join('\n');
      }).join('\n\n')
    : '登録済みアイテムが見つかりませんでした。';

  const prompt = `あなたは工場の治具・工具ナレッジ検索アシスタントです。回答は必ず日本語の文章で書いてください。英語の文章・フレーズは使わないでください（商品名・型番・ブランド名・技術用語などの単語はそのまま使って構いません）。登録されたアイテムデータベースを元に、ユーザーの質問に答えてください。在庫数や保管場所も活用して回答してください。

【検索で見つかった商品】
${contextText}

${historyText ? `【会話履歴】\n${historyText}\n` : ''}ユーザー: ${message}

上記の商品情報と会話履歴を踏まえて、簡潔に日本語の文章で回答してください。`;

  // SSEヘッダー
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const send = (obj) => res.write(`data: ${JSON.stringify(obj)}\n\n`);

  // LLMが実際に参照しているコンテキストをそのまま送る
  send({ type: 'matches', matches: allContext });

  try {
    const stream = await ollamaGenerateStream({ model: runtimeConfig.llmModel, prompt });
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    let fullText = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const chunk = JSON.parse(line);
          if (chunk.response) {
            fullText += chunk.response;
            send({ type: 'token', token: chunk.response });
          }
          if (chunk.done) {
            // レスポンス中に商品名が出現するか判定してリファレンスを決定
            const refIndices = detectReferencedItems(fullText, allContext);
            send({ type: 'done', content: fullText.trim(), refIndices });
            res.end();
            return;
          }
        } catch {}
      }
    }
  } catch (err) {
    send({ type: 'error', error: err.message });
  }
  res.end();
});

export default router;
