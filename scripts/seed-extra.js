// 架空アイテムの直接登録スクリプト（画像・VLM不要）
// 説明文は手書き → embedText でベクトル化 → LanceDB に登録
import 'dotenv/config';
import { v4 as uuidv4 } from 'uuid';
import { embedText, buildEmbedText } from '../src/services/embedding.service.js';
import { addDocument } from '../src/services/chroma.service.js';

const LOCATIONS = [
  'A棚-1段', 'A棚-2段', 'A棚-3段',
  'B棚-1段', 'B棚-2段', 'B棚-3段',
  'C棚-1段', 'C棚-2段',
  '工具室-棚1', '工具室-棚2',
  '倉庫-ラック1', '倉庫-ラック2', '倉庫-ラック3',
];

const UNITS_MAP = {
  'キーボード': '台', 'マウス': '台', '充電器': '個', 'モニター': '台',
  'ヘッドセット': '台', 'ウェブカメラ': '台', 'USBハブ': '個',
  'スキャナー': '台', 'プリンター': '台', 'PCスタンド': '個',
  'ケーブル管理': '個', 'ヘッドフォンスタンド': '個',
  'スピーカー': '台', 'ライト': '個', 'スイッチングハブ': '台',
  'NAS': '台', 'ルーター': '台', 'タブレット': '台',
  'スマートホーム': '個', 'バーコードリーダー': '台',
};

const PREFIX_MAP = {
  'キーボード': 'KB', 'マウス': 'MS', '充電器': 'CH', 'モニター': 'MN',
  'ヘッドセット': 'HS', 'ウェブカメラ': 'WC', 'USBハブ': 'UH',
  'スキャナー': 'SC', 'プリンター': 'PR', 'PCスタンド': 'PS',
  'ケーブル管理': 'CM', 'ヘッドフォンスタンド': 'HF',
  'スピーカー': 'SP', 'ライト': 'LT', 'スイッチングハブ': 'SH',
  'NAS': 'NS', 'ルーター': 'RT', 'タブレット': 'TB',
  'スマートホーム': 'SM', 'バーコードリーダー': 'BC',
};

const COST_MAP = {
  'キーボード': [8000, 38000], 'マウス': [3000, 16000],
  '充電器': [2000, 8000], 'モニター': [40000, 90000],
  'ヘッドセット': [8000, 45000], 'ウェブカメラ': [4000, 25000],
  'USBハブ': [2500, 12000], 'スキャナー': [20000, 80000],
  'プリンター': [15000, 60000], 'PCスタンド': [3000, 15000],
  'ケーブル管理': [1500, 5000], 'ヘッドフォンスタンド': [2000, 8000],
  'スピーカー': [5000, 40000], 'ライト': [3000, 20000],
  'スイッチングハブ': [8000, 35000], 'NAS': [30000, 120000],
  'ルーター': [10000, 50000], 'タブレット': [30000, 100000],
  'スマートホーム': [2000, 15000], 'バーコードリーダー': [8000, 40000],
};

const SEED_USER = 'seed-extra';
let assetCounter = 100;

function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function randomMeta(category, manufacturer, model_number) {
  const stock = rand(1, 12);
  const minStock = rand(1, 4);
  const prefix = PREFIX_MAP[category] ?? 'IT';
  const asset_id = `${prefix}-${String(assetCounter++).padStart(3, '0')}`;
  const location = LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)];
  const unit = UNITS_MAP[category] ?? '個';
  const [cMin, cMax] = COST_MAP[category] ?? [2000, 50000];
  const cost = Math.round(rand(cMin, cMax) / 100) * 100;
  return {
    asset_id, category, manufacturer, model_number,
    location, stock_quantity: stock, min_stock: minStock, unit, cost,
    registered_at: new Date().toISOString(), registered_by: SEED_USER,
  };
}

