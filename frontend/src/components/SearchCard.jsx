import { useState } from 'react'
import DropZone from './DropZone'

export default function SearchCard({ onResults }) {
  const [file, setFile] = useState(null)
  const [keywords, setKeywords] = useState('')
  const [topK, setTopK] = useState(3)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit() {
    if (!file) { setError('画像を選択してください。'); return }
    setError('')
    setLoading(true)
    const t0 = Date.now()
    try {
      const fd = new FormData()
      fd.append('image', file)
      fd.append('top_k', topK)
      if (keywords.trim()) fd.append('keywords', keywords.trim())
      const res = await fetch('/api/search', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      onResults({ ...data, elapsed: ((Date.now() - t0) / 1000).toFixed(1) })
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card">
      <h2>類似画像を検索</h2>
      <DropZone onFile={setFile} />
      <div className="form-row">
        <label>キーワード（任意）</label>
        <input
          type="text"
          value={keywords}
          onChange={e => setKeywords(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && submit()}
          placeholder="例: アンカー 充電器、マウス ロジクール"
        />
      </div>
      <div className="form-row">
        <label>取得件数 (top_k)</label>
        <input type="number" value={topK} min={1} max={10} onChange={e => setTopK(e.target.value)} />
      </div>
      <button className="btn" onClick={submit} disabled={loading}>
        {loading ? '検索中...' : '類似商品を検索する'}
      </button>
      {loading && <div className="spinner"><div className="spinner-ring" /></div>}
      {error && <div className="error-msg">⚠ {error}</div>}
    </div>
  )
}
