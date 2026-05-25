import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Sidebar from '@/components/Sidebar'
import { BRANDS, type Brand } from '@/lib/types'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: milestones } = await supabase
    .from('milestones')
    .select('brand, status, priority, title')
    .eq('user_id', user.id)

  const stats = BRANDS.map((b) => {
    const items = milestones?.filter((m) => m.brand === b.value) ?? []
    return {
      ...b,
      total: items.length,
      done: items.filter((m) => m.status === 'done').length,
      in_progress: items.filter((m) => m.status === 'in_progress').length,
    }
  })

  const focusItems = milestones?.filter(
    (m) => m.priority === 'high' && m.status === 'in_progress'
  ) ?? []

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })

  return (
    <div className="flex min-h-screen bg-bg">
      <Sidebar email={user.email ?? ''} />
      <main className="ml-56 flex-1 p-8">
        <div className="mb-8">
          <p className="text-muted text-sm mb-1">{today}</p>
          <h1 className="text-text text-2xl font-semibold tracking-tight">
            {getGreeting()}, Mohamed
          </h1>
        </div>

        <section className="mb-10">
          <h2 className="text-xs text-muted uppercase tracking-wider mb-4">Brands</h2>
          <div className="grid grid-cols-3 gap-4">
            {stats.map((b) => (
              <div
                key={b.value}
                className="bg-surface rounded-lg p-5 border border-border"
                style={{ borderLeftColor: b.color, borderLeftWidth: 2 }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <span>{b.emoji}</span>
                  <span className="text-sm font-medium text-text">{b.label}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-xl font-semibold text-text">{b.total}</p>
                    <p className="text-xs text-muted mt-0.5">Total</p>
                  </div>
                  <div>
                    <p className="text-xl font-semibold text-icare">{b.in_progress}</p>
                    <p className="text-xs text-muted mt-0.5">Active</p>
                  </div>
                  <div>
                    <p className="text-xl font-semibold text-motorsport">{b.done}</p>
                    <p className="text-xs text-muted mt-0.5">Done</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-xs text-muted uppercase tracking-wider mb-4">Today's Focus</h2>
          {focusItems.length === 0 ? (
            <p className="text-muted text-sm">No high-priority tasks in progress.</p>
          ) : (
            <div className="space-y-2">
              {focusItems.map((m, i) => {
                const brand = BRANDS.find((b) => b.value === m.brand)
                return (
                  <div key={i} className="flex items-center gap-3 bg-surface rounded px-4 py-3 border border-border">
                    <span className="w-1.5 h-1.5 rounded-full bg-icare flex-shrink-0" />
                    <span className="text-sm text-text flex-1">{m.title}</span>
                    {brand && (
                      <span className="text-xs text-muted">{brand.emoji} {brand.label}</span>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
