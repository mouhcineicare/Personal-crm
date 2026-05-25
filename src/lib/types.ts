export type Brand = 'bombssquad' | 'icare_wellbeing' | 'mm_motorsport'
export type MilestoneStatus = 'not_started' | 'in_progress' | 'blocked' | 'done'
export type MilestonePriority = 'high' | 'mid' | 'low'
export type ContactType = 'client' | 'supplier' | 'partner' | 'lead'

export interface Milestone {
  id: string
  user_id: string
  title: string
  brand: Brand
  phase: string | null
  status: MilestoneStatus
  priority: MilestonePriority
  created_at: string
  updated_at: string
}

export interface Contact {
  id: string
  user_id: string
  name: string
  phone: string | null
  brand: Brand | null
  type: ContactType | null
  last_contact: string | null
  notes: string | null
  created_at: string
}

export interface Note {
  id: string
  user_id: string
  brand: Brand
  content: string
  updated_at: string
}

export const BRANDS: { value: Brand; label: string; emoji: string; color: string }[] = [
  { value: 'bombssquad', label: 'Bombssquad', emoji: '💣', color: '#ff4d2e' },
  { value: 'icare_wellbeing', label: 'IcareWellbeing', emoji: '🧠', color: '#2edcb0' },
  { value: 'mm_motorsport', label: 'MM Motorsport', emoji: '🏎️', color: '#f5c842' },
]

export const BRAND_MAP = Object.fromEntries(BRANDS.map((b) => [b.value, b])) as Record<Brand, typeof BRANDS[0]>
