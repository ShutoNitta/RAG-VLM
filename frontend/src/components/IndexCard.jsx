import { useState, useEffect } from 'react'
import DropZone from './DropZone'

const STEPS = [
  { label: 'VLM が画像を解析中...', sub: '色・形状・素材・特徴を日本語で記述しています', seconds: '約 5〜20 秒' },
  { label: 'テキストを Embedding 中...', sub: '説明文をベクトルに変換しています', seconds: '約 2〜5 秒' },
  { label: 'データベースに保存中...', sub: 'LanceDB にベクトルとメタデータを登録しています', seconds: '約 1 秒' },
]

function LoadingOverlay() {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const t1 = setTimeout(() => setStep(1), 10000)
    const t2 = setTimeout(() => setStep(2), 14000)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(10, 10, 10, 0.92)',
      backdropFilter: 'blur(6px)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      gap: 0,
    }}>
      {/* スピナー */}
      <div style={{
        width: 64, height: 64, borderRadius: '50%',
        border: '4px solid #2a2a2a', borderTopColor: '#e57373',
        animation: 'spin 0.9s linear infinite',
      }} />

      {/* メッセージ */}
      <div style={{ marginTop: 32, textAlign: 'center', padding: '0 24px' }}>
        <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#f0f0f0' }}>
          {STEPS[step].label}
        </div>
        <div style={{ fontSize: '0.85rem', color: '#666', marginTop: 8 }}>
          {STEPS[step].sub}
        </div>
        <div style={{ fontSize: '0.78rem', color: '#444', marginTop: 4 }}>
          {STEPS[step].seconds}
        </div>
      </div>

      {/* ステップインジケーター */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginTop: 48 }}>
        {STEPS.map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 700, fontSize: '0.9rem',
                background: i < step ? '#7f1d1d' : i === step ? '#b91c1c' : '#1e1e1e',
                color: i <= step ? '#fff' : '#444',
                border: i === step ? '2px solid #e57373' : '2px solid transparent',
                boxShadow: i === step ? '0 0 12px rgba(229,115,115,0.4)' : 'none',
                transition: 'all 0.4s',
              }}>
                {i < step ? '✓' : i + 1}
              </div>
              <div style={{ fontSize: '0.7rem', color: i <= step ? '#aaa' : '#444', whiteSpace: 'nowrap' }}>
                {['VLM描写', 'Embedding', '保存'][i]}
              </div>
            </div>
            {i < STEPS.length - 1 && (
              <div style={{
                width: 60, height: 2, marginBottom: 22, marginLeft: 4, marginRight: 4,
                background: i < step ? '#7f1d1d' : '#1e1e1e',
                transition: 'background 0.4s',
              }} />
            )}
          </div>
        ))}
      </div>

      <div style={{ marginTop: 40, fontSize: '0.78rem', color: '#3a3a3a' }}>
        しばらくお待ちください
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}

const CATEGORIES = ['工具', '治具', '測定器', '安全用具', '消耗品', 'その他']
const UNITS = ['個', '本', 'セット', '台', '枚', '式', 'その他']

const FIELD = {
  padding: '7px 10px', border: '1px solid #444', borderRadius: 6,
  fontSize: '0.85rem', fontFamily: 'inherit', background: '#2a2a2a',
  color: '#f0f0f0', width: '100%', boxSizing: 'border-box',
}
const LABEL = { fontSize: '0.78rem', color: '#999', marginBottom: 4, display: 'block' }
const ROW2 = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }

