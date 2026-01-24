import { AlignLeft, ChevronDown, Highlighter, Image as ImageIcon, Indent, LineChart, Link as LinkIcon, List, Minus, MoreHorizontal, Outdent, Plus, Printer, Redo, Search, Share, Table, Trash, Type, Undo } from 'lucide-react'
import * as React from 'react'
import { hashText, readSource, writeSource } from '../lib/sourceStore'
import { useDocStore } from '../store/useDocStore'
import './Toolbar.css'

export default function Toolbar({ openNewDocumentTab, canCreateNewTab }: { openNewDocumentTab: () => void, canCreateNewTab: boolean }) {
  const keepFocus = (e: React.MouseEvent) => e.preventDefault()
  const docId = useDocStore((s) => s.docId)
  const setDocId = useDocStore((s) => s.setDocId)
  const rate = useDocStore((s) => s.rate)
  const setRate = useDocStore((s) => s.setRate)
  const progressByDoc = useDocStore((s) => s.progressByDoc)
  const fileNameByDoc = useDocStore((s) => s.fileNameByDoc)
  const setFileName = useDocStore((s) => s.setFileName)

  const clearCurrent = useDocStore((s) => s.clearCurrent)
  const setTitle = useDocStore((s) => s.setTitle)
  const titleByDoc = useDocStore((s) => s.titleByDoc)

  const currentTitle = docId ? (titleByDoc[docId] || 'Untitled document') : 'Untitled document'
  const [isEditingTitle, setIsEditingTitle] = React.useState(false)
  const [tempTitle, setTempTitle] = React.useState('')
  const revealIndex = docId ? (progressByDoc[docId] ?? 0) : 0
  const [docLength, setDocLength] = React.useState<number>(0)
  const [showFileMenu, setShowFileMenu] = React.useState(false)
  const [hoverRemove, setHoverRemove] = React.useState(false)
  const closeTimerRef = React.useRef<number | null>(null)

  const cancelClose = () => {
    if (closeTimerRef.current != null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }
  const scheduleClose = () => {
    cancelClose()
    closeTimerRef.current = window.setTimeout(() => setShowFileMenu(false), 120)
  }

  React.useEffect(() => {
    let ignore = false
      ; (async () => {
        if (!docId) { if (!ignore) setDocLength(0); return }
        const txt = (await readSource(docId)) ?? ''
        if (!ignore) setDocLength(txt.length)
      })()
    return () => { ignore = true }
  }, [docId])

  const onFile = async (file: File) => {
    const text = await file.text();
  const id = docId || await hashText(text);
  await writeSource(id, text);
  
  setFileName(file.name);
  setTitle(file.name.replace('.txt', '')); 
  if (id !== docId) setDocId(id);
  setDocLength(text.length);
  }

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.type && f.type !== 'text/plain') { alert('仅支持 .txt'); return }
    await onFile(f)
    e.currentTarget.value = ''
  }

  return (
    <div style={{ background: '#f9fbfd', position: 'sticky', top: 0, zIndex: 30, padding: '6px 10px', fontFamily: 'Arial, sans-serif' }}>
      {/* Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, marginTop: 5, marginBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 10 }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <img src="/logo.png" alt="logo" style={{ height: 37, width: 'auto', margin: '8 0px' }} />
          </div>

          {/* Two-row layout for document info and menu */}
          <div style={{ display: 'flex', flexDirection: 'column'}}>
            {/* Top row: Document Title */}
            <div style={{ display: 'flex', alignItems: 'center'}}>
              {isEditingTitle ? (
                <input
                  value={tempTitle}
                  onChange={(e) => setTempTitle(e.target.value)}
                  onBlur={() => {
                    setTitle(tempTitle || 'Untitled document')
                    setIsEditingTitle(false)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      setTitle(tempTitle || 'Untitled document')
                      setIsEditingTitle(false)
                    }
                  }}
                  className="doc-title-edit"
                  autoFocus
                  />
              ) : (
                <span
                  className="doc-title-display"
                  onClick={() => {
                    if (docId) {
                      setTempTitle(currentTitle)
                      setIsEditingTitle(true)
                    }
                  }}                  
                  >
                  {currentTitle}
                </span>
              )}
            </div>

            {/* Bottom row: Menu Items */}
            <nav style={{ display: 'flex', alignItems: 'center' }}>

              <div style={{ position: 'relative' }}>
                <span
                  onMouseDown={keepFocus}
                  onClick={() => { setShowFileMenu((v) => !v); cancelClose() }}
                  className="menu-item menu-item-file"
                  onMouseEnter={(event) => { setShowFileMenu(true); cancelClose(); }}
                  onMouseLeave={scheduleClose}
                >
                  File
                  <ChevronDown size={12} style={{ marginLeft: 2 }} />
                </span>
                {showFileMenu && (
                  <div
                    style={{ position: 'absolute', left: 0, top: '100%', marginTop: 4, background: 'white', border: '1px solid #e5e7eb', borderRadius: 8, boxShadow: '0 8px 20px rgba(0,0,0,0.08)', minWidth: 200, zIndex: 60, padding: 6 }}
                    onMouseEnter={cancelClose}
                    onMouseLeave={scheduleClose}
                  >
                    <button
                      onMouseDown={(e) => { e.preventDefault(); clearCurrent(); setShowFileMenu(false) }}
                      onMouseEnter={() => setHoverRemove(true)}
                      onMouseLeave={() => setHoverRemove(false)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '8px 10px',
                        background: hoverRemove ? '#f3f4f6' : 'white',
                        border: 'none',
                        color: '#111827',
                        cursor: 'pointer',
                        borderRadius: 6,
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span>Remove current document</span>
                      </span>
                    </button>

                    <div style={{ height: 1, backgroundColor: '#e5e7eb', margin: '4px 0' }}></div>

                    <button
                      disabled={!canCreateNewTab}
                      onMouseDown={async (e) => { 
                        if (!canCreateNewTab) return;
                        e.preventDefault(); 
                        await openNewDocumentTab(); 
                        setShowFileMenu(false); 
                      }}
                      onMouseEnter={(e) => {
                        if (!canCreateNewTab) return;
                        e.currentTarget.style.backgroundColor = '#f3f4f6';
                        e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)';
                      }}
                      onMouseLeave={(e) => {
                        if (!canCreateNewTab) return;
                        e.currentTarget.style.backgroundColor = 'white';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '8px 10px',
                        background: canCreateNewTab ? 'white' : '#f9fafb',
                        border: 'none',
                        color: canCreateNewTab ? '#111827' : '#9ca3af',
                        borderRadius: 6,
                        cursor: canCreateNewTab ? 'pointer' : 'not-allowed',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Plus size={16} color="#2563eb" />
                        <span>New Tab</span>
                      </span>
                    </button>
                  </div>
                )}
              </div>
              {['Edit', 'View', 'Insert', 'Format', 'Tools', 'Extensions', 'Help'].map((item) => (
                <span key={item} className="menu-item">{item}</span>
              ))}
            </nav>
          </div>
        </div>

        {/* Right Side Controls */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: '#202124' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'white', border: '1px solid #dadce0', padding: '0px 6px', borderRadius: 6, cursor: 'pointer', fontSize: 13, height: 25 }}>
            Import txt
            <input type="file" accept=".txt,text/plain" onChange={onPick} style={{ display: 'none' }} />
          </label>
          <div style={{ color: '#5f6368', fontSize: 13 }}>{docId ? `Doc: ${fileNameByDoc[docId] || docId.slice(0, 8) + '…'}` : 'No document loaded'}</div>
          <div style={{ width: 1, height: 16, background: '#dadce0', margin: '0 8px' }} />
          <label style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: 13, color: '#202124' }}>
            Chars per keystroke
            <input
              type="number"
              min={1}
              max={1000}
              value={rate.charsPerKeystroke}
              onChange={(e) => setRate({ charsPerKeystroke: Math.max(1, Number(e.target.value || 1)) })}
              style={{ width: 40, height: 24, fontSize: 13, padding: '0 6px', border: '1px solid #dadce0', borderRadius: 4, outline: 'none' }}
            />
            chars
          </label>
          <div style={{ width: 1, height: 16, background: '#dadce0', margin: '0 8px' }} />
          <div style={{ color: '#5f6368', fontSize: 13, marginRight: 10 }}>Progress: {docLength > 0 ? Math.min(100, Math.round((revealIndex / docLength) * 100)) : 0}%</div>
          
          <button onMouseDown={keepFocus} tabIndex={-1} className="share-button">
            <Share size={16} style={{ marginRight: 8 }} />
            Share
            <ChevronDown size={14} style={{ marginLeft: 6 }} />
          </button>

          <img src="/avatar.png" alt="avatar" height={30} className="avatar" />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', padding: '6px 16px', overflowX: 'auto', background: '#f0f4f9', color: '#444746', borderRadius: 16, width: '100%' }}>
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><Search size={16} /></button>
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><Undo size={16} /></button>
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><Redo size={16} /></button>
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><Printer size={16} /></button>
        <div className="toolbar-separator" />
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-text-button" style={{ minWidth: 48 }}>100%</button>
        <div className="toolbar-separator" />
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-text-button" style={{ minWidth: 80 }}>Normal text</button>
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-text-button" style={{ minWidth: 60 }}>Arial</button>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><Minus size={16} /></button>
          <button className="toolbar-active-button" style={{ minWidth: 48 }}>11</button>
          <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><Plus size={16} /></button>
        </div>
        <div className="toolbar-separator" />
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><Type size={16} /></button>
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><Highlighter size={16} /></button>
        <div className="toolbar-separator" />
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><LinkIcon size={16} /></button>
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><Table size={16} /></button>
        <div className="toolbar-separator" />
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><AlignLeft size={16} /></button>
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><LineChart size={16} /></button>
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><List size={16} /></button>
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><Outdent size={16} /></button>
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><Indent size={16} /></button>
        <div className="toolbar-separator" />
        <button onMouseDown={keepFocus} tabIndex={-1} aria-disabled className="toolbar-button toolbar-icon-button"><MoreHorizontal size={16} /></button>
      </div>

    </div>
  )
}

