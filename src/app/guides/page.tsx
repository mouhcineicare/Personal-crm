'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Sidebar from '@/components/Sidebar'
import { createClient } from '@/lib/supabase/client'
import { CAR_TYPES, type CarType, type GuideSet, type GuideShot } from '@/lib/types'

const emptySet = { car_type: 'suv' as CarType, name: '' }

export default function GuidesPage() {
  const supabase = createClient()
  const router = useRouter()
  const [userEmail, setUserEmail] = useState('')
  const [userId, setUserId] = useState('')
  const [sets, setSets] = useState<(GuideSet & { guide_shots: GuideShot[] })[]>([])
  const [loading, setLoading] = useState(true)
  const [filterType, setFilterType] = useState<CarType | 'all'>('all')
  const [addingSet, setAddingSet] = useState(false)
  const [newSet, setNewSet] = useState(emptySet)
  const [addingShotFor, setAddingShotFor] = useState<string | null>(null)
  const [newShotLabel, setNewShotLabel] = useState('')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { router.push('/login'); return }
      setUserEmail(user.email ?? '')
      setUserId(user.id)
      await loadSets(user.id)
    })
  }, [])

  async function loadSets(uid: string) {
    const { data: guideSets } = await supabase
      .from('guide_sets')
      .select('*, guide_shots(*)')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })
    setSets((guideSets ?? []).map((s: GuideSet & { guide_shots: GuideShot[] }) => ({
      ...s,
      guide_shots: (s.guide_shots ?? []).sort((a: GuideShot, b: GuideShot) => a.shot_order - b.shot_order),
    })))
    setLoading(false)
  }

  async function createSet() {
    if (!newSet.name.trim()) return
    const { data } = await supabase
      .from('guide_sets')
      .insert({ user_id: userId, car_type: newSet.car_type, name: newSet.name })
      .select()
      .single()
    if (data) {
      setSets((p) => [{ ...data, guide_shots: [] }, ...p])
      setExpanded((p) => new Set(Array.from(p).concat(data.id)))
      setNewSet(emptySet)
      setAddingSet(false)
    }
  }

  async function deleteSet(id: string) {
    await supabase.from('guide_sets').delete().eq('id', id)
    setSets((p) => p.filter((s) => s.id !== id))
  }

  async function addShot(setId: string) {
    if (!newShotLabel.trim()) return
    const set = sets.find((s) => s.id === setId)
    const nextOrder = set ? set.guide_shots.length : 0
    const { data } = await supabase
      .from('guide_shots')
      .insert({ guide_set_id: setId, label: newShotLabel, shot_order: nextOrder })
      .select()
      .single()
    if (data) {
      setSets((p) => p.map((s) => s.id === setId ? { ...s, guide_shots: [...s.guide_shots, data] } : s))
      setNewShotLabel('')
      setAddingShotFor(null)
    }
  }

  async function deleteShot(setId: string, shotId: string) {
    await supabase.from('guide_shots').delete().eq('id', shotId)
    setSets((p) => p.map((s) => s.id === setId
      ? { ...s, guide_shots: s.guide_shots.filter((sh) => sh.id !== shotId) }
      : s
    ))
  }

  async function moveShot(setId: string, shotId: string, dir: -1 | 1) {
    const set = sets.find((s) => s.id === setId)
    if (!set) return
    const idx = set.guide_shots.findIndex((sh) => sh.id === shotId)
    const newIdx = idx + dir
    if (newIdx < 0 || newIdx >= set.guide_shots.length) return
    const reordered = [...set.guide_shots]
    ;[reordered[idx], reordered[newIdx]] = [reordered[newIdx], reordered[idx]]
    const updates = reordered.map((sh, i) => ({ id: sh.id, shot_order: i, guide_set_id: sh.guide_set_id, label: sh.label }))
    for (const u of updates) {
      await supabase.from('guide_shots').update({ shot_order: u.shot_order }).eq('id', u.id)
    }
    setSets((p) => p.map((s) => s.id === setId
      ? { ...s, guide_shots: reordered.map((sh, i) => ({ ...sh, shot_order: i })) }
      : s
    ))
  }

  function toggleExpand(id: string) {
    setExpanded((p) => {
      const arr = Array.from(p)
      if (p.has(id)) return new Set(arr.filter((x) => x !== id))
      return new Set(arr.concat(id))
    })
  }

  const filtered = filterType === 'all' ? sets : sets.filter((s) => s.car_type === filterType)
  const inputCls = 'bg-surface-2 border border-border rounded px-2 py-1 text-xs text-text'
  const selectCls = 'bg-surface-2 border border-border rounded px-2 py-1 text-xs text-text'

  return (
    <div className="flex min-h-screen bg-bg">
      <Sidebar email={userEmail} />
      <main className="ml-56 flex-1 p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-text text-xl font-semibold tracking-tight">Photo Guides</h1>
          {!addingSet && (
            <button
              onClick={() => setAddingSet(true)}
              className="text-xs bg-surface-2 hover:bg-[#222222] text-text px-3 py-1.5 rounded transition-colors border border-border"
            >
              + New guide set
            </button>
          )}
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1 mb-6 border-b border-border">
          {(['all', ...CAR_TYPES.map((c) => c.value)] as (CarType | 'all')[]).map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-4 py-2 text-sm transition-colors ${
                filterType === t ? 'text-text border-b border-text -mb-px' : 'text-muted hover:text-text'
              }`}
            >
              {t === 'all' ? 'All' : CAR_TYPES.find((c) => c.value === t)?.label}
            </button>
          ))}
        </div>

        {/* New set form */}
        {addingSet && (
          <div className="bg-surface border border-border rounded-lg p-4 mb-4 flex items-center gap-3">
            <select className={selectCls} value={newSet.car_type} onChange={(e) => setNewSet({ ...newSet, car_type: e.target.value as CarType })}>
              {CAR_TYPES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
            <input
              className={`${inputCls} flex-1`}
              value={newSet.name}
              onChange={(e) => setNewSet({ ...newSet, name: e.target.value })}
              placeholder="Guide set name (e.g. SUV Standard)"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && createSet()}
            />
            <button onClick={createSet} className="text-xs text-icare hover:opacity-75 px-2">Save</button>
            <button onClick={() => { setAddingSet(false); setNewSet(emptySet) }} className="text-xs text-muted hover:text-text px-2">Cancel</button>
          </div>
        )}

        {loading ? (
          <p className="text-muted text-sm">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="text-muted text-sm">No guide sets yet. Create one to get started.</p>
        ) : (
          <div className="space-y-3">
            {filtered.map((set) => (
              <div key={set.id} className="bg-surface border border-border rounded-lg overflow-hidden">
                {/* Set header */}
                <div className="flex items-center gap-3 px-4 py-3">
                  <button onClick={() => toggleExpand(set.id)} className="text-muted hover:text-text text-xs">
                    {expanded.has(set.id) ? '▾' : '▸'}
                  </button>
                  <span className="text-xs px-2 py-0.5 rounded bg-surface-2 text-muted uppercase tracking-wider">
                    {CAR_TYPES.find((c) => c.value === set.car_type)?.label}
                  </span>
                  <span className="text-sm text-text font-medium flex-1">{set.name}</span>
                  <span className="text-xs text-muted">{set.guide_shots.length} shots</span>
                  <Link
                    href={`/guides/session/${set.id}`}
                    className="text-xs bg-surface-2 hover:bg-[#222222] text-text px-3 py-1.5 rounded border border-border transition-colors"
                  >
                    Start session →
                  </Link>
                  <button onClick={() => deleteSet(set.id)} className="text-xs text-muted hover:text-bombssquad ml-1">Delete</button>
                </div>

                {/* Shot list */}
                {expanded.has(set.id) && (
                  <div className="border-t border-border">
                    {set.guide_shots.length === 0 && addingShotFor !== set.id && (
                      <p className="text-xs text-muted px-4 py-3">No shots yet.</p>
                    )}
                    {set.guide_shots.map((shot, idx) => (
                      <div key={shot.id} className="flex items-center gap-3 px-4 py-2 border-b border-border last:border-b-0 hover:bg-surface-2 group">
                        <span className="text-xs text-muted w-5 text-right">{idx + 1}</span>
                        <span className="text-sm text-text flex-1">{shot.label}</span>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => moveShot(set.id, shot.id, -1)} className="text-xs text-muted hover:text-text px-1" title="Move up">↑</button>
                          <button onClick={() => moveShot(set.id, shot.id, 1)} className="text-xs text-muted hover:text-text px-1" title="Move down">↓</button>
                          <button onClick={() => deleteShot(set.id, shot.id)} className="text-xs text-muted hover:text-bombssquad px-1">×</button>
                        </div>
                      </div>
                    ))}

                    {/* Add shot */}
                    {addingShotFor === set.id ? (
                      <div className="flex items-center gap-2 px-4 py-2">
                        <input
                          className={`${inputCls} flex-1`}
                          value={newShotLabel}
                          onChange={(e) => setNewShotLabel(e.target.value)}
                          placeholder="Shot label (e.g. Front 3/4)"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') addShot(set.id)
                            if (e.key === 'Escape') { setAddingShotFor(null); setNewShotLabel('') }
                          }}
                        />
                        <button onClick={() => addShot(set.id)} className="text-xs text-icare hover:opacity-75">Add</button>
                        <button onClick={() => { setAddingShotFor(null); setNewShotLabel('') }} className="text-xs text-muted hover:text-text">Cancel</button>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setAddingShotFor(set.id); setNewShotLabel('') }}
                        className="w-full text-left text-xs text-muted hover:text-text px-4 py-2 hover:bg-surface-2 transition-colors"
                      >
                        + Add shot
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
