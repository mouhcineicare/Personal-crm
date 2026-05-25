'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import { createClient } from '@/lib/supabase/client'
import { BRANDS, type Brand } from '@/lib/types'

export default function NotesPage() {
  const supabase = createClient()
  const router = useRouter()
  const [userEmail, setUserEmail] = useState('')
  const [userId, setUserId] = useState('')
  const [activeBrand, setActiveBrand] = useState<Brand>('bombssquad')
  const [content, setContent] = useState<Record<Brand, string>>({
    bombssquad: '',
    icare_wellbeing: '',
    mm_motorsport: '',
  })
  const [savedFlash, setSavedFlash] = useState(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { router.push('/login'); return }
      setUserEmail(user.email ?? '')
      setUserId(user.id)
      const { data } = await supabase.from('notes').select('brand, content').eq('user_id', user.id)
      if (data) {
        const map: Record<Brand, string> = { bombssquad: '', icare_wellbeing: '', mm_motorsport: '' }
        data.forEach((n: { brand: Brand; content: string }) => { map[n.brand] = n.content })
        setContent(map)
      }
    })
  }, [])

  async function saveNote(brand: Brand, text: string) {
    if (!userId) return
    await supabase.from('notes').upsert(
      { user_id: userId, brand, content: text, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,brand' }
    )
    setSavedFlash(true)
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => setSavedFlash(false), 1500)
  }

  const active = BRANDS.find((b) => b.value === activeBrand)!

  return (
    <div className="flex min-h-screen bg-bg">
      <Sidebar email={userEmail} />
      <main className="ml-56 flex-1 p-8 flex flex-col">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-text text-xl font-semibold tracking-tight">Notes</h1>
          <span className={`text-xs transition-opacity duration-300 ${savedFlash ? 'text-icare opacity-100' : 'opacity-0'}`}>Saved</span>
        </div>

        <div className="flex gap-1 mb-5 border-b border-border">
          {BRANDS.map((b) => (
            <button
              key={b.value}
              onClick={() => setActiveBrand(b.value)}
              className={`px-4 py-2 text-sm transition-colors relative ${
                activeBrand === b.value ? 'text-text' : 'text-muted hover:text-text'
              }`}
            >
              {b.emoji} {b.label}
              {activeBrand === b.value && (
                <span
                  className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t"
                  style={{ backgroundColor: active.color }}
                />
              )}
            </button>
          ))}
        </div>

        <textarea
          key={activeBrand}
          value={content[activeBrand]}
          onChange={(e) => setContent((p) => ({ ...p, [activeBrand]: e.target.value }))}
          onBlur={(e) => saveNote(activeBrand, e.target.value)}
          placeholder={`Notes for ${active.label}…`}
          className="flex-1 bg-surface border border-border rounded p-4 text-sm text-text resize-none focus:border-[#3a3a3a] transition-colors min-h-[500px]"
          spellCheck={false}
        />
        <p className="text-xs text-muted mt-2">Auto-saves when you click away.</p>
      </main>
    </div>
  )
}
