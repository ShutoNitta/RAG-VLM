import { useState, useRef, useEffect, forwardRef, useImperativeHandle } from 'react'

const INIT_MSG = { role: 'assistant', content: '商品について何でも聞いてください。テキストで検索することもできます。例:「赤いスニーカーを探して」' }


function MatchModal({ match, onClose }) {
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 1000, padding: 24,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#222', border: '1px solid #3a3a3a', borderRadius: 12,
          padding: 24, maxWidth: 520, width: '100%', maxHeight: '80vh',
          overflowY: 'auto', position: 'relative',
        }}
      >
        <button
          onClick={onClose}
          style={{
            position: 'absolute', top: 12, right: 12,
            background: '#333', border: '1px solid #444', borderRadius: 6,
            color: '#aaa', fontSize: '0.85rem', cursor: 'pointer',
            padding: '2px 10px', fontFamily: 'inherit',
          }}
        >✕ 閉じる</button>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12, paddingRight: 60 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: '1rem', color: '#f0f0f0', marginBottom: 4 }}>{match.name || '（名前なし）'}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              {match.category && (
                <span style={{ fontSize: '0.72rem', background: '#2a2a2a', border: '1px solid #3a3a3a', color: '#aaa', padding: '1px 7px', borderRadius: 4 }}>
                  {match.category}
                </span>
              )}
              {match.asset_id && (
                <span style={{ fontSize: '0.75rem', color: '#888', fontFamily: 'monospace' }}>#{match.asset_id}</span>
              )}
            </div>
          </div>
          <span style={{ background: '#3d1010', color: '#fca5a5', padding: '2px 9px', borderRadius: 999, fontSize: '0.78rem', fontWeight: 700, flexShrink: 0, marginLeft: 8 }}>
            {(match.score * 100).toFixed(1)}%
          </span>
        </div>

        {match.image_path && (
          <img
            src={`/images/${match.image_path}`}
            alt={match.name}
            style={{ width: '100%', maxHeight: 280, objectFit: 'contain', borderRadius: 8, marginBottom: 16, background: '#1a1a1a' }}
          />
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginBottom: 12 }}>
          {match.manufacturer && <div style={{ fontSize: '0.8rem' }}><span style={{ color: '#666', marginRight: 8 }}>メーカー</span><span style={{ color: '#ccc' }}>{match.manufacturer}</span></div>}
          {match.model_number && <div style={{ fontSize: '0.8rem' }}><span style={{ color: '#666', marginRight: 8 }}>型番</span><span style={{ color: '#ccc' }}>{match.model_number}</span></div>}
          {match.location && <div style={{ fontSize: '0.8rem' }}><span style={{ color: '#666', marginRight: 8 }}>保管場所</span><span style={{ color: '#ccc' }}>📍 {match.location}</span></div>}
          {match.cost > 0 && <div style={{ fontSize: '0.8rem' }}><span style={{ color: '#666', marginRight: 8 }}>単価</span><span style={{ color: '#ccc' }}>¥{Number(match.cost).toLocaleString()}</span></div>}
          {match.stock_quantity !== undefined && (
            <div style={{ fontSize: '0.8rem' }}>
              <span style={{ color: '#666', marginRight: 8 }}>在庫</span>
              <span style={{
                fontWeight: 700,
                color: match.min_stock > 0 && match.stock_quantity <= match.min_stock ? '#fca5a5' : '#6ee7b7',
              }}>
                {match.stock_quantity}{match.unit}
                {match.min_stock > 0 && match.stock_quantity <= match.min_stock && ' ⚠低在庫'}
              </span>
              {match.min_stock > 0 && <span style={{ color: '#666', marginLeft: 6 }}>（発注点: {match.min_stock}{match.unit}）</span>}
            </div>
          )}
        </div>

        {(match.registered_by || match.registered_at) && (
          <div style={{ fontSize: '0.75rem', color: '#555', marginTop: 4 }}>
            登録: {match.registered_by}{match.registered_at ? ` ／ ${new Date(match.registered_at).toLocaleString('ja-JP')}` : ''}
          </div>
        )}
        {match.tags && (
          <div style={{ marginBottom: 12, fontSize: '0.82rem', color: '#999' }}>🏷 {match.tags}</div>
        )}

        {match.description && (
          <div style={{ fontSize: '0.82rem', color: '#bbb', lineHeight: 1.7, whiteSpace: 'pre-wrap', borderTop: '1px solid #333', paddingTop: 10 }}>
            {match.description}
          </div>
        )}
      </div>
    </div>
  )
}

const NOTES = [
  'メーカー名は登録時に英語・日本語どちらで入力されたかによって検索結果が変わる場合があります（例: "Logicool" と "ロジクール" は別語として扱われます）',
  'AI の回答は登録済みデータをもとにした推測を含みます。在庫数・保管場所は登録時点の情報であり、実際と異なる場合があります',
  '検索対象は登録済みアイテムのみです。未登録の商品は回答できません',
  '会話履歴は直近 5 件のみ LLM に渡されます。それより古い内容は参照されません',
  '会話が長くなると文脈が失われ、回答精度が下がる場合があります',
]

