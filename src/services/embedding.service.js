import { ollamaEmbed } from '../lib/ollama-client.js';
import { EMBEDDING_MODEL } from '../config.js';

export async function embedText(text) {
  const result = await ollamaEmbed({ model: EMBEDDING_MODEL, input: text });
  // /api/embed は { embeddings: [[...]] } を返す
  const embedding = result.embeddings?.[0] ?? result.embedding;
  if (!embedding) throw new Error('Embeddingの取得に失敗しました。レスポンス: ' + JSON.stringify(result));
  return embedding;
}

// 登録時に使うembeddingテキストを構築する。
// name/tags/manufacturer/model_number を含めることで、それらの単語で検索したときにヒットしやすくなる。
export function buildEmbedText({ name, category, manufacturer, model_number, tags, description }) {
  const lines = [];
  if (name)         lines.push(`品名: ${name}`);
  if (category)     lines.push(`カテゴリ: ${category}`);
  if (manufacturer) lines.push(`メーカー: ${manufacturer}`);
  if (model_number) lines.push(`型番: ${model_number}`);
  if (tags)         lines.push(`タグ: ${tags}`);
  if (description)  lines.push(`説明: ${description}`);
  return lines.join('\n');
}
