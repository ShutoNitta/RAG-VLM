import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { describeImage } from '../src/services/vlm.service.js';
import { embedText } from '../src/services/embedding.service.js';
import { addDocument } from '../src/services/chroma.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IMAGES_DIR = path.join(__dirname, '..', 'data', 'images');

// Unsplash の安定したフリー画像（商品っぽいカテゴリ）
const SAMPLE_PRODUCTS = [
  {
    name: 'スニーカー（ホワイト）',
    tags: 'シューズ,スニーカー,白,スポーツ',
    url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80',
    file: 'seed_sneaker.jpg',
  },
  {
    name: 'レザーバッグ（ブラウン）',
    tags: 'バッグ,レザー,茶色,トート',
    url: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600&q=80',
    file: 'seed_bag.jpg',
  },
  {
    name: 'アナログ腕時計',
    tags: '時計,アクセサリー,シルバー,アナログ',
    url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80',
    file: 'seed_watch.jpg',
  },
  {
    name: 'ヘッドフォン（ブラック）',
    tags: '電子機器,音楽,黒,ワイヤレス',
    url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80',
    file: 'seed_headphone.jpg',
  },
  {
    name: 'サングラス',
    tags: 'アクセサリー,サングラス,ファッション',
    url: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600&q=80',
    file: 'seed_sunglasses.jpg',
  },
  {
    name: 'コーヒーカップ',
    tags: 'キッチン,カップ,コーヒー,セラミック',
    url: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600&q=80',
    file: 'seed_cup.jpg',
  },
  {
    name: 'スマートフォン',
    tags: '電子機器,スマホ,ブラック,モバイル',
    url: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&q=80',
    file: 'seed_phone.jpg',
  },
  {
    name: 'スポーツウォーターボトル',
    tags: 'スポーツ,ボトル,水筒,アウトドア',
    url: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600&q=80',
    file: 'seed_bottle.jpg',
  },
];

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const client = url.startsWith('https') ? https : http;
    const req = client.get(url, res => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        file.close();
        fs.unlinkSync(dest);
        return download(res.headers.location, dest).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        file.close();
        fs.unlinkSync(dest);
        return reject(new Error(`HTTP ${res.statusCode}: ${url}`));
      }
      res.pipe(file);
      file.on('finish', () => file.close(resolve));
    });
    req.on('error', e => { fs.unlinkSync(dest); reject(e); });
  });
}

async function main() {
  console.log('=== Image RAG シードスクリプト ===\n');
  fs.mkdirSync(IMAGES_DIR, { recursive: true });

  let registered = 0;

  for (const product of SAMPLE_PRODUCTS) {
    const dest = path.join(IMAGES_DIR, product.file);

    // 既存ファイルはスキップ
    if (fs.existsSync(dest)) {
      console.log(`⏭  スキップ（既存）: ${product.name}`);
      continue;
    }

    process.stdout.write(`  ダウンロード中: ${product.name} ... `);
    try {
      await download(product.url, dest);
      console.log('✓');
    } catch (e) {
      console.log(`✗ (${e.message})`);
      continue;
    }

    process.stdout.write(`  VLM描写中 ... `);
    const imageBase64 = fs.readFileSync(dest).toString('base64');
    let description;
    try {
      description = await describeImage(imageBase64);
      console.log('✓');
    } catch (e) {
      console.log(`✗ (${e.message})`);
      fs.unlinkSync(dest);
      continue;
    }

    const embedding = await embedText(description);
    const id = uuidv4();
    await addDocument({
      id,
      embedding,
      metadata: { name: product.name, tags: product.tags, description, image_path: product.file },
    });

    console.log(`  ✅ 登録完了: ${product.name}\n`);
    registered++;
  }

  console.log(`\n合計 ${registered} 件を新規登録しました。`);
  if (registered > 0) console.log('npm start でサーバーを起動して動作確認してください。');
}

main().catch(err => {
  console.error('❌ エラー:', err.message);
  process.exit(1);
});