export default function IndexCard({ onIndexed }) {
  const [file, setFile] = useState(null)
  const [form, setForm] = useState({
    name: '', asset_id: '', category: '', manufacturer: '',
    model_number: '', location: '', stock_quantity: '', min_stock: '',
    unit: '個', cost: '', registered_by: '', tags: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [elapsed, setElapsed] = useState(null)

  function set(key) { return e => setForm(f => ({ ...f, [key]: e.target.value })) }

  async function submit() {
    if (!file) { setError('画像を選択してください。'); return }
    if (!form.name.trim()) { setError('品名は必須です。'); return }
    setError(''); setResult(null); setElapsed(null); setLoading(true)
    const t0 = Date.now()
    try {
      const fd = new FormData()
      fd.append('image', file)
      Object.entries(form).forEach(([k, v]) => fd.append(k, v))
      const res = await fetch('/api/index', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      setElapsed(((Date.now() - t0) / 1000).toFixed(1))
      setResult(data)
      onIndexed?.()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
    {loading && <LoadingOverlay />}
    <div className="card">
      <h2>アイテム登録</h2>
      <DropZone onFile={setFile} />

      <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>

        {/* 基本情報 */}
        <div style={{ fontSize: '0.72rem', color: '#666', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 }}>基本情報</div>
        <div>
          <label style={LABEL}>品名 <span style={{ color: '#e57373' }}>*</span></label>
          <input style={FIELD} value={form.name} onChange={set('name')} placeholder="例: トルクドライバー No.3" />
        </div>
        <div style={ROW2}>
          <div>
            <label style={LABEL}>資産番号 / 管理番号</label>
            <input style={FIELD} value={form.asset_id} onChange={set('asset_id')} placeholder="例: TL-00123（バーコードスキャン可）" />
          </div>
          <div>
            <label style={LABEL}>カテゴリ</label>
            <select style={FIELD} value={form.category} onChange={set('category')}>
              <option value="">-- 選択 --</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div style={ROW2}>
          <div>
            <label style={LABEL}>メーカー</label>
            <input style={FIELD} value={form.manufacturer} onChange={set('manufacturer')} placeholder="例: Vessel" />
          </div>
          <div>
            <label style={LABEL}>型番</label>
            <input style={FIELD} value={form.model_number} onChange={set('model_number')} placeholder="例: TD-5500" />
          </div>
        </div>

        {/* 保管・在庫 */}
        <div style={{ fontSize: '0.72rem', color: '#666', textTransform: 'uppercase', letterSpacing: 1, marginTop: 6, marginBottom: 2 }}>保管・在庫</div>
        <div>
          <label style={LABEL}>保管場所</label>
          <input style={FIELD} value={form.location} onChange={set('location')} placeholder="例: A棚-3段目" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <div>
            <label style={LABEL}>在庫数</label>
            <input style={FIELD} type="number" min="0" value={form.stock_quantity} onChange={set('stock_quantity')} placeholder="0" />
          </div>
          <div>
            <label style={LABEL}>最低在庫数</label>
            <input style={FIELD} type="number" min="0" value={form.min_stock} onChange={set('min_stock')} placeholder="0" />
          </div>
          <div>
            <label style={LABEL}>単位</label>
            <select style={FIELD} value={form.unit} onChange={set('unit')}>
              {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
        </div>

        {/* コスト・登録情報 */}
        <div style={{ fontSize: '0.72rem', color: '#666', textTransform: 'uppercase', letterSpacing: 1, marginTop: 6, marginBottom: 2 }}>コスト・登録情報</div>
        <div style={ROW2}>
          <div>
            <label style={LABEL}>単価（円）</label>
            <input style={FIELD} type="number" min="0" value={form.cost} onChange={set('cost')} placeholder="例: 14800" />
          </div>
          <div>
            <label style={LABEL}>登録者</label>
            <input style={FIELD} value={form.registered_by} onChange={set('registered_by')} placeholder="例: 山田太郎" />
          </div>
        </div>

        {/* タグ */}
        <div style={{ fontSize: '0.72rem', color: '#666', textTransform: 'uppercase', letterSpacing: 1, marginTop: 6, marginBottom: 2 }}>補足</div>
        <div>
          <label style={LABEL}>タグ（カンマ区切り）</label>
          <input style={FIELD} value={form.tags} onChange={set('tags')} placeholder="例: 締結,M3,トルク管理" />
        </div>
      </div>

      <button className="btn" onClick={submit} disabled={loading} style={{ marginTop: 16 }}>
        DBに登録する
      </button>
      {error && <div className="error-msg">⚠ {error}</div>}
      {result && (
        <div className="success-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>✓ 登録完了</strong>
            {elapsed && <span style={{ fontSize: '0.78rem', color: '#888' }}>⏱ {elapsed}s</span>}
          </div>
          <div style={{ marginTop: 8, fontSize: '0.8rem', color: '#aaa' }}>
            ID: <code>{result.id}</code>
          </div>
          <div style={{ marginTop: 8, fontSize: '0.78rem', color: '#777' }}>
            <strong style={{ color: '#aaa' }}>VLM生成の説明:</strong>
            <pre style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{result.description}</pre>
          </div>
        </div>
      )}
    </div>
    </>
  )
}
