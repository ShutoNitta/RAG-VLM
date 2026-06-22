import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { embedText, buildEmbedText } from '../src/services/embedding.service.js';
import { describeImage } from '../src/services/vlm.service.js';
import { addDocument } from '../src/services/chroma.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SAMPLE_DIR = path.join(__dirname, '..', 'data', 'sample-images');
const IMAGES_DIR = path.join(__dirname, '..', 'data', 'images');

const LOCATIONS = ['A棚-1段', 'A棚-2段', 'A棚-3段', 'B棚-1段', 'B棚-2段', 'C棚-1段', 'C棚-2段', '工具室-棚1', '工具室-棚2', '倉庫-ラック3'];
const UNITS_MAP = { 'キーボード': '台', 'マウス': '台', '充電器': '個', 'モニター': '台' };
const COST_RANGE = { 'キーボード': [8000, 38000], 'マウス': [3000, 16000], '充電器': [2000, 8000], 'モニター': [40000, 90000] };
const SEED_USER = 'seed-script';
let assetCounter = 1;

function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function randomMeta({ category, manufacturer, model_number }) {
  const stock = rand(1, 10);
  const minStock = rand(1, 3);
  const prefix = ({ 'キーボード': 'KB', 'マウス': 'MS', '充電器': 'CH', 'モニター': 'MN' })[category] ?? 'IT';
  const asset_id = `${prefix}-${String(assetCounter++).padStart(3, '0')}`;
  const location = LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)];
  const unit = UNITS_MAP[category] ?? '個';
  const [cMin, cMax] = COST_RANGE[category] ?? [1000, 50000];
  const cost = Math.round(rand(cMin, cMax) / 100) * 100;
  const registered_at = new Date().toISOString();
  return { asset_id, category, manufacturer, model_number, location, stock_quantity: stock, min_stock: minStock, unit, cost, registered_at, registered_by: SEED_USER };
}

// ─── ガジェットナレッジ ─────────────────────────────────────
// file: data/sample-images/ に置く画像のファイル名（ユーザーが用意）
// description は VLM が画像＋メタデータから自動生成（手書き不要）
const GADGETS = [
  // ━━━ キーボード ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'Logicool MX Keys（MK850M付属モデル含む）',
    category: 'キーボード', manufacturer: 'Logicool', model_number: 'KX800',
    tags: 'キーボード,Logicool,ロジクール,MX Keys,ワイヤレス,パンタグラフ,バックライト,マルチデバイス,フルサイズ',
    file: 'keyboard_logicool_mxkeys.jpg' },
  { name: 'Keychron K8（テンキーレスメカニカル）',
    category: 'キーボード', manufacturer: 'Keychron', model_number: 'K8 Pro',
    tags: 'キーボード,Keychron,キークロン,K8,メカニカル,テンキーレス,TKL,80%,ホットスワップ,Bluetooth,RGB',
    file: 'keyboard_keychron_k8.jpg' },
  { name: 'Elecom TK-FCM（コンパクトワイヤレスキーボード）',
    category: 'キーボード', manufacturer: 'Elecom', model_number: 'TK-FCM079BK',
    tags: 'キーボード,Elecom,エレコム,TK-FCM,コンパクト,ワイヤレス,Bluetooth,薄型,日本語配列',
    file: 'keyboard_elecom_tkfcm.jpg' },

  // ━━━ マウス ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'Logicool MX Master 3',
    category: 'マウス', manufacturer: 'Logicool', model_number: 'MX2200sSGR',
    tags: 'マウス,Logicool,ロジクール,MX Master 3,ワイヤレス,エルゴノミクス,Bluetooth,MagSpeed,多ボタン,高精度',
    file: 'mouse_logicool_mxmaster3.jpg' },
  { name: 'Elecom EX-G（エルゴノミクスマウス）',
    category: 'マウス', manufacturer: 'Elecom', model_number: 'M-XGL20DLSBK',
    tags: 'マウス,Elecom,エレコム,EX-G,エルゴノミクス,ワイヤレス,大型,握りやすい,腱鞘炎対策',
    file: 'mouse_elecom_exg.jpg' },

  // ━━━ 充電器 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'Anker PowerPort III（USB-C急速充電器）',
    category: '充電器', manufacturer: 'Anker', model_number: 'A2043',
    tags: '充電器,Anker,アンカー,PowerPort III,USB-C,GaN,急速充電,PD対応,コンパクト',
    file: 'charger_anker_powerport.jpg' },
  { name: 'Ugreen Nexode（GaN急速充電器）',
    category: '充電器', manufacturer: 'Ugreen', model_number: 'CD226',
    tags: '充電器,Ugreen,ユーグリーン,Nexode,GaN,65W,100W,USB-C,コスパ,コンパクト',
    file: 'charger_ugreen_nexode.jpg' },
  { name: 'CIO SMARTCOBY（スマートコビー）',
    category: '充電器', manufacturer: 'CIO', model_number: 'CIO-SC201PD20',
    tags: '充電器,CIO,シーアイオー,SMARTCOBY,モバイルバッテリー,充電器兼用,USB-C,GaN,日本ブランド',
    file: 'charger_cio_smartcoby.jpg' },

  // ━━━ モニター ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'LG UltraGear（ゲーミングモニター）',
    category: 'モニター', manufacturer: 'LG', model_number: '27GP850-B',
    tags: 'モニター,LG,エルジー,UltraGear,ゲーミング,高リフレッシュレート,144Hz,165Hz,QHD,OLED,G-Sync,FreeSync',
    file: 'monitor_lg_ultragear.jpg' },
  { name: 'Dell UltraSharp（プロフェッショナルモニター）',
    category: 'モニター', manufacturer: 'Dell', model_number: 'U2723D',
    tags: 'モニター,Dell,デル,UltraSharp,4K,IPS,USB-C給電,ビジネス,カラーキャリブレーション,27インチ,24インチ',
    file: 'monitor_dell_ultrasharp.jpg' },
];

