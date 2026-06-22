import { useState, useRef } from 'react'

export default function DropZone({ onFile }) {
  const [preview, setPreview] = useState(null)
  const [label, setLabel] = useState('クリックまたはドラッグ＆ドロップで画像を選択')
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef()

  function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) return
    setLabel(file.name)
    setPreview(URL.createObjectURL(file))
    onFile(file)
  }

  return (
    <div
      className={`drop-zone${dragging ? ' drag-over' : ''}`}
      onClick={() => inputRef.current.click()}
      onDragOver={e => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => {
        e.preventDefault()
        setDragging(false)
        handleFile(e.dataTransfer.files[0])
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={e => handleFile(e.target.files[0])}
      />
      <div>{label}</div>
      {preview && <img src={preview} className="preview-img" alt="preview" />}
    </div>
  )
}
