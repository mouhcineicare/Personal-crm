'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import BrandBadge from '@/components/BrandBadge'
import { createClient } from '@/lib/supabase/client'
import { BRANDS, type Milestone, type Brand, type MilestoneStatus, type MilestonePriority } from '@/lib/types'

const STATUS_OPTS: { value: MilestoneStatus; label: string }[] = [
  { value: 'not_started', label: 'Not started' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'done', label: 'Done' },
]

const PRIORITY_OPTS: { value: MilestonePriority; label: string }[] = [
  { value: 'high', label: 'High' },
  { value: 'mid', label: 'Mid' },
  { value: 'low', label: 'Low' },
]

const STATUS_COLOR: Record<MilestoneStatus, string> = {
  not_started: '#666666',
  in_progress: '#2edcb0',
  blocked: '#ff4d2e',
  done: '#f5c842',
}

const PRIORITY_COLOR: Record<MilestonePriority, string> = {
  high: '#ff4d2e',
  mid: '#e8e8e8',
  low: '#666666',
}

const empty = { title: '', brand: 'bombssquad' as Brand, phase: '', status: 'not_started' as MilestoneStatus, priority: 'mid' as MilestonePriority }

export default function RoadmapPage() {
  const supabase = createClient()
  const router = useRouter()
  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [userEmail, setUserEmail] = useState('')
  const [editId, setEditId] = useState<string | null>(null)
  const [editData, setEditData] = useState(empty)
  const [adding, setAdding] = useState(false)
  const [newRow, setNewRow] = useState(empty)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) { router.push('/login'); return }
      setUserEmail(user.email ?? '')
      supabase
        .from('milestones')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .then(({ data }) => { setMilestones(data ?? []); setLoading(false) })
    })
  }, [])

  async function addMilestone() {
    if (!newRow.title.trim()) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase
      .from('milestones')
      .insert({ ...newRow, phase: newRow.phase || null, user_id: user.id })
      .select()
      .single()
    if (data) { setMilestones((p) => [data, ...p]); setNewRow(empty); setAdding(false) }
  }

  async function updateMilestone(id: string, patch: Partial<Milestone>) {
    await supabase.from('milestones').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id)
    setMilestones((p) => p.map((m) => m.id === id ? { ...m, ...patch } : m))
  }

  async function deleteMilestone(id: string) {
    await supabase.from('milestones').delete().eq('id', id)
    setMilestones((p) => p.filter((m) => m.id !== id))
  }

  function startEdit(m: Milestone) {
    setEditId(m.id)
    setEditData({ title: m.title, brand: m.brand, phase: m.phase ?? '', status: m.status, priority: m.priority })
  }

  async function saveEdit() {
    if (!editId) return
    await updateMilestone(editId, { ...editData, phase: editData.phase || null })
    setEditId(null)
  }

  const inputCls = 'bg-surface-2 border border-border rounded px-2 py-1 text-xs text-text w-full'
  const selectCls = 'bg-surface-2 border border-border rounded px-2 py-1 text-xs text-text'

  return (
    <div className="flex min-h-screen bg-bg">
      <Sidebar email={userEmail} />
      <main className="ml-56 flex-1 p-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-text text-xl font-semibold tracking-tight">Roadmap</h1>
          {!adding && (
            <button onClick={() => setAdding(true)} className="text-xs bg-surface-2 hover:bg-[#222222] text-text px-3 py-1.5 rounded transition-colors border border-border">
              + Add milestone
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {['Title', 'Brand', 'Phase', 'Status', 'Priority', ''].map((h) => (
                  <th key={h} className="text-left text-xs text-muted uppercase tracking-wider pb-3 pr-4 font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {adding && (
                <tr className="border-b border-border">
                  <td className="py-2 pr-4"><input className={inputCls} value={newRow.title} onChange={(e) => setNewRow({ ...newRow, title: e.target.value })} placeholder="Milestone title" autoFocus /></td>
                  <td className="py-2 pr-4">
                    <select className={selectCls} value={newRow.brand} onChange={(e) => setNewRow({ ...newRow, brand: e.target.value as Brand })}>
                      {BRANDS.map((b) => <option key={b.value} value={b.value}>{b.emoji} {b.label}</option>)}
                    </select>
                  </td>
                  <td className="py-2 pr-4"><input className={inputCls} value={newRow.phase} onChange={(e) => setNewRow({ ...newRow, phase: e.target.value })} placeholder="Phase" /></td>
                  <td className="py-2 pr-4">
                    <select className={selectCls} value={newRow.status} onChange={(e) => setNewRow({ ...newRow, status: e.target.value as MilestoneStatus })}>
                      {STATUS_OPTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </td>
                  <td className="py-2 pr-4">
                    <select className={selectCls} value={newRow.priority} onChange={(e) => setNewRow({ ...newRow, priority: e.target.value as MilestonePriority })}>
                      {PRIORITY_OPTS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                    </select>
                  </td>
                  <td className="py-2">
                    <div className="flex gap-2">
                      <button onClick={addMilestone} className="text-xs text-icare hover:opacity-75">Save</button>
                      <button onClick={() => { setAdding(false); setNewRow(empty) }} className="text-xs text-muted hover:text-text">Cancel</button>
                    </div>
                  </td>
                </tr>
              )}

              {loading ? (
                <tr><td colSpan={6} className="py-8 text-muted text-xs text-center">Loading…</td></tr>
              ) : milestones.length === 0 && !adding ? (
                <tr><td colSpan={6} className="py-8 text-muted text-xs text-center">No milestones yet. Add one above.</td></tr>
              ) : milestones.map((m) => editId === m.id ? (
                <tr key={m.id} className="border-b border-border">
                  <td className="py-2 pr-4"><input className={inputCls} value={editData.title} onChange={(e) => setEditData({ ...editData, title: e.target.value })} /></td>
                  <td className="py-2 pr-4">
                    <select className={selectCls} value={editData.brand} onChange={(e) => setEditData({ ...editData, brand: e.target.value as Brand })}>
                      {BRANDS.map((b) => <option key={b.value} value={b.value}>{b.emoji} {b.label}</option>)}
                    </select>
                  </td>
                  <td className="py-2 pr-4"><input className={inputCls} value={editData.phase} onChange={(e) => setEditData({ ...editData, phase: e.target.value })} placeholder="Phase" /></td>
                  <td className="py-2 pr-4">
                    <select className={selectCls} value={editData.status} onChange={(e) => setEditData({ ...editData, status: e.target.value as MilestoneStatus })}>
                      {STATUS_OPTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </td>
                  <td className="py-2 pr-4">
                    <select className={selectCls} value={editData.priority} onChange={(e) => setEditData({ ...editData, priority: e.target.value as MilestonePriority })}>
                      {PRIORITY_OPTS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                    </select>
                  </td>
                  <td className="py-2">
                    <div className="flex gap-2">
                      <button onClick={saveEdit} className="text-xs text-icare hover:opacity-75">Save</button>
                      <button onClick={() => setEditId(null)} className="text-xs text-muted hover:text-text">Cancel</button>
                    </div>
                  </td>
                </tr>
              ) : (
                <tr key={m.id} className="border-b border-border hover:bg-surface-2 group transition-colors">
                  <td className="py-3 pr-4">
                    <span className={`text-sm ${m.status === 'done' ? 'line-through text-muted' : 'text-text'}`}>{m.title}</span>
                  </td>
                  <td className="py-3 pr-4"><BrandBadge brand={m.brand} /></td>
                  <td className="py-3 pr-4 text-muted text-xs">{m.phase || '—'}</td>
                  <td className="py-3 pr-4">
                    <span className="text-xs font-medium" style={{ color: STATUS_COLOR[m.status] }}>
                      {STATUS_OPTS.find((s) => s.value === m.status)?.label}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <span className="text-xs font-medium" style={{ color: PRIORITY_COLOR[m.priority] }}>
                      {m.priority.charAt(0).toUpperCase() + m.priority.slice(1)}
                    </span>
                  </td>
                  <td className="py-3">
                    <div className="flex gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      {m.status !== 'done' && (
                        <button onClick={() => updateMilestone(m.id, { status: 'done' })} className="text-xs text-motorsport hover:opacity-75" title="Mark done">✓</button>
                      )}
                      <button onClick={() => startEdit(m)} className="text-xs text-muted hover:text-text">Edit</button>
                      <button onClick={() => deleteMilestone(m.id)} className="text-xs text-muted hover:text-bombssquad">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}
