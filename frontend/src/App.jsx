import { useState, useRef } from 'react'
import HealthBar from './components/HealthBar'
import ModelSelector from './components/ModelSelector'
import IndexCard from './components/IndexCard'
import SearchCard from './components/SearchCard'
import ResultsCard from './components/ResultsCard'
import ChatCard from './components/ChatCard'
import InventoryPage from './components/InventoryPage'
import InfoPage from './components/InfoPage'
import './App.css'

const NAV_ITEMS = [
  { id: 'search', icon: '🔍', label: '類似検索' },
  { id: 'register', icon: '📷', label: '画像登録' },
  { id: 'inventory', icon: '📦', label: '在庫管理' },
  { id: 'info', icon: 'ℹ', label: '技術情報' },
]

export default function App() {
  const [page, setPage] = useState('search')
  const [results, setResults] = useState(null)
  const [healthKey, setHealthKey] = useState(0)
  const [lowStockCount, setLowStockCount] = useState(0)
  const chatRef = useRef()

  function refreshHealth() { setHealthKey(k => k + 1) }

  function handleResults(data) {
    setResults(data)
  }

  function handleInjectToChat(matches) {
    chatRef.current?.injectContext(matches)
    chatRef.current?.focusInput()
    setPage('search')
  }

  return (
    <div className="app-shell">
      {/* ─── サイドバー ─── */}
      <nav className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-title">RAG ナレッジ</div>
          <div className="sidebar-logo-sub">VLM × LanceDB × LLM</div>
        </div>

        <div className="sidebar-section">メニュー</div>
        <ul className="sidebar-nav">
          {NAV_ITEMS.map(item => (
            <li
              key={item.id}
              className={page === item.id ? 'active' : ''}
              onClick={() => setPage(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.id === 'inventory' && lowStockCount > 0 && (
                <span className="nav-badge">{lowStockCount}</span>
              )}
            </li>
          ))}
        </ul>

        <div className="sidebar-footer">
          Image RAG v1.0
        </div>
      </nav>

      {/* ─── コンテンツエリア ─── */}
      <div className="content-area">
        <div className="topbar">
          <HealthBar key={healthKey} onRefresh={refreshHealth} />
          <ModelSelector />
        </div>

        {/* 検索ページ — 常にマウントしてチャット履歴を保持 */}
        <main className="main" style={{ display: page === 'search' ? '' : 'none', gridTemplateColumns: '1fr 3fr' }}>
          <SearchCard onResults={handleResults} />
          {results && <ResultsCard results={results} onInjectToChat={handleInjectToChat} />}
          <ChatCard ref={chatRef} />
        </main>

        {/* 登録ページ */}
        {page === 'register' && (
          <main className="main">
            <IndexCard onIndexed={refreshHealth} />
          </main>
        )}

        {/* 在庫管理ページ */}
        {page === 'inventory' && (
          <InventoryPage onLowStockCount={setLowStockCount} />
        )}

        {/* 技術情報ページ */}
        {page === 'info' && <InfoPage />}
      </div>

      {/* ─── モバイル用ボトムナビ ─── */}
      <nav className="bottom-nav">
        {NAV_ITEMS.map(item => (
          <button
            key={item.id}
            className={`bottom-nav-item${page === item.id ? ' active' : ''}`}
            onClick={() => setPage(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
            {item.id === 'inventory' && lowStockCount > 0 && (
              <span className="nav-badge">{lowStockCount}</span>
            )}
          </button>
        ))}
      </nav>
    </div>
  )
}
