import 'dotenv/config';

export const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
export const LANCEDB_PATH = process.env.LANCEDB_PATH || './data/lancedb';
export const LANCEDB_TABLE = process.env.LANCEDB_TABLE || 'products';
export const PORT = parseInt(process.env.PORT || '3000', 10);

export const VLM_MODEL = process.env.VLM_MODEL || 'qwen2.5vl:7b';
export const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'nomic-embed-text';
export const LLM_MODEL = process.env.LLM_MODEL || 'hf.co/mmnga-o/llm-jp-4-8b-thinking-gguf:latest';

export const DEFAULT_TOP_K = 3;
