import { OLLAMA_URL } from '../config.js';

async function post(path, body) {
  let res;
  try {
    res = await fetch(`${OLLAMA_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (err) {
    throw new Error(`Ollamaへの接続に失敗しました (${OLLAMA_URL})。Ollamaが起動しているか確認してください。`);
  }

  if (!res.ok) {
    const text = await res.text();
    if (res.status === 404 && text.includes('model')) {
      throw new Error(`モデルが見つかりません。"ollama pull ${body.model}" でモデルをダウンロードしてください。`);
    }
    throw new Error(`Ollama ${path} エラー (HTTP ${res.status}): ${text}`);
  }

  return res.json();
}

export async function ollamaGenerate({ model, prompt, images = [], numCtx = 8192 }) {
  return post('/api/generate', { model, prompt, images, stream: false, options: { num_ctx: numCtx } });
}

export async function ollamaGenerateStream({ model, prompt, images = [], numCtx = 8192 }) {
  let res;
  try {
    res = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt, images, stream: true, options: { num_ctx: numCtx } }),
    });
  } catch {
    throw new Error(`Ollamaへの接続に失敗しました (${OLLAMA_URL})。`);
  }
  if (!res.ok) {
    const text = await res.text();
    if (res.status === 404) throw new Error(`モデルが見つかりません。"ollama pull ${model}" でダウンロードしてください。`);
    throw new Error(`Ollama /api/generate エラー (HTTP ${res.status}): ${text}`);
  }
  return res.body;
}

export async function ollamaEmbed({ model, input }) {
  return post('/api/embed', { model, input });
}

export async function ollamaHealthCheck() {
  let res;
  try {
    res = await fetch(`${OLLAMA_URL}/api/tags`);
  } catch {
    throw new Error(`Ollamaへの接続に失敗しました (${OLLAMA_URL})。`);
  }
  if (!res.ok) throw new Error(`Ollama /api/tags エラー (HTTP ${res.status})`);
  const data = await res.json();
  return (data.models || []).map(m => m.name);
}