function ChatNote() {
  const [open, setOpen] = useState(false)
  const ref = useRef()
  useEffect(() => {
    if (!open) return
    function onClick(e) { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])
  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setOpen(o => !o)}
        title="会話の注意点"
        style={{
          background: open ? '#2a2a2a' : 'transparent',
          border: '1px solid #444', borderRadius: '50%',
          width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', color: '#888', fontSize: '0.72rem', fontWeight: 700,
          fontFamily: 'inherit', flexShrink: 0, lineHeight: 1,
          transition: 'background 0.15s, color 0.15s',
        }}
        onMouseEnter={e => { e.currentTarget.style.color = '#fbbf24'; e.currentTarget.style.borderColor = '#fbbf24' }}
        onMouseLeave={e => { e.currentTarget.style.color = '#888'; e.currentTarget.style.borderColor = '#444' }}
      >!</button>
      {open && (
        <div style={{
          position: 'absolute', top: 26, left: 0, zIndex: 200,
          background: '#1e1e1e', border: '1px solid #3a3a3a', borderRadius: 8,
          padding: '12px 14px', width: 320, boxShadow: '0 4px 20px rgba(0,0,0,0.6)',
        }}>
          <div style={{ fontSize: '0.72rem', color: '#fbbf24', fontWeight: 700, marginBottom: 8, letterSpacing: 0.5 }}>会話の注意点</div>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {NOTES.map((note, i) => (
              <li key={i} style={{ display: 'flex', gap: 8, fontSize: '0.78rem', color: '#aaa', lineHeight: 1.6 }}>
                <span style={{ color: '#fbbf24', flexShrink: 0, marginTop: 1 }}>•</span>
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

const ChatCard = forwardRef(function ChatCard(_, ref) {
  const [messages, setMessages] = useState([INIT_MSG])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [searchContext, setSearchContext] = useState([])
  const [selectedMatch, setSelectedMatch] = useState(null)
  const bottomRef = useRef()
  const textareaRef = useRef()

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  useImperativeHandle(ref, () => ({
    focusInput() {
      setTimeout(() => textareaRef.current?.focus(), 50)
    },
    injectContext(matches) {
      setSearchContext(matches)
      const names = matches.map((m, i) => `${i + 1}. ${m.name || '（名前なし）'} (${(m.score * 100).toFixed(1)}%)`).join('\n')
      setMessages(prev => [...prev, {
        role: 'system-notice',
        content: `検索結果 ${matches.length} 件を引き継ぎました。これらについて質問できます。\n${names}`,
      }])
    }
  }))

  async function send() {
    const text = input.trim()
    if (!text || loading) return
    setMessages(prev => [...prev, { role: 'user', content: text }])
    setInput('')
    setLoading(true)
    const t0 = Date.now()
    const msgId = `msg-${t0}`

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: messages.filter(m => m.role !== 'system-notice'), searchContext }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || `HTTP ${res.status}`)
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buf = ''
      let accumulated = ''
      let newMatches = []

      // ストリーミング中のメッセージプレースホルダを追加
      setMessages(prev => [...prev, { id: msgId, role: 'assistant', content: '', streaming: true, matches: [] }])
      setLoading(false) // 最初のトークン待ち解除

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        const lines = buf.split('\n')
        buf = lines.pop()

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const event = JSON.parse(line.slice(6))
            if (event.type === 'matches') {
              newMatches = event.matches || []
              if (newMatches.length > 0) setSearchContext(newMatches)
            } else if (event.type === 'token') {
              accumulated += event.token
              setMessages(prev => prev.map(m =>
                m.id === msgId ? { ...m, content: accumulated } : m
              ))
            } else if (event.type === 'done') {
              const elapsed = ((Date.now() - t0) / 1000).toFixed(1)
              const content = event.content ?? accumulated.trim()
              const refIndices = event.refIndices ?? []
              let refItems = newMatches.slice(0, 3)
              if (refIndices.length > 0) {
                const resolved = refIndices.map(i => newMatches[i]).filter(Boolean)
                if (resolved.length > 0) refItems = resolved
              }
              setMessages(prev => prev.map(m =>
                m.id === msgId ? { ...m, content, streaming: false, matches: refItems, elapsed } : m
              ))
            } else if (event.type === 'error') {
              throw new Error(event.error)
            }
          } catch {}
        }
      }
    } catch (e) {
      setMessages(prev => {
        const hasPlaceholder = prev.some(m => m.id === msgId)
        if (hasPlaceholder) return prev.map(m => m.id === msgId ? { ...m, content: `⚠ エラー: ${e.message}`, streaming: false } : m)
        return [...prev, { role: 'assistant', content: `⚠ エラー: ${e.message}` }]
      })
    } finally {
      setLoading(false)
    }
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  function clearChat() {
    setMessages([INIT_MSG])
    setSearchContext([])
  }

  return (
    <>
    {selectedMatch && <MatchModal match={selectedMatch} onClose={() => setSelectedMatch(null)} />}
    <div className="card full-width" style={{ display: 'flex', flexDirection: 'column', height: 520 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, paddingBottom: 12, borderBottom: '2px solid #3d3d3d' }}>
        <h2 style={{ margin: 0, border: 'none', padding: 0, color: '#e57373', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          会話で検索
          <ChatNote />
          {searchContext.length > 0 && (
            <span style={{ fontSize: '0.75rem', background: '#3d1010', color: '#fca5a5', padding: '2px 8px', borderRadius: 999, fontWeight: 600 }}>
              検索結果 {searchContext.length} 件引継ぎ中
            </span>
          )}
        </h2>
        <button onClick={clearChat} style={{
          padding: '4px 12px', fontSize: '0.78rem', background: '#333', border: '1px solid #444',
          borderRadius: 6, cursor: 'pointer', color: '#aaa', fontFamily: 'inherit',
        }}>クリア</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, paddingRight: 4 }}>
        {messages.map((m, i) => {
          if (m.role === 'system-notice') return (
            <div key={i} style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={{ background: '#1e1e1e', border: '1px solid #3a3a3a', borderRadius: 8, padding: '8px 14px', fontSize: '0.8rem', color: '#888', whiteSpace: 'pre-line', textAlign: 'center' }}>
                {m.content}
              </div>
            </div>
          )

          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
              <div style={{
                maxWidth: '80%', padding: '10px 14px',
                borderRadius: m.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                background: m.role === 'user' ? '#7f1d1d' : '#333',
                color: '#f0f0f0', fontSize: '0.88rem', lineHeight: 1.6, whiteSpace: 'pre-wrap',
              }}>
                {m.content}
                {m.streaming && <span style={{ display: 'inline-block', width: 2, height: '1em', background: '#e57373', marginLeft: 2, verticalAlign: 'text-bottom', animation: 'blink 0.8s step-end infinite' }} />}
                {m.elapsed && (
                  <div style={{ fontSize: '0.72rem', color: '#888', marginTop: 6, textAlign: 'right' }}>⏱ {m.elapsed}s</div>
                )}
              </div>

              {m.matches?.length > 0 && (
                <div style={{ maxWidth: '80%', marginTop: 4, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.7rem', color: '#444', alignSelf: 'center' }}>参照:</span>
                  {m.matches.slice(0, 3).map((match, j) => (
                    <button
                      key={j}
                      onClick={() => setSelectedMatch(match)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 5,
                        background: '#1e1e1e', border: '1px solid #2a2a2a', borderRadius: 4,
                        padding: '3px 8px', cursor: 'pointer', fontFamily: 'inherit',
                        fontSize: '0.72rem', color: '#888', transition: 'border-color 0.15s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.borderColor = '#555'}
                      onMouseLeave={e => e.currentTarget.style.borderColor = '#2a2a2a'}
                    >
                      {match.image_path && (
                        <img src={`/images/${match.image_path}`} alt={match.name}
                          style={{ width: 16, height: 16, objectFit: 'cover', borderRadius: 2, flexShrink: 0 }} />
                      )}
                      {match.name || '（名前なし）'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        })}

        {loading && !messages.some(m => m.streaming) && (
          <div style={{ display: 'flex', alignItems: 'flex-start' }}>
            <div style={{ background: '#333', borderRadius: '18px 18px 18px 4px', padding: '10px 16px' }}>
              <div style={{ display: 'flex', gap: 4 }}>
                {[0, 1, 2].map(i => (
                  <div key={i} style={{
                    width: 6, height: 6, borderRadius: '50%', background: '#888',
                    animation: `bounce 1s ease-in-out ${i * 0.15}s infinite`,
                  }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {messages.length === 1 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {[
            'マウスを探して',
            '充電器の在庫は？',
            'A棚にある商品は？',
            '在庫が少ないものは？',
            'ロジクールの商品を教えて',
            'エルゴノミクスマウスはある？',
          ].map(hint => (
            <button key={hint} onClick={() => setInput(hint)}
              style={{
                background: '#1e1e1e', border: '1px solid #3a3a3a', borderRadius: 20,
                color: '#888', fontSize: '0.75rem', padding: '4px 12px',
                cursor: 'pointer', fontFamily: 'inherit',
                transition: 'border-color 0.15s, color 0.15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#e57373'; e.currentTarget.style.color = '#e57373' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#3a3a3a'; e.currentTarget.style.color = '#888' }}
            >{hint}</button>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 8, paddingTop: 12, borderTop: '1px solid #3a3a3a' }}>
        <textarea ref={textareaRef} value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKey}
          placeholder="商品について質問する、または説明で検索... (Enter で送信)" rows={2}
          style={{
            flex: 1, padding: '8px 12px', border: '1px solid #444', borderRadius: 8,
            fontSize: '0.88rem', fontFamily: 'inherit', resize: 'none', lineHeight: 1.5,
            background: '#333', color: '#f0f0f0',
          }} />
        <button className="btn" onClick={send} disabled={loading || !input.trim()}
          style={{ marginTop: 0, width: 'auto', padding: '0 20px', alignSelf: 'stretch' }}>
          送信
        </button>
      </div>

      <style>{`
        @keyframes bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
        textarea::placeholder { color: #666; }
      `}</style>
    </div>
    </>
  )
})

export default ChatCard
