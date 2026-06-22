import { ollamaGenerate } from '../lib/ollama-client.js';
import { runtimeConfig } from '../runtimeConfig.js';

function buildPrompt(metadata = {}) {
  const lines = []
  if (metadata.name)         lines.push(`品名: ${metadata.name}`)
  if (metadata.category)     lines.push(`カテゴリ: ${metadata.category}`)
  if (metadata.manufacturer) lines.push(`メーカー: ${metadata.manufacturer}`)
  if (metadata.model_number) lines.push(`型番: ${metadata.model_number}`)
  if (metadata.tags)         lines.push(`タグ: ${metadata.tags}`)

  const metaSection = lines.length > 0
    ? `【既知の商品情報】\n${lines.join('\n')}\n\n`
    : ''

  return `${metaSection}この画像に映っている商品の外観を日本語で詳しく説明してください。
以下の点を含めて説明してください：
- 色・形・サイズ感
- 見えているポート・ボタン・ランプ・表示など
- 素材感・質感
- ブランドロゴや印字されているテキスト
- その他の特徴的な点

箇条書きや見出しは使わず、2〜4文の自然な文章で説明してください。`
}

export async function describeImage(imageBase64, metadata = {}) {
  const prompt = buildPrompt(metadata)

  const result = await ollamaGenerate({
    model: runtimeConfig.vlmModel,
    prompt,
    images: [imageBase64],
  })

  return (result.response || '').trim()
}
