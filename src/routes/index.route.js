import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs/promises';
import path from 'path';
import { describeImage } from '../services/vlm.service.js';
import { embedText, buildEmbedText } from '../services/embedding.service.js';
import { addDocument } from '../services/chroma.service.js';

const IMAGES_DIR = path.resolve('data/images');

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const router = Router();

router.post('/', async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: '画像ファイル（image）が必要です。' });
  }

  const {
    name = '', asset_id = '', category = '', manufacturer = '',
    model_number = '', location = '', stock_quantity = 0,
    min_stock = 0, unit = '個', cost = 0, registered_by = '', tags = '',
  } = req.body;
  const registered_at = new Date().toISOString();
  const imageBase64 = req.file.buffer.toString('base64');
  const id = uuidv4();

  const ext = MIME_TO_EXT[req.file.mimetype] || '.jpg';
  const filename = `${id}${ext}`;
  await fs.writeFile(path.join(IMAGES_DIR, filename), req.file.buffer);

  const description = await describeImage(imageBase64, { name, category, manufacturer, model_number, tags });
  const embedText_ = buildEmbedText({ name, category, manufacturer, model_number, tags, description });
  const embedding = await embedText(embedText_);

  await addDocument({
    id,
    embedding,
    metadata: {
      name, asset_id, category, manufacturer, model_number,
      location, stock_quantity, min_stock, unit, cost, registered_by, registered_at,
      tags, description, image_path: filename,
    },
  });

  res.json({ id, description, image_path: filename });
});

export default router;
