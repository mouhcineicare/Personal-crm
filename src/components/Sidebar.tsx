'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: '◈' },
  { href: '/roadmap', label: 'Roadmap', icon: '◉' },
  { href: '/contacts', label: 'Contacts', icon: '◎' },
  { href: '/notes', label: 'Notes', icon: '◐' },
  { href: '/guides', label: 'Guides', icon: '◑' },
]

export default function Sidebar({ email }: { email: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <aside className="fixed left-0 top-0 h-screen w-56 bg-surface border-r border-border flex flex-col z-10">
      <div className="px-5 py-6 border-b border-border">
        <span className="text-text font-semibold tracking-tight text-sm uppercase">Workspace</span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {NAV.map(({ href, label, icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded text-sm transition-colors ${
                active
                  ? 'bg-surface-2 text-text'
                  : 'text-muted hover:text-text hover:bg-surface-2'
              }`}
            >
              <span className="text-base leading-none">{icon}</span>
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="px-4 py-4 border-t border-border">
        <p className="text-muted text-xs truncate mb-3">{email}</p>
        <button
          onClick={handleLogout}
          className="text-xs text-muted hover:text-text transition-colors"
        >
          Sign out
        </button>
      </div>
    </aside>
  )
}
