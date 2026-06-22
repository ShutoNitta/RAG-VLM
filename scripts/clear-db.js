import 'dotenv/config';
import * as lancedb from '@lancedb/lancedb';
import { LANCEDB_PATH, LANCEDB_TABLE } from '../src/config.js';

const db = await lancedb.connect(LANCEDB_PATH);
const tables = await db.tableNames();

if (tables.includes(LANCEDB_TABLE)) {
  await db.dropTable(LANCEDB_TABLE);
  console.log(`✅ テーブル "${LANCEDB_TABLE}" を削除しました。`);
} else {
  console.log(`ℹ テーブル "${LANCEDB_TABLE}" は存在しませんでした。`);
}
