import * as lancedb from '@lancedb/lancedb';
import { LANCEDB_PATH, LANCEDB_TABLE } from '../config.js';

let db = null;

async function getDb() {
  if (!db) {
    db = await lancedb.connect(LANCEDB_PATH);
  }
  return db;
}

async function getTable() {
  const database = await getDb();
  const tableNames = await database.tableNames();
  if (tableNames.includes(LANCEDB_TABLE)) {
    return database.openTable(LANCEDB_TABLE);
  }
  return null;
}

export async function addDocument({ id, embedding, metadata }) {
  const database = await getDb();
  const record = {
    id,
    vector: embedding,
    name: metadata.name || '',
    asset_id: metadata.asset_id || '',
    category: metadata.category || '',
    manufacturer: metadata.manufacturer || '',
    model_number: metadata.model_number || '',
    location: metadata.location || '',
    stock_quantity: parseInt(metadata.stock_quantity, 10) || 0,
    min_stock: parseInt(metadata.min_stock, 10) || 0,
    unit: metadata.unit || '個',
    cost: parseInt(metadata.cost, 10) || 0,
    registered_at: metadata.registered_at || new Date().toISOString(),
    registered_by: metadata.registered_by || '',
    tags: metadata.tags || '',
    description: metadata.description || '',
    image_path: metadata.image_path || '',
  };

  const tableNames = await database.tableNames();
  if (tableNames.includes(LANCEDB_TABLE)) {
    const tbl = await database.openTable(LANCEDB_TABLE);
    await tbl.add([record]);
  } else {
    await database.createTable(LANCEDB_TABLE, [record]);
  }
}

export async function queryDocuments({ embedding, topK }) {
  const tbl = await getTable();
  if (!tbl) return [];

  const results = await tbl.vectorSearch(embedding)
    .distanceType('cosine')
    .limit(topK)
    .toArray();

  return results.map(r => ({
    id: r.id,
    score: parseFloat((1 - r._distance).toFixed(4)),
    name: r.name,
    asset_id: r.asset_id || '',
    category: r.category || '',
    manufacturer: r.manufacturer || '',
    model_number: r.model_number || '',
    location: r.location || '',
    stock_quantity: r.stock_quantity ?? 0,
    min_stock: r.min_stock ?? 0,
    unit: r.unit || '個',
    cost: r.cost ?? 0,
    registered_at: r.registered_at || '',
    registered_by: r.registered_by || '',
    tags: r.tags,
    description: r.description,
    image_path: r.image_path || '',
  }));
}

export async function getCollectionCount() {
  const tbl = await getTable();
  if (!tbl) return 0;
  return tbl.countRows();
}

function rowToItem(r) {
  return {
    id: r.id,
    name: r.name,
    asset_id: r.asset_id || '',
    category: r.category || '',
    manufacturer: r.manufacturer || '',
    model_number: r.model_number || '',
    location: r.location || '',
    stock_quantity: r.stock_quantity ?? 0,
    min_stock: r.min_stock ?? 0,
    unit: r.unit || '個',
    cost: r.cost ?? 0,
    registered_at: r.registered_at || '',
    registered_by: r.registered_by || '',
    tags: r.tags || '',
    description: r.description || '',
    image_path: r.image_path || '',
  };
}

export async function getAllDocuments() {
  const tbl = await getTable();
  if (!tbl) return [];
  const results = await tbl.query().toArray();
  return results.map(rowToItem);
}

export async function updateStockQuantity(id, newQty) {
  const tbl = await getTable();
  if (!tbl) throw new Error('テーブルが存在しません');
  await tbl.update({ where: `id = '${id}'`, values: { stock_quantity: newQty } });
}
