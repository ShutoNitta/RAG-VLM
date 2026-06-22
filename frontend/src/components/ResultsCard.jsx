import { useState } from 'react'

function scoreBadge(score) {
  const pct = score * 100
  if (pct >= 75) return { bg: '#1a3d10', color: '#4ade80', label: `類似度 ${pct.toFixed(1)}%` }
  if (pct >= 60) return { bg: '#2d2200', color: '#fbbf24', label: `類似度 ${pct.toFixed(1)}% 低` }
  return { bg: '#2d1010', color: '#f87171', label: `類似度 ${pct.toFixed(1)}% 低信頼` }
}

function StockBadge({ stock_quantity, min_stock, unit }) {
  const low = min_stock > 0 && stock_quantity <= min_stock
  return (
    <span style={{
      fontSize: '0.75rem', fontWeight: 700, padding: '1px 8px', borderRadius: 999,
      background: low ? '#3d1010' : '#0f2d1a',
      color: low ? '#fca5a5' : '#6ee7b7',
    }}>
      在庫 {stock_quantity}{unit}{low ? ' ⚠低在庫' : ''}
    </span>
  )
}

function MetaRow({ label, value }) {
  if (!value && value !== 0) return null
  return (
    <div style={{ display: 'flex', gap: 8, fontSize: '0.8rem', lineHeight: 1.6 }}>
      <span style={{ color: '#666', flexShrink: 0, width: 80 }}>{label}</span>
      <span style={{ color: '#ccc' }}>{value}</span>
    </div>
  )
}

export default function ResultsCard({ results, onInjectToChat }) {
  const { query_description, matches = [], summary, elapsed } = results
  const [open, setOpen] = useState(null)
  const [summaryOpen, setSummaryOpen] = useState(false)

  function toggle(i) { setOpen(prev => prev === i ? null : i) }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, paddingBottom: 12, borderBottom: '2px solid #3d3d3d' }}>
        <h2 style={{ margin: 0, border: 'none', padding: 0, color: '#e57373' }}>検索結果</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {elapsed && <span style={{ fontSize: '0.78rem', color: '#888' }}>⏱ {elapsed}s</span>}
          {matches.length > 0 && onInjectToChat && (
            <button
              onClick={() => onInjectToChat(matches)}
              style={{
                background: '#7f1d1d', border: '1px solid #991b1b', borderRadius: 6,
                color: '#fca5a5', fontSize: '0.78rem', fontWeight: 600,
                padding: '4px 14px', cursor: 'pointer', fontFamily: 'inherit',
                transition: 'background 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#991b1b'}
              onMouseLeave={e => e.currentTarget.style.background = '#7f1d1d'}
            >
              会話で深掘り →
            </button>
          )}
        </div>
      </div>

      {query_description && (
        <div style={{ marginBottom: 16 }}>
          <div className="section-label">クエリ画像の説明（VLM生成）</div>
          <div className="query-desc">{query_description}</div>
        </div>
      )}

      {matches.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div className="section-label">類似アイテム</div>
          <div className="match-list">
            {matches.map((m, i) => (
              <div key={m.id ?? i} className="match-item" style={{ cursor: 'pointer' }} onClick={() => toggle(i)}>

                {/* ヘッダー行 */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                      <span className="match-name">{i + 1}. {m.name || '（名前なし）'}</span>
                      {m.category && (
                        <span style={{ fontSize: '0.72rem', background: '#2a2a2a', border: '1px solid #3a3a3a', color: '#aaa', padding: '1px 7px', borderRadius: 4 }}>
                          {m.category}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      {m.asset_id && (
                        <span style={{ fontSize: '0.75rem', color: '#888', fontFamily: 'monospace' }}>#{m.asset_id}</span>
                      )}
                      {m.location && (
                        <span style={{ fontSize: '0.75rem', color: '#777' }}>📍 {m.location}</span>
                      )}
                      <StockBadge stock_quantity={m.stock_quantity} min_stock={m.min_stock} unit={m.unit} />
                    </div>
                    {m.tags && <div className="match-tags" style={{ marginTop: 4 }}>🏷 {m.tags}</div>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    {m.rerankScore !== undefined && (
                      <span title="メタデータ一致スコア（固有語ほど高ウェイト）" style={{ fontSize: '0.72rem', padding: '2px 7px', borderRadius: 999, background: '#1a2030', color: '#60a5fa', border: '1px solid #2a3a50', fontFamily: 'monospace' }}>
                        M {m.rerankScore.toFixed(2)}
                      </span>
                    )}
                    {(() => { const b = scoreBadge(m.score); return <span style={{ fontSize: '0.78rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: b.bg, color: b.color }}>{b.label}</span> })()}
                    <span style={{ color: '#555', fontSize: '0.85rem' }}>{open === i ? '▲' : '▼'}</span>
                  </div>
                </div>

                {/* 展開パネル */}
                {open === i && (
                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #3a3a3a' }} onClick={e => e.stopPropagation()}>
                    {m.image_path && (
                      <img
                        src={`/images/${m.image_path}`}
                        alt={m.name}
                        style={{ width: '100%', maxHeight: 260, objectFit: 'contain', borderRadius: 8, marginBottom: 12, background: '#1a1a1a' }}
                      />
                    )}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 10 }}>
                      <MetaRow label="メーカー" value={m.manufacturer} />
                      <MetaRow label="型番" value={m.model_number} />
                      <MetaRow label="保管場所" value={m.location} />
                      <MetaRow label="在庫数" value={m.stock_quantity !== undefined ? `${m.stock_quantity} ${m.unit}（発注点: ${m.min_stock} ${m.unit}）` : null} />
                      <MetaRow label="単価" value={m.cost ? `¥${Number(m.cost).toLocaleString()}` : null} />
                      <MetaRow label="資産番号" value={m.asset_id} />
                      <MetaRow label="登録者" value={m.registered_by} />
                      <MetaRow label="登録日時" value={m.registered_at ? new Date(m.registered_at).toLocaleString('ja-JP') : null} />
                    </div>
                    {m.description && <div className="match-desc">{m.description}</div>}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {summary && (
        <div>
          <div
            className="section-label"
            style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', userSelect: 'none' }}
            onClick={() => setSummaryOpen(p => !p)}
          >
            <span>LLMによる総合解説</span>
            <span style={{ color: '#555' }}>{summaryOpen ? '▲' : '▼'}</span>
          </div>
          {summaryOpen && <div className="summary-box" style={{ marginTop: 6 }}>{summary}</div>}
        </div>
      )}
    </div>
  )
}
