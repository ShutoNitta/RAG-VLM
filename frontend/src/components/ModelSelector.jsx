import { useState, useEffect } from 'react'

// 画像入力に対応しているモデルファミリー（先頭一致）
const VLM_FAMILIES = [
  'qwen2.5vl', 'qwen2-vl', 'qwen-vl',
  'llava', 'bakllava', 'llava-phi3',
  'moondream',
  'minicpm-v',
  'gemma3',
  'mistral-small3.1',
  'granite3.2-vision',
  'deepseek-vl2',
  'phi4-multimodal',
  'pixtral',
  'internvl',
  'cogvlm',
]

// Embeddingモデルはチャット/VLMに使えないので除外
const EMBED_PREFIXES = ['nomic-embed', 'mxbai-embed', 'all-minilm', 'snowflake-arctic-embed', 'bge-', 'jina-embed']
const isEmbed = name => EMBED_PREFIXES.some(p => name.toLowerCase().includes(p))
const isVlm = name => VLM_FAMILIES.some(f => name.toLowerCase().startsWith(f))

export default function ModelSelector() {
  const [models, setModels] = useState([])
  const [config, setConfig] = useState({ vlmModel: '', llmModel: '' })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    Promise.all([
      fetch('/api/models').then(r => r.json()),
      fetch('/api/config').then(r => r.json()),
    ]).then(([m, c]) => {
      setModels(m.models || [])
      setConfig(c)
    }).catch(() => {})
  }, [])

  async function save() {
    setSaving(true); setSaved(false)
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      })
      setConfig(await res.json())
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } finally {
      setSaving(false)
    }
  }

  const vlmModels = models.filter(isVlm)
  const llmModels = models.filter(m => !isEmbed(m))

  return (
    <div className="model-selector-wrap" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', padding: '8px 0', borderLeft: '1px solid #2a2a2a', paddingLeft: 20 }}>
        <span style={{ fontSize: '0.75rem', color: '#555', whiteSpace: 'nowrap' }}>モデル</span>
        <ModelSelect
          label="VLM（画像描写）"
          value={config.vlmModel}
          models={vlmModels}
          onChange={v => setConfig(c => ({ ...c, vlmModel: v }))}
          empty="ビジョンモデルなし"
        />
        <ModelSelect
          label="LLM（回答生成）"
          value={config.llmModel}
          models={llmModels}
          onChange={v => setConfig(c => ({ ...c, llmModel: v }))}
          empty="テキストモデルなし"
        />
        <button className="btn" onClick={save} disabled={saving}
          style={{ marginTop: 0, width: 'auto', padding: '7px 20px', fontSize: '0.85rem' }}>
          {saving ? '保存中...' : saved ? '✓ 保存済み' : '適用'}
        </button>
    </div>
  )
}

function ModelSelect({ label, value, models, onChange, empty }) {
  const currentInList = models.some(m => m === value)

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 280px' }}>
      <label style={{ fontSize: '0.8rem', color: '#aaa', whiteSpace: 'nowrap' }}>{label}:</label>
      <select
        value={currentInList ? value : ''}
        onChange={e => onChange(e.target.value)}
        style={{
          flex: 1, padding: '6px 8px', border: '1px solid #444', borderRadius: 6,
          fontSize: '0.85rem', fontFamily: 'inherit', background: '#333', color: '#f0f0f0',
        }}
      >
        {models.length === 0
          ? <option value="">{empty}</option>
          : <>
              {!currentInList && <option value="">（選択してください）</option>}
              {models.map(m => <option key={m} value={m}>{m}</option>)}
            </>
        }
      </select>
    </div>
  )
}
