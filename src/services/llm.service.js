import { ollamaGenerate } from '../lib/ollama-client.js';
import { runtimeConfig } from '../runtimeConfig.js';

export async function generateSummary({ queryDescription, matches }) {
  const matchesText = matches
    .map((m, i) => {
      const lines = [`【アイテム${i + 1}】`, `品名: ${m.name || '不明'}`];
      if (m.asset_id) lines.push(`資産番号: ${m.asset_id}`);
      if (m.category) lines.push(`カテゴリ: ${m.category}`);
      if (m.manufacturer) lines.push(`メーカー: ${m.manufacturer}`);
      if (m.model_number) lines.push(`型番: ${m.model_number}`);
      if (m.location) lines.push(`保管場所: ${m.location}`);
      lines.push(`在庫数: ${m.stock_quantity}${m.unit} / 最低在庫: ${m.min_stock}${m.unit}`);
      if (m.tags) lines.push(`タグ: ${m.tags}`);
      if (m.description) lines.push(`説明: ${m.description}`);
      lines.push(`類似度スコア: ${m.score}`);
      return lines.join('\n');
    })
    .join('\n\n');

  const prompt = `以下の情報をもとに、検索されたクエリ画像と類似アイテムについて日本語で解説してください。

【クエリ画像の説明】
${queryDescription}

【類似アイテムの検索結果】
${matchesText}

クエリ画像との類似点や各アイテムの特徴・在庫状況・保管場所を簡潔に説明し、最も類似度の高いアイテムについて詳しく解説してください。回答は日本語で書いてください。`;

  const result = await ollamaGenerate({ model: runtimeConfig.llmModel, prompt });
  return (result.response || '').trim();
}
