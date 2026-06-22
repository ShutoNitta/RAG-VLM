import { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'

export default function InfoPage() {
  const [md, setMd] = useState('')

  useEffect(() => {
    fetch('/info.md').then(r => r.text()).then(setMd)
  }, [])

  function download() {
    const a = document.createElement('a')
    a.href = '/info.md'
    a.download = 'rag-knowledge-info.md'
    a.click()
  }

  return (
    <div style={{ padding: '28px 32px', maxWidth: 960 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <button onClick={download} style={{
          background: '#1e2a1e', border: '1px solid #4ade80', borderRadius: 6,
          color: '#4ade80', fontSize: '0.82rem', fontWeight: 600,
          padding: '6px 16px', cursor: 'pointer', fontFamily: 'inherit',
        }}>
          ↓ .md をダウンロード
        </button>
      </div>
      <div className="md-body">
        <ReactMarkdown>{md}</ReactMarkdown>
      </div>
    </div>
  )
}
