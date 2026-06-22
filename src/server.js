import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { PORT } from './config.js';
import { runtimeConfig } from './runtimeConfig.js';
import { ollamaHealthCheck } from './lib/ollama-client.js';
import { getCollectionCount } from './services/chroma.service.js'; // LanceDB実装
import indexRoute from './routes/index.route.js';
import searchRoute from './routes/search.route.js';
import chatRoute from './routes/chat.route.js';
import itemsRoute from './routes/items.route.js';

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  fileFilter: (_, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('画像ファイルのみアップロード可能です。'));
  },
});

app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/images', express.static('data/images'));

app.use('/api/index', upload.single('image'), indexRoute);
app.use('/api/search', upload.single('image'), searchRoute);
app.use('/api/chat', chatRoute);
app.use('/api/items', itemsRoute);

app.get('/api/models', async (req, res) => {
  try {
    const models = await ollamaHealthCheck();
    res.json({ models });
  } catch (err) {
    res.status(503).json({ error: err.message });
  }
});

app.get('/api/config', (req, res) => {
  res.json({ vlmModel: runtimeConfig.vlmModel, llmModel: runtimeConfig.llmModel });
});

app.post('/api/config', (req, res) => {
  const { vlmModel, llmModel } = req.body;
  if (vlmModel) runtimeConfig.vlmModel = vlmModel;
  if (llmModel) runtimeConfig.llmModel = llmModel;
  res.json({ vlmModel: runtimeConfig.vlmModel, llmModel: runtimeConfig.llmModel });
});

app.get('/api/health', async (req, res) => {
  const result = { ollama: null, db: null };

  try {
    result.ollama = { status: 'ok', models: await ollamaHealthCheck() };
  } catch (err) {
    result.ollama = { status: 'error', error: err.message };
  }

  try {
    result.db = { status: 'ok', document_count: await getCollectionCount() };
  } catch (err) {
    result.db = { status: 'error', error: err.message };
  }

  const httpStatus = result.ollama.status === 'ok' && result.db.status === 'ok' ? 200 : 503;
  res.status(httpStatus).json(result);
});

// エラーハンドラ
app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message });
});

app.listen(PORT, () => {
  console.log(`🚀 Image RAG サーバー起動: http://localhost:${PORT}`);
  console.log(`   ヘルスチェック: http://localhost:${PORT}/api/health`);
});
