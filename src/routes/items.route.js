import { Router } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { getAllDocuments, updateStockQuantity } from '../services/chroma.service.js';

const LOG_PATH = path.resolve('data/inventory-log.json');
const router = Router();

async function readLog() {
  try {
    const raw = await fs.readFile(LOG_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function writeLog(entries) {
  await fs.mkdir(path.dirname(LOG_PATH), { recursive: true });
  await fs.writeFile(LOG_PATH, JSON.stringify(entries, null, 2), 'utf-8');
}

// 全アイテム一覧
router.get('/', async (req, res) => {
  const items = await getAllDocuments();
  // 低在庫を先頭に
  items.sort((a, b) => {
    const aLow = a.min_stock > 0 && a.stock_quantity <= a.min_stock;
    const bLow = b.min_stock > 0 && b.stock_quantity <= b.min_stock;
    if (aLow !== bLow) return aLow ? -1 : 1;
    return (a.category || '').localeCompare(b.category || '');
  });
  res.json({ items });
});

// 使用（在庫を減らす）
router.post('/:id/use', async (req, res) => {
  const { id } = req.params;
  const { amount = 1, operator = '', note = '' } = req.body;

  const items = await getAllDocuments();
  const item = items.find(i => i.id === id);
  if (!item) return res.status(404).json({ error: 'アイテムが見つかりません' });

  const qty = Math.max(0, item.stock_quantity - Math.abs(parseInt(amount, 10) || 1));
  await updateStockQuantity(id, qty);

  const log = await readLog();
  log.unshift({
    log_id: uuidv4(),
    item_id: id,
    item_name: item.name,
    asset_id: item.asset_id,
    action: 'use',
    amount: item.stock_quantity - qty,
    before: item.stock_quantity,
    after: qty,
    operator,
    note,
    timestamp: new Date().toISOString(),
  });
  await writeLog(log.slice(0, 500)); // 最大500件保持

  res.json({ id, stock_quantity: qty });
});

// 補充（在庫を増やす）
router.post('/:id/replenish', async (req, res) => {
  const { id } = req.params;
  const { amount = 1, operator = '', note = '' } = req.body;

  const items = await getAllDocuments();
  const item = items.find(i => i.id === id);
  if (!item) return res.status(404).json({ error: 'アイテムが見つかりません' });

  const qty = item.stock_quantity + Math.abs(parseInt(amount, 10) || 1);
  await updateStockQuantity(id, qty);

  const log = await readLog();
  log.unshift({
    log_id: uuidv4(),
    item_id: id,
    item_name: item.name,
    asset_id: item.asset_id,
    action: 'replenish',
    amount: Math.abs(parseInt(amount, 10) || 1),
    before: item.stock_quantity,
    after: qty,
    operator,
    note,
    timestamp: new Date().toISOString(),
  });
  await writeLog(log.slice(0, 500));

  res.json({ id, stock_quantity: qty });
});

// 操作履歴
router.get('/log', async (req, res) => {
  const log = await readLog();
  const limit = Math.min(parseInt(req.query.limit, 10) || 100, 500);
  res.json({ log: log.slice(0, limit) });
});

export default router;