// ─── 架空アイテム一覧 ─────────────────────────────────────────────
const ITEMS = [

  // ━━━ ヘッドセット ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'Sony WH-1000XM5（ノイズキャンセリングヘッドセット）',
    category: 'ヘッドセット', manufacturer: 'Sony', model_number: 'WH-1000XM5',
    tags: 'ヘッドセット,Sony,ソニー,WH-1000XM5,ワイヤレス,ノイズキャンセリング,Bluetooth,高音質,折りたたみ,長時間バッテリー',
    description: 'ソニー製のプレミアムワイヤレスノイズキャンセリングヘッドセット。ブラックカラーの滑らかな曲線デザインで、大型オーバーイヤーカップが特徴的。右イヤーカップにタッチセンサーパネル・電源ボタン・NCボタンが配置されており、ヘッドバンドにはソニーロゴが入っている。折りたたみ収納が可能でポーチ付属。' },

  { name: 'BOSE QuietComfort 45（ビジネス用ヘッドセット）',
    category: 'ヘッドセット', manufacturer: 'BOSE', model_number: 'QC45',
    tags: 'ヘッドセット,BOSE,ボーズ,QuietComfort,QC45,ワイヤレス,ノイズキャンセリング,Bluetooth,ビジネス,快適,長時間使用',
    description: 'BOSE製のノイズキャンセリングヘッドセット。シルバーとホワイトのツートンカラーが特徴的で、イヤーカップにはソフトクッションが使われている。右イヤーカップに音量スライダーと電源スイッチがあり、折りたたみ可能。ヘッドバンドにBOSEロゴが刻印されている。' },

  { name: 'Jabra Evolve2 65（ビジネスヘッドセット）',
    category: 'ヘッドセット', manufacturer: 'Jabra', model_number: 'Evolve2-65',
    tags: 'ヘッドセット,Jabra,ジャブラ,Evolve2 65,ビジネス,ワイヤレス,ノイズキャンセリング,マイク,会議,Teams対応,USB-A',
    description: 'Jabra製のビジネス向けワイヤレスヘッドセット。ブラックの落ち着いたデザインで片側アームにマイクブームが付いている。USBドングル（Link380）が付属しており、Bluetooth接続でTeams・Zoom等のビジネスツールに最適化されている。マイクアーム下部に話者インジケーターLEDが内蔵されている。' },

  // ━━━ ウェブカメラ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'Logicool C920n（フルHDウェブカメラ）',
    category: 'ウェブカメラ', manufacturer: 'Logicool', model_number: 'C920n',
    tags: 'ウェブカメラ,Logicool,ロジクール,C920n,フルHD,1080p,オートフォーカス,ノイズ低減マイク,Web会議,USB-A',
    description: 'ロジクール製のフルHDウェブカメラ。ブラックの横長ボディ中央に大型ガラスレンズを搭載。モニタークリップが内蔵されておりモニター上端に設置可能。両側にデュアルノイズキャンセリングマイクを内蔵し、USB-Aケーブル接続でドライバー不要のプラグアンドプレイに対応。' },

  { name: 'Elecom UCAM-CF20（広角ウェブカメラ）',
    category: 'ウェブカメラ', manufacturer: 'Elecom', model_number: 'UCAM-CF20FBBK',
    tags: 'ウェブカメラ,Elecom,エレコム,UCAM,広角,フルHD,USB-C,プラグアンドプレイ,テレワーク,コンパクト',
    description: 'エレコム製のコンパクトフルHDウェブカメラ。ブラックの円筒形ボディでUSB-C接続に対応。底部のクリップスタンドでモニターやPCに取り付け可能。94度の広角レンズを採用しており、複数人を同時に映す会議や配信に適している。' },

  { name: 'Insta360 Link（AI追従ウェブカメラ）',
    category: 'ウェブカメラ', manufacturer: 'Insta360', model_number: 'CINSTAH/A',
    tags: 'ウェブカメラ,Insta360,インスタ360,Link,4K,AI追従,ジンバル,自動追尾,顔認識,ホワイトボードモード',
    description: 'Insta360製の4Kウェブカメラ。ホワイトの小型ジンバル機構付きで3軸方向に自動追尾する。被写体の顔を検出して自動でパン・チルト・ズームを調整するAI追従機能が特徴的。底部にマグネット吸着式スタンドが付属しており、様々な場所に設置可能。' },

  // ━━━ USBハブ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'Anker PowerExpand 7-in-1（USBハブ）',
    category: 'USBハブ', manufacturer: 'Anker', model_number: 'A8346',
    tags: 'USBハブ,Anker,アンカー,PowerExpand,USB-C,USB-A,HDMI,SD,microSD,7in1,アルミ,薄型',
    description: 'Anker製の7-in-1 USBハブ。シルバーのアルミニウムボディで薄型コンパクト設計。HDMI出力・USB-A×3・SD/microSDカードスロット・USB-C PD充電ポートを搭載。Ankerロゴが刻印された放熱性の高いアルミ筐体で、USB-Cケーブルが直付けされている。' },

  { name: 'Belkin USB-C ハブ 11-in-1（デスクトップ型）',
    category: 'USBハブ', manufacturer: 'Belkin', model_number: 'INC004',
    tags: 'USBハブ,Belkin,ベルキン,USB-C,HDMI,DisplayPort,Ethernet,SD,11in1,デスクトップ,大型',
    description: 'Belkin製の大型デスクトップUSBハブ。ブラックの長方形ボディで前面にUSB-A×4・SD/microSDスロット、背面にHDMI・DisplayPort・Gigabit Ethernet・USB-C PD充電ポートを搭載。天面に滑り止めラバー素材を使用しデスク設置に最適化された安定設計。' },

  // ━━━ スキャナー ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'Fujitsu ScanSnap iX1600（ドキュメントスキャナー）',
    category: 'スキャナー', manufacturer: 'Fujitsu', model_number: 'FI-IX1600-P',
    tags: 'スキャナー,Fujitsu,富士通,ScanSnap,iX1600,ドキュメント,A4,両面,高速,Wi-Fi,USB,タッチパネル',
    description: '富士通製のドキュメントスキャナー。ホワイトのコンパクトなデスクトップ型で上部に自動給紙トレイが展開する設計。前面に大型カラータッチパネルディスプレイが搭載されており各種スキャン設定を直接操作可能。両面同時スキャン対応で毎分40枚の高速処理が可能。' },

  { name: 'Canon DR-C225W（コンパクトスキャナー）',
    category: 'スキャナー', manufacturer: 'Canon', model_number: 'DR-C225W',
    tags: 'スキャナー,Canon,キャノン,DR-C225W,コンパクト,A4,両面,Wi-Fi,USB,領収書,名刺,自動傾き補正',
    description: 'Canon製のコンパクトドキュメントスキャナー。ホワイトの縦型ボディで省スペース設計。上部に20枚収容の自動給紙ユニットが付いており、前面の電源ボタンとスキャンボタンのみのシンプルな操作部が特徴的。Wi-FiとUSB接続に両対応しており、領収書や名刺など小さな原稿にも対応している。' },

  // ━━━ プリンター ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'Canon PIXUS TS8530（インクジェット複合機）',
    category: 'プリンター', manufacturer: 'Canon', model_number: 'TS8530',
    tags: 'プリンター,Canon,キャノン,PIXUS,TS8530,インクジェット,複合機,A4,Wi-Fi,スキャン,コピー,6色',
    description: 'Canon製のA4インクジェット複合機。ブラックとシルバーのスタイリッシュなデザイン。前面に引き出し式給紙カセットとリアトレイの2ウェイ給紙に対応。天面にフラットベッドスキャナーが内蔵されており、前面パネルには各種操作ボタンと小型液晶ディスプレイが配置されている。' },

  { name: 'Brother HL-L2375DW（モノクロレーザープリンター）',
    category: 'プリンター', manufacturer: 'Brother', model_number: 'HL-L2375DW',
    tags: 'プリンター,Brother,ブラザー,HL-L2375DW,レーザー,モノクロ,両面印刷,Wi-Fi,高速,A4,オフィス',
    description: 'Brother製のコンパクトなモノクロレーザープリンター。グレーとブラックのシンプルなボディ。前面に250枚収容の用紙カセットと出力トレイが配置されており、右側面に電源ボタンと操作パネル・Wi-Fiインジケーターが並んでいる。自動両面印刷対応で毎分34枚の高速出力が可能なオフィス向けモデル。' },

  { name: 'Epson EW-052A（コンパクトインクジェット）',
    category: 'プリンター', manufacturer: 'Epson', model_number: 'EW-052A',
    tags: 'プリンター,Epson,エプソン,EW-052A,インクジェット,A4,Wi-Fi,コンパクト,スマホ印刷,4色,コスパ',
    description: 'Epson製のコンパクトなA4インクジェットプリンター。ホワイトの薄型ボディで省スペース設計。前面下部に用紙カセット、天面に用紙を差し込むリアトレイがあり2ウェイ給紙に対応。右端に電源・Wi-Fi・インクランプが並んでおり、スマートフォンからの直接印刷にも対応している。' },

  // ━━━ PCスタンド ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'Majextand ノートPCスタンド（携帯型）',
    category: 'PCスタンド', manufacturer: 'Majextand', model_number: 'MJ-MS0001',
    tags: 'PCスタンド,Majextand,マジェックスタンド,ノートPC,携帯型,超薄型,アルミ,角度調整,放熱,MacBook対応',
    description: 'Majextand製の超薄型ポータブルノートPCスタンド。シルバーのアルミニウム製で収納時はほぼフラットな薄さ。4本の脚を展開することで安定した台座になり高さと角度の調整が可能。ノートPCの底面に貼り付けて持ち運べる設計で表面にブランドロゴが刻印されている。' },

  { name: 'Twelve South HiRise Pro（縦置きPCスタンド）',
    category: 'PCスタンド', manufacturer: 'Twelve South', model_number: 'TS-12-2101',
    tags: 'PCスタンド,Twelve South,トゥエルブサウス,HiRise Pro,アルミ,高さ調整,MacBook,縦置き,デスク整理',
    description: 'Twelve South製のデスクトップノートPCスタンド。シルバーのアルミニウム製でV字型デザインが特徴的。中央のネジで高さ調整が可能でノートPCを縦置きで固定するスロットが両サイドに設けられている。デスク面との接触部に滑り止めパッドが付いている。' },

  { name: 'Rain Design mStand（アルミノートPCスタンド）',
    category: 'PCスタンド', manufacturer: 'Rain Design', model_number: '10032',
    tags: 'PCスタンド,Rain Design,レインデザイン,mStand,アルミ,固定角度,MacBook,シンプル,スリット放熱',
    description: 'Rain Design製の一体型アルミノートPCスタンド。スペースグレーのアルミニウム削り出しで作られた高剛性デザイン。傾斜角は固定されておりシンプルな構造。背面にケーブル管理用のスリットがあり、底面にはゴム足が4つ付いてデスクを保護する。' },

  // ━━━ スピーカー ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'Bose SoundLink Mini II（Bluetoothスピーカー）',
    category: 'スピーカー', manufacturer: 'BOSE', model_number: 'SLMINI2-BLK',
    tags: 'スピーカー,BOSE,ボーズ,SoundLink Mini,Bluetooth,ワイヤレス,コンパクト,重低音,充電台付き,アルミ',
    description: 'BOSE製のコンパクトBluetoothスピーカー。シルバーのアルミニウム製の横長円筒形ボディ。前面にパッシブラジエーターと音量ボタンが配置されており、上部にはマルチファンクションボタンが並んでいる。付属の充電台にはめ込むだけで充電できる設計。' },

  { name: 'Anker Soundcore Motion+（ポータブルスピーカー）',
    category: 'スピーカー', manufacturer: 'Anker', model_number: 'A3116',
    tags: 'スピーカー,Anker,アンカー,Soundcore,Motion+,Bluetooth,IPX7防水,12時間,ハイレゾ,大音量',
    description: 'Anker製のポータブルBluetoothスピーカー。ブラックのラバー素材外装で全面にメッシュグリルが張られている。上部に操作ボタンと充電ポートがあり、背面には受動ラジエーターが付いている。IPX7の防水性能を持ち、上部にキャリーストラップが取り付けられる。' },

  // ━━━ デスクライト ━━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'BenQ ScreenBar（モニター掛け式ライト）',
    category: 'ライト', manufacturer: 'BenQ', model_number: 'ScreenBar',
    tags: 'ライト,BenQ,ベンキュー,ScreenBar,モニターライト,USB給電,自動調光,色温度調整,省スペース,目に優しい',
    description: 'BenQ製のモニター掛け式LEDライト。シルバーのアルミニウム製で横長のバー形状。モニター上端に引っ掛けるクリップで固定する設計で、机上にスペースをとらない。右端にタッチセンサー式のコントローラーが付属しており明るさと色温度を調整可能。USB給電対応。' },

  { name: 'Elgato Key Light（配信・Web会議用ライト）',
    category: 'ライト', manufacturer: 'Elgato', model_number: 'KL10BAP',
    tags: 'ライト,Elgato,エルガト,Key Light,配信,Web会議,LEDパネル,スタンド,Wi-Fi,アプリ制御,高演色',
    description: 'Elgato製のプロ向けスタジオライト。ホワイトの大型LEDパネルが細いアームスタンドに取り付けられた構造。パネル表面には均一な光を拡散させるためのディフューザーが張られており、Wi-Fi接続でスマートフォンアプリやストリームデッキから調光・色温度変更が可能。' },

  // ━━━ スイッチングハブ ━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'TP-Link TL-SG108（8ポートギガビットハブ）',
    category: 'スイッチングハブ', manufacturer: 'TP-Link', model_number: 'TL-SG108',
    tags: 'スイッチングハブ,TP-Link,ティーピーリンク,TL-SG108,8ポート,ギガビット,Ethernet,無管理型,プラグアンドプレイ,省電力',
    description: 'TP-Link製の8ポートギガビットスイッチングハブ。ブラックの薄型長方形ボディで前面に8つのRJ45ポートとLEDインジケーターが並んでいる。背面に電源コネクタがあり、設定不要のプラグアンドプレイで動作する。デスク置き・壁掛けの両方に対応したシンプルな無管理型スイッチ。' },

  { name: 'Netgear GS308（8ポートギガビットハブ）',
    category: 'スイッチングハブ', manufacturer: 'Netgear', model_number: 'GS308',
    tags: 'スイッチングハブ,Netgear,ネットギア,GS308,8ポート,ギガビット,Ethernet,メタル筐体,省エネ,デスク,壁掛け',
    description: 'Netgear製の8ポートギガビットスイッチ。シルバーのメタル筐体で耐久性が高い。前面に8ポートのRJ45コネクタと緑LEDインジケーターが配置されており、背面に電源アダプター接続口と壁掛け用の穴がある。設定不要で使えるスマートスイッチの省電力モデル。' },

  // ━━━ NAS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'Synology DS223（2ベイNAS）',
    category: 'NAS', manufacturer: 'Synology', model_number: 'DS223',
    tags: 'NAS,Synology,シノロジー,DS223,2ベイ,ネットワークストレージ,RAID,バックアップ,メディアサーバー,DSM',
    description: 'Synology製の2ベイNASサーバー。ブラックの縦型コンパクトボディでHDDベイが前面ドア内に収納されている。前面に電源・HDD×2・LANのLEDインジケーターがあり、背面にGigabit Ethernet×2・USB 3.0×2・電源コネクタが配置されている。静音ファン内蔵で24時間稼働に対応。' },

  // ━━━ Wi-Fiルーター ━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'TP-Link Deco XE75（Wi-Fi 6Eメッシュルーター）',
    category: 'ルーター', manufacturer: 'TP-Link', model_number: 'Deco XE75',
    tags: 'ルーター,TP-Link,ティーピーリンク,Deco,Wi-Fi 6E,メッシュ,トライバンド,2.5G,広範囲,Alexa対応',
    description: 'TP-Link製のWi-Fi 6Eメッシュルーター。ホワイトの円柱型ボディで上部にTPリンクのロゴが入ったデザイン。底面に2.5GbE LANポート×2と電源コネクタが配置されており、複数台でメッシュネットワークを構築できる。スマートフォンのDecoアプリで一元管理が可能。' },

  // ━━━ タブレット ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'iPad Air（M2チップ・11インチ）',
    category: 'タブレット', manufacturer: 'Apple', model_number: 'MUWC3J/A',
    tags: 'タブレット,Apple,アップル,iPad Air,M2,11インチ,USB-C,Wi-Fi,Liquid Retina,Apple Pencil対応,マジックキーボード対応',
    description: 'Apple製のiPad Air。スターライトカラーのアルミニウム筐体でフラットエッジデザインが特徴的。フロントに11インチLiquid Retinaディスプレイ、サイドにTouch IDを内蔵した電源ボタンがあり、上部にスマートコネクタと磁気式Apple Pencil充電スポットが配置されている。' },

  { name: 'Lenovo Tab M10 Plus（Androidタブレット）',
    category: 'タブレット', manufacturer: 'Lenovo', model_number: 'ZABF0339JP',
    tags: 'タブレット,Lenovo,レノボ,Tab M10 Plus,Android,10.6インチ,USB-C,Wi-Fi,クアッドスピーカー,Dolby Atmos,コスパ',
    description: 'Lenovo製のAndroidタブレット。グレーのアルミニウム背面パネルとブラックの前面ディスプレイのデザイン。10.6インチの2K液晶を搭載し上下にステレオスピーカーが内蔵されている。右側面に電源ボタンと音量ボタン、下部にUSB-Cポートとイヤホン端子が配置されている。' },

  // ━━━ バーコードリーダー ━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'Zebra DS2208（ハンドヘルドバーコードリーダー）',
    category: 'バーコードリーダー', manufacturer: 'Zebra', model_number: 'DS2208',
    tags: 'バーコードリーダー,Zebra,ゼブラ,DS2208,1D,2D,QR,USB,有線,スキャナー,物流,在庫管理,耐久性',
    description: 'Zebra製のハンドヘルドバーコードスキャナー。ブラックのピストルグリップ型デザインで、先端に大型スキャンウィンドウが付いている。トリガーボタンでスキャン実行し、USB-CDCケーブルで接続する有線タイプ。QRコード・DataMatrix・PDF417等の2Dコードと全ての1Dコードに対応。' },

  { name: 'Honeywell Xenon 1950g（ワイヤレスバーコードリーダー）',
    category: 'バーコードリーダー', manufacturer: 'Honeywell', model_number: '1950GSR-2',
    tags: 'バーコードリーダー,Honeywell,ハネウェル,Xenon,1950g,ワイヤレス,Bluetooth,2D,QR,充電台付き,工場,倉庫',
    description: 'Honeywell製のワイヤレスバーコードスキャナー。グレーのピストルグリップ型筐体で上部に読取口のスキャンウィンドウがあり、グリップ部分にBluetooth LEDインジケーターが付いている。付属のUSB充電台に置くだけで充電が完了する設計で、最大50m離れた場所からのワイヤレス通信に対応。' },

  // ━━━ スマートホームデバイス ━━━━━━━━━━━━━━━━━━━━━
  { name: 'Nature Remo 3（スマートリモコン）',
    category: 'スマートホーム', manufacturer: 'Nature', model_number: 'NRM-1',
    tags: 'スマートホーム,Nature,ネイチャー,Remo 3,スマートリモコン,赤外線,Wi-Fi,Alexa,Google Home,家電制御,温度センサー',
    description: 'Nature製のスマートリモコン。ホワイトの正方形薄型デザインで壁掛けまたは卓上設置が可能。赤外線LEDが本体四方に内蔵されており360度の赤外線送信に対応。USB Micro-B給電でWi-Fi経由にてスマートフォンから家電を操作できる。本体に温度・湿度・照度センサーを内蔵。' },

  { name: 'SwitchBot Hub Mini（スマートハブ）',
    category: 'スマートホーム', manufacturer: 'SwitchBot', model_number: 'W0202200',
    tags: 'スマートホーム,SwitchBot,スイッチボット,Hub Mini,スマートリモコン,赤外線,Wi-Fi,Matter対応,Alexa,コンパクト',
    description: 'SwitchBot製のコンパクトスマートリモコン。ブラックの小型正方形ボディでmicro-USB給電。本体前面に赤外線送受信部と動作ランプ、背面に電源端子があり、SwitchBotアプリで家電のリモコン登録・自動化設定が可能。Matter対応でApple HomePodとも連携できる。' },

  // ━━━ ケーブル管理 ━━━━━━━━━━━━━━━━━━━━━━━━━━
  { name: 'Elecom ケーブルトレー LD-GACTR（デスク固定型）',
    category: 'ケーブル管理', manufacturer: 'Elecom', model_number: 'LD-GACTR1BK',
    tags: 'ケーブル管理,Elecom,エレコム,ケーブルトレー,デスク固定,電源タップ収納,メッシュ,ブラック,配線整理,クランプ',
    description: 'エレコム製のデスク固定型ケーブル管理トレー。ブラックのスチールメッシュ素材でデスク裏面にクランプで固定する設計。電源タップや余分なケーブルを収納でき底面に4箇所のマジックテープが付属。約45cm×15cmの収納スペースがあり、コの字型のアームでデスクエッジに取り付ける。' },

  { name: 'HellermannTyton 結束バンドセット（各種サイズ）',
    category: 'ケーブル管理', manufacturer: 'HellermannTyton', model_number: 'HT-SET01',
    tags: 'ケーブル管理,HellermannTyton,ヘラマンタイトン,結束バンド,インシュロック,各種サイズ,ホワイト,ブラック,耐候性,セット',
    description: 'HellermannTyton製の結束バンドアソートセット。ホワイトとブラックの2色で100mm・150mm・200mm・300mmの4サイズが各50本ずつ入った200本セット。UL認定品でナイロン66素材の高耐久タイプ。プラスチックケースに仕切り付きで整理しやすい。' },

];

async function main() {
  console.log('=== 架空アイテム シードスクリプト ===');
  console.log(`登録対象: ${ITEMS.length} 件\n`);

  let registered = 0;
  let failed = 0;

  for (const item of ITEMS) {
    process.stdout.write(`▶ ${item.name} ... `);
    try {
      const embedInput = buildEmbedText(item);
      const embedding = await embedText(embedInput);
      const meta = randomMeta(item.category, item.manufacturer, item.model_number);
      const id = uuidv4();
      await addDocument({
        id,
        embedding,
        metadata: {
          name: item.name,
          ...meta,
          tags: item.tags,
          description: item.description,
          image_path: '',
        },
      });
      console.log(`✅  ${meta.asset_id} | ${meta.location} | 在庫${meta.stock_quantity}${meta.unit} | ¥${meta.cost.toLocaleString()}`);
      registered++;
    } catch (e) {
      console.log(`✗ (${e.message})`);
      failed++;
    }
  }

  console.log('\n' + '─'.repeat(50));
  console.log(`完了: 登録 ${registered} 件 / 失敗 ${failed} 件`);
}

main().catch(err => {
  console.error('❌ 致命的エラー:', err.message);
  process.exit(1);
});
