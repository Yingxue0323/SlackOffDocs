import * as React from 'react'
import Editor from './components/Editor'
import Toolbar from './components/Toolbar'
import Ruler from './components/Ruler'
import { useDocStore } from './store/useDocStore'

export default function App() {
  const openTabs = useDocStore((s) => s.openTabs)
  const activeTab = useDocStore((s) => s.activeTab)
  const setActiveTab = useDocStore((s) => s.setActiveTab)
  const removeTab = useDocStore((s) => s.removeTab)
  const addTab = useDocStore((s) => s.addTab)
  const titleByDoc = useDocStore((s) => s.titleByDoc)
  const fileNameByDoc = useDocStore((s) => s.fileNameByDoc)

  // 初始化：如果没有tab，创建一个默认tab
  React.useEffect(() => {
    if (openTabs.length === 0) {
      const defaultDocId = `default-${Date.now()}`
      const store = useDocStore.getState()
      store.clearDocState(defaultDocId)
      store.addTab(defaultDocId)
    }
  }, [openTabs.length])

  React.useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.slice(1)
      if (hash && hash !== activeTab && openTabs.includes(hash)) {
        setActiveTab(hash)
      }
    }

    const initHash = window.location.hash.slice(1)
    if (initHash && openTabs.includes(initHash)) {
      setActiveTab(initHash)
    } else if (openTabs.length > 0 && !activeTab) {
      setActiveTab(openTabs[0])
    }

    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [activeTab, setActiveTab, openTabs])

  // 只有在有多个tab时才更新URL hash
  React.useEffect(() => {
    if (openTabs.length > 1 && activeTab) {
       window.history.replaceState({}, document.title, `#${activeTab}`);
    } else if (openTabs.length === 1) {
      // 只有一个tab时，清除hash
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [activeTab, openTabs.length])

  // 修改openNewDocumentTab函数 - 最多只能有2个tab
  const openNewDocumentTab = React.useCallback(async () => {
    if (openTabs.length >= 2) return; // 最多2个tab
    const newDocId = `fish-tab-${Date.now()}`;
    const store = useDocStore.getState();
    await store.clearDocState(newDocId); // 新tab没有默认内容
    store.addTab(newDocId);
  }, [openTabs.length])

  // 快捷键处理 - 只在非输入状态下处理
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 如果焦点在输入元素中，不处理快捷键
      const activeElement = document.activeElement;
      if (activeElement && activeElement instanceof HTMLElement && (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA' || activeElement.contentEditable === 'true')) {
        return;
      }

      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'Tab') {
          // Ctrl+Tab 在两个tab之间切换
          e.preventDefault();
          if (openTabs.length === 2) {
            const currentIndex = openTabs.indexOf(activeTab!);
            const nextIndex = (currentIndex + 1) % 2;
            setActiveTab(openTabs[nextIndex]);
          }
        } else if (e.key >= '1' && e.key <= '9') {
          const index = parseInt(e.key) - 1
          if (index < openTabs.length) {
            e.preventDefault()
            setActiveTab(openTabs[index])
          }
        } else if (e.key === 'w' && openTabs.length > 1) {
          e.preventDefault()
          removeTab(activeTab!)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [openTabs, activeTab, setActiveTab, removeTab])

  return (
    <div style={{ minHeight: '100vh', background: '#f8f9fb' }}>
      <Toolbar openNewDocumentTab={openNewDocumentTab} canCreateNewTab={openTabs.length < 2} />
      {openTabs.length > 1 && (
        <div style={{ background: '#f8f9fa', borderBottom: '1px solid #dadce0', padding: '0 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', maxWidth: 816, margin: '0 auto' }}>
            {openTabs.map((tabId) => {
              const hasFile = fileNameByDoc[tabId] && fileNameByDoc[tabId] !== ''
              const displayName = hasFile ? titleByDoc[tabId] || 'Untitled document' : 'New Tab'
              return (
                <div
                  key={tabId}
                  onClick={() => setActiveTab(tabId)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '8px 16px',
                    cursor: 'pointer',
                    borderBottom: activeTab === tabId ? '2px solid #1a73e8' : '2px solid transparent',
                    background: activeTab === tabId ? '#ffffff' : 'transparent',
                    color: activeTab === tabId ? '#1a73e8' : '#5f6368',
                    fontSize: 13,
                    fontWeight: activeTab === tabId ? 500 : 400,
                    position: 'relative',
                    borderRadius: '8px 8px 0 0',
                    marginRight: 4,
                    fontFamily: 'Arial, sans-serif'
                  }}
                >
                  <span style={{ maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {displayName}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      removeTab(tabId)
                    }}
                    style={{
                      marginLeft: 8,
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#9aa0a6',
                      fontSize: 12,
                      padding: 2,
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 16,
                      height: 16
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f1f3f4'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    ✕
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}
      <Ruler pageWidthPx={816} />
      <div style={{ maxWidth: 816, margin: '24px auto 0', padding: '0 24px' }}>
        <div style={{ height: 1056, background: 'white', borderRadius: 8, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginBottom: 40 }}>
          {activeTab && <Editor docId={activeTab} />}
        </div>
      </div>
    </div>
  )
}
