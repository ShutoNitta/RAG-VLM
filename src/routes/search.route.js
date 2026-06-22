import { Router } from 'express';
import { describeImage } from '../services/vlm.service.js';
import { embedText } from '../services/embedding.service.js';
import { queryDocuments } from '../services/chroma.service.js';
import { generateSummary } from '../services/llm.service.js';
import { DEFAULT_TOP_K } from '../config.js';

const router = Router();

// 再ランキング: アイテムのメタ単語がクエリ（VLM描写+キーワード）に含まれるか判定
// 固有語（他アイテムと共有しない語）を高ウェイトにすることで汎用語の誤ヒットを抑制
function rerankByKeywords(matches, queryText) {
  if (!queryText) return matches;
  const qt = queryText.toLowerCase();

  const wordSets = matches.map(m =>
    new Set(
      [m.name, m.manufacturer, m.model_number, m.tags, m.category]
        .filter(Boolean).join(',').toLowerCase()
        .split(/[\s,、（）()\-\/]+/).filter(w => w.length > 1)
    )
  );

  return matches
    .map((m, idx) => {
      let rerankScore = 0;
      for (const w of wordSets[idx]) {
        // 出現回数で重みを付ける（ブランド名は複数回登場しやすい → 高スコア）
        const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const count = (qt.match(new RegExp(escaped, 'g')) || []).length;
        if (count === 0) continue;
        const shared = wordSets.filter(s => s.has(w)).length;
        rerankScore += count / shared;
      }
      return { ...m, rerankScore: Math.round(rerankScore * 100) / 100 };
    })
    .sort((a, b) =>
      b.rerankScore !== a.rerankScore
        ? b.rerankScore - a.rerankScore
        : (b.score ?? 0) - (a.score ?? 0)
    );
}

router.post('/', async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: '画像ファイル（image）が必要です。' });
  }

  const topK = Math.max(1, parseInt(req.body.top_k, 10) || DEFAULT_TOP_K);
  const keywords = (req.body.keywords || '').trim();
  const imageBase64 = req.file.buffer.toString('base64');

  // キーワードがあればVLMのメタデータヒントに使う（精度向上）
  const vlmMeta = keywords ? { name: keywords } : {};
  const queryDescription = await describeImage(imageBase64, vlmMeta);

  // キーワードをembeddingにも結合して登録済みメタデータとの一致率を上げる
  const embedQuery = keywords
    ? `${queryDescription}\nキーワード: ${keywords}`
    : queryDescription;
  const embedding = await embedText(embedQuery);
  const rawMatches = await queryDocuments({ embedding, topK });
  // ユーザーキーワード＋VLM描写の両方で再ランキング
  const rerankQuery = [keywords, queryDescription].filter(Boolean).join(' ');
  const matches = rerankByKeywords(rawMatches, rerankQuery);
  const summary = await generateSummary({ queryDescription, matches });

  res.json({ query_description: queryDescription, matches, summary });
});

export default router;
