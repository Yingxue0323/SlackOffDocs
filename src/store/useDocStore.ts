import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { writeSource } from '../lib/sourceStore'

type Rate = { charsPerKeystroke: number }

type Store = {
  docId?: string
  progressByDoc: Record<string, number>
  rate: Rate
  titleByDoc: Record<string, string>
  fileNameByDoc: Record<string, string>
  openTabs: string[]
  activeTab?: string

  setDocId: (id?: string) => void
  reveal: (n: number) => void
  setRate: (r: Partial<Rate>) => void
  setTitle: (title: string) => void
  deleteSnippet: (currentText: string, startIndex: number, length: number) => Promise<string>
  setFileName: (name: string) => void
  clearCurrent: () => void
  clearDocState: (docId: string) => void
  addTab: (docId: string) => void
  removeTab: (docId: string) => void
  setActiveTab: (docId: string) => void
}

export const useDocStore = create<Store>()(
  persist(
    (set, get) => ({
      docId: undefined,
      progressByDoc: {},
      titleByDoc: {},
      fileNameByDoc: {},
      rate: { charsPerKeystroke: 2 },
      openTabs: [],
      activeTab: undefined,

      setDocId: (id) => set({ docId: id }),
      reveal: (n) => {
        const id = get().docId
        if (!id) return
        const prev = get().progressByDoc[id] ?? 0
        const next = Math.max(0, Math.min(prev + n, Number.MAX_SAFE_INTEGER))
        set((s) => ({ progressByDoc: { ...s.progressByDoc, [id]: next } }))
      },
      setRate: (r) => set((s) => ({ rate: { ...s.rate, ...r } })),
      setTitle: (title) => set((s) => {
        const id = s.docId
        if (!id) return {}
        return { titleByDoc: { ...s.titleByDoc, [id]: title } }
      }),
      deleteSnippet: async (currentText, startIndex, length) => {
        const id = get().docId
        if (!id) return currentText

        const before = currentText.slice(0, startIndex)
        const after = currentText.slice(startIndex + length)
        const newText = before + after

        await writeSource(id, newText)

        set((s) => {
          const prev = s.progressByDoc[id] ?? 0
          const next = Math.max(0, prev - length)
          return { progressByDoc: { ...s.progressByDoc, [id]: next } }
        })
        return newText
      },
      setFileName: (name) => set((s) => {
        const id = s.docId
        if (!id) return {}
        return { fileNameByDoc: { ...s.fileNameByDoc, [id]: name } }
      }),
      clearCurrent: () => set((s) => {
        const id = s.docId
        if (!id) return {}
        const nextProgress = { ...s.progressByDoc }
        const nextTitle = { ...s.titleByDoc }
        const nextNames = { ...s.fileNameByDoc }
        delete nextProgress[id]
        delete nextTitle[id]
        delete nextNames[id]
        return { docId: undefined, progressByDoc: nextProgress, titleByDoc: nextTitle, fileNameByDoc: nextNames }
      }),
      clearDocState: async (docId, withDefaultContent = false) => {
        if (withDefaultContent) {
          // 为初始tab设置默认内容
          const defaultContent = `Welcome to FishDoc!

This is your document editor. Start typing to reveal the content gradually, or import a text file to begin reading.

You can use keyboard shortcuts:
- Type any key to reveal more text
- Backspace/Delete to go back
- Ctrl+Tab to switch between tabs

Happy reading!`
          await writeSource(docId, defaultContent)
        } else {
          // 新tab保持空白
          await writeSource(docId, '')
        }
        set((s) => ({
          progressByDoc: { ...s.progressByDoc, [docId]: 0 }, 
          titleByDoc: { ...s.titleByDoc, [docId]: withDefaultContent ? 'Welcome to FishDoc' : 'New Document' }, 
          fileNameByDoc: { ...s.fileNameByDoc, [docId]: '' }
        }))
      },
      addTab: (docId) => set((s) => {
        if (!s.openTabs.includes(docId)) {
          return { openTabs: [...s.openTabs, docId], activeTab: docId, docId }
        }
        return { activeTab: docId, docId }
      }),
      removeTab: (docId) => set((s) => {
        // 如果只有一个tab，不允许关闭
        if (s.openTabs.length <= 1) {
          return {}
        }
        const newTabs = s.openTabs.filter(id => id !== docId)
        let newActive = s.activeTab
        if (s.activeTab === docId) {
          const index = s.openTabs.indexOf(docId)
          if (newTabs.length > 0) {
            newActive = newTabs[Math.max(0, index - 1)]
          } else {
            newActive = undefined
          }
        }
        return { openTabs: newTabs, activeTab: newActive, docId: newActive }
      }),
      setActiveTab: (docId) => set({ activeTab: docId, docId })
    }),
    {
      name: 'fishdoc-meta',
      partialize: (s) => ({
        docId: s.docId,
        progressByDoc: s.progressByDoc,
        titleByDoc: s.titleByDoc,
        fileNameByDoc: s.fileNameByDoc,
        rate: s.rate,
        openTabs: s.openTabs,
        activeTab: s.activeTab,
      }),
    },
  ),
)
export const initDocStore = () => {
  // 初始化逻辑现在在App组件中处理
}