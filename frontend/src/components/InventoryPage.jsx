import { useState, useEffect, useCallback } from 'react'

// ─── 小コンポーネント ─────────────────────────────────────────

function StockLevel({ qty, min }) {
  const low = min > 0 && qty <= min
  const warn = min > 0 && qty <= min * 1.5 && !low
  const color = low ? '#ef4444' : warn ? '#f59e0b' : '#22c55e'
  const bg = low ? '#3d1010' : warn ? '#2d1f00' : '#0a2d10'
  return (
    <span style={{ fontSize: '0.78rem', fontWeight: 700, padding: '2px 9px', borderRadius: 999, background: bg, color }}>
      {qty}{low ? ' ⚠' : ''}
    </span>
  )
}

function ActionModal({ item, mode, onClose, onDone }) {
  const [amount, setAmount] = useState(1)
  const [operator, setOperator] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const isUse = mode === 'use'
  const label = isUse ? '使用' : '補充'
  const endpoint = `/api/items/${item.id}/${mode}`

  async function submit() {
    if (!operator.trim()) { setError('担当者名を入力してください'); return }
    setError('')
    setLoading(true)
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, operator, note }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      onDone(item.id, data.stock_quantity)
      onClose()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const FIELD = {
    padding: '7px 10px', border: '1px solid #444', borderRadius: 6,
    fontSize: '0.85rem', fontFamily: 'inherit', background: '#2a2a2a',
    color: '#f0f0f0', width: '100%', boxSizing: 'border-box',
  }

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#222', border: '1px solid #3a3a3a', borderRadius: 12, padding: 24, width: '100%', maxWidth: 380 }}>
        <h3 style={{ margin: '0 0 16px', color: isUse ? '#f87171' : '#34d399', fontSize: '1rem' }}>
          {label}：{item.name}
        </h3>
        <div style={{ fontSize: '0.8rem', color: '#888', marginBottom: 16 }}>
          現在の在庫: <strong style={{ color: '#f0f0f0' }}>{item.stock_quantity}{item.unit}</strong>
          {isUse && item.stock_quantity === 0 && (
            <span style={{ color: '#ef4444', marginLeft: 8 }}>在庫なし</span>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <label style={{ fontSize: '0.78rem', color: '#999', marginBottom: 4, display: 'block' }}>{label}数量 ({item.unit})</label>
            <input style={FIELD} type="number" min="1" value={amount} onChange={e => setAmount(Math.max(1, parseInt(e.target.value) || 1))} />
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', color: '#999', marginBottom: 4, display: 'block' }}>担当者 <span style={{ color: '#e57373' }}>*</span></label>
            <input style={FIELD} value={operator} onChange={e => setOperator(e.target.value)} placeholder="例: 山田太郎" autoFocus />
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', color: '#999', marginBottom: 4, display: 'block' }}>メモ（任意）</label>
            <input style={FIELD} value={note} onChange={e => setNote(e.target.value)} placeholder={isUse ? '例: 第3ラインで使用' : '例: 定期補充'} />
          </div>
        </div>

        {error && <div style={{ color: '#f87171', fontSize: '0.8rem', marginTop: 8 }}>⚠ {error}</div>}

        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <button onClick={onClose} style={{ flex: 1, padding: '8px', background: '#333', border: '1px solid #444', borderRadius: 6, color: '#aaa', cursor: 'pointer', fontFamily: 'inherit' }}>
            キャンセル
          </button>
          <button
            onClick={submit}
            disabled={loading || (isUse && item.stock_quantity === 0)}
            style={{
              flex: 1, padding: '8px', border: 'none', borderRadius: 6, cursor: 'pointer',
              fontFamily: 'inherit', fontWeight: 700, fontSize: '0.9rem',
              background: isUse ? '#7f1d1d' : '#14532d',
              color: isUse ? '#fca5a5' : '#86efac',
              opacity: (loading || (isUse && item.stock_quantity === 0)) ? 0.5 : 1,
            }}
          >
            {loading ? '処理中...' : `${label}する`}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── 詳細モーダル ─────────────────────────────────────────────

function ItemDetailModal({ item, onClose }) {
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const low = item.min_stock > 0 && item.stock_quantity <= item.min_stock

  const Row = ({ label, value }) => value != null && value !== '' ? (
    <div style={{ display: 'flex', gap: 10, fontSize: '0.82rem', lineHeight: 1.7 }}>
      <span style={{ color: '#666', flexShrink: 0, width: 88 }}>{label}</span>
      <span style={{ color: '#ccc' }}>{value}</span>
    </div>
  ) : null

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.78)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#1e1e1e', border: '1px solid #3a3a3a', borderRadius: 12, padding: 24, width: '100%', maxWidth: 500, maxHeight: '85vh', overflowY: 'auto', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 14, right: 14, background: '#2a2a2a', border: '1px solid #444', borderRadius: 6, color: '#aaa', fontSize: '0.82rem', cursor: 'pointer', padding: '2px 10px', fontFamily: 'inherit' }}>✕</button>

        {/* 画像 + 名前 */}
        <div style={{ display: 'flex', gap: 14, marginBottom: 18, paddingRight: 40 }}>
          {item.image_path && (
            <img src={`/images/${item.image_path}`} alt={item.name}
              style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8, flexShrink: 0, border: '1px solid #3a3a3a' }} />
          )}
          <div>
            <div style={{ fontWeight: 700, fontSize: '1rem', color: '#f0f0f0', marginBottom: 4 }}>{item.name}</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {item.category && <span style={{ fontSize: '0.72rem', background: '#2a2a2a', border: '1px solid #3a3a3a', color: '#aaa', padding: '1px 7px', borderRadius: 4 }}>{item.category}</span>}
              {item.asset_id && <span style={{ fontSize: '0.72rem', color: '#666', fontFamily: 'monospace' }}>#{item.asset_id}</span>}
            </div>
          </div>
        </div>

        {/* 在庫状態 */}
        <div style={{ background: low ? '#2d1010' : '#0a2014', border: `1px solid ${low ? '#7f1d1d' : '#14532d'}`, borderRadius: 8, padding: '10px 14px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.82rem', color: '#aaa' }}>現在の在庫</span>
          <span style={{ fontWeight: 700, fontSize: '1.1rem', color: low ? '#f87171' : '#4ade80' }}>
            {item.stock_quantity} {item.unit}
            {low && <span style={{ fontSize: '0.75rem', marginLeft: 6 }}>⚠ 発注点以下（最低: {item.min_stock}{item.unit}）</span>}
          </span>
        </div>

        {/* メタデータ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div style={{ fontSize: '0.68rem', color: '#444', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>メタデータ</div>
          <Row label="メーカー" value={item.manufacturer} />
          <Row label="型番" value={item.model_number} />
          <Row label="保管場所" value={item.location} />
          <Row label="最低在庫数" value={item.min_stock ? `${item.min_stock} ${item.unit}` : null} />
          <Row label="単価" value={item.cost > 0 ? `¥${Number(item.cost).toLocaleString()}` : null} />
          <Row label="タグ" value={item.tags} />
          <Row label="登録者" value={item.registered_by} />
          <Row label="登録日時" value={item.registered_at ? new Date(item.registered_at).toLocaleString('ja-JP') : null} />
        </div>

        {/* 説明文 */}
        {item.description && (
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: '0.68rem', color: '#444', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>VLM生成の説明</div>
            <div style={{ fontSize: '0.78rem', color: '#777', whiteSpace: 'pre-wrap', lineHeight: 1.6, background: '#111', borderRadius: 6, padding: 10 }}>{item.description}</div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── メインページ ────────────────────────────────────────────

export default function InventoryPage({ onLowStockCount }) {
  const [items, setItems] = useState([])
  const [log, setLog] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all') // all | low | category
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null) // { item, mode }
  const [detailItem, setDetailItem] = useState(null)
  const [activeTab, setActiveTab] = useState('items') // items | log

  const fetchItems = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/items')
      const data = await res.json()
      const fetched = data.items || []
      setItems(fetched)
      const low = fetched.filter(i => i.min_stock > 0 && i.stock_quantity <= i.min_stock).length
      onLowStockCount?.(low)
    } finally {
      setLoading(false)
    }
  }, [onLowStockCount])

  const fetchLog = useCallback(async () => {
    const res = await fetch('/api/items/log?limit=100')
    const data = await res.json()
    setLog(data.log || [])
  }, [])

  useEffect(() => { fetchItems() }, [fetchItems])
  useEffect(() => { if (activeTab === 'log') fetchLog() }, [activeTab, fetchLog])

  function handleDone(id, newQty) {
    setItems(prev => {
      const next = prev.map(it => it.id === id ? { ...it, stock_quantity: newQty } : it)
      const low = next.filter(i => i.min_stock > 0 && i.stock_quantity <= i.min_stock).length
      onLowStockCount?.(low)
      return next
    })
    if (activeTab === 'log') fetchLog()
  }

  const categories = [...new Set(items.map(i => i.category).filter(Boolean))]

  const filtered = items.filter(item => {
    if (filter === 'low') return item.min_stock > 0 && item.stock_quantity <= item.min_stock
    if (filter !== 'all') return item.category === filter
    return true
  }).filter(item => {
    if (!search) return true
    const q = search.toLowerCase()
    return [item.name, item.asset_id, item.manufacturer, item.model_number, item.location].some(v => v?.toLowerCase().includes(q))
  })

  const lowCount = items.filter(i => i.min_stock > 0 && i.stock_quantity <= i.min_stock).length

  const TAB_BTN = (id, label) => (
    <button key={id} onClick={() => setActiveTab(id)} style={{
      padding: '6px 18px', borderRadius: 20, border: 'none', cursor: 'pointer',
      fontFamily: 'inherit', fontSize: '0.85rem', fontWeight: 600,
      background: activeTab === id ? '#e57373' : '#2a2a2a',
      color: activeTab === id ? '#fff' : '#888', transition: 'all 0.2s',
    }}>{label}</button>
  )

  return (
    <div style={{ maxWidth: 900, margin: '24px auto', padding: '0 16px' }}>
      {detailItem && <ItemDetailModal item={detailItem} onClose={() => setDetailItem(null)} />}
      {modal && (
        <ActionModal
          item={modal.item}
          mode={modal.mode}
          onClose={() => setModal(null)}
          onDone={handleDone}
        />
      )}

      {/* ヘッダー */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, color: '#e57373', fontSize: '1.3rem' }}>在庫管理</h2>
          {lowCount > 0 && (
            <div style={{ fontSize: '0.8rem', color: '#fca5a5', marginTop: 4 }}>
              ⚠ 発注点以下のアイテムが {lowCount} 件あります
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {TAB_BTN('items', `アイテム一覧（${items.length}）`)}
          {TAB_BTN('log', '操作履歴')}
          <button onClick={fetchItems} style={{ padding: '6px 14px', borderRadius: 20, border: '1px solid #444', cursor: 'pointer', background: '#2a2a2a', color: '#aaa', fontFamily: 'inherit', fontSize: '0.82rem' }}>
            ↻ 更新
          </button>
        </div>
      </div>

      {/* アイテム一覧タブ */}
      {activeTab === 'items' && (
        <>
          {/* フィルター・検索 */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="品名・資産番号・場所で検索..."
              style={{ flex: 1, minWidth: 180, padding: '6px 12px', border: '1px solid #444', borderRadius: 8, background: '#2a2a2a', color: '#f0f0f0', fontFamily: 'inherit', fontSize: '0.85rem' }}
            />
            {[
              { id: 'all', label: 'すべて' },
              { id: 'low', label: `⚠ 低在庫（${lowCount}）` },
              ...categories.map(c => ({ id: c, label: c })),
            ].map(f => (
              <button key={f.id} onClick={() => setFilter(f.id)} style={{
                padding: '6px 12px', borderRadius: 8, border: '1px solid',
                borderColor: filter === f.id ? '#e57373' : '#444',
                background: filter === f.id ? '#3d1010' : '#2a2a2a',
                color: filter === f.id ? '#fca5a5' : '#888',
                cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.82rem',
              }}>{f.label}</button>
            ))}
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', color: '#666', padding: 40 }}>読み込み中...</div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#666', padding: 40 }}>アイテムが見つかりません</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filtered.map(item => {
                const low = item.min_stock > 0 && item.stock_quantity <= item.min_stock
                return (
                  <div key={item.id} style={{
                    background: '#1e1e1e', border: `1px solid ${low ? '#7f1d1d' : '#2a2a2a'}`,
                    borderRadius: 10, padding: '12px 16px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      {item.image_path && (
                        <img src={`/images/${item.image_path}`} alt={item.name}
                          style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }} />
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                          <span style={{ fontWeight: 700, color: '#f0f0f0', fontSize: '0.92rem' }}>{item.name}</span>
                          {item.category && (
                            <span style={{ fontSize: '0.72rem', background: '#2a2a2a', border: '1px solid #3a3a3a', color: '#aaa', padding: '1px 6px', borderRadius: 4 }}>
                              {item.category}
                            </span>
                          )}
                          {item.asset_id && (
                            <span style={{ fontSize: '0.72rem', color: '#666', fontFamily: 'monospace' }}>#{item.asset_id}</span>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', fontSize: '0.78rem', color: '#777' }}>
                          {item.location && <span>📍 {item.location}</span>}
                          {item.manufacturer && <span>{item.manufacturer}</span>}
                          {item.model_number && <span style={{ fontFamily: 'monospace' }}>{item.model_number}</span>}
                          {item.cost > 0 && <span>¥{Number(item.cost).toLocaleString()}</span>}
                        </div>
                      </div>

                      {/* 在庫表示と操作ボタン */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                        <div style={{ textAlign: 'center' }}>
                          <StockLevel qty={item.stock_quantity} min={item.min_stock} />
                          <div style={{ fontSize: '0.68rem', color: '#555', marginTop: 2 }}>{item.unit}（発注点:{item.min_stock}）</div>
                        </div>
                        <button
                          onClick={() => setDetailItem(item)}
                          style={{
                            padding: '6px 10px', border: '1px solid #3a3a3a', borderRadius: 6, cursor: 'pointer',
                            background: '#2a2a2a', color: '#aaa', fontFamily: 'inherit', fontSize: '0.78rem',
                          }}>
                          詳細
                        </button>
                        <button
                          onClick={() => setModal({ item, mode: 'use' })}
                          disabled={item.stock_quantity === 0}
                          style={{
                            padding: '6px 12px', border: 'none', borderRadius: 6, cursor: item.stock_quantity === 0 ? 'not-allowed' : 'pointer',
                            background: '#7f1d1d', color: '#fca5a5', fontFamily: 'inherit', fontSize: '0.82rem', fontWeight: 700,
                            opacity: item.stock_quantity === 0 ? 0.4 : 1,
                          }}>
                          使用
                        </button>
                        <button
                          onClick={() => setModal({ item, mode: 'replenish' })}
                          style={{
                            padding: '6px 12px', border: 'none', borderRadius: 6, cursor: 'pointer',
                            background: '#14532d', color: '#86efac', fontFamily: 'inherit', fontSize: '0.82rem', fontWeight: 700,
                          }}>
                          補充
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* 操作履歴タブ */}
      {activeTab === 'log' && (
        <div>
          {log.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#666', padding: 40 }}>操作履歴がありません</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {log.map(entry => (
                <div key={entry.log_id} style={{ background: '#1e1e1e', border: '1px solid #2a2a2a', borderRadius: 8, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{
                    fontSize: '0.75rem', fontWeight: 700, padding: '2px 9px', borderRadius: 999, flexShrink: 0,
                    background: entry.action === 'use' ? '#3d1010' : '#0f2d1a',
                    color: entry.action === 'use' ? '#fca5a5' : '#6ee7b7',
                  }}>
                    {entry.action === 'use' ? '使用' : '補充'} {entry.amount}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.85rem', color: '#f0f0f0', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {entry.item_name}
                      {entry.asset_id && <span style={{ color: '#666', fontFamily: 'monospace', marginLeft: 8, fontSize: '0.75rem' }}>#{entry.asset_id}</span>}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#666', marginTop: 2 }}>
                      {entry.before} → {entry.after}　担当: {entry.operator || '不明'}
                      {entry.note && <span style={{ marginLeft: 8 }}>「{entry.note}」</span>}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#555', flexShrink: 0, textAlign: 'right' }}>
                    {new Date(entry.timestamp).toLocaleString('ja-JP')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
