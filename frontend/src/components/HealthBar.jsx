import { useState, useEffect } from 'react'

export default function HealthBar({ onRefresh }) {
  const [health, setHealth] = useState(null)

  useEffect(() => { check() }, [])

  async function check() {
    setHealth(null)
    try {
      const res = await fetch('/api/health')
      setHealth(await res.json())
    } catch {
      setHealth({ error: true })
    }
  }

  function handleRefresh() { check(); onRefresh?.() }

  const ollamaOk = health?.ollama?.status === 'ok'
  const dbOk = health?.db?.status === 'ok'

  return (
    <div style={{
      padding: '8px 0', display: 'flex', alignItems: 'center', gap: 16, fontSize: '0.82rem', color: '#aaa', flex: 1,
    }}>
      <span>システム状態:</span>
      <Badge ok={ollamaOk} loading={!health} label={
        !health ? 'Ollama: 確認中...'
        : ollamaOk ? `Ollama: OK (${health.ollama.models?.length ?? 0} モデル)`
        : 'Ollama: 接続不可'
      } />
      <Badge ok={dbOk} loading={!health} label={
        !health ? 'LanceDB: 確認中...'
        : dbOk ? 'LanceDB: OK'
        : 'LanceDB: エラー'
      } />
      {health?.db?.status === 'ok' && (
        <span style={{ color: '#777' }}>登録件数: {health.db.document_count} 件</span>
      )}
      <button onClick={handleRefresh} style={{
        marginLeft: 'auto', padding: '3px 12px', fontSize: '0.78rem',
        background: '#2a2a2a', color: '#e57373', border: '1px solid #3a3a3a',
        borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit',
      }}>再確認</button>
    </div>
  )
}

function Badge({ ok, loading, label }) {
  const bg = loading ? '#2a2200' : ok ? '#1a2d1a' : '#2d1010'
  const color = loading ? '#ca8a04' : ok ? '#4ade80' : '#fca5a5'
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 999,
      fontSize: '0.78rem', fontWeight: 600, background: bg, color,
    }}>{label}</span>
  )
}
