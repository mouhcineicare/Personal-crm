import { BRAND_MAP, type Brand } from '@/lib/types'

export default function BrandBadge({ brand }: { brand: Brand | null }) {
  if (!brand) return <span className="text-muted text-xs">—</span>
  const b = BRAND_MAP[brand]
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium"
      style={{ color: b.color, backgroundColor: `${b.color}18` }}
    >
      {b.emoji} {b.label}
    </span>
  )
}
