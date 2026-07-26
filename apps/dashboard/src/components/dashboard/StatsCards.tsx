import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Users, List, EyeOff } from "@/lib/icon"
import { api } from "@/lib/api"

interface Stats {
  accounts: number
  groups: number
}

export default function StatsCards() {
  const [stats, setStats] = useState<Stats | null>(null)

  useEffect(() => {
    Promise.all([api.profiles.list(), api.groups.list()])
      .then(([profiles, groups]) => setStats({ accounts: profiles.length, groups: groups.length }))
      .catch(() => {})
  }, [])

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Accounts"
        value={stats?.accounts}
        icon={Users}
        loading={!stats}
      />
      <StatCard
        label="Groups"
        value={stats?.groups}
        icon={List}
        loading={!stats}
      />
      <PlaceholderCard
        label="Posts Scraped"
      />
      <PlaceholderCard
        label="Last Scrape"
      />
    </div>
  )
}

function StatCard({
  label,
  value,
  icon: Icon,
  loading,
}: {
  label: string
  value?: number | null
  icon: React.FC<{ className?: string }>
  loading: boolean
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="mt-1 h-5 w-12" />
          ) : (
            <p className="text-xl font-semibold tracking-tight text-primary">
              {value !== null && value !== undefined ? value : "—"}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function PlaceholderCard({
  label,
}: {
  label: string
}) {
  return (
    <Card className="border border-dashed border-muted-foreground/20 bg-muted/30 shadow-none">
      <CardContent className="flex items-center gap-4 p-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
          <EyeOff className="h-5 w-5 text-muted-foreground/50" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground/60">{label}</p>
          <p className="text-xl font-semibold tracking-tight text-muted-foreground/40">—</p>
          <Badge variant="outline" className="mt-1 h-4 border-dashed px-1.5 text-[10px] font-normal uppercase tracking-wider text-muted-foreground/50">
            Coming soon
          </Badge>
        </div>
      </CardContent>
    </Card>
  )
}
