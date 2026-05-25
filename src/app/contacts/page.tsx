'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import BrandBadge from '@/components/BrandBadge'
import { createClient } from '@/lib/supabase/client'
import { BRANDS, type Contact, type Brand, type ContactType } from '@/lib/types'

const TYPE_OPTS: { value: ContactType; label: string }[] = [
  { value: 'client', label: 'Client' },
  { value: 'supplier', label: 'Supplier' },
  { value: 'partner', label: 'Partner' },
  { value: 'lead', label: 'Lead' },
]

const emptyContact = { name: '', phone: '', brand: '' as Brand | '', type: '' as ContactType | '', last_contact: '', notes: '' }

export default function ContactsPage() {
  const supabase = createClient()
  const router = useRouter()
  const [contacts, setContacts] = useState<Contact[]>([])
  const [userEmail, setUserEmail] = useState('')
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const [newRow, setNewRow] = useState(emptyContact)
  const [editId, setEditId] = useState<string | null>(null)
  const [editData, setEditData] = useState(emptyContact)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) { router.push('/login'); return }
      setUserEmail(user.email ?? '')
      supabase
        .from('contacts')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .then(({ data }) => { setContacts(data ?? []); setLoading(false) })
    })
  }, [])

  const filtered = contacts.filter((c) => {
    const q = search.toLowerCase()
    return (
      c.name.toLowerCase().includes(q) ||
      (c.brand ?? '').toLowerCase().includes(q) ||
      (c.type ?? '').toLowerCase().includes(q) ||
      (c.phone ?? '').includes(q)
    )
  })

  async function addContact() {
    if (!newRow.name.trim()) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase
      .from('contacts')
      .insert({
        user_id: user.id,
        name: newRow.name,
        phone: newRow.phone || null,
        brand: newRow.brand || null,
        type: newRow.type || null,
        last_contact: newRow.last_contact || null,
        notes: newRow.notes || null,
      })
      .select()
      .single()
    if (data) { setContacts((p) => [data, ...p]); setNewRow(emptyContact); setAdding(false) }
  }

  async function saveEdit() {
    if (!editId) return
    await supabase.from('contacts').update({
      name: editData.name,
      phone: editData.phone || null,
      brand: editData.brand || null,
      type: editData.type || null,
      last_contact: editData.last_contact || null,
      notes: editData.notes || null,
    }).eq('id', editId)
    setContacts((p) => p.map((c) => c.id === editId ? {
      ...c,
      name: editData.name,
      phone: editData.phone || null,
      brand: (editData.brand || null) as Brand | null,
      type: (editData.type || null) as ContactType | null,
      last_contact: editData.last_contact || null,
      notes: editData.notes || null,
    } : c))
    setEditId(null)
  }

  async function deleteContact(id: string) {
    await supabase.from('contacts').delete().eq('id', id)
    setContacts((p) => p.filter((c) => c.id !== id))
  }

  function startEdit(c: Contact) {
    setEditId(c.id)
    setEditData({
      name: c.name,
      phone: c.phone ?? '',
      brand: c.brand ?? '',
      type: c.type ?? '',
      last_contact: c.last_contact ?? '',
      notes: c.notes ?? '',
    })
  }

  const inputCls = 'bg-surface-2 border border-border rounded px-2 py-1 text-xs text-text w-full'
  const selectCls = 'bg-surface-2 border border-border rounded px-2 py-1 text-xs text-text'

  return (
    <div className="flex min-h-screen bg-bg">
      <Sidebar email={userEmail} />
      <main className="ml-56 flex-1 p-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-text text-xl font-semibold tracking-tight">Contacts</h1>
          {!adding && (
            <button onClick={() => setAdding(true)} className="text-xs bg-surface-2 hover:bg-[#222222] text-text px-3 py-1.5 rounded transition-colors border border-border">
              + Add contact
            </button>
          )}
        </div>

        <div className="mb-5">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, brand, type…"
            className="bg-surface border border-border rounded px-3 py-2 text-sm text-text w-64 focus:border-[#3a3a3a] transition-colors"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {['Name', 'Phone', 'Brand', 'Type', 'Last contact', 'Notes', ''].map((h) => (
                  <th key={h} className="text-left text-xs text-muted uppercase tracking-wider pb-3 pr-4 font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {adding && (
                <tr className="border-b border-border">
                  <td className="py-2 pr-3"><input className={inputCls} value={newRow.name} onChange={(e) => setNewRow({ ...newRow, name: e.target.value })} placeholder="Name" autoFocus /></td>
                  <td className="py-2 pr-3"><input className={inputCls} value={newRow.phone} onChange={(e) => setNewRow({ ...newRow, phone: e.target.value })} placeholder="+33…" /></td>
                  <td className="py-2 pr-3">
                    <select className={selectCls} value={newRow.brand} onChange={(e) => setNewRow({ ...newRow, brand: e.target.value as Brand | '' })}>
                      <option value="">—</option>
                      {BRANDS.map((b) => <option key={b.value} value={b.value}>{b.emoji} {b.label}</option>)}
                    </select>
                  </td>
                  <td className="py-2 pr-3">
                    <select className={selectCls} value={newRow.type} onChange={(e) => setNewRow({ ...newRow, type: e.target.value as ContactType | '' })}>
                      <option value="">—</option>
                      {TYPE_OPTS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </td>
                  <td className="py-2 pr-3"><input type="date" className={inputCls} value={newRow.last_contact} onChange={(e) => setNewRow({ ...newRow, last_contact: e.target.value })} /></td>
                  <td className="py-2 pr-3"><input className={inputCls} value={newRow.notes} onChange={(e) => setNewRow({ ...newRow, notes: e.target.value })} placeholder="Notes" /></td>
                  <td className="py-2">
                    <div className="flex gap-2">
                      <button onClick={addContact} className="text-xs text-icare hover:opacity-75">Save</button>
                      <button onClick={() => { setAdding(false); setNewRow(emptyContact) }} className="text-xs text-muted hover:text-text">Cancel</button>
                    </div>
                  </td>
                </tr>
              )}

              {loading ? (
                <tr><td colSpan={7} className="py-8 text-muted text-xs text-center">Loading…</td></tr>
              ) : filtered.length === 0 && !adding ? (
                <tr><td colSpan={7} className="py-8 text-muted text-xs text-center">{search ? 'No results.' : 'No contacts yet.'}</td></tr>
              ) : filtered.map((c) => editId === c.id ? (
                <tr key={c.id} className="border-b border-border">
                  <td className="py-2 pr-3"><input className={inputCls} value={editData.name} onChange={(e) => setEditData({ ...editData, name: e.target.value })} /></td>
                  <td className="py-2 pr-3"><input className={inputCls} value={editData.phone} onChange={(e) => setEditData({ ...editData, phone: e.target.value })} /></td>
                  <td className="py-2 pr-3">
                    <select className={selectCls} value={editData.brand} onChange={(e) => setEditData({ ...editData, brand: e.target.value as Brand | '' })}>
                      <option value="">—</option>
                      {BRANDS.map((b) => <option key={b.value} value={b.value}>{b.emoji} {b.label}</option>)}
                    </select>
                  </td>
                  <td className="py-2 pr-3">
                    <select className={selectCls} value={editData.type} onChange={(e) => setEditData({ ...editData, type: e.target.value as ContactType | '' })}>
                      <option value="">—</option>
                      {TYPE_OPTS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </td>
                  <td className="py-2 pr-3"><input type="date" className={inputCls} value={editData.last_contact} onChange={(e) => setEditData({ ...editData, last_contact: e.target.value })} /></td>
                  <td className="py-2 pr-3"><input className={inputCls} value={editData.notes} onChange={(e) => setEditData({ ...editData, notes: e.target.value })} /></td>
                  <td className="py-2">
                    <div className="flex gap-2">
                      <button onClick={saveEdit} className="text-xs text-icare hover:opacity-75">Save</button>
                      <button onClick={() => setEditId(null)} className="text-xs text-muted hover:text-text">Cancel</button>
                    </div>
                  </td>
                </tr>
              ) : (
                <tr key={c.id} className="border-b border-border hover:bg-surface-2 group transition-colors">
                  <td className="py-3 pr-4 text-text text-sm font-medium">{c.name}</td>
                  <td className="py-3 pr-4 text-muted text-xs">{c.phone || '—'}</td>
                  <td className="py-3 pr-4"><BrandBadge brand={c.brand} /></td>
                  <td className="py-3 pr-4 text-muted text-xs capitalize">{c.type || '—'}</td>
                  <td className="py-3 pr-4 text-muted text-xs">{c.last_contact ? new Date(c.last_contact).toLocaleDateString('en-GB') : '—'}</td>
                  <td className="py-3 pr-4 text-muted text-xs max-w-[180px] truncate">{c.notes || '—'}</td>
                  <td className="py-3">
                    <div className="flex gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => startEdit(c)} className="text-xs text-muted hover:text-text">Edit</button>
                      <button onClick={() => deleteContact(c.id)} className="text-xs text-muted hover:text-bombssquad">Delete</button>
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