async function main() {
  console.log('=== ガジェットナレッジ シードスクリプト ===');
  console.log(`登録対象: ${GADGETS.length} 件\n`);

  fs.mkdirSync(SAMPLE_DIR, { recursive: true });
  fs.mkdirSync(IMAGES_DIR, { recursive: true });

  // 画像の存在確認
  const missing = GADGETS.filter(g => !fs.existsSync(path.join(SAMPLE_DIR, g.file)));
  if (missing.length > 0) {
    console.log('⚠  以下の画像ファイルが見つかりません（data/sample-images/ に置いてください）:');
    missing.forEach(g => console.log(`   - ${g.file}  ← ${g.name}`));
    console.log();
  }

  const targets = GADGETS.filter(g => fs.existsSync(path.join(SAMPLE_DIR, g.file)));
  if (targets.length === 0) {
    console.log('❌ 処理対象の画像が1件もありませんでした。');
    console.log('   data/sample-images/ に画像を配置してから再実行してください。');
    process.exit(0);
  }

  console.log(`処理開始: ${targets.length} 件\n`);

  let registered = 0;
  let failed = 0;

  for (const gadget of targets) {
    const srcPath = path.join(SAMPLE_DIR, gadget.file);
    const destPath = path.join(IMAGES_DIR, gadget.file);

    console.log(`▶ ${gadget.name}`);

    // data/images/ にコピー（既存でも上書き）
    fs.copyFileSync(srcPath, destPath);

    // VLM で画像＋メタデータから説明文を生成
    process.stdout.write(`  VLM 描写中 ... `);
    let description;
    try {
      const imageBase64 = fs.readFileSync(srcPath).toString('base64');
      description = await describeImage(imageBase64, {
        name: gadget.name,
        category: gadget.category,
        manufacturer: gadget.manufacturer,
        model_number: gadget.model_number,
        tags: gadget.tags,
      });
      console.log('✓');
    } catch (e) {
      console.log(`✗ (${e.message})`);
      failed++;
      continue;
    }

    process.stdout.write(`  Embedding 生成中 ... `);
    let embedding;
    try {
      embedding = await embedText(buildEmbedText({ ...gadget, description }));
      console.log('✓');
    } catch (e) {
      console.log(`✗ (${e.message})`);
      failed++;
      continue;
    }

    const meta = randomMeta(gadget);
    const id = uuidv4();
    await addDocument({
      id,
      embedding,
      metadata: {
        name: gadget.name,
        ...meta,
        tags: gadget.tags,
        description,
        image_path: gadget.file,
      },
    });
    console.log(`  📋 ${meta.asset_id} | ${meta.location} | 在庫${meta.stock_quantity}${meta.unit} | ¥${meta.cost.toLocaleString()}`)

    console.log(`  ✅ 登録完了\n`);
    registered++;
  }

  console.log('─'.repeat(40));
  console.log(`完了: 登録 ${registered} 件 / 失敗 ${failed} 件`);
  if (registered > 0) {
    console.log('\n検索例:');
    console.log('  「Bluetoothで3台切り替えできるキーボードは？」');
    console.log('  「ノイズキャンセリング付きのゲーミングモニターを探して」');
    console.log('  「充電器とモバイルバッテリーが一体になったやつ」');
  }
}

main().catch(err => {
  console.error('❌ 致命的エラー:', err.message);
  process.exit(1);
});
